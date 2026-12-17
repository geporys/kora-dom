"""Order form handler for koradom.ru.

Runs as a public Yandex Cloud Function. The site posts the order form here
(multipart/form-data with optional files), and the function emails it to the
owner through Yandex Cloud Postbox, authenticating with the function's service
account IAM token. Only the standard library is used.
"""
import base64
import json
import os
import re
import urllib.error
import urllib.request
from email import policy
from email.message import EmailMessage
from email.parser import BytesParser
from email.utils import formataddr
from urllib.parse import parse_qs

POSTBOX_URL = "https://postbox.cloud.yandex.net/v2/email/outbound-emails"
MAIL_TO = os.environ.get("MAIL_TO", "ger266.u@yandex.ru")
MAIL_FROM = os.environ.get("MAIL_FROM", "noreply@koradom.ru")
SITE = os.environ.get("SITE_NAME", "koradom.ru")
MAX_FILES = 10
MAX_FILES_BYTES = 3 * 1024 * 1024
EMAIL_RE = re.compile(r"^[^@\s<>,;]+@[^@\s<>,;]+\.[^@\s<>,;]+$")
CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Access-Control-Max-Age": "86400",
}


def respond(status, payload):
    return {
        "statusCode": status,
        "headers": {**CORS, "Content-Type": "application/json; charset=utf-8"},
        "body": json.dumps(payload, ensure_ascii=False),
        "isBase64Encoded": False,
    }


def parse_request(event):
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    content_type = headers.get("content-type", "")
    body = event.get("body") or ""
    if event.get("isBase64Encoded"):
        data = base64.b64decode(body)
    else:
        data = body.encode("utf-8") if isinstance(body, str) else body

    fields, files = {}, []
    if content_type.startswith("multipart/form-data"):
        message = BytesParser(policy=policy.HTTP).parsebytes(
            b"Content-Type: " + content_type.encode("latin-1") + b"\r\n\r\n" + data
        )
        for part in message.iter_parts():
            name = part.get_param("name", header="content-disposition")
            filename = part.get_filename()
            payload = part.get_payload(decode=True) or b""
            if filename:
                files.append((filename, part.get_content_type(), payload))
            elif name:
                fields[name] = payload.decode(part.get_content_charset() or "utf-8", "replace")
    elif "json" in content_type:
        parsed = json.loads(data or b"{}")
        fields = {k: v for k, v in parsed.items() if isinstance(v, str)}
    else:
        fields = {k: v[0] for k, v in parse_qs(data.decode("utf-8", "replace")).items()}
    return fields, files


def clean(value, limit):
    return (value or "").strip()[:limit]


def one_line(value):
    return re.sub(r"[\r\n\t]+", " ", value)


def build_message(phone, email, comment, files):
    message = EmailMessage()
    message["Subject"] = one_line(f"Заявка с сайта {SITE}: {phone or email}")
    message["From"] = formataddr((f"Сайт {SITE}", MAIL_FROM))
    message["To"] = MAIL_TO
    if email:
        message["Reply-To"] = one_line(email)
    lines = [
        f"Новая заявка с сайта {SITE}.",
        "",
        f"Телефон: {phone or '—'}",
        f"E-mail: {email or '—'}",
        "",
        "Описание заказа:",
        comment or "—",
    ]
    if files:
        lines += ["", f"Вложений: {len(files)}"]
    message.set_content("\n".join(lines))
    for filename, content_type, payload in files:
        maintype, _, subtype = content_type.partition("/")
        if maintype in ("", "text", "multipart", "message") or not subtype:
            maintype, subtype = "application", "octet-stream"
        message.add_attachment(
            payload, maintype=maintype, subtype=subtype, filename=one_line(filename)[:150]
        )
    return message


def send(message, token):
    request = urllib.request.Request(
        POSTBOX_URL,
        data=json.dumps(
            {
                "FromEmailAddress": MAIL_FROM,
                "Destination": {"ToAddresses": [MAIL_TO]},
                "Content": {"Raw": {"Data": base64.b64encode(message.as_bytes()).decode("ascii")}},
            }
        ).encode("utf-8"),
        headers={"Content-Type": "application/json", "X-YaCloud-SubjectToken": token},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        return json.loads(response.read() or b"{}")


def iam_token(context):
    token = getattr(context, "token", None)
    if isinstance(token, dict):
        return token.get("access_token")
    return token


def handler(event, context):
    method = (event.get("httpMethod") or "POST").upper()
    if method == "OPTIONS":
        return {"statusCode": 204, "headers": CORS, "body": ""}
    if method != "POST":
        return respond(405, {"ok": False, "error": "method_not_allowed"})

    try:
        fields, files = parse_request(event)
    except Exception as exc:  # malformed body
        print(json.dumps({"level": "WARN", "msg": "bad request", "error": repr(exc)}))
        return respond(400, {"ok": False, "error": "bad_request"})

    # Honeypot: real visitors never see or fill this field.
    if fields.get("website"):
        return respond(200, {"ok": True})

    phone = clean(fields.get("phone"), 100)
    email = clean(fields.get("email"), 200)
    comment = clean(fields.get("comment"), 5000)
    if not phone and not email:
        return respond(400, {"ok": False, "error": "contact_required"})
    if email and not EMAIL_RE.match(email):
        return respond(400, {"ok": False, "error": "bad_email"})
    if len(files) > MAX_FILES or sum(len(f[2]) for f in files) > MAX_FILES_BYTES:
        return respond(413, {"ok": False, "error": "files_too_large"})

    token = iam_token(context)
    if not token:
        print(json.dumps({"level": "ERROR", "msg": "no service account token"}))
        return respond(500, {"ok": False, "error": "server_error"})

    try:
        result = send(build_message(phone, email, comment, files), token)
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", "replace")[:500]
        print(json.dumps({"level": "ERROR", "msg": "postbox error", "status": exc.code, "detail": detail}))
        return respond(502, {"ok": False, "error": "send_failed"})
    except Exception as exc:
        print(json.dumps({"level": "ERROR", "msg": "send exception", "error": repr(exc)}))
        return respond(502, {"ok": False, "error": "send_failed"})

    print(json.dumps({"level": "INFO", "msg": "sent", "id": result.get("MessageId"), "files": len(files)}))
    return respond(200, {"ok": True})
