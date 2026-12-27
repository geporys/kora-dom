import type { Beam, House, P2, P3, Style } from '../types';

// КД-06, by its photos and plan. The entrance is at the bottom of the plan, the terrace at the top.

const dark = '#59463c';
const white = '#f1efe9';
const honey = '#d3a065';
const paving = '#aaa49b';

const siding: Style = {
  wall: { kind: 'siding', color: honey, step: 0.14 },
  corner: dark,
  trim: { color: dark, width: 0.1, head: 0.06 },
  frame: '#4a3a32',
  door: '#473931',
  roof: { kind: 'tile', color: '#6b5751' },
  fascia: white,
  soffit: '#e6e1d6',
  gutter: white,
  post: dark,
  rail: dark,
  deck: '#6b5449',
  plinth: { kind: 'block', color: '#6a625d' },
  woodGrain: 0.4,
};

// Floors of the porch and of the terrace.
const porch = 0.2;
const terrace = 0.12;
const board = (x: P2, y: P2, z: P2, color = dark) => ({ x, y, z, color, pattern: 'wood' as const });

// The railing of the terrace: one long cross between two posts.
const cross = (from: number, to: number): Beam[] => {
  const z = -2.12;
  const [low, high] = [terrace + 0.12, terrace + 0.72];
  return [
    { a: [from, high, z], b: [to, high, z], size: [0.09, 0.055] },
    { a: [from, low, z], b: [to, low, z], size: [0.06, 0.055] },
    { a: [from, low + 0.03, z], b: [to, high - 0.05, z], size: [0.034, 0.075] },
    { a: [from, high - 0.05, z], b: [to, low + 0.03, z], size: [0.034, 0.075] },
  ];
};

export const kd06: House = {
  base: 0.3,
  style: siding,
  bodies: [
    {
      plan: [
        [0, 0],
        [10.47, 0],
        [10.47, 6.68],
        [0, 6.68],
      ],
    },
  ],
  openings: [
    { on: 's', u: [0.68, 1.9], y: [1, 2.38], v: [0.48] },
    { on: 's', u: [3.24, 3.79], y: [1, 2.32] },
    { on: 's', u: [4.95, 5.78], y: [porch, 2.12], kind: 'door' },
    { on: 's', u: [6.84, 7.39], y: [0.96, 2.32] },
    { on: 's', u: [8.41, 9.66], y: [0.96, 2.32], v: [0.5] },
    { on: 'e', u: [3.03, 3.62], y: [1.62, 2.28] },
    { on: 'e', u: [3.03, 3.62], y: [3.26, 3.72] },
    { on: 'n', u: [8.2, 9.2], y: [1, 2.32], v: [0.5] },
    { on: 'n', u: [5.12, 6.2], y: [1, 2.32], v: [0.5] },
    { on: 'n', u: [1.2, 2.95], y: [terrace, 2.32], v: [0.333, 0.667], h: [0.82], grid: [6, 3] },
    { on: 'w', u: [2.66, 4.02], y: [0.27, 2.24], v: [0.5], h: [0.86], grid: [4, 4] },
    { on: 'w', u: [3.05, 3.6], y: [3.24, 3.7] },
  ],
  roofs: [
    {
      kind: 'gable',
      along: 'x',
      span: [-0.45, 10.92],
      ridge: [3.34, 4.59],
      k: 0.431,
      eave: [
        [
          [-0.45, 4.2, 6],
          [4.2, 10.92, 4.01],
        ],
        [
          [-0.45, 3.5, 4.01],
          [3.5, 7.25, 5.14],
          [7.25, 10.92, 4.01],
        ],
      ],
    },
  ],
  decks: [
    { x: [4.3, 7.24], z: [6.68, 8.42], y: porch, lay: 'x' },
    { x: [0, 4.24], z: [-2.24, 0], y: terrace, lay: 'x' },
  ],
  posts: [
    { at: [4.42, 8.3], y: [porch, 2.2], size: 0.17 },
    { at: [7.12, 8.3], y: [porch, 2.2], size: 0.17 },
    { at: [0.12, -2.12], y: [terrace, 1.85], size: 0.17 },
    { at: [2.2, -2.12], y: [terrace, 1.85], size: 0.17 },
    { at: [4.12, -2.12], y: [terrace, 1.85], size: 0.17 },
  ],
  beams: [
    // Purlins under the gables and on the posts.
    ...[3.34, 0.12, 6.56].flatMap((z) => {
      const y = z === 3.34 ? 4.14 : 2.74;
      return [
        { a: [-0.38, y, z] as P3, b: [0.1, y, z] as P3, size: [0.18, 0.3] as P2, color: honey },
        { a: [10.37, y, z] as P3, b: [10.85, y, z] as P3, size: [0.18, 0.3] as P2, color: honey },
      ];
    }),
    { a: [3.6, 2.2, 8.3], b: [7.15, 2.2, 8.3], size: [0.15, 0.16], color: honey },
    { a: [-0.36, 1.86, -2.12], b: [4.15, 1.86, -2.12], size: [0.15, 0.16], color: honey },
    ...cross(0.2, 2.12),
    ...cross(2.28, 4.04),
  ],
  rails: [
    { a: [4.5, 8.3], b: [7.04, 8.3], y: porch, h: 0.75, kind: 'cross', posts: 3 },
    { a: [4.42, 6.75], b: [4.42, 8.2], y: porch, h: 0.75, kind: 'cross', posts: 0 },
  ],
  steps: [
    { x: [7.24, 8.12], z: [6.85, 8.42], to: 'e', count: 3, y: porch },
    { x: [-0.84, 0], z: [-2.24, -0.02], to: 'w', count: 3, y: terrace },
    { x: [4.24, 5.05], z: [-2.1, -0.1], to: 'e', count: 3, y: terrace },
  ],
  boxes: [
    // Boards along the edges of the porch and of the terrace.
    board([4.28, 7.26], [-0.02, porch - 0.035], [8.41, 8.45]),
    board([4.26, 4.31], [-0.02, porch - 0.035], [6.68, 8.45]),
    board([0, 4.26], [-0.1, terrace - 0.035], [-2.27, -2.23]),
  ],
  vents: [
    [2.8, 4.7, 0.42],
    [6.15, 4.8, 0.42],
    [8.8, 3.9, 0.42],
  ],
  pipes: [
    [0.12, 6.68, 's'],
    [10.32, 6.68, 's'],
    [4.42, 8.42, 's'],
    [7.12, 8.42, 's'],
    [10.32, 0, 'n'],
    [0.12, -2.24, 'n'],
    [4.12, -2.24, 'n'],
  ],
  paving: [
    { x: [-1.3, 11.6], z: [6.68, 9.3], color: paving },
    { x: [10.47, 11.6], z: [-1.1, 6.68], color: paving },
    { x: [-1.8, 5.3], z: [-3.2, 0], color: paving },
    { x: [5.3, 11.6], z: [-1.1, 0], color: paving },
    { x: [-1.8, 0], z: [0, 6.68], color: paving },
  ],
  view: { az: 60, el: 7 },
};
