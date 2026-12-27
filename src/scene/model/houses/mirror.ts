import type { Eave, House, Opening, P2, P3, Roof, Side } from '../types';

// The same house the other way round: x becomes width − x.
export const mirrored = (house: House, width: number): House => {
  const flip = (x: number) => width - x;
  const span = ([a, b]: P2): P2 => [flip(b), flip(a)];
  const p2 = ([x, z]: P2): P2 => [flip(x), z];
  const p3 = ([x, y, z]: P3): P3 => [flip(x), y, z];
  const side = (on: Side): Side => (on === 'e' ? 'w' : on === 'w' ? 'e' : on);
  const at = (on: Side, v?: number) => (v === undefined || on === 'n' || on === 's' ? v : flip(v));
  const ends = <T extends { a: P2; b: P2 }>(item: T): T => ({
    ...item,
    a: p2(item.a),
    b: p2(item.b),
  });

  const opening = (item: Opening): Opening => {
    const { on, u, v, top } = item;
    const turned = { ...item, on: side(on), at: at(on, item.at) };
    if (on === 'e' || on === 'w') return turned;
    return {
      ...turned,
      u: span(u),
      v: v?.map((share) => 1 - share).reverse(),
      top:
        top && top.length === 4
          ? [top[3], flip(top[1]), top[2], top[0]]
          : top && ([top[1], top[0]] as P2),
    };
  };
  const eave = (item: Eave): Eave =>
    typeof item === 'number' ? item : item.map(([a, b, reach]) => [flip(b), flip(a), reach]);
  const roof = (item: Roof): Roof => {
    const cut = item.cut && { ...item.cut, x: item.cut.x && span(item.cut.x) };
    if (item.kind === 'hip') return { ...item, cut, x: span(item.x) };
    if (item.kind === 'shed') return { ...item, cut, x: span(item.x), down: side(item.down) };
    if (item.along === 'x') {
      return {
        ...item,
        cut,
        span: span(item.span),
        eave: [eave(item.eave[0]), eave(item.eave[1])],
      };
    }
    return {
      ...item,
      cut,
      ridge: [flip(item.ridge[0]), item.ridge[1]],
      k: typeof item.k === 'number' ? item.k : [item.k[1], item.k[0]],
      eave: [item.eave[1], item.eave[0]],
    };
  };

  return {
    ...house,
    bodies: house.bodies.map((body) => ({ ...body, plan: body.plan.map(p2).reverse() })),
    openings: house.openings.map(opening),
    roofs: house.roofs.map(roof),
    decks: house.decks?.map((item) => ({ ...item, x: span(item.x) })),
    posts: house.posts?.map((item) => ({ ...item, at: p2(item.at) })),
    beams: house.beams?.map((item) => ({ ...item, a: p3(item.a), b: p3(item.b) })),
    rails: house.rails?.map(ends),
    steps: house.steps?.map((item) => ({ ...item, x: span(item.x), to: side(item.to) })),
    screens: house.screens?.map(ends),
    chimneys: house.chimneys?.map((item) => ({ ...item, at: p2(item.at) })),
    vents: house.vents?.map(([x, z, h]) => [flip(x), z, h]),
    boxes: house.boxes?.map((item) => ({ ...item, x: span(item.x) })),
    paving: house.paving?.map((item) => ({ ...item, x: span(item.x) })),
    pipes: house.pipes?.map(([x, z, on]) => [flip(x), z, side(on)]),
    lamps: house.lamps?.map(p3),
    view: { ...house.view, az: 180 - house.view.az, sun: house.view.sun && -house.view.sun },
  };
};
