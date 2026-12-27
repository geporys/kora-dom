import type { House, Opening, P2, Side, Style } from '../types';

// БП-150, by its facades. They are drawn as a mirror image of the plan, and so is the house here:
// the terrace is on the left (−x), its steps are by the gable at the bottom (+z).

const wood = '#e2c39a';
const brown = '#483029';

const timber: Style = {
  wall: { kind: 'beam', color: wood },
  trim: { color: brown, width: 0.07 },
  frame: brown,
  door: '#5c3b2d',
  roof: { kind: 'shingle', color: '#57292e', mix: 0.7 },
  fascia: '#4c3832',
  soffit: '#5a463d',
  gutter: '#6f747b',
  post: '#4c342d',
  rail: '#523c36',
  deck: '#8d7766',
  plinth: { kind: 'rubble', color: '#b0968a' },
  woodGrain: 0.5,
};

// Both gables look the same: two wide windows and glass under the ridge.
const gable = (on: Side, at: number): Opening[] => [
  { on, at, u: [2.53, 6.33], y: [0.5, 2.3], v: [0.19, 0.5, 0.81] },
  { on, at, u: [2.53, 6.33], y: [3.1, 4.98], v: [0.19, 0.5, 0.81] },
  {
    on,
    at,
    u: [2.28, 6.64],
    y: [5.13, 6.4],
    top: [5.15, 4.46, 6.4, 5.15],
    v: [0.5],
    trim: false,
  },
];
// Bars that the format does not know: the wide post in the middle, short bars in the side sashes.
const bars = (z: number) => [
  { a: [4.43, 0.55, z], b: [4.43, 2.25, z], size: [0.2, 0.09] as P2, color: brown },
  { a: [4.43, 3.15, z], b: [4.43, 4.93, z], size: [0.2, 0.09] as P2, color: brown },
  ...[1.09, 3.64].flatMap((y) => [
    { a: [2.58, y, z], b: [3.25, y, z], size: [0.07, 0.07] as P2, color: brown },
    { a: [5.61, y, z], b: [6.28, y, z], size: [0.07, 0.07] as P2, color: brown },
  ]),
];
// Ends of the purlins over the corners of the gable.
const purlins = (z: number, out: number, low: P2) =>
  ([low, [2.26, 4.98], [6.68, 4.98], [8.83, 3.72]] as P2[]).flatMap(([x, y]) => [
    { a: [x, y, z], b: [x, y, z + out * 0.62], size: [0.19, 0.21] as P2, color: wood },
    {
      a: [x, y - 0.21, z],
      b: [x, y - 0.21, z + out * 0.44],
      size: [0.19, 0.21] as P2,
      color: wood,
    },
  ]);
const post = (z: number) => ({ at: [-1.6, z] as P2, y: [0, 2.72] as P2, size: 0.19 });
const rail = (from: number, to: number, posts: number) => ({
  a: [-1.6, from] as P2,
  b: [-1.6, to] as P2,
  h: 1.05,
  kind: 'glass' as const,
  posts,
});

export const bp150: House = {
  base: 0.57,
  style: timber,
  bodies: [
    {
      plan: [
        [0.99, 0],
        [8.93, 0],
        [8.93, 9.9],
        [0, 9.9],
        [0, 4.08],
        [0.99, 4.08],
      ],
    },
    // The beam from the corner of the house to the edge of the roof.
    {
      plan: [
        [-1.72, 9.71],
        [0.02, 9.71],
        [0.02, 9.89],
        [-1.72, 9.89],
      ],
      y: [2.84],
      hanging: true,
      wall: { kind: 'siding', color: wood, step: 0.24 },
    },
  ],
  openings: [
    ...gable('s', 9.9),
    ...gable('n', 0),
    { on: 'e', u: [7.16, 9.01], y: [1.06, 1.98] },
    { on: 'e', u: [5.17, 6.08], y: [1.55, 3.4] },
    { on: 'e', u: [1.14, 3.47], y: [1.06, 1.98], v: [0.5] },
    { on: 'w', at: 0.99, u: [1.68, 3.55], y: [0, 2.26], v: [0.5], h: [0.26] },
    { on: 'w', at: 0, u: [4.9, 5.85], y: [0, 2.1], kind: 'door' },
    { on: 'w', at: 0, u: [7.02, 7.93], y: [0.6, 2.2] },
  ],
  roofs: [
    {
      kind: 'gable',
      along: 'z',
      span: [-0.44, 10.69],
      ridge: [4.46, 6.81],
      k: 0.575,
      eave: [6.95, 4.9],
      depth: 0.4,
    },
  ],
  decks: [
    { x: [-1.75, 0], z: [0, 9.05], lay: 'x' },
    { x: [0, 0.99], z: [0, 4.08], lay: 'x' },
  ],
  posts: [post(0.1), post(4.26), post(6.54), post(8.87)],
  beams: [
    { a: [-1.6, 2.8, -0.38], b: [-1.6, 2.8, 9.9], size: [0.18, 0.2] },
    ...(bars(9.86) as House['beams'] & {}),
    ...(bars(0.04) as House['beams'] & {}),
    ...(purlins(9.8, 1, [0.1, 3.72]) as House['beams'] & {}),
    ...(purlins(0.1, -0.7, [1.09, 4.3]) as House['beams'] & {}),
    // The window in the roof.
    { a: [0.78, 4.73, 5.5], b: [2.29, 5.6, 5.5], size: [0.82, 0.12], color: '#59626d' },
    { a: [0.9, 4.81, 5.5], b: [2.17, 5.54, 5.5], size: [0.62, 0.13], color: '#8fb0d6' },
  ],
  // Behind the logs in the inner corner.
  boxes: [{ x: [1, 1.11], y: [0, 4.2], z: [4.09, 4.2], color: wood }],
  rails: [
    rail(0.2, 4.16, 5),
    rail(4.36, 6.44, 3),
    rail(6.64, 8.77, 3),
    { a: [-1.5, 0.1], b: [0.73, 0.1], h: 1.05, kind: 'glass', posts: 3 },
  ],
  steps: [
    { x: [-1.7, -0.06], z: [9.05, 9.95], to: 's', count: 3, kind: 'stone', color: '#a3897d' },
  ],
  stubs: [
    { on: 's', at: 9.9, u: 2.26 },
    { on: 's', at: 9.9, u: 6.68 },
    { on: 'n', at: 0, u: 2.26 },
    { on: 'n', at: 0, u: 6.68 },
    { on: 'e', at: 8.93, u: 4.2 },
    { on: 'e', at: 8.93, u: 6.57 },
    { on: 'w', at: 0, u: 6.57 },
  ],
  pipes: [
    [8.93, 0.1, 'e'],
    [8.93, 9.8, 'e'],
    [-1.7, 0.1, 'w'],
    [-1.7, 8.87, 'w'],
  ],
  lamps: [
    [-0.7, 2.2, 2.4],
    [-0.8, 2.2, 6.8],
  ],
  view: { az: 120, el: 6, sun: 18 },
};
