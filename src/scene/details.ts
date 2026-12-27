import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshDepthMaterial,
  MeshStandardMaterial,
  Points,
  ShaderMaterial,
  Vector3,
  type IUniform,
} from 'three';
import { NOISE } from './noise.glsl';
import { SKY, type SkyUniforms } from './world';
import { LENGTH, ROOF, TERRACE, WIDTH, roofTop, type Pane } from './house';

// ---------------------------------------------------------------------------------------------
// Snow lying on the roof: a soft slab that follows the slope and thins out at the edges.

export const makeSnowUniforms = () => ({
  uSnow: { value: 1 },
  uSnowColor: { value: new Color('#e9f1f8') },
});
export type SnowUniforms = ReturnType<typeof makeSnowUniforms>;

export type SnowSheet = { position: number[]; thick: number[]; index: number[] };

const snowSheet = (side: 1 | -1, x0: number, x1: number, reach0: number, reach1: number) => {
  const nx = Math.round((x1 - x0) * 5);
  const nz = Math.round((reach1 - reach0) * 6);
  const position: number[] = [];
  const thick: number[] = [];
  const index: number[] = [];
  const edge = (d: number) => {
    const t = Math.min(1, Math.max(0, d / 0.26));
    return Math.sqrt(1 - (1 - t) * (1 - t));
  };
  for (let i = 0; i <= nx; i += 1) {
    for (let j = 0; j <= nz; j += 1) {
      // Rows are denser at the edges, where the slab rounds off.
      const ease = (t: number) => t - Math.sin(t * Math.PI * 2) * 0.12;
      const x = x0 + (x1 - x0) * ease(i / nx);
      const r = reach0 + (reach1 - reach0) * ease(j / nz);
      const wave = Math.sin(x * 1.3 + r) * 0.018 + Math.sin(x * 0.45 - r * 1.9) * 0.03;
      const d = Math.min(x - x0, x1 - x, reach1 - r, reach0 === 0 ? 9 : r - reach0);
      const h = edge(d) * (0.17 + wave) + 0.012;
      position.push(x, roofTop(4 + side * r) + 0.012, 4 + side * r);
      thick.push(h);
    }
  }
  const row = nz + 1;
  for (let i = 0; i < nx; i += 1) {
    for (let j = 0; j < nz; j += 1) {
      const a = i * row + j;
      const [b, c, d] = [a + 1, a + row, a + row + 1];
      if (side === 1) index.push(a, b, c, b, d, c);
      else index.push(a, c, b, b, c, d);
    }
  }
  return { position, thick, index };
};

export const createRoofSnow = (uniforms: SnowUniforms) => {
  const position: number[] = [];
  const thick: number[] = [];
  const index: number[] = [];
  const e = 0.07;
  [
    snowSheet(-1, ROOF.x0 + e, ROOF.x1 - e, 0, ROOF.eave - 0.02),
    snowSheet(1, ROOF.x0 + e, ROOF.x1 - e, 0, ROOF.eave - 0.02),
    snowSheet(1, 3.42, 7.58, ROOF.eave - 0.45, ROOF.porchEave - 0.02),
  ].forEach((sheet) => {
    const base = position.length / 3;
    position.push(...sheet.position);
    thick.push(...sheet.thick);
    index.push(...sheet.index.map((i) => i + base));
  });
  return snowMesh({ position, thick, index }, uniforms);
};

export const snowMesh = ({ position, thick, index }: SnowSheet, uniforms: SnowUniforms) => {
  // Normals of the finished surface.
  const full = position.map((v, i) => (i % 3 === 1 ? v + thick[(i - 1) / 3] : v));
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(full, 3));
  shape.setIndex(index);
  shape.computeVertexNormals();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', shape.attributes.normal);
  geometry.setAttribute('thick', new Float32BufferAttribute(thick, 1));
  geometry.setIndex(index);

  const grow = '#include <begin_vertex>\ntransformed.y += thick * uSnow;';
  const head = '#include <common>\nattribute float thick;\nuniform float uSnow;';
  const material = new MeshStandardMaterial({ roughness: 0.92, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', head)
      .replace('#include <begin_vertex>', grow);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSnowColor;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = uSnowColor;');
  };
  material.customProgramCacheKey = () => 'roof-snow';
  const depth = new MeshDepthMaterial({ side: DoubleSide });
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', head)
      .replace('#include <begin_vertex>', grow);
  };
  depth.customProgramCacheKey = () => 'roof-snow-depth';
  const mesh = new Mesh(geometry, material);
  mesh.customDepthMaterial = depth;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
};

// ---------------------------------------------------------------------------------------------
// Glass: reflects the sky by day, shows curtains and lamplight in the evening.

export type GlassUniforms = {
  uGlow: IUniform;
  uBuild: IUniform;
  uSpan: IUniform;
  // How much of the sky the glass shows, and how wide the curtains are.
  uMirror?: IUniform;
  uCurtain?: IUniform;
};

// A pane of any convex outline: its corners, and how far along the wall each of them is.
export type GlassPane = {
  corners: [number, number, number][];
  along: number[];
  normal: [number, number, number];
  order: number;
  lit: number;
};

// Windows of БП-90.
export const createGlass = (
  panes: Pane[],
  range: [number, number],
  sky: SkyUniforms,
  uniforms: GlassUniforms
) =>
  glassMesh(
    panes.map(({ c, w, h, dir, out, slope, order, lit }): GlassPane => {
      const [left, right] = slope || [h, h];
      const low = slope ? c[1] : c[1] - h / 2;
      const at = (side: number, y: number): [number, number, number] =>
        dir === 'x' ? [c[0] + (side * w) / 2, y, c[2]] : [c[0], y, c[2] + (side * w) / 2];
      return {
        corners: [at(-1, low), at(1, low), at(1, low + right), at(-1, low + left)],
        along: [0, w, w, 0],
        normal: dir === 'x' ? [0, 0, out] : [out, 0, 0],
        order,
        lit,
      };
    }),
    range,
    sky,
    uniforms
  );

export const glassMesh = (
  panes: GlassPane[],
  range: [number, number],
  sky: SkyUniforms,
  { uGlow, uBuild, uSpan, uMirror = { value: 0.36 }, uCurtain = { value: 0.27 } }: GlassUniforms
) => {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const info: number[] = [];
  const index: number[] = [];
  panes.forEach((pane, i) => {
    const base = position.length / 3;
    const left = Math.min(...pane.along);
    const heights = pane.corners.map(([, y]) => y);
    const low = Math.min(...heights);
    pane.corners.forEach((corner, k) => {
      position.push(...corner);
      normal.push(...pane.normal);
      uv.push(pane.along[k] - left, corner[1] - low);
      info.push(
        Math.max(...pane.along) - left,
        Math.max(...heights) - low,
        (pane.order - range[0]) / (range[1] - range[0]),
        pane.lit + i
      );
      if (k > 1) index.push(base, base + k - 1, base + k);
    });
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setAttribute('info', new Float32BufferAttribute(info, 4));
  geometry.setIndex(index);
  const material = new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      ...sky,
      uGlow,
      uBuild,
      uSpan,
      uMirror,
      uCurtain,
      uWarm: { value: new Color('#ffc887') },
    },
    vertexShader: /* glsl */ `
      attribute vec4 info;
      uniform float uBuild, uSpan;
      varying vec3 vWorld, vNormalW;
      varying vec2 vAt;
      varying vec4 vInfo;
      void main() {
        float t = clamp((uBuild * (1. + uSpan) - info.z) / uSpan, 0., 1.);
        vec4 w = modelMatrix * vec4(position, 1.);
        vWorld = w.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vAt = uv;
        vInfo = vec4(info.xy, smoothstep(.0, .5, t), info.w);
        gl_Position = projectionMatrix * viewMatrix * w;
        if (t < .02) gl_Position = vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld, vNormalW;
      varying vec2 vAt;
      varying vec4 vInfo;
      uniform float uGlow, uMirror, uCurtain;
      uniform vec3 uWarm;
      ${NOISE}
      ${SKY}
      void main() {
        vec3 view = normalize(vWorld - cameraPosition);
        vec3 n = dot(view, vNormalW) > 0. ? -vNormalW : vNormalW;
        vec3 r = reflect(view, n);
        r.y = abs(r.y);
        // The forest opposite, then the sky above it.
        vec3 sky = skyColor(normalize(r + vec3(0., .02, 0.)));
        float side = atan(r.z, r.x) * 9.;
        float trees = .17 + .1 * vnoise(vec2(side * 1.7, 2.)) + .07 * vnoise(vec2(side * 6., 5.));
        sky = mix(mix(uHorizon * .34, sky, .2), sky, smoothstep(trees - .02, trees + .03, r.y));
        float facing = 1. - abs(dot(view, n));
        float mirror = uMirror + .6 * pow(facing, 3.);
        // Curtains at the sides, a dim room between them.
        float w = vInfo.x;
        float edge = min(vAt.x, w - vAt.x);
        float curtain = smoothstep(uCurtain + .03, uCurtain - .03, edge / min(w, 1.9)) * step(1., w);
        float folds = .8 + .2 * sin(vAt.x * 62. + sin(vAt.y * 2.) * .7);
        vec3 room = mix(vec3(.055, .06, .062), vec3(.42, .41, .39) * folds, curtain * .8);
        float up = clamp(vAt.y / vInfo.y, 0., 1.);
        vec3 lamp = uWarm * (.62 + .5 * smoothstep(0., .8, up)) * mix(1., .78 * folds, curtain);
        lamp *= .82 + .22 * fract(vInfo.w * 3.7);
        vec3 c = mix(room, sky, mirror * (1. - uGlow * .82));
        c = mix(c, lamp + sky * mirror * .25, uGlow);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
};

// ---------------------------------------------------------------------------------------------
// The project: thin lines of the volume, drawn over the plan.

export const createWire = () => {
  const lines: number[] = [];
  const line = (a: [number, number, number], b: [number, number, number]) => lines.push(...a, ...b);
  const wallTop = 3.23;
  const profile = (x: number) => {
    line([x, 0, 0], [x, wallTop, 0]);
    line([x, 0, WIDTH], [x, wallTop, WIDTH]);
    line([x, wallTop, 0], [x, 5.1, 4]);
    line([x, 5.1, 4], [x, wallTop, WIDTH]);
    line([x, wallTop, 0], [x, wallTop, WIDTH]);
  };
  profile(0);
  profile(LENGTH);
  [0, WIDTH].forEach((z) => line([0, wallTop, z], [ROOF.x1, wallTop, z]));
  // Roof planes.
  const y = (r: number) => roofTop(4 + r);
  ([-1, 1] as const).forEach((side) => {
    const z = 4 + side * ROOF.eave;
    line([ROOF.x0, y(ROOF.eave), z], [ROOF.x1, y(ROOF.eave), z]);
    [ROOF.x0, ROOF.x1].forEach((x) => line([x, ROOF.ridge, 4], [x, y(ROOF.eave), z]));
    for (let i = 1; i < 14; i += 1) {
      const x = ROOF.x0 + ((ROOF.x1 - ROOF.x0) * i) / 14;
      line([x, ROOF.ridge, 4], [x, y(ROOF.eave), z]);
    }
  });
  line([ROOF.x0, ROOF.ridge, 4], [ROOF.x1, ROOF.ridge, 4]);
  // Porch roof.
  line([3.35, y(ROOF.eave), 4 + ROOF.eave], [3.35, y(ROOF.porchEave), 4 + ROOF.porchEave]);
  line([7.65, y(ROOF.eave), 4 + ROOF.eave], [7.65, y(ROOF.porchEave), 4 + ROOF.porchEave]);
  line(
    [3.35, y(ROOF.porchEave), 4 + ROOF.porchEave],
    [7.65, y(ROOF.porchEave), 4 + ROOF.porchEave]
  );
  // Terrace.
  [0, 2.4, 5.6, WIDTH].forEach((z) => line([TERRACE, 0, z], [TERRACE, 2.97, z]));
  line([TERRACE, 3.15, 0], [TERRACE, 3.15, WIDTH]);
  line([TERRACE, 4.24, 2.4], [TERRACE, 4.24, 5.6]);
  [2.4, 5.6].forEach((z) => line([TERRACE, 3.15, z], [TERRACE, 4.24, z]));
  line([TERRACE, 4.24, 4], [TERRACE, 5.1, 4]);
  // Openings.
  const rect = (
    at: (u: number, v: number) => [number, number, number],
    u0: number,
    u1: number,
    v0: number,
    v1: number
  ) => {
    line(at(u0, v0), at(u1, v0));
    line(at(u1, v0), at(u1, v1));
    line(at(u1, v1), at(u0, v1));
    line(at(u0, v1), at(u0, v0));
  };
  const front = (u: number, v: number): [number, number, number] => [LENGTH, v, u];
  rect(front, 0.81, 2.1, 0.19, 2.47);
  rect(front, 2.99, 5.01, 0, 2.47);
  rect(front, 5.9, 7.19, 0.19, 2.47);
  rect(front, 2.96, 5.04, 2.66, 3.99);
  const entrance = (u: number, v: number): [number, number, number] => [u, v, WIDTH];
  rect(entrance, 5.7, 6.6, 0, 2.28);
  rect(entrance, 8.5, 11.5, 0.38, 2.47);
  const back = (u: number, v: number): [number, number, number] => [0, v, u];
  rect(back, 1, 3.01, 0.38, 2.47);
  rect(back, 5, 7.01, 0.38, 2.47);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(lines), 3));
  const uniforms = { uDrawn: { value: 0 }, uLift: { value: 1 } };
  const material = new LineBasicMaterial({ color: '#16382e', transparent: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vRise;\nuniform float uLift;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvRise = position.y;\ntransformed.y *= uLift;'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vRise;\nuniform float uDrawn;'
      )
      .replace(
        '#include <color_fragment>',
        'diffuseColor.a *= smoothstep(0., .8, uDrawn * 6.6 - vRise) * .8;'
      );
  };
  const wire = new LineSegments(geometry, material);
  wire.frustumCulled = false;
  wire.renderOrder = 6;
  return { wire, uniforms };
};

// ---------------------------------------------------------------------------------------------
// Smoke over the chimney of the brick house.

export const createSmoke = (count: number) => {
  const geometry = new BufferGeometry();
  const seed = new Float32Array(count * 2);
  for (let i = 0; i < count; i += 1) seed.set([i / count, Math.random()], i * 2);
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('seed', new BufferAttribute(seed, 2));
  const uniforms = {
    uTime: { value: 0 },
    uSize: { value: 900 },
    uOn: { value: 0 },
    uTint: { value: new Vector3(1, 1, 1) },
  };
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec2 seed;
      uniform float uTime, uSize;
      varying float vLife, vSeed;
      void main() {
        float life = fract(seed.x + uTime * .055);
        vec3 p = vec3(
          life * life * 3.4 + sin(life * 7. + seed.y * 6.) * .22 * life,
          life * 4.6,
          sin(life * 5. + seed.y * 9.) * .3 * life
        );
        vLife = life;
        vSeed = seed.y;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * mix(.35, 2.3, life) / -mv.z;
      }`,
    fragmentShader: /* glsl */ `
      varying float vLife, vSeed;
      uniform float uOn;
      uniform vec3 uTint;
      ${NOISE}
      void main() {
        vec2 q = gl_PointCoord - .5;
        float r = length(q) + (vnoise(q * 5. + vSeed * 30.) - .5) * .16;
        float a = smoothstep(.46, .05, r) * smoothstep(0., .1, vLife) * pow(1. - vLife, 1.5);
        gl_FragColor = vec4(uTint, a * .3 * uOn);
      }`,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 8;
  return { points, uniforms };
};
