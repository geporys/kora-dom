import type { Beam, Box, House, P2, P3, Post, Style } from '../types';

// БП-140. The plan as drawn: the veranda with the balcony at the top (−z), the entrance and the
// side veranda on the right (+x).

const white = '#ecebe8';
const brown = '#56443a';
const iron = '#3c3633';

const chalet: Style = {
  wall: { kind: 'beam', color: '#efedea', grain: 0.25 },
  trim: { color: '#46372f', width: 0.07 },
  frame: '#46372f',
  door: '#46372f',
  roof: { kind: 'shingle', color: '#493f3d', mix: 0.35 },
  fascia: white,
  soffit: '#dedbd4',
  gutter: iron,
  post: brown,
  rail: brown,
  deck: '#6d5c50',
  plinth: { kind: 'ledge', color: '#8f887e' },
  woodGrain: 0.55,
};

const ridge: P2 = [4.06, 8.5];
const k = 0.765;
const [low, high] = [-1.09, 10.21];
const cover = (x: number) => ridge[1] - Math.abs(x - ridge[0]) * k;

const post = (x: number, z: number, from: number, to: number): Post => ({
  at: [x, z],
  y: [from, to],
  size: 0.23,
});
const log = (a: P3, b: P3, size: P2): Beam => ({ a, b, size, color: white });
// Logs under the slopes that carry the roof; their ends show at both gables.
const purlin = (x: number, bottom: number): Beam[] => {
  const top = cover(x) - 0.52;
  const y = (bottom + top) / 2;
  const size: P2 = [0.18, top - bottom];
  return [log([x, y, -0.86], [x, y, 1.7], size), log([x, y, 10.8], [x, y, 11.66], size)];
};
// The lower boards of the gables; they meet over the ridge.
const boards = (z: number): Beam[] =>
  [low, high].map((x) => {
    const past = ridge[0] + Math.sign(ridge[0] - x) * 0.07;
    return log([past, ridge[1] + 0.07 * k - 0.63, z], [x, cover(x) - 0.63, z], [0.045, 0.24]);
  });
// Ends of the rafters under the eaves.
const rafters = (from: number, to: number): Beam[] =>
  Array.from({ length: 14 }, (_, i) => {
    const z = i * 0.831;
    return log([from, cover(from) - 0.62, z], [to, cover(to) - 0.62, z], [0.1, 0.24]);
  });
// Two boards and short battens in pairs.
const fence = ([x0, z0]: P2, [x1, z1]: P2, y: number, battens: number[]): Beam[] => {
  const alongX = z0 === z1;
  const board = (h: number): Beam => ({
    a: [x0, y + h, z0],
    b: [x1, y + h, z1],
    size: [0.045, 0.17],
    color: brown,
  });
  const pairs = battens.flatMap((u) =>
    [-0.045, 0.045].map((off): Beam => {
      const [x, z] = alongX ? [u + off, z0] : [x0, u + off];
      return { a: [x, y + 0.05, z], b: [x, y + 0.86, z], size: [0.035, 0.035], color: brown };
    })
  );
  return [board(0.29), board(0.81), ...pairs];
};
// Snow guards: two bars on brackets.
const guards = (x: number, ways: P2[]): Beam[] =>
  ways.flatMap(([z0, z1]) => [
    ...[0.1, 0.2].map((h): Beam => ({
      a: [x, cover(x) + h, z0],
      b: [x, cover(x) + h, z1],
      size: [0.035, 0.035],
      color: iron,
    })),
    ...[z0 + 0.2, z1 - 0.2].map((z): Beam => ({
      a: [x, cover(x) - 0.02, z],
      b: [x, cover(x) + 0.23, z],
      size: [0.05, 0.03],
      color: iron,
    })),
  ]);

export const bp140: House = {
  base: 0.74,
  style: chalet,
  bodies: [
    {
      plan: [
        [-0.1, 1.7],
        [8.1, 1.7],
        [8.1, 10.9],
        [-0.1, 10.9],
      ],
    },
    // The boarded gable over the balcony.
    {
      plan: [
        [2.58, -0.08],
        [5.42, -0.08],
        [5.42, 0.08],
        [2.58, 0.08],
      ],
      y: [6.26],
      wall: { kind: 'siding', color: '#efedea', grain: 0.25, step: 0.19 },
      hanging: true,
    },
  ],
  openings: [
    // The veranda.
    { on: 'n', at: 1.7, u: [0.75, 1.94], y: [0.7, 2.51], grid: [3, 3] },
    { on: 'n', at: 1.7, u: [3.08, 4.05], y: [0.7, 2.51], grid: [2, 3] },
    { on: 'n', at: 1.7, u: [4.18, 5.02], y: [0, 2.51] },
    { on: 'n', at: 1.7, u: [6.12, 7.31], y: [0.7, 2.51], grid: [3, 3] },
    // The balcony.
    { on: 'n', at: 1.7, u: [1.25, 2.6], y: [3.84, 5.49], grid: [3, 3] },
    { on: 'n', at: 1.7, u: [2.72, 3.57], y: [3.2, 5.49] },
    { on: 'n', at: 1.7, u: [4.5, 5.35], y: [3.2, 5.49] },
    { on: 'n', at: 1.7, u: [5.47, 6.82], y: [3.84, 5.49], grid: [3, 3] },
    // The side veranda.
    { on: 'e', u: [2.8, 4.59], y: [1.53, 2.78], grid: [3, 2] },
    { on: 'e', u: [6.7, 7.49], y: [2.1, 2.76] },
    { on: 'e', u: [8.1, 8.94], y: [0, 2.51] },
    // The left side.
    { on: 'w', u: [2.82, 4.53], y: [0.98, 2.72], grid: [4, 3] },
    { on: 'w', u: [5.77, 7.33], y: [2.56, 4.22], grid: [3, 3] },
    { on: 'w', u: [8.47, 10.19], y: [0.98, 2.72], grid: [4, 3] },
    // The back.
    { on: 's', u: [4.42, 5.2], y: [2.12, 2.75] },
    { on: 's', u: [5.97, 7.45], y: [1.61, 2.72], grid: [3, 2] },
    { on: 's', u: [1.82, 3.66], y: [4.2, 5.9], grid: [4, 3] },
    { on: 's', u: [4.43, 6.28], y: [4.2, 5.9], grid: [4, 3] },
  ],
  roofs: [
    {
      kind: 'gable',
      along: 'z',
      span: [-1.03, 11.82],
      ridge,
      k,
      eave: [ridge[0] - low, high - ridge[0]],
      depth: 0.5,
    },
  ],
  decks: [
    { x: [-0.12, 9.48], z: [-0.14, 1.7], lay: 'x' },
    { x: [8.1, 9.48], z: [1.7, 9.35], lay: 'x' },
    { x: [-0.1, 8.1], z: [-0.02, 1.7], y: 3.12, thick: 0.16, lay: 'x' },
  ],
  posts: [
    ...[0.02, 2.5, 5.5, 8, 9.33].map((x) => post(x, 0, 0, 2.6)),
    ...[1.8, 5.25, 7.8, 9.2].map((z) => post(9.33, z, 0, 2.75)),
    post(0.02, 0, 3.1, 4.3),
    post(2.5, 0, 3.1, 6.2),
    post(5.5, 0, 3.1, 6.2),
    post(8, 0, 3.1, 4.3),
  ],
  beams: [
    // The balcony: two logs along the front, crossed at the posts.
    log([-0.3, 2.71, 0], [9.6, 2.71, 0], [0.2, 0.26]),
    log([-0.3, 2.97, 0], [9.6, 2.97, 0], [0.2, 0.26]),
    ...[0.02, 2.5, 5.5, 8].map((x) => log([x, 2.84, -0.26], [x, 2.84, 1.7], [0.17, 0.68])),
    // The side veranda.
    ...[0, 1, 2, 3].map((i) =>
      log([9.33, 2.85 + i * 0.25, -0.26], [9.33, 2.85 + i * 0.25, 9.46], [0.2, 0.25])
    ),
    ...purlin(0, 4.24),
    ...purlin(2.5, 6.15),
    ...purlin(5.5, 6.15),
    ...purlin(8, 4.24),
    ...purlin(ridge[0], 7.24),
    // The tie of the back gable.
    log([2.4, 6.53, 11.5], [5.65, 6.53, 11.5], [0.12, 0.48]),
    ...boards(-1.04),
    ...boards(11.83),
    ...rafters(-0.12, low + 0.06),
    ...rafters(9.36, high - 0.06),
    ...fence([0.14, 0], [2.38, 0], 0, [0.62, 1.88]),
    ...fence([2.62, 0], [5.38, 0], 0, [3.02, 3.95]),
    ...fence([0.02, 0.12], [0.02, 1.7], 0, [0.93]),
    ...fence([9.33, 0.12], [9.33, 1.68], 0, [0.9]),
    ...fence([9.33, 1.92], [9.33, 5.13], 0, [2.21, 3.55, 4.88]),
    ...fence([9.33, 5.37], [9.33, 7.68], 0, [5.75, 7.32]),
    ...fence([9.33, 7.92], [9.33, 9.08], 0, [8.5]),
    ...fence([0.14, 0], [2.38, 0], 3.1, [0.57, 1.95]),
    ...fence([2.62, 0], [5.38, 0], 3.1, [2.99, 3.99, 5.03]),
    ...fence([5.62, 0], [7.88, 0], 3.1, [6.04, 7.41]),
    ...fence([0.02, 0.12], [0.02, 1.7], 3.1, [0.93]),
    ...fence([8, 0.12], [8, 1.7], 3.1, [0.93]),
    ...guards(-0.35, [
      [0.1, 2.4],
      [4.2, 6.5],
      [8.2, 10.5],
    ]),
    ...guards(9.3, [
      [0.1, 2.4],
      [4.2, 6.5],
      [8.2, 10.5],
    ]),
  ],
  boxes: [
    // The lower half of the entrance door.
    { x: [8.02, 8.07], y: [0.06, 0.66], z: [8.16, 8.88], color: '#46372f', pattern: 'wood' },
    // Steps of the same stone as the plinth.
    ...[0, 1, 2].map((i): Box => ({
      x: [5.55, 9.4],
      y: [-1.1, -0.185 * (i + 1)],
      z: [-0.48 - i * 0.35, -0.1 - i * 0.35],
      color: '#857e75',
      pattern: 'ledge',
    })),
  ],
  chimneys: [{ at: [6.87, 6.53], size: [0.78, 0.7], top: 7.92, kind: 'plaster', color: white }],
  stubs: [
    { on: 'w', u: 5.25 },
    { on: 'w', u: 7.8 },
    { on: 's', u: 4, y: [3.2, 9] },
    { on: 'n', at: 1.7, u: 4, y: [3.2, 9] },
    { on: 'n', at: 1.7, u: 2.5, y: [0, 2.6] },
    { on: 'n', at: 1.7, u: 5.5, y: [0, 2.6] },
    { on: 'e', u: 5.25, y: [0, 3.2] },
    { on: 'e', u: 7.8, y: [0, 3.2] },
  ],
  pipes: [
    [-0.1, 1.98, 'w'],
    [-0.1, 10.62, 'w'],
    [9.45, 9.2, 'e'],
    [9.45, 1.8, 'e'],
  ],
  lamps: [
    [4, 2.5, 0.8],
    [8.7, 2.6, 5],
    [4, 5.6, 0.8],
  ],
  view: { az: -60, el: 7, sun: 12 },
};
