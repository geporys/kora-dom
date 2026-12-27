import type { House, P2, P3, Style } from '../types';
import { bp100 } from './bp-100';

// КД-15: БП-100 with other walls, by its photos. The terraces are at the top of the plan (−z), the
// entrance is at the bottom.

const timber = '#bd7f4f';
const grey = '#53575b';
const stone = '#b3a996';
const paving = '#b0a695';

const boards: Style = {
  wall: { kind: 'board', color: '#bf8150', step: 0.15 },
  corner: '#b27547',
  trim: { color: grey, width: 0.09, head: 0.04 },
  frame: '#4b4f53',
  door: '#4b4f53',
  roof: { kind: 'tile', color: '#56585b' },
  fascia: '#90593b',
  soffit: '#a06a44',
  gutter: '#3b3e41',
  post: timber,
  rail: timber,
  deck: '#8c5f48',
  plinth: { kind: 'rubble', color: stone },
  woodGrain: 0.6,
};

const beam = (a: P3, b: P3, size: P2, color = timber) => ({ a, b, size, color });
const stairs = (x: P2, z: P2, to: 'n' | 's' | 'e' | 'w') => ({
  x,
  z,
  to,
  count: 2,
  kind: 'stone' as const,
  color: stone,
});

export const kd15: House = {
  base: 0.44,
  style: boards,
  bodies: bp100.bodies,
  openings: [
    // The big window is a little taller here.
    ...bp100.openings.map((o) =>
      o.top ? { ...o, top: (o.u[0] < 6 ? [3.6, 4.1] : [4.1, 3.6]) as P2, y: [0.2, 4.15] as P2 } : o
    ),
    { on: 'e', at: 13.5, u: [4.5, 6.25], y: [0.55, 1.88], v: [0.33, 0.67] },
    {
      on: 'e',
      at: 9.21,
      u: [8.92, 9.8],
      y: [0, 2.05],
      kind: 'door',
      trim: false,
      color: '#94603c',
    },
  ],
  roofs: bp100.roofs,
  decks: (bp100.decks || []).filter((deck) => !deck.wooden),
  posts: bp100.posts,
  beams: [
    // Purlins under the wide eaves.
    beam([0.11, 2.09, -0.7], [0.11, 2.09, 10.75], [0.19, 0.2]),
    beam([13.31, 2.09, -0.7], [13.31, 2.09, 10.75], [0.19, 0.2]),
    beam([4.3, 3.76, -0.7], [4.3, 3.76, 0], [0.19, 0.24]),
    beam([9.1, 3.76, -0.7], [9.1, 3.76, 0], [0.19, 0.24]),
    beam([6.7, 4.55, -0.7], [6.7, 4.55, 0.2], [0.17, 0.3]),
    beam([6.7, 4.55, 9.9], [6.7, 4.55, 10.75], [0.17, 0.3]),
    // From the posts of the terraces to the walls between them.
    beam([0, 2.23, 0.02], [4.25, 2.23, 0.02], [0.14, 0.22]),
    beam([9.15, 2.23, 0.02], [13.4, 2.23, 0.02], [0.14, 0.22]),
    // Casings of the big window.
    beam([6.73, 4.2, -0.13], [8.44, 3.62, -0.13], [0.06, 0.12], grey),
    beam([6.73, 4.2, -0.13], [5.02, 3.62, -0.13], [0.06, 0.12], grey),
    beam([6.73, 0.12, -0.13], [6.73, 4.15, -0.13], [0.22, 0.05], grey),
  ],
  rails: [
    { a: [4.35, 10.16], b: [4.35, 11.12], h: 0.86, kind: 'bars', posts: 0 },
    { a: [6.71, 10.16], b: [6.71, 11.12], h: 0.86, kind: 'bars', posts: 0 },
  ],
  steps: [
    stairs([2.1, 4.15], [-0.8, -0.1], 'n'),
    stairs([9.25, 11.4], [-0.8, -0.1], 'n'),
    stairs([-0.8, -0.1], [8.66, 10.1], 'w'),
    stairs([13.5, 14.2], [8.66, 10.1], 'e'),
    stairs([4.5, 6.56], [11.35, 12.05], 's'),
  ],
  boxes: [
    // The back of the fireplace shows on the terrace.
    { x: [3.76, 4.19], y: [0, 3.78], z: [1.62, 1.98], color: stone, pattern: 'rubble' },
    // Ends of the inner walls.
    { x: [13.5, 13.56], y: [0, 2.2], z: [3.88, 4.1], color: '#b27547', pattern: 'wood', lay: 'y' },
    { x: [-0.16, -0.1], y: [0, 2.2], z: [6.3, 6.52], color: '#b27547', pattern: 'wood', lay: 'y' },
  ],
  chimneys: [
    { at: [4.2, 5.12], size: [0.85, 0.72], top: 5.95, kind: 'stone', color: '#bfae98', roof: 'z' },
  ],
  vents: [
    [3.6, 7.3, 0.45],
    [3.6, 7.75, 0.45],
  ],
  pipes: bp100.pipes,
  paving: [
    { x: [-1.4, 14.8], z: [-1.7, -0.1], color: paving },
    { x: [-1.4, -0.1], z: [-0.1, 10.13], color: paving },
    { x: [13.5, 14.8], z: [-0.1, 10.13], color: paving },
    { x: [-1.4, 14.8], z: [10.1, 11.6], color: paving },
    { x: [4.2, 6.9], z: [11.6, 14.5], color: paving },
  ],
  view: { az: 233, el: 7, sun: -6 },
};
