import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import HouseModal from './HouseModal';
import { CONTACT_PHONE, CONTACT_PHONE_LINK } from '../contacts';
import { formatPrice, isStone, materialLabel, metaLine, plural, startingPrice } from './util';

const HOMES_URL = 'https://storage.yandexcloud.net/for-projects/kora-dom/home.json';

const MATERIALS = [
  { value: 'all', label: 'Все' },
  { value: 'timber', label: 'Брус' },
  { value: 'stone', label: 'Кирпич' },
];
const FLOORS = [
  { value: 0, label: 'Любая' },
  { value: 1, label: '1 этаж' },
  { value: 2, label: '2 этажа' },
];

const Segmented = ({ label, options, value, onChange }) => (
  <div className="segmented" role="group" aria-label={label}>
    <span className="segmented__label">{label}</span>
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-pressed={value === option.value}
        onClick={() => onChange(option.value)}
      >
        {option.label}
      </button>
    ))}
  </div>
);

const HouseCard = ({ home, onOpen }) => {
  const price = startingPrice(home);
  const stone = isStone(home);
  return (
    <button type="button" className="card" onClick={onOpen}>
      <div className="card__media">
        <img src={home.imgs[0]} alt="" loading="lazy" />
        <span className={`badge${stone ? ' badge--stone' : ''}`}>{materialLabel(home)}</span>
      </div>
      <div className="card__body">
        <div className="card__row">
          <h3 className="card__title">{home.title}</h3>
          {price && (
            <span className="card__price">
              {price.from ? 'от ' : ''}
              {formatPrice(price.value)} ₽
            </span>
          )}
        </div>
        <p className="card__meta">{metaLine(home)}</p>
      </div>
    </button>
  );
};

const Catalog = ({ onOrder }) => {
  const [homes, setHomes] = useState(null);
  const [failed, setFailed] = useState(false);
  const [material, setMaterial] = useState('all');
  const [floors, setFloors] = useState(0);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    axios
      .get(HOMES_URL)
      .then((response) => setHomes(Array.isArray(response.data) ? response.data : []))
      .catch(() => setFailed(true));
  }, []);

  const shown = useMemo(
    () =>
      (homes || []).filter(
        (home) =>
          (material === 'all' || (material === 'stone') === isStone(home)) &&
          (!floors || home.floors === floors)
      ),
    [homes, material, floors]
  );

  const reset = () => {
    setMaterial('all');
    setFloors(0);
  };

  return (
    <section className="section section--tint" id="homes">
      <div className="container">
        <div className="section__head">
          <div>
            <p className="eyebrow">Каталог</p>
            <h2 className="section__title">Проекты домов</h2>
          </div>
          <p className="section__lead">
            Откройте проект, чтобы посмотреть фото и планировки, выбрать комплектацию и сразу
            оставить заявку.
          </p>
        </div>

        <div className="filters">
          <Segmented label="Материал" options={MATERIALS} value={material} onChange={setMaterial} />
          <Segmented label="Этажность" options={FLOORS} value={floors} onChange={setFloors} />
          {homes && (
            <span className="filters__count" aria-live="polite">
              {shown.length} {plural(shown.length, ['проект', 'проекта', 'проектов'])}
            </span>
          )}
        </div>

        {failed && (
          <p className="empty">
            Не удалось загрузить каталог. Обновите страницу или позвоните нам:{' '}
            <a href={CONTACT_PHONE_LINK}>{CONTACT_PHONE}</a>.
          </p>
        )}

        {!homes && !failed && (
          <div className="grid" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div className="skeleton" key={i} />
            ))}
          </div>
        )}

        {homes && shown.length === 0 && (
          <p className="empty">
            Нет проектов с такими параметрами.
            <button type="button" className="link-btn" onClick={reset}>
              Сбросить фильтры
            </button>
          </p>
        )}

        {shown.length > 0 && (
          <div className="grid">
            {shown.map((home) => (
              <HouseCard key={home.id} home={home} onOpen={() => setOpen(home)} />
            ))}
          </div>
        )}
      </div>

      {open && (
        <HouseModal
          home={open}
          onClose={() => setOpen(null)}
          onOrder={(comment) => {
            setOpen(null);
            onOrder(comment);
          }}
        />
      )}
    </section>
  );
};

export default Catalog;
