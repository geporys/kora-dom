import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import HouseModal from './HouseModal';
import { Reveal, afterExit, usePresence } from './motion';
import { CONTACT_PHONE, CONTACT_PHONE_LINK } from '../contacts';
import { isStone, materialLabel, metaLine, money, plural, startingPrice } from './util';
import { nb } from './typo';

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

// The label sits next to the control, not inside it.
const Filter = ({ id, label, options, value, onChange }) => (
  <div className="filter">
    <span className="filter__label" id={id}>
      {label}
    </span>
    <Segmented labelledBy={id} options={options} value={value} onChange={onChange} />
  </div>
);

const Segmented = ({ labelledBy, options, value, onChange }) => (
  <div className="segmented" role="group" aria-labelledby={labelledBy}>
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
  return (
    <button type="button" className="card" onClick={onOpen}>
      <div className="card__media">
        <img src={home.imgs[0]} alt="" loading="lazy" />
        <span className="badge badge--on-photo">{materialLabel(home)}</span>
      </div>
      <div className="card__body">
        <div className="card__row">
          <h3 className="card__title">{home.title}</h3>
          {price && (
            <span className="card__price">
              {price.from ? 'от\u00a0' : ''}
              {money(price.value)}
            </span>
          )}
        </div>
        <p className="card__meta">{nb(metaLine(home))}</p>
      </div>
    </button>
  );
};

const Catalog = ({ onOrder }) => {
  const [homes, setHomes] = useState(null);
  const [failed, setFailed] = useState(false);
  const [material, setMaterial] = useState('all');
  const [floors, setFloors] = useState(0);
  // The selected house stays while its dialog animates out.
  const [selected, setSelected] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [modalMounted, modalShown] = usePresence(isOpen);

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
        <Reveal as="h2" className="section__title">
          Проекты домов
          {homes && (
            <span className="section__count" aria-live="polite">
              {'\u00a0'}
              {shown.length}
              <span className="sr-only">
                {' '}
                {plural(shown.length, ['проект', 'проекта', 'проектов'])}
              </span>
            </span>
          )}
        </Reveal>

        <div className="filters">
          <Filter
            id="filter-material"
            label="Материал"
            options={MATERIALS}
            value={material}
            onChange={setMaterial}
          />
          <Filter
            id="filter-floors"
            label="Этажность"
            options={FLOORS}
            value={floors}
            onChange={setFloors}
          />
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
          <div className="grid" key={`${material}-${floors}`}>
            {shown.map((home, index) => (
              <Reveal className="grid__item" key={home.id} delay={(index % 3) * 80}>
                <HouseCard
                  home={home}
                  onOpen={() => {
                    setSelected(home);
                    setIsOpen(true);
                  }}
                />
              </Reveal>
            ))}
          </div>
        )}
      </div>

      {modalMounted && selected && (
        <HouseModal
          key={selected.id}
          home={selected}
          shown={modalShown}
          onClose={() => setIsOpen(false)}
          onOrder={(comment) => {
            setIsOpen(false);
            // Scroll to the form once the dialog has closed and released the page.
            afterExit(() => onOrder(comment), 60);
          }}
        />
      )}
    </section>
  );
};

export default Catalog;
