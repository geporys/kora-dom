import type { Beam, Box, Deck, House, Opening, P2, Rail, Side, Style } from '../types';

// БП-197. Sizes of the plan, windows of the facades. x along the house, the porch is at +z; both
// ends are the same: two wide windows below, a balcony with two doors above.

const wood = '#dab88a';
const white = '#f1efec';

const amber: Style = {
  wall: { kind: 'beam', color: wood },
  trim: { color: white, width: 0.1 },
  frame: white,
  door: white,
  roof: { kind: 'tile', color: '#804b4d', mix: 0.25 },
  fascia: white,
  soffit: '#ddd3c6',
  gutter: '#8c4844',
  post: wood,
  rail: white,
  deck: '#cfa26c',
  plinth: { kind: 'rubble', color: '#99957f' },
  woodGrain: 0.45,
};

const gable = (on: Side, at: number): Opening[] => [
  { on, at, u: [1.28, 3.21], y: [1.14, 2.66], grid: [3, 2] },
  { on, at, u: [3.66, 5.6], y: [1.14, 2.66], grid: [3, 2] },
  { on, at, u: [1.28, 2.01], y: [3.61, 4.88], top: [4.46, 4.88], grid: [2, 3] },
  { on, at, u: [4.86, 5.6], y: [3.61, 4.88], top: [4.88, 4.46], grid: [2, 3] },
  { on, at, u: [2.49, 3.23], y: [3.04, 4.94], grid: [2, 5] },
  { on, at, u: [3.66, 4.39], y: [3.04, 4.94], grid: [2, 5] },
];
// The balcony: three pairs of logs out of the walls, a beam along the edge, boards.
const out = (wall: number, way: number, far: number) => wall + way * far;
const balcony = (wall: number, way: 1 | -1) => {
  const at = (far: number) => out(wall, way, far);
  const span = (from: number, to: number): P2 =>
    way > 0 ? [at(from), at(to)] : [at(to), at(from)];
  const beams: Beam[] = [0.1, 3.42, 6.74].flatMap((z) => [
    { a: [at(-0.05), 2.77, z], b: [at(1.42), 2.77, z], size: [0.2, 0.37], color: wood },
    { a: [at(-0.05), 2.49, z], b: [at(1.02), 2.49, z], size: [0.2, 0.18], color: wood },
  ]);
  beams.push({
    a: [at(1.12), 2.82, 0],
    b: [at(1.12), 2.82, 6.84],
    size: [0.14, 0.24],
    color: wood,
  });
  const deck: Deck = { x: span(0, 1.2), z: [0, 6.84], y: 2.99, thick: 0.06, lay: 'z' };
  const edge = at(1.1);
  const rails: Rail[] = [
    { a: [edge, 0.08], b: [edge, 6.76], y: 2.99, h: 1.03, kind: 'cross', posts: 7 },
    { a: [at(0.28), 0.08], b: [edge, 0.08], y: 2.99, h: 1.03, kind: 'cross' },
    { a: [at(0.28), 6.76], b: [edge, 6.76], y: 2.99, h: 1.03, kind: 'cross' },
  ];
  // Lower panels of the balcony doors.
  const boxes: Box[] = [
    [2.55, 3.17],
    [3.72, 4.33],
  ].map(([a, b]) => ({
    x: span(-0.06, -0.01),
    y: [3.06, 3.72],
    z: [a, b],
    color: white,
    pattern: 'wood',
    lay: 'y',
  }));
  return { beams, deck, rails, boxes };
};
const right = balcony(12.1, 1);
const left = balcony(0, -1);

export const bp197: House = {
  base: 0.65,
  style: amber,
  bodies: [
    {
      plan: [
        [0, 0],
        [12.1, 0],
        [12.1, 6.84],
        [0, 6.84],
      ],
    },
  ],
  openings: [
    ...gable('e', 12.1),
    ...gable('w', 0),
    // Entrance side.
    { on: 's', u: [1.28, 2.8], y: [1.14, 2.66], grid: [2, 2] },
    { on: 's', u: [9.2, 10.72], y: [1.14, 2.66], grid: [2, 2] },
    { on: 's', u: [4.78, 5.7], y: [0.76, 2.28], grid: [2, 3] },
    { on: 's', u: [6.73, 7.67], y: [0, 2.28], grid: [2, 5] },
    // The back.
    { on: 'n', u: [1.28, 2.81], y: [1.14, 2.66], grid: [2, 2] },
    { on: 'n', u: [4.63, 5.54], y: [1.14, 2.66], grid: [2, 2] },
    { on: 'n', u: [6.45, 7.38], y: [1.14, 2.66], grid: [2, 2] },
    { on: 'n', u: [9.21, 10.74], y: [1.14, 2.66], grid: [2, 2] },
  ],
  roofs: [
    {
      kind: 'gable',
      along: 'x',
      span: [-1.09, 13.1],
      ridge: [3.43, 6.71],
      k: 0.605,
      eave: [
        3.92,
        [
          [-1.09, 3.77, 3.92],
          [3.77, 8.21, 6.75],
          [8.21, 13.1, 3.92],
        ],
      ],
      depth: 0.38,
    },
  ],
  decks: [{ x: [3.88, 8.08], z: [6.84, 9.38], lay: 'x' }, right.deck, left.deck],
  posts: [
    { at: [3.98, 9.24], y: [0, 2.36], size: 0.19 },
    { at: [6.26, 9.24], y: [0, 2.36], size: 0.19 },
    { at: [7.98, 9.24], y: [0, 2.36], size: 0.19 },
  ],
  beams: [
    ...right.beams,
    ...left.beams,
    // Over the posts of the porch.
    { a: [3.98, 2.51, 6.8], b: [3.98, 2.51, 9.6], size: [0.19, 0.38], color: wood },
    { a: [7.98, 2.51, 6.8], b: [7.98, 2.51, 9.6], size: [0.19, 0.38], color: wood },
    { a: [3.68, 2.56, 9.24], b: [8.18, 2.56, 9.24], size: [0.2, 0.38], color: wood },
  ],
  rails: [
    ...right.rails,
    ...left.rails,
    { a: [4.07, 9.28], b: [6.17, 9.28], h: 1.05, kind: 'cross' },
    { a: [3.98, 6.94], b: [3.98, 9.15], h: 1.05, kind: 'cross' },
    { a: [7.98, 6.94], b: [7.98, 9.15], h: 1.05, kind: 'cross' },
  ],
  steps: [{ x: [6.31, 7.92], z: [9.38, 10.32], to: 's', count: 3, kind: 'stone' }],
  boxes: [
    ...right.boxes,
    ...left.boxes,
    { x: [6.8, 7.6], y: [0.03, 0.78], z: [6.78, 6.83], color: white, pattern: 'wood', lay: 'y' },
    // Boards on the stone steps.
    ...[0, 1, 2].map((i): Box => ({
      x: [6.29, 7.94],
      y: [-0.1625 * (i + 1) - 0.005, -0.1625 * (i + 1) + 0.035],
      z: [9.36 + i * 0.313, 9.72 + i * 0.313],
      color: '#cfa26c',
      pattern: 'wood',
      lay: 'x',
    })),
  ],
  stubs: [
    { on: 'e', u: 3.42 },
    { on: 'w', u: 3.42 },
    { on: 'n', u: 3.98 },
    { on: 'n', u: 7.98 },
    { on: 's', u: 3.98 },
    { on: 's', u: 7.98 },
  ],
  pipes: [
    [0.27, 0, 'n'],
    [11.85, 0, 'n'],
    [0.27, 6.84, 's'],
    [11.85, 6.84, 's'],
    [3.98, 9.36, 's'],
  ],
  lamps: [
    [5.1, 2.3, 8],
    [7.1, 2.3, 8],
  ],
  view: { az: 60, el: 7, sun: 38 },
};
