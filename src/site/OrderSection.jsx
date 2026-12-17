import React, { forwardRef, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { CONTACT_ADDRESS, CONTACT_HOURS, CONTACT_PHONE, CONTACT_PHONE_LINK } from '../contacts';
import { Clock, Close, Paperclip, Phone, Pin } from './icons';
import { Reveal } from './motion';
import { nb } from './typo';

// Yandex Cloud Function that emails the order (see cloud/order-function).
const ORDER_URL =
  process.env.REACT_APP_ORDER_URL || 'https://functions.yandexcloud.net/d4edkof3qlv489gfiq1v';
// Cloud Functions accept at most 3.5 MB per request, so attachments get 3 MB.
const MAX_FILES_BYTES = 3 * 1024 * 1024;
const MAX_FILES = 10;
const EMAIL_RE = /^[^@\s<>,;]+@[^@\s<>,;]+\.[^@\s<>,;]+$/;

const formatSize = (bytes) =>
  bytes < 1024 * 1024
    ? `${Math.ceil(bytes / 1024)} КБ`
    : `${Number((bytes / 1024 / 1024).toFixed(1))} МБ`;

// Photos from phones are often 5+ MB; shrink them so several fit into one request.
const shrinkImage = (file) =>
  new Promise((resolve) => {
    const shrinkable = /^image\/(jpeg|png|webp)$/.test(file.type);
    if (!shrinkable || file.size < 600 * 1024 || !window.HTMLCanvasElement) {
      resolve(file);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
          resolve(Object.assign(blob, { name }));
        },
        'image/jpeg',
        0.82
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });

const SERVER_ERRORS = {
  contact_required: 'Укажите телефон или e-mail, чтобы мы могли с вами связаться.',
  bad_email: 'Проверьте e-mail: похоже, в нём опечатка.',
  files_too_large: `Файлы слишком большие. Можно приложить до ${formatSize(MAX_FILES_BYTES)}.`,
};

const EMPTY = { phone: '', email: '', comment: '' };
let fileSeq = 0;

const OrderForm = forwardRef(({ prefill }, phoneRef) => {
  const [state, setState] = useState(EMPTY);
  const [website, setWebsite] = useState('');
  const [files, setFiles] = useState([]);
  const [sending, setSending] = useState(false);
  const [isOk, setIsOk] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState(false);
  const fileInput = useRef(null);

  // A house's "order" button pre-fills the description; keep what the visitor already typed.
  useEffect(() => {
    const filled = Object.keys(prefill || {}).reduce(
      (acc, key) => (prefill[key] && key in EMPTY ? { ...acc, [key]: prefill[key] } : acc),
      {}
    );
    setState((prev) => ({ ...prev, ...filled }));
  }, [prefill]);

  const filesSize = files.reduce((sum, { file }) => sum + file.size, 0);
  const phone = state.phone.trim();
  const email = state.email.trim();
  const contactMissing = !phone && !email;
  const emailInvalid = Boolean(email) && !EMAIL_RE.test(email);

  const handleChange = (field) => (e) => {
    setState({ ...state, [field]: e.target.value });
    setIsOk(false);
  };

  const handleUploadFiles = async (e) => {
    const input = e.target;
    const picked = Array.from(input.files || []);
    input.value = '';
    if (!picked.length) return;
    setError('');
    const prepared = await Promise.all(picked.map(shrinkImage));
    setFiles((current) =>
      [
        ...current,
        ...prepared.map((file) => {
          fileSeq += 1;
          return { id: fileSeq, name: file.name, file };
        }),
      ].slice(0, MAX_FILES)
    );
  };

  const handleSubmit = (e) => {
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
    axios
      .post(ORDER_URL, formdata, { headers: { Accept: 'application/json' }, timeout: 60000 })
      .then(() => {
        setFiles([]);
        setState(EMPTY);
        setTouched(false);
        setIsOk(true);
      })
      .catch((err) => {
        const code = err.response && err.response.data && err.response.data.error;
        setError(
          SERVER_ERRORS[code] || `Не получилось отправить заявку. Позвоните нам: ${CONTACT_PHONE}.`
        );
      })
      .finally(() => setSending(false));
  };

  const contactError = touched && contactMissing;

  return (
    <form className="form" onSubmit={handleSubmit} noValidate aria-label="Заявка">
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
          placeholder="Какой дом вам интересен, где участок, когда хотите начать"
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
          className="btn btn--ghost"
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
});

const OrderSection = forwardRef(({ prefill }, phoneRef) => (
  <section className="section" id="order">
    <div className="container">
      <Reveal className="order">
        <div>
          <h2 className="order__title">Обсудим ваш дом</h2>
          <p className="order__lead">
            {nb(
              'Оставьте телефон или e-mail — перезвоним, ответим на вопросы и рассчитаем стоимость под ваш участок.'
            )}
          </p>
          <ul className="contacts-list">
            <li>
              <span className="icon-dot">
                <Phone />
              </span>
              <span className="contact">
                <span className="contact__label">Телефон</span>
                <a className="contact__value" href={CONTACT_PHONE_LINK}>
                  {CONTACT_PHONE}
                </a>
              </span>
            </li>
            <li>
              <span className="icon-dot">
                <Pin />
              </span>
              <span className="contact">
                <span className="contact__label">Офис и производство</span>
                <span className="contact__value">{nb(CONTACT_ADDRESS)}</span>
              </span>
            </li>
            <li>
              <span className="icon-dot">
                <Clock />
              </span>
              <span className="contact">
                <span className="contact__label">Режим работы</span>
                <span className="contact__value">{nb(CONTACT_HOURS)}</span>
              </span>
            </li>
          </ul>
        </div>
        <OrderForm ref={phoneRef} prefill={prefill} />
      </Reveal>
    </div>
  </section>
));

export default OrderSection;
