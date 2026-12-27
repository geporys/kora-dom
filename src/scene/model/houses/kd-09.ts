import type { Box, House, P2, P3, Style } from '../types';

// КД-09, by its photos. The entrance is at the bottom of the plan. The left gable is not in the
// photos: its windows are taken from the plan.

const brown = '#93705c';
const dark = '#43474a';
const paving = '#a19e98';

const brick: Style = {
  wall: { kind: 'brick', color: brown, mortar: '#54463e' },
  frame: '#35393c',
  door: '#8d5f43',
  roof: { kind: 'tile', color: '#5b5d60' },
  fascia: dark,
  soffit: '#3c4043',
  gutter: '#3f4346',
  post: brown,
  rail: dark,
  deck: '#a87f60',
  plinth: { kind: 'plain', color: '#5d5f62' },
  woodGrain: 0.5,
};

const [length, width] = [11.6, 8.16];
const ridge = width / 2;
const floor = 0.14;

// Metal casings: they stand out on the brick.
const casing = (side: 'n' | 's' | 'e' | 'w', u: P2, y: P2): Box[] => {
  const w = 0.14;
  const face = { n: 0, s: width, e: length, w: 0 }[side];
  const out = side === 'n' || side === 'w' ? -0.035 : 0.035;
  const deep: P2 = out > 0 ? [face - 0.01, face + out] : [face + out, face + 0.01];
  const along = side === 'n' || side === 's';
  const piece = (a: P2, h: P2): Box => ({
    x: along ? a : deep,
    y: h,
    z: along ? deep : a,
    color: dark,
  });
  return [
    piece([u[0] - w, u[0]], [y[0], y[1]]),
    piece([u[1], u[1] + w], [y[0], y[1]]),
    piece([u[0] - w, u[1] + w], [y[1], y[1] + w]),
    piece([u[0] - w, u[1] + w], [y[0] - 0.09, y[0]]),
  ];
};

const tall: P2 = [0.3, 2.6];
const middle: P2 = [1.05, 2.55];
const windows = [
  { on: 'e', u: [5.13, 6.59], y: tall, v: [0.5], h: [0.78] },
  { on: 'e', u: [1.48, 2.94], y: tall, v: [0.5], h: [0.78] },
  { on: 'n', u: [5.62, 7.02], y: [0.58, 2.58], v: [0.5], h: [0.22] },
  { on: 's', u: [3.62, 4.24], y: middle },
  { on: 's', u: [8.55, 9.83], y: middle, v: [0.46] },
  { on: 'w', u: [1.1, 2.4], y: middle, v: [0.5] },
  { on: 'w', u: [5.2, 6.5], y: middle, v: [0.5] },
] as { on: 'n' | 's' | 'e' | 'w'; u: P2; y: P2; v?: number[]; h?: number[] }[];

export const kd09: House = {
  base: 0.35,
  style: brick,
  bodies: [
    {
      plan: [
        [0, 0],
        [length, 0],
        [length, width],
        [0, width],
      ],
    },
  ],
  openings: [...windows, { on: 's', u: [5.6, 6.55], y: [floor, 2.16], kind: 'door' }],
  roofs: [
    {
      kind: 'gable',
      along: 'x',
      span: [-0.52, length + 0.52],
      ridge: [ridge, 4.89],
      k: 0.415,
      eave: [
        ridge + 0.52,
        [
          [-0.52, 4.33, ridge + 0.52],
          [4.33, 7.65, ridge + 2.4],
          [7.65, length + 0.52, ridge + 0.52],
        ],
      ],
    },
  ],
  decks: [{ x: [4.72, 7.32], z: [width, 10.08], y: floor, lay: 'x' }],
  posts: [
    { at: [4.96, 9.84], y: [floor, 2.32], size: 0.39, kind: 'brick' },
    { at: [7.08, 9.84], y: [floor, 2.32], size: 0.39, kind: 'brick' },
  ],
  beams: [
    { a: [4.5, 2.14, 9.84], b: [7.5, 2.14, 9.84], size: [0.2, 0.2], color: dark },
    // Purlins under the gables.
    ...[ridge, 0.45, width - 0.45].flatMap((z) => {
      const y = z === ridge ? 4.45 : 2.98;
      return [
        { a: [-0.44, y, z] as P3, b: [0.1, y, z] as P3, size: [0.2, 0.26] as P2, color: dark },
        {
          a: [length - 0.1, y, z] as P3,
          b: [length + 0.44, y, z] as P3,
          size: [0.2, 0.26] as P2,
          color: dark,
        },
      ];
    }),
  ],
  steps: [{ x: [5.16, 6.88], z: [10.08, 10.62], to: 's', count: 2, y: floor }],
  boxes: windows.flatMap(({ on, u, y }) => casing(on, u, y)),
  vents: [
    [5.3, 3.9, 0.62],
    [5.75, 3.9, 0.62],
  ],
  pipes: [
    [0.42, width, 's'],
    [length - 0.42, width, 's'],
    [4.98, 10.04, 's'],
    [7.06, 10.04, 's'],
    [length - 0.42, 0, 'n'],
    [0.42, 0, 'n'],
  ],
  paving: [
    { x: [-1, length + 1], z: [-1, 0], color: paving },
    { x: [-1, 0], z: [0, width + 1], color: paving },
    { x: [length, length + 1], z: [0, width + 1], color: paving },
    { x: [0, length], z: [width, width + 1], color: paving },
    { x: [4.6, 7.44], z: [width + 1, 10.7], color: paving },
    { x: [4.9, 7.14], z: [10.7, 14.5], color: '#958d84' },
  ],
  view: { az: -43, el: 7, sun: -8 },
};
