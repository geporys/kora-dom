import { CanvasTexture, Color, Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace } from 'three';
import { NOISE } from './noise.glsl';

// The real plan of БП-90 drawn on the slab, 1 unit = 1 m, origin at the corner of the axes.

const INK = '#16382e';
const PAD = { left: 2.2, top: 1.4, right: 1.2, bottom: 2.6 };
const SIZE = { w: 15.13 + PAD.left + PAD.right, h: 8.1 + PAD.top + PAD.bottom };

type Ctx = CanvasRenderingContext2D;

const drawPlan = (ctx: Ctx, scale: number) => {
  ctx.setTransform(scale, 0, 0, scale, PAD.left * scale, PAD.top * scale);
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineJoin = 'round';
  const thin = 0.022;
  const line = (x0: number, y0: number, x1: number, y1: number, w = thin) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };
  const box = (x: number, y: number, w: number, h: number, r = 0, lw = thin) => {
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.stroke();
  };
  const T = 0.18;
  // A wall as filled runs between openings.
  const wallX = (y: number, from: number, to: number, holes: [number, number][] = [], t = T) => {
    let x = from;
    [...holes, [to, to] as [number, number]].forEach(([a, b]) => {
      ctx.fillRect(x, y - t / 2, a - x, t);
      x = b;
    });
  };
  const wallY = (x: number, from: number, to: number, holes: [number, number][] = [], t = T) => {
    let y = from;
    [...holes, [to, to] as [number, number]].forEach(([a, b]) => {
      ctx.fillRect(x - t / 2, y, t, a - y);
      y = b;
    });
  };
  const windowX = (y: number, a: number, b: number) =>
    [-T / 2, -0.03, 0.03, T / 2].forEach((d) => line(a, y + d, b, y + d));
  const windowY = (x: number, a: number, b: number) =>
    [-T / 2, -0.03, 0.03, T / 2].forEach((d) => line(x + d, a, x + d, b));
  // Door: the leaf and the arc it opens through.
  const door = (hx: number, hy: number, w: number, open: number, closed: number) => {
    ctx.lineWidth = thin;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + Math.cos(open) * w, hy + Math.sin(open) * w);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx, hy, w, Math.min(open, closed), Math.max(open, closed));
    ctx.stroke();
  };
  const P = Math.PI;

  // Terrace and porch.
  ctx.globalAlpha = 0.09;
  ctx.fillRect(12.58, -0.09, 2.55, 8.18);
  ctx.fillRect(3.49, 8.09, 4, 1.04);
  ctx.globalAlpha = 1;
  box(12.58, -0.09, 2.55, 8.18);
  box(3.49, 8.09, 4, 1.04);

  // Walls with the ends of the beams at the corners.
  wallX(0, -0.3, 12.81, [
    [6.38, 7.19],
    [8.7, 11.7],
  ]);
  wallX(8, -0.3, 12.81, [
    [5.7, 6.61],
    [8.49, 11.49],
  ]);
  wallY(0, -0.31, 8.32, [
    [1, 3.01],
    [5, 7.01],
  ]);
  wallY(3.49, -0.31, 8.32, [
    [2.7, 3.51],
    [4.5, 5.31],
    [5.91, 6.71],
  ]);
  wallY(7.49, -0.31, 2.74);
  wallY(7.49, 5.31, 8.32);
  wallY(12.49, -0.31, 8.32, [
    [0.81, 2.1],
    [2.99, 5.01],
    [5.91, 7.12],
  ]);
  wallX(4, -0.28, 3.78);
  wallX(2.4, 3.2, 7.81, [[5.1, 5.89]]);
  wallX(5.6, 3.21, 5.39);
  wallX(5.6, 7.19, 7.81);
  wallX(2.41, 12.18, 12.81);
  wallX(5.6, 12.18, 12.81);
  wallY(5.24, 5.6, 7.91, [], 0.12);
  [0.02, 2.4, 5.61, 7.99].forEach((y) => ctx.fillRect(14.89, y - 0.11, 0.24, 0.22));

  windowX(0, 6.38, 7.19);
  windowX(0, 8.7, 11.7);
  windowX(8, 8.49, 11.49);
  windowY(0, 1, 3.01);
  windowY(0, 5, 7.01);
  windowY(12.49, 0.81, 2.1);
  windowY(12.49, 5.91, 7.12);

  door(3.58, 2.7, 0.8, 0, P / 2);
  door(3.58, 5.31, 0.8, 0, -P / 2);
  door(3.58, 5.91, 0.8, 0, P / 2);
  door(5.89, 2.49, 0.79, P / 2, P);
  door(5.7, 8.09, 0.9, P / 2, 0);
  door(12.58, 2.99, 1, 0, P / 2);
  door(12.58, 5.01, 1, 0, -P / 2);

  // Furniture.
  ctx.globalAlpha = 0.75;
  const bed = (y: number, flip: boolean) => {
    box(0.9, flip ? y - 2 : y, 1.83, 2);
    box(0.5, flip ? y - 0.32 : y, 0.4, 0.32);
    box(2.73, flip ? y - 0.32 : y, 0.4, 0.32);
    const p = flip ? y - 0.44 : y + 0.06;
    box(0.97, p, 0.78, 0.38, 0.05);
    box(1.88, p, 0.78, 0.38, 0.05);
    line(0.9, flip ? y - 0.52 : y + 0.52, 2.73, flip ? y - 0.52 : y + 0.52);
  };
  bed(0.18, false);
  bed(7.82, true);
  // Bathroom.
  box(3.6, 0.1, 0.88, 2.2);
  box(3.67, 0.17, 0.74, 2.06, 0.22);
  box(6.85, 0.46, 0.5, 0.62, 0.2);
  box(7.16, 1.54, 0.22, 0.5);
  box(6.62, 1.55, 0.54, 0.48, 0.22);
  // Kitchen.
  ctx.beginPath();
  ctx.moveTo(12.4, 0.68);
  ctx.lineTo(8.48, 0.68);
  ctx.lineTo(8.19, 0.99);
  ctx.lineTo(8.19, 2.3);
  ctx.lineTo(7.58, 2.3);
  ctx.stroke();
  box(9.07, 0.11, 0.55, 0.53);
  [
    [9.21, 0.24],
    [9.48, 0.24],
    [9.21, 0.5],
    [9.48, 0.5],
  ].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 0.09, 0, P * 2);
    ctx.stroke();
  });
  // Dining table.
  box(10.15, 1.66, 1.13, 0.84);
  [
    [10.25, 1.22],
    [10.78, 1.22],
    [10.26, 2.58],
    [10.79, 2.58],
  ].forEach(([x, y]) => box(x, y, 0.38, 0.38, 0.14));
  box(9.72, 1.88, 0.38, 0.38, 0.14);
  box(11.32, 1.9, 0.38, 0.38, 0.14);
  // Sofa, armchair, coffee table, TV.
  box(10.22, 7.06, 2.02, 0.72, 0.06);
  box(11.52, 5.78, 0.72, 2, 0.06);
  [10.36, 10.94].forEach((x) => box(x, 7.06, 0.58, 0.57, 0.05));
  [5.9, 6.48].forEach((y) => box(11.52, y, 0.58, 0.58, 0.05));
  box(10.56, 5.92, 0.77, 0.84);
  ctx.save();
  ctx.translate(9.75, 5.27);
  ctx.rotate(-0.5);
  box(-0.43, -0.42, 0.86, 0.84, 0.08);
  box(-0.3, -0.24, 0.6, 0.62, 0.05);
  ctx.restore();
  box(7.58, 5.7, 0.49, 2.2);
  box(7.8, 6.15, 0.06, 1.32);
  ctx.globalAlpha = 1;

  // Room names.
  const label = (x: number, y: number, name: string, area: string) => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 0.27px Manrope, sans-serif';
    ctx.fillText(name, x, y);
    ctx.font = '400 0.27px Manrope, sans-serif';
    ctx.fillText(area, x, y + 0.36);
  };
  label(1.75, 2.86, 'Спальня', '12,5\u00a0м²');
  label(1.75, 4.6, 'Спальня', '12,5\u00a0м²');
  label(5.62, 0.86, 'Санузел', '8,4\u00a0м²');
  label(6.35, 4.0, 'Холл', '12,8\u00a0м²');
  label(9.9, 3.6, 'Кухня-гостиная', '40\u00a0м²');
  label(6.38, 6.3, 'Прихожая', '5,4\u00a0м²');
  label(4.37, 6.86, 'Гардероб', '3,5\u00a0м²');
  label(13.8, 3.86, 'Терраса', '20,8\u00a0м²');

  // Dimensions.
  const tick = (x: number, y: number) => {
    line(x - 0.12, y + 0.12, x + 0.12, y - 0.12, 0.03);
  };
  const dimX = (y: number, a: number, b: number, text: string, from: number) => {
    line(a, y, b, y);
    line(a, from, a, y + 0.14);
    line(b, from, b, y + 0.14);
    tick(a, y);
    tick(b, y);
    ctx.font = '600 0.3px Manrope, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, (a + b) / 2, y - 0.12);
  };
  dimX(9.8, 0, 3.49, '3\u00a0490', 8.5);
  dimX(9.8, 3.49, 7.49, '4\u00a0000', 9.3);
  dimX(9.8, 7.49, 12.49, '5\u00a0000', 8.5);
  dimX(9.8, 12.49, 15.01, '2\u00a0520', 8.5);
  dimX(10.45, 0, 15.01, '15\u00a0000', 9.8);
  const dimY = (x: number, a: number, b: number, text: string) => {
    line(x, a, x, b);
    line(-0.45, a, x - 0.14, a);
    line(-0.45, b, x - 0.14, b);
    tick(x, a);
    tick(x, b);
    ctx.save();
    ctx.translate(x - 0.12, (a + b) / 2);
    ctx.rotate(-P / 2);
    ctx.textAlign = 'center';
    ctx.font = '600 0.3px Manrope, sans-serif';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };
  dimY(-0.95, 0, 4, '4\u00a0000');
  dimY(-0.95, 4, 8, '4\u00a0000');
  dimY(-1.6, 0, 8, '8\u00a0000');
};

export const createPlan = (rich: boolean) => {
  const canvas = document.createElement('canvas');
  const scale = rich ? 210 : 130;
  canvas.width = Math.round(SIZE.w * scale);
  canvas.height = Math.round(SIZE.h * scale);
  const ctx = canvas.getContext('2d') as Ctx;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const draw = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawPlan(ctx, scale);
    texture.needsUpdate = true;
  };
  draw();
  // The labels need the site's font; draw again when it is there.
  if (document.fonts) {
    Promise.all([
      document.fonts.load('600 20px Manrope', 'Спальня 12'),
      document.fonts.load('400 20px Manrope', 'Спальня 12'),
    ]).then(draw, () => {});
  }
  const uniforms = {
    uMap: { value: texture },
    uDrawn: { value: 0 },
    uInk: { value: new Color(INK) },
  };
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D uMap;
      uniform float uDrawn;
      uniform vec3 uInk;
      ${NOISE}
      void main() {
        float a = texture2D(uMap, vUv).a;
        // Drawn from left to right with a loose edge.
        float edge = vUv.x * .8 + (1. - vUv.y) * .2 + (vnoise(vUv * 14.) - .5) * .06;
        a *= smoothstep(edge - .02, edge + .05, uDrawn * 1.12);
        if (a < .004) discard;
        gl_FragColor = vec4(uInk, a);
        #include <colorspace_fragment>
      }`,
  });
  const geometry = new PlaneGeometry(SIZE.w, SIZE.h);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(SIZE.w / 2 - PAD.left, 0, SIZE.h / 2 - PAD.top);
  const mesh = new Mesh(geometry, material);
  mesh.renderOrder = 5;
  return { mesh, uniforms };
};
