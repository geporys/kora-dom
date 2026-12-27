import { useEffect, useRef, useState, type RefObject } from 'react';
import { ABOUT, REASONS } from '../content/data';
import { nb } from '../lib/typo';
import { Check, Factory, House, Pencil } from './icons';
import photo from '../img/works/bp-90.webp';

// The house is drawn, sawn and built as the page scrolls (scene/stage.ts). Where each step
// begins, by progress through the section:
const STEPS = [
  { title: 'Проектирование', Icon: Pencil, from: 0 },
  { title: 'Производство', Icon: Factory, from: 0.34 },
  { title: 'Строительство', Icon: House, from: 0.535 },
].map((step) => ({ ...step, text: ABOUT.find((item) => item.title === step.title)?.text || '' }));
const WIPE = [0.905, 0.965];

const clamp = (v: number) => Math.min(1, Math.max(0, v));

type StoryProps = {
  photoRef: RefObject<HTMLElement | null>;
  onOpenHouse: (title: string) => void;
};

export const Story = ({ photoRef, onOpenHouse }: StoryProps) => {
  const section = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [built, setBuilt] = useState(false);
  // Share of the photo shown over the model; the visitor can take the handle over.
  const [wipe, setWipe] = useState(0);
  const held = useRef(false);

  useEffect(() => {
    let queued = false;
    const update = () => {
      queued = false;
      const el = section.current;
      if (!el) return;
      const { top, height } = el.getBoundingClientRect();
      const p = clamp(-top / (height - window.innerHeight));
      let at = 0;
      while (at < STEPS.length - 1 && p >= STEPS[at + 1].from) at += 1;
      setStep(at);
      const to = STEPS[at + 1]?.from ?? 0.97;
      card.current?.style.setProperty(
        '--done',
        String(clamp((p - STEPS[at].from) / (to - STEPS[at].from)))
      );
      const share = clamp((p - WIPE[0]) / (WIPE[1] - WIPE[0]));
      if (share === 0) held.current = false;
      if (!held.current) setWipe(share);
      setBuilt(share > 0);
    };
    const onScroll = () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const goTo = (index: number) => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    // A little into the step, where its picture is complete.
    const p = [0.27, 0.47, 0.8][index];
    window.scrollTo({ top: top + p * (el.offsetHeight - window.innerHeight), behavior: 'smooth' });
  };

  return (
    <section
      ref={section}
      className="story window"
      id="about"
      aria-label="Сами проектируем, производим и строим"
    >
      <div className="story__stick">
        <figure
          ref={photoRef}
          className={`compare${built ? ' is-shown' : ''}`}
          style={{ '--wipe': wipe } as React.CSSProperties}
          aria-label="Построенный дом БП-90"
        >
          <img src={photo} alt="Построенный дом БП-90 из профилированного бруса" loading="lazy" />
          <span className="compare__line" aria-hidden="true" />
          <span className="badge compare__model">Модель</span>
          <span className="badge compare__real">Построенный дом</span>
          <input
            type="range"
            min="0"
            max="100"
            value={Math.round(wipe * 100)}
            aria-label="Сравнить модель и построенный дом"
            tabIndex={built ? 0 : -1}
            onChange={(e) => {
              held.current = true;
              setWipe(Number(e.target.value) / 100);
            }}
          />
        </figure>

        <div className="story__card" ref={card}>
          <h2 className="story__title">{nb('Сами проектируем, производим и строим')}</h2>
          <div className="steps">
            {STEPS.map(({ title, Icon }, i) => (
              <button
                key={title}
                type="button"
                className={`steps__tab${i === step ? ' is-active' : ''}${i < step ? ' is-done' : ''}`}
                aria-pressed={i === step}
                onClick={() => goTo(i)}
              >
                <Icon size={20} />
                <span>{title}</span>
              </button>
            ))}
          </div>
          <div className="story__texts">
            {STEPS.map(({ title, text }, i) => (
              <p key={title} className={i === step ? 'is-active' : undefined}>
                <strong className="story__name">{title}</strong>
                {nb(text)}
              </p>
            ))}
          </div>
          <button
            type="button"
            className="btn btn--line btn--small story__open"
            onClick={() => onOpenHouse('БП-90')}
          >
            Открыть проект БП-90
          </button>
        </div>
      </div>
    </section>
  );
};

export const Reasons = () => (
  <ul className="reasons wrap" aria-label="Почему выбирают нас">
    {REASONS.map((reason) => (
      <li key={reason}>
        <Check size={20} />
        {nb(reason)}
      </li>
    ))}
  </ul>
);
