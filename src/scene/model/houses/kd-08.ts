import type { Box, House } from '../types';
import { kd11, siding } from './kd-11';
import { mirrored } from './mirror';

// КД-08, by its photos: КД-11 the other way round, in brown.

const dark = '#43352d';
const board = (x: [number, number], z: [number, number]): Box => ({
  x,
  y: [-0.2, -0.035],
  z,
  color: '#4c3b32',
  pattern: 'wood',
  lay: x[1] - x[0] > z[1] - z[0] ? 'x' : 'z',
});

export const kd08: House = {
  ...mirrored(kd11, 7.83),
  style: {
    ...siding,
    wall: { kind: 'siding', color: '#8f7867', grain: 0.7 },
    corner: dark,
    trim: { color: dark, width: 0.11 },
    frame: '#3a2e28',
    door: '#46352c',
    roof: { kind: 'tile', color: '#584842' },
    fascia: '#5d4f46',
    soffit: '#7c6754',
    gutter: '#332a26',
    post: '#5d4c43',
    rail: dark,
    deck: '#6b5245',
    plinth: { kind: 'ledge', color: '#594a42' },
    woodGrain: 0.6,
  },
  // Boards along the edges of the floors.
  boxes: [
    board([0, 7.83], [13.7, 13.785]),
    board([-0.015, 0.07], [11.84, 13.7]),
    board([7.76, 7.845], [11.84, 13.7]),
    board([9.36, 9.445], [6.3, 8.4]),
    board([7.84, 9.36], [8.33, 8.415]),
    board([7.84, 9.36], [6.285, 6.37]),
  ],
  steps: [{ x: [7.93, 9.4], z: [8.4, 9.05], to: 's', count: 2 }],
  view: { az: 57, el: 7, sun: -14 },
};
