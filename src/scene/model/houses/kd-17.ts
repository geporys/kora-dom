import type { Box, House, Opening, P2, Rail, Style } from '../types';

// КД-17, by its photos: a compact white house, both gables with two windows, the entrance at the long side.

const graphite = '#4a4c51';
const wood = '#5f5349';

const white: Style = {
  wall: { kind: 'siding', color: '#eeefef', grain: 0.08, step: 0.19 },
  corner: '#f1f2f1',
  trim: { color: '#43464a', width: 0.06 },
  frame: '#383b3f',
  door: '#4b4640',
  roof: { kind: 'tile', color: '#484b51' },
  fascia: graphite,
  soffit: '#8d8b88',
  gutter: '#3d4044',
  post: wood,
  rail: wood,
  deck: '#80695a',
  plinth: { kind: 'plain', color: '#595b60' },
  woodGrain: 0.3,
};

const W = 8.2;
const D = 10;
const sashes = (on: Opening['on'], u: P2): Opening => ({ on, u, y: [0.86, 2.34], v: [0.34, 0.66] });
const rail = (a: P2, b: P2): Rail => ({ a, b, kind: 'slats', h: 1 });

const sconce = (x: P2, z: P2): Box => ({ x, y: [1.56, 1.8], z, color: '#2b2d30' });

export const kd17: House = {
  base: 0.6,
  style: white,
  bodies: [
    {
      plan: [
        [0, 0],
        [W, 0],
        [W, D],
        [0, D],
      ],
    },
  ],
  openings: [
    sashes('n', [4.75, 6.4]),
    sashes('n', [1.55, 3.1]),
    sashes('s', [1.6, 3.15]),
    sashes('s', [4.95, 6.6]),
    { on: 'e', u: [3.25, 3.8], y: [0.96, 2.3] },
    { on: 'e', u: [4.95, 5.85], y: [0, 2.08], kind: 'door' },
    { on: 'w', u: [2.9, 4], y: [0.08, 2.3], v: [0.5] },
  ],
  roofs: [
    {
      kind: 'gable',
      along: 'z',
      span: [-0.35, D + 0.35],
      ridge: [W / 2, 4.1],
      k: 0.345,
      eave: [
        4.55,
        [
          [-0.35, 4.05, 4.55],
          [4.05, 6.75, 5.5],
          [6.75, D + 0.35, 4.55],
        ],
      ],
    },
  ],
  decks: [{ x: [W, 9.35], z: [4.6, 6.25], wooden: true }],
  posts: [
    { at: [9.25, 4.7], y: [-0.6, 1.96], size: 0.12 },
    { at: [9.25, 6.15], y: [-0.6, 1.96], size: 0.12 },
  ],
  beams: [{ a: [9.25, 2.02, 4.12], b: [9.25, 2.02, 6.68], size: [0.12, 0.14] }],
  rails: [rail([9.25, 4.77], [9.25, 6.08]), rail([9.18, 6.15], [W + 0.03, 6.15])],
  steps: [{ x: [W + 0.1, 9.28], z: [3.5, 4.6], to: 'n', count: 4 }],
  vents: [[4.75, 3.3, 0.35]],
  boxes: [
    ...[0.85, 7.15].map((x) => sconce([x - 0.05, x + 0.05], [-0.1, 0])),
    ...[0.75, 7.45].map((x) => sconce([x - 0.05, x + 0.05], [D, D + 0.1])),
    ...[4.45, 7.4].map((z) => sconce([W, W + 0.1], [z - 0.05, z + 0.05])),
  ],
  lamps: [
    [0.85, 1.7, -0.5],
    [7.15, 1.7, -0.5],
    [W + 0.6, 1.9, 5],
  ],
  pipes: [
    [W, 0.12, 'e'],
    [0, 0.12, 'w'],
    [W, D - 0.12, 'e'],
    [0, D - 0.12, 'w'],
  ],
  paving: [
    { x: [-2.4, 0.05], z: [-2.6, D + 2.4], color: '#9b9698' },
    { x: [W - 0.05, 11.2], z: [-2.6, D + 2.4], color: '#9b9698' },
    { x: [0.05, W - 0.05], z: [-2.6, 0.05], color: '#9b9698' },
    { x: [0.05, W - 0.05], z: [D - 0.05, D + 2.4], color: '#9b9698' },
  ],
  view: { az: 310, el: 8, sun: 22 },
};
