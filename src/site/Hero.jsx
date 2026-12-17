import React from 'react';
import heroImg from './img/hero.jpg';
import { ArrowRight } from './icons';

const PHOTOS = 'https://storage.yandexcloud.net/for-projects/kora-dom/houses';

const FACTS = [
  { value: 'Полный цикл', label: 'своё производство: от лесозаготовки до домокомплекта' },
  { value: '1–3 месяца', label: 'в среднем занимает строительство дома из бруса' },
  { value: 'До 5 лет', label: 'гарантия на построенный дом' },
  { value: 'По России', label: 'доставка домокомплекта из Костромы' },
];

const Hero = ({ onOrder }) => (
  <section className="hero" id="top">
    <div className="container">
      <div className="hero__grid">
        <div>
          <p className="eyebrow">Кострома · доставка по России</p>
          <h1 className="hero__title">Производство и строительство домов</h1>
          <p className="hero__lead">
            Собственное производство полного цикла в Костроме — от лесозаготовки до отгрузки
            домокомплекта. Строим дома из бруса и кирпича.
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
          <img
            className="hero__img hero__img--main"
            src={heroImg}
            alt="Дом из профилированного бруса с мансардой и террасой"
            width="1201"
            height="901"
          />
          <img
            className="hero__img"
            src={`${PHOTOS}/dom2-6.jpg`}
            alt="Двухэтажный дом из кирпича"
            loading="lazy"
          />
          <img
            className="hero__img"
            src={`${PHOTOS}/dom8-1.jpg`}
            alt="Дом с панорамными окнами и террасой"
            loading="lazy"
          />
          <span className="hero__tag">Брус и кирпич</span>
        </div>
      </div>
      <div className="facts">
        {FACTS.map((fact) => (
          <div className="fact" key={fact.value}>
            <div className="fact__value">{fact.value}</div>
            <div className="fact__label">{fact.label}</div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default Hero;
