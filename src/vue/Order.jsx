import React, { useState, useEffect, useRef, forwardRef } from 'react';
import { makeStyles } from '@material-ui/core/styles';
import Section from '../components/Section';
import Button from '@material-ui/core/Button';
import TextField from '@material-ui/core/TextField';
import axios from 'axios';
import uniqid from 'uniqid';
import List from '@material-ui/core/List';
import ListItemText from '@material-ui/core/ListItemText';
import ListItem from '@material-ui/core/ListItem';
import DeleteIcon from '@material-ui/icons/Delete';
import ListItemSecondaryAction from '@material-ui/core/ListItemSecondaryAction';
import IconButton from '@material-ui/core/IconButton';
import { Alert } from '@material-ui/lab';
import { ReactComponent as SideTrees } from '../assets/icons/sideTrees.svg';
import useMediaQuery from '@material-ui/core/useMediaQuery';
import { CONTACT_EMAIL, CONTACT_PHONE } from '../contacts';

// Yandex Cloud Function that emails the order (see cloud/order-function).
const ORDER_URL =
  process.env.REACT_APP_ORDER_URL || 'https://functions.yandexcloud.net/d4edkof3qlv489gfiq1v';
// Cloud Functions accept at most 3.5 MB per request, so attachments get 3 MB.
const MAX_FILES_BYTES = 3 * 1024 * 1024;
const MAX_FILES = 10;
const EMAIL_RE = /^[^@\s<>,;]+@[^@\s<>,;]+\.[^@\s<>,;]+$/;

const useStyle = makeStyles({
  box: {
    display: 'flex',
    justifyContent: 'space-between',
  },
  form: {
    width: ({ sizeM }) => (sizeM ? 600 : '100%'),
    position: 'relative',
  },
  buttons: {
    width: 'inherit',
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  buttonFile: {
    display: 'none',
  },
  button: {
    borderRadius: 16,
    textTransform: 'none',
  },
  alert: {
    marginBottom: 16,
  },
  hint: {
    marginTop: 8,
    color: 'rgba(0, 0, 0, 0.54)',
    fontSize: 12,
  },
  honeypot: {
    position: 'absolute',
    left: -10000,
    width: 1,
    height: 1,
    overflow: 'hidden',
  },
});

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

const Order = forwardRef(({ form }, ref) => {
  const sizeL = useMediaQuery('(min-width:1200px)');
  const sizeM = useMediaQuery('(min-width:700px)');
  const classes = useStyle({ sizeM });

  const initialState = { phone: '', email: '', comment: '' };
  const [state, setState] = useState(initialState);
  const [website, setWebsite] = useState('');
  const [files, setFiles] = useState([]);
  const [sending, setSending] = useState(false);
  const [isOk, setIsOk] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState(false);
  const fileInput = useRef(null);

  // A house's "order" button pre-fills the description; keep what the visitor already typed.
  useEffect(() => {
    const filled = Object.keys(form || {}).reduce(
      (acc, key) => (form[key] ? { ...acc, [key]: form[key] } : acc),
      {}
    );
    setState((prev) => ({ ...prev, ...filled }));
  }, [form]);

  const filesSize = files.reduce((sum, { file }) => sum + file.size, 0);
  const phone = (state.phone || '').trim();
  const email = (state.email || '').trim();
  const contactMissing = !phone && !email;
  const emailInvalid = Boolean(email) && !EMAIL_RE.test(email);

  const handleChange = (field) => (e) => {
    const { value } = e.target;
    setState({ ...state, [field]: value });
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
        ...prepared.map((file) => ({ id: uniqid(), name: file.name, file })),
      ].slice(0, MAX_FILES)
    );
  };

  const handleDeleteFile = (fileId) => () => {
    setFiles(files.filter(({ id }) => id !== fileId));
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
          `Уберите часть файлов или пришлите их на ${CONTACT_EMAIL}.`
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
        setState(initialState);
        setTouched(false);
        setIsOk(true);
      })
      .catch((err) => {
        const code = err.response && err.response.data && err.response.data.error;
        setError(
          SERVER_ERRORS[code] ||
            `Не получилось отправить заявку. Позвоните нам: ${CONTACT_PHONE} или напишите на ${CONTACT_EMAIL}.`
        );
      })
      .finally(() => setSending(false));
  };

  return (
    <Section ref={ref} id="order" title="СДЕЛАТЬ ЗАКАЗ">
      <div className={classes.box}>
        <form className={classes.form} onSubmit={handleSubmit} noValidate>
          {isOk && (
            <Alert className={classes.alert}>Заявка отправлена! Мы скоро с вами свяжемся.</Alert>
          )}
          {error && (
            <Alert className={classes.alert} severity="error">
              {error}
            </Alert>
          )}
          <TextField
            fullWidth
            variant="outlined"
            label="Ваш номер телефона"
            margin="normal"
            type="tel"
            autoComplete="tel"
            name="phone"
            onChange={handleChange('phone')}
            value={state.phone}
            error={touched && contactMissing}
          />
          <TextField
            fullWidth
            variant="outlined"
            label="Ваш e-mail"
            margin="normal"
            type="email"
            autoComplete="email"
            name="email"
            onChange={handleChange('email')}
            value={state.email}
            error={(touched && contactMissing) || (touched && emailInvalid)}
            helperText={touched && emailInvalid ? 'Проверьте адрес' : ' '}
          />
          <TextField
            fullWidth
            multiline
            rows={3}
            variant="outlined"
            label="Опишите заказ"
            margin="normal"
            name="comment"
            onChange={handleChange('comment')}
            value={state.comment}
          />
          <div className={classes.honeypot} aria-hidden="true">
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
          {Boolean(files.length) && (
            <List>
              {files.map((file) => (
                <ListItem key={file.id}>
                  <ListItemText primary={file.name} secondary={formatSize(file.file.size)} />
                  <ListItemSecondaryAction>
                    <IconButton
                      onClick={handleDeleteFile(file.id)}
                      edge="end"
                      aria-label="Удалить файл"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          )}
          <div className={classes.buttons}>
            <input
              ref={fileInput}
              onChange={handleUploadFiles}
              name="files"
              className={classes.buttonFile}
              type="file"
              id="file-elem"
              multiple
            />
            <Button
              className={classes.button}
              variant="outlined"
              onClick={() => fileInput.current && fileInput.current.click()}
            >
              Добавить файл
            </Button>
            <Button
              className={classes.button}
              type="submit"
              variant="contained"
              color="primary"
              disableElevation
              disabled={sending}
            >
              {sending ? 'Отправляем…' : 'Отправить'}
            </Button>
          </div>
          <div className={classes.hint}>
            Укажите телефон или e-mail. Файлы — до {formatSize(MAX_FILES_BYTES)}, фото уменьшаются
            автоматически.
          </div>
        </form>
        {sizeL && <SideTrees />}
      </div>
    </Section>
  );
});

export default Order;
