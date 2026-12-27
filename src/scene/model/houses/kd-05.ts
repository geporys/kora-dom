import type { House, Style } from '../types';

// КД-05, by its photos and plan. The veranda is at the bottom of the plan.

const white = '#ece8df';

const siding: Style = {
  wall: { kind: 'siding', color: '#978b7f', step: 0.14, grain: 0.9 },
  corner: white,
  trim: { color: white, width: 0.12, head: 0.035 },
  frame: '#3a3f43',
  door: '#4b372c',
  roof: { kind: 'tile', color: '#484c52' },
  fascia: white,
  soffit: '#e2ddd2',
  gutter: white,
  post: white,
  rail: white,
  deck: '#5f5248',
  plinth: { kind: 'ledge', color: '#4f5052' },
  woodGrain: 0.15,
};

const post = (x: number) => ({
  at: [x, 13.08] as [number, number],
  y: [0, 2.8] as [number, number],
  size: 0.18,
});
const rail = (from: number, to: number) => ({
  a: [from + 0.09, 13.08] as [number, number],
  b: [to - 0.09, 13.08] as [number, number],
  kind: 'cross' as const,
});
const paving = '#97948f';

export const kd05: House = {
  base: 0.4,
  style: siding,
  bodies: [
    {
      plan: [
        [0, 0],
        [10.4, 0],
        [10.4, 10.4],
        [0, 10.4],
      ],
      roofs: [0],
    },
  ],
  openings: [
    { on: 's', u: [3.1, 4.05], y: [0, 2.12], kind: 'door', trim: false },
    { on: 's', u: [7.55, 9.15], y: [0, 2.48], v: [0.5], h: [0.8] },
    { on: 'e', u: [7.8, 9.05], y: [0.98, 2.45], v: [0.45] },
    { on: 'e', u: [5.5, 6.05], y: [0.98, 2.45] },
    { on: 'n', u: [7.65, 8.9], y: [0.98, 2.45], v: [0.5] },
    { on: 'n', u: [5.55, 6.1], y: [0.98, 2.45] },
    { on: 'n', u: [3.2, 4.25], y: [0.98, 2.45], v: [0.5] },
    { on: 'w', u: [1.7, 2.85], y: [0.98, 2.45], v: [0.5] },
    { on: 'w', u: [5.3, 6.15], y: [0.98, 2.45], v: [0.5] },
    { on: 'w', u: [8.05, 9.1], y: [0.98, 2.45], v: [0.5] },
  ],
  roofs: [
    { kind: 'hip', x: [-0.55, 10.95], z: [-0.55, 10.95], y: 2.98, k: 0.44 },
    { kind: 'hip', x: [1.97, 10.95], z: [3.5, 13.75], y: 2.98, k: 0.44 },
  ],
  decks: [{ x: [2.5, 10.4], z: [10.4, 13.2], lay: 'x' }],
  lamps: [
    [4.1, 2.3, 11.6],
    [8.7, 2.3, 11.6],
  ],
  posts: [post(2.6), post(5.16), post(7.73), post(10.3)],
  // The board along the edge of the floor.
  boxes: [
    {
      x: [2.5, 10.4],
      y: [-0.18, -0.035],
      z: [13.1, 13.215],
      color: '#5f5248',
      pattern: 'wood',
      lay: 'x',
    },
  ],
  rails: [rail(2.6, 5.16), rail(5.16, 7.73), rail(7.73, 10.3)],
  steps: [
    { x: [10.4, 11.3], z: [10.6, 12.95], to: 'e', count: 3 },
    { x: [1.6, 2.5], z: [10.6, 12.95], to: 'w', count: 3 },
  ],
  vents: [
    [9, 6.3, 0.5],
    [9, 5.75, 0.5],
    [9, 5.2, 0.5],
    [6.9, 1.9, 0.6],
  ],
  pipes: [
    [10.4, 0.12, 'e'],
    [0, 0.12, 'w'],
    [0, 10.28, 'w'],
    [10.4, 13.1, 'e'],
    [2.6, 13.18, 's'],
  ],
  paving: [
    { x: [-1.1, 11.5], z: [-1.1, 0], color: paving },
    { x: [-1.1, 0], z: [0, 10.4], color: paving },
    { x: [10.4, 11.5], z: [0, 14.2], color: paving },
    { x: [-1.1, 10.4], z: [10.4, 14.2], color: paving },
  ],
  view: { az: 54, el: 8 },
};
