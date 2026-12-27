import type { Beam, Box, House, P2, Rail, Style } from '../types';

// БП-120. The plan as drawn: the high windows and the terrace at the bottom (+z), the kitchen
// veranda at the top.

const wood = '#e0ccb2';
const white = '#e6e4de';
const stone = '#b6ab9d';
const boards = '#a98a6a';

const cream: Style = {
  wall: { kind: 'beam', color: wood },
  trim: { color: white, width: 0.13 },
  frame: white,
  door: white,
  roof: { kind: 'shingle', color: '#74282b', mix: 0.6 },
  fascia: '#efede7',
  soffit: '#cfc3b3',
  gutter: '#e9e8e4',
  post: wood,
  rail: '#efeeea',
  deck: boards,
  plinth: { kind: 'rubble', color: stone },
  woodGrain: 0.5,
};

const ridge: P2 = [5.93, 6.21];
const k = 0.481;

const rail = (a: P2, b: P2, posts: number): Rail => ({
  a,
  b,
  y: 0.2,
  h: 0.87,
  kind: 'bars',
  posts,
});
// The edge of a floor, over the stones.
const sill = (a: P2, b: P2): Beam => ({
  a: [a[0], 0.08, a[1]],
  b: [b[0], 0.08, b[1]],
  size: [0.13, 0.18],
});
// Stone steps with boards on top between two low walls; `run` goes from the floor down.
const stoneSteps = ([x0, x1]: P2, [z0, z1]: P2): Box[] => {
  const at = (from: number, to: number): P2 => {
    const ends = [z0 + (z1 - z0) * from, z0 + (z1 - z0) * to];
    return [Math.min(...ends), Math.max(...ends)];
  };
  const board = (x: P2, y: number, z: P2): Box => ({
    x,
    y: [y - 0.04, y],
    z,
    color: boards,
    pattern: 'wood',
    lay: 'x',
  });
  const rubble = (x: P2, y: number, z: P2): Box => ({
    x,
    y: [-1, y],
    z,
    color: stone,
    pattern: 'rubble',
  });
  return [
    rubble([x0, x0 + 0.28], -0.02, at(-0.05, 1)),
    rubble([x1 - 0.28, x1], -0.02, at(-0.05, 1)),
    board([x0 - 0.02, x0 + 0.3], 0.01, at(0, 1.02)),
    board([x1 - 0.3, x1 + 0.02], 0.01, at(0, 1.02)),
    rubble([x0 + 0.2, x1 - 0.2], -0.03, at(-0.05, 0.33)),
    rubble([x0 + 0.2, x1 - 0.2], -0.23, at(0.3, 0.66)),
    rubble([x0 + 0.2, x1 - 0.2], -0.43, at(0.6, 0.98)),
    board([x0 + 0.28, x1 - 0.28], 0, at(0, 0.36)),
    board([x0 + 0.28, x1 - 0.28], -0.2, at(0.33, 0.69)),
    board([x0 + 0.28, x1 - 0.28], -0.4, at(0.66, 1)),
  ];
};

export const bp120: House = {
  base: 0.6,
  style: cream,
  bodies: [
    {
      plan: [
        [1.1, 1.1],
        [11.9, 1.1],
        [11.9, 6.2],
        [8.4, 6.2],
        [8.4, 8.72],
        [3.4, 8.72],
        [3.4, 6.2],
        [1.1, 6.2],
      ],
      roofs: [0],
    },
  ],
  openings: [
    // The front: tall windows and slanted ones over them.
    { on: 's', at: 8.72, u: [4, 5.75], y: [0.19, 2.8], v: [0.5], grid: [4, 7] },
    { on: 's', at: 8.72, u: [6.14, 7.87], y: [0.19, 2.8], v: [0.5], grid: [4, 7] },
    { on: 's', at: 8.72, u: [4, 5.75], y: [3.3, 4.62], top: [3.78, 4.62], grid: [4, 4] },
    { on: 's', at: 8.72, u: [6.14, 7.87], y: [3.3, 4.62], top: [4.62, 3.78], grid: [4, 4] },
    // The veranda on the right.
    { on: 's', at: 6.2, u: [8.87, 9.74], y: [0.19, 2.47], grid: [2, 6] },
    { on: 's', at: 6.2, u: [10.42, 11.27], y: [0.76, 2.47], grid: [2, 4] },
    { on: 'e', at: 8.4, u: [6.65, 8.12], y: [0.95, 2.47], v: [0.5], grid: [4, 3] },
    { on: 'e', at: 11.9, u: [2.1, 3.57], y: [0.95, 2.47], v: [0.5], grid: [4, 3] },
    // The porch on the left.
    { on: 'w', at: 1.1, u: [1.86, 2.4], y: [2.09, 2.66], grid: [2, 2] },
    { on: 'w', at: 1.1, u: [3.27, 3.8], y: [2.09, 2.66], grid: [2, 2] },
    { on: 'w', at: 1.1, u: [4.55, 5.4], y: [0.19, 2.28], grid: [2, 5] },
    // The kitchen veranda.
    { on: 'n', at: 1.1, u: [4.4, 5.24], y: [0.76, 2.28], grid: [2, 3] },
    { on: 'n', at: 1.1, u: [5.7, 6.55], y: [0.19, 2.28], grid: [2, 5] },
    { on: 'n', at: 1.1, u: [7.23, 7.77], y: [1.71, 2.28], grid: [2, 2] },
    { on: 'n', at: 1.1, u: [5.47, 6.41], y: [4.18, 5.13], grid: [2, 2] },
  ],
  roofs: [
    {
      kind: 'gable',
      along: 'z',
      span: [-0.08, 9.92],
      ridge,
      k,
      eave: [
        [
          [-0.08, 2.23, 5.59],
          [2.23, 9.51, 6.67],
          [9.51, 9.92, 3.21],
        ],
        [
          [-0.08, 9.51, 6.7],
          [9.51, 9.92, 2.95],
        ],
      ],
      depth: 0.29,
    },
    { kind: 'shed', x: [3.22, 8.58], z: [-0.42, 1.12], down: 'n', y: 3.83, k: 0.48, depth: 0.2 },
  ],
  decks: [
    { x: [-0.1, 11.9], z: [8.72, 10.15], y: 0.2, lay: 'x' },
    { x: [-0.1, 1.1], z: [2.7, 8.72], y: 0.2, lay: 'x' },
    { x: [1.1, 3.4], z: [6.2, 8.72], y: 0.2, lay: 'x' },
    { x: [8.4, 11.9], z: [6.2, 8.72], y: 0.2, lay: 'x' },
    { x: [3.4, 8.4], z: [-0.1, 1.1], y: 0.2, lay: 'x' },
  ],
  posts: [
    { at: [0, 2.84], y: [0.2, 2.72], size: 0.18 },
    { at: [0, 6.14], y: [0.2, 2.72], size: 0.18 },
    { at: [0, 8.62], y: [0.2, 2.6], size: 0.18 },
    { at: [11.8, 8.62], y: [0.2, 2.6], size: 0.18 },
    { at: [3.5, 0], y: [0.2, 2.55], size: 0.18 },
    { at: [8.3, 0], y: [0.2, 2.55], size: 0.18 },
  ],
  beams: [
    { a: [-0.27, 2.745, 8.62], b: [3.4, 2.745, 8.62], size: [0.19, 0.35] },
    { a: [8.4, 2.745, 8.62], b: [12.17, 2.745, 8.62], size: [0.19, 0.35] },
    { a: [0, 2.87, 2.6], b: [0, 2.87, 9.42], size: [0.2, 0.38] },
    { a: [11.8, 2.87, 6.1], b: [11.8, 2.87, 9.42], size: [0.2, 0.38] },
    { a: [3.5, 4.57, 8.6], b: [3.5, 4.57, 9.86], size: [0.2, 0.34] },
    { a: [8.3, 4.57, 8.6], b: [8.3, 4.57, 9.86], size: [0.2, 0.34] },
    // The canopy of the kitchen veranda.
    { a: [3.26, 2.71, 0], b: [8.54, 2.71, 0], size: [0.19, 0.27] },
    { a: [3.5, 2.7, -0.3], b: [3.5, 2.7, 1.1], size: [0.18, 0.3] },
    { a: [8.3, 2.7, -0.3], b: [8.3, 2.7, 1.1], size: [0.18, 0.3] },
    sill([-0.12, 10.1], [11.92, 10.1]),
    sill([-0.06, 2.68], [-0.06, 10.16]),
    sill([-0.12, 2.74], [1.1, 2.74]),
    sill([11.86, 6.2], [11.86, 10.16]),
    sill([3.38, -0.06], [8.42, -0.06]),
    sill([3.44, -0.12], [3.44, 1.1]),
    sill([8.36, -0.12], [8.36, 1.1]),
  ],
  rails: [
    rail([3.28, 10], [8.52, 10], 5),
    rail([0, 8.8], [0, 10], 2),
    rail([0, 6.32], [0, 8.45], 3),
    rail([0, 3], [0, 5.98], 4),
    rail([0.16, 2.84], [1, 2.84], 2),
    rail([11.8, 8.8], [11.8, 10], 2),
    rail([11.8, 6.5], [11.8, 8.45], 3),
    rail([3.65, 0], [4.65, 0], 2),
    rail([7.15, 0], [8.15, 0], 2),
    rail([3.5, 0.17], [3.5, 0.8], 2),
    rail([8.3, 0.17], [8.3, 0.8], 2),
  ],
  boxes: [
    ...stoneSteps([-0.12, 3.4], [10.16, 11.08]),
    ...stoneSteps([8.4, 11.92], [10.16, 11.08]),
    ...stoneSteps([4.42, 7.4], [-0.12, -1.04]),
    // Lower halves of the glazed doors.
    { x: [8.93, 9.68], y: [0.26, 0.93], z: [6.14, 6.18], color: white },
    { x: [1.12, 1.16], y: [0.26, 1.0], z: [4.61, 5.34], color: white },
    { x: [5.76, 6.49], y: [0.26, 1.0], z: [1.12, 1.16], color: white },
  ],
  stubs: [
    { on: 'n', u: 3.5 },
    { on: 'n', u: 8.3 },
  ],
  pipes: [
    [1.1, 1.38, 'w'],
    [-0.1, 2.9, 'w'],
    [11.9, 1.38, 'e'],
    [11.9, 8.62, 'e'],
    [3.5, -0.1, 'n'],
  ],
  lamps: [
    [1.9, 2.9, 7.6],
    [10.2, 2.9, 7.6],
    [5.9, 2.5, 0.6],
  ],
  view: { az: 60, el: 7, sun: -10 },
};
