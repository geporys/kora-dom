import type { P2, P3, Side } from './types';

export const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: P3, b: P3): P3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const length = (a: P3) => Math.hypot(...a);
export const unit = (a: P3): P3 => {
  const l = length(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const middle = (a: P3, b: P3): P3 => [
  (a[0] + b[0]) / 2,
  (a[1] + b[1]) / 2,
  (a[2] + b[2]) / 2,
];

export type Quat = [number, number, number, number];
// The turn that takes the axes x, y, z to the given ones.
export const quatOf = (x: P3, y: P3, z: P3): Quat => {
  const [m00, m10, m20] = x;
  const [m01, m11, m21] = y;
  const [m02, m12, m22] = z;
  const trace = m00 + m11 + m22;
  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1);
    return [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s];
  }
  if (m00 > m11 && m00 > m22) {
    const s = 2 * Math.sqrt(1 + m00 - m11 - m22);
    return [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s];
  }
  if (m11 > m22) {
    const s = 2 * Math.sqrt(1 + m11 - m00 - m22);
    return [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s];
  }
  const s = 2 * Math.sqrt(1 + m22 - m00 - m11);
  return [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
};

// Out of a wall, on the plan.
export const OUT: Record<Side, P2> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
export const isAlongX = (side: Side) => side === 'n' || side === 's';

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const spin = (plan: P2[]) =>
  Math.sign(
    plan.reduce((sum, [x, z], i) => {
      const [x2, z2] = plan[(i + 1) % plan.length];
      return sum + x * z2 - x2 * z;
    }, 0)
  );
// The same outline a little smaller.
export const shrink = (plan: P2[], by: number): P2[] => {
  const turn = spin(plan);
  const inward = (a: P2, b: P2): P2 => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(-turn * (b[1] - a[1]) * by) / l, (turn * (b[0] - a[0]) * by) / l];
  };
  return plan.map((p, i) => {
    const before = inward(plan[(i + plan.length - 1) % plan.length], p);
    const after = inward(p, plan[(i + 1) % plan.length]);
    return [p[0] + before[0] + after[0], p[1] + before[1] + after[1]];
  });
};

// Is a point inside a right-angled outline?
export const inside = (plan: P2[], x: number, z: number) =>
  rectsOf(plan).some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);

// A right-angled outline as rectangles [x0, x1, z0, z1].
export const rectsOf = (plan: P2[]): [number, number, number, number][] => {
  const xs = [...new Set(plan.map(([x]) => x))].sort((a, b) => a - b);
  const rects: [number, number, number, number][] = [];
  for (let i = 0; i < xs.length - 1; i += 1) {
    const x = (xs[i] + xs[i + 1]) / 2;
    const crossed = plan
      .map((p, k): [P2, P2] => [p, plan[(k + 1) % plan.length]])
      .filter(([p, q]) => p[1] === q[1] && Math.min(p[0], q[0]) < x && Math.max(p[0], q[0]) > x)
      .map(([p]) => p[1])
      .sort((a, b) => a - b);
    for (let k = 0; k + 1 < crossed.length; k += 2) {
      rects.push([xs[i], xs[i + 1], crossed[k], crossed[k + 1]]);
    }
  }
  return rects;
};
