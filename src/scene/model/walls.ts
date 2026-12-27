import { clamp, isAlongX, lerp, OUT, rectsOf, shrink } from './math';
import { bar, block, brightness, Pattern, STONE, wood, type Part } from './part';
import type { Body, House, Opening, P2, P3, Side, Style } from './types';

// Walls with everything set into them: beams, boards or bricks, corner boards, windows, doors.

const THICK = 0.2;
const STUB = 0.26;
const BEAM = 0.19;
const BOARD = 0.145;
const BRICK = 0.0774;
const MAX_BEAM = 6;

// Orders of building: walls go up from 0 to 10.
const WALL_ORDER = 10;
export const FIT_ORDER = { corner: 9, window: 17.6, glass: 18 };

type Wall = {
  on: Side;
  // Outer face, and the run along x or z.
  at: number;
  from: number;
  to: number;
  // Is the corner at the low and high end an outer one?
  convex: [boolean, boolean];
  y0: number;
  body: Body;
  kind: Style['wall'];
  openings: Opening[];
  // Height of the wall at u.
  top: (u: number) => number;
  peak: number;
};

export const onWall = ({ on, at }: { on: Side; at: number }, u: number, y: number, out = 0): P3 => {
  const [ox, oz] = OUT[on];
  return isAlongX(on) ? [u, y, at + oz * out] : [at + ox * out, y, u];
};

// Height of the boards over a point of the plan: of all roofs, or of those with the given numbers.
export type Under = (x: number, z: number, roofs?: number[]) => number;

export const wallsOf = (house: House, under: Under): Wall[] => {
  const walls: Wall[] = [];
  house.bodies.forEach((body) => {
    const { plan } = body;
    const area = plan.reduce((sum, [x, z], i) => {
      const [x2, z2] = plan[(i + 1) % plan.length];
      return sum + x * z2 - x2 * z;
    }, 0);
    const turn = Math.sign(area);
    plan.forEach((a, i) => {
      const b = plan[(i + 1) % plan.length];
      const before = plan[(i + plan.length - 1) % plan.length];
      const after = plan[(i + 2) % plan.length];
      const bend = (p: P2, q: P2, r: P2) =>
        Math.sign((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0])) === turn;
      const alongX = a[1] === b[1];
      const forward = alongX ? b[0] > a[0] : b[1] > a[1];
      // With a positive area the outline goes x → z, and out is on the right-hand side.
      const on: Side = alongX
        ? forward === turn > 0
          ? 'n'
          : 's'
        : forward === turn > 0
          ? 'e'
          : 'w';
      const ends: [boolean, boolean] = [bend(before, a, b), bend(a, b, after)];
      const at = alongX ? a[1] : a[0];
      const [p, q] = alongX ? [a[0], b[0]] : [a[1], b[1]];
      const [y0, y1] = body.y || [0];
      const [from, to] = [Math.min(p, q), Math.max(p, q)];
      // The line of the roof over the wall, a point every 3 cm.
      const reach = 0.5;
      const count = Math.ceil((to - from + reach * 2) / 0.03);
      const step = (to - from + reach * 2) / count;
      const line = Float32Array.from({ length: count + 1 }, (_, k) => {
        const [x, , z] = onWall({ on, at }, from - reach + k * step, 0, -0.01);
        const roof = under(x, z, body.roofs);
        if (y1 === undefined) return roof;
        return roof > -50 ? Math.min(roof, y1) : y1;
      });
      const top = (u: number) => {
        const k = clamp((u - from + reach) / step, 0, count - 0.001);
        const [a, b] = [line[Math.floor(k)], line[Math.floor(k) + 1]];
        // Where one roof ends and another begins the line jumps.
        return Math.abs(a - b) > 0.3 ? (k % 1 < 0.5 ? a : b) : lerp(a, b, k % 1);
      };
      let peak = -99;
      for (let k = 0; k <= 60; k += 1) peak = Math.max(peak, top(lerp(from, to, k / 60)));
      walls.push({
        on,
        at,
        from,
        to,
        convex: forward ? ends : [ends[1], ends[0]],
        y0,
        body,
        kind: body.wall || house.style.wall,
        openings: [],
        top,
        peak,
      });
    });
  });
  // An opening belongs to the wall it lies on.
  house.openings.forEach((opening) => {
    const [a, b] = opening.u;
    const [low, high] = opening.y;
    const found = walls
      .filter(
        (wall) =>
          wall.on === opening.on &&
          a > wall.from - 0.01 &&
          b < wall.to + 0.01 &&
          (opening.at === undefined || Math.abs(opening.at - wall.at) < 0.06) &&
          (low + high) / 2 > wall.y0 &&
          low < wall.peak
      )
      .sort((p, q) => (q.at - p.at) * (OUT[opening.on][0] + OUT[opening.on][1]));
    if (!found.length) {
      throw new Error(`No wall for the opening ${opening.on} ${opening.u} ${opening.y}`);
    }
    found[0].openings.push(opening);
  });
  return walls;
};

// The outline of an opening: corners [u, y] from the lower left one, against the clock.
export const outlineOf = ({ u: [a, b], y: [low, high], top }: Opening): P2[] => {
  if (!top) {
    return [
      [a, low],
      [b, low],
      [b, high],
      [a, high],
    ];
  }
  if (top.length === 2) {
    return [
      [a, low],
      [b, low],
      [b, top[1]],
      [a, top[0]],
    ];
  }
  return [
    [a, low],
    [b, low],
    [b, top[3]],
    [top[1], top[2]],
    [a, top[0]],
  ];
};

// Where a line at height y (or u) crosses an outline.
const crossing = (outline: P2[], v: number, axis: 0 | 1): P2 | null => {
  const hits: number[] = [];
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length];
    const [p1, q1] = [p[1 - axis], q[1 - axis]];
    if (p1 < v !== q1 < v) hits.push(lerp(p[axis], q[axis], (v - p1) / (q1 - p1)));
  });
  return hits.length < 2 ? null : [Math.min(...hits), Math.max(...hits)];
};

const minus = (spans: P2[], hole: P2 | null): P2[] =>
  hole
    ? spans.flatMap(([a, b]): P2[] => {
        if (hole[1] <= a || hole[0] >= b) return [[a, b]];
        const rest: P2[] = [];
        if (hole[0] > a) rest.push([a, hole[0]]);
        if (hole[1] < b) rest.push([hole[1], b]);
        return rest;
      })
    : spans;

// The line of the roof over a wall, and the places where it turns, levels off or jumps.
type Line = {
  us: number[];
  tops: number[];
  marks: { u: number; y: number; level: boolean }[];
};
const lineOf = (wall: Wall, reach: P2): Line => {
  const [from, to] = [wall.from - reach[0], wall.to + reach[1]];
  const count = Math.max(2, Math.ceil((to - from) / 0.02));
  const us = Array.from({ length: count + 1 }, (_, i) => lerp(from, to, i / count));
  const tops = us.map(wall.top);
  // Which way the line goes after every point: up, down, level or with a jump.
  const ways = tops.slice(1).map((top, i) => {
    const rise = top - tops[i];
    if (Math.abs(rise) > 0.05) return 2;
    return Math.abs(rise) < 0.0005 ? 0 : Math.sign(rise);
  });
  // A level bit of a few centimetres is a ridge that lies between two points.
  for (let i = 1; i < count; i += 1) {
    let end = i;
    while (ways[end] === 0) end += 1;
    if (end > i && end - i < 4 && end < count && ways[i - 1] + ways[end] === 0) {
      ways
        .fill(ways[i - 1], i, Math.ceil((i + end) / 2))
        .fill(ways[end], Math.ceil((i + end) / 2), end);
    }
    i = Math.max(i, end);
  }
  const marks: Line['marks'] = [];
  for (let i = 1; i < count; i += 1) {
    if (ways[i] === 2) {
      const u = (us[i] + us[i + 1]) / 2;
      marks.push({ u, y: tops[i], level: true }, { u, y: tops[i + 1], level: true });
    } else if (ways[i - 1] !== 2 && ways[i - 1] !== ways[i]) {
      marks.push({ u: us[i], y: tops[i], level: !ways[i - 1] || !ways[i] });
    }
  }
  marks.push({ u: from, y: tops[0], level: false }, { u: to, y: tops[count], level: false });
  return { us, tops, marks };
};

// The parts of the wall that are there at height y.
const spansAt = ({ us, tops }: Line, y: number, holes: P2[][]): P2[] => {
  const spans: P2[] = [];
  let start: number | null = tops[0] >= y ? us[0] : null;
  for (let i = 1; i < us.length; i += 1) {
    const [before, now] = [tops[i - 1] - y, tops[i] - y];
    if (now >= 0 !== before >= 0) {
      const jump = Math.abs(now - before) > 0.05;
      const cut = lerp(us[i - 1], us[i], jump ? 0.5 : before / (before - now));
      if (now >= 0) start = cut;
      else if (start !== null) {
        spans.push([start, cut]);
        start = null;
      }
    }
  }
  if (start !== null) spans.push([start, us[us.length - 1]]);
  return holes.reduce((rest, outline) => minus(rest, crossing(outline, y, 0)), spans);
};

// A piece of a course: its lower and upper edges along the wall, and its heights.
type Piece = { bottom: P2; top: P2; y: P2 };

// Cuts a course along the outline of the wall and of its openings. Pieces have level edges, so
// where something begins or ends inside the course, the course is cut there too, but only nearby.
const piecesOf = (line: Line, [y0, y1]: P2, holes: P2[][]): Piece[] => {
  const within = (y: number) => y > y0 + 0.006 && y < y1 - 0.006;
  const [first, last] = [line.us[0], line.us[line.us.length - 1]];
  const stops = [first, last];
  const heights: { from: number; to: number; y: number }[] = [];
  holes.forEach((outline) => {
    const inner = outline.filter(([, y]) => within(y));
    if (!inner.length) return;
    const low = Math.max(y0, Math.min(...outline.map(([, y]) => y))) + 0.002;
    const us = [...inner.map(([u]) => u), ...(crossing(outline, low, 0) || [])];
    const [from, to] = [Math.min(...us), Math.max(...us)];
    stops.push(from, to);
    inner.forEach(([, y]) => heights.push({ from, to, y }));
  });
  line.marks.forEach(({ u, y, level }) => {
    if (!within(y)) return;
    if (level) stops.push(u);
    if (u === first || u === last) {
      // At a corner the roof rises: the rest of the course stays whole.
      const step = u === first ? 1 : -1;
      let i = u === first ? 0 : line.us.length - 1;
      while (line.tops[i] !== undefined && line.tops[i] < y1) i += step;
      if (line.tops[i] !== undefined) stops.push(line.us[i]);
    }
    heights.push({ from: u - 0.015, to: u + 0.015, y });
  });
  stops.sort((a, b) => a - b);
  const cuts = stops.filter((u, i) => i === 0 || u - stops[i - 1] > 0.01);
  const pieces: Piece[] = [];
  const spans = new Map<number, P2[]>();
  const at = (y: number) => {
    let known = spans.get(y);
    if (!known) spans.set(y, (known = spansAt(line, y, holes)));
    return known;
  };
  cuts.slice(1).forEach((to, k) => {
    const from = cuts[k];
    const levels = [
      y0,
      ...heights
        .filter((item) => item.from < to - 0.005 && item.to > from + 0.005)
        .map(({ y }) => y)
        .sort((a, b) => a - b)
        .filter((y, i, list) => i === 0 || y - list[i - 1] > 0.006),
      y1,
    ];
    // An edge of no length stays: that is where a piece comes to a point.
    const clip = (list: P2[]) =>
      list
        .map(([a, b]): P2 => [Math.max(a, from), Math.min(b, to)])
        .filter(([a, b]) => b - a > -0.001);
    levels.slice(1).forEach((high, i) => {
      const low = levels[i];
      const [under, over] = [clip(at(low + 0.002)), clip(at(high - 0.002))];
      const same =
        under.length === over.length &&
        under.every((span, n) => span[0] < over[n][1] + 0.004 && span[1] > over[n][0] - 0.004);
      const rows = same
        ? under.map((span, n): [P2, P2] => [span, over[n]])
        : clip(at((low + high) / 2)).map((span): [P2, P2] => [span, span]);
      rows.forEach(([bottom, top]) => pieces.push({ bottom, top, y: [low, high] }));
    });
  });
  return pieces;
};

// Splits a run longer than a beam, with the joint moving from course to course.
const pieces = ([from, to]: P2, course: number, max: number): P2[] => {
  const long = to - from;
  if (long <= max) return [[from, to]];
  const count = Math.ceil(long / max);
  const shift = (count * max - long) * [0.15, 0.7, 0.4, 0.95][course % 4];
  const joints = [from];
  for (let u = from + max - shift; u < to - 0.5; u += max) joints.push(u);
  joints.push(to);
  return joints.slice(1).map((end, i): P2 => [joints[i], end]);
};

const snap = (v: number, step: number) => Math.round(v / step) * step;

// Openings fit the courses of a wall: a window starts and ends at a joint.
const fitted = (wall: Wall, step: number): Opening[] =>
  wall.openings.map((opening) => {
    const fit = (y: number) => wall.y0 + snap(y - wall.y0, step);
    if (opening.top) return opening;
    return { ...opening, y: [fit(opening.y[0]), fit(opening.y[1])] };
  });

const courses = (wall: Wall, step: number, w: number, make: Partial<Part>, max: number): Part[] => {
  const parts: Part[] = [];
  const beams = wall.kind.kind === 'beam';
  // Logs stick out of an outer corner. Boards and bricks of two walls meet there without sharing
  // the same face. In an inner corner walls touch only by an edge, so they go on inside the house.
  const outer = beams ? STUB : isAlongX(wall.on) ? 0 : -0.006;
  const reach = wall.convex.map((convex) => (convex ? outer : THICK * 0.9)) as P2;
  const holes = wall.openings.map(outlineOf);
  const alongX = isAlongX(wall.on);
  const line = lineOf(wall, reach);
  for (let i = 0; wall.y0 + i * step < wall.peak - 0.01; i += 1) {
    const y0 = wall.y0 + i * step;
    piecesOf(line, [y0, y0 + step], holes).forEach(({ bottom, top, y: [low, high] }) => {
      if (Math.max(bottom[1] - bottom[0], top[1] - top[0]) < 0.008) return;
      const list = pieces(bottom, i + w, max);
      list.forEach(([a, b], k) => {
        const cut: P2 = [
          k === 0 ? top[0] - bottom[0] : 0,
          k === list.length - 1 ? bottom[1] - top[1] : 0,
        ];
        const u = (a + b) / 2;
        const c = onWall(wall, u, (low + high) / 2, -THICK / 2);
        parts.push({
          c,
          s: alongX ? [b - a, high - low, THICK] : [THICK, high - low, b - a],
          axis: alongX ? 0 : 2,
          cut,
          color: wall.kind.color,
          pattern: Pattern.Wood,
          order:
            ((y0 + step / 2) / 6.4) * WALL_ORDER + (w % 4) * 0.05 + ((u - wall.from) % 7) * 0.03,
          ...make,
        });
      });
    });
  }
  return parts;
};

// Vertical boards.
const uprights = (wall: Wall, w: number): Part[] => {
  const parts: Part[] = [];
  const holes = wall.openings.map(outlineOf);
  const alongX = isAlongX(wall.on);
  const run = wall.to - wall.from;
  const count = Math.max(1, Math.round(run / (wall.kind.step || 0.15)));
  const step = run / count;
  for (let i = 0; i < count; i += 1) {
    const u = wall.from + (i + 0.5) * step;
    const top = wall.top(u) + 0.05;
    // Whole lengths of the board, and narrow ones beside windows.
    const [left, right] = [u - step / 2, u + step / 2];
    let spans: P2[] = [[wall.y0, top]];
    const beside: { u: P2; y: P2 }[] = [];
    holes.forEach((outline) => {
      const us = outline.map((p) => p[0]);
      const [from, to] = [Math.min(...us), Math.max(...us)];
      const [near, far] = [Math.max(left, from), Math.min(right, to)];
      if (far - near < 0.005) return;
      // Ends are level: above a slanted window a board stops where its higher corner has to.
      const ends = [near + 0.001, far - 0.001].flatMap((v) => crossing(outline, v, 1) || []);
      if (!ends.length) return;
      const hole: P2 = [Math.min(...ends), Math.max(...ends)];
      spans = minus(spans, hole);
      if (from - left > 0.01) beside.push({ u: [left, from], y: hole });
      if (right - to > 0.01) beside.push({ u: [to, right], y: hole });
    });
    [
      ...spans.map((y) => ({ u: [left, right] as P2, y })),
      ...beside.map(({ u: range, y }) => ({ u: range, y: [y[0], Math.min(y[1], top)] as P2 })),
    ].forEach(({ u: [from, to], y: [a, b] }) => {
      if (b - a < 0.03) return;
      parts.push({
        c: onWall(wall, (from + to) / 2, (a + b) / 2, -THICK / 2),
        s: alongX ? [to - from, b - a, THICK] : [THICK, b - a, to - from],
        axis: 1,
        color: wall.kind.color,
        pattern: Pattern.Wood,
        grain: wall.kind.grain ?? 1,
        bevel: 0.006,
        order: (a / 6.4) * WALL_ORDER + ((u - wall.from) / run) * 5 + (w % 4) * 0.2,
      });
    });
  }
  return parts;
};

export const wallParts = (walls: Wall[], house: House, under: Under): Part[] => {
  const parts: Part[] = [];
  walls.forEach((wall, w) => {
    const { kind, grain = 1, step } = wall.kind;
    if (kind === 'beam') {
      wall.openings = fitted(wall, BEAM);
      parts.push(...courses(wall, BEAM, w, { grain, bevel: 0.014 }, MAX_BEAM));
    } else if (kind === 'siding') {
      const high = step || BOARD;
      wall.openings = fitted(wall, high);
      parts.push(...courses(wall, high, w, { grain, bevel: 0.005 }, MAX_BEAM));
    } else if (kind === 'brick') {
      wall.openings = fitted(wall, BRICK);
      parts.push(
        ...courses(
          wall,
          BRICK,
          w,
          { pattern: Pattern.Brick, bevel: 0, grain: brightness(wall.kind.mortar || '#cfc8bd') },
          2.6
        )
      );
    } else parts.push(...uprights(wall, w));

    // Corner boards: at the low end of every wall, so each corner gets one.
    const board =
      wall.body.corner === undefined ? house.style.corner : wall.body.corner || undefined;
    if (board && kind !== 'beam' && kind !== 'brick') {
      ([0, 1] as const).forEach((end) => {
        if (!wall.convex[end] || !isAlongX(wall.on)) return;
        const u = end ? wall.to : wall.from;
        const top = wall.top(u + (end ? -0.05 : 0.05)) + 0.04;
        const inward = end ? -1 : 1;
        const [x, , z] = onWall(wall, u, 0);
        const out = OUT[wall.on][1];
        parts.push(
          block(
            [x - inward * 0.03, x + inward * 0.12],
            [wall.y0, top],
            [z + out * 0.03, z - out * 0.12],
            board,
            FIT_ORDER.corner,
            { ...wood((house.style.woodGrain ?? 1) * 0.8), axis: 1 }
          )
        );
      });
    }
  });

  // Ends of inner walls.
  (house.stubs || []).forEach(({ on, at, u, y }, i) => {
    const wall = walls
      .filter(
        (item) =>
          item.on === on &&
          u > item.from - 0.01 &&
          u < item.to + 0.01 &&
          (at === undefined || Math.abs(at - item.at) < 0.06)
      )
      .sort((p, q) => (q.at - p.at) * (OUT[on][0] + OUT[on][1]))[0];
    if (!wall) throw new Error(`No wall for the stub ${on} ${u}`);
    const [low, high] = y || [0, 99];
    for (let k = 0; ; k += 1) {
      const y0 = k * BEAM;
      const [x, , z] = onWall(wall, u, 0, STUB);
      const roof = under(x, z);
      if (y0 + BEAM > Math.min(high, roof > -50 ? roof : 99, wall.top(u)) + 0.01) break;
      if (y0 < low - 0.01) continue;
      const c = onWall(wall, u, y0 + BEAM / 2, STUB / 2);
      parts.push({
        c,
        s: isAlongX(on) ? [THICK - 0.02, BEAM, STUB] : [STUB, BEAM, THICK - 0.02],
        axis: isAlongX(on) ? 2 : 0,
        color: wall.kind.color,
        pattern: Pattern.Wood,
        grain: wall.kind.grain ?? 1,
        bevel: 0.014,
        order: ((y0 + BEAM / 2) / 6.4) * WALL_ORDER + (i % 3) * 0.1,
      });
    }
  });
  return parts;
};

// ---------------------------------------------------------------------------------------------
// Windows and doors.

export type Pane = {
  // Corners [u, y] against the clock, looking at the wall from outside or inside.
  outline: P2[];
  on: Side;
  // Where the glass stands: x for walls that look along x, z for the others.
  at: number;
  order: number;
  lit: number;
};

export const openingParts = (walls: Wall[], style: Style): { parts: Part[]; panes: Pane[] } => {
  const parts: Part[] = [];
  const panes: Pane[] = [];
  let n = 0;
  walls.forEach((wall) => {
    const brick = wall.kind.kind === 'brick';
    // Frames sit in the wall: deep in brick, close to the face in timber.
    const deep = brick ? -0.1 : -0.05;
    const alongX = isAlongX(wall.on);
    const outward: P3 = [OUT[wall.on][0], 0, OUT[wall.on][1]];
    wall.openings.forEach((opening) => {
      const outline = outlineOf(opening);
      const [a, b] = opening.u;
      const low = opening.y[0];
      const high = Math.max(...outline.map(([, y]) => y));
      const order = FIT_ORDER.window + (n % 12) * 0.12;
      n += 1;
      const frame = opening.color || (opening.kind === 'door' ? style.door : style.frame);

      // A strip of the plane of the wall between two points.
      const strip = (
        p: P2,
        q: P2,
        width: number,
        depth: number,
        off: number,
        color: string,
        grain = 0,
        bevel = 0.006
      ) =>
        parts.push(
          bar(
            onWall(wall, p[0], p[1], off),
            onWall(wall, q[0], q[1], off),
            width,
            depth,
            color,
            order,
            {
              pattern: grain ? Pattern.Wood : Pattern.Plain,
              grain,
              bevel,
              up: outward,
            }
          )
        );
      const centre: P2 = [(a + b) / 2, (low + high) / 2];
      // Sides of the outline, moved outwards by `off`.
      const sides = (off: number, longer: number) =>
        outline.map((p, i): [P2, P2, boolean] => {
          const q = outline[(i + 1) % outline.length];
          const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
          const l = Math.hypot(dx, dy) || 1;
          let [nx, ny] = [dy / l, -dx / l];
          const m: P2 = [(p[0] + q[0]) / 2 - centre[0], (p[1] + q[1]) / 2 - centre[1]];
          if (nx * m[0] + ny * m[1] < 0) [nx, ny] = [-nx, -ny];
          return [
            [p[0] + nx * off - (dx / l) * longer, p[1] + ny * off - (dy / l) * longer],
            [q[0] + nx * off + (dx / l) * longer, q[1] + ny * off + (dy / l) * longer],
            Math.abs(dy) < 1e-6 && p[1] === low,
          ];
        });

      // Boards along the sides and the slanted top of an opening. `near` and `far` are the
      // distances of their edges from the outline. Every joint fits: top boards end plumb over
      // the side ones, and the side ones are cut along the slope.
      const slanted = (near: number, far: number, depth: number, off: number, wooden = 0) => {
        const color = wooden && style.trim ? style.trim.color : frame;
        const plank = (p: P2, q: P2, p1: P2, q1: P2) => {
          const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (l < 0.02) return;
          const [dx, dy] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
          const [ex, ey] = [p1[0] - p[0], p1[1] - p[1]];
          const start = ex * dx + ey * dy;
          const [ox, oy] = [ex - dx * start, ey - dy * start];
          const end = (q1[0] - q[0]) * dx + (q1[1] - q[1]) * dy;
          parts.push(
            bar(
              onWall(wall, p[0] + ox / 2, p[1] + oy / 2, off),
              onWall(wall, q[0] + ox / 2, q[1] + oy / 2, off),
              depth,
              Math.hypot(ox, oy),
              color,
              order,
              {
                pattern: wooden ? Pattern.Wood : Pattern.Plain,
                grain: wooden,
                bevel: 0.006,
                up: alongX ? [ox, oy, 0] : [0, oy, ox],
                cut: [start, -end],
              }
            )
          );
        };
        const tops = outline.slice(2).reverse();
        const last = tops.length - 1;
        const lines = tops.slice(1).map((q, i) => {
          const [u, y] = tops[i];
          const k = (q[1] - y) / (q[0] - u);
          return (at: number, distance: number): P2 => [
            at,
            y + k * (at - u) + distance * Math.hypot(1, k),
          ];
        });
        lines.forEach((line, i) => {
          const from = i === 0 ? a - far : tops[i][0];
          const to = i === last - 1 ? b + far : tops[i + 1][0];
          plank(line(from, near), line(to, near), line(from, far), line(to, far));
        });
        const [first, final] = [lines[0], lines[last - 1]];
        plank([a - near, low], first(a - near, near), [a - far, low], first(a - far, near));
        plank([b + near, low], final(b + near, near), [b + far, low], final(b + far, near));
      };

      const { trim } = style;
      if (trim && !brick && opening.trim !== false) {
        const w = trim.width ?? 0.12;
        const grain = (style.woodGrain ?? 1) * 0.8;
        if (opening.top) slanted(-0.012, w - 0.012, 0.045, 0.022, grain);
        sides(w / 2 - 0.012, 0).forEach(([p, q, bottom]) => {
          if (opening.top && !bottom) return;
          // Doors and tall windows stand on the floor and have no board below.
          if (bottom && low < wall.y0 + 0.06) return;
          const level = Math.abs(p[1] - q[1]) < 1e-6;
          const more = level ? w + (bottom ? 0 : trim.head || 0) - 0.01 : 0;
          const d = p[0] < q[0] ? 1 : -1;
          strip(
            [p[0] - (level ? d * more : 0), p[1]],
            [q[0] + (level ? d * more : 0), q[1]],
            w,
            0.045,
            0.022,
            trim.color,
            grain
          );
        });
      }

      const f = opening.kind === 'gate' ? 0.05 : 0.07;
      if (opening.top) slanted(-f, 0, 0.08, deep);
      sides(-f / 2, 0).forEach(([p, q, bottom]) => {
        if (!opening.top || bottom) strip(p, q, f, 0.08, deep, frame);
      });
      if (opening.kind === 'door') {
        parts.push(
          block(
            alongX
              ? [a + f, b - f]
              : [wall.at + outward[0] * (deep - 0.025), wall.at + outward[0] * (deep + 0.02)],
            [low + 0.02, high - f],
            alongX
              ? [wall.at + outward[2] * (deep - 0.025), wall.at + outward[2] * (deep + 0.02)]
              : [a + f, b - f],
            opening.color || style.door,
            order,
            { ...wood(0.55), axis: 1 }
          )
        );
        // Panels and a handle.
        const w = b - a;
        const panel = (u0: number, u1: number, y0: number, y1: number) =>
          parts.push(
            block(
              alongX
                ? [a + w * u0, a + w * u1]
                : [wall.at + outward[0] * (deep + 0.015), wall.at + outward[0] * (deep + 0.035)],
              [low + (high - low) * y0, low + (high - low) * y1],
              alongX
                ? [wall.at + outward[2] * (deep + 0.015), wall.at + outward[2] * (deep + 0.035)]
                : [a + w * u0, a + w * u1],
              opening.color || style.door,
              order,
              { ...wood(0.55), axis: 1, bevel: 0.016 }
            )
          );
        panel(0.2, 0.8, 0.08, 0.42);
        panel(0.2, 0.8, 0.49, 0.92);
        parts.push(
          bar(
            onWall(wall, b - 0.15, low + 0.98, deep + 0.07),
            onWall(wall, b - 0.15, low + 1.14, deep + 0.07),
            0.03,
            0.03,
            '#c9ccce',
            order,
            { round: true }
          )
        );
        return;
      }
      if (opening.kind === 'gate') {
        const rows = Math.max(2, Math.round((high - low) / 0.5));
        for (let i = 0; i < rows; i += 1) {
          const y0 = lerp(low, high - f, i / rows);
          const y1 = lerp(low, high - f, (i + 1) / rows);
          [0, 0.5].forEach((half) =>
            parts.push(
              block(
                alongX
                  ? [a + f, b - f]
                  : [wall.at + outward[0] * (deep - 0.06), wall.at + outward[0] * (deep - 0.02)],
                [lerp(y0, y1, half) + 0.004, lerp(y0, y1, half + 0.5) - 0.004],
                alongX
                  ? [wall.at + outward[2] * (deep - 0.06), wall.at + outward[2] * (deep - 0.02)]
                  : [a + f, b - f],
                opening.color || style.door,
                order + i * 0.05,
                { bevel: 0.008, axis: alongX ? 0 : 2 }
              )
            )
          );
        }
        return;
      }

      const inside = (u: number): P2 => {
        const hit = crossing(outline, u, 1);
        return hit || [low, high];
      };
      const across = (y: number): P2 => crossing(outline, y, 0) || [a, b];
      // The row of small panes at the bottom.
      const [share0, count0] = opening.foot || [0, 0];
      const foot = lerp(low, high, share0);
      if (count0) {
        strip([a, foot], [b, foot], 0.06, 0.07, deep, frame);
        for (let i = 1; i < count0; i += 1) {
          const u = lerp(a, b, i / count0);
          strip([u, low], [u, foot], 0.045, 0.05, deep, frame);
        }
      }
      (opening.v || []).forEach((share) => {
        const u = lerp(a, b, share);
        const [p, q] = inside(u);
        strip([u, Math.max(p, foot)], [u, q], 0.08, 0.07, deep, frame);
      });
      (opening.h || []).forEach((share) => {
        const y = lerp(low, high, share);
        const [p, q] = across(y);
        strip([p, y], [q, y], 0.07, 0.07, deep, frame);
      });
      if (opening.grid) {
        const [cols, rows] = opening.grid;
        for (let i = 1; i < cols; i += 1) {
          const u = lerp(a, b, i / cols);
          const [p, q] = inside(u);
          strip([u, p], [u, q], 0.028, 0.03, deep + 0.01, frame, 0, 0.002);
        }
        for (let i = 1; i < rows; i += 1) {
          const y = lerp(low, high, i / rows);
          const [p, q] = across(y);
          strip([p, y], [q, y], 0.028, 0.03, deep + 0.01, frame, 0, 0.002);
        }
      }
      const inset = sides(-0.02, 0);
      panes.push({
        outline: inset.map(([p]) => p),
        on: wall.on,
        at: wall.at + (outward[0] + outward[2]) * (deep - 0.025),
        order: order + 0.3,
        lit: clamp(0.75 + 0.25 * Math.abs(Math.sin(n * 7.3))),
      });
    });
  });
  return { parts, panes };
};

// ---------------------------------------------------------------------------------------------
// Plinth under the walls.

export const plinthParts = (house: House): Part[] => {
  const { kind, color } = house.style.plinth;
  const pattern = STONE[kind];
  return house.bodies
    .filter((body) => !body.hanging)
    .flatMap((body) =>
      rectsOf(shrink(body.plan, 0.03)).map(([x0, x1, z0, z1]) =>
        block([x0, x1], [-house.base - 0.5, body.y?.[0] ?? 0], [z0, z1], color, -1, {
          pattern,
          axis: 0,
        })
      )
    );
};
