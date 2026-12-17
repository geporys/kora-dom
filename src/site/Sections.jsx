import React, { useState } from 'react';
import { ABOUT, ADVANTAGES, FAQ, REASONS } from './data';
import { Bolt, Check, Coin, Factory, House, Leaf, Pencil, Ruler, Shield, Tree } from './icons';
import { Reveal } from './motion';
import { nb } from './typo';

const ABOUT_ICONS = [Factory, Pencil, House];
const ADVANTAGE_ICONS = [Ruler, Shield, Bolt, Coin, Tree, Leaf];

// One layout for both feature blocks: icon, title, text.
const Features = ({ items, icons, dark }) => (
  <div className={`features${dark ? ' features--dark' : ''}`}>
    {items.map((item, index) => {
      const Icon = icons[index] || Check;
      return (
        <Reveal as="article" className="feature" key={item.title} delay={(index % 3) * 80}>
          <span className="feature__icon">
            <Icon size={24} />
          </span>
          <h3 className="feature__title">{nb(item.title)}</h3>
          <p className="feature__text">{nb(item.text)}</p>
        </Reveal>
      );
    })}
  </div>
);

export const About = () => (
  <section className="section section--pine" id="about">
    <div className="container">
      <Reveal as="h2" className="section__title">
        {nb('Сами производим, проектируем и строим')}
      </Reveal>
      <Features items={ABOUT} icons={ABOUT_ICONS} dark />
      <Reveal as="ul" className="reasons" aria-label="Почему выбирают нас">
        {REASONS.map((reason) => (
          <li key={reason}>
            <span className="icon-dot icon-dot--sm">
              <Check size={18} />
            </span>
            {nb(reason)}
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
        {nb('Почему дом из бруса')}
      </Reveal>
      <Features items={ADVANTAGES} icons={ADVANTAGE_ICONS} />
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
          {nb(item.question)}
          <span className="faq__icon" aria-hidden="true" />
        </button>
      </h3>
      <div className="faq__a" id={`${id}-a`} role="region" aria-labelledby={`${id}-q`}>
        <div className="faq__a-inner">
          <p>{nb(item.answer)}</p>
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
