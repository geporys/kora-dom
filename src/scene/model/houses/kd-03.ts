import type { House, Style } from '../types';

// КД-03, by its photos and the plan. The entrance is at the bottom of the plan (+z), the terrace
// at the top.

const green = '#24503f';

const brick: Style = {
  wall: { kind: 'brick', color: '#9c6851', mortar: '#4f3a33' },
  frame: green,
  door: '#6f2536',
  roof: { kind: 'tile', color: '#2f6650' },
  fascia: '#2c5a48',
  soffit: '#4a3d36',
  gutter: '#234a3b',
  post: '#9c6851',
  rail: '#6b4a42',
  deck: '#a87661',
  plinth: { kind: 'block', color: '#80544d' },
  woodGrain: 0,
};

const column = (x: number, z: number, top: number, size = 0.4) => ({
  at: [x, z] as [number, number],
  y: [0, top] as [number, number],
  size,
  kind: 'brick' as const,
});
const lintel = (x: [number, number], z: [number, number], y: [number, number]) => ({
  x,
  y,
  z,
  color: '#9c6851',
  pattern: 'brick' as const,
});

export const kd03: House = {
  base: 0.36,
  style: brick,
  bodies: [
    {
      plan: [
        [0, 0],
        [13.4, 0],
        [13.4, 7.7],
        [0, 7.7],
      ],
      roofs: [0],
    },
  ],
  openings: [
    { on: 's', u: [1.4, 2.65], y: [0.76, 2.06], v: [0.5] },
    { on: 's', u: [4.5, 5.6], y: [0.76, 2.06], v: [0.5] },
    { on: 's', u: [7.5, 8.45], y: [0, 2.02], kind: 'door' },
    { on: 's', u: [11.2, 12], y: [0.72, 2.06] },
    { on: 'e', u: [4.1, 4.8], y: [1.5, 2.15] },
    { on: 'n', u: [10.4, 11.75], y: [0.73, 2.06], v: [0.5] },
    { on: 'n', u: [6.8, 8.15], y: [0.73, 2.06], v: [0.5] },
    { on: 'n', u: [3.55, 5.15], y: [0, 2.06], v: [0.5] },
    { on: 'w', u: [1.4, 2.5], y: [0.72, 2.06], v: [0.5] },
  ],
  roofs: [
    { kind: 'hip', x: [-0.63, 14.03], z: [-0.63, 8.33], y: 3.17, k: 0.475, ends: [0.51, 0.51] },
    { kind: 'hip', x: [2.35, 9.3], z: [-3.33, 5.2], y: 3.17, k: 0.37, ends: [0.4, 0.4] },
    { kind: 'hip', x: [6.4, 10.7], z: [3.4, 11.02], y: 3.17, k: 0.44, ends: [0.46, 0.46] },
  ],
  decks: [
    { x: [3, 8.7], z: [-2.72, 0], y: -0.02, floor: 'stone', color: '#a87661' },
    { x: [7, 10.1], z: [7.7, 10.4], y: -0.02, floor: 'stone', color: '#a87661' },
  ],
  posts: [
    column(8.46, -2.5, 2.73),
    column(5.88, -2.5, 2.73),
    column(3.24, -2.5, 2.73),
    column(7.25, 10.15, 2.47, 0.45),
    column(9.85, 10.15, 2.47, 0.45),
  ],
  boxes: [
    lintel([3.04, 8.66], [-2.7, -2.3], [2.73, 2.94]),
    lintel([3.04, 3.44], [-2.3, 0], [2.73, 2.94]),
    lintel([8.26, 8.66], [-2.3, 0], [2.73, 2.94]),
    { x: [3.1, 8.6], y: [2.8, 2.84], z: [-2.6, 0], color: '#5b4a41', pattern: 'wood', lay: 'x' },
    lintel([7.02, 10.08], [9.92, 10.38], [2.47, 2.94]),
    lintel([7.02, 7.48], [7.7, 9.92], [2.47, 2.94]),
    lintel([9.62, 10.08], [7.7, 9.92], [2.47, 2.94]),
    { x: [7.1, 10], y: [2.6, 2.64], z: [7.7, 10.2], color: '#5b4a41', pattern: 'wood', lay: 'x' },
  ],
  rails: [
    { a: [3.24, -2.5], b: [5.88, -2.5], kind: 'rods', h: 0.95 },
    { a: [3.24, -2.5], b: [3.24, 0], kind: 'rods', h: 0.95 },
  ],
  steps: [
    { x: [6.1, 8.24], z: [-3.1, -2.72], to: 'n', count: 1, kind: 'stone', color: '#a87661' },
    { x: [7, 10.1], z: [10.4, 11.05], to: 's', count: 2, kind: 'stone', color: '#a87661' },
  ],
  chimneys: [
    { at: [10.9, 5.2], size: [0.42, 0.42], top: 6.3, kind: 'plaster', color: '#4d7164' },
    { at: [9.1, 2.3], size: [0.42, 0.42], top: 6.2, kind: 'plaster', color: '#4d7164' },
    { at: [12, 2.9], size: [0.36, 0.36], top: 5.75, kind: 'plaster', color: '#4d7164' },
  ],
  pipes: [
    [13.4, 7.55, 'e'],
    [0, 7.55, 'w'],
    [13.4, 0.15, 'e'],
    [0, 0.15, 'w'],
  ],
  paving: [
    { x: [-1.2, 14.6], z: [-1.2, 0], color: '#a9715c' },
    { x: [2.2, 9.5], z: [-4.2, -1.2], color: '#a9715c' },
    { x: [-1.2, 0], z: [0, 7.7], color: '#a9715c' },
    { x: [13.4, 14.6], z: [0, 7.7], color: '#a9715c' },
    { x: [-1.2, 14.6], z: [7.7, 8.9], color: '#a9715c' },
    { x: [6.4, 10.7], z: [8.9, 12.6], color: '#a9715c' },
  ],
  view: { az: 236, el: 8 },
};
