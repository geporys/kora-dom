import React, { useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import Gallery from './Gallery';
import InfoDialog from './InfoDialog';
import useDialog from './useDialog';
import { usePresence } from './motion';
import { Close } from './icons';
import { INFO, timberKit } from './data';
import { isStone, materialLabel, metaLine, optionPrice, plural } from './util';

const IMG = 'https://storage.yandexcloud.net/for-projects/kora-dom/lamess';

const GROUPS = [
  {
    name: 'size',
    legend: 'Брус',
    options: [
      { value: '', label: '145×145', img: `${IMG}/ds145.png` },
      { value: 'LSize', label: '145×195', img: `${IMG}/ds195.png` },
    ],
  },
  {
    name: 'bowl',
    legend: 'Угол',
    options: [
      { value: '', label: 'Тёплый угол', img: `${IMG}/hotCorn.png`, info: 'warmCorner' },
      { value: 'Bowl', label: 'В чашу', img: `${IMG}/bowl.png`, info: 'bowl' },
    ],
  },
  {
    name: 'drying',
    legend: 'Влажность',
    options: [
      { value: '', label: 'Естественная влажность', info: 'naturalHumidity' },
      { value: 'Drying', label: 'Камерная сушка', info: 'chamberDrying' },
    ],
  },
];

const INITIAL = { size: '', bowl: '', drying: '' };

const HouseModal = ({ home, shown, onClose, onOrder }) => {
  const panelRef = useRef(null);
  const onKeyDown = useDialog(panelRef, onClose);
  const [choice, setChoice] = useState(INITIAL);
  const [info, setInfo] = useState(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [infoMounted, infoShown] = usePresence(infoOpen);
  const openInfo = (key) => {
    setInfo(INFO[key]);
    setInfoOpen(true);
  };

  const stone = isStone(home);
  const groups = stone
    ? []
    : GROUPS.filter((group) => group.name !== 'size' || home.timberChoice !== false);
  const price = optionPrice(home, choice);

  const order = () => {
    const options = stone
      ? ''
      : `${home.timberChoice === false ? '' : `${choice.size ? '145x195' : '145x145'} / `}${
          choice.bowl ? 'Чаша присутствует' : 'Чаша отсутствует'
        } / ${choice.drying ? 'Камерная сушка' : 'Естественная влажность'} / `;
    onOrder(`${home.title} / ${options}${price} ₽`);
  };

  const specs = [
    home.size && { label: 'Площадь', value: `${home.size} м²` },
    home.rooms && {
      label: plural(home.rooms, ['Спальня', 'Спальни', 'Спален']),
      value: home.rooms,
    },
    home.floors && { label: plural(home.floors, ['Этаж', 'Этажа', 'Этажей']), value: home.floors },
  ].filter(Boolean);

  return ReactDOM.createPortal(
    <div
      className={`modal${shown ? ' is-shown' : ''}`}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        className="modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="house-title"
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <button
          type="button"
          className="modal__close"
          aria-label="Закрыть"
          onClick={onClose}
          data-autofocus
        >
          <Close />
        </button>
        <div className="modal__gallery">
          <Gallery images={home.imgs} title={home.title} />
        </div>
        <div className="modal__info">
          <div className="modal__scroll">
            <span className={`badge${stone ? ' badge--stone' : ''}`}>{materialLabel(home)}</span>
            <h2 id="house-title" className="modal__title">
              {home.title}
            </h2>
            <p className="modal__desc">{metaLine(home)}</p>

            {specs.length > 0 && (
              <dl className="specs">
                {specs.map((spec) => (
                  <div key={spec.label}>
                    <dt>{spec.label}</dt>
                    <dd>{spec.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {home.about && <p className="modal__about">{home.about}</p>}

            {groups.map((group) => (
              <fieldset className="options-group" key={group.name}>
                <legend className="modal__h">{group.legend}</legend>
                <div className="options">
                  {group.options.map((option) => {
                    const checked = choice[group.name] === option.value;
                    const id = `opt-${group.name}-${option.value || 'base'}`;
                    return (
                      <div key={id} className={`opt${checked ? ' opt--checked' : ''}`}>
                        <label htmlFor={id}>
                          <input
                            id={id}
                            type="radio"
                            name={group.name}
                            value={option.value}
                            checked={checked}
                            onChange={() => setChoice({ ...choice, [group.name]: option.value })}
                          />
                          <span className="opt__radio" aria-hidden="true" />
                          {option.label}
                          {option.img && <img className="opt__img" src={option.img} alt="" />}
                        </label>
                        {option.info && (
                          <button
                            type="button"
                            className="link-btn opt__more"
                            onClick={() => openInfo(option.info)}
                          >
                            Подробнее
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            <h3 className="modal__h">Кровля и фундамент</h3>
            <ul className="rows">
              <li>
                <span>Кровля</span>
                <span>Уточняется по телефону</span>
              </li>
              <li>
                <span>Фундамент</span>
                <span>Уточняется по телефону</span>
              </li>
            </ul>

            <h3 className="modal__h">Что входит в заказ</h3>
            {stone ? (
              <p className="modal__desc">Уточняется по телефону</p>
            ) : (
              <ul className="kit">
                {timberKit(choice.size).map((item) => (
                  <li key={item.text}>
                    {item.text}
                    {item.info && (
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => openInfo(item.info)}
                      >
                        Подробнее
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="modal__bar">
            <div>
              <span className="modal__bar-label">
                {groups.length ? 'Цена с выбранными опциями' : 'Цена'}
              </span>
              <span className="modal__bar-price">{price} ₽</span>
            </div>
            <button type="button" className="btn btn--primary" onClick={order}>
              Заказать
            </button>
          </div>
        </div>
      </div>
      {infoMounted && info && (
        <InfoDialog info={info} shown={infoShown} onClose={() => setInfoOpen(false)} />
      )}
    </div>,
    document.body
  );
};

export default HouseModal;
