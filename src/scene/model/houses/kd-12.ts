import type { House, Style } from '../types';
import { kd11, siding } from './kd-11';

// КД-12, by its photos: the plan of КД-11 with doors instead of the tall gable window,
// slat railings and screens.

const dark = '#4b4d50';
const grey = '#6f6a69';
const plinth = '#55585e';

export const honey: Style = {
  ...siding,
  wall: { kind: 'siding', color: '#dba878', grain: 0.8 },
  corner: '#5c5b5b',
  trim: { color: dark, width: 0.11 },
  frame: '#3f4143',
  door: '#43474a',
  roof: { kind: 'tile', color: '#4a4748' },
  fascia: '#857d77',
  soffit: '#5b514b',
  gutter: '#3e4144',
  post: grey,
  rail: '#6a6562',
  deck: '#a39585',
  plinth: { kind: 'plain', color: plinth },
  woodGrain: 0.2,
};

export const kd12: House = {
  ...kd11,
  style: honey,
  openings: [
    { on: 's', u: [0.68, 2.2], y: [0, 2.55], v: [0.5], h: [0.87] },
    { on: 's', u: [3.15, 4.68], y: [0, 2.55], v: [0.5], h: [0.87] },
    { on: 's', u: [5.63, 7.15], y: [0, 2.55], v: [0.5], h: [0.87] },
    ...kd11.openings.filter(({ on }) => on !== 's'),
  ],
  decks: [
    { x: [0, 7.83], z: [11.83, 13.77] },
    { x: [-1.6, 0], z: [6.3, 8.4] },
  ],
  beams: [
    ...(kd11.beams ?? []),
    // The same beams under the back verge.
    { a: [0.13, 3.1, -0.42], b: [0.13, 3.1, 0.1], size: [0.15, 0.18] },
    { a: [7.7, 3.1, -0.42], b: [7.7, 3.1, 0.1], size: [0.15, 0.18] },
    { a: [3.915, 4.55, -0.42], b: [3.915, 4.55, 0.1], size: [0.15, 0.18] },
  ],
  rails: [
    { a: [0.2, 13.64], b: [2.59, 13.64], kind: 'slats', h: 0.9 },
    { a: [5.24, 13.64], b: [7.63, 13.64], kind: 'slats', h: 0.9 },
    { a: [-1.37, 8.28], b: [-0.02, 8.28], kind: 'slats', h: 0.9 },
  ],
  screens: [
    { a: [7.7, 11.9], b: [7.7, 13.57], y: [0.05, 3], color: grey, step: 0.17, width: 0.1 },
    { a: [-1.38, 6.42], b: [-0.02, 6.42], y: [0.05, 2.45], color: grey, step: 0.17, width: 0.1 },
  ],
  steps: [
    { x: [2.73, 5.1], z: [13.77, 14.75], to: 's', count: 3, color: '#77706b' },
    { x: [-1.02, 0], z: [11.95, 13.5], to: 'w', count: 3, kind: 'stone', color: '#6b7076' },
    { x: [-2.6, -1.6], z: [6.55, 8.15], to: 'w', count: 3, kind: 'stone', color: '#6b7076' },
  ],
  boxes: [
    // Vents of the attic and a dark panel beside the last door.
    { x: [4.42, 4.72], y: [3.58, 3.88], z: [-0.03, 0.02], color: '#3d3f42' },
    { x: [3.08, 3.38], y: [3.58, 3.88], z: [-0.03, 0.02], color: '#3d3f42' },
    { x: [7.27, 7.71], y: [0.02, 2.62], z: [11.83, 11.88], color: '#53555b' },
  ],
  paving: [
    { x: [-3.4, -0.05], z: [5.4, 14.8] },
    { x: [-0.05, 8.9], z: [13.7, 15.6] },
    { x: [7.78, 8.9], z: [-0.95, 13.7] },
    { x: [-0.95, 7.78], z: [-0.95, 0.05] },
    { x: [-0.95, 0.05], z: [0.05, 5.4] },
  ],
  view: { az: 124, el: 7, sun: -36 },
};
