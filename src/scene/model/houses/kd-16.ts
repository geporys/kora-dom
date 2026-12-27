import type { Beam, Box, House, P2, Rail, Screen, Style } from '../types';
import { guard } from './kd-14';

// КД-16, by its photos: a white-trimmed grey house, glazed up to the ridge. The porch is on the right.

const white = '#e3e1dc';
const pale = '#c9c5be';
const dark = '#5a5b5e';

const grey: Style = {
  wall: { kind: 'siding', color: '#c0bfbb', grain: 0.5 },
  corner: '#d3d0ca',
  trim: { color: '#fbfaf7', width: 0.14 },
  frame: '#fbfaf7',
  door: '#4c4845',
  roof: { kind: 'tile', color: '#38393e' },
  fascia: white,
  soffit: '#bab6af',
  gutter: '#45423f',
  post: pale,
  rail: '#e0ddd7',
  deck: '#a59f97',
  plinth: { kind: 'block', color: dark },
  woodGrain: 0.2,
};

const W = 7.83;
const D = 10.8;
const T = 12.3;
const ridge: P2 = [W / 2, 5];
const k = 0.455;
const under = (x: number) => ridge[1] - 0.24 - k * Math.abs(x - ridge[0]);

const post = (x: number, z: number) => ({
  at: [x, z] as P2,
  y: [0, under(x) - 0.2] as P2,
  size: 0.17,
});
// A beam under the slope, out to the verge.
const purlin = (x: number, from: number, to: number): Beam => ({
  a: [x, under(x) - 0.1, from],
  b: [x, under(x) - 0.1, to],
  size: [0.17, 0.22],
  color: white,
});
const rail = (a: P2, b: P2): Rail => ({ a, b, kind: 'slats', h: 0.88 });
const screen = (a: P2, b: P2, top: number): Screen => ({
  a,
  b,
  y: [0.06, top],
  color: white,
  step: 0.18,
  width: 0.1,
});
const board = (x: P2, z: P2): Box => ({
  x,
  y: [-0.19, -0.03],
  z,
  color: '#aea8a0',
  pattern: 'wood',
  lay: x[1] - x[0] > z[1] - z[0] ? 'x' : 'z',
});

const beams = [0.1, 2.83, W / 2, W - 2.83, W - 0.1];

export const kd16: House = {
  base: 0.51,
  style: grey,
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
    { on: 's', u: [1, 2.57], y: [0.04, 2.3], v: [0.5] },
    { on: 's', u: [3.09, 4.64], y: [0.04, 2.3], v: [0.5] },
    { on: 's', u: [5.26, 6.83], y: [0.04, 2.3], v: [0.5] },
    { on: 's', u: [1, 2.57], y: [2.65, 3.54], top: [2.85, 3.54], v: [0.5] },
    { on: 's', u: [3.09, 4.64], y: [2.65, 4.17], top: [3.82, 3.865, 4.17, 3.82], v: [0.5] },
    { on: 's', u: [5.26, 6.83], y: [2.65, 3.54], top: [3.54, 2.85], v: [0.5] },
    { on: 'w', u: [6, 7.05], y: [0.95, 2.2], v: [0.5] },
    { on: 'w', u: [8.35, 9.55], y: [0.95, 2.25], v: [0.5] },
    { on: 'n', u: [4.85, 6.25], y: [0.8, 2.3], v: [0.5] },
    { on: 'n', u: [1.5, 2.9], y: [0.8, 2.3], v: [0.5] },
    { on: 'e', u: [2.5, 3.45], y: [0.9, 2.25], v: [0.5] },
    { on: 'e', u: [4.75, 5.65], y: [0, 2.12], kind: 'door' },
    { on: 'e', u: [8.7, 9.4], y: [0.95, 2.15] },
  ],
  roofs: [
    {
      kind: 'gable',
      along: 'z',
      span: [-0.7, T + 0.52],
      ridge,
      k,
      eave: [
        4.575,
        [
          [-0.7, 3.65, 4.575],
          [3.65, 6.9, 5.87],
          [6.9, T + 0.52, 4.575],
        ],
      ],
    },
  ],
  decks: [
    { x: [0, W], z: [D, T] },
    { x: [W, 9.43], z: [3.8, 6.45] },
  ],
  posts: [
    post(0.1, T - 0.11),
    post(2.83, T - 0.11),
    post(W - 2.83, T - 0.11),
    post(W - 0.1, T - 0.11),
    post(9.28, 3.95),
    post(9.28, 6.3),
  ],
  beams: [
    ...beams.map((x) => purlin(x, D - 0.05, T + 0.48)),
    ...beams.map((x) => purlin(x, -0.62, 0.05)),
    purlin(9.28, 3.72, 6.84),
    ...guard(ridge, k, 0.2, [0, T]),
    ...guard(ridge, k, W - 0.2, [0, T]),
  ],
  rails: [
    rail([0.19, T - 0.11], [2.74, T - 0.11]),
    rail([W - 2.74, T - 0.11], [W - 0.19, T - 0.11]),
    rail([7.86, 3.95], [9.19, 3.95]),
  ],
  screens: [
    screen([0.1, D + 0.06], [0.1, T - 0.2], 2.3),
    screen([W - 0.1, D + 0.06], [W - 0.1, T - 0.2], 2.3),
    screen([7.86, 6.3], [9.19, 6.3], 2.05),
  ],
  steps: [
    { x: [2.8, 5.02], z: [T, T + 0.95], to: 's', count: 3 },
    { x: [9.43, 10.4], z: [4.05, 6.2], to: 'e', count: 3, kind: 'stone', color: dark },
  ],
  boxes: [
    board([0, W], [T - 0.07, T + 0.015]),
    board([-0.015, 0.07], [D + 0.01, T - 0.07]),
    board([W - 0.07, W + 0.015], [D + 0.01, T - 0.07]),
  ],
  vents: [
    [4.9, 7.8, 0.45],
    [6.3, 8.3, 0.45],
    [6.3, 8, 0.45],
    [5, 4.2, 0.5],
    [5, 3.85, 0.5],
  ],
  pipes: [
    [0, D - 0.11, 'w'],
    [W, D - 0.11, 'e'],
    [0, 0.12, 'w'],
    [W, 0.12, 'e'],
  ],
  paving: [
    { x: [-1, -0.05], z: [-1.1, T + 1.6] },
    { x: [-0.05, 8.9], z: [T - 0.05, T + 1.6] },
    { x: [W - 0.05, 11.1], z: [3.2, T - 0.05] },
    { x: [W - 0.05, 8.8], z: [-1.1, 3.2] },
    { x: [-0.05, W - 0.05], z: [-1.1, 0.05] },
  ],
  view: { az: 60, el: 7, sun: 26 },
};
