import React, { useState } from 'react';
import { ABOUT, ADVANTAGES, FAQ, REASONS } from './data';
import { Check } from './icons';
import { Reveal } from './motion';

export const About = () => (
  <section className="section section--pine" id="about">
    <div className="container">
      <Reveal as="h2" className="section__title">
        Сами производим, проектируем и строим
      </Reveal>
      <div className="about-grid">
        {ABOUT.map((item, index) => (
          <Reveal as="article" className="about-card" key={item.title} delay={index * 80}>
            <span className="about-card__num">0{index + 1}</span>
            <h3 className="about-card__title">{item.title}</h3>
            <p className="about-card__text">{item.text}</p>
          </Reveal>
        ))}
      </div>
      <Reveal as="ul" className="reasons" aria-label="Почему выбирают нас">
        {REASONS.map((reason) => (
          <li key={reason}>
            <span className="icon-dot icon-dot--sm">
              <Check size={18} />
            </span>
            {reason}
          </li>
        ))}
      </Reveal>
    </div>
  </section>
);

export const Advantages = () => (
  <section className="section" id="advantages">
    <div className="container">
      <Reveal as="h2" className="section__title">
        Почему дом из бруса
      </Reveal>
      <Reveal className="adv-grid">
        {ADVANTAGES.map((item, index) => (
          <article className="adv" key={item.title}>
            <span className="adv__num">0{index + 1}</span>
            <h3 className="adv__title">{item.title}</h3>
            <p className="adv__text">{item.text}</p>
          </article>
        ))}
      </Reveal>
    </div>
  </section>
);

const FAQ_VISIBLE = 6;

const FaqItem = ({ item, index, open, isNew, onToggle }) => {
  const id = `faq-${index}`;
  return (
    <div
      className={`faq__item${open ? ' faq__item--open' : ''}${isNew ? ' faq__item--new' : ''}`}
      style={isNew ? { animationDelay: `${(index - FAQ_VISIBLE) * 50}ms` } : undefined}
    >
      <h3 className="faq__q">
        <button
          type="button"
          id={`${id}-q`}
          aria-expanded={open}
          aria-controls={`${id}-a`}
          onClick={onToggle}
        >
          {item.question}
          <span className="faq__icon" aria-hidden="true" />
        </button>
      </h3>
      <div className="faq__a" id={`${id}-a`} role="region" aria-labelledby={`${id}-q`}>
        <div className="faq__a-inner">
          <p>{item.answer}</p>
        </div>
      </div>
    </div>
  );
};

export const Faq = () => {
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(() => new Set());
  const items = all ? FAQ : FAQ.slice(0, FAQ_VISIBLE);

  const toggle = (index) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });

  return (
    <section className="section section--tint" id="questions">
      <div className="container">
        <Reveal as="h2" className="section__title">
          Частые вопросы
        </Reveal>
        <Reveal className="faq">
          {items.map((item, index) => (
            <FaqItem
              key={item.question}
              item={item}
              index={index}
              open={open.has(index)}
              isNew={all && index >= FAQ_VISIBLE}
              onToggle={() => toggle(index)}
            />
          ))}
        </Reveal>
        {!all && FAQ.length > FAQ_VISIBLE && (
          <button type="button" className="btn btn--ghost faq__more" onClick={() => setAll(true)}>
            Показать все вопросы ({FAQ.length})
          </button>
        )}
      </div>
    </section>
  );
};
