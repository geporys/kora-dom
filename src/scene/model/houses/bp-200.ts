import type { Beam, Box, House, P2, P3, Screen, Style } from '../types';

// БП-200. Sizes of the plan, heights of the facades. The front with the two-storey windows is at
// +z, the veranda goes around its left corner; its roof has a ridge over the front wall.

const wood = '#c9a27d';
const white = '#f1efec';
const dark = '#7c4c3e';

const honey: Style = {
  wall: { kind: 'beam', color: wood },
  trim: { color: white, width: 0.1 },
  frame: white,
  door: white,
  roof: { kind: 'shingle', color: '#4b3832', mix: 0.8 },
  fascia: '#d5a878',
  soffit: '#c39767',
  gutter: '#5d3831',
  post: '#d0a474',
  rail: dark,
  deck: '#b0865f',
  plinth: { kind: 'rubble', color: '#a5a28f' },
  woodGrain: 0.5,
};

// Dark laths under the windows of both gables.
const laths = (x: number, [z0, z1]: P2, y: P2): Screen => ({
  a: [x, z0],
  b: [x, z1],
  y,
  color: dark,
  step: 0.114,
  width: 0.055,
});
// And in the gap between the tall windows of the front.
const ladder = (low: number, high: number): Box[] =>
  Array.from({ length: Math.round((high - low) / 0.1) }, (_, i) => ({
    x: [5.95, 6.08],
    y: [low + i * 0.1, low + i * 0.1 + 0.052],
    z: [9.08, 9.105],
    color: dark,
    pattern: 'wood',
    lay: 'x',
  }));
// Beams: the ends of purlins under the eaves, and the frame of the veranda.
const log = (a: P3, b: P3, high: number): Beam => ({ a, b, size: [0.19, high], color: wood });
const post = (x: number, z: number) => ({ at: [x, z] as P2, y: [-0.62, 2.36] as P2, size: 0.19 });

export const bp200: House = {
  base: 0.64,
  style: honey,
  bodies: [
    {
      plan: [
        [0, 0],
        [12.02, 0],
        [12.02, 7.57],
        [8.23, 7.57],
        [8.23, 9.08],
        [3.83, 9.08],
        [3.83, 7.57],
        [0, 7.57],
      ],
      roofs: [0, 1],
    },
  ],
  openings: [
    // The front: two storeys of glass between the verandas.
    { on: 's', at: 9.08, u: [4.28, 5.86], y: [0.38, 2.47], grid: [2, 2] },
    { on: 's', at: 9.08, u: [6.17, 7.75], y: [0.38, 2.47], grid: [2, 2] },
    { on: 's', at: 9.08, u: [4.28, 5.86], y: [3.04, 5.13], top: [4.2, 5.13], grid: [2, 2] },
    { on: 's', at: 9.08, u: [6.17, 7.75], y: [3.04, 5.13], top: [5.13, 4.2], grid: [2, 2] },
    { on: 's', at: 7.57, u: [1.2, 2.78], y: [0.38, 2.47], grid: [2, 2] },
    { on: 's', at: 7.57, u: [9.23, 10.81], y: [0.38, 2.47], grid: [2, 2] },
    // Right gable.
    { on: 'e', u: [1.91, 3.43], y: [0.95, 2.47], grid: [2, 2] },
    { on: 'e', u: [4.14, 5.66], y: [0.95, 2.47], grid: [2, 2] },
    { on: 'e', u: [1.91, 3.43], y: [3.8, 5.13], top: [4.5, 5.13], grid: [2, 2] },
    { on: 'e', u: [4.14, 5.66], y: [3.8, 5.13], top: [5.13, 4.5], grid: [2, 2] },
    // Left gable: two glass doors to the veranda.
    { on: 'w', u: [1.9, 3.43], y: [0.95, 2.47], grid: [2, 2] },
    { on: 'w', u: [1.9, 3.43], y: [3.8, 5.13], top: [4.5, 5.13], grid: [2, 2] },
    { on: 'w', u: [4.14, 5.66], y: [3.8, 5.13], top: [5.13, 4.5], grid: [2, 2] },
    { on: 'w', u: [4.38, 5.27], y: [0, 2.28], grid: [2, 3] },
    { on: 'w', u: [5.99, 6.88], y: [0, 2.28], grid: [2, 3] },
    // The back.
    { on: 'n', u: [4.5, 5.26], y: [1.9, 3.99], grid: [2, 3] },
    { on: 'n', u: [6.76, 7.52], y: [0.95, 2.47], grid: [2, 2] },
    { on: 'n', u: [9.26, 10.79], y: [0.95, 2.47], grid: [2, 2] },
  ],
  roofs: [
    {
      kind: 'gable',
      along: 'x',
      span: [-0.81, 12.84],
      ridge: [3.785, 6.42],
      k: 0.443,
      eave: [4.2, 4.18],
      depth: 0.45,
    },
    {
      kind: 'gable',
      along: 'z',
      span: [3.85, 9.87],
      ridge: [6.03, 6.4],
      k: 0.706,
      eave: [2.61, 2.61],
      depth: 0.47,
    },
    // Verandas.
    {
      kind: 'gable',
      along: 'x',
      span: [-1.79, 4.13],
      ridge: [7.5, 3.41],
      k: 0.182,
      eave: [[[-1.79, 0.05, 4]], 3.68],
      depth: 0.3,
      open: true,
    },
    {
      kind: 'shed',
      x: [7.94, 12.37],
      z: [7.5, 11.18],
      down: 's',
      y: 3.41,
      k: 0.182,
      depth: 0.3,
      open: true,
    },
  ],
  decks: [
    { x: [-1.575, 3.83], z: [7.57, 10.98], thick: 0.32, lay: 'x' },
    { x: [3.83, 8.23], z: [9.08, 10.98], thick: 0.32, lay: 'x' },
    { x: [8.23, 12.02], z: [7.57, 10.98], thick: 0.32, lay: 'x' },
    { x: [-1.575, 0], z: [3.68, 7.57], thick: 0.32, lay: 'x' },
  ],
  posts: [
    post(-1.467, 3.77),
    post(-1.467, 7.47),
    post(-1.467, 10.88),
    post(3.925, 10.88),
    post(8.134, 10.88),
    post(11.92, 10.88),
    { at: [-1.467, 7.47], y: [2.66, 3.1], size: 0.19 },
  ],
  beams: [
    // The veranda.
    log([-1.82, 2.39, 10.88], [4.12, 2.39, 10.88], 0.2),
    log([7.94, 2.39, 10.88], [12.34, 2.39, 10.88], 0.2),
    log([-1.467, 2.515, 3.5], [-1.467, 2.515, 10.96], 0.33),
    log([3.925, 2.515, 9], [3.925, 2.515, 10.96], 0.33),
    log([8.134, 2.515, 9], [8.134, 2.515, 10.96], 0.33),
    log([11.92, 2.515, 7.5], [11.92, 2.515, 10.96], 0.33),
    log([-1.75, 2.515, 3.77], [0.05, 2.515, 3.77], 0.33),
    // Purlins.
    ...[-0.62, 12.64].flatMap((end): Beam[] => {
      const wall = end < 0 ? 0.05 : 11.97;
      return [
        log([wall, 5.72, 3.785], [end, 5.72, 3.785], 0.46),
        log([wall, 4.13, 0.1], [end, 4.13, 0.1], 0.38),
        log([wall, 4.13, 7.47], [end, 4.13, 7.47], 0.38),
      ];
    }),
    log([6.03, 5.68, 9], [6.03, 5.68, 9.66], 0.44),
    log([3.925, 4.24, 9], [3.925, 4.24, 9.66], 0.38),
    log([8.134, 4.24, 9], [8.134, 4.24, 9.66], 0.38),
    // Middle laths of the screens.
    ...[-0.02, 12.04].flatMap((x): Beam[] => [
      { a: [x, 0.02, 2.67], b: [x, 0.94, 2.67], size: [0.05, 0.05], color: dark },
      { a: [x, 2.6, 2.67], b: [x, 3.68, 2.67], size: [0.05, 0.05], color: dark },
    ]),
    { a: [12.04, 0.02, 4.9], b: [12.04, 0.94, 4.9], size: [0.05, 0.05], color: dark },
    { a: [12.04, 2.6, 4.9], b: [12.04, 3.68, 4.9], size: [0.05, 0.05], color: dark },
  ],
  rails: [
    { a: [-1.38, 10.92], b: [3.82, 10.92], h: 0.88, kind: 'slats', posts: 4 },
    { a: [8.24, 10.92], b: [11.82, 10.92], h: 0.88, kind: 'slats', posts: 3 },
    { a: [11.96, 7.72], b: [11.96, 10.78], h: 0.88, kind: 'slats', posts: 3 },
    { a: [-1.5, 7.57], b: [-1.5, 10.78], h: 0.88, kind: 'slats', posts: 3 },
  ],
  screens: [
    laths(12.045, [1.84, 3.51], [0.02, 0.94]),
    laths(12.045, [1.84, 3.51], [2.58, 3.7]),
    laths(12.045, [4.06, 5.74], [0.02, 0.94]),
    laths(12.045, [4.06, 5.74], [2.58, 3.7]),
    laths(-0.025, [1.84, 3.51], [0.02, 0.94]),
    laths(-0.025, [1.84, 3.51], [2.58, 3.7]),
  ],
  boxes: [
    ...ladder(0.3, 2.6),
    ...ladder(2.92, 5.25),
    // Behind the logs in the inner corners.
    { x: [3.84, 3.95], y: [0, 4.3], z: [7.46, 7.56], color: wood },
    { x: [8.11, 8.22], y: [0, 4.3], z: [7.46, 7.56], color: wood },
  ],
  steps: [
    { x: [3.83, 8.23], z: [10.98, 11.98], to: 's', count: 3, kind: 'board' },
    { x: [-2.55, -1.575], z: [3.68, 7.61], to: 'w', count: 3, kind: 'board' },
  ],
  stubs: [
    { on: 'e', u: 3.77 },
    { on: 'w', u: 3.77 },
    { on: 'n', u: 3.925 },
    { on: 'n', u: 8.134 },
  ],
  pipes: [
    [0.28, 0, 'n'],
    [11.75, 0, 'n'],
    [-1.47, 10.98, 's'],
    [11.92, 10.98, 's'],
    [-1.47, 3.67, 'n'],
  ],
  lamps: [
    [1.9, 2.5, 9.2],
    [10.2, 2.5, 9.2],
    [-0.8, 2.5, 5.6],
  ],
  view: { az: 60, el: 7, sun: 38 },
};
