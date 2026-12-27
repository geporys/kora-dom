import type { Beam, Box, House, P2 } from '../types';
import { siding } from './kd-11';
import { kd12 } from './kd-12';

// КД-14, by its photos: КД-12 in lighter siding with black trims, on a stone plinth.

const black = '#3b3d41';
const board = (x: P2, z: P2): Box => ({
  x,
  y: [-0.25, -0.035],
  z,
  color: '#45484d',
  pattern: 'wood',
  lay: x[1] - x[0] > z[1] - z[0] ? 'x' : 'z',
});

// Snow guard: two rods on brackets along the eave.
const cover = (x: number) => 4.92 - 0.38 * Math.abs(x - 3.915);
const guard = (x: number, from: number, to: number): Beam[] => [
  ...[0.1, 0.19].map((up): Beam => ({
    a: [x, cover(x) + up, from],
    b: [x, cover(x) + up, to],
    size: [0.03, 0.03],
    color: '#2f3236',
  })),
  ...Array.from({ length: Math.round((to - from) / 1.2) }, (_, i): Beam => {
    const z = from + 0.4 + i * 1.2;
    return {
      a: [x, cover(x) - 0.02, z],
      b: [x, cover(x) + 0.22, z],
      size: [0.05, 0.03],
      color: '#2f3236',
    };
  }),
];

export const kd14: House = {
  ...kd12,
  style: {
    ...siding,
    wall: { kind: 'siding', color: '#e2c094', grain: 0.7 },
    corner: black,
    trim: { color: black, width: 0.1 },
    frame: '#2f3134',
    door: '#363a3e',
    roof: { kind: 'tile', color: '#3a3d42' },
    fascia: '#a48d74',
    soffit: '#a5835f',
    gutter: '#2c2f33',
    post: '#46474a',
    rail: '#46474a',
    deck: '#a18c78',
    plinth: { kind: 'rubble', color: '#8f887e' },
    woodGrain: 0.3,
  },
  beams: [...(kd12.beams ?? []), ...guard(7.65, 0, 13.8), ...guard(0.18, 0, 13.8)],
  screens: kd12.screens?.map((item) => ({ ...item, color: '#46474a' })),
  steps: [
    { x: [2.73, 5.1], z: [13.77, 14.75], to: 's', count: 3 },
    { x: [-1.02, 0], z: [11.95, 13.5], to: 'w', count: 3 },
    { x: [-2.6, -1.6], z: [6.55, 8.35], to: 'w', count: 3 },
  ],
  boxes: [
    ...(kd12.boxes ?? []).slice(0, 2),
    board([0, 7.83], [13.7, 13.785]),
    board([-0.015, 0.07], [11.84, 13.7]),
    board([7.76, 7.845], [11.84, 13.7]),
    board([-1.615, -1.53], [6.3, 8.4]),
    board([-1.53, -0.01], [8.33, 8.415]),
    board([-1.53, -0.01], [6.285, 6.37]),
  ],
  lamps: [
    [0.36, 1.95, 11.86],
    [2.68, 1.95, 11.86],
    [5.15, 1.95, 11.86],
    [7.42, 1.95, 11.86],
  ],
  view: { az: 48, el: 7 },
};
