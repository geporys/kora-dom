// How a house of the catalogue is described. Metres; x goes to the right on the plan, z down the
// plan, y up from the floor. The ground is `base` below the floor.

export type P2 = [number, number];
export type P3 = [number, number, number];
// The way a wall looks on the plan: up (−z), down (+z), right (+x), left (−x).
export type Side = 'n' | 's' | 'e' | 'w';

// Profiled timber with crossed corners, horizontal boards, vertical boards, brick.
export type WallKind = 'beam' | 'siding' | 'board' | 'brick';
export type RoofKind = 'tile' | 'shingle' | 'seam';
// Rough stones, sawn blocks, thin stacked slate, plaster or concrete.
export type StoneKind = 'rubble' | 'block' | 'ledge' | 'plain';
export type RailKind = 'bars' | 'cross' | 'slats' | 'glass' | 'rods';

export type Style = {
  // grain: how much of the wood shows, from 0 (paint) to 1.
  wall: { kind: WallKind; color: string; grain?: number; mortar?: string; step?: number };
  // Corner boards; none by default.
  corner?: string;
  // Casing around windows and doors. `head`: how far the top board sticks out at the sides.
  trim?: { color: string; width?: number; head?: number };
  // Window frames, doors.
  frame: string;
  door: string;
  // mix: how much the tiles differ in tone, 0…1.
  roof: { kind: RoofKind; color: string; mix?: number };
  // Boards along the gables and eaves, and the underside of the roof.
  fascia: string;
  soffit: string;
  gutter?: string;
  // Posts and beams.
  post: string;
  rail: string;
  deck: string;
  plinth: { kind: StoneKind; color: string };
  // Grain of posts, beams and boards: 1 by default, 0 for paint.
  woodGrain?: number;
};

export type Body = {
  // Outer faces of the walls: corners in order, [x, z].
  plan: P2[];
  // Bottom and top. By default the walls stand on the floor and end under the roof.
  y?: [number, number?];
  wall?: Style['wall'];
  corner?: string | null;
  // No plinth under it: an upper storey.
  hanging?: boolean;
  // Which roofs it stands under, by their place in the list; all by default.
  roofs?: number[];
};

export type Opening = {
  on: Side;
  // The outer face of the wall, when several walls look the same way.
  at?: number;
  // Along the wall (x or z) and up.
  u: P2;
  y: P2;
  // A top edge that is not level: heights at both ends, or [left, u of the peak, peak, right].
  top?: [number, number] | [number, number, number, number];
  kind?: 'window' | 'door' | 'gate';
  // Bars of the frame, as shares of the width and of the height from the bottom.
  v?: number[];
  h?: number[];
  // Thin bars: columns × rows.
  grid?: P2;
  // A row of small panes at the bottom: its height as a share, and how many. Bars `v` start above.
  foot?: P2;
  trim?: false;
  color?: string;
};

// How far the eave is from the ridge on the plan: one number, or [from, to, reach] along the ridge.
export type Eave = number | [number, number, number][];

type RoofBase = {
  cover?: Style['roof'];
  // Distance from the covering down to the boards under it.
  depth?: number;
  // Rafters show under the boards.
  open?: boolean;
  // Only the part over this rectangle: a roof that leans against a wall.
  cut?: { x?: P2; z?: P2 };
  gutter?: false;
};
export type Roof = RoofBase &
  (
    | {
        kind: 'gable';
        along: 'x' | 'z';
        // Ends of the ridge, overhangs included.
        span: P2;
        // Where the ridge is across the house, and how high.
        ridge: P2;
        // Fall per metre: the same on both sides, or [low side, high side].
        k: number | P2;
        eave: [Eave, Eave];
      }
    | {
        kind: 'hip';
        // Outline with overhangs, the height of the covering at the eaves, the fall per metre.
        x: P2;
        z: P2;
        y: number;
        k: number;
        // Fall at the ends of the ridge, if it differs.
        ends?: P2;
      }
    | {
        kind: 'shed';
        x: P2;
        z: P2;
        down: Side;
        // Height of the covering at the upper edge.
        y: number;
        k: number;
      }
  );

export type Deck = {
  x: P2;
  z: P2;
  y?: number;
  // Boards, or the stone of the plinth.
  floor?: 'board' | 'stone';
  lay?: 'x' | 'z';
  // Thickness when it does not stand on the ground: a balcony.
  thick?: number;
  color?: string;
  // Sides of boards instead of the stone of the plinth.
  wooden?: boolean;
};
export type Post = {
  at: P2;
  y: P2;
  size?: number | P2;
  kind?: 'timber' | 'brick' | 'stone';
  color?: string;
};
export type Beam = { a: P3; b: P3; size: P2; color?: string };
export type Rail = {
  a: P2;
  b: P2;
  // The floor it stands on; two heights for a railing along steps.
  y?: number | P2;
  h?: number;
  kind: RailKind;
  color?: string;
  // Posts along the rail, ends included; 0 for none.
  posts?: number;
};
// Steps from the floor down to the ground: the edge they start from, and the way they go.
export type Steps = {
  x: P2;
  z: P2;
  to: Side;
  count: number;
  y?: number;
  kind?: 'board' | 'stone';
  color?: string;
};
// A screen of horizontal boards.
export type Screen = { a: P2; b: P2; y: P2; color?: string; step?: number; width?: number };
export type Chimney = {
  at: P2;
  size: P2;
  top: number;
  kind: 'brick' | 'plaster' | 'stone' | 'metal';
  color: string;
  // A little roof with the ridge along this axis instead of a flat lid.
  roof?: 'x' | 'z';
};
// Vents in the roof: [x, z, height over the roof].
export type Vent = [number, number, number];
// Ends of inner walls that show on the outside of a timber house.
export type Stub = { on: Side; at?: number; u: number; y?: P2 };
export type Box = {
  x: P2;
  y: P2;
  z: P2;
  color: string;
  pattern?: 'wood' | 'plain' | 'brick' | StoneKind;
  lay?: 'x' | 'y' | 'z';
};

export type House = {
  base: number;
  style: Style;
  bodies: Body[];
  openings: Opening[];
  roofs: Roof[];
  decks?: Deck[];
  posts?: Post[];
  beams?: Beam[];
  rails?: Rail[];
  steps?: Steps[];
  screens?: Screen[];
  chimneys?: Chimney[];
  vents?: Vent[];
  stubs?: Stub[];
  boxes?: Box[];
  // Paving on the ground: rectangles of the plan.
  paving?: { x: P2; z: P2; color?: string }[];
  // Downpipes: a corner of the walls and the side of the eave the water comes from.
  pipes?: [number, number, Side][];
  // Lamps for the evening, [x, y, z]. By default one over the first two decks.
  lamps?: P3[];
  // The side the house is shown from: degrees from the x axis towards z, the height, and how far
  // to the side the sun stands.
  view: { az: number; el?: number; sun?: number };
};
