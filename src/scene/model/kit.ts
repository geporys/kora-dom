import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshDepthMaterial,
  MeshStandardMaterial,
} from 'three';
import { NOISE } from '../noise.glsl';
import type { Part } from './part';
import type { Sheet } from './roof';
import { SHADE, SHADED, type ModelUniforms } from './shade';

// Draws the parts of a house: boxes and rods as instances, the roof as one mesh of pieces.

const BOX = /* glsl */ `
attribute vec3 inset;
attribute vec3 iC;
attribute vec3 iS;
attribute vec4 iQ;
attribute vec4 iK;
attribute vec4 iD;
uniform float uBuild, uSpan;

vec3 spin(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }

// iK: order, seed, bevel, grain. iD: cut ends, axis, pattern.
void partPose(out vec3 p, out vec3 n, out vec3 rest) {
  vec3 l = position * iS + inset * iK.z;
  float top = step(0., position.y);
  if (iD.z < .5) l.x += top * (position.x < 0. ? iD.x : -iD.y);
  else if (iD.z > 1.5) l.z += top * (position.z < 0. ? iD.x : -iD.y);
  n = spin(iQ, normal);
  l = spin(iQ, l);
  rest = iC + l;
  float t = clamp((uBuild * (1. + uSpan) - iK.x) / uSpan, 0., 1.);
  float e = 1. - pow(1. - t, 3.);
  p = iC + vec3(0., (1. - e) * (1.2 + iK.y * 1.1), 0.) + l * smoothstep(0., .35, t);
}
`;

const PATTERNS = /* glsl */ `
varying vec3 vPaint, vGrain, vHouse, vHouseN, vRest;
varying vec4 vPart;
varying float vHalf;

float side(float x, float half_, float w) { return smoothstep(half_ - w, half_ + w, min(x, 1. - x)); }

vec3 woodTone(vec3 tone, float seed, float amount) {
  // Long grain on the faces, rings on the ends.
  float a = vGrain.y + vGrain.z * 1.37;
  float f = fwidth(a);
  float fine = mix(vnoise(vec2(vGrain.x * 2.6 + seed, a * 120. + seed)), .5, smoothstep(.003, .012, f));
  float broad = mix(vnoise(vec2(vGrain.x * .6 + seed * 3., a * 17. + seed)), .5, smoothstep(.03, .09, f));
  float face = .82 + .2 * fine + .19 * broad;
  vec2 q = vGrain.yz - (vec2(hash11(seed + 1.), hash11(seed + 5.)) - .5) * .17;
  float r = length(q) + (vnoise(q * 26. + seed) - .5) * .008;
  float ring = mix(.5 + .5 * sin(r * 460.), .5, smoothstep(.6, 2.4, fwidth(r) * 300.));
  float end = .7 + .34 * smoothstep(.1, .9, ring) - .1 * vnoise(q * 9. + seed);
  tone *= mix(1., mix(face, end, vPart.w), amount);
  // The joint with the next board: a thin dark line that stays visible from afar.
  float joint = 1. - smoothstep(.004, .011 + f * .9, vHalf - abs(vGrain.y));
  return tone * (1. - joint * .46 * min(1., .013 / max(f, .001)) * (1. - vPart.w));
}

vec3 brickTone(vec3 tone, vec2 q, float mortar) {
  vec2 scale = vec2(1. / .26, 1. / .0774);
  vec2 b = q * scale;
  vec2 w = fwidth(b);
  float row = floor(b.y + .001);
  b.x += .5 * mod(row, 2.);
  vec2 f = vec2(fract(b.x), fract(b.y + .001));
  float far = smoothstep(.3, .85, max(w.x, w.y));
  float face = mix(side(f.x, .022, w.x * .6) * side(f.y, .085, w.y * .6), .8, far);
  vec2 id = vec2(floor(b.x), row);
  float h = hash21(id + 3.);
  float tint = mix(.88 + .22 * h - .15 * step(.86, hash21(id + 11.)), .97, far);
  float broad = .93 + .14 * vnoise(q * vec2(.7, 1.1) + 5.);
  vec3 brick = tone * tint * broad;
  brick.b *= mix(1. + .12 * (hash21(id + 23.) - .5), 1., far);
  return mix(vec3(.95, .92, .87) * mortar, brick, face);
}

vec3 rubbleTone(vec3 tone, vec2 q) {
  vec2 p = q * vec2(3.1, 4.6);
  float w = max(fwidth(p.x), fwidth(p.y));
  vec2 i = floor(p), f = fract(p);
  float a = 9., b = 9.;
  vec2 id = vec2(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = vec2(hash21(i + g), hash21(i + g + 17.)) * .76 + .12;
    float d = length((g + o - f) * vec2(1., 1.12));
    if (d < a) { b = a; a = d; id = i + g; } else if (d < b) b = d;
  }
  float far = smoothstep(.25, .8, w);
  float stone = mix(smoothstep(.02 - w * .5, .1 + w * .5, b - a), .84, far);
  float tint = mix(.78 + .42 * hash21(id + 5.), 1., far);
  float lift = mix(1.08 - .3 * a, .94, far);
  return tone * mix(.52, tint * lift * (.92 + .16 * vnoise(q * 21.)), stone);
}

vec3 blockTone(vec3 tone, vec2 q, vec2 size, float joint) {
  vec2 b = q / size;
  vec2 w = fwidth(b);
  float row = floor(b.y);
  b.x += .37 * mod(row, 3.) + .2 * hash11(row + 3.);
  vec2 f = fract(b), id = vec2(floor(b.x), row);
  float far = smoothstep(.3, .85, max(w.x, w.y));
  float face = mix(side(f.x, .02, w.x * .6) * side(f.y, .045, w.y * .6), .88, far);
  float tint = mix(.84 + .3 * hash21(id + 7.), 1., far);
  return tone * mix(joint, tint * (.9 + .2 * vnoise(q * vec2(9., 14.) + id)), face);
}
`;

const LEDGE = /* glsl */ `
// Thin slate laid flat: rows of different heights, stones of different lengths.
vec3 ledgeTone(vec3 tone, vec2 q) {
  float w = fwidth(q.y) / .062;
  float v = q.y / .062 + .35 * sin(q.x * 1.7) * .2;
  float row = floor(v);
  float along = q.x / (.17 + .2 * hash11(row + 9.)) + hash11(row) * 7.;
  vec2 id = vec2(floor(along), row);
  float far = smoothstep(.35, 1., w);
  float gap = side(fract(v), .1, w * .6) * side(fract(along), .03, fwidth(q.x) / .25 * .6);
  float tint = .66 + .62 * hash21(id + 31.);
  return tone * mix(mix(.42, tint * (.92 + .16 * vnoise(q * 40.)), gap), .9, far);
}
`;

const FRAGMENT_COLOR = /* glsl */ `
{
  vec3 tone = vPaint;
  float seed = vPart.x * 61.;
  vec3 an = abs(vHouseN);
  // Stone and brick are drawn over the whole wall, whatever pieces it is made of.
  vec2 q = an.y > .7 ? vRest.xz : an.x > an.z ? vRest.zy : vRest.xy;
  if (vPart.z < .5) tone *= .97 + .06 * vnoise(q * 3.);
  else if (vPart.z < 1.5) tone = woodTone(tone, seed, vPart.y);
  else if (vPart.z < 2.5) tone = brickTone(tone, q, vPart.y);
  else if (vPart.z < 3.5) tone = rubbleTone(tone, q);
  else if (vPart.z < 4.5) tone = blockTone(tone, q, vec2(.42, .2), .6);
  else if (vPart.z < 5.5) tone = ledgeTone(tone, q);
  else tone = blockTone(tone, q, vec2(.3, .2), .74);
  diffuseColor.rgb = tone;
}
`;

const seeded = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

// A box with chamfered edges, or a rod along z. Corners are ±0.5 and are scaled by the size of the
// part; the chamfer is a separate offset in metres, so it is the same on every part.
type Shape = { position: number[]; normal: number[]; inset: number[]; index: number[] };

const boxShape = (): Shape => {
  const shape: Shape = { position: [], normal: [], inset: [], index: [] };
  const at = new Map<string, number>();
  const vertex = (corner: number[], axis: number) => {
    const key = `${corner.join()}|${axis}`;
    const known = at.get(key);
    if (known !== undefined) return known;
    const id = shape.position.length / 3;
    shape.position.push(...corner.map((v) => v * 0.5));
    shape.normal.push(...[0, 1, 2].map((k) => (k === axis ? corner[k] : 0)));
    shape.inset.push(...[0, 1, 2].map((k) => (k === axis ? 0 : -corner[k])));
    at.set(key, id);
    return id;
  };
  const quad = (ids: [number, number, number, number], out: number[]) => {
    const p = ids.map((i) =>
      [0, 1, 2].map((k) => shape.position[i * 3 + k] + shape.inset[i * 3 + k] * 0.05)
    );
    const u = p[1].map((v, k) => v - p[0][k]);
    const v = p[2].map((w, k) => w - p[0][k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const [a, b, c, d] = ids;
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0) shape.index.push(a, b, c, a, c, d);
    else shape.index.push(a, c, b, a, d, c);
  };
  const signs = [-1, 1];
  for (let axis = 0; axis < 3; axis += 1) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
    const make = (values: [number, number][]) => {
      const c = [0, 0, 0];
      values.forEach(([k, value]) => (c[k] = value));
      return c;
    };
    signs.forEach((s) => {
      const corner = (a: number, b: number) =>
        vertex(
          make([
            [axis, s],
            [u, a],
            [v, b],
          ]),
          axis
        );
      quad([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], make([[axis, s]]));
    });
    // Chamfers along the edges parallel to `axis`.
    signs.forEach((a) =>
      signs.forEach((b) => {
        const corner = (end: number, face: number) =>
          vertex(
            make([
              [axis, end],
              [u, a],
              [v, b],
            ]),
            face
          );
        quad(
          [corner(-1, u), corner(1, u), corner(1, v), corner(-1, v)],
          make([
            [u, a],
            [v, b],
          ])
        );
      })
    );
  }
  return shape;
};

const rodShape = (sides = 9): Shape => {
  const shape: Shape = { position: [], normal: [], inset: [], index: [] };
  for (let i = 0; i <= sides; i += 1) {
    const a = (i / sides) * Math.PI * 2;
    const [x, y] = [Math.cos(a), Math.sin(a)];
    [-0.5, 0.5].forEach((z) => {
      shape.position.push(x / 2, y / 2, z);
      shape.normal.push(x, y, 0);
      shape.inset.push(0, 0, 0);
    });
    if (i < sides) shape.index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  [-0.5, 0.5].forEach((z) => {
    const base = shape.position.length / 3;
    shape.position.push(0, 0, z);
    shape.normal.push(0, 0, z * 2);
    shape.inset.push(0, 0, 0);
    for (let i = 0; i <= sides; i += 1) {
      const a = (i / sides) * Math.PI * 2;
      shape.position.push(Math.cos(a) / 2, Math.sin(a) / 2, z);
      shape.normal.push(0, 0, z * 2);
      shape.inset.push(0, 0, 0);
      if (i < sides) {
        if (z > 0) shape.index.push(base, base + i + 1, base + i + 2);
        else shape.index.push(base, base + i + 2, base + i + 1);
      }
    }
  });
  return shape;
};

const colors = new Map<string, Color>();
export const colorOf = (name: string) => {
  let color = colors.get(name);
  if (!color) {
    color = new Color(name);
    colors.set(name, color);
  }
  return color;
};

const instances = (
  parts: Part[],
  shape: Shape,
  uniforms: ModelUniforms,
  [first, last]: [number, number],
  seed: number
) => {
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(shape.position, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(shape.normal, 3));
  geometry.setAttribute('inset', new Float32BufferAttribute(shape.inset, 3));
  geometry.setIndex(shape.index);
  const n = parts.length;
  geometry.instanceCount = n;
  const data = {
    iC: new Float32Array(n * 3),
    iS: new Float32Array(n * 3),
    iQ: new Float32Array(n * 4),
    iK: new Float32Array(n * 4),
    iD: new Float32Array(n * 4),
    iColor: new Float32Array(n * 3),
  };
  const random = seeded(seed);
  parts.forEach((part, i) => {
    data.iC.set(part.c, i * 3);
    data.iS.set(part.s, i * 3);
    data.iQ.set(part.turn || [0, 0, 0, 1], i * 4);
    data.iK.set(
      [
        (part.order - first) / (last - first),
        random(),
        Math.min(part.bevel ?? 0.006, Math.min(...part.s) * 0.3),
        part.grain ?? 0,
      ],
      i * 4
    );
    data.iD.set([part.cut?.[0] || 0, part.cut?.[1] || 0, part.axis, part.pattern], i * 4);
    colorOf(part.color).toArray(data.iColor, i * 3);
  });
  Object.entries(data).forEach(([name, array]) =>
    geometry.setAttribute(name, new InstancedBufferAttribute(array, array.length / n))
  );

  const material = new MeshStandardMaterial({ roughness: 0.78, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\n${BOX}\nattribute vec3 iColor;\nvarying vec3 vPaint, vGrain, vHouse, vHouseN, vRest;\nvarying vec4 vPart;\nvarying float vHalf;`
      )
      .replace(
        '#include <beginnormal_vertex>',
        /* glsl */ `
        vec3 partP, partN, partRest;
        partPose(partP, partN, partRest);
        vec3 objectNormal = partN;
        float woody = step(.5, iD.w) * step(iD.w, 1.5);
        vPaint = iColor * (1. + (iK.y - .5) * (woody * .2 * iK.w + .03));
        vec3 lp = position * iS;
        vGrain = iD.z < .5 ? lp : iD.z < 1.5 ? lp.yxz : lp.zyx;
        vHalf = (iD.z < .5 ? iS.y : iD.z < 1.5 ? iS.x : iS.y) * .5;
        vec3 an = abs(normal);
        float onEnd = iD.z < .5 ? an.x : iD.z < 1.5 ? an.y : an.z;
        vPart = vec4(iK.y, iK.w, iD.w, step(.7, onEnd));
        vHouse = partP;
        vHouseN = partN;
        vRest = partRest;`
      )
      .replace('#include <begin_vertex>', 'vec3 transformed = partP;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\n${PATTERNS}\n${LEDGE}\n${SHADE}`)
      .replace('#include <color_fragment>', FRAGMENT_COLOR)
      .replace(
        '#include <aomap_fragment>',
        `vec3 shadeAt = vHouse, shadeN = normalize(vHouseN);\n${SHADED}`
      );
  };
  material.customProgramCacheKey = () => 'model-parts';
  const depth = new MeshDepthMaterial();
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${BOX}`)
      .replace(
        '#include <begin_vertex>',
        'vec3 transformed, partN, partRest;\npartPose(transformed, partN, partRest);'
      );
  };
  depth.customProgramCacheKey = () => 'model-parts-depth';
  const mesh = new Mesh(geometry, material);
  mesh.customDepthMaterial = depth;
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

export const partsMeshes = (parts: Part[], uniforms: ModelUniforms, range: [number, number]) => {
  const boxes = parts.filter((part) => !part.round);
  const rods = parts.filter((part) => part.round);
  const meshes = [instances(boxes, boxShape(), uniforms, range, 4711)];
  if (rods.length) meshes.push(instances(rods, rodShape(), uniforms, range, 77));
  return meshes;
};

// ---------------------------------------------------------------------------------------------

const PIECE = /* glsl */ `
attribute vec3 piece;
attribute vec3 info;
uniform float uBuild, uSpan;
vec3 pieceAt(vec3 at) {
  float t = clamp((uBuild * (1. + uSpan) - info.x) / uSpan, 0., 1.);
  float e = 1. - pow(1. - t, 3.);
  return piece + (at - piece) * smoothstep(0., .35, t) + vec3(0., (1. - e) * (1.2 + info.y * 1.1), 0.);
}
`;

const COVER = /* glsl */ `
varying vec2 vSt;
varying vec3 vCover, vAlong, vHouse, vHouseN;
varying vec2 vKind;

// Colour of the covering, and how its surface leans: x along the eave, y down the slope.
vec3 coverTone(vec3 tone, float kind, vec2 st, float seed, out vec2 lean) {
  lean = vec2(0.);
  vec2 w = fwidth(st);
  if (kind < .5) {
    // Metal tile: waves along the eave, a step at every row.
    float u = st.x / .19, v = st.y / .35;
    float near = 1. - smoothstep(.25, .8, max(w.x / .19, w.y / .35 * .8));
    float row = fract(v);
    float wave = sin(u * 6.2831853);
    lean = vec2(cos(u * 6.2831853) * .62, -.12 + 1.1 * smoothstep(.8, 1., row)) * near;
    float dark = mix(1., (.86 + .14 * smoothstep(-1., .1, wave)) * (1. - .42 * smoothstep(.86, .99, row)), near);
    float rows = 1. - .1 * smoothstep(.7, 1., row) * (1. - smoothstep(.3, 1.1, w.y / .35));
    // Tiles of different tones.
    float mottle = hash21(vec2(floor(u + .75), floor(v) + 3.)) - .5;
    tone *= 1. + mottle * kind * 3.4 * (1. - smoothstep(.4, 1.2, max(w.x / .19, w.y / .35)));
    return tone * dark * rows * mix(.93, 1., near) * (.95 + .1 * vnoise(st * vec2(.5, .8) + seed));
  }
  if (kind < 1.5) {
    // Shingles: rows down the slope, tabs across it.
    float row = st.y / .145;
    float id = floor(row);
    float across = st.x / .33 + mod(id, 2.) * .5;
    float tab = hash21(vec2(floor(across * 2.), id));
    float edge = smoothstep(.0, .16, fract(row)) * smoothstep(1., .94, fract(row));
    float far = smoothstep(.2, .8, w.y / .145);
    return tone * mix((.8 + .4 * tab) * mix(.72, 1., edge), .93, far) * (.95 + .1 * vnoise(st * .7 + seed));
  }
  if (kind < 2.5) {
    // Standing seams.
    float u = fract(st.x / .48);
    float f = w.x / .48;
    float near = 1. - smoothstep(.12, .4, f);
    float seam = 1. - smoothstep(.02, .03 + f, min(u, 1. - u));
    lean.x = sign(u - .5) * seam * 1.4 * near;
    return tone * mix(.96, 1. - .3 * seam, near);
  }
  if (kind < 3.5) {
    // Boards of the soffit.
    float u = st.y / .14;
    float f = fwidth(u);
    float gap = smoothstep(.05, .09 + f, min(fract(u), 1. - fract(u)));
    float board = hash11(floor(u) + seed * 7.);
    return tone * mix(.9 + .14 * board, .97, smoothstep(.3, 1., f)) * mix(1., mix(.55, 1., gap), 1. - smoothstep(.3, .9, f));
  }
  return tone * .55;
}
`;

export const roofMesh = (
  sheet: Sheet,
  uniforms: ModelUniforms,
  [first, last]: [number, number]
) => {
  const geometry = new BufferGeometry();
  const set = (name: string, list: number[], size: number) =>
    geometry.setAttribute(name, new Float32BufferAttribute(list, size));
  set('position', sheet.position, 3);
  set('normal', sheet.normal, 3);
  set('st', sheet.st, 2);
  set('along', sheet.along, 3);
  set('piece', sheet.piece, 3);
  set('tone', sheet.color, 3);
  const info = Float32Array.from(sheet.info);
  for (let i = 0; i < info.length; i += 3) info[i] = (info[i] - first) / (last - first);
  geometry.setAttribute('info', new BufferAttribute(info, 3));
  geometry.setIndex(sheet.index);

  const material = new MeshStandardMaterial({ roughness: 0.8, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\n${PIECE}\nattribute vec2 st;\nattribute vec3 along, tone;\nvarying vec2 vSt;\nvarying vec3 vCover, vAlong, vHouse, vHouseN;\nvarying vec2 vKind;`
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        vec3 transformed = pieceAt(position);
        vSt = st;
        vCover = tone;
        vAlong = normalMatrix * along;
        vHouse = transformed;
        vHouseN = normal;
        vKind = info.yz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\n${COVER}\n${SHADE}`)
      .replace(
        '#include <color_fragment>',
        'vec2 lean;\ndiffuseColor.rgb = coverTone(vCover, vKind.y, vSt, vKind.x * 9., lean);'
      )
      // A rough roof does not turn white against the sun.
      .replace(
        '#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\nmaterial.specularF90 = .22;'
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `
        #include <normal_fragment_maps>
        {
          vec3 along = normalize(vAlong);
          vec3 down = normalize(cross(normal, along));
          normal = normalize(normal - along * lean.x + down * lean.y);
        }`
      )
      .replace(
        '#include <aomap_fragment>',
        `vec3 shadeAt = vHouse, shadeN = normalize(vHouseN);\n${SHADED}`
      );
  };
  material.customProgramCacheKey = () => 'model-roof';
  const depth = new MeshDepthMaterial();
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${PIECE}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = pieceAt(position);');
  };
  depth.customProgramCacheKey = () => 'model-roof-depth';
  const mesh = new Mesh(geometry, material);
  mesh.customDepthMaterial = depth;
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};
