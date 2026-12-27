import {
  BufferAttribute,
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshDepthMaterial,
  MeshStandardMaterial,
  type IUniform,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { NOISE } from './noise.glsl';
import type { Part } from './house';

// Parts of the house are instances of one box. Where a part is, and whether it can be seen, is
// worked out in the vertex shader from a few numbers, so thousands of parts move at no cost.

export type Uniforms = Record<string, IUniform>;

// Shared by every mesh of the house.
export const makeHouseUniforms = () => ({
  // 0…1: how much of the house is built.
  uBuild: { value: 1 },
  // The share of the build one part takes.
  uSpan: { value: 0.12 },
  // 1: parts drop in from above; 0: timber comes from the stacks.
  uDrop: { value: 1 },
  // 0…1: how much of the stacks is there.
  uStock: { value: 0 },
  // How dark it is under the roof: 1 when the roof is on.
  uRoofOn: { value: 1 },
  uPal: { value: Array.from({ length: 7 }, () => new Color(1, 1, 1)) },
  uGlow: { value: 0 },
});
export type HouseUniforms = ReturnType<typeof makeHouseUniforms>;

const VERTEX_HEAD = /* glsl */ `
attribute vec3 inset;
attribute vec3 iC;
attribute vec3 iS;
attribute vec4 iFrom;
attribute vec4 iK;
attribute vec4 iD;
attribute vec2 iP;
uniform float uBuild, uSpan, uDrop, uStock;
uniform vec2 uSweep;

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// iK: order, place in a sweep, seed, tilt. iD: cut ends, axis, belongs to the kit.
void partPose(out vec3 p, out vec3 n) {
  vec3 l = position * iS + inset * step(.5, iP.y) * step(iP.y, 2.5);
  float top = step(0., position.y);
  if (iD.z < .5) l.x += top * (position.x < 0. ? iD.x : -iD.y);
  else if (iD.z > 1.5) l.z += top * (position.z < 0. ? iD.x : -iD.y);
  n = normal;

  float t = clamp((uBuild * (1. + uSpan) - iK.x) / uSpan, 0., 1.);
  float kit = iD.w * (1. - uDrop);
  float e = mix(1. - pow(1. - t, 3.), t * t * (3. - 2. * t), kit);

  // Seen: grown on the way down, or lying in a stack.
  float grown = smoothstep(0., .35, t);
  float stocked = clamp((uStock * 1.3 - (1. - iK.x)) / .3, 0., 1.);
  stocked = stocked * stocked * (3. - 2. * stocked);
  float swept = clamp((uSweep.x * 1.4 - iK.y) / .4, 0., 1.);
  swept = uSweep.y > 0. ? swept : 1. - swept;
  float pop = swept * swept * (2.9 - 1.9 * swept);
  vec3 size = vec3(mix(grown, 1., kit) * pop);
  if (kit > 0.) {
    float along = max(stocked, step(.0001, t));
    vec3 axis = vec3(float(iD.z < .5), float(abs(iD.z - 1.) < .5), float(iD.z > 1.5));
    size *= mix(vec3(step(.0005, along)), vec3(along), axis);
  }
  l *= size;

  // Tilt with the roof, lay posts down, turn to the stack.
  float tilt = iK.w * mix(1., smoothstep(.2, 1., t), kit);
  l.yz = turn(-tilt) * l.yz; n.yz = turn(-tilt) * n.yz;
  if (abs(iD.z - 1.) < .5) {
    float lay = 1.5707963 * (1. - e) * kit;
    l.xy = turn(lay) * l.xy; n.xy = turn(lay) * n.xy;
  }
  float yaw = iFrom.w * (1. - e) * kit;
  l.xz = turn(yaw) * l.xz; n.xz = turn(yaw) * n.xz;

  vec3 from = mix(iC + vec3(0., 1.3 + iK.z * 1.1, 0.), iFrom.xyz, kit);
  vec3 c = mix(from, iC, e);
  c.y += kit * sin(3.14159265 * e) * (1.1 + 1.3 * iK.z);
  p = c + l;
}
`;

const VERTEX_VARY = /* glsl */ `
uniform vec3 uPal[7];
varying vec3 vPaint;
varying vec3 vGrain;
varying vec4 vPart;
varying vec3 vHouse;
`;

const FRAGMENT_HEAD = /* glsl */ `
varying vec3 vPaint;
varying vec3 vGrain;
varying vec4 vPart;
varying vec3 vHouse;
uniform float uRoofOn, uGlow;
${NOISE}
// Light that reaches a point under the eaves and close to the ground.
float shelter(vec3 h) {
  float dz = abs(h.z - 4.);
  float gap = 5.2 - .474 * dz - h.y;
  float under = smoothstep(-.1, 1.5, gap);
  float terrace = smoothstep(12.4, 12.6, h.x) * (1. - smoothstep(14.9, 16., h.x));
  under *= 1. - .35 * terrace * smoothstep(5., 3.2, dz);
  return mix(1., mix(.42, 1., under), uRoofOn) * mix(.72, 1., smoothstep(-.1, .7, h.y));
}
`;

const FRAGMENT_COLOR = /* glsl */ `
{
  vec3 tone = vPaint;
  float seed = vPart.x * 61.;
  if (vPart.z > .5 && vPart.z < 1.5) {
    // Timber: long grain on the faces, rings on the ends.
    float a = vGrain.y + vGrain.z * 1.37;
    float f = fwidth(a);
    float fine = mix(vnoise(vec2(vGrain.x * 2.6 + seed, a * 120. + seed)), .5, smoothstep(.003, .012, f));
    float broad = mix(vnoise(vec2(vGrain.x * .6 + seed * 3., a * 17. + seed)), .5, smoothstep(.03, .09, f));
    float face = .82 + .2 * fine + .19 * broad;
    vec2 q = vGrain.yz - (vec2(hash11(seed + 1.), hash11(seed + 5.)) - .5) * .17;
    float r = length(q) + (vnoise(q * 26. + seed) - .5) * .008;
    float w = fwidth(r) * 300.;
    float ring = mix(.5 + .5 * sin(r * 460.), .5, smoothstep(.6, 2.4, w));
    float end = .7 + .34 * smoothstep(.1, .9, ring) - .1 * vnoise(q * 9. + seed);
    tone *= mix(face, end, vPart.w);
  } else if (vPart.z > 1.5 && vPart.z < 2.5) {
    float a = vGrain.y + vGrain.z;
    float f = fwidth(a + vGrain.x);
    tone *= .86 + .28 * mix(vnoise(vec2(vGrain.x * 34. + seed, a * 34.)), .5, smoothstep(.01, .05, f));
  } else if (vPart.z > 2.5) {
    // Shingles: rows down the slope, tabs across it.
    float row = vGrain.x / .145;
    float id = floor(row);
    float across = vHouse.x / .33 + mod(id, 2.) * .5;
    float tab = hash21(vec2(floor(across * 2.), id));
    float edge = smoothstep(.0, .16, fract(row)) * smoothstep(1., .94, fract(row));
    float f = smoothstep(.2, .8, fwidth(row));
    tone *= mix((.8 + .4 * tab) * mix(.72, 1., edge), .93, f);
  }
  diffuseColor.rgb = tone;
}
`;

const patch = (uniforms: Uniforms, shader: WebGLProgramParametersWithUniforms) => {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}${VERTEX_VARY}`)
    .replace(
      '#include <beginnormal_vertex>',
      /* glsl */ `
      vec3 partP, partN;
      partPose(partP, partN);
      vec3 objectNormal = partN;
      vPaint = uPal[int(iP.x + .5)] * (1. + (iK.z - .5) * (iP.y > 1.5 ? .52 : iP.y > .5 ? .2 : .04));
      if (iP.y > 1.5 && iP.y < 2.5) vPaint = mix(vPaint, vPaint * vec3(.62, .66, .74), step(.86, fract(iK.z * 7.7)));
      vec3 lp = position * iS;
      vGrain = iD.z < .5 ? lp : iD.z < 1.5 ? lp.yxz : lp.zxy;
      vec3 an = abs(normal);
      float onEnd = iD.z < .5 ? an.x : iD.z < 1.5 ? an.y : an.z;
      vPart = vec4(iK.z, iP.x, iP.y, step(.7, onEnd));
      vHouse = partP;`
    )
    .replace('#include <begin_vertex>', 'vec3 transformed = partP;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${FRAGMENT_HEAD}`)
    .replace('#include <color_fragment>', FRAGMENT_COLOR)
    .replace(
      '#include <aomap_fragment>',
      /* glsl */ `
      float sheltered = shelter(vHouse);
      reflectedLight.indirectDiffuse *= sheltered;
      reflectedLight.directDiffuse *= mix(1., sheltered, .4);
      reflectedLight.indirectSpecular *= sheltered;`
    );
};

// A box with chamfered edges. Corners are ±0.5 and are scaled by the part's size; the chamfer is
// a separate offset in metres, so it stays the same on every part. Normals run smoothly across
// the chamfer, which makes the edges look rounded.
const boxGeometry = (bevel: number) => {
  const position: number[] = [];
  const normal: number[] = [];
  const inset: number[] = [];
  const index: number[] = [];
  const at = new Map<string, number>();
  const vertex = (corner: number[], axis: number) => {
    const key = `${corner.join()}|${axis}`;
    const known = at.get(key);
    if (known !== undefined) return known;
    const id = position.length / 3;
    position.push(...corner.map((v) => v * 0.5));
    normal.push(...[0, 1, 2].map((k) => (k === axis ? corner[k] : 0)));
    inset.push(...[0, 1, 2].map((k) => (k === axis ? 0 : -corner[k] * bevel)));
    at.set(key, id);
    return id;
  };
  const quad = (a: number, b: number, c: number, d: number, out: number[]) => {
    // Wind the quad so that it faces out.
    const p = (i: number) => [0, 1, 2].map((k) => position[i * 3 + k] + inset[i * 3 + k] * 4);
    const [pa, pb, pc] = [p(a), p(b), p(c)];
    const u = pb.map((v, k) => v - pa[k]);
    const v = pc.map((w, k) => w - pa[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const facing = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0;
    if (facing) index.push(a, b, c, a, c, d);
    else index.push(a, c, b, a, d, c);
  };
  const signs = [-1, 1];
  for (let axis = 0; axis < 3; axis += 1) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
    signs.forEach((s) => {
      const corner = (a: number, b: number) => {
        const c = [0, 0, 0];
        c[axis] = s;
        c[u] = a;
        c[v] = b;
        return vertex(c, axis);
      };
      const out = [0, 0, 0];
      out[axis] = s;
      quad(corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1), out);
    });
  }
  if (bevel > 0) {
    for (let axis = 0; axis < 3; axis += 1) {
      // Edges parallel to `axis`.
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
      signs.forEach((a) =>
        signs.forEach((b) => {
          const corner = (end: number, face: number) => {
            const c = [0, 0, 0];
            c[axis] = end;
            c[u] = a;
            c[v] = b;
            return vertex(c, face);
          };
          const out = [0, 0, 0];
          out[u] = a;
          out[v] = b;
          quad(corner(-1, u), corner(1, u), corner(1, v), corner(-1, v), out);
        })
      );
    }
  }
  return { position, normal, inset, index };
};

const seeded = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

export type Pose = [number, number, number, number];

export type PartsOptions = {
  uniforms: HouseUniforms;
  bevel: number;
  roughness: number;
  // Where the parts lie in the stacks.
  stack?: Map<Part, Pose>;
  // [first, last] order of the whole house, so that several meshes build together.
  range: [number, number];
};

export const partsMesh = (
  parts: Part[],
  { uniforms: shared, bevel, roughness, stack, range }: PartsOptions
) => {
  const box = boxGeometry(bevel);
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(box.position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(box.normal), 3));
  geometry.setAttribute('inset', new BufferAttribute(new Float32Array(box.inset), 3));
  geometry.setIndex(box.index);
  geometry.instanceCount = parts.length;

  const n = parts.length;
  const c = new Float32Array(n * 3);
  const s = new Float32Array(n * 3);
  const from = new Float32Array(n * 4);
  const k = new Float32Array(n * 4);
  const d = new Float32Array(n * 4);
  const p = new Float32Array(n * 2);
  const random = seeded(4711);
  parts.forEach((part, i) => {
    c.set(part.c, i * 3);
    s.set(part.s, i * 3);
    const pose = stack?.get(part);
    from.set(pose || [0, 0, 0, 0], i * 4);
    const sweep = (part.c[0] + part.c[1] * 0.9 + (8 - part.c[2]) * 0.35 + 0.8) / 22;
    k.set(
      [
        (part.order - range[0]) / (range[1] - range[0]),
        Math.min(1, Math.max(0, sweep)),
        random(),
        part.tilt || 0,
      ],
      i * 4
    );
    d.set([part.cut?.[0] || 0, part.cut?.[1] || 0, part.axis, pose ? 1 : 0], i * 4);
    p.set([part.paint, part.pattern], i * 2);
  });
  geometry.setAttribute('iC', new InstancedBufferAttribute(c, 3));
  geometry.setAttribute('iS', new InstancedBufferAttribute(s, 3));
  geometry.setAttribute('iFrom', new InstancedBufferAttribute(from, 4));
  geometry.setAttribute('iK', new InstancedBufferAttribute(k, 4));
  geometry.setAttribute('iD', new InstancedBufferAttribute(d, 4));
  geometry.setAttribute('iP', new InstancedBufferAttribute(p, 2));

  const own = { uSweep: { value: { x: 1, y: 1 } } };
  const uniforms: Uniforms = { ...shared, ...own };
  const material = new MeshStandardMaterial({ roughness, metalness: 0 });
  material.onBeforeCompile = (shader) => patch(uniforms, shader);
  material.customProgramCacheKey = () => 'parts';

  const depth = new MeshDepthMaterial();
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
      .replace(
        '#include <begin_vertex>',
        'vec3 transformed, partN;\npartPose(transformed, partN);'
      );
  };
  depth.customProgramCacheKey = () => 'parts-depth';

  const mesh = new Mesh(geometry, material);
  mesh.customDepthMaterial = depth;
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return { mesh, sweep: own.uSweep.value, count: n };
};

export const orderRange = (...lists: Part[][]): [number, number] => {
  let low = Infinity;
  let high = -Infinity;
  lists.forEach((list) =>
    list.forEach(({ order }) => {
      low = Math.min(low, order);
      high = Math.max(high, order);
    })
  );
  return [low, high];
};

// Lays the kit out in stacks on the ground. The parts needed last go to the bottom, so a stack is
// used up from the top. Short parts share a line of a layer.
export const stackKit = (lists: Part[][], ground: number) => {
  const LONG = 6.05;
  const WIDE = 1.75;
  const STACKS = [
    { x: 12.6, z: 12.2 },
    { x: 12.6, z: 14.7 },
    { x: 12.6, z: 17.2 },
    { x: 5.4, z: 12.2 },
  ];
  const kit = lists
    .flat()
    .filter((part) => part.kit)
    .sort((a, b) => b.order - a.order);
  type Line = { width: number; used: number; at: number };
  type Layer = { lines: Line[]; width: number; height: number; parts: [Part, Line, number][] };
  const layers: Layer[] = [];
  let layer: Layer | null = null;
  kit.forEach((part) => {
    const length = part.s[part.axis];
    const [a, b] = [0, 1, 2].filter((k) => k !== part.axis).map((k) => part.s[k]);
    // Beams lie on their side as in the wall; the height is the vertical size.
    const height = part.axis === 1 ? a : part.s[1];
    const width = part.axis === 1 ? b : part.axis === 0 ? part.s[2] : part.s[0];
    for (;;) {
      if (!layer) {
        layer = { lines: [], width: 0, height: 0, parts: [] };
        layers.push(layer);
      }
      const current: Layer = layer;
      let line = current.lines.find(
        (l) => Math.abs(l.width - width) < 0.02 && l.used + length <= LONG
      );
      if (!line && current.width + width <= WIDE) {
        line = { width, used: 0, at: current.width };
        current.lines.push(line);
        current.width += width + 0.012;
      }
      if (line) {
        current.parts.push([part, line, line.used]);
        line.used += length + 0.03;
        current.height = Math.max(current.height, height);
        break;
      }
      layer = null;
    }
  });
  const poses = new Map<Part, Pose>();
  const heights = STACKS.map(() => ground + 0.14);
  const strips: Strip[] = [];
  layers.forEach((current, i) => {
    const place = i % STACKS.length;
    const { x, z } = STACKS[place];
    const row = Math.floor(i / STACKS.length);
    if (row % 3 === 0) {
      [-0.6, -2.9, -5.3].forEach((dx) =>
        strips.push({
          c: [x + dx, heights[place] + 0.02, z],
          s: [0.09, 0.04, WIDE + 0.1],
          until: Math.max(...current.parts.map(([part]) => part.order)),
        })
      );
      heights[place] += 0.04;
    }
    current.parts.forEach(([part, line, used]) => {
      const length = part.s[part.axis];
      poses.set(part, [
        x - used - length / 2,
        heights[place] + (part.axis === 1 ? part.s[0] : part.s[1]) / 2,
        z - current.width / 2 + line.at + line.width / 2,
        part.axis === 2 ? Math.PI / 2 : 0,
      ]);
    });
    heights[place] += current.height + 0.004;
  });
  return { poses, strips, places: STACKS.map((s, i) => ({ ...s, height: heights[i] })) };
};

// A strip lies between layers until the last part above it is taken.
type Strip = { c: [number, number, number]; s: [number, number, number]; until: number };
