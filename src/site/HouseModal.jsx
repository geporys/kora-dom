import React, { useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import Gallery from './Gallery';
import InfoDialog from './InfoDialog';
import useDialog from './useDialog';
import { usePresence } from './motion';
import { Close } from './icons';
import { INFO, timberKit } from './data';
import { isTimber, materialLabel, metaLine, money, optionPrice } from './util';
import { nb } from './typo';
import { CONTACT_PHONE, CONTACT_PHONE_LINK } from '../contacts';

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

const HouseModal = ({ home, startIndex = 0, shown, onClose, onOrder }) => {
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

  // Brick and frame houses have no options and one price.
  const timber = isTimber(home);
  const groups = timber
    ? GROUPS.filter((group) => group.name !== 'size' || home.timberChoice !== false)
    : [];
  const price = optionPrice(home, choice);

  const order = () => {
    const options = timber
      ? `${home.timberChoice === false ? '' : `${choice.size ? '145x195' : '145x145'} / `}${
          choice.bowl ? 'Чаша присутствует' : 'Чаша отсутствует'
        } / ${choice.drying ? 'Камерная сушка' : 'Естественная влажность'} / `
      : '';
    onOrder(`${home.title} / ${options}${price} ₽`);
  };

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
        <div className="modal__head">
          <h2 id="house-title" className="modal__title">
            {home.title}
          </h2>
          <span className="badge badge--soft">{materialLabel(home)}</span>
          <button
            type="button"
            className="modal__close"
            aria-label="Закрыть"
            onClick={onClose}
            data-autofocus
          >
            <Close />
          </button>
        </div>
        <div className="modal__gallery">
          <Gallery images={home.imgs} title={home.title} startIndex={startIndex} />
        </div>
        <div className="modal__body">
          <p className="modal__desc">{nb(metaLine(home))}</p>

          {home.about && <p className="modal__about">{nb(home.about)}</p>}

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
                        {nb(option.label)}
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

          {timber && (
            <>
              <h3 className="modal__h">Что входит в заказ</h3>
              <ul className="kit">
                {timberKit(choice.size).map((item) => (
                  <li key={item.text}>
                    {nb(item.text)}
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
            </>
          )}
          <p className="modal__note">
            {nb(
              timber
                ? 'Кровлю и фундамент подбираем под ваш участок — уточните по телефону'
                : 'Комплектацию, кровлю и фундамент подбираем под ваш участок — уточните по телефону'
            )}{' '}
            <a href={CONTACT_PHONE_LINK}>{CONTACT_PHONE.replace(/ /g, '\u00a0')}</a>.
          </p>
        </div>
        <div className="modal__bar">
          <span className="modal__bar-price" aria-live="polite">
            {money(price)}
          </span>
          <button type="button" className="btn btn--primary" onClick={order}>
            Заказать
          </button>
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
