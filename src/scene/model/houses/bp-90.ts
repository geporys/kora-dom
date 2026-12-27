import type { Beam, House, Opening, P2, P3, Side, Style } from '../types';

// БП-90, the house of the first screen (see ../house.ts) for its card in the catalogue: the plan is
// the same, the heights and the porch follow the facades. x runs from the back wall to the terrace,
// the entrance is at +z. y = 0 is the bottom of the walls, the floors are one course higher.

const wood = '#e1c8a1';
const brown = '#96604a';
const FLOOR = 0.19;

const pine: Style = {
  wall: { kind: 'beam', color: wood },
  trim: { color: brown, width: 0.1 },
  frame: '#84523f',
  door: '#7c4d3b',
  roof: { kind: 'tile', color: '#6f4c47', mix: 0.2 },
  fascia: '#9c6248',
  soffit: '#a36c4c',
  gutter: '#5f3a2f',
  post: brown,
  rail: brown,
  deck: '#b59174',
  plinth: { kind: 'rubble', color: '#b3b5b7' },
  woodGrain: 0.5,
};

const tall = (on: Side, u: P2, cols = 2): Opening => ({ on, u, y: [0.38, 2.47], grid: [cols, 3] });
// Light timber: purlins and the frame over the terrace.
const log = (a: P3, b: P3, high: number): Beam => ({ a, b, size: [0.19, high], color: wood });
const purlins = (from: number, to: number) => [
  ...[0, 8].map((z) => log([from, 3.18, z], [to, 3.18, z], 0.28)),
  ...[2.4, 5.6].map((z) => log([from, 4.26, z], [to, 4.26, z], 0.28)),
  log([from, 5.03, 4], [to, 5.03, 4], 0.26),
];

export const bp90: House = {
  base: 0.34,
  style: pine,
  bodies: [
    {
      plan: [
        [-0.085, -0.085],
        [12.575, -0.085],
        [12.575, 8.085],
        [-0.085, 8.085],
      ],
    },
  ],
  openings: [
    // The terrace: a glass door, a window on each side, glass under the roof.
    tall('e', [0.84, 2.07]),
    tall('e', [5.93, 7.16]),
    { on: 'e', u: [3.07, 4.93], y: [FLOOR, 2.47], v: [0.5], grid: [4, 2] },
    { on: 'e', u: [3.04, 4.96], y: [3.04, 4.62], top: [4.05, 4, 4.62, 4.05], v: [0.5] },
    { on: 'e', u: [0.82, 2.07], y: [3.04, 3.8], top: [3.2, 3.78] },
    { on: 'e', u: [5.93, 7.18], y: [3.04, 3.8], top: [3.78, 3.2] },
    // Entrance side.
    { on: 's', u: [5.77, 6.52], y: [FLOOR, 2.28], grid: [2, 1] },
    tall('s', [8.54, 11.45], 3),
    // The bedrooms at the back, the bathroom and the kitchen.
    tall('w', [1.04, 2.96]),
    tall('w', [5.04, 6.96]),
    { on: 'n', u: [6.44, 7.15], y: [1.33, 2.28] },
    { on: 'n', u: [8.74, 11.65], y: [1.33, 1.71], v: [0.5] },
  ],
  roofs: [
    {
      kind: 'gable',
      along: 'x',
      span: [-0.8, 15.8],
      ridge: [4, 5.59],
      k: 0.466,
      eave: [
        4.83,
        [
          [-0.8, 2.89, 4.83],
          [2.89, 8.1, 5.62],
          [8.1, 15.8, 4.83],
        ],
      ],
      depth: 0.41,
    },
  ],
  decks: [
    // The terrace and the porch, each with a stone step around.
    { x: [12.5, 14.93], z: [-0.12, 8.12], y: FLOOR, lay: 'z' },
    { x: [12.5, 15.17], z: [-0.17, 8.17], y: 0, floor: 'stone', color: '#a8a9aa' },
    { x: [3.2, 7.7], z: [8.05, 9.17], y: FLOOR, lay: 'x' },
    { x: [3.2, 7.7], z: [8.05, 9.55], y: 0, floor: 'stone', color: '#a8a9aa' },
  ],
  posts: [
    ...[0, 2.4, 5.6, 8].map((z) => ({ at: [15.01, z] as P2, y: [0.02, 3.1] as P2, size: 0.195 })),
    { at: [15.01, 2.4], y: [3.38, 4.13], size: 0.19 },
    { at: [15.01, 5.6], y: [3.38, 4.13], size: 0.19 },
    { at: [15.01, 4], y: [4.44, 4.92], size: 0.18 },
  ],
  beams: [
    ...purlins(12.4, 15.45),
    ...purlins(0.1, -0.5),
    log([15.01, 3.245, -0.15], [15.01, 3.245, 8.15], 0.27),
    log([15.01, 4.32, 2.35], [15.01, 4.32, 5.65], 0.26),
    // The console of the porch roof.
    ...[3.49, 7.49].flatMap((x) => [
      log([x, 2.57, 8], [x, 2.57, 9.36], 0.26),
      log([x, 2.35, 8], [x, 2.35, 8.68], 0.18),
    ]),
    log([2.98, 2.64, 9.1], [8.02, 2.64, 9.1], 0.27),
  ],
  stubs: [
    { on: 'e', u: 2.4 },
    { on: 'e', u: 5.6 },
    { on: 'w', u: 4 },
    { on: 's', u: 3.49 },
    { on: 's', u: 7.49 },
    { on: 'n', u: 3.49 },
    { on: 'n', u: 7.49 },
  ],
  pipes: [
    [0.17, 8.085, 's'],
    [12.27, 8.085, 's'],
    [0.17, -0.085, 'n'],
    [12.27, -0.085, 'n'],
  ],
  lamps: [
    [13.8, 2.7, 4],
    [5.5, 2.4, 8.6],
  ],
  view: { az: 38, el: 6, sun: 38 },
};
