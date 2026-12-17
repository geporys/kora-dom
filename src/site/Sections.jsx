import React, { useState } from 'react';
import { ABOUT, ADVANTAGES, FAQ, REASONS } from './data';
import { Check } from './icons';

const AboutCard = ({ item, index }) => {
  const [open, setOpen] = useState(false);
  return (
    <article className="about-card">
      <span className="about-card__num">0{index + 1}</span>
      <h3 className="about-card__title">{item.title}</h3>
      <p className={`about-card__text${open ? '' : ' about-card__text--clamped'}`}>{item.text}</p>
      <button
        type="button"
        className="link-btn"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        {open ? 'Свернуть' : 'Читать полностью'}
      </button>
    </article>
  );
};

export const About = () => (
  <section className="section section--pine" id="about">
    <div className="container">
      <div className="section__head">
        <div>
          <p className="eyebrow">О компании</p>
          <h2 className="section__title">Сами производим, проектируем и строим</h2>
        </div>
        <p className="section__lead">
          Kora-dom — производственное предприятие полного цикла из Костромы. Весь путь дома, от леса
          до готовых стен, проходит через наши руки.
        </p>
      </div>
      <div className="about-grid">
        {ABOUT.map((item, index) => (
          <AboutCard key={item.title} item={item} index={index} />
        ))}
      </div>
      <ul className="reasons" aria-label="Почему выбирают нас">
        {REASONS.map((reason) => (
          <li key={reason}>
            <span className="icon-dot">
              <Check />
            </span>
            {reason}
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export const Advantages = () => (
  <section className="section" id="advantages">
    <div className="container">
      <div className="section__head">
        <div>
          <p className="eyebrow">Преимущества</p>
          <h2 className="section__title">Почему дом из бруса</h2>
        </div>
        <p className="section__lead">
          Профилированный брус из северного костромского леса: тёплый, быстрый в сборке и красивый
          без отделки.
        </p>
      </div>
      <div className="adv-grid">
        {ADVANTAGES.map((item, index) => (
          <article className="adv" key={item.title}>
            <span className="adv__num">0{index + 1}</span>
            <h3 className="adv__title">{item.title}</h3>
            <p className="adv__text">{item.text}</p>
          </article>
        ))}
      </div>
    </div>
  </section>
);

const FAQ_VISIBLE = 6;

export const Faq = () => {
  const [all, setAll] = useState(false);
  const items = all ? FAQ : FAQ.slice(0, FAQ_VISIBLE);
  return (
    <section className="section section--tint" id="questions">
      <div className="container">
        <div className="section__head">
          <div>
            <p className="eyebrow">Вопросы и ответы</p>
            <h2 className="section__title">Частые вопросы</h2>
          </div>
        </div>
        <div className="faq">
          {items.map((item) => (
            <details className="faq__item" key={item.question}>
              <summary>
                {item.question}
                <span className="faq__icon" aria-hidden="true" />
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
          {!all && FAQ.length > FAQ_VISIBLE && (
            <button type="button" className="btn btn--ghost faq__more" onClick={() => setAll(true)}>
              Показать все вопросы ({FAQ.length})
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
