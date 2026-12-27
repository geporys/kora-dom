import { truss } from '../extras';
import type { House, P2, Style } from '../types';

// КД-01, by its photos and plan. The entrance is at the bottom of the plan.

const wood = '#cd9d70';
const boards = '#b88a60';
const paving = '#94918d';

const siding: Style = {
  wall: { kind: 'siding', color: '#737a6f', grain: 0.5 },
  corner: wood,
  trim: { color: wood, width: 0.14, head: 0.04 },
  frame: '#5f3f2c',
  door: '#c08d5c',
  roof: { kind: 'tile', color: '#48494c' },
  fascia: wood,
  soffit: boards,
  gutter: '#4a3d36',
  post: wood,
  rail: wood,
  deck: boards,
  plinth: { kind: 'ledge', color: '#4d4b4c' },
  woodGrain: 0.8,
};

// The floor is a step above the lower edge of the boards.
const floor = 0.16;
const [left, right] = [5.96, 8.2];
const box = (x: P2, y: P2, z: P2, color = boards) => ({
  x,
  y,
  z,
  color,
  pattern: 'wood' as const,
});

export const kd01: House = {
  base: 0.36,
  style: siding,
  bodies: [
    {
      plan: [
        [0, 0],
        [11.45, 0],
        [11.45, 7.02],
        [0, 7.02],
      ],
    },
  ],
  openings: [
    { on: 's', u: [1.12, 1.74], y: [0.72, 2.2] },
    { on: 's', u: [2.22, 2.84], y: [0.72, 2.2] },
    { on: 's', u: [3.28, 3.9], y: [0.72, 2.2] },
    { on: 's', u: [6.58, 7.5], y: [floor, 2.2], kind: 'door' },
    { on: 's', u: [9.28, 10.26], y: [1, 2.2], v: [0.5] },
    { on: 'e', u: [4.5, 5.42], y: [1, 2.2], v: [0.5] },
    { on: 'e', u: [1.38, 2.4], y: [1, 2.2], v: [0.5] },
    { on: 'n', u: [7.62, 8.12], y: [1.05, 2.2] },
    { on: 'n', u: [5.82, 6.34], y: [0.68, 2.2] },
    { on: 'n', u: [4.08, 4.56], y: [1.05, 2.2] },
    { on: 'n', u: [2.36, 2.94], y: [0.68, 2.2] },
    { on: 'w', u: [1.5, 2.62], y: [1, 2.2], v: [0.5] },
    { on: 'w', u: [4.22, 5.02], y: [0.05, 2.2], color: '#a9774c' },
  ],
  roofs: [
    {
      kind: 'gable',
      along: 'x',
      span: [-0.58, 12.03],
      ridge: [3.51, 5.14],
      k: 0.536,
      eave: [
        4.07,
        [
          // Up to the porch, whose roof takes over here.
          [-0.58, 5.5, 4.07],
          [5.5, 5.84, 3.9],
          [5.84, 6.02, 3.5],
          [6.02, 8.16, 3.34],
          [8.16, 8.34, 3.5],
          [8.34, 8.68, 3.9],
          [8.68, 12.03, 4.07],
        ],
      ],
      depth: 0.28,
    },
    {
      kind: 'gable',
      along: 'z',
      span: [5.6, 8.78],
      ridge: [7.09, 3.97],
      k: 0.57,
      eave: [1.8, 1.8],
      depth: 0.26,
    },
  ],
  decks: [{ x: [5.86, 8.31], z: [7.02, 8.32], y: floor, lay: 'x' }],
  posts: [
    { at: [left, 8.2], y: [floor, 2.8], size: 0.18 },
    { at: [right, 8.2], y: [floor, 2.8], size: 0.18 },
    // The ends of the railings.
    { at: [left - 0.03, 7.1], y: [floor, 1.18], size: 0.12 },
    { at: [right + 0.03, 7.1], y: [floor, 1.18], size: 0.12 },
    { at: [left, 9], y: [-0.36, 0.86], size: 0.15 },
    { at: [right, 9], y: [-0.36, 0.86], size: 0.15 },
  ],
  beams: [
    ...truss({
      along: 'x',
      at: -0.38,
      ridge: 3.51,
      half: 2.6,
      y: 3.42,
      top: 4.75,
      size: 0.17,
      struts: 0.34,
    }),
    ...truss({
      along: 'x',
      at: 11.83,
      ridge: 3.51,
      half: 2.6,
      y: 3.42,
      top: 4.75,
      size: 0.17,
      struts: 0.34,
    }),
    // The porch.
    { a: [left - 0.1, 2.88, 8.2], b: [right + 0.1, 2.88, 8.2], size: [0.16, 0.18] },
    { a: [left, 2.97, 7], b: [left, 2.97, 8.72], size: [0.15, 0.18] },
    { a: [right, 2.97, 7], b: [right, 2.97, 8.72], size: [0.15, 0.18] },
    { a: [7.09, 3.6, 7], b: [7.09, 3.6, 8.72], size: [0.15, 0.18] },
    { a: [7.09, 2.95, 8.2], b: [7.09, 3.55, 8.2], size: [0.14, 0.14] },
  ],
  rails: [
    { a: [left - 0.03, 7.16], b: [left - 0.03, 8.11], y: floor, kind: 'bars' },
    { a: [right + 0.03, 7.16], b: [right + 0.03, 8.11], y: floor, kind: 'bars' },
    { a: [left, 8.29], b: [left, 8.93], y: [floor, -0.2], kind: 'bars' },
    { a: [right, 8.29], b: [right, 8.93], y: [floor, -0.2], kind: 'bars' },
  ],
  steps: [
    { x: [left + 0.05, right - 0.05], z: [8.32, 9], to: 's', count: 2, y: floor },
    { x: [-0.85, 0], z: [4, 5.25], to: 'w', count: 2, kind: 'stone', color: '#57524f' },
  ],
  boxes: [
    box([5.84, 5.9], [-0.04, floor - 0.035], [7.02, 8.34], wood),
    box([8.27, 8.33], [-0.04, floor - 0.035], [7.02, 8.34], wood),
    // Wooden treads at the second door.
    box([-0.46, 0], [-0.12, -0.075], [3.97, 5.28]),
    box([-0.88, -0.43], [-0.24, -0.195], [3.97, 5.28]),
    // The bench by the wall.
    box([9, 10.95], [0.06, 0.11], [7.2, 7.66], wood),
    box([9.03, 10.92], [0.2, 0.52], [7.14, 7.19], wood),
    box([9.12, 9.2], [-0.34, 0.5], [7.19, 7.27], wood),
    box([10.75, 10.83], [-0.34, 0.5], [7.19, 7.27], wood),
    box([9.12, 9.2], [-0.34, 0.06], [7.52, 7.6], wood),
    box([10.75, 10.83], [-0.34, 0.06], [7.52, 7.6], wood),
  ],
  pipes: [
    [0.2, 7.02, 's'],
    [11.25, 7.02, 's'],
    [0.2, 0, 'n'],
    [11.25, 0, 'n'],
    [left - 0.1, 8.1, 'w'],
    [right + 0.1, 8.1, 'e'],
  ],
  paving: [
    { x: [-1.3, 12.7], z: [-1.2, 0], color: paving },
    { x: [-1.3, 0], z: [0, 8.4], color: paving },
    { x: [11.45, 12.7], z: [0, 8.4], color: paving },
    { x: [0, 11.45], z: [7.02, 8.4], color: paving },
    { x: [5.8, 8.4], z: [8.4, 12], color: paving },
  ],
  view: { az: 127, el: 7, sun: -8 },
};
