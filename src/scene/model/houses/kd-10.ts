import type { House, P2, Style } from '../types';

// КД-10, by its photos: the layout of КД-11 in brick, wider, with a chimney and brick columns.

const red = '#b5735b';
const fascia = '#a79c90';
const stone = '#6f6d6c';

const brick: Style = {
  wall: { kind: 'brick', color: red, mortar: '#8d6a5b' },
  frame: '#34383b',
  door: '#4a5148',
  roof: { kind: 'tile', color: '#35363b' },
  fascia,
  soffit: '#84694f',
  gutter: '#34373b',
  post: red,
  rail: '#34373b',
  deck: stone,
  plinth: { kind: 'plain', color: '#66686a' },
  woodGrain: 0.3,
};

const half = 4.65;
const cover = (x: number) => 5.11 - 0.383 * Math.abs(x - half);
const column = (x: number, z: number, top: number, size: number) => ({
  at: [x, z] as P2,
  y: [0, top] as P2,
  size,
  kind: 'brick' as const,
});
// A timber beam under the slope: from the wall over the column to the edge of the roof.
const purlin = (x: number, from: number, to: number) => ({
  a: [x, cover(x) - 0.36, from] as [number, number, number],
  b: [x, cover(x) - 0.36, to] as [number, number, number],
  size: [0.2, 0.26] as P2,
  color: fascia,
});

export const kd10: House = {
  base: 0.29,
  style: brick,
  bodies: [
    {
      plan: [
        [0, 0],
        [9.3, 0],
        [9.3, 11.95],
        [0, 11.95],
      ],
    },
  ],
  openings: [
    { on: 's', u: [1.46, 2.98], y: [0.08, 2.54], v: [0.5], h: [0.8] },
    { on: 's', u: [3.89, 5.41], y: [0.08, 2.54], v: [0.5], h: [0.8] },
    { on: 's', u: [6.32, 7.84], y: [0.08, 2.54], v: [0.5], h: [0.8] },
    { on: 's', u: [1.46, 2.98], y: [2.93, 3.62], top: [3.05, 3.6], v: [0.5] },
    { on: 's', u: [3.89, 5.41], y: [2.93, 4.21], top: [3.94, 4.65, 4.21, 3.94], v: [0.5] },
    { on: 's', u: [6.32, 7.84], y: [2.93, 3.62], top: [3.6, 3.05], v: [0.5] },
    { on: 'e', u: [5.12, 6.2], y: [0.62, 2.55], v: [0.5], h: [0.23] },
    { on: 'e', u: [1.5, 2.5], y: [0.62, 2.55], v: [0.5], h: [0.23] },
    { on: 'w', u: [5.5, 6.5], y: [0, 2.2], kind: 'door' },
    { on: 'w', u: [8.6, 9.2], y: [1, 2.62] },
    { on: 'w', u: [1.6, 2.6], y: [1, 2.55], v: [0.5] },
  ],
  roofs: [
    {
      kind: 'gable',
      along: 'z',
      span: [-0.6, 15.76],
      ridge: [half, 5.11],
      k: 0.383,
      eave: [
        [
          [-0.6, 5.1, 5.33],
          [5.1, 8.56, 6.6],
          [8.56, 15.76, 5.33],
        ],
        5.33,
      ],
    },
  ],
  decks: [
    { x: [0, 9.3], z: [11.95, 15.2], floor: 'stone', color: stone },
    { x: [-1.65, 0], z: [5.25, 7.75], floor: 'stone', color: stone },
  ],
  posts: [
    column(0.3, 14.95, cover(0.3) - 0.48, 0.48),
    column(3.4, 14.95, cover(3.4) - 0.48, 0.42),
    column(5.9, 14.95, cover(5.9) - 0.48, 0.42),
    column(9, 14.95, cover(9) - 0.48, 0.48),
    column(-1.4, 7.5, cover(-1.4) - 0.48, 0.44),
    column(-1.4, 5.5, cover(-1.4) - 0.48, 0.44),
  ],
  beams: [
    purlin(0.3, 11.9, 15.72),
    purlin(3.4, 11.9, 15.72),
    purlin(5.9, 11.9, 15.72),
    purlin(9, 11.9, 15.72),
    purlin(-1.4, 5.14, 8.52),
    { a: [3.35, 4.36, 14.95], b: [5.95, 4.36, 14.95], size: [0.16, 0.2], color: '#574c44' },
  ],
  chimneys: [
    { at: [2.05, 4.95], size: [1.25, 0.5], top: 5.75, kind: 'brick', color: red, roof: 'x' },
  ],
  vents: [
    [3.75, 3.2, 0.5],
    [4.0, 3.75, 0.5],
  ],
  pipes: [
    [0, 11.83, 'w'],
    [9.3, 11.83, 'e'],
    [0, 0.12, 'w'],
    [9.3, 0.12, 'e'],
  ],
  paving: [
    { x: [-2.6, 0], z: [-1, 9.4] },
    { x: [-1, 0], z: [9.4, 16.2] },
    { x: [0, 10.3], z: [15.2, 16.2] },
    { x: [9.3, 10.3], z: [-1, 15.2] },
    { x: [0, 9.3], z: [-1, 0] },
  ],
  view: { az: 122, el: 6, sun: -40 },
};
