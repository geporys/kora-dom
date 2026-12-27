import { useRef, useState, type PointerEvent, type RefObject } from 'react';
import type { Stage } from '../scene/stage';
import type { Look } from '../scene/moods';
import {
  MATERIAL_LABELS,
  materialsOf,
  metaLine,
  plural,
  priceText,
  startingPrice,
  type Home,
  type Material,
} from '../lib/homes';
import { nb } from '../lib/typo';
import { Segmented } from './bits';
import { ArrowRight, Turn } from './icons';

// The house of the first screen in three materials, and the project each of them shows. Name,
// size and price come from the catalogue; these are used until it has loaded.
const LOOKS: Record<Look, { title: string; meta: string; price: string }> = {
  timber: { title: 'БП-90', meta: '90 м², 1 этаж, 2 комнаты', price: 'от 2 260 000 ₽' },
  frame: { title: 'КД-11', meta: '77 м², 1 этаж, 3 спальни', price: 'от 5 000 000 ₽' },
  stone: { title: 'КД-10', meta: '1 этаж, большая терраса', price: 'от 7 000 000 ₽' },
};
const OPTIONS = (['timber', 'frame', 'stone'] as Look[]).map((value) => ({
  value,
  label: MATERIAL_LABELS[value],
}));

type HeroProps = {
  stage: RefObject<Stage | null>;
  live: boolean;
  homes: Home[] | null;
  look: Look;
  onLook: (look: Look) => void;
  onOpen: (home: Home) => void;
  onCatalog: (material: Material) => void;
};

export const Hero = ({ stage, live, homes, look, onLook, onOpen, onCatalog }: HeroProps) => {
  const [turned, setTurned] = useState(false);
  const grab = useRef<{ x: number; id: number } | null>(null);

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    grab.current = { x: e.clientX, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (!grab.current || grab.current.id !== e.pointerId) return;
    const dx = e.clientX - grab.current.x;
    grab.current.x = e.clientX;
    if (dx) {
      stage.current?.drag((dx / window.innerWidth) * 640);
      if (!turned) setTurned(true);
    }
  };
  const onUp = () => {
    grab.current = null;
    stage.current?.release();
  };

  const home = homes?.find((item) => item.title === LOOKS[look].title);
  const price = home && startingPrice(home);
  const same = homes?.filter((item) => materialsOf(item).includes(look)).length;
  const caption = {
    title: home?.title || LOOKS[look].title,
    meta: (home && metaLine(home)) || LOOKS[look].meta,
    price: price ? priceText(price) : LOOKS[look].price,
  };

  return (
    <section className="hero window" id="top">
      <div
        className={`hero__grab${live ? ' is-live' : ''}`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      />
      <div className={`badge hero__hint${live && !turned ? ' is-shown' : ''}`} aria-hidden="true">
        <Turn size={18} /> Поверните дом
      </div>
      <div className="hero__in wrap">
        <h1 className="hero__title">{nb('Производство и строительство домов')}</h1>
        <div className="hero__panel">
          <Segmented quiet label="Материал дома" options={OPTIONS} value={look} onChange={onLook} />
          <button
            type="button"
            className="hero__project"
            disabled={!home}
            onClick={() => home && onOpen(home)}
          >
            <span className="hero__name">{caption.title}</span>
            <span className="hero__price">{nb(caption.price)}</span>
            <span className="hero__meta">{nb(caption.meta)}</span>
            <span className="hero__more">Открыть проект</span>
          </button>
          <button type="button" className="btn btn--primary" onClick={() => onCatalog(look)}>
            {same
              ? `Показать ${same}\u00a0${plural(same, ['проект', 'проекта', 'проектов'])}`
              : 'Показать проекты'}
            <ArrowRight />
          </button>
        </div>
      </div>
    </section>
  );
};
