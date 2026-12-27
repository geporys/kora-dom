// БП-90 from the catalogue as a list of parts, in metres. The sizes come from its plan and
// facades and were checked against a photo of the finished frame on site (see photo.ts).
//
// x runs along the house from the back wall to the terrace, z across it (the entrance is on the
// z = 8 side), y goes up from the top of the plinth.

export type Vec3 = [number, number, number];

// What a part is painted with: an index into the palette of the current look.
export const Paint = { Wall: 0, Beam: 1, Trim: 2, Rafter: 3, Roof: 4, Frame: 5, Core: 6 } as const;
export type Paint = (typeof Paint)[keyof typeof Paint];

// The pattern drawn on a part.
export const Pattern = { Plain: 0, Timber: 1, Brick: 2, Shingle: 3 } as const;
export type Pattern = (typeof Pattern)[keyof typeof Pattern];

export type Part = {
  c: Vec3;
  s: Vec3;
  // The long side of the part: 0 = x, 1 = y, 2 = z.
  axis: 0 | 1 | 2;
  // Building order; only the order matters, the values are normalised later.
  order: number;
  paint: Paint;
  pattern: Pattern;
  // Turn about x, for rafters and everything on the roof.
  tilt?: number;
  // How much shorter the top edge is at the low and high end: gable beams follow the roof.
  cut?: [number, number];
  // Parts of the timber kit lie in stacks before the house is built.
  kit?: boolean;
};

// One course of 145×195 beam.
export const COURSE = 0.19;
export const LENGTH = 12.49;
export const WIDTH = 8;
export const TERRACE = 15.01;
const THICK = 0.17;
const STUB = 0.3;
const MAX_BEAM = 6;

const RIDGE_Z = 4;
const SLOPE = 0.474;
export const TILT = Math.atan(SLOPE);
export const ROOF = { ridge: 5.51, x0: -0.8, x1: 15.8, eave: 4.85, porchEave: 5.7 };
const PORCH = { from: 3.35, to: 7.65 };
export const roofTop = (z: number) => ROOF.ridge - SLOPE * Math.abs(z - RIDGE_Z);
const roofUnder = (z: number) => roofTop(z) - 0.31;

// from, to along the wall; bottom and top in courses.
type Opening = [number, number, number, number];
type Wall = {
  dir: 'x' | 'z';
  at: number;
  from: number;
  to: number;
  gable?: boolean;
  outer?: boolean;
  openings?: Opening[];
};

const FRONT_UPPER: Opening = [2.96, 5.04, 14, 21];

const OUTER: Wall[] = [
  {
    dir: 'x',
    at: WIDTH,
    from: 0,
    to: LENGTH,
    outer: true,
    openings: [
      [5.7, 6.6, 0, 12],
      [8.5, 11.5, 2, 13],
    ],
  },
  {
    dir: 'z',
    at: LENGTH,
    from: 0,
    to: WIDTH,
    outer: true,
    gable: true,
    openings: [[0.81, 2.1, 1, 13], [2.99, 5.01, 0, 13], [5.9, 7.19, 1, 13], FRONT_UPPER],
  },
  {
    dir: 'x',
    at: 0,
    from: 0,
    to: LENGTH,
    outer: true,
    openings: [
      [6.38, 7.19, 7, 13],
      [8.7, 11.7, 7, 10],
    ],
  },
  {
    dir: 'z',
    at: 0,
    from: 0,
    to: WIDTH,
    outer: true,
    gable: true,
    openings: [
      [1, 3.01, 2, 13],
      [5, 7.01, 2, 13],
    ],
  },
];

const INNER: Wall[] = [
  {
    dir: 'z',
    at: 3.49,
    from: 0,
    to: WIDTH,
    openings: [
      [2.7, 3.51, 0, 11],
      [4.5, 5.31, 0, 11],
      [5.91, 6.71, 0, 11],
    ],
  },
  { dir: 'z', at: 7.49, from: 0, to: 2.44 },
  { dir: 'z', at: 7.49, from: 5.6, to: WIDTH },
  { dir: 'x', at: 4, from: 0.1, to: 3.39 },
  { dir: 'x', at: 2.4, from: 3.59, to: 7.39, openings: [[5.1, 5.89, 0, 11]] },
  { dir: 'x', at: 5.6, from: 3.59, to: 5.4 },
];

export const WALLS = [...OUTER, ...INNER];
const WALL_COURSES = 17;
export const WALL_TOP = WALL_COURSES * COURSE;

// [from, to] minus the openings that cross a row.
const cutRow = (from: number, to: number, openings: Opening[], y0: number, y1: number) => {
  let spans: [number, number][] = [[from, to]];
  const mid = (y0 + y1) / 2;
  openings.forEach(([a, b, low, high]) => {
    if (mid < low * COURSE || mid > high * COURSE) return;
    spans = spans.flatMap(([p, q]): [number, number][] => {
      if (b <= p || a >= q) return [[p, q]];
      const rest: [number, number][] = [];
      if (a > p) rest.push([p, a]);
      if (b < q) rest.push([b, q]);
      return rest;
    });
  });
  return spans;
};

const onWall = (wall: Wall, along: number, y: number, off = 0): Vec3 =>
  wall.dir === 'x' ? [along, y, wall.at + off] : [wall.at + off, y, along];
const wallSize = (wall: Wall, length: number, height: number, thick: number): Vec3 =>
  wall.dir === 'x' ? [length, height, thick] : [thick, height, length];
const axisOf = (wall: Wall): 0 | 2 => (wall.dir === 'x' ? 0 : 2);
// Which way is out.
const outside = (wall: Wall) => (wall.at === 0 ? -1 : 1);

// Splits a run longer than a beam, with the joint moving from course to course.
const beams = (from: number, to: number, course: number): [number, number][] => {
  const length = to - from;
  if (length <= MAX_BEAM) return [[from, to]];
  const count = Math.ceil(length / MAX_BEAM);
  const slack = count * MAX_BEAM - length;
  const shift = slack * [0.15, 0.7, 0.4, 0.95][course % 4];
  const joints = [from];
  let x = from + MAX_BEAM - shift;
  while (x < to - 0.6) {
    joints.push(x);
    x += MAX_BEAM;
  }
  joints.push(to);
  return joints.slice(1).map((end, i): [number, number] => [joints[i], end]);
};

// ---------------------------------------------------------------------------------------------
// Walls of profiled timber: the kit.

export const timberWalls = (): Part[] => {
  const parts: Part[] = [];
  const beam = (c: Vec3, s: Vec3, axis: 0 | 1 | 2, order: number, extra: Partial<Part> = {}) =>
    parts.push({
      c,
      s,
      axis,
      order,
      paint: Paint.Wall,
      pattern: Pattern.Timber,
      kit: true,
      ...extra,
    });

  WALLS.forEach((wall, w) => {
    const ends = wall.dir === 'x' && !wall.outer ? 0 : STUB;
    const from = wall.from === 0 ? -ends : wall.from;
    const isEnd = wall.to === WIDTH || wall.to === LENGTH;
    const to = isEnd ? wall.to + ends : wall.to + (wall.dir === 'z' ? STUB : 0);
    const side = wall.dir === 'x' && wall.outer;
    for (let i = 0; i < WALL_COURSES; i += 1) {
      const y = (i + 0.5) * COURSE;
      // The top two courses of the side walls run on as purlins over the terrace.
      const purlin = side && i >= WALL_COURSES - 1;
      const a = purlin ? ROOF.x0 + 0.25 : from;
      const b = purlin ? ROOF.x1 - 0.06 : to;
      cutRow(a, b, wall.openings || [], i * COURSE, (i + 1) * COURSE).forEach(([p, q]) =>
        beams(p, q, i + w).forEach(([m, n]) => {
          beam(
            onWall(wall, (m + n) / 2, y),
            wallSize(wall, n - m, COURSE, THICK),
            axisOf(wall),
            i + w * 0.08 + ((m + n) / 2) * 0.004
          );
        })
      );
    }
    if (!wall.gable) return;
    // Gable: every course is cut along the roof.
    for (let i = WALL_COURSES; (i + 1) * COURSE < roofUnder(RIDGE_Z); i += 1) {
      const y0 = i * COURSE;
      const half = (roofUnder(RIDGE_Z) - y0) / SLOPE;
      const step = COURSE / SLOPE;
      cutRow(RIDGE_Z - half, RIDGE_Z + half, wall.openings || [], y0, y0 + COURSE).forEach(
        ([p, q]) => {
          const left = p === RIDGE_Z - half;
          const right = q === RIDGE_Z + half;
          beam(
            onWall(wall, (p + q) / 2, y0 + COURSE / 2),
            wallSize(wall, q - p, COURSE, THICK),
            axisOf(wall),
            i + w * 0.08 + 0.5,
            { cut: [left ? step : 0, right ? step : 0] }
          );
        }
      );
    }
  });

  posts().forEach(({ z, top }) => {
    beam([TERRACE, top / 2 + 0.03, z], [0.21, top - 0.06, 0.21], 1, 15.2 + z * 0.02, {
      paint: Paint.Beam,
    });
  });
  return parts;
};

const posts = () => [
  { z: 0, top: 2.97 },
  { z: 2.4, top: 2.97 },
  { z: 5.6, top: 2.97 },
  { z: 8, top: 2.97 },
];

// The open frame of the terrace and the purlins. The same in every look.
export const frameParts = (): Part[] => {
  const parts: Part[] = [];
  const beam = (c: Vec3, s: Vec3, axis: 0 | 1 | 2, order: number, paint = Paint.Beam) =>
    parts.push({ c, s, axis, order, paint, pattern: Pattern.Timber, kit: true });
  // The tie over the posts and the short one above it.
  beam([TERRACE, 3.15, 4], [0.17, 0.3, 8.6], 2, 17.2);
  beam([TERRACE, 4.24, 4], [0.17, 0.26, 3.8], 2, 23);
  [2.4, 5.6].forEach((z, i) => {
    beam([TERRACE, 3.7, z], [0.2, 0.8, 0.2], 1, 18.4 + i * 0.1);
    // Middle purlins, from the front wall out over the terrace.
    beam(
      [(LENGTH - 0.3 + ROOF.x1 - 0.06) / 2, 4.2, z],
      [ROOF.x1 - 0.06 - LENGTH + 0.3, 0.28, 0.17],
      0,
      22.2 + i * 0.1
    );
    // …and their stubs behind the back wall.
    beam([-0.32, 4.2, z], [0.6, 0.28, 0.17], 0, 22.4 + i * 0.1);
  });
  beam([TERRACE, 4.6, RIDGE_Z], [0.2, 0.46, 0.2], 1, 24);
  beam(
    [(LENGTH - 0.3 + ROOF.x1 - 0.06) / 2, 4.98, RIDGE_Z],
    [ROOF.x1 - 0.06 - LENGTH + 0.3, 0.3, 0.17],
    0,
    27.4
  );
  beam([-0.32, 4.98, RIDGE_Z], [0.6, 0.3, 0.17], 0, 27.5);
  // The console that carries the porch roof.
  [3.49, 7.49].forEach((x, i) => {
    beam([x, 2.76, 8.75], [0.17, 0.19, 1.1], 2, 17.4 + i * 0.1);
    beam([x, 2.57, 8.5], [0.17, 0.19, 0.6], 2, 16.4 + i * 0.1);
  });
  beam([5.5, 2.62, 9.2], [4.3, 0.19, 0.17], 0, 18.6);
  return parts;
};

// ---------------------------------------------------------------------------------------------
// Roof: rafters, boarding, covering, barge boards. Tilted parts are given by their middle line.

const slopePart = (
  side: -1 | 1,
  x: number,
  from: number,
  to: number,
  width: number,
  height: number,
  // Distance of the part's centre below the roof surface, across the slope.
  depth: number,
  order: number,
  paint: Paint,
  pattern: Pattern,
  axis: 0 | 2 = 2
): Part => {
  const mid = (from + to) / 2;
  const length = (to - from) / Math.cos(TILT);
  const z = RIDGE_Z + side * (mid - depth * Math.sin(TILT));
  const y = ROOF.ridge - SLOPE * mid - depth * Math.cos(TILT);
  return {
    c: [x, y, z],
    s: [width, height, length],
    axis,
    order,
    paint,
    pattern,
    tilt: side * TILT,
  };
};

export const roofParts = (): Part[] => {
  const parts: Part[] = [];
  const count = 27;
  const x0 = ROOF.x0 + 0.3;
  const x1 = ROOF.x1 - 0.3;
  for (let i = 0; i < count; i += 1) {
    const x = x0 + ((x1 - x0) * i) / (count - 1);
    const porch = x > PORCH.from && x < PORCH.to;
    ([-1, 1] as const).forEach((side) => {
      const eave = side === 1 && porch ? ROOF.porchEave : ROOF.eave;
      parts.push(
        slopePart(
          side,
          x,
          0.03,
          eave - 0.02,
          0.05,
          0.19,
          0.17,
          28 + i * 0.16,
          Paint.Rafter,
          Pattern.Timber
        )
      );
      parts[parts.length - 1].kit = true;
    });
  }
  // Boarding under the covering, seen from the terrace.
  const boards = 15;
  for (let i = 0; i < boards; i += 1) {
    const w = (ROOF.x1 - ROOF.x0 - 0.1) / boards;
    const x = ROOF.x0 + 0.05 + (i + 0.5) * w;
    const porch = x > PORCH.from && x < PORCH.to;
    ([-1, 1] as const).forEach((side) => {
      const eave = side === 1 && porch ? ROOF.porchEave : ROOF.eave;
      parts.push(
        slopePart(
          side,
          x,
          0,
          eave - 0.03,
          w,
          0.025,
          0.06,
          33 + i * 0.3,
          Paint.Rafter,
          Pattern.Timber,
          0
        )
      );
      parts.push(
        slopePart(
          side,
          x,
          -0.02,
          eave,
          w + 0.004,
          0.05,
          0.02,
          36.5 + i * 0.3,
          Paint.Roof,
          Pattern.Shingle
        )
      );
    });
  }
  // Barge boards on both gables and the edge of the porch roof.
  [ROOF.x0, ROOF.x1].forEach((x, i) => {
    ([-1, 1] as const).forEach((side) => {
      parts.push(
        slopePart(
          side,
          x,
          0,
          ROOF.eave,
          0.045,
          0.24,
          0.17,
          41.6 + i * 0.4,
          Paint.Trim,
          Pattern.Timber
        )
      );
      parts.push(
        slopePart(
          side,
          x,
          -0.01,
          ROOF.eave + 0.01,
          0.075,
          0.07,
          0.02,
          41.8 + i * 0.4,
          Paint.Roof,
          Pattern.Plain
        )
      );
    });
  });
  [PORCH.from, PORCH.to].forEach((x) => {
    parts.push(
      slopePart(
        1,
        x,
        ROOF.eave - 0.3,
        ROOF.porchEave,
        0.045,
        0.24,
        0.17,
        42.4,
        Paint.Trim,
        Pattern.Timber
      )
    );
  });
  // Eave boards.
  const eave = (side: -1 | 1, from: number, to: number, reach: number): Part => ({
    c: [(from + to) / 2, ROOF.ridge - SLOPE * reach - 0.13, RIDGE_Z + side * (reach - 0.01)],
    s: [to - from, 0.17, 0.03],
    axis: 0,
    order: 42.6,
    paint: Paint.Trim,
    pattern: Pattern.Timber,
  });
  parts.push(eave(-1, ROOF.x0, ROOF.x1, ROOF.eave));
  parts.push(eave(1, ROOF.x0, PORCH.from, ROOF.eave));
  parts.push(eave(1, PORCH.to, ROOF.x1, ROOF.eave));
  parts.push(eave(1, PORCH.from, PORCH.to, ROOF.porchEave));
  return parts;
};

// ---------------------------------------------------------------------------------------------
// Windows and doors: casing, frame and glass on the outer walls.

export type Pane = {
  c: Vec3;
  // Width and height of the glass.
  w: number;
  h: number;
  dir: 'x' | 'z';
  out: 1 | -1;
  // The top edge of the side windows under the roof is sloped: height at each end.
  slope?: [number, number];
  order: number;
  lit: number;
};

export const windowParts = (): { parts: Part[]; panes: Pane[] } => {
  const parts: Part[] = [];
  const panes: Pane[] = [];
  let n = 0;
  OUTER.forEach((wall) => {
    const out = outside(wall) as 1 | -1;
    const face = out * (THICK / 2);
    (wall.openings || []).forEach(([a, b, low, high]) => {
      const y0 = low * COURSE;
      const y1 = high * COURSE;
      const isDoor = low === 0 && b - a < 1.2;
      const order = 43 + n * 0.25;
      n += 1;
      const bar = (
        u0: number,
        u1: number,
        v0: number,
        v1: number,
        depth: number,
        off: number,
        paint: Paint
      ) =>
        parts.push({
          c: onWall(wall, (u0 + u1) / 2, (v0 + v1) / 2, face + out * off),
          s: wallSize(wall, u1 - u0, v1 - v0, depth),
          axis: u1 - u0 > v1 - v0 ? axisOf(wall) : 1,
          order,
          paint,
          pattern: Pattern.Timber,
        });
      const c = 0.13;
      // Casing.
      bar(a - c, a + 0.01, y0 - (low ? c : 0), y1 + c, 0.04, 0.02, Paint.Trim);
      bar(b - 0.01, b + c, y0 - (low ? c : 0), y1 + c, 0.04, 0.02, Paint.Trim);
      bar(a, b, y1 - 0.01, y1 + c, 0.04, 0.02, Paint.Trim);
      if (low) bar(a, b, y0 - c, y0 + 0.01, 0.05, 0.025, Paint.Trim);
      // Frame, set into the wall.
      const f = 0.07;
      const d = -0.07;
      bar(a, a + f, y0, y1, 0.07, d, Paint.Frame);
      bar(b - f, b, y0, y1, 0.07, d, Paint.Frame);
      bar(a, b, y1 - f, y1, 0.07, d, Paint.Frame);
      bar(a, b, y0, y0 + f, 0.07, d, Paint.Frame);
      if (isDoor) {
        bar(a + f, b - f, y0 + f, y1 - f, 0.05, d, Paint.Frame);
        return;
      }
      const w = b - a;
      const h = y1 - y0;
      const columns = w > 2.6 ? 3 : w > 1.1 ? 2 : 1;
      for (let i = 1; i < columns; i += 1) {
        const u = a + (w * i) / columns;
        const t = low === 0 ? 0.05 : 0.035;
        bar(u - t, u + t, y0, y1, 0.06, d, Paint.Frame);
      }
      panes.push({
        c: onWall(wall, (a + b) / 2, (y0 + y1) / 2, face + out * (d - 0.02)),
        w: w - 0.04,
        h: h - 0.04,
        dir: wall.dir,
        out,
        order: order + 0.4,
        lit: 0.75 + 0.25 * Math.abs(Math.sin(n * 7.3)),
      });
    });
  });
  // The two sloped windows under the front gable stand on the face of the wall.
  ([-1, 1] as const).forEach((side) => {
    const inner = RIDGE_Z + side * 1.95;
    const outer = RIDGE_Z + side * 3.15;
    const y0 = 14 * COURSE;
    const hi = roofUnder(inner) - 0.42;
    const lo = roofUnder(outer) - 0.42;
    const x = LENGTH + THICK / 2 + 0.02;
    const order = 45.6;
    const add = (c: Vec3, s: Vec3, axis: 0 | 1 | 2, extra: Partial<Part> = {}) =>
      parts.push({ c, s, axis, order, paint: Paint.Trim, pattern: Pattern.Timber, ...extra });
    add([x, (y0 + hi) / 2, inner], [0.05, hi - y0 + 0.16, 0.1], 1);
    add([x, (y0 + lo) / 2, outer], [0.05, lo - y0 + 0.16, 0.1], 1);
    add([x, y0 - 0.03, (inner + outer) / 2], [0.05, 0.1, 1.3], 2);
    add([x, (hi + lo) / 2 + 0.05, (inner + outer) / 2], [0.05, 0.1, 1.2 / Math.cos(TILT)], 2, {
      tilt: side * TILT,
    });
    panes.push({
      c: [x, y0, (inner + outer) / 2],
      w: 1.2,
      h: 0,
      dir: 'z',
      out: 1,
      slope: side === 1 ? [hi - y0, lo - y0] : [lo - y0, hi - y0],
      order: order + 0.4,
      lit: 0.9,
    });
  });
  return { parts, panes };
};

// ---------------------------------------------------------------------------------------------
// Frame house: siding on a plain core.

const coreWalls = (thick: number, inset: number): Part[] => {
  const parts: Part[] = [];
  const add = (wall: Wall, a: number, b: number, y0: number, y1: number, cut?: [number, number]) =>
    parts.push({
      c: onWall(wall, (a + b) / 2, (y0 + y1) / 2, -outside(wall) * inset),
      s: wallSize(wall, b - a, y1 - y0, thick),
      axis: axisOf(wall),
      order: 0,
      paint: Paint.Core,
      pattern: Pattern.Plain,
      cut,
    });
  OUTER.forEach((wall) => {
    const rows = wall.gable ? 27 : WALL_COURSES;
    const from = wall.dir === 'x' ? -0.05 : 0.05;
    const to = wall.dir === 'x' ? wall.to + 0.05 : wall.to - 0.05;
    for (let i = 0; i < rows; i += 1) {
      const y0 = i * COURSE;
      if (i < WALL_COURSES) {
        cutRow(from, to, wall.openings || [], y0, y0 + COURSE).forEach(([a, b]) =>
          add(wall, a, b, y0, y0 + COURSE)
        );
      } else {
        const half = (roofUnder(RIDGE_Z) - y0) / SLOPE;
        const step = COURSE / SLOPE;
        cutRow(RIDGE_Z - half, RIDGE_Z + half, wall.openings || [], y0, y0 + COURSE).forEach(
          ([a, b]) =>
            add(wall, a, b, y0, y0 + COURSE, [
              a === RIDGE_Z - half ? step : 0,
              b === RIDGE_Z + half ? step : 0,
            ])
        );
      }
    }
  });
  return parts;
};

export const framedWalls = (): Part[] => {
  const parts = coreWalls(0.12, 0.03);
  const board = 0.135;
  OUTER.forEach((wall, w) => {
    const out = outside(wall);
    const top = wall.gable ? roofUnder(RIDGE_Z) : WALL_TOP;
    for (let i = 0; (i + 0.6) * board < top; i += 1) {
      const y0 = i * board;
      let from = wall.from - 0.085;
      let to = wall.to + 0.085;
      let cut: [number, number] | undefined;
      if (y0 > WALL_TOP - 0.02) {
        const half = (roofUnder(RIDGE_Z) - y0) / SLOPE;
        from = RIDGE_Z - half;
        to = RIDGE_Z + half;
        cut = [board / SLOPE, board / SLOPE];
      }
      cutRow(from, to, wall.openings || [], y0, y0 + board).forEach(([p, q]) =>
        beams(p, q, i + w).forEach(([a, b]) =>
          parts.push({
            c: onWall(wall, (a + b) / 2, y0 + board / 2, out * 0.075),
            s: wallSize(wall, b - a, board, 0.024),
            axis: axisOf(wall),
            order: i,
            paint: Paint.Wall,
            pattern: Pattern.Timber,
            cut: cut && [a === from ? cut[0] : 0, b === to ? cut[1] : 0],
          })
        )
      );
    }
  });
  // Corner boards and posts.
  [0, LENGTH].forEach((x) =>
    [0, WIDTH].forEach((z) =>
      parts.push({
        c: [x + (x ? 0.03 : -0.03), WALL_TOP / 2, z + (z ? 0.03 : -0.03)],
        s: [0.18, WALL_TOP, 0.18],
        axis: 1,
        order: 1,
        paint: Paint.Beam,
        pattern: Pattern.Timber,
      })
    )
  );
  posts().forEach(({ z, top }) =>
    parts.push({
      c: [TERRACE, top / 2 + 0.03, z],
      s: [0.2, top - 0.06, 0.2],
      axis: 1,
      order: 1,
      paint: Paint.Beam,
      pattern: Pattern.Timber,
    })
  );
  return parts;
};

// ---------------------------------------------------------------------------------------------
// Brick house: every brick is laid, on a core the colour of mortar.

export const brickWalls = (): Part[] => {
  const parts = coreWalls(0.12, 0.05);
  const L = 0.25;
  const D = 0.12;
  const HIGH = 0.066;
  const ROW = 0.0774;
  const JOINT = 0.011;
  const brick = (c: Vec3, s: Vec3, axis: 0 | 2, row: number) =>
    parts.push({ c, s, axis, order: row, paint: Paint.Wall, pattern: Pattern.Brick });

  OUTER.forEach((wall) => {
    const out = outside(wall);
    const top = wall.gable ? roofUnder(RIDGE_Z) : WALL_TOP;
    for (let i = 0; (i + 1) * ROW < top; i += 1) {
      const y0 = i * ROW;
      const y = y0 + ROW / 2;
      // Corners are toothed: in every other row the long walls reach the corner.
      const reach = (wall.dir === 'x') === (i % 2 === 0) ? 0.085 : 0.085 - D - JOINT;
      let from = wall.from - reach;
      let to = wall.to + reach;
      if (y0 > WALL_TOP - ROW) {
        const half = (roofUnder(RIDGE_Z) + 0.03 - y0 - ROW) / SLOPE;
        from = RIDGE_Z - half;
        to = RIDGE_Z + half;
      }
      const shift = i % 2 ? (L + JOINT) / 2 : 0;
      cutRow(from, to, wall.openings || [], y0, y0 + ROW).forEach(([p, q]) => {
        const first = Math.floor((p - wall.from - shift) / (L + JOINT));
        for (let k = first; ; k += 1) {
          const u0 = wall.from + shift + k * (L + JOINT);
          if (u0 >= q) break;
          const a = Math.max(u0, p);
          const b = Math.min(u0 + L, q);
          if (b - a > 0.03) {
            brick(
              onWall(wall, (a + b) / 2, y, out * (0.085 - D / 2)),
              wallSize(wall, b - a, HIGH, D),
              axisOf(wall),
              i
            );
          }
        }
      });
    }
  });
  // Pillars of the terrace.
  const half = 0.19;
  posts().forEach(({ z, top }) => {
    parts.push({
      c: [TERRACE, top / 2, z],
      s: [half * 2 - 0.02, top, half * 2 - 0.02],
      axis: 1,
      order: 0,
      paint: Paint.Core,
      pattern: Pattern.Plain,
    });
    for (let i = 0; (i + 1) * ROW < top; i += 1) {
      const y = (i + 0.5) * ROW;
      const turn = i % 2 ? 1 : -1;
      const off = half - D / 2;
      const slide = (half * 2 - L) / 2;
      brick([TERRACE + turn * slide, y, z + off], [L, HIGH, D], 0, i);
      brick([TERRACE - turn * slide, y, z - off], [L, HIGH, D], 0, i);
      brick([TERRACE - turn * off, y, z + slide], [D, HIGH, L], 2, i);
      brick([TERRACE + turn * off, y, z - slide], [D, HIGH, L], 2, i);
    }
  });
  return parts;
};

// The chimney of the brick house (КД-10).
export const CHIMNEY = { x: 5.2, z: 3.1, w: 0.62, d: 0.5, top: 6.5 };
