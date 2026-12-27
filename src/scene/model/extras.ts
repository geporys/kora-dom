import { inside, lerp, OUT } from './math';
import { bar, block, brightness, Pattern, STONE, wood, type Part } from './part';
import { heightOn, type Slope } from './roof';
import type { Chimney, Deck, House, P2, P3, Rail, Screen, Steps } from './types';

// Everything around the walls: floors of verandas, posts, railings, steps, chimneys, pipes.

const ORDER = {
  ground: -1,
  floor: 0.6,
  post: 8,
  beam: 10.4,
  chimney: 16.8,
  vent: 17.4,
  pipe: 18.2,
  screen: 18.4,
  rail: 19,
  steps: 19.6,
};

export const DECK_BOARD = 0.035;

const deckParts = (deck: Deck, house: House): Part[] => {
  const { style, base } = house;
  const { x, z, y = 0, floor = 'board', thick } = deck;
  const parts: Part[] = [];
  const pattern = STONE[style.plinth.kind];
  const top = floor === 'board' ? y - DECK_BOARD : y;
  if (thick) {
    parts.push(
      block(x, [y - thick, top], z, style.fascia, ORDER.beam + 0.4, wood(style.woodGrain ?? 1))
    );
  } else if (deck.wooden) {
    // Boards all around.
    const rows = Math.max(1, Math.round((top + base) / 0.15));
    const high = (top + base) / rows;
    for (let i = 0; i < rows; i += 1) {
      const h: P2 = [-base + i * high + (i ? 0.004 : -0.1), -base + (i + 1) * high - 0.004];
      const side = deck.color || style.deck;
      parts.push(
        block([x[0] + 0.02, x[1] - 0.02], h, [z[0] + 0.02, z[1] - 0.02], side, ORDER.floor - 0.4, {
          ...wood(0.9),
          axis: 0,
        })
      );
    }
  } else {
    // Under the edge of the floor; up to the wall or to the next floor where there is one.
    const others = (house.decks || []).filter((other) => other !== deck && !other.thick);
    const taken = (px: number, pz: number) =>
      house.bodies.some((body) => !body.hanging && inside(body.plan, px, pz)) ||
      others.some((o) => px > o.x[0] && px < o.x[1] && pz > o.z[0] && pz < o.z[1]);
    const side = (alongX: boolean, end: 0 | 1) => {
      const out = end ? 0.03 : -0.03;
      const hits = [0.15, 0.5, 0.85].filter((f) =>
        alongX ? taken(lerp(x[0], x[1], f), z[end] + out) : taken(x[end] + out, lerp(z[0], z[1], f))
      ).length;
      const inward = end ? -1 : 1;
      return hits > 1 ? -0.04 * inward : 0.05 * inward;
    };
    parts.push(
      block(
        [x[0] + side(false, 0), x[1] + side(false, 1)],
        [-base - 0.5, floor === 'board' ? top : y - 0.05],
        [z[0] + side(true, 0), z[1] + side(true, 1)],
        style.plinth.color,
        ORDER.ground,
        { pattern, axis: 0 }
      )
    );
  }
  if (floor === 'stone') {
    if (!thick) parts.push(block(x, [y - 0.05, y], z, deck.color || '#b9b4aa', ORDER.floor));
    return parts;
  }
  const color = deck.color || style.deck;
  const alongX = deck.lay ? deck.lay === 'x' : x[1] - x[0] > z[1] - z[0];
  const [run, across] = alongX ? [x, z] : [z, x];
  const count = Math.max(1, Math.round((across[1] - across[0]) / 0.145));
  const wide = (across[1] - across[0]) / count;
  for (let i = 0; i < count; i += 1) {
    const at: P2 = [across[0] + i * wide + 0.003, across[0] + (i + 1) * wide - 0.003];
    const long = run[1] - run[0];
    const pieces = Math.max(1, Math.ceil(long / 6));
    const shift = pieces > 1 ? (i % 2 ? 0.12 : -0.12) : 0;
    for (let k = 0; k < pieces; k += 1) {
      const u0 = k ? run[0] + (long * k) / pieces + shift * long : run[0];
      const u1 = k < pieces - 1 ? run[0] + (long * (k + 1)) / pieces + shift * long : run[1];
      const span: P2 = [u0, u1];
      parts.push(
        block(
          alongX ? span : at,
          [y - DECK_BOARD, y],
          alongX ? at : span,
          color,
          ORDER.floor + (thick ? 10.4 : 0) + (i / count) * 1.6,
          { ...wood(0.9), axis: alongX ? 0 : 2, bevel: 0.005 }
        )
      );
    }
  }
  return parts;
};

// ---------------------------------------------------------------------------------------------

export type GlassPanel = { a: P2; b: P2; y: P2 };

const railParts = (
  rail: Rail,
  house: House,
  index: number
): { parts: Part[]; glass: GlassPanel[] } => {
  const { style } = house;
  const parts: Part[] = [];
  const glass: GlassPanel[] = [];
  const { a, b, y = 0, h = 0.95, kind } = rail;
  const color = rail.color || style.rail;
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ya, yb] = typeof y === 'number' ? [y, y] : y;
  const at = (u: number, v: number): P3 => [
    lerp(a[0], b[0], u / long),
    lerp(ya, yb, u / long) + v,
    lerp(a[1], b[1], u / long),
  ];
  const order = ORDER.rail + index * 0.06;
  const grain = style.woodGrain ?? 1;
  const metal = kind === 'rods' || kind === 'glass';
  const plain = metal ? { bevel: 0.004 } : wood(grain * 0.7);
  const piece = ([u0, v0]: P2, [u1, v1]: P2, width: number, height: number, round = false) =>
    parts.push(bar(at(u0, v0), at(u1, v1), width, height, color, order, { ...plain, round }));

  const posts = rail.posts ?? 0;
  for (let i = 0; i < posts; i += 1) {
    const u = posts > 1 ? (long * i) / (posts - 1) : 0;
    const size = metal ? 0.05 : 0.1;
    piece([u, 0], [u, h + (metal ? 0 : 0.04)], size, size);
  }

  if (kind === 'bars' || kind === 'cross') {
    piece([0, h - 0.03], [long, h - 0.03], 0.09, 0.055);
    piece([0, 0.12], [long, 0.12], 0.06, 0.055);
  }
  if (kind === 'bars') {
    const count = Math.max(2, Math.round(long / 0.125));
    for (let i = 1; i < count; i += 1) {
      const u = (long * i) / count;
      piece([u, 0.12], [u, h - 0.03], 0.036, 0.036);
    }
  }
  if (kind === 'cross') {
    const bays = Math.max(1, Math.round(long / 1.15));
    for (let i = 0; i < bays; i += 1) {
      const [u0, u1] = [(long * i) / bays, (long * (i + 1)) / bays];
      if (i) piece([u0, 0.12], [u0, h - 0.03], 0.055, 0.055);
      piece([u0 + 0.02, 0.15], [u1 - 0.02, h - 0.07], 0.034, 0.055);
      piece([u0 + 0.02, h - 0.07], [u1 - 0.02, 0.15], 0.034, 0.055);
    }
  }
  if (kind === 'slats') {
    const count = Math.round((h - 0.1) / 0.155);
    for (let i = 0; i < count; i += 1) {
      const v = 0.14 + (i * (h - 0.2)) / (count - 1);
      piece([0, v], [long, v], 0.026, 0.105);
    }
    piece([0, h], [long, h], 0.09, 0.035);
  }
  if (kind === 'rods') {
    piece([0, h], [long, h], 0.055, 0.055, true);
    for (let i = 1; i <= 5; i += 1) {
      const v = 0.06 + ((h - 0.1) * i) / 6;
      piece([0, v], [long, v], 0.022, 0.022, true);
    }
  }
  if (kind === 'glass') {
    piece([0, h], [long, h], 0.05, 0.05);
    glass.push({ a, b, y: [ya + 0.08, ya + h - 0.02] });
  }
  return { parts, glass };
};

const stepParts = (steps: Steps, house: House, index: number): Part[] => {
  const { style, base } = house;
  const { x, z, to, count, y = 0, kind = 'board' } = steps;
  const parts: Part[] = [];
  const rise = (y + base) / (count + 1);
  const [ox, oz] = OUT[to];
  const alongX = ox !== 0;
  const run = alongX ? x : z;
  const side = alongX ? z : x;
  const down = ox + oz > 0;
  const tread = (run[1] - run[0]) / count;
  const place = (i0: number, i1: number): P2 =>
    down ? [run[0] + i0 * tread, run[0] + i1 * tread] : [run[1] - i1 * tread, run[1] - i0 * tread];
  const put = (r: P2, h: P2, s: P2, color: string, order: number, extra = {}) =>
    parts.push(block(alongX ? r : s, h, alongX ? s : r, color, order, extra));
  const color = steps.color || (kind === 'board' ? style.deck : style.plinth.color);
  for (let i = 0; i < count; i += 1) {
    const top = y - rise * (i + 1);
    const order = ORDER.steps + index * 0.1 + i * 0.12;
    const r = place(i, i + 1);
    if (kind === 'stone') {
      put(r, [-base - 0.4, top], side, color, order, { bevel: 0.012 });
    } else {
      const lip = place(i, i + 1.12);
      put(lip, [top - 0.045, top], side, color, order, wood(0.9));
      put(place(i + 0.98, i + 1.02), [top - rise, top - 0.045], side, color, order, wood(0.9));
    }
  }
  if (kind === 'board') {
    // Strings at the sides, as boards under the steps.
    side.forEach((s) => {
      for (let i = 0; i < count; i += 1) {
        const top = y - rise * (i + 1) - 0.045;
        const edge: P2 = s === side[0] ? [s + 0.02, s + 0.07] : [s - 0.07, s - 0.02];
        put(place(i, i + 1), [-base - 0.1, top], edge, color, ORDER.steps, wood(0.9));
      }
    });
  }
  return parts;
};

const screenParts = (
  { a, b, y, color, step = 0.13, width = 0.085 }: Screen,
  house: House
): Part[] => {
  const parts: Part[] = [];
  const tone = color || house.style.rail;
  const count = Math.round((y[1] - y[0]) / step);
  for (let i = 0; i < count; i += 1) {
    const h = y[0] + (i + 0.5) * ((y[1] - y[0]) / count);
    parts.push(
      bar([a[0], h, a[1]], [b[0], h, b[1]], 0.03, width, tone, ORDER.screen + i * 0.03, {
        ...wood((house.style.woodGrain ?? 1) * 0.7),
      })
    );
  }
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const posts = Math.max(2, Math.round(long / 1.2) + 1);
  for (let i = 0; i < posts; i += 1) {
    const f = i / (posts - 1);
    const [x, z] = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
    parts.push(bar([x, y[0], z], [x, y[1], z], 0.06, 0.06, tone, ORDER.screen, wood(0.5)));
  }
  return parts;
};

const chimneyParts = (
  chimney: Chimney,
  roofAt: (x: number, z: number) => number,
  roofColor: string,
  mortar: number
): Part[] => {
  const { at, size, top, kind, color } = chimney;
  const foot = roofAt(...at) - 0.9;
  const [w, d] = size;
  if (kind === 'metal') {
    const tube = (r: number, y0: number, y1: number, order: number) =>
      bar([at[0], y0, at[1]], [at[0], y1, at[1]], r, r, color, order, { round: true });
    return [
      tube(w, foot, top - 0.16, ORDER.chimney),
      tube(w * 0.55, top - 0.18, top - 0.02, ORDER.chimney + 0.1),
      tube(w * 1.5, top - 0.05, top, ORDER.chimney + 0.2),
    ];
  }
  const pattern =
    kind === 'brick' ? Pattern.Brick : kind === 'stone' ? Pattern.Rubble : Pattern.Plain;
  const box = (grow: number, y0: number, y1: number, tone: string, order: number, extra = {}) =>
    block(
      [at[0] - w / 2 - grow, at[0] + w / 2 + grow],
      [y0, y1],
      [at[1] - d / 2 - grow, at[1] + d / 2 + grow],
      tone,
      order,
      extra
    );
  const cap = kind === 'plaster' ? color : '#4b4f52';
  if (chimney.roof) {
    const alongX = chimney.roof === 'x';
    const [long, wide] = alongX ? [w, d] : [d, w];
    const rise = 0.55 * (wide / 2 + 0.12);
    const at3 = (u: number, v: number, y: number): P3 =>
      alongX ? [at[0] + u, y, at[1] + v] : [at[0] + v, y, at[1] + u];
    return [
      box(0, foot, top - rise + 0.06, color, ORDER.chimney, { pattern, grain: mortar }),
      box(0.04, top - rise - 0.42, top - rise - 0.36, color, ORDER.chimney + 0.1),
      ...[-1, 1].map((side) =>
        bar(
          at3(0, side * (wide / 2 + 0.14), top - rise - 0.02),
          at3(0, 0, top),
          long + 0.26,
          0.07,
          roofColor,
          ORDER.chimney + 0.3
        )
      ),
      bar(
        at3(-long / 2 - 0.13, 0, top),
        at3(long / 2 + 0.13, 0, top),
        0.12,
        0.12,
        roofColor,
        ORDER.chimney + 0.4,
        {
          round: true,
        }
      ),
    ];
  }
  return [
    box(0, foot, top - 0.3, color, ORDER.chimney, { pattern, grain: mortar }),
    box(0.05, top - 0.34, top - 0.24, cap, ORDER.chimney + 0.1),
    // Little legs and a lid.
    ...[
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].map(([sx, sz]) =>
      block(
        [at[0] + sx * (w / 2 - 0.03) - 0.02, at[0] + sx * (w / 2 - 0.03) + 0.02],
        [top - 0.24, top - 0.06],
        [at[1] + sz * (d / 2 - 0.03) - 0.02, at[1] + sz * (d / 2 - 0.03) + 0.02],
        cap,
        ORDER.chimney + 0.2
      )
    ),
    box(0.08, top - 0.06, top, cap, ORDER.chimney + 0.3),
  ];
};

// ---------------------------------------------------------------------------------------------

export const extraParts = (house: House, slopes: Slope[]) => {
  const { style, base } = house;
  const mortar = brightness(style.wall.mortar || '#cfc8bd');
  const parts: Part[] = [];
  const glass: GlassPanel[] = [];
  const grain = style.woodGrain ?? 1;
  const roofAt = (x: number, z: number) =>
    slopes.reduce((best, slope) => Math.max(best, heightOn(slope, x, z) ?? -99), -99);

  (house.decks || []).forEach((deck) => parts.push(...deckParts(deck, house)));
  (house.paving || []).forEach(({ x, z, color = '#aaa69d' }) =>
    parts.push(
      block(x, [-base - 0.2, -base + 0.035], z, color, ORDER.ground, {
        pattern: Pattern.Paving,
        axis: 0,
        bevel: 0.01,
      })
    )
  );

  (house.posts || []).forEach(({ at, y, size = 0.15, kind = 'timber', color }, i) => {
    const [w, d] = typeof size === 'number' ? [size, size] : size;
    const pattern =
      kind === 'brick' ? Pattern.Brick : kind === 'stone' ? Pattern.Rubble : Pattern.Wood;
    parts.push(
      block(
        [at[0] - w / 2, at[0] + w / 2],
        y,
        [at[1] - d / 2, at[1] + d / 2],
        color || (kind === 'brick' ? style.wall.color : style.post),
        ORDER.post + i * 0.12,
        { axis: 1, pattern, grain: kind === 'timber' ? grain : mortar, bevel: 0.012 }
      )
    );
  });

  (house.beams || []).forEach(({ a, b, size, color }, i) =>
    parts.push(bar(a, b, size[0], size[1], color || style.post, ORDER.beam + i * 0.06, wood(grain)))
  );

  (house.rails || []).forEach((rail, i) => {
    const made = railParts(rail, house, i);
    parts.push(...made.parts);
    glass.push(...made.glass);
  });
  (house.steps || []).forEach((steps, i) => parts.push(...stepParts(steps, house, i)));
  (house.screens || []).forEach((screen) => parts.push(...screenParts(screen, house)));
  (house.chimneys || []).forEach((chimney) =>
    parts.push(...chimneyParts(chimney, roofAt, style.roof.color, mortar))
  );

  (house.vents || []).forEach(([x, z, h], i) => {
    const y = roofAt(x, z);
    const pipe = (r: number, y0: number, y1: number) =>
      parts.push(
        bar([x, y0, z], [x, y1, z], r, r, '#34383b', ORDER.vent + i * 0.1, { round: true })
      );
    pipe(0.12, y - 0.3, y + h);
    pipe(0.2, y + h - 0.03, y + h + 0.1);
  });

  // Downpipes: from the gutter to the wall, then down the corner.
  (house.pipes || []).forEach(([x, z, side], i) => {
    const out = OUT[side];
    const slope = slopes.find((s) => heightOn(s, x + out[0] * 0.05, z + out[1] * 0.05) !== null);
    if (!slope) return;
    let reach = 0;
    while (reach < 3 && heightOn(slope, x + out[0] * reach, z + out[1] * reach) !== null) {
      reach += 0.02;
    }
    const eave =
      (heightOn(slope, x + out[0] * (reach - 0.04), z + out[1] * (reach - 0.04)) ?? 3) - 0.1;
    const color = style.gutter || style.fascia;
    const order = ORDER.pipe + i * 0.1;
    const point = (r: number, y: number): P3 => [x + out[0] * r, y, z + out[1] * r];
    const tube = (a: P3, b: P3) => parts.push(bar(a, b, 0.09, 0.09, color, order, { round: true }));
    const drop = eave - 0.12 - reach * 0.55;
    tube(point(reach + 0.05, eave), point(reach + 0.05, eave - 0.14));
    tube(point(reach + 0.05, eave - 0.12), point(0.09, drop));
    tube(point(0.09, drop + 0.03), point(0.09, -base + 0.16));
    tube(point(0.09, -base + 0.18), point(0.3, -base + 0.07));
  });

  (house.boxes || []).forEach(({ x, y, z, color, pattern = 'plain', lay }, i) => {
    const kinds = { ...STONE, wood: Pattern.Wood, brick: Pattern.Brick };
    const extra = {
      pattern: kinds[pattern],
      grain: pattern === 'wood' ? grain : mortar,
      bevel: 0.01,
    };
    parts.push(
      block(x, y, z, color, y[0] < 0 ? ORDER.floor : ORDER.beam + 0.5 + i * 0.05, {
        ...extra,
        ...(lay ? { axis: ({ x: 0, y: 1, z: 2 } as const)[lay] } : {}),
      })
    );
  });
  return { parts, glass };
};

// A tie beam, a king post and two struts in a gable.
export const truss = (
  // Along the ridge, the middle, and half the width of the tie.
  {
    along,
    at,
    ridge,
    half,
    y,
    top,
    size = 0.12,
    post = true,
    struts = 0.55,
  }: {
    along: 'x' | 'z';
    at: number;
    ridge: number;
    half: number;
    y: number;
    top: number;
    size?: number;
    post?: boolean;
    struts?: number;
  },
  color?: string
) => {
  const p = (u: number, h: number): P3 => (along === 'x' ? [at, h, ridge + u] : [ridge + u, h, at]);
  const s: P2 = [size, size];
  const beams = [{ a: p(-half, y), b: p(half, y), size: s, color }];
  if (post) beams.push({ a: p(0, y), b: p(0, top), size: s, color });
  if (struts) {
    [-1, 1].forEach((side) =>
      beams.push({
        a: p(0, y + 0.06),
        b: p(side * half * struts, lerp(top, y, struts) - 0.02),
        size: s,
        color,
      })
    );
  }
  return beams;
};
