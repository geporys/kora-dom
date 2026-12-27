import type { Beam, House, P2, Style } from '../types';

// БП-101. The plan as drawn: the terrace with the balcony at the bottom (+z), on the left.

const wood = '#dccab0';
const brown = '#4f3a34';
const red = '#8e3e42';
const pink = '#b27c82';

const pale: Style = {
  wall: { kind: 'beam', color: wood },
  trim: { color: brown, width: 0.11, head: 0.1 },
  frame: brown,
  door: '#40322e',
  roof: { kind: 'tile', color: red, mix: 0.12 },
  fascia: '#6a5a54',
  soffit: '#7a5f52',
  gutter: '#a0626a',
  post: brown,
  rail: brown,
  deck: '#a77f58',
  plinth: { kind: 'rubble', color: '#b7ad98' },
  woodGrain: 0.7,
};

const k = 0.84;
const front = { x: 3.46, y: 7.72, low: -0.72, high: 8.6 };
const back = { x: 2.63, y: 7.027, low: -0.72, high: 6.13 };

// The red strip along a gable.
const strips = (z: number, { x, y, low, high }: typeof front): Beam[] =>
  [low, high].map((end) => ({
    a: [x, y - 0.1, z],
    b: [end, y - 0.1 - Math.abs(end - x) * k, z],
    size: [0.05, 0.15],
    color: pink,
  }));
// Logs one over another, in the colour of the walls.
const logs = (a: P2, b: P2, from: number, count: number): Beam[] =>
  Array.from({ length: count }, (_, i) => {
    const y = from + 0.23 * (i + 0.5);
    return { a: [a[0], y, a[1]], b: [b[0], y, b[1]], size: [0.2, 0.23], color: wood };
  });
const purlin = (x: number, y: P2, from: number): Beam => ({
  a: [x, (y[0] + y[1]) / 2, from],
  b: [x, (y[0] + y[1]) / 2, 8.2],
  size: [0.2, y[1] - y[0]],
  color: wood,
});

export const bp101: House = {
  base: 0.47,
  style: pale,
  bodies: [
    {
      plan: [
        [-0.1, -0.1],
        [5.6, -0.1],
        [5.6, 1.9],
        [8.1, 1.9],
        [8.1, 7.6],
        [3.4, 7.6],
        [3.4, 5.6],
        [-0.1, 5.6],
      ],
      roofs: [1, 2],
    },
    // The gable over the lower roof.
    {
      plan: [
        [2.4, 1.9],
        [5.6, 1.9],
        [5.6, 2.1],
        [2.4, 2.1],
      ],
      y: [4.37],
      wall: { kind: 'siding', color: wood, step: 0.19 },
      hanging: true,
      roofs: [0],
    },
  ],
  openings: [
    // The front.
    { on: 's', at: 7.6, u: [4.07, 5.17], y: [1.1, 2.54], v: [0.5] },
    { on: 's', at: 7.6, u: [6.32, 7.42], y: [1.1, 2.54], v: [0.5] },
    { on: 's', at: 7.6, u: [4.04, 5.14], y: [3.88, 5.32], v: [0.5] },
    // The terrace and the balcony.
    { on: 'w', at: 3.4, u: [6.07, 7.05], y: [0.2, 2.4], kind: 'door' },
    { on: 'w', at: 3.4, u: [6.07, 7.05], y: [3.23, 5.3] },
    { on: 's', at: 5.6, u: [1.9, 3], y: [3.88, 5.32], v: [0.5] },
    // The left side.
    { on: 'w', at: -0.1, u: [2.89, 3.97], y: [1.23, 2.68], v: [0.5] },
    // The back.
    { on: 'n', at: -0.1, u: [1, 2.55], y: [1.12, 2.56], v: [0.5] },
    { on: 'n', at: -0.1, u: [4.12, 5.02], y: [2.72, 4.18] },
    { on: 'n', at: -0.1, u: [1.88, 2.98], y: [3.88, 5.34], v: [0.5] },
  ],
  // The left slopes of both parts lie in one plane, so the lower roof carries all of it.
  roofs: [
    {
      kind: 'gable',
      along: 'z',
      span: [1.47, 8.25],
      ridge: [front.x, front.y],
      k,
      eave: [front.x - back.x + 0.2, front.high - front.x],
      depth: 0.42,
      gutter: false,
    },
    {
      kind: 'gable',
      along: 'z',
      span: [-0.78, 8.25],
      ridge: [back.x, back.y],
      k,
      eave: [back.x - back.low, [[-0.78, 1.95, back.high - back.x]]],
      depth: 0.42,
    },
    // Inside the first one: the walls of the front part end here, not under the overhang.
    {
      kind: 'gable',
      along: 'z',
      span: [1.89, 8.2],
      ridge: [front.x, front.y - 0.04],
      k,
      eave: [1, 5.06],
      depth: 0.38,
      gutter: false,
    },
  ],
  decks: [
    { x: [-0.12, 3.4], z: [5.6, 7.6], y: 0.2 },
    { x: [0, 3.4], z: [5.6, 7.45], y: 3.23, thick: 0.08 },
  ],
  boxes: [
    // The ceiling of the terrace.
    { x: [0, 3.4], y: [2.9, 3.15], z: [5.6, 7.42], color: wood, pattern: 'wood', lay: 'x' },
    // The foot of the flue.
    { x: [2.1, 2.46], y: [5.9, 6.85], z: [3.79, 4.15], color: pink },
    { x: [2.15, 2.41], y: [6.8, 7.1], z: [3.84, 4.1], color: pink },
  ],
  posts: [
    { at: [0, 7.5], y: [0.23, 2.62], size: 0.18 },
    { at: [1.64, 7.5], y: [0.23, 2.62], size: 0.18 },
    { at: [0, 5.72], y: [0.2, 1.3], size: 0.12 },
    { at: [0, 7.5], y: [3.31, 4.15], size: 0.18 },
    { at: [1.64, 7.5], y: [3.31, 5.55], size: 0.18 },
  ],
  beams: [
    // The logs of the terrace and of the balcony, crossed at the corner.
    ...logs([-0.32, 7.5], [3.4, 7.5], 0, 1),
    ...logs([0, 5.6], [0, 7.78], -0.02, 1),
    ...logs([-0.32, 7.5], [3.4, 7.5], 2.62, 3),
    ...logs([0, 5.6], [0, 7.78], 2.74, 2),
    // The tie over the balcony.
    ...logs([1.6, 7.5], [3.4, 7.5], 5.6, 1),
    ...logs([1.98, 7.5], [3.4, 7.5], 5.83, 1),
    purlin(0, [4.1, 4.46], 5.6),
    purlin(1.64, [5.5, 5.84], 5.6),
    purlin(3.5, [6.88, 7.29], 7),
    purlin(5.3, [5.5, 5.8], 7),
    purlin(8, [3.18, 3.54], 7),
    ...strips(8.3, front),
    ...strips(1.42, { ...front, low: 2.6 }),
    ...strips(-0.83, back),
    // The gutter of the right slope.
    { a: [8.67, 3.32, 1.47], b: [8.67, 3.32, 8.25], size: [0.12, 0.1], color: pink },
  ],
  rails: [
    { a: [0.09, 7.5], b: [1.55, 7.5], y: 0.23, h: 1, kind: 'bars' },
    { a: [0, 5.78], b: [0, 7.41], y: 0.21, h: 1.02, kind: 'bars' },
    { a: [0.09, 7.5], b: [1.55, 7.5], y: 3.28, h: 0.75, kind: 'bars' },
    { a: [1.73, 7.5], b: [3.4, 7.5], y: 3.28, h: 0.75, kind: 'bars' },
    { a: [0, 5.6], b: [0, 7.41], y: 3.2, h: 0.83, kind: 'bars' },
  ],
  steps: [{ x: [1.73, 3.5], z: [7.62, 8.62], to: 's', count: 3, y: 0.2, color: '#6a4a3b' }],
  chimneys: [{ at: [2.28, 3.97], size: [0.19, 0.19], top: 8.2, kind: 'metal', color: pink }],
  stubs: [{ on: 'n', at: 1.9, u: 8 }],
  pipes: [
    [-0.1, 0.18, 'w'],
    [-0.1, 5.32, 'w'],
    [8.1, 7.32, 'e'],
    [8.1, 2.18, 'e'],
    [5.6, 0.18, 'e'],
  ],
  lamps: [
    [1.7, 2.6, 6.5],
    [1.9, 5.2, 6.6],
  ],
  view: { az: 118, el: 7, sun: 12 },
};
