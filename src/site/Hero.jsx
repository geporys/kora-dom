import React from 'react';
import heroImg from './img/hero.jpg';
import { ArrowRight } from './icons';
import { nb } from './typo';

const STORAGE = 'https://storage.yandexcloud.net/for-projects/kora-dom';

// Each picture opens the house it shows, found by the picture's address in home.json.
// The big one is a local copy of БП-150's first photo, so it loads with the page.
const SHOTS = [
  {
    photo: `${STORAGE}/home1/img11.png`,
    src: heroImg,
    alt: 'Дом из профилированного бруса с мансардой и террасой',
  },
  { photo: `${STORAGE}/houses/dom2-6.jpg`, alt: 'Двухэтажный дом из кирпича' },
  { photo: `${STORAGE}/houses/dom8-1.jpg`, alt: 'Дом с панорамными окнами и террасой' },
];

const FACTS = [
  { value: 'Полный цикл', label: 'своё производство: от лесозаготовки до домокомплекта' },
  { value: '1–3 месяца', label: 'в среднем занимает строительство дома из бруса' },
  { value: 'До 5 лет', label: 'гарантия на построенный дом' },
  { value: 'По России', label: 'доставка домокомплекта из Костромы' },
];

const Hero = ({ onOrder, onOpenHouse }) => (
  <section className="hero" id="top">
    <div className="container">
      <div className="hero__grid">
        <div>
          <h1 className="hero__title">{nb('Производство и строительство домов')}</h1>
          <p className="hero__lead">
            {nb(
              'Собственное производство полного цикла в Костроме — от лесозаготовки до отгрузки домокомплекта. Строим дома из бруса и кирпича, а также каркасные. Доставляем по России.'
            )}
          </p>
          <div className="hero__actions">
            <a className="btn btn--primary" href="#homes">
              Смотреть проекты <ArrowRight className="btn__arrow" />
            </a>
            <button type="button" className="btn btn--ghost" onClick={() => onOrder()}>
              Оставить заявку
            </button>
          </div>
        </div>
        <div className="hero__media">
          {SHOTS.map((shot, i) => (
            <button
              key={shot.photo}
              type="button"
              className={`hero__shot${i === 0 ? ' hero__shot--main' : ''}`}
              aria-label={`${shot.alt}: открыть проект`}
              onClick={() => onOpenHouse(shot.photo)}
            >
              {i === 0 ? (
                <img src={shot.src} alt="" width="1201" height="901" />
              ) : (
                <img crossOrigin="anonymous" src={shot.photo} alt="" loading="lazy" />
              )}
              {i === 0 && <span className="badge badge--on-photo">Брус, кирпич, каркас</span>}
            </button>
          ))}
        </div>
      </div>
      <div className="facts">
        {FACTS.map((fact) => (
          <div className="fact" key={fact.value}>
            <div className="fact__value">{nb(fact.value)}</div>
            <div className="fact__label">{nb(fact.label)}</div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default Hero;
