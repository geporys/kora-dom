import type { Box, House, P2, Style } from '../types';

// КД-13, by its photos: a compact house with tall windows in the gable, the porch at the right side.
// The back and the left side are not in the photos.

const wood = '#d2a878';
const trim = '#5d5954';

const honey: Style = {
  wall: { kind: 'siding', color: '#d6b083', grain: 0.9 },
  corner: '#cda478',
  trim: { color: trim, width: 0.1 },
  frame: '#53504c',
  door: '#67675f',
  roof: { kind: 'shingle', color: '#504f4e', mix: 0.5 },
  fascia: '#58565a',
  soffit: '#6b5c4e',
  gutter: '#5a5651',
  post: wood,
  rail: wood,
  deck: '#bd8f66',
  plinth: { kind: 'ledge', color: '#756b62' },
  woodGrain: 0.6,
};

const W = 6;
const D = 10.1;
const board = (x: P2, z: P2): Box => ({
  x,
  y: [-0.16, -0.03],
  z,
  color: '#c2946b',
  pattern: 'wood',
  lay: x[1] - x[0] > z[1] - z[0] ? 'x' : 'z',
});

export const kd13: House = {
  base: 0.33,
  style: honey,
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
    { on: 's', u: [0.86, 1.96], y: [0.22, 2.36], v: [0.5], h: [0.31] },
    { on: 's', u: [2.67, 3.31], y: [0.22, 2.36], h: [0.31] },
    { on: 's', u: [4, 5.14], y: [0.22, 2.36], v: [0.5], h: [0.31] },
    { on: 'e', u: [3.9, 4.86], y: [0, 2.12], kind: 'door' },
    { on: 'w', u: [1.6, 2.7], y: [0.9, 2.2], v: [0.5] },
    { on: 'w', u: [6.9, 8], y: [0.9, 2.2], v: [0.5] },
    { on: 'n', u: [2.45, 3.55], y: [0.9, 2.2], v: [0.5] },
  ],
  roofs: [
    {
      kind: 'gable',
      along: 'z',
      span: [-0.52, D + 0.54],
      ridge: [W / 2, 4.35],
      k: 0.39,
      eave: [
        3.41,
        [
          [-0.52, 1.1, 3.41],
          [1.1, 6.25, 4.52],
          [6.25, D + 0.54, 3.41],
        ],
      ],
    },
  ],
  decks: [{ x: [W, 7.2], z: [1.6, 5.9] }],
  posts: [
    { at: [7.1, 5.78], y: [0, 2.3], size: 0.16 },
    { at: [7.1, 1.72], y: [0, 2.3], size: 0.16 },
  ],
  beams: [
    { a: [7.1, 2.37, 1.2], b: [7.1, 2.37, 6.18], size: [0.14, 0.16] },
    { a: [W / 2, 3.99, D - 0.1], b: [W / 2, 3.99, D + 0.5], size: [0.15, 0.18] },
    { a: [0.09, 2.86, D - 0.1], b: [0.09, 2.86, D + 0.5], size: [0.15, 0.18] },
    { a: [W - 0.09, 2.86, D - 0.1], b: [W - 0.09, 2.86, D + 0.5], size: [0.15, 0.18] },
    { a: [W / 2, 3.99, -0.48], b: [W / 2, 3.99, 0.1], size: [0.15, 0.18] },
    { a: [0.09, 2.86, -0.48], b: [0.09, 2.86, 0.1], size: [0.15, 0.18] },
    { a: [W - 0.09, 2.86, -0.48], b: [W - 0.09, 2.86, 0.1], size: [0.15, 0.18] },
  ],
  boxes: [
    board([W + 0.01, 7.215], [5.84, 5.915]),
    board([7.14, 7.215], [1.6, 5.84]),
    board([W + 0.01, 7.215], [1.585, 1.66]),
  ],
  steps: [{ x: [W + 0.08, 7.12], z: [5.9, 6.3], to: 's', count: 1 }],
  pipes: [
    [W, D - 0.11, 'e'],
    [0, D - 0.11, 'w'],
    [W, 0.12, 'e'],
    [0, 0.12, 'w'],
  ],
  paving: [
    { x: [-1.4, 0.05], z: [-1.1, D + 2.6], color: '#a3a5a8' },
    { x: [0.05, 9.4], z: [D - 0.05, D + 2.6], color: '#a3a5a8' },
    { x: [W - 0.05, 9.4], z: [-1.1, D - 0.05], color: '#a3a5a8' },
    { x: [0.05, W - 0.05], z: [-1.1, 0.05], color: '#a3a5a8' },
  ],
  view: { az: 55, el: 7, sun: -14 },
};
