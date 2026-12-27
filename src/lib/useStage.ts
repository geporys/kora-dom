import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Area, Cue, Stage } from '../scene/stage';
import type { Season } from '../scene/moods';
import { reducedMotion } from './motion';

export type SceneState = 'loading' | 'ready' | 'off';

// ?scene=off and ?season=summer show what other visitors get: no WebGL, another half of the year.
const asked = (name: string) => new URLSearchParams(window.location.search).get(name);

const canDraw = () => {
  if (asked('scene') === 'off') return false;
  try {
    const context = document.createElement('canvas').getContext('webgl2');
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));

// Runs the 3D house behind the page. Three sections are windows onto it; the rest of the page
// covers it, and then nothing is drawn.
export const useStage = (
  canvas: RefObject<HTMLCanvasElement | null>,
  photo: RefObject<HTMLElement | null>
) => {
  const stage = useRef<Stage | null>(null);
  const [state, setState] = useState<SceneState>('loading');

  useEffect(() => {
    if (!canDraw()) {
      setState('off');
      return undefined;
    }
    let gone = false;
    const byId = (id: string) => document.getElementById(id) as HTMLElement;
    const [hero, story, order] = [byId('top'), byId('about'), byId('order')];

    const find = (root: HTMLElement, selector: string) =>
      root.querySelector(selector) as HTMLElement;
    const title = find(hero, '.hero__title');
    const panel = find(hero, '.hero__panel');
    const card = find(story, '.story__card');
    const orderTitle = find(order, '.title');
    const contacts = find(order, '.contacts');
    const form = find(order, '.form');

    const cue = (): Cue | null => {
      if (document.hidden) return null;
      const w = window.innerWidth;
      const h = window.innerHeight;
      // One column, as in styles.css: the house is above the text, not beside it.
      const narrow = w <= 860;
      const box = (el: HTMLElement) => el.getBoundingClientRect();
      // The picture stands still while its section fills the screen and leaves together with it,
      // or the text would slide over the house.
      const leave = (section: DOMRect) => {
        const shift = Math.min(0, section.bottom - h);
        if (canvas.current) canvas.current.style.transform = shift ? `translateY(${shift}px)` : '';
        return shift;
      };

      const top = box(hero);
      if (top.bottom > 0) {
        if (canvas.current) canvas.current.style.transform = '';
        const floor = box(narrow ? title : panel).top - top.top;
        const area: Area = narrow
          ? { left: 0, top: 76, right: w, bottom: floor - 14 }
          : { left: w * 0.27, top: 84, right: w - 12, bottom: floor - 14 };
        return { chapter: 'hero', p: clamp(-top.top / top.height), area };
      }

      const middle = box(story);
      if (middle.top < h && middle.bottom > 0) {
        const shift = leave(middle);
        const text = box(card);
        const frame = photo.current ? box(photo.current) : null;
        const area: Area = narrow
          ? { left: 0, top: 20, right: w, bottom: h - text.height - 24 }
          : { left: text.right + 16, top: 40, right: w - 16, bottom: h - 40 };
        return {
          chapter: 'story',
          p: clamp(-middle.top / (middle.height - h)),
          area,
          photo: frame
            ? {
                x: frame.left + frame.width / 2,
                y: frame.top + frame.height / 2 - shift,
                scale: frame.width / 1280,
              }
            : undefined,
        };
      }

      const end = box(order);
      if (end.top < h && end.bottom > 0) {
        leave(end);
        const head = box(orderTitle);
        const area: Area = narrow
          ? { left: 0, top: 150, right: w, bottom: h * 0.62 }
          : {
              left: 0,
              top: head.bottom - end.top + 16,
              right: box(form).left - 8,
              bottom: box(contacts).top - end.top - 8,
            };
        return { chapter: 'night', p: clamp(1 - end.top / h), area };
      }
      return null;
    };

    const onResize = () => stage.current?.resize();
    Promise.all([import('../scene/stage'), import('../scene/moods')])
      .then(([{ createStage }, { seasonOf }]) => {
        if (gone || !canvas.current) return;
        const season = asked('season');
        stage.current = createStage(canvas.current, {
          season:
            season === 'summer' || season === 'winter' ? (season as Season) : seasonOf(new Date()),
          still: reducedMotion(),
          cue,
          onReady: () => setState('ready'),
        });
        window.addEventListener('resize', onResize);
      })
      .catch(() => setState('off'));

    return () => {
      gone = true;
      window.removeEventListener('resize', onResize);
      stage.current?.dispose();
      stage.current = null;
    };
  }, [canvas, photo]);

  return { stage, state };
};
