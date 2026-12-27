// Playground for the models: /model.html?house=kd-11&season=winter&evening&still
// Scripts call window.shoot, see scripts/ for the pictures of the catalogue.
import { OrthographicCamera, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import type { Season } from '../moods';
import { houses } from './houses';
import { createViewer, type Viewer } from './viewer';

const q = new URLSearchParams(window.location.search);
let canvas = document.getElementById('c') as HTMLCanvasElement;
let viewer: Viewer | null = null;

const open = (name: string, season: Season, evening: boolean, still: boolean) => {
  viewer?.dispose();
  const next = canvas.cloneNode() as HTMLCanvasElement;
  canvas.replaceWith(next);
  canvas = next;
  viewer = createViewer(canvas, { house: houses[name], season, evening, still });
  Object.assign(window, { viewer });
  return viewer;
};

type Shot = {
  house: string;
  size?: [number, number];
  season?: Season;
  evening?: boolean;
  az?: number;
  el?: number;
  // A facade without perspective: the side, pixels per metre, metres at the middle of the picture.
  facade?: { side: 'n' | 's' | 'e' | 'w'; scale: number; at: [number, number] };
  // A camera found from a photo: position, turn, focal length in pixels of the given size, and how
  // far the horizon is moved up or down.
  photo?: {
    p: [number, number, number];
    q: [number, number, number, number];
    f: number;
    shift?: number;
  };
};

const shoot = (shot: Shot) => {
  const [w, h] = shot.size || [960, 640];
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const view = open(shot.house, shot.season || 'summer', Boolean(shot.evening), true);
  if (shot.facade) {
    const { side, scale, at } = shot.facade;
    const camera = new OrthographicCamera(
      -w / 2 / scale,
      w / 2 / scale,
      h / 2 / scale,
      -h / 2 / scale,
      0.1,
      200
    );
    const out = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[side];
    const u = at[0];
    camera.position.set(out[0] ? out[0] * 60 : u, at[1], out[1] ? out[1] * 60 : u);
    camera.lookAt(out[0] ? 0 : u, at[1], out[1] ? 0 : u);
    view.debug.shoot(camera, true);
  } else if (shot.photo) {
    const { p, q: turn, f, shift = 0 } = shot.photo;
    const camera = new PerspectiveCamera(
      (2 * Math.atan(h / 2 / f) * 180) / Math.PI,
      w / h,
      0.3,
      400
    );
    camera.position.copy(new Vector3(...p));
    camera.quaternion.copy(new Quaternion(...turn));
    camera.projectionMatrix.elements[9] = (2 * shift) / h;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    view.debug.shoot(camera);
  } else {
    const { view: usual } = houses[shot.house];
    view.debug.turn(shot.az ?? usual.az, shot.el ?? usual.el ?? 9);
  }
  return canvas.toDataURL('image/jpeg', 0.9);
};

Object.assign(window, { shoot, open, houses });

if (q.has('house')) {
  const view = open(
    q.get('house') as string,
    (q.get('season') as Season) || 'summer',
    q.has('evening'),
    q.has('still')
  );
  let at: [number, number] | null = null;
  window.addEventListener('pointerdown', (e) => (at = [e.clientX, e.clientY]));
  window.addEventListener('pointermove', (e) => {
    if (!at) return;
    view.drag(e.clientX - at[0], e.clientY - at[1]);
    at = [e.clientX, e.clientY];
  });
  window.addEventListener('pointerup', () => {
    at = null;
    view.release();
  });
  window.addEventListener('resize', () => view.resize());
}
