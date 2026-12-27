import type { House, Style } from '../types';

// КД-04, by its photos and the plan. The entrance is on the right of the plan (+x).

const steel = '#5b463d';

const brick: Style = {
  wall: { kind: 'brick', color: '#ab7a52', mortar: '#6f5648' },
  frame: '#3a3d40',
  door: '#3d4043',
  roof: { kind: 'tile', color: '#4e5358' },
  fascia: '#3f4347',
  soffit: '#3c3f43',
  gutter: '#35383b',
  post: steel,
  rail: steel,
  deck: '#b9b4aa',
  plinth: { kind: 'plain', color: '#a7a49c' },
  woodGrain: 0,
};

const handrail = (z: number) =>
  [0.85, 0.5, 0.2].map((y) => ({
    a: [10.74, y, z] as [number, number, number],
    b: [11.6, y - 0.42, z] as [number, number, number],
    size: [0.04, 0.04] as [number, number],
  }));

export const kd04: House = {
  base: 0.5,
  style: brick,
  bodies: [
    {
      plan: [
        [0, 0],
        [9.4, 0],
        [9.4, 11.8],
        [0, 11.8],
      ],
    },
  ],
  openings: [
    { on: 'e', u: [9.16, 10.35], y: [0.8, 2.34], v: [0.5] },
    { on: 'e', u: [6.7, 7.67], y: [0, 2.05], kind: 'door' },
    { on: 'e', u: [4.4, 5.62], y: [0.8, 2.34], v: [0.5] },
    { on: 'e', u: [1.58, 2.86], y: [0.8, 2.34], v: [0.5] },
    { on: 'n', u: [3.5, 4.5], y: [1.75, 2.45] },
    { on: 's', u: [1.2, 2.95], y: [0.05, 2.36], v: [0.35, 0.68], h: [0.75] },
    { on: 's', u: [4.1, 5.2], y: [0.85, 2.36], v: [0.5] },
    { on: 'w', u: [1.5, 2.7], y: [0.82, 2.34], v: [0.5] },
    { on: 'w', u: [4.85, 5.35], y: [1.85, 2.34] },
    { on: 'w', u: [9.05, 10.8], y: [0.05, 2.34], v: [0.31, 0.68], h: [0.75] },
  ],
  roofs: [
    { kind: 'hip', x: [-0.55, 9.95], z: [-0.55, 12.35], y: 3.33, k: 0.45, ends: [0.49, 0.49] },
    {
      kind: 'gable',
      along: 'x',
      span: [9.35, 10.85],
      ridge: [7.42, 3.05],
      k: 0.5,
      eave: [1.28, 1.28],
      depth: 0.12,
      gutter: false,
    },
  ],
  decks: [{ x: [9.4, 10.8], z: [6.25, 8.4], y: -0.02, floor: 'stone' }],
  posts: [
    { at: [10.62, 8.28], y: [0, 2.42], size: 0.07 },
    { at: [10.62, 6.37], y: [0, 2.42], size: 0.07 },
    { at: [11.6, 8.28], y: [-0.5, 0.45], size: 0.05 },
    { at: [11.6, 6.37], y: [-0.5, 0.45], size: 0.05 },
  ],
  beams: [
    { a: [9.4, 2.38, 8.28], b: [10.85, 2.38, 8.28], size: [0.07, 0.1] },
    { a: [9.4, 2.38, 6.37], b: [10.85, 2.38, 6.37], size: [0.07, 0.1] },
    { a: [10.62, 2.38, 6.2], b: [10.62, 2.38, 8.45], size: [0.07, 0.1] },
    ...handrail(8.28),
    ...handrail(6.37),
  ],
  rails: [
    { a: [9.45, 8.28], b: [10.72, 8.28], kind: 'rods', h: 0.85 },
    { a: [9.45, 6.37], b: [10.72, 6.37], kind: 'rods', h: 0.85 },
  ],
  steps: [{ x: [10.8, 11.75], z: [6.25, 8.4], to: 'e', count: 3, kind: 'stone', color: '#b9b4aa' }],
  chimneys: [
    { at: [7.5, 8.5], size: [1.1, 0.62], top: 6.2, kind: 'brick', color: '#ab7a52' },
    { at: [2.5, 3.6], size: [0.62, 0.8], top: 6, kind: 'brick', color: '#ab7a52' },
  ],
  pipes: [
    [9.4, 11.68, 'e'],
    [9.4, 0.12, 'e'],
    [0, 11.68, 'w'],
    [0, 0.12, 'w'],
  ],
  paving: [
    { x: [-1, 9.4], z: [-1.1, 0] },
    { x: [-1, 9.4], z: [11.8, 12.9] },
    { x: [-1, 0], z: [0, 11.8] },
    { x: [11.75, 13.4], z: [6, 8.65] },
  ],
  lamps: [
    [9.65, 1.95, 8.05],
    [9.65, 1.95, 6.2],
  ],
  view: { az: -32, el: 9 },
};
