import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshDepthMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector2,
  Vector3,
} from 'three';
import { NOISE } from './noise.glsl';

// Spruces, as on the logo. One tree is a trunk and tiers of drooping branches; the forest is
// instances of a few of them.

const seeded = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// A tree 10 m high.
const spruce = (seed: number, tiers: number, density: number) => {
  const random = seeded(seed);
  const position: number[] = [];
  const normal: number[] = [];
  // How much snow lies on a vertex, and how deep inside the crown it is.
  const cover: number[] = [];
  const push = (p: Vector3, n: Vector3, snow: number, depth: number) => {
    position.push(p.x, p.y, p.z);
    normal.push(n.x, n.y, n.z);
    cover.push(snow, depth);
  };
  const H = 10;
  // Trunk.
  const sides = 6;
  for (let i = 0; i < sides; i += 1) {
    const a = (i / sides) * Math.PI * 2;
    const b = ((i + 1) / sides) * Math.PI * 2;
    const at = (angle: number, r: number, y: number) =>
      new Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
    const n = (angle: number) => new Vector3(Math.cos(angle), 0, Math.sin(angle));
    const [p0, p1, p2] = [at(a, 0.17, -0.3), at(b, 0.17, -0.3), new Vector3(0, H * 0.8, 0)];
    push(p0, n(a), -1, 1);
    push(p2, n(a), -1, 1);
    push(p1, n(b), -1, 1);
  }
  const up = new Vector3(0, 1, 0);
  for (let t = 0; t < tiers; t += 1) {
    const k = t / (tiers - 1);
    const y = mix(0.95, H - 0.5, Math.pow(k, 0.8));
    const reach = mix(2.15, 0.24, Math.pow(k, 0.8)) * mix(0.9, 1.08, random());
    const count = Math.max(5, Math.round(mix(density, 5, k * 0.8)));
    const turn = random() * Math.PI * 2;
    for (let i = 0; i < count; i += 1) {
      const angle = turn + ((i + (random() - 0.5) * 0.7) / count) * Math.PI * 2;
      const r = reach * mix(0.74, 1.12, random());
      const lift = mix(0.1, 0.34, k) * r;
      const drop = mix(0.62, 0.3, k) * r * mix(0.8, 1.25, random());
      const dir = new Vector3(Math.cos(angle), 0, Math.sin(angle));
      const side = new Vector3(-dir.z, 0, dir.x);
      const wide = ((Math.PI * 2 * r) / count) * mix(0.62, 0.8, random());
      const y0 = y + (random() - 0.5) * 0.12;
      const at = (along: number, across: number, sag: number) =>
        new Vector3()
          .addScaledVector(dir, r * along)
          .addScaledVector(side, wide * across)
          .addScaledVector(
            up,
            y0 + lift * (1 - along) - drop * along * along - sag * wide * Math.abs(across)
          );
      const root = at(0.02, 0, 0);
      const midC = at(0.55, 0, 0);
      const midL = at(0.46, -0.62, 0.62);
      const midR = at(0.46, 0.62, 0.62);
      const tip = at(1, 0, 0);
      const endL = at(0.84, -0.42, 0.55);
      const endR = at(0.84, 0.42, 0.55);
      const top = new Vector3().copy(dir).multiplyScalar(0.55).addScaledVector(up, 0.9).normalize();
      const left = new Vector3().copy(top).addScaledVector(side, -0.65).normalize();
      const right = new Vector3().copy(top).addScaledVector(side, 0.65).normalize();
      const load = mix(0.55, 1, random());
      const tri = (
        a: [Vector3, Vector3, number, number],
        b: [Vector3, Vector3, number, number],
        c: [Vector3, Vector3, number, number]
      ) => {
        push(...a);
        push(...b);
        push(...c);
      };
      const R: [Vector3, Vector3, number, number] = [root, top, 0.1, 1];
      const C: [Vector3, Vector3, number, number] = [midC, top, load, 0.35];
      const L: [Vector3, Vector3, number, number] = [midL, left, load * 0.25, 0.5];
      const Q: [Vector3, Vector3, number, number] = [midR, right, load * 0.25, 0.5];
      const T: [Vector3, Vector3, number, number] = [tip, top, load * 0.8, 0];
      const EL: [Vector3, Vector3, number, number] = [endL, left, load * 0.2, 0.08];
      const ER: [Vector3, Vector3, number, number] = [endR, right, load * 0.2, 0.08];
      tri(R, C, L);
      tri(R, Q, C);
      tri(L, C, EL);
      tri(C, T, EL);
      tri(C, Q, ER);
      tri(C, ER, T);
    }
  }
  // The leader.
  const tipY = H;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2;
    const b = ((i + 1) / 4) * Math.PI * 2;
    const n = new Vector3(Math.cos(a), 0.5, Math.sin(a)).normalize();
    push(new Vector3(Math.cos(a) * 0.1, H - 0.75, Math.sin(a) * 0.1), n, 0.2, 0.2);
    push(new Vector3(0, tipY, 0), n, 0.5, 0);
    push(new Vector3(Math.cos(b) * 0.1, H - 0.75, Math.sin(b) * 0.1), n, 0.2, 0.2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute('cover', new BufferAttribute(new Float32Array(cover), 2));
  return geometry;
};

export const makeTreeUniforms = () => ({
  uSnowOn: { value: 1 },
  uDark: { value: new Color('#14291f') },
  uTip: { value: new Color('#3d6a4c') },
  uSnowColor: { value: new Color('#f4f8fb') },
  // Trees between the camera and the house sink into the snow.
  uEye: { value: new Vector2(0, 1) },
  uEyeDist: { value: 30 },
  uTime: { value: 0 },
});
export type TreeUniforms = ReturnType<typeof makeTreeUniforms>;

const SINK = /* glsl */ `
uniform vec2 uEye;
uniform float uEyeDist, uTime;
attribute vec2 iTree;
float treeScale() {
  vec2 at = vec2(instanceMatrix[3].x, instanceMatrix[3].z);
  float along = dot(at, uEye);
  float across = abs(dot(at, vec2(-uEye.y, uEye.x)));
  // A cone from the camera to the house, a little wider than the house.
  float clear = mix(12.5, 3., clamp((along - 8.) / max(1., uEyeDist - 8.), 0., 1.));
  float hidden = smoothstep(clear + 3.5, clear, across) * smoothstep(5., 9., along);
  return 1. - hidden;
}
vec3 sway(vec3 p) {
  float k = p.y * p.y * .00035;
  p.x += sin(uTime * .8 + iTree.y * 40.) * k;
  p.z += cos(uTime * .63 + iTree.y * 31.) * k;
  return p;
}
`;

export type TreeSpot = { x: number; z: number; height: number };

const makeMaterial = (uniforms: TreeUniforms) => {
  const material = new MeshStandardMaterial({ roughness: 0.95, metalness: 0, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec2 cover;\nvarying vec3 vCover;\nvarying vec3 vTree;\n${SINK}`
      )
      .replace(
        '#include <begin_vertex>',
        `vCover = vec3(cover, iTree.x);\nvTree = position + iTree.y * 17.;\nvec3 transformed = sway(position) * treeScale();`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${NOISE}\nvarying vec3 vCover;\nvarying vec3 vTree;\nuniform float uSnowOn;\nuniform vec3 uDark, uTip, uSnowColor;`
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        {
          float fine = vnoise(vTree.xz * 7. + vTree.y * 5.);
          vec3 needles = mix(uTip, uDark, clamp(vCover.y * 1.15 + (fine - .5) * .7, 0., 1.)) * vCover.z;
          if (vCover.x < -.5) needles = vec3(.09, .065, .05);
          float snow = smoothstep(.34, .62, vCover.x + (fine - .5) * .55) * uSnowOn;
          diffuseColor.rgb = mix(needles, uSnowColor, snow * .93);
        }`
      )
      // Both sides of a branch are lit as its top side.
      .replace(
        '#include <normal_fragment_begin>',
        'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;'
      )
      .replace(
        '#include <aomap_fragment>',
        `float inside = mix(1., .38, clamp(vCover.y, 0., 1.));\nreflectedLight.indirectDiffuse *= inside;\nreflectedLight.directDiffuse *= mix(1., inside, .6);`
      );
  };
  material.customProgramCacheKey = () => 'trees';
  return material;
};

const makeDepth = (uniforms: TreeUniforms) => {
  const depth = new MeshDepthMaterial({ side: DoubleSide });
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${SINK}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = sway(position) * treeScale();');
  };
  depth.customProgramCacheKey = () => 'trees-depth';
  return depth;
};

const forest = (
  uniforms: TreeUniforms,
  geometry: BufferGeometry,
  spots: TreeSpot[],
  seed: number,
  shadow: boolean
) => {
  const random = seeded(seed);
  const material = makeMaterial(uniforms);
  const own = geometry.clone();
  const tree = new Float32Array(spots.length * 2);
  spots.forEach((_, i) => tree.set([mix(0.72, 1.18, random()), random()], i * 2));
  own.setAttribute('iTree', new InstancedBufferAttribute(tree, 2));
  const mesh = new InstancedMesh(own, material, spots.length);
  const matrix = new Matrix4();
  const turn = new Quaternion();
  spots.forEach((spot, i) => {
    const s = spot.height / 10;
    const w = s * mix(0.84, 1.12, random());
    turn.setFromAxisAngle(new Vector3(0, 1, 0), random() * Math.PI * 2);
    matrix.compose(new Vector3(spot.x, -0.05, spot.z), turn, new Vector3(w, s, w));
    mesh.setMatrixAt(i, matrix);
  });
  mesh.frustumCulled = false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  if (shadow) mesh.customDepthMaterial = makeDepth(uniforms);
  return mesh;
};

// Trees around the house: a few close ones that throw shadows, then a dense belt that fades into
// the mist. `glade` keeps one side open: the page shows stacks of timber there.
export const createForest = (uniforms: TreeUniforms, rich: boolean, glade = true) => {
  const random = seeded(90125);
  const near: TreeSpot[] = [];
  const far: TreeSpot[] = [];
  // Hand-placed trees that make the picture from the usual side.
  const placed: [number, number, number][] = [
    [-13.5, -9, 12.5],
    [-16.5, -4, 10],
    [-19, 2.5, 13],
    [-10, -13, 14],
    [-4.5, -14.5, 11.5],
    [2.5, -13.6, 13.4],
    [8.5, -15, 12],
    [13.2, -12.4, 9.4],
    [17.5, -9.8, 12.2],
    [-17.5, 10.5, 8.2],
    [-23, 7, 12],
    [21.5, -4.5, 10.4],
    [24.5, 3, 7.4],
    [-14.2, 1.2, 4.2],
    [16.2, -6.2, 4.6],
  ];
  placed.forEach(([x, z, height]) => near.push({ x, z, height }));
  const clear = (x: number, z: number, list: TreeSpot[], gap: number) =>
    list.every((t) => (t.x - x) ** 2 + (t.z - z) ** 2 > gap * gap);
  for (let tries = 0; tries < 900 && near.length < (rich ? 46 : 30); tries += 1) {
    const a = random() * Math.PI * 2;
    const r = mix(19, 34, Math.sqrt(random()));
    const x = Math.cos(a) * r * 1.05;
    const z = Math.sin(a) * r;
    // Keep the stacks and the view of them open.
    if (glade && x > -6 && x < 22 && z > 4 && z < 24) continue;
    if (clear(x, z, near, 3.4)) near.push({ x, z, height: mix(7, 14, random()) });
  }
  const wanted = rich ? 330 : 190;
  for (let tries = 0; tries < 6000 && far.length < wanted; tries += 1) {
    const a = random() * Math.PI * 2;
    const r = mix(36, 78, Math.pow(random(), 0.8));
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (clear(x, z, far, 2.6)) far.push({ x, z, height: mix(9, 17, random()) });
  }
  const detail = rich ? 17 : 13;
  const half = Math.ceil(near.length / 2);
  return [
    forest(uniforms, spruce(11, detail, rich ? 13 : 11), near.slice(0, half), 5, true),
    forest(uniforms, spruce(29, detail + 2, rich ? 12 : 10), near.slice(half), 7, true),
    forest(uniforms, spruce(53, rich ? 15 : 12, 7), far, 9, false),
  ];
};
