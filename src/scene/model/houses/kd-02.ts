import type { House, Style } from '../types';

// КД-02, by its photos. The entrance is at the bottom of the plan (+z), the garage at the right,
// the terrace at the top.

const brown = '#66564c';
const stone = '#b7a593';

const brick: Style = {
  wall: { kind: 'brick', color: brown, mortar: '#2f2723' },
  frame: '#3d464d',
  door: '#4b3a31',
  roof: { kind: 'tile', color: '#63534c' },
  fascia: '#4d4b4b',
  soffit: '#3c3735',
  gutter: '#403f40',
  post: brown,
  rail: '#3b3f43',
  deck: stone,
  plinth: { kind: 'ledge', color: '#5f544d' },
  woodGrain: 0,
};

const column = (x: number) => ({
  at: [x, -2.82] as [number, number],
  y: [0, 2.65] as [number, number],
  size: 0.42,
  kind: 'brick' as const,
});
const lintel = (x: [number, number], z: [number, number]) => ({
  x,
  y: [2.65, 2.92] as [number, number],
  z,
  color: brown,
  pattern: 'brick' as const,
});
const three = { v: [0.33, 0.66], h: [0.77] };

export const kd02: House = {
  base: 0.45,
  style: brick,
  bodies: [
    {
      plan: [
        [0, 0],
        [10.5, 0],
        [10.5, 12.1],
        [0, 12.1],
      ],
      roofs: [0, 1],
    },
    {
      plan: [
        [3.25, 12],
        [6.85, 12],
        [6.85, 12.65],
        [3.25, 12.65],
      ],
      y: [3],
      hanging: true,
      roofs: [1],
    },
    {
      plan: [
        [3.65, 12],
        [6.95, 12],
        [6.95, 13.9],
        [3.65, 13.9],
      ],
      roofs: [2],
    },
    {
      plan: [
        [10.4, 0],
        [16, 0],
        [16, 12.1],
        [10.4, 12.1],
      ],
      y: [-0.3],
      roofs: [3],
    },
  ],
  openings: [
    { on: 's', at: 12.1, u: [1, 2.63], y: [4, 5.78], ...three },
    { on: 's', at: 12.1, u: [7.77, 9.32], y: [3.9, 5.78], ...three },
    { on: 's', at: 12.1, u: [1, 2.63], y: [0.7, 2.5], ...three },
    { on: 's', at: 12.1, u: [7.77, 9.32], y: [0.62, 2.5], ...three },
    { on: 's', at: 12.1, u: [11.1, 14.75], y: [-0.28, 2.2], kind: 'gate', color: '#454d53' },
    { on: 's', at: 12.65, u: [4.35, 5.55], y: [3.9, 5.7], v: [0.5], h: [0.77] },
    { on: 's', at: 13.9, u: [4.1, 6.5], y: [0, 2.52], ...three },
    { on: 'w', at: 3.65, u: [12.5, 13.5], y: [0.62, 2.52], v: [0.5], h: [0.77] },
    { on: 'e', at: 6.95, u: [12.5, 13.5], y: [0.62, 2.52], v: [0.5], h: [0.77] },
    { on: 'e', at: 10.5, u: [3.7, 4.4], y: [5.05, 5.7] },
    { on: 'e', at: 10.5, u: [6.5, 7.2], y: [5.05, 5.7] },
    { on: 'e', at: 16, u: [1.3, 2.3], y: [1.65, 2.3] },
    { on: 'e', at: 16, u: [5.5, 6.5], y: [1.65, 2.3] },
    { on: 'e', at: 16, u: [9.8, 10.8], y: [1.65, 2.3] },
    { on: 'n', at: 0, u: [13, 13.85], y: [0, 2.05], kind: 'door' },
    { on: 'n', at: 0, u: [11.4, 12.2], y: [0.8, 2.3] },
    { on: 'n', at: 0, u: [7.3, 9], y: [4.15, 5.8], ...three },
    { on: 'n', at: 0, u: [1.8, 3.6], y: [4.15, 5.8], ...three },
    { on: 'n', at: 0, u: [7, 8.8], y: [0, 2.4], v: [0.42], h: [0.82] },
    { on: 'n', at: 0, u: [4.4, 6.2], y: [0, 2.4], v: [0.42], h: [0.82] },
    { on: 'n', at: 0, u: [1.8, 3.6], y: [0, 2.4], v: [0.42], h: [0.82] },
    { on: 'w', at: 0, u: [6.6, 7.15], y: [2.4, 5.75], h: [0.33, 0.66] },
  ],
  roofs: [
    { kind: 'hip', x: [-0.6, 11.1], z: [-0.6, 12.7], y: 6.37, k: 0.43 },
    { kind: 'hip', x: [2.65, 7.45], z: [5.5, 13.25], y: 6.37, k: 0.43 },
    { kind: 'hip', x: [3.05, 7.55], z: [7, 14.5], y: 3.14, k: 0.42, cut: { z: [12, 15] } },
    { kind: 'hip', x: [4.4, 16.6], z: [-0.6, 12.7], y: 3.13, k: 0.33, cut: { x: [10.15, 17] } },
    { kind: 'hip', x: [0.45, 11.15], z: [-3.65, 3.65], y: 3.13, k: 0.25, cut: { z: [-4, 0.05] } },
  ],
  decks: [{ x: [1, 10.6], z: [-3.05, 0], y: -0.02, floor: 'stone', color: stone }],
  posts: [column(1.25), column(4.6), column(7.4), column(10.35)],
  boxes: [
    lintel([1.04, 10.56], [-3.03, -2.61]),
    lintel([1.04, 1.46], [-2.61, 0]),
    lintel([10.14, 10.56], [-2.61, 0]),
    { x: [1.1, 10.5], y: [2.74, 2.78], z: [-2.95, 0], color: '#4a4039', pattern: 'wood', lay: 'x' },
  ],
  rails: [
    { a: [1.25, -2.82], b: [4.6, -2.82], kind: 'rods', h: 0.9 },
    { a: [7.4, -2.82], b: [10.35, -2.82], kind: 'rods', h: 0.9 },
    { a: [1.25, -2.82], b: [1.25, 0], kind: 'rods', h: 0.9 },
    { a: [10.35, -2.82], b: [10.35, 0], kind: 'rods', h: 0.9 },
  ],
  steps: [
    { x: [4.9, 7.1], z: [-4, -3.05], to: 'n', count: 3, kind: 'stone', color: stone },
    { x: [12.6, 14.25], z: [-1.1, 0], to: 'n', count: 3, kind: 'stone', color: stone },
    { x: [4, 6.6], z: [13.9, 15], to: 's', count: 3, kind: 'stone', color: stone },
  ],
  chimneys: [
    { at: [8, 5.3], size: [1.3, 0.55], top: 9.35, kind: 'brick', color: brown },
    { at: [11.1, 3.1], size: [0.62, 0.52], top: 6.9, kind: 'brick', color: brown },
  ],
  pipes: [
    [0, 11.98, 'w'],
    [10.5, 0.12, 'e'],
    [0, 0.12, 'w'],
    [16, 11.98, 'e'],
    [16, 0.12, 'e'],
  ],
  paving: [
    { x: [10.6, 17.1], z: [12.1, 19], color: stone },
    { x: [-1.1, 10.6], z: [12.1, 15.6], color: stone },
    { x: [16, 17.1], z: [-1.6, 12.1], color: stone },
    { x: [-1.1, 16], z: [-4.8, 0], color: stone },
    { x: [-1.1, 0], z: [0, 12.1], color: stone },
  ],
  lamps: [
    [2.8, 2.5, -1.5],
    [8.8, 2.5, -1.5],
    [5.3, 2.6, 13],
  ],
  view: { az: 61, el: 9 },
};
