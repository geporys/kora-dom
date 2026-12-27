import type { House, Style } from '../types';

// БП-100. The plan as drawn: terraces at the top (−z), the entrance at the bottom.

export const amber: Style = {
  wall: { kind: 'beam', color: '#dab181' },
  trim: { color: '#eceae4', width: 0.07 },
  frame: '#efeeea',
  door: '#e9e7e1',
  roof: { kind: 'tile', color: '#74787b', mix: 0.8 },
  fascia: '#efede8',
  soffit: '#d8ab70',
  gutter: '#6b6f72',
  post: '#efede8',
  rail: '#efede8',
  deck: '#8d5a3a',
  plinth: { kind: 'rubble', color: '#a8a597' },
  woodGrain: 0.35,
};

const wood = '#dab181';

export const bp100: House = {
  base: 0.42,
  style: amber,
  bodies: [
    {
      plan: [
        [4.19, -0.1],
        [9.21, -0.1],
        [9.21, 1.98],
        [13.5, 1.98],
        [13.5, 8.66],
        [9.21, 8.66],
        [9.21, 10.13],
        [4.19, 10.13],
        [4.19, 8.66],
        [-0.1, 8.66],
        [-0.1, 1.98],
        [4.19, 1.98],
      ],
    },
  ],
  openings: [
    // Terrace side.
    {
      on: 'n',
      at: -0.1,
      u: [5.17, 6.63],
      y: [0.2, 4],
      top: [3.42, 3.97],
      v: [0.5],
      h: [0.52],
      foot: [0.13, 3],
    },
    {
      on: 'n',
      at: -0.1,
      u: [6.83, 8.29],
      y: [0.2, 4],
      top: [3.97, 3.42],
      v: [0.5],
      h: [0.52],
      foot: [0.13, 3],
    },
    { on: 'n', at: 1.98, u: [1.27, 2.82], y: [0.48, 2], v: [0.5], foot: [0.3, 3] },
    { on: 'n', at: 1.98, u: [2.86, 3.7], y: [0, 2], v: [0.5], h: [0.47] },
    { on: 'n', at: 1.98, u: [10.62, 12.17], y: [0.48, 2], v: [0.5], foot: [0.3, 3] },
    { on: 'n', at: 1.98, u: [9.74, 10.58], y: [0, 2], v: [0.5], h: [0.47] },
    // Entrance side.
    { on: 's', at: 8.66, u: [1.22, 3.66], y: [0.48, 2.05], v: [0.31, 0.7], foot: [0.3, 5] },
    { on: 's', at: 8.66, u: [9.72, 12.15], y: [0.48, 2.05], v: [0.3, 0.69], foot: [0.3, 5] },
    { on: 's', at: 10.13, u: [5.13, 5.98], y: [0, 2.05], v: [0.5], h: [0.47] },
    { on: 's', at: 10.13, u: [7.52, 8.32], y: [0.48, 2.05], h: [0.3] },
    { on: 'w', at: -0.1, u: [3.42, 5.05], y: [0.86, 1.84] },
  ],
  roofs: [
    {
      kind: 'gable',
      along: 'z',
      span: [-0.85, 10.9],
      ridge: [6.7, 5.2],
      k: 0.368,
      eave: [8, 8],
      depth: 0.42,
    },
    {
      kind: 'gable',
      along: 'z',
      span: [10.05, 11.45],
      ridge: [5.53, 2.98],
      k: 0.4,
      eave: [1.56, 1.56],
      depth: 0.26,
    },
  ],
  decks: [
    { x: [-0.1, 4.19], z: [-0.1, 1.98] },
    { x: [9.21, 13.5], z: [-0.1, 1.98] },
    { x: [-0.1, 4.19], z: [8.66, 10.1] },
    { x: [9.21, 13.5], z: [8.66, 10.1] },
    { x: [4.19, 6.92], z: [10.1, 11.35] },
    { x: [-1.1, 14.5], z: [-2.7, -0.1], y: -0.14, wooden: true },
  ],
  posts: [
    { at: [0.11, 0], y: [0, 2.0], size: 0.19 },
    { at: [13.31, 0], y: [0, 2.0], size: 0.19 },
    { at: [0.11, 10], y: [0, 2.0], size: 0.19 },
    { at: [13.31, 10], y: [0, 2.0], size: 0.19 },
    { at: [4.35, 11.22], y: [0, 2.3], size: 0.2 },
    { at: [6.71, 11.22], y: [0, 2.3], size: 0.2 },
  ],
  beams: [
    // Purlins under the wide eaves.
    { a: [0.11, 2.09, -0.7], b: [0.11, 2.09, 10.75], size: [0.19, 0.2], color: wood },
    { a: [13.31, 2.09, -0.7], b: [13.31, 2.09, 10.75], size: [0.19, 0.2], color: wood },
    { a: [6.7, 4.55, -0.7], b: [6.7, 4.55, 0.2], size: [0.19, 0.34], color: wood },
    { a: [6.7, 4.55, 9.9], b: [6.7, 4.55, 10.75], size: [0.19, 0.34], color: wood },
    // The sides of the porch.
    { a: [4.33, 0.87, 10], b: [4.33, 0.87, 11.2], size: [0.18, 0.19], color: wood },
    { a: [4.33, 0.14, 10], b: [4.33, 0.14, 11.2], size: [0.18, 0.19], color: wood },
    { a: [6.71, 0.87, 10], b: [6.71, 0.87, 11.2], size: [0.18, 0.19], color: wood },
    { a: [6.71, 0.14, 10], b: [6.71, 0.14, 11.2], size: [0.18, 0.19], color: wood },
    // Boards over the big window and the post between its halves.
    { a: [6.73, 4.08, -0.13], b: [8.5, 3.44, -0.13], size: [0.06, 0.13] },
    { a: [6.73, 4.08, -0.13], b: [4.96, 3.44, -0.13], size: [0.06, 0.13] },
    { a: [6.73, 0, -0.13], b: [6.73, 4.03, -0.13], size: [0.24, 0.05] },
  ],
  stubs: [
    { on: 'e', at: 13.5, u: 5.6 },
    { on: 'w', at: -0.1, u: 6.5 },
    { on: 's', at: 10.13, u: 6.75, y: [2.6, 9] },
  ],
  steps: [{ x: [4.3, 6.8], z: [11.35, 12.3], to: 's', count: 2, kind: 'board' }],
  chimneys: [
    { at: [4.2, 5.2], size: [0.7, 0.7], top: 5.78, kind: 'plaster', color: '#e9e8e4', roof: 'z' },
  ],
  pipes: [
    [-0.1, 2.3, 'w'],
    [-0.1, 8.3, 'w'],
    [13.5, 2.3, 'e'],
    [13.5, 8.3, 'e'],
  ],
  view: { az: 245, el: 8, sun: 30 },
};
