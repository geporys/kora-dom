import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  Vector4,
  type IUniform,
} from 'three';
import { NOISE } from './noise.glsl';

// Sky, ground and falling snow.

const srgb = (color: Color, target: Vector3) => {
  const c = { r: 0, g: 0, b: 0 };
  color.getRGB(c, SRGBColorSpace);
  target.set(c.r, c.g, c.b);
};

// The sky is written as final sRGB values, like three's fog, so the forest fades into it exactly.
export const SKY = /* glsl */ `
uniform vec3 uTop, uMiddle, uHorizon, uSunColor, uSunDir;
uniform float uStars;
vec3 skyColor(vec3 d) {
  float h = max(d.y, 0.);
  vec3 c = mix(uHorizon, uMiddle, smoothstep(.02, .24, h));
  c = mix(c, uTop, smoothstep(.16, .75, h));
  float s = max(dot(d, uSunDir), 0.);
  return c + uSunColor * (pow(s, 6.) * .16 + pow(s, 60.) * .22);
}
`;

// Every scene has its own set of uniforms: the page and an open house card show different days.
export const makeSkyUniforms = () => ({
  uTop: { value: new Vector3() },
  uMiddle: { value: new Vector3() },
  uHorizon: { value: new Vector3() },
  uSunColor: { value: new Vector3() },
  uSunDir: { value: new Vector3(0, 1, 0) },
  uStars: { value: 0 },
});
export type SkyUniforms = ReturnType<typeof makeSkyUniforms>;

export const setSky = (
  uniforms: SkyUniforms,
  { top, middle, horizon, halo }: { top: Color; middle: Color; horizon: Color; halo: Color }
) => {
  srgb(top, uniforms.uTop.value);
  srgb(middle, uniforms.uMiddle.value);
  srgb(horizon, uniforms.uHorizon.value);
  srgb(halo, uniforms.uSunColor.value);
};

export const createSky = (uniforms: SkyUniforms) => {
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      ${NOISE}
      ${SKY}
      void main() {
        vec3 d = normalize(vDir);
        vec3 c = skyColor(d);
        // Thin high clouds by day, stars at night.
        vec2 p = d.xz / (d.y + .22);
        float cloud = smoothstep(.52, .95, fbm(p * vec2(1.1, 2.6) + 3.)) * smoothstep(.03, .3, d.y);
        c = mix(c, mix(c, vec3(1.), .55), cloud * (1. - uStars));
        vec2 g = d.xz / (d.y + .35) * 46.;
        float star = step(.985, hash21(floor(g))) * smoothstep(.4, .0, length(fract(g) - .5));
        c += star * uStars * smoothstep(.08, .4, d.y) * (.35 + .65 * hash21(floor(g) + 9.));
        // Dither, so that the gradient has no bands.
        c += (hash21(gl_FragCoord.xy) - .5) / 255.;
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const sky = new Mesh(new SphereGeometry(1, 32, 20), material);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  return sky;
};

// ---------------------------------------------------------------------------------------------

export const makeGroundUniforms = () => ({
  uGround: { value: new Color('#f3f7fa') },
  uGroundDark: { value: new Color('#dfe9f0') },
  uSparkle: { value: 1 },
  uHouseOn: { value: 1 },
  uStockOn: { value: 0 },
  uGlowOn: { value: 0 },
  uGlowColor: { value: new Color('#ffb15e') },
  // Where the house stands: the middle of the slab, half sizes.
  uSlab: { value: new Vector4(0, 0, 7.8, 4.1) },
  uGrass: { value: 0 },
});
export type GroundUniforms = ReturnType<typeof makeGroundUniforms>;

// Height of the ground: flat around the house, gentle drifts further out.
const relief = (x: number, z: number) => {
  const r = Math.hypot(x / 1.25, z);
  const k = Math.min(1, Math.max(0, (r - 11) / 26));
  const wave =
    Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.13 - 0.4) * 0.9 +
    Math.sin(x * 0.27 - z * 0.19) * 0.35;
  return k * k * (wave + 0.7) * 1.3;
};

// How the house shades the ground and where light falls on it from the windows. By default this is
// written for БП-90; a scene with another house brings its own code and uniforms.
export type GroundShading = {
  name: string;
  head: string;
  // Gives `shade` (0…1) and `glow` for the point g on the ground.
  body: string;
  uniforms?: Record<string, IUniform>;
};
const HOME: GroundShading = {
  name: 'home',
  head: '',
  body: /* glsl */ `
        float hd = boxDistance(g - uSlab.xy, uSlab.zw);
        float shade = 1. - .5 * uHouseOn * exp(-max(hd, 0.) * .85);
        float glow = 0.;
        glow += pool(g, vec2(2.6, 4.1), vec2(0., 1.), 1.6, 4.4);
        glow += pool(g, vec2(-1.2, 5.), vec2(0., 1.), .7, 2.6) * .8;
        glow += pool(g, vec2(7.9, 0.), vec2(1., 0.), 3.6, 5.2) * 1.1;
        glow += pool(g, vec2(-7.5, -2.), vec2(-1., 0.), 1., 3.6) * .8;
        glow += pool(g, vec2(-7.5, 2.), vec2(-1., 0.), 1., 3.6) * .8;
        glow += pool(g, vec2(2.8, -4.1), vec2(0., -1.), 1.5, 3.4) * .6;`,
};

export const createGround = (uniforms: GroundUniforms, shading: GroundShading = HOME) => {
  const geometry = new PlaneGeometry(320, 320, 150, 150);
  geometry.rotateX(-Math.PI / 2);
  const p = geometry.attributes.position as BufferAttribute;
  for (let i = 0; i < p.count; i += 1) {
    // Denser near the house.
    const u = p.getX(i) / 160;
    const v = p.getZ(i) / 160;
    const x = Math.sign(u) * Math.pow(Math.abs(u), 1.9) * 160;
    const z = Math.sign(v) * Math.pow(Math.abs(v), 1.9) * 160;
    p.setXYZ(i, x, relief(x, z), z);
  }
  geometry.computeVertexNormals();
  const material = new MeshStandardMaterial({ roughness: 0.94, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, shading.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGround;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        varying vec3 vGround;
        uniform vec3 uGround, uGroundDark, uGlowColor;
        uniform float uSparkle, uHouseOn, uStockOn, uGlowOn, uGrass;
        uniform vec4 uSlab;
        ${NOISE}
        float boxDistance(vec2 p, vec2 h) { vec2 q = abs(p) - h; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
        float pool(vec2 p, vec2 at, vec2 dir, float width, float reach) {
          vec2 q = p - at;
          float along = dot(q, dir);
          float across = abs(dot(q, vec2(-dir.y, dir.x)));
          float spread = width + along * .55;
          return smoothstep(-.1, .4, along) * exp(-along * along / (reach * reach)) * smoothstep(spread, spread * .25, across);
        }
        ${shading.head}`
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        vec2 g = vGround.xz;
        {
          float broad = fbm(g * .16);
          float fine = vnoise(g * 5.) * .6 + vnoise(g * 17.) * .4;
          vec3 c = mix(uGroundDark, uGround, smoothstep(.2, .72, broad + (fine - .5) * mix(.12, .5, uGrass)));
          diffuseColor.rgb = c;
        }`
      )
      .replace(
        '#include <aomap_fragment>',
        /* glsl */ `
        ${shading.body}
        // Snow scatters light: brighter in the sun and in the shade than a plain matt surface.
        reflectedLight.directDiffuse *= mix(1.75, 1.05, uGrass);
        reflectedLight.indirectDiffuse *= shade * mix(1.22, 1., uGrass);
        float twinkle = step(.9965, hash21(floor(g * 42.))) * uSparkle * smoothstep(34., 8., vFogDepth);
        reflectedLight.directDiffuse += reflectedLight.directDiffuse * twinkle * .9;
        // Light from the windows.
        totalEmissiveRadiance += uGlowColor * diffuseColor.rgb * glow * uGlowOn;`
      );
  };
  material.customProgramCacheKey = () => `ground-${shading.name}`;
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
};

// ---------------------------------------------------------------------------------------------

export const makeFlakeUniforms = () => ({
  uTime: { value: 0 },
  uCenter: { value: new Vector3() },
  uSize: { value: 1 },
  uAmount: { value: 1 },
  uTint: { value: new Vector3(1, 1, 1) },
});
export type FlakeUniforms = ReturnType<typeof makeFlakeUniforms>;

export const createFlakes = (count: number, uniforms: FlakeUniforms) => {
  const geometry = new BufferGeometry();
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i += 1) seeds[i] = Math.random();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('seed', new BufferAttribute(seeds, 4));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec4 seed;
      uniform float uTime, uSize, uAmount;
      uniform vec3 uCenter;
      varying float vAlpha;
      const vec3 BOX = vec3(46., 20., 46.);
      void main() {
        vec3 p = seed.xyz * BOX;
        p.y -= uTime * mix(.7, 1.5, seed.w);
        p.x += sin(uTime * mix(.25, .7, seed.w) + seed.x * 40.) * .8 + uTime * .25;
        p.z += cos(uTime * mix(.2, .6, seed.y) + seed.z * 40.) * .8;
        p = mod(p - uCenter + BOX * .5, BOX) - BOX * .5 + uCenter;
        vec4 mv = viewMatrix * vec4(p, 1.);
        float d = -mv.z;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(uSize * mix(.03, .075, seed.w) / d, uSize * .012);
        vAlpha = smoothstep(1., 5., d) * smoothstep(38., 20., d) * step(seed.w * .999, uAmount) * smoothstep(0., .8, p.y);
      }`,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      uniform vec3 uTint;
      void main() {
        float r = length(gl_PointCoord - .5);
        gl_FragColor = vec4(uTint, smoothstep(.5, .12, r) * vAlpha * .85);
      }`,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 10;
  return points;
};
