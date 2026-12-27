import {
  ClampToEdgeWrapping,
  Color,
  Data3DTexture,
  LinearFilter,
  RGBAFormat,
  UnsignedByteType,
  Vector3,
} from 'three';
import { clamp, OUT, rectsOf } from './math';
import { heightOn, type Slope } from './roof';
import type { House, P2, P3 } from './types';
import type { Pane } from './walls';

// Soft light around a house. The space around it is divided into cells of about half a metre; for
// each we count how much of the sky and of the ground can be seen from there, and how much light
// comes from the windows in the evening. The shaders read this from a small 3D texture, so it is
// dark under the eaves and on the veranda of any house.

export const makeModelUniforms = () => ({
  // 0…1: how much of the house is built, and the share of it one part takes.
  uBuild: { value: 1 },
  uSpan: { value: 0.14 },
  // The roof is on: it starts to give shade.
  uRoofOn: { value: 1 },
  uGlow: { value: 0 },
  uMirror: { value: 0.5 },
  uCurtain: { value: 0.17 },
  uGlowColor: { value: new Color('#ffb15e') },
  uShade: { value: null as Data3DTexture | null },
  uShadeFrom: { value: new Vector3() },
  uShadeSize: { value: new Vector3(1, 1, 1) },
});
export type ModelUniforms = ReturnType<typeof makeModelUniforms>;

export const SHADE = /* glsl */ `
uniform highp sampler3D uShade;
uniform vec3 uShadeFrom, uShadeSize, uGlowColor;
uniform float uRoofOn, uGlow;
// Sky, ground and window light at a point.
vec4 lightAt(vec3 p) { return texture(uShade, clamp((p - uShadeFrom) / uShadeSize, 0., 1.)); }
`;

// Goes in place of the ambient occlusion of three's materials; needs `at` and `n`.
export const SHADED = /* glsl */ `
{
  vec4 near = lightAt(shadeAt + shadeN * .32);
  float open = mix(1., mix(near.g, near.r, .5 + .5 * shadeN.y), uRoofOn);
  reflectedLight.indirectDiffuse *= open;
  reflectedLight.indirectSpecular *= open;
  reflectedLight.directDiffuse *= mix(1., open, .22);
  // The sky mirrored in the surface: without it dark paint would look black.
  float bare = 1. - saturate(dot(geometryNormal, geometryViewDir));
  float shine = .04 + (max(1. - roughnessFactor, .04) - .04) * pow(bare, 5.);
  // Undersides mirror the ground, which is darker.
  shine *= mix(.18, 1., smoothstep(-.7, .1, shadeN.y));
  reflectedLight.indirectSpecular += hemisphereLights[0].skyColor * RECIPROCAL_PI * shine * 1.25 * open;
  totalEmissiveRadiance += uGlowColor * diffuseColor.rgb * near.b * near.b * uGlow * 2.6;
}
`;

export type Bounds = { from: P3; to: P3 };

// Everything that stands on the plot, roofs included.
export const boundsOf = (house: House, slopes: Slope[]): Bounds => {
  const xs: number[] = [];
  const zs: number[] = [];
  let top = 3;
  house.bodies.forEach(({ plan }) =>
    plan.forEach(([x, z]) => {
      xs.push(x);
      zs.push(z);
    })
  );
  [...(house.decks || []), ...(house.steps || [])].forEach(({ x, z }) => {
    xs.push(...x);
    zs.push(...z);
  });
  slopes.forEach((slope) => {
    top = Math.max(top, slope.o[1]);
    slope.strips.forEach(({ s0, s1, b0, b1 }) =>
      [
        [s0, b0],
        [s1, b1],
      ].forEach(([s, t]) => {
        xs.push(slope.o[0] + slope.along[0] * s + slope.down[0] * t);
        zs.push(slope.o[2] + slope.along[1] * s + slope.down[1] * t);
      })
    );
  });
  return {
    from: [Math.min(...xs), -house.base, Math.min(...zs)],
    to: [Math.max(...xs), top, Math.max(...zs)],
  };
};

const RAYS = 26;
const MARGIN = 2.4;

type Solid = { from: P3; to: P3 };

const hits = ({ from, to }: Solid, p: P3, d: P3) => {
  let near = 0.02;
  let far = 40;
  for (let k = 0; k < 3; k += 1) {
    if (Math.abs(d[k]) < 1e-6) {
      if (p[k] < from[k] || p[k] > to[k]) return false;
    } else {
      const a = (from[k] - p[k]) / d[k];
      const b = (to[k] - p[k]) / d[k];
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
      if (near > far) return false;
    }
  }
  return true;
};

export const shadeVolume = (house: House, slopes: Slope[], panes: Pane[], bounds: Bounds) => {
  const from: P3 = [bounds.from[0] - MARGIN, bounds.from[1], bounds.from[2] - MARGIN];
  const to: P3 = [bounds.to[0] + MARGIN, bounds.to[1] + 0.8, bounds.to[2] + MARGIN];
  const size: P3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const n = size.map((v, k) => Math.max(6, Math.round(v / (k === 1 ? 0.45 : 0.52))));

  // Walls up to the eaves (the roof covers the rest), floors, screens.
  const walls: Solid[] = house.bodies.flatMap(({ plan, y, roofs }) =>
    rectsOf(plan).map(([x0, x1, z0, z1]): Solid => {
      const tops = [
        [x0, z0],
        [x1, z0],
        [x0, z1],
        [x1, z1],
      ].map(([x, z]) =>
        slopes.reduce((best, slope) => {
          if (roofs && !roofs.includes(slope.roof)) return best;
          const h = heightOn(slope, clamp(x, x0 + 0.1, x1 - 0.1), clamp(z, z0 + 0.1, z1 - 0.1));
          return h === null ? best : Math.max(best, h - 0.2);
        }, 0)
      );
      const top = Math.max(1, Math.min(...tops));
      const low = y ? y[0] : -house.base;
      return { from: [x0, low, z0], to: [x1, Math.min(top, y?.[1] ?? 99), z1] };
    })
  );
  const floors: Solid[] = (house.decks || []).map(({ x, z, y = 0, thick }) => ({
    from: [x[0], thick ? y - thick : -house.base, z[0]],
    to: [x[1], y, z[1]],
  }));
  const screens: Solid[] = (house.screens || []).map(({ a, b, y }) => ({
    from: [Math.min(a[0], b[0]) - 0.02, y[0], Math.min(a[1], b[1]) - 0.02],
    to: [Math.max(a[0], b[0]) + 0.02, y[1], Math.max(a[1], b[1]) + 0.02],
  }));
  const solids = [...walls, ...floors, ...screens];

  // Even directions over the sphere.
  const rays = Array.from({ length: RAYS }, (_, i): P3 => {
    const y = 1 - (2 * (i + 0.5)) / RAYS;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.399963;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
  // How fast each ray comes nearer to each slope.
  const speeds = rays.map((d) =>
    slopes.map((s) => d[1] + s.k * (d[0] * s.down[0] + d[2] * s.down[1]))
  );
  const blocked = (p: P3, d: P3, i: number) => {
    for (let k = 0; k < slopes.length; k += 1) {
      const s = slopes[k];
      const speed = speeds[i][k];
      if (Math.abs(speed) > 1e-4) {
        const over =
          p[1] -
          s.o[1] +
          s.k * ((p[0] - s.o[0]) * s.down[0] + (p[2] - s.o[2]) * s.down[1]) +
          s.depth / 2;
        const t = -over / speed;
        if (t > 0.02 && t < 30 && heightOn(s, p[0] + d[0] * t, p[2] + d[2] * t) !== null) {
          return true;
        }
      }
    }
    return solids.some((solid) => hits(solid, p, d));
  };

  const lamps = panes.map(({ outline, on, at }) => {
    const us = outline.map(([u]) => u);
    const ys = outline.map(([, y]) => y);
    const [u0, u1] = [Math.min(...us), Math.max(...us)];
    const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
    const u = (u0 + u1) / 2;
    const out: P2 = OUT[on];
    const c: P3 = out[0] ? [at, (y0 + y1) / 2, u] : [u, (y0 + y1) / 2, at];
    return { c, out, area: (u1 - u0) * (y1 - y0) };
  });

  const count = n[0] * n[1] * n[2];
  const value = new Float32Array(count * 3);
  const known = new Uint8Array(count);
  const index = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k);
  for (let k = 0; k < n[2]; k += 1) {
    for (let j = 0; j < n[1]; j += 1) {
      for (let i = 0; i < n[0]; i += 1) {
        const at = index(i, j, k);
        const edge = i === 0 || k === 0 || i === n[0] - 1 || k === n[2] - 1 || j === n[1] - 1;
        if (edge) {
          value.set([1, 1, 0], at * 3);
          known[at] = 1;
          continue;
        }
        const p: P3 = [
          from[0] + ((i + 0.5) / n[0]) * size[0],
          from[1] + ((j + 0.5) / n[1]) * size[1],
          from[2] + ((k + 0.5) / n[2]) * size[2],
        ];
        if (
          walls.some(
            (w) =>
              p[0] > w.from[0] &&
              p[0] < w.to[0] &&
              p[1] > w.from[1] &&
              p[1] < w.to[1] + 0.3 &&
              p[2] > w.from[2] &&
              p[2] < w.to[2]
          )
        ) {
          continue;
        }
        let [up, upAll, down, downAll] = [0, 0, 0, 0];
        for (let r = 0; r < RAYS; r += 1) {
          const d = rays[r];
          const w = Math.abs(d[1]) + 0.15;
          // What is in the way still throws some light back.
          const seen = blocked(p, d, r) ? 0.2 : 1;
          if (d[1] > 0) {
            up += seen * w;
            upAll += w;
          } else {
            down += seen * w;
            downAll += w;
          }
        }
        let light = 0;
        lamps.forEach(({ c, out, area }) => {
          const [dx, dy, dz] = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
          const ahead = dx * out[0] + dz * out[1];
          if (ahead <= 0) return;
          const d2 = dx * dx + dy * dy + dz * dz + 0.35;
          light += (area * (ahead / Math.sqrt(d2)) * (0.75 + 0.25 * Math.sign(-dy))) / d2;
        });
        value.set([up / upAll, down / downAll, Math.sqrt(clamp(light * 0.32, 0, 1))], at * 3);
        known[at] = 1;
      }
    }
  }
  // Cells inside the walls take the light of their neighbours, so that it does not leak in.
  for (let pass = 0; pass < 3; pass += 1) {
    const found: [number, number, number, number][] = [];
    for (let k = 1; k < n[2] - 1; k += 1) {
      for (let j = 0; j < n[1]; j += 1) {
        for (let i = 1; i < n[0] - 1; i += 1) {
          const at = index(i, j, k);
          if (!known[at]) {
            const sum = [0, 0, 0];
            let weight = 0;
            for (let dk = -1; dk <= 1; dk += 1) {
              for (let di = -1; di <= 1; di += 1) {
                const other = index(i + di, j, k + dk);
                if (known[other]) {
                  const w = di && dk ? 0.5 : 1;
                  weight += w;
                  for (let c = 0; c < 3; c += 1) sum[c] += value[other * 3 + c] * w;
                }
              }
            }
            if (weight) found.push([at, sum[0] / weight, sum[1] / weight, sum[2] / weight]);
          }
        }
      }
    }
    found.forEach(([at, ...rest]) => {
      value.set(rest, at * 3);
      known[at] = 1;
    });
  }
  const data = new Uint8Array(count * 4);
  for (let at = 0; at < count; at += 1) {
    for (let c = 0; c < 3; c += 1) data[at * 4 + c] = Math.round(clamp(value[at * 3 + c]) * 255);
    data[at * 4 + 3] = 255;
  }
  const texture = new Data3DTexture(data, n[0], n[1], n[2]);
  texture.format = RGBAFormat;
  texture.type = UnsignedByteType;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.wrapR = ClampToEdgeWrapping;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return { texture, from, size };
};
