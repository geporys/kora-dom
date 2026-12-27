import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type RefObject,
} from 'react';
import { CONTACT_ADDRESS, CONTACT_HOURS, CONTACT_PHONE } from '../content/contacts';
import { nb } from '../lib/typo';
import { PhoneLink } from './bits';
import { Clock, Close, Paperclip, Phone, Pin } from './icons';

// Yandex Cloud Function that emails the order (see cloud/order-function).
const ORDER_URL: string =
  import.meta.env.VITE_ORDER_URL || 'https://functions.yandexcloud.net/d4edkof3qlv489gfiq1v';
// Cloud Functions accept at most 3.5 MB per request, so attachments get 3 MB.
const MAX_FILES_BYTES = 3 * 1024 * 1024;
const MAX_FILES = 10;
const EMAIL_RE = /^[^@\s<>,;]+@[^@\s<>,;]+\.[^@\s<>,;]+$/;

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.ceil(bytes / 1024)} КБ`
    : `${Number((bytes / 1024 / 1024).toFixed(1))} МБ`;

// Photos from phones are often 5+ MB; shrink them so several fit into one request.
type Attachment = { id: number; name: string; file: Blob };
const shrinkImage = (file: File) =>
  new Promise<{ name: string; file: Blob }>((resolve) => {
    const asIs = () => resolve({ name: file.name, file });
    const shrinkable = /^image\/(jpeg|png|webp)$/.test(file.type);
    if (!shrinkable || file.size < 600 * 1024) {
      asIs();
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) asIs();
          else resolve({ name: `${file.name.replace(/\.[^.]+$/, '')}.jpg`, file: blob });
        },
        'image/jpeg',
        0.82
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      asIs();
    };
    img.src = url;
  });

const SERVER_ERRORS: Record<string, string> = {
  contact_required: 'Укажите телефон или e-mail, чтобы мы могли с вами связаться.',
  bad_email: 'Проверьте e-mail: похоже, в нём опечатка.',
  files_too_large: `Файлы слишком большие. Можно приложить до ${formatSize(MAX_FILES_BYTES)}.`,
};

const EMPTY = { phone: '', email: '', comment: '' };
let fileSeq = 0;

type OrderProps = {
  // Description of the order from a house or lumber card. A new object fills the form again.
  prefill: { comment: string };
  phoneRef: RefObject<HTMLInputElement | null>;
};

const OrderForm = ({ prefill, phoneRef }: OrderProps) => {
  const [state, setState] = useState(EMPTY);
  const [website, setWebsite] = useState('');
  const [files, setFiles] = useState<Attachment[]>([]);
  const [sending, setSending] = useState(false);
  const [isOk, setIsOk] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // An "order" button fills in the description; what the visitor typed elsewhere stays.
  useEffect(() => {
    if (prefill.comment) setState((prev) => ({ ...prev, comment: prefill.comment }));
  }, [prefill]);

  const filesSize = files.reduce((sum, { file }) => sum + file.size, 0);
  const phone = state.phone.trim();
  const email = state.email.trim();
  const contactMissing = !phone && !email;
  const emailInvalid = Boolean(email) && !EMAIL_RE.test(email);

  const handleChange =
    (field: keyof typeof EMPTY) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setState({ ...state, [field]: e.target.value });
      setIsOk(false);
    };

  const handleUploadFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const picked = Array.from(input.files || []);
    input.value = '';
    if (!picked.length) return;
    setError('');
    const prepared = await Promise.all(picked.map(shrinkImage));
    setFiles((current) =>
      [
        ...current,
        ...prepared.map((item) => {
          fileSeq += 1;
          return { id: fileSeq, ...item };
        }),
      ].slice(0, MAX_FILES)
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setIsOk(false);
    if (contactMissing || emailInvalid) {
      setError(contactMissing ? SERVER_ERRORS.contact_required : SERVER_ERRORS.bad_email);
      return;
    }
    if (filesSize > MAX_FILES_BYTES) {
      setError(
        `Файлы занимают ${formatSize(filesSize)}, а можно до ${formatSize(MAX_FILES_BYTES)}. ` +
          'Уберите часть файлов, остальные передадите нам после звонка.'
      );
      return;
    }

    const formdata = new FormData();
    formdata.append('phone', phone);
    formdata.append('email', email);
    formdata.append('comment', state.comment || '');
    formdata.append('website', website);
    files.forEach(({ file, name }) => formdata.append('files', file, name));

    setSending(true);
    setError('');
    try {
      const response = await fetch(ORDER_URL, {
        method: 'POST',
        body: formdata,
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(60000),
      });
      if (!response.ok) {
        const answer = await response.json().catch(() => null);
        throw new Error(answer?.error || 'failed');
      }
      setFiles([]);
      setState(EMPTY);
      setTouched(false);
      setIsOk(true);
    } catch (err) {
      setError(
        SERVER_ERRORS[(err as Error).message] ||
          `Не получилось отправить заявку. Позвоните нам: ${CONTACT_PHONE}.`
      );
    } finally {
      setSending(false);
    }
  };

  const contactError = touched && contactMissing;

  return (
    <form className="form" id="order-form" onSubmit={handleSubmit} noValidate aria-label="Заявка">
      {isOk && (
        <div className="alert alert--ok" role="status">
          Заявка отправлена! Мы скоро с вами свяжемся.
        </div>
      )}
      {error && (
        <div className="alert alert--error" role="alert">
          {nb(error)}
        </div>
      )}
      <div className="form__row">
        <label className={`field${contactError ? ' field--error' : ''}`}>
          <span className="field__label">Телефон</span>
          <input
            ref={phoneRef}
            type="tel"
            name="phone"
            autoComplete="tel"
            placeholder="+7 (___) ___-__-__"
            value={state.phone}
            onChange={handleChange('phone')}
            aria-invalid={contactError}
          />
        </label>
        <label
          className={`field${contactError || (touched && emailInvalid) ? ' field--error' : ''}`}
        >
          <span className="field__label">E-mail</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            placeholder="mail@example.ru"
            value={state.email}
            onChange={handleChange('email')}
            aria-invalid={contactError || (touched && emailInvalid)}
          />
          {touched && emailInvalid && <span className="field__hint">Проверьте адрес</span>}
        </label>
      </div>
      <label className="field">
        <span className="field__label">Опишите заказ</span>
        <textarea
          name="comment"
          rows={4}
          placeholder="Какой дом или пиломатериал вам нужен, где участок, когда хотите начать"
          value={state.comment}
          onChange={handleChange('comment')}
        />
      </label>
      <div className="honeypot" aria-hidden="true">
        <label>
          Не заполняйте это поле
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </label>
      </div>
      {files.length > 0 && (
        <ul className="files">
          {files.map((item) => (
            <li key={item.id}>
              <span>{item.name}</span>
              <small>{formatSize(item.file.size)}</small>
              <button
                type="button"
                aria-label={`Удалить файл ${item.name}`}
                onClick={() => setFiles(files.filter(({ id }) => id !== item.id))}
              >
                <Close size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={fileInput}
        type="file"
        name="files"
        multiple
        hidden
        onChange={handleUploadFiles}
      />
      <div className="form__actions">
        <button
          type="button"
          className="btn btn--line"
          onClick={() => fileInput.current && fileInput.current.click()}
        >
          <Paperclip /> Прикрепить файл
        </button>
        <button type="submit" className="btn btn--primary" disabled={sending}>
          {sending ? 'Отправляем…' : 'Отправить заявку'}
        </button>
      </div>
      <p className="form__note">
        {nb(
          `Укажите телефон или e-mail. Можно прикрепить план участка или эскиз — до ${formatSize(
            MAX_FILES_BYTES
          )}, фото уменьшаются автоматически.`
        )}
      </p>
    </form>
  );
};

export const Order = ({ prefill, phoneRef }: OrderProps) => (
  <section className="order window" id="order">
    <div className="order__in wrap">
      <div className="order__talk">
        <h2 className="title">Обсудим ваш заказ</h2>
        <ul className="contacts">
          <li>
            <Phone size={24} />
            <span>Телефон</span>
            <PhoneLink />
          </li>
          <li>
            <Pin size={24} />
            <span>Офис и производство</span>
            <strong>{nb(CONTACT_ADDRESS)}</strong>
          </li>
          <li>
            <Clock size={24} />
            <span>Режим работы</span>
            <strong>{nb(CONTACT_HOURS)}</strong>
          </li>
        </ul>
      </div>
      <OrderForm prefill={prefill} phoneRef={phoneRef} />
    </div>
  </section>
);
