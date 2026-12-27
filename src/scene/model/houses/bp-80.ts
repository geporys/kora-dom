import type { House, P2, Style } from '../types';

// БП-80. The front with the balcony looks down the plan (+z), the rear balcony up.

const wood = '#cfa57a';
const dark = '#3f4245';
const slate = '#5c5f62';

const honey: Style = {
  wall: { kind: 'beam', color: wood },
  frame: dark,
  door: dark,
  roof: { kind: 'shingle', color: '#54575c' },
  fascia: '#d6b089',
  soffit: '#cb9f70',
  gutter: '#4a4d50',
  post: wood,
  rail: '#3a3d40',
  deck: '#d0a877',
  plinth: { kind: 'rubble', color: slate },
};

const bars = (a: P2, b: P2, y: number) => ({ a, b, y, h: 0.84, kind: 'bars' as const });
// The dark metal strip over the boards of the gables.
const strip = (z: number, side: -1 | 1) => ({
  a: [3, 6.92, z] as [number, number, number],
  b: [3 + side * 3.63, 5.155, z] as [number, number, number],
  size: [0.05, 0.13] as P2,
  color: '#63676b',
});

export const bp80: House = {
  base: 0.61,
  style: honey,
  bodies: [
    {
      plan: [
        [-0.1, -0.1],
        [6.1, -0.1],
        [6.1, 7.9],
        [2.9, 7.9],
        [2.9, 6.98],
        [-0.1, 6.98],
      ],
    },
  ],
  // Tops of the cut windows lie at a joint of the logs (5.51), or the course above has a gap.
  openings: [
    // The front.
    { on: 's', at: 7.9, u: [3.25, 4.27], y: [0.19, 2.64] },
    { on: 's', at: 7.9, u: [4.73, 5.76], y: [0.19, 2.64] },
    { on: 's', at: 7.9, u: [3.25, 4.27], y: [3.2, 5.44] },
    { on: 's', at: 7.9, u: [4.78, 5.8], y: [3.2, 5.51], top: [5.51, 5.01] },
    // The terrace and the balcony over it.
    { on: 's', at: 6.98, u: [0.27, 2.7], y: [0, 2.64], v: [0.34, 0.68] },
    {
      on: 's',
      at: 6.98,
      u: [0.27, 2.7],
      y: [3.24, 5.51],
      top: [4.97, 1.46, 5.51, 5.51],
      v: [0.4, 0.7],
    },
    // The sides.
    { on: 'w', u: [0.73, 2.15], y: [0.25, 2.7] },
    { on: 'w', u: [5.65, 6.68], y: [0.25, 2.7] },
    { on: 'e', u: [0.7, 2.13], y: [0.25, 2.7] },
    // The rear balcony.
    {
      on: 'n',
      u: [3.28, 5.77],
      y: [3.3, 5.51],
      top: [5.51, 4.56, 5.51, 4.93],
      v: [0.31, 0.59],
    },
  ],
  roofs: [
    {
      kind: 'gable',
      along: 'z',
      span: [-1.44, 8.71],
      ridge: [3, 6.98],
      k: 0.486,
      eave: [3.63, 3.63],
      depth: 0.3,
    },
  ],
  decks: [
    { x: [-0.12, 2.9], z: [6.98, 8.08] },
    { x: [-0.1, 2.9], z: [6.98, 7.9], y: 3.24, thick: 0.27, lay: 'x' },
    { x: [2.9, 6.1], z: [-1.4, -0.1], y: 3.3, thick: 0.33, lay: 'x' },
  ],
  posts: [{ at: [0, 7.8], y: [0, 5.2], size: 0.19 }],
  beams: [
    // Logs under the balconies, crossed at the corner.
    { a: [-0.3, 3.05, 7.8], b: [2.9, 3.05, 7.8], size: [0.19, 0.34] },
    { a: [0, 3.13, 6.98], b: [0, 3.13, 8.08], size: [0.18, 0.33] },
    { a: [0.09, 5.12, 7.8], b: [2.9, 5.12, 7.8], size: [0.19, 0.155] },
    // Purlins under the overhangs.
    { a: [0, 5.08, -1.36], b: [0, 5.08, 8.63], size: [0.19, 0.24] },
    { a: [6, 5.08, -1.36], b: [6, 5.08, 8.63], size: [0.19, 0.24] },
    { a: [3, 6.54, -1.36], b: [3, 6.54, 8.63], size: [0.19, 0.2] },
    strip(-1.47, -1),
    strip(-1.47, 1),
    strip(8.74, -1),
    strip(8.74, 1),
  ],
  rails: [
    bars([0.1, 7.8], [2.88, 7.8], 3.24),
    bars([0, 7.24], [0, 7.7], 3.24),
    bars([2.95, -1.35], [6.05, -1.35], 3.3),
    bars([2.95, -1.35], [2.95, -0.1], 3.3),
    bars([6.05, -1.35], [6.05, -0.1], 3.3),
  ],
  stubs: [
    { on: 's', at: 7.9, u: 4.51 },
    { on: 'n', u: 3 },
    { on: 'w', u: 2.4 },
    { on: 'w', u: 5.39, y: [0, 3.04] },
    { on: 'e', u: 2.4, y: [0, 3.04] },
    { on: 'e', u: 5.4, y: [2.66, 9] },
  ],
  // Stone steps with boards on top.
  boxes: [
    { x: [-0.12, 2.9], y: [-0.9, -0.24], z: [8.02, 8.52], color: slate, pattern: 'rubble' },
    { x: [-0.12, 2.9], y: [-0.9, -0.45], z: [8.5, 8.96], color: slate, pattern: 'rubble' },
    {
      x: [-0.14, 2.92],
      y: [-0.24, -0.2],
      z: [8.06, 8.54],
      color: '#d0a877',
      pattern: 'wood',
      lay: 'x',
    },
    {
      x: [-0.14, 2.92],
      y: [-0.45, -0.41],
      z: [8.5, 8.98],
      color: '#d0a877',
      pattern: 'wood',
      lay: 'x',
    },
  ],
  pipes: [
    [-0.1, 0.17, 'w'],
    [-0.1, 7.07, 'w'],
    [6.1, 0.17, 'e'],
    [6.1, 7.63, 'e'],
  ],
  lamps: [
    [1.4, 2.6, 7.4],
    [1.4, 5, 7.4],
  ],
  view: { az: 128, el: 7, sun: -12 },
};
