import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { modelPicture } from '../lib/homes';
import { reducedMotion } from '../lib/motion';
import { canDraw } from '../lib/webgl';
import type { Viewer } from '../scene/model';
import { Moon, Replay, Snowflake, Turn } from './icons';

export const loadModels = () => import('../scene/model');

// The house of a card in 3D: it is put together on its plot, then can be turned.
export const ModelView = ({
  slug,
  title,
  active,
}: {
  slug: string;
  title: string;
  active: boolean;
}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const [state, setState] = useState<'loading' | 'ready' | 'off'>('loading');
  const [winter, setWinter] = useState(false);
  const [evening, setEvening] = useState(false);
  const [turned, setTurned] = useState(false);

  useEffect(() => {
    const view = canvas.current;
    if (!view || !canDraw()) {
      setState('off');
      return undefined;
    }
    let gone = false;
    const observer = new ResizeObserver(() => viewer.current?.resize());
    // The wheel brings the camera closer; on a narrow screen it scrolls the card.
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && window.matchMedia('(max-width: 860px)').matches) return;
      e.preventDefault();
      viewer.current?.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)));
    };
    loadModels()
      .then(({ createViewer, houses }) => {
        if (gone) return;
        viewer.current = createViewer(view, {
          house: houses[slug],
          season: 'summer',
          evening: false,
          still: reducedMotion(),
          onReady: () => setState('ready'),
        });
        observer.observe(view);
        view.addEventListener('wheel', onWheel, { passive: false });
      })
      .catch(() => !gone && setState('off'));
    return () => {
      gone = true;
      observer.disconnect();
      view.removeEventListener('wheel', onWheel);
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [slug]);
  useEffect(() => viewer.current?.pause(!active), [active, state]);

  const drag = (dx: number, dy: number) => {
    viewer.current?.drag(dx, dy);
    setTurned(true);
  };
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    const before = fingers.current.get(e.pointerId);
    if (!before) return;
    const now = { x: e.clientX, y: e.clientY };
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const far = (p: typeof now) => Math.hypot(p.x - other.x, p.y - other.y);
      viewer.current?.zoom(far(now) / Math.max(1, far(before)));
    } else {
      // A finger that goes up or down scrolls the card.
      drag(now.x - before.x, e.pointerType === 'mouse' ? now.y - before.y : 0);
    }
    fingers.current.set(e.pointerId, now);
  };
  const onUp = (e: PointerEvent) => {
    fingers.current.delete(e.pointerId);
    if (!fingers.current.size) viewer.current?.release();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -20, ArrowRight: 20 }[e.key];
    if (!step) return;
    viewer.current?.turn(step);
    setTurned(true);
  };

  const live = state === 'ready';
  return (
    <div className={`model${live ? ' is-ready' : ''}${active ? ' is-shown' : ''}`}>
      <img
        className="model__still"
        src={modelPicture(slug, 'cover')}
        alt={`${title} — 3D-модель`}
      />
      {state !== 'off' && (
        <canvas
          ref={canvas}
          className="model__canvas"
          tabIndex={0}
          role="img"
          aria-label={`${title} — 3D-модель, поворачивается стрелками`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onKeyDown={onKeyDown}
        />
      )}
      {live && (
        <>
          <span className={`badge model__hint${turned ? '' : ' is-shown'}`} aria-hidden="true">
            <Turn size={18} /> Поверните дом
          </span>
          <div className="model__tools">
            <button
              type="button"
              className="tool"
              aria-label="Собрать дом ещё раз"
              title="Собрать ещё раз"
              onClick={() => viewer.current?.replay()}
            >
              <Replay size={18} />
            </button>
            <button
              type="button"
              className="tool"
              aria-label="Зима"
              title="Зима"
              aria-pressed={winter}
              onClick={() => {
                viewer.current?.setSeason(winter ? 'summer' : 'winter');
                setWinter(!winter);
              }}
            >
              <Snowflake size={18} />
            </button>
            <button
              type="button"
              className="tool"
              aria-label="Вечер"
              title="Вечер"
              aria-pressed={evening}
              onClick={() => {
                viewer.current?.setEvening(!evening);
                setEvening(!evening);
              }}
            >
              <Moon size={18} />
            </button>
          </div>
        </>
      )}
    </div>
  );
};
