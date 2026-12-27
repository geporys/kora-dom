import { DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { glassMesh, snowMesh, type GlassPane, type SnowUniforms } from '../details';
import type { SkyUniforms } from '../world';
import { extraParts } from './extras';
import { colorOf, partsMeshes, roofMesh } from './kit';
import { isAlongX, OUT } from './math';
import {
  addSlope,
  addSnow,
  emptySheet,
  flatSoffits,
  heightOn,
  roofParts,
  slopesOf,
  wallTop,
} from './roof';
import { boundsOf, makeModelUniforms, shadeVolume } from './shade';
import type { House, P3 } from './types';
import { openingParts, plinthParts, wallParts, wallsOf, type Under } from './walls';

// Turns the description of a house into meshes.

const seeded = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

export const buildHouse = (house: House, sky: SkyUniforms, snow: SnowUniforms) => {
  const slopes = slopesOf(house);
  const under: Under = (x, z, roofs) =>
    slopes.reduce((best, slope) => {
      if (roofs && !roofs.includes(slope.roof)) return best;
      const h = heightOn(slope, x, z);
      return h === null ? best : Math.max(best, h - wallTop(slope));
    }, -99);

  const walls = wallsOf(house, under);
  const wall = wallParts(walls, house, under);
  const { parts: fittings, panes } = openingParts(walls, house.style);
  const extras = extraParts(house, slopes);
  const parts = [
    ...plinthParts(house),
    ...wall,
    ...slopes.flatMap((slope) => roofParts(slope, house.style, slopes)),
    ...flatSoffits(house),
    ...extras.parts,
    ...fittings,
  ];

  const sheet = emptySheet();
  const random = seeded(2027);
  const rgb = (color: string): P3 => colorOf(color).toArray() as P3;
  slopes.forEach((slope) =>
    addSlope(
      sheet,
      slope,
      { cover: rgb(slope.cover.color), soffit: rgb(house.style.soffit) },
      random
    )
  );

  let [first, last] = [Infinity, -Infinity];
  const count = (order: number) => {
    first = Math.min(first, order);
    last = Math.max(last, order);
  };
  parts.forEach(({ order }) => count(order));
  panes.forEach(({ order }) => count(order));
  for (let i = 0; i < sheet.info.length; i += 3) count(sheet.info[i]);
  const range: [number, number] = [first, last];

  const bounds = boundsOf(house, slopes);
  const uniforms = makeModelUniforms();
  const shade = shadeVolume(house, slopes, panes, bounds);
  uniforms.uShade.value = shade.texture;
  uniforms.uShadeFrom.value.set(...shade.from);
  uniforms.uShadeSize.value.set(...shade.size);

  const group = new Group();
  partsMeshes(parts, uniforms, range).forEach((mesh) => group.add(mesh));
  group.add(roofMesh(sheet, uniforms, range));

  const glass = panes.map(({ outline, on, at, order, lit }): GlassPane => ({
    corners: outline.map(([u, y]): P3 => (isAlongX(on) ? [u, y, at] : [at, y, u])),
    along: outline.map(([u]) => u),
    normal: [OUT[on][0], 0, OUT[on][1]],
    order,
    lit,
  }));
  group.add(glassMesh(glass, range, sky, uniforms));

  const lying = { position: [] as number[], thick: [] as number[], index: [] as number[] };
  slopes.forEach((slope) => addSnow(lying, slope));
  const cover = snowMesh(lying, snow);
  group.add(cover);

  // Glass railings.
  const clear: Mesh[] = extras.glass.map(({ a, b, y }) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const mesh = new Mesh(
      new PlaneGeometry(long, y[1] - y[0]),
      new MeshStandardMaterial({
        color: '#a9c0c4',
        transparent: true,
        opacity: 0.28,
        roughness: 0.08,
        metalness: 0.1,
        side: DoubleSide,
        depthWrite: false,
      })
    );
    mesh.position.set((a[0] + b[0]) / 2, (y[0] + y[1]) / 2, (a[1] + b[1]) / 2);
    mesh.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    group.add(mesh);
    return mesh;
  });

  return { group, uniforms, bounds, cover, clear, count: parts.length };
};
export type Model = ReturnType<typeof buildHouse>;
