import { cross, dot, length, middle, quatOf, sub, unit, type Quat } from './math';
import type { P2, P3 } from './types';

// What is drawn on a part, see kit.ts.
export const Pattern = {
  Plain: 0,
  Wood: 1,
  Brick: 2,
  Rubble: 3,
  Block: 4,
  Ledge: 5,
  Paving: 6,
} as const;
export type Pattern = (typeof Pattern)[keyof typeof Pattern];
export const STONE = {
  rubble: Pattern.Rubble,
  block: Pattern.Block,
  ledge: Pattern.Ledge,
  plain: Pattern.Plain,
} as const;

// A box of the house: a beam, a board, a course of bricks.
export type Part = {
  c: P3;
  s: P3;
  // The long side: 0 = x, 1 = y, 2 = z. The grain runs along it.
  axis: 0 | 1 | 2;
  turn?: Quat;
  // How much shorter the top edge is at the low and high end: gable boards follow the roof.
  cut?: P2;
  color: string;
  pattern: Pattern;
  // 0…1: how much of the wood grain shows.
  grain?: number;
  bevel?: number;
  // Building order; only the order matters, the values are normalised later.
  order: number;
  // Round: pipes, vents, thin rails.
  round?: boolean;
};

type Extra = Partial<Pick<Part, 'pattern' | 'grain' | 'bevel' | 'round' | 'cut'>>;

export const wood = (grain = 1): Extra => ({ pattern: Pattern.Wood, grain, bevel: 0.01 });

// A box between two corners.
export const block = (
  [x0, x1]: P2,
  [y0, y1]: P2,
  [z0, z1]: P2,
  color: string,
  order: number,
  extra: Extra & { axis?: 0 | 1 | 2 } = {}
): Part => {
  const s: P3 = [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)];
  const long = s[0] >= s[1] && s[0] >= s[2] ? 0 : s[1] >= s[2] ? 1 : 2;
  return {
    c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
    s,
    axis: long,
    color,
    pattern: Pattern.Plain,
    order,
    ...extra,
  };
};

// A straight piece from a to b, `width` across and `height` along `up`.
export const bar = (
  a: P3,
  b: P3,
  width: number,
  height: number,
  color: string,
  order: number,
  extra: Extra & { up?: P3 } = {}
): Part => {
  const { up = [0, 1, 0], ...rest } = extra;
  const z = unit(sub(b, a));
  let y = up;
  if (Math.abs(dot(z, unit(up))) > 0.999) y = [1, 0, 0];
  y = unit(sub(y, [z[0] * dot(y, z), z[1] * dot(y, z), z[2] * dot(y, z)]));
  const x = cross(y, z);
  return {
    c: middle(a, b),
    s: [width, height, length(sub(b, a))],
    axis: 2,
    turn: quatOf(x, y, z),
    color,
    pattern: Pattern.Plain,
    order,
    ...rest,
  };
};

// Mortar is grey: one number is enough for it.
export const brightness = (color: string) => {
  const n = parseInt(color.slice(1), 16);
  const mean = (((n >> 16) & 255) + ((n >> 8) & 255) + (n & 255)) / 765;
  return mean ** 2.2;
};
