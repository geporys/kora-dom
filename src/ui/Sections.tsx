import { useState } from 'react';
import { ADVANTAGES, FAQ } from '../content/data';
import { Reveal } from '../lib/motion';
import { nb } from '../lib/typo';
import { Bolt, Coin, Leaf, Ruler, Shield, Tree } from './icons';
import beams from '../img/works/beams.webp';
import saw from '../img/works/saw.webp';
import stacks from '../img/works/stacks.webp';

const ICONS = [Ruler, Shield, Bolt, Coin, Tree, Leaf];
// Three rows, each with two advantages and a photo from the yard.
const ROWS = [
  { photo: beams, alt: 'Торцы профилированного бруса' },
  { photo: saw, alt: 'Распиловка брёвен на производстве' },
  { photo: stacks, alt: 'Штабели бруса на складе зимой' },
];

export const Advantages = () => (
  <section className="section" id="advantages">
    <div className="wrap">
      <Reveal as="h2" className="title">
        {nb('Почему дом из бруса')}
      </Reveal>
      <div className="bento">
        {ROWS.map(({ photo, alt }, row) => [
          <Reveal key={photo} as="figure" className={`bento__photo bento__photo--${row}`}>
            <img src={photo} alt={alt} width="1200" height="800" loading="lazy" />
          </Reveal>,
          ...ADVANTAGES.slice(row * 2, row * 2 + 2).map((item, i) => {
            const Icon = ICONS[row * 2 + i];
            return (
              <Reveal as="article" className="bento__text" key={item.title} delay={(i + 1) * 70}>
                <Icon size={28} />
                <h3>{nb(item.title)}</h3>
                <p>{nb(item.text)}</p>
              </Reveal>
            );
          }),
        ])}
      </div>
    </div>
  </section>
);

const FAQ_VISIBLE = 6;

export const Faq = () => {
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set());
  const toggle = (index: number) =>
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(index)) next.add(index);
      return next;
    });

  return (
    <section className="section" id="questions">
      <div className="wrap">
        <Reveal as="h2" className="title">
          Частые вопросы
        </Reveal>
        <div className="faq">
          {FAQ.map((item, i) => {
            const shown = open.has(i);
            const late = i >= FAQ_VISIBLE;
            return (
              <div
                key={item.question}
                className={`faq__item${shown ? ' is-open' : ''}${late ? ' faq__item--late' : ''}`}
                hidden={late && !all}
                style={late ? { animationDelay: `${(i - FAQ_VISIBLE) * 45}ms` } : undefined}
              >
                <h3>
                  <button
                    type="button"
                    id={`faq-${i}-q`}
                    aria-expanded={shown}
                    aria-controls={`faq-${i}-a`}
                    onClick={() => toggle(i)}
                  >
                    {nb(item.question)}
                    <span className="faq__sign" aria-hidden="true" />
                  </button>
                </h3>
                <div
                  className="faq__a"
                  id={`faq-${i}-a`}
                  role="region"
                  aria-labelledby={`faq-${i}-q`}
                  inert={!shown}
                >
                  <div>
                    <p>{nb(item.answer)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {!all && (
          <button type="button" className="btn btn--line more" onClick={() => setAll(true)}>
            Показать все вопросы ({FAQ.length})
          </button>
        )}
      </div>
    </section>
  );
};

export const MapSection = () => (
  <section className="section" id="contacts">
    <div className="wrap">
      <Reveal as="h2" className="title">
        {nb('Приезжайте на производство')}
      </Reveal>
      <Reveal>
        <iframe
          className="map"
          title="KORA DOM на Яндекс Картах"
          src="https://yandex.ru/map-widget/v1/?z=12&ol=biz&oid=63026981809"
          loading="lazy"
          allowFullScreen
        />
      </Reveal>
    </div>
  </section>
);
