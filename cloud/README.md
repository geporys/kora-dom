# Yandex Cloud setup for koradom.ru

Everything lives in the folder `default` (b1goa7ukvdvo2v84g7ok) of the cloud `cloud-ger266u`.

| What | Where |
| --- | --- |
| Site files | Object Storage bucket `koradom.ru`, static website hosting, `index.html` is also the error page |
| House catalog and photos | bucket `for-projects`, `kora-dom/home.json` and `kora-dom/houses/` (older photos in `kora-dom/homeN/`) |
| DNS | Cloud DNS zone `koradom-ru`: ANAME to the bucket, ACME and Postbox DKIM records |
| HTTPS | Certificate Manager, Let's Encrypt certificate `koradom-ru`, attached to the bucket |
| Order form | Cloud Function `koradom-order` (code in `order-function/`), public, runs as service account `koradom-mailer` |
| Order emails | Cloud Postbox address `koradom.ru`, sends from `noreply@koradom.ru` to `ger266.u@yandex.ru` |

## Deploy the site

Build locally (react-scripts 3 needs the legacy OpenSSL flag on Node 17+):

```bash
NODE_OPTIONS=--openssl-legacy-provider GENERATE_SOURCEMAP=false npx react-scripts build
```

Then upload `build/` with `cloud/deploy-site.sh build` from any machine with the `yc` CLI,
for example Cloud Shell in the console. The script sets the right content types and cache headers;
uploading through the console web page does not, and the site then loads without styles.

## Add or change houses

Edit `kora-dom/home.json` in the `for-projects` bucket. Upload it with
`--content-type 'application/json; charset=utf-8' --cache-control no-cache`.
No rebuild is needed. Each house needs `id`, `imgs`, `title`, `description`, `floors`
and all eight price keys (`price`, `withBowl`, `withDrying`, `withBowlDrying`, `withLSize`,
`withLSizeBowl`, `withLSizeDrying`, `withAll`). `size` and `rooms` are optional.
Optional fields:
- `about`: a longer description, shown in the house card under the specs.
- `timberChoice: false`: hides the 145x145 / 145x195 timber picker. Use it for projects
  with a fixed wall material; the `withLSize*` prices are then never used.

The list order in the file is the order on the site. A copy of each previous version
is kept next to it as `home.backup-YYYY-MM-DD.json`.

## Update the order function

```bash
yc serverless function version create --function-name koradom-order \
  --runtime python312 --entrypoint index.handler --memory 128m --execution-timeout 30s \
  --source-path cloud/order-function/index.py --service-account-id ajeg4pvuf0th48neii9l \
  --environment MAIL_TO=ger266.u@yandex.ru,MAIL_FROM=noreply@koradom.ru,SITE_NAME=koradom.ru
```

To send orders to another mailbox, change `MAIL_TO`. Postbox allows 200 emails a day per cloud;
the first 2000 a month are free.
