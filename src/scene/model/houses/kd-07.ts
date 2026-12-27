import type { House, P2, Style } from '../types';

// КД-07, by its photos. The entrance is at the bottom of the plan, the terrace at the right.

const orange = '#b1704f';
const stone = '#73767a';
const dark = '#2d3134';

const brick: Style = {
  wall: { kind: 'brick', color: orange, mortar: '#86644f' },
  frame: '#30353a',
  door: '#35393b',
  roof: { kind: 'tile', color: '#43474c' },
  fascia: dark,
  soffit: '#33373a',
  gutter: dark,
  post: orange,
  rail: '#25282a',
  deck: stone,
  plinth: { kind: 'rubble', color: '#4a4e51' },
  woodGrain: 0,
};

const column = (x: number, z: number) => ({
  at: [x, z] as P2,
  y: [0, 3] as P2,
  size: 0.42,
  kind: 'brick' as const,
});
const bars = (a: P2, b: P2, y: number | P2 = 0) => ({ a, b, y, h: 0.95, kind: 'bars' as const });
// Small windows of the basement.
const cellar = (x: P2, z: P2) => ({ x, y: [-0.85, -0.4] as P2, z, color: '#1e2326' });
const paving = '#9b9a96';

export const kd07: House = {
  base: 1,
  style: brick,
  bodies: [
    {
      plan: [
        [0, 0],
        [13.05, 0],
        [13.05, 9.95],
        [0.8, 9.95],
        [0.8, 5],
        [0, 5],
      ],
      roofs: [0, 1],
    },
  ],
  openings: [
    { on: 's', u: [3.65, 5.2], y: [1.1, 2.68], v: [0.5] },
    { on: 's', u: [10.95, 12.5], y: [1.1, 2.68], v: [0.5] },
    { on: 's', u: [7.8, 8.15], y: [1.1, 2.3] },
    { on: 's', u: [8.5, 9.45], y: [0, 2.3], kind: 'door' },
    { on: 'e', u: [3.75, 5.4], y: [0, 2.6], v: [0.33, 0.67], h: [0.8] },
    { on: 'e', u: [1, 2.35], y: [0, 2.6], v: [0.4], h: [0.8] },
    { on: 'n', u: [10.95, 12.15], y: [1.02, 2.65], v: [0.5] },
    { on: 'n', u: [6.05, 6.62], y: [1.02, 2.65] },
    { on: 'n', u: [2, 3.2], y: [1.02, 2.65], v: [0.5] },
  ],
  roofs: [
    { kind: 'hip', x: [0, 13.85], z: [-0.8, 10.75], y: 3.2, k: 0.42 },
    { kind: 'hip', x: [-0.8, 6], z: [-0.8, 5.8], y: 3.2, k: 0.42 },
    { kind: 'hip', x: [8, 17.05], z: [-0.8, 6.93], y: 3.2, k: 0.42 },
    { kind: 'hip', x: [6, 10.55], z: [6, 12.1], y: 3.2, k: 0.42 },
  ],
  decks: [
    { x: [13.05, 16.26], z: [0, 6.13], floor: 'stone', color: stone },
    { x: [6.6, 9.95], z: [9.95, 11.45], floor: 'stone', color: stone },
  ],
  posts: [
    column(16.04, 0.22),
    column(16.04, 3.06),
    column(16.04, 5.91),
    column(6.83, 11.22),
    column(9.72, 11.22),
  ],
  boxes: [
    cellar([4, 4.85], [9.8, 9.935]),
    cellar([11.75, 12.55], [9.8, 9.935]),
    cellar([12.9, 13.035], [7.85, 8.75]),
    cellar([11.1, 11.95], [0.015, 0.15]),
    cellar([2.3, 3.1], [0.015, 0.15]),
  ],
  rails: [
    bars([16.12, 0.43], [16.12, 2.85]),
    bars([16.12, 3.27], [16.12, 5.7]),
    bars([13.05, 0.13], [15.83, 0.13]),
    bars([15.7, 6.13], [15.7, 7.75], [0, -0.86]),
    bars([7.04, 11.3], [9.51, 11.3]),
    bars([6.6, 11.36], [5, 11.36], [0, -0.86]),
    bars([9.95, 11.36], [11.55, 11.36], [0, -0.86]),
  ],
  steps: [
    { x: [13.15, 15.78], z: [6.13, 7.8], to: 's', count: 5, kind: 'stone', color: stone },
    { x: [4.95, 6.6], z: [9.95, 11.45], to: 'w', count: 5, kind: 'stone', color: stone },
    { x: [9.95, 11.6], z: [9.95, 11.45], to: 'e', count: 5, kind: 'stone', color: stone },
  ],
  chimneys: [{ at: [9.3, 7.65], size: [0.5, 1.25], top: 6.1, kind: 'brick', color: orange }],
  vents: [
    [9.6, 3.2, 0.5],
    [8.8, 3.2, 0.5],
  ],
  pipes: [
    [13.05, 9.83, 'e'],
    [16.26, 6, 'e'],
    [16.26, 0.12, 'e'],
    [0.92, 9.95, 's'],
    [0, 0.12, 'w'],
  ],
  paving: [
    { x: [-1.2, 17.5], z: [-1.2, 0], color: paving },
    { x: [-1.2, 0], z: [0, 11], color: paving },
    { x: [16.26, 17.5], z: [0, 8.8], color: paving },
    { x: [0, 16.26], z: [5, 13], color: paving },
  ],
  view: { az: 47, el: 8 },
};
