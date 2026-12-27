import { add, clamp, cross, isAlongX, lerp, OUT, unit } from './math';
import { bar, block, wood, type Part } from './part';
import type { Eave, House, P2, P3, Roof, Style } from './types';

// Roofs. Every roof is a few slopes; a slope is a plane cut into strips that run down from the
// ridge, so gables, hips, porches and eaves of any length are drawn, built and covered with snow
// in the same way.

// From s0 to s1 along the eave; the upper edge goes from a0 to a1, the lower one from b0 to b1.
export type Strip = { s0: number; s1: number; a0: number; a1: number; b0: number; b1: number };
export type Slope = {
  // The point s = 0, t = 0; the ways along the eave and down the slope on the plan.
  o: P3;
  along: P2;
  down: P2;
  // Fall per metre of the plan.
  k: number;
  strips: Strip[];
  cover: Style['roof'];
  // Vertical distance to the boards underneath, and to the top of the walls.
  depth: number;
  open: boolean;
  gutter: boolean;
  // Which slope draws the shared ridge and hips.
  caps: 'none' | 'ridge' | 'hips' | 'all';
  roof: number;
};

const eaveStrips = (eave: Eave, [from, to]: P2): Strip[] =>
  (typeof eave === 'number' ? [[from, to, eave] as [number, number, number]] : eave).map(
    ([a, b, reach]) => ({ s0: a - from, s1: b - from, a0: 0, a1: 0, b0: reach, b1: reach })
  );

// The part of a slope over a rectangle of the plan.
const cutSlope = (slope: Slope, cut: { x?: P2; z?: P2 }): Slope => {
  const range = (way: P2): P2 => {
    const alongX = way[0] !== 0;
    const limit = alongX ? cut.x : cut.z;
    if (!limit) return [-1e9, 1e9];
    const from = alongX ? slope.o[0] : slope.o[2];
    const sign = alongX ? way[0] : way[1];
    const ends = limit.map((v) => (v - from) * sign);
    return [Math.min(...ends), Math.max(...ends)];
  };
  const [sMin, sMax] = range(slope.along);
  const [tMin, tMax] = range(slope.down);
  const strips = slope.strips.flatMap((strip) => {
    const at = (s: number) => {
      const f = (s - strip.s0) / (strip.s1 - strip.s0);
      return [lerp(strip.a0, strip.a1, f), lerp(strip.b0, strip.b1, f)];
    };
    const from = Math.max(strip.s0, sMin);
    const to = Math.min(strip.s1, sMax);
    if (to - from < 0.01) return [];
    // Where the edges of the strip cross the edges of the rectangle.
    const stops = [from, to];
    (
      [
        [strip.a0, strip.a1],
        [strip.b0, strip.b1],
      ] as P2[]
    ).forEach(([p, q]) =>
      [tMin, tMax].forEach((limit) => {
        if (Math.abs(q - p) < 1e-6) return;
        const s = lerp(strip.s0, strip.s1, (limit - p) / (q - p));
        if (s > from + 0.01 && s < to - 0.01) stops.push(s);
      })
    );
    stops.sort((a, b) => a - b);
    return stops.slice(1).flatMap((s1, i) => {
      const s0 = stops[i];
      const [a0, b0, a1, b1] = [...at(s0), ...at(s1)].map((t) => clamp(t, tMin, tMax));
      return b0 - a0 + b1 - a1 < 0.04 ? [] : [{ s0, s1, a0, a1, b0, b1 }];
    });
  });
  return { ...slope, strips };
};

export const slopesOf = (house: House): Slope[] =>
  house.roofs.flatMap((roof, index) => {
    const slopes = wholeRoof(house, roof, index);
    if (!roof.cut) return slopes;
    return slopes.map((slope) => cutSlope(slope, roof.cut!)).filter(({ strips }) => strips.length);
  });

const wholeRoof = (house: House, roof: Roof, index: number): Slope[] => {
  const common = {
    cover: roof.cover || house.style.roof,
    depth: roof.depth ?? 0.24,
    open: roof.open ?? false,
    gutter: roof.gutter ?? true,
    roof: index,
  };
  if (roof.kind === 'gable') {
    const [at, top] = roof.ridge;
    const k = typeof roof.k === 'number' ? [roof.k, roof.k] : roof.k;
    return ([-1, 1] as const).map((side, i) => ({
      ...common,
      o: roof.along === 'x' ? [roof.span[0], top, at] : [at, top, roof.span[0]],
      along: roof.along === 'x' ? [1, 0] : [0, 1],
      down: roof.along === 'x' ? [0, side] : [side, 0],
      k: k[i],
      strips: eaveStrips(roof.eave[i], roof.span),
      caps: i ? 'ridge' : 'none',
    }));
  }
  if (roof.kind === 'shed') {
    const { x, z, down } = roof;
    const alongX = isAlongX(down);
    const [from, to] = alongX ? x : z;
    const reach = alongX ? z[1] - z[0] : x[1] - x[0];
    const o: P3 = [down === 'w' ? x[1] : x[0], roof.y, down === 'n' ? z[1] : z[0]];
    return [
      {
        ...common,
        o,
        along: alongX ? [1, 0] : [0, 1],
        down: OUT[down],
        k: roof.k,
        strips: [{ s0: 0, s1: to - from, a0: 0, a1: 0, b0: reach, b1: reach }],
        caps: 'none',
      },
    ];
  }
  // Hip: the ridge runs along the longer side.
  const alongX = roof.x[1] - roof.x[0] >= roof.z[1] - roof.z[0];
  const [l, w] = alongX ? [roof.x, roof.z] : [roof.z, roof.x];
  const long = l[1] - l[0];
  const half = (w[1] - w[0]) / 2;
  const mid = (w[0] + w[1]) / 2;
  const top = roof.y + roof.k * half;
  const ends = roof.ends || [roof.k, roof.k];
  const runs = ends.map((end) => Math.min(long / 2, (roof.k * half) / end));
  const at = (u: number, v: number): P3 => (alongX ? [u, top, v] : [v, top, u]);
  const sides = ([-1, 1] as const).map((side, i): Slope => ({
    ...common,
    o: at(l[0], mid),
    along: alongX ? [1, 0] : [0, 1],
    down: alongX ? [0, side] : [side, 0],
    k: roof.k,
    strips: [
      { s0: 0, s1: runs[0], a0: half, a1: 0, b0: half, b1: half },
      { s0: runs[0], s1: long - runs[1], a0: 0, a1: 0, b0: half, b1: half },
      { s0: long - runs[1], s1: long, a0: 0, a1: half, b0: half, b1: half },
    ].filter((strip) => strip.s1 - strip.s0 > 0.01),
    caps: i ? 'all' : 'hips',
  }));
  const caps = runs.map((run, i): Slope => ({
    ...common,
    o: at(i ? l[1] - run : l[0] + run, w[0]),
    along: alongX ? [0, 1] : [1, 0],
    down: alongX ? [i ? 1 : -1, 0] : [0, i ? 1 : -1],
    k: (roof.k * half) / run,
    strips: [
      { s0: 0, s1: half, a0: run, a1: 0, b0: run, b1: run },
      { s0: half, s1: half * 2, a0: 0, a1: run, b0: run, b1: run },
    ],
    caps: 'none',
  }));
  return [...sides, ...caps];
};

export const pointOn = (slope: Slope, s: number, t: number, below = 0): P3 => [
  slope.o[0] + slope.along[0] * s + slope.down[0] * t,
  slope.o[1] - slope.k * t - below,
  slope.o[2] + slope.along[1] * s + slope.down[1] * t,
];
export const normalOf = ({ down, k }: Slope): P3 => unit([down[0] * k, 1, down[1] * k]);
export const fallOf = ({ down, k }: Slope): P3 => unit([down[0], -k, down[1]]);

// Height of the covering over a point of the plan; null outside the slope.
const EDGE = 0.012;
export const heightOn = (slope: Slope, x: number, z: number): number | null => {
  const dx = x - slope.o[0];
  const dz = z - slope.o[2];
  const s = dx * slope.along[0] + dz * slope.along[1];
  const t = dx * slope.down[0] + dz * slope.down[1];
  const strip = slope.strips.find(({ s0, s1 }) => s >= s0 - EDGE && s <= s1 + EDGE);
  if (!strip) return null;
  const f = clamp((s - strip.s0) / (strip.s1 - strip.s0));
  if (t < lerp(strip.a0, strip.a1, f) - EDGE || t > lerp(strip.b0, strip.b1, f) + EDGE) return null;
  return slope.o[1] - slope.k * t;
};
// Where walls end: just under the boards.
export const wallTop = (slope: Slope) => (slope.open ? 0.1 : slope.depth);

// ---------------------------------------------------------------------------------------------

type Edge = {
  kind: 'verge' | 'eave' | 'ridge' | 'hip';
  // [s, t] of both ends; a verge goes down.
  a: P2;
  b: P2;
  // For a verge: −1 at the low end of the slope, 1 at the high one.
  side: number;
};

export const edgesOf = (slope: Slope): Edge[] => {
  const edges: Edge[] = [];
  const push = (edge: Edge) => {
    const last = edges[edges.length - 1];
    // One long board instead of several in a line.
    if (
      last &&
      last.kind === edge.kind &&
      (edge.kind === 'eave' || edge.kind === 'ridge') &&
      Math.abs(last.b[0] - edge.a[0]) < 1e-6 &&
      Math.abs(last.b[1] - edge.a[1]) < 1e-6
    ) {
      last.b = edge.b;
    } else edges.push(edge);
  };
  const { strips } = slope;
  strips.forEach(({ s0, s1, a0, a1 }) =>
    push({ kind: Math.abs(a0 - a1) < 1e-6 ? 'ridge' : 'hip', a: [s0, a0], b: [s1, a1], side: 0 })
  );
  strips.forEach(({ s0, s1, b0, b1 }) => push({ kind: 'eave', a: [s0, b0], b: [s1, b1], side: 0 }));
  const verge = (s: number, [a, b]: P2, side: number) => {
    if (b - a > 0.04) edges.push({ kind: 'verge', a: [s, a], b: [s, b], side });
  };
  strips.forEach((strip, i) => {
    const before = strips[i - 1];
    const own: P2 = [strip.a0, strip.b0];
    if (!before) verge(strip.s0, own, -1);
    else {
      const other: P2 = [before.a1, before.b1];
      if (own[1] > other[1]) verge(strip.s0, [Math.max(own[0], other[1]), own[1]], -1);
      if (other[1] > own[1]) verge(strip.s0, [Math.max(other[0], own[1]), other[1]], 1);
    }
    if (i === strips.length - 1) verge(strip.s1, [strip.a1, strip.b1], 1);
  });
  return edges;
};

// ---------------------------------------------------------------------------------------------
// Rafters, boards along the edges, gutters.

export const ROOF_ORDER = { rafters: 11, cover: 13, trims: 16.6 };

// The parts of a ridge or a hip that are not covered by a neighbouring roof, as shares of its length.
const uncovered = (slope: Slope, all: Slope[], a: P3, b: P3): P2[] => {
  const others = all.filter(({ roof }) => roof !== slope.roof);
  if (!others.length) return [[0, 1]];
  const own = all.filter(({ roof }) => roof === slope.roof);
  const highest = (list: Slope[], x: number, z: number) =>
    list.reduce((best, item) => Math.max(best, heightOn(item, x, z) ?? -99), -99);
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const [dx, dz] = [(b[0] - a[0]) / long, (b[2] - a[2]) / long];
  const count = Math.max(2, Math.round(long / 0.1));
  const spans: P2[] = [];
  for (let i = 0; i < count; i += 1) {
    const f = (i + 0.5) / count;
    const [x, z] = [lerp(a[0], b[0], f), lerp(a[2], b[2], f)];
    // How far the neighbour is above this roof on both sides of the edge.
    const over = [-0.07, 0.07].map(
      (off) =>
        highest(others, x - dz * off, z + dx * off) - highest(own, x - dz * off, z + dx * off)
    );
    const [least, most] = [Math.min(...over), Math.max(...over)];
    const first = others.some(({ roof }) => roof < slope.roof);
    const hidden = least > -0.012 && most < 0.15 && (most > 0.012 || first);
    if (hidden) continue;
    const last = spans[spans.length - 1];
    if (last && Math.abs(last[1] - i / count) < 1e-6) last[1] = (i + 1) / count;
    else spans.push([i / count, (i + 1) / count]);
  }
  return spans.filter(([p, q]) => (q - p) * long > 0.15);
};

// The eaves of a hip roof are closed from below by level boards.
export const flatSoffits = (house: House): Part[] =>
  house.roofs.flatMap((roof, i) => {
    if (roof.kind !== 'hip' || roof.open) return [];
    const within = ([from, to]: P2, limit?: P2): P2 => [
      Math.max(from + 0.03, limit ? limit[0] : -1e9),
      Math.min(to - 0.03, limit ? limit[1] : 1e9),
    ];
    const y = roof.y - (roof.depth ?? 0.24);
    return [
      block(
        within(roof.x, roof.cut?.x),
        [y, y + 0.02],
        within(roof.z, roof.cut?.z),
        house.style.soffit,
        ROOF_ORDER.rafters + i * 0.35
      ),
    ];
  });

export const roofParts = (slope: Slope, style: Style, all: Slope[]): Part[] => {
  const parts: Part[] = [];
  const up = normalOf(slope);
  const grain = style.woodGrain ?? 1;
  const total = slope.strips[slope.strips.length - 1].s1;
  const later = slope.roof * 0.35;

  // Rafters. Under open eaves they hang below the boards.
  const [high, low] = slope.open ? [0.09, 0.26] : [0.06, slope.depth - 0.02];
  const cos = up[1];
  const count = Math.max(2, Math.round(total / 0.62));
  for (let i = 0; i <= count; i += 1) {
    const s = 0.12 + ((total - 0.24) * i) / count;
    const strip = slope.strips.find(({ s0, s1 }) => s >= s0 && s <= s1);
    if (!strip) continue;
    const f = (s - strip.s0) / (strip.s1 - strip.s0);
    const a = lerp(strip.a0, strip.a1, f) + 0.03;
    const b = lerp(strip.b0, strip.b1, f) - 0.05 - (low - high) * slope.k;
    if (b - a < 0.25) continue;
    const below = (high + low) / 2;
    parts.push(
      bar(
        pointOn(slope, s, a, below),
        pointOn(slope, s, b, below),
        0.05,
        (low - high) * cos,
        style.soffit,
        ROOF_ORDER.rafters + later + (s / total) * 1.6,
        { ...wood(grain), up }
      )
    );
  }

  const order = ROOF_ORDER.trims + later;
  const deep = slope.open ? 0.24 : slope.depth;
  // Is there another slope behind the ridge?
  const facing = all.some(
    ({ roof, down }) =>
      roof === slope.roof && down[0] === -slope.down[0] && down[1] === -slope.down[1]
  );
  edgesOf(slope).forEach((edge) => {
    const a = pointOn(slope, ...edge.a);
    const b = pointOn(slope, ...edge.b);
    if (edge.kind === 'verge') {
      const out: P3 = [slope.along[0] * edge.side, 0, slope.along[1] * edge.side];
      const lift = (p: P3, off: number, below: number): P3 => {
        const q = add(p, out, off);
        return [q[0], q[1] - below, q[2]];
      };
      // At the ridge the boards of both slopes meet with a plumb joint.
      const meets = facing && edge.a[1] < 0.01;
      const board = (off: number, below: number, width: number, height: number) => {
        const from = meets ? pointOn(slope, edge.a[0], (slope.k * cos * height) / 2 - 0.006) : a;
        return {
          ends: [lift(from, off, below), lift(b, off, below)] as const,
          size: [width, height] as const,
          extra: { up, ...(meets && { cut: [-slope.k * height, 0] as P2 }) },
        };
      };
      const face = board(0.02, deep / 2 + 0.01, 0.045, (deep + 0.02) * cos);
      const cap = board(0.03, 0.005, 0.1, 0.05);
      parts.push(
        bar(...face.ends, ...face.size, style.fascia, order, { ...wood(grain), ...face.extra }),
        bar(...cap.ends, ...cap.size, slope.cover.color, order + 0.1, cap.extra)
      );
      return;
    }
    if (edge.kind === 'eave') {
      const down: P3 = [slope.down[0], 0, slope.down[1]];
      const at = (p: P3, off: number, below: number): P3 => {
        const q = add(p, down, off);
        return [q[0], q[1] - below, q[2]];
      };
      const high2 = slope.open ? 0.13 : deep * 0.86;
      parts.push(
        bar(
          at(a, 0, high2 / 2 + 0.03),
          at(b, 0, high2 / 2 + 0.03),
          0.035,
          high2,
          style.fascia,
          order,
          {
            ...wood(grain),
          }
        )
      );
      if (style.gutter && slope.gutter) {
        parts.push(
          bar(at(a, 0.075, 0.075), at(b, 0.075, 0.075), 0.13, 0.11, style.gutter, order + 1.2, {
            round: true,
          })
        );
      }
      return;
    }
    const wanted =
      slope.caps === 'all' ||
      (edge.kind === 'ridge' && slope.caps === 'ridge') ||
      (edge.kind === 'hip' && slope.caps === 'hips');
    if (wanted && (edge.kind === 'hip' || edge.a[1] === 0)) {
      const at = (f: number): P3 => [
        lerp(a[0], b[0], f),
        lerp(a[1], b[1], f) + 0.012,
        lerp(a[2], b[2], f),
      ];
      uncovered(slope, all, a, b).forEach(([from, to]) =>
        parts.push(
          bar(at(from), at(to), 0.2, 0.09, slope.cover.color, order + 0.3, { round: true })
        )
      );
    }
  });
  return parts;
};

// ---------------------------------------------------------------------------------------------
// The covering and the boards under it: pieces about a metre wide, laid one after another.

const KINDS = { tile: 0, shingle: 1, seam: 2 };

export type Sheet = {
  position: number[];
  normal: number[];
  // Metres along the eave and down the slope, for the pattern.
  st: number[];
  // The way along the eave.
  along: number[];
  // Middle of the piece.
  piece: number[];
  // Order, seed, kind: 0 tile, 1 shingle, 2 seam, 3 boards underneath, 4 cut edge.
  info: number[];
  color: number[];
  index: number[];
};
export const emptySheet = (): Sheet => ({
  position: [],
  normal: [],
  st: [],
  along: [],
  piece: [],
  info: [],
  color: [],
  index: [],
});

export const addSlope = (
  sheet: Sheet,
  slope: Slope,
  colors: { cover: P3; soffit: P3 },
  random: () => number
) => {
  const n = normalOf(slope);
  const flat = 1 / n[1];
  const total = slope.strips[slope.strips.length - 1].s1;
  const later = slope.roof * 0.35;
  const eave: P3 = [slope.along[0], 0, slope.along[1]];
  // Which way round a face has to go to look up.
  const mirrored = cross(eave, fallOf(slope))[1] > 0;

  const face = (
    corners: P2[],
    below: number,
    normal: P3,
    centre: P3,
    info: P3,
    color: P3,
    flip: boolean
  ) => {
    const base = sheet.position.length / 3;
    corners.forEach(([s, t]) => {
      sheet.position.push(...pointOn(slope, s, t, below));
      sheet.normal.push(...normal);
      sheet.st.push(s, t * flat);
      sheet.along.push(...eave);
      sheet.piece.push(...centre);
      sheet.info.push(...info);
      sheet.color.push(...color);
    });
    if (flip) sheet.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    else sheet.index.push(base, base + 2, base + 1, base, base + 3, base + 2);
  };

  slope.strips.forEach((strip) => {
    const wide = strip.s1 - strip.s0;
    const count = Math.max(1, Math.round(wide / 1.05));
    for (let i = 0; i < count; i += 1) {
      const [f0, f1] = [i / count, (i + 1) / count];
      const [s0, s1] = [strip.s0 + wide * f0, strip.s0 + wide * f1];
      const top: P2 = [lerp(strip.a0, strip.a1, f0), lerp(strip.a0, strip.a1, f1)];
      const low: P2 = [lerp(strip.b0, strip.b1, f0), lerp(strip.b0, strip.b1, f1)];
      const corners: P2[] = [
        [s0, top[0]],
        [s1, top[1]],
        [s1, low[1]],
        [s0, low[0]],
      ];
      const centre = pointOn(slope, (s0 + s1) / 2, (top[0] + top[1] + low[0] + low[1]) / 4);
      const seed = random();
      const at = (s0 + s1) / 2 / total;
      const cover: P3 = [
        ROOF_ORDER.cover + later + at * 3,
        seed,
        KINDS[slope.cover.kind] + (slope.cover.mix || 0) * 0.4,
      ];
      const boards: P3 = [ROOF_ORDER.cover - 0.8 + later + at * 2.4, seed, 3];
      const downwards: P3 = [-n[0], -n[1], -n[2]];
      face(corners, 0, n, centre, cover, colors.cover, mirrored);
      face(corners, 0.05, downwards, centre, [cover[0], seed, 4], colors.cover, !mirrored);
      // The boards show from below; their top closes the roof from above while it is built.
      const under = slope.open ? 0.07 : slope.depth;
      face(corners, under, downwards, centre, boards, colors.soffit, !mirrored);
      face(corners, under - 0.012, n, centre, boards, colors.soffit, mirrored);
    }
  });
};

// ---------------------------------------------------------------------------------------------
// Snow on a slope: a soft slab that thins out at the free edges.

export const addSnow = (
  out: { position: number[]; thick: number[]; index: number[] },
  slope: Slope
) => {
  const free = edgesOf(slope).filter(({ kind }) => kind === 'verge' || kind === 'eave');
  const distance = (s: number, t: number) =>
    free.reduce((least, { a, b }) => {
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const f = clamp(((s - a[0]) * dx + (t - a[1]) * dy) / (dx * dx + dy * dy));
      return Math.min(least, Math.hypot(s - a[0] - dx * f, t - a[1] - dy * f));
    }, 9);
  const round = (d: number) => {
    const t = clamp(d / 0.26);
    return Math.sqrt(1 - (1 - t) * (1 - t));
  };
  const mirrored = cross([slope.along[0], 0, slope.along[1]], fallOf(slope))[1] > 0;
  // Rows are closer together at the edges, where the slab rounds off.
  const ease = (t: number) => t - Math.sin(t * Math.PI * 2) * 0.12;
  slope.strips.forEach((strip) => {
    const wide = strip.s1 - strip.s0;
    const ns = Math.max(2, Math.round(wide * 4));
    const nt = Math.max(3, Math.round(Math.max(strip.b0 - strip.a0, strip.b1 - strip.a1) * 5));
    const base = out.position.length / 3;
    for (let i = 0; i <= ns; i += 1) {
      const f = ease(i / ns);
      const s = strip.s0 + wide * f;
      const a = lerp(strip.a0, strip.a1, f);
      const b = lerp(strip.b0, strip.b1, f);
      for (let j = 0; j <= nt; j += 1) {
        const t = a + (b - a) * ease(j / nt);
        const p = pointOn(slope, s, t, -0.012);
        const wave =
          Math.sin(p[0] * 1.3 + p[2]) * 0.018 + Math.sin(p[0] * 0.45 - p[2] * 1.9) * 0.03;
        out.position.push(...p);
        out.thick.push(round(distance(s, t)) * (0.17 + wave) + 0.012);
      }
    }
    for (let i = 0; i < ns; i += 1) {
      for (let j = 0; j < nt; j += 1) {
        const a = base + i * (nt + 1) + j;
        const [b, c, d] = [a + 1, a + nt + 1, a + nt + 2];
        if (mirrored) out.index.push(a, c, b, b, c, d);
        else out.index.push(a, b, c, b, d, c);
      }
    }
  });
};
