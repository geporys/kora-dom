import { useCallback, useState } from 'react';

// How a house picture fills a frame (the gallery's 3:2 stage or a thumbnail):
// - photos wider than about 8:7 fill it and lose a little at the edges, so landscape
//   photos all have the same height; portrait and square photos sit in the middle,
//   on the background of the frame;
// - drawings (plans and facades on a plain background) are shown whole, on the colour
//   of their own edges, so the bands around them cannot be seen. If the edges next to
//   the bands are not one colour (a 3D plan with a shadow or a gradient), the bands
//   would show as lines: such a drawing fills the frame instead, when that cuts off
//   no more than a tenth on each side.
// A drawing is recognised by its edges: almost all of them are one colour.
// An empty white strip under a photo (some came with one) is left outside the frame.
// The pixels can be read because the storage answers with CORS headers.
const SAMPLE = 24;
const EDGE_SAMPLE = 96;
const TOLERANCE = 16;
const PLAIN_SHARE = 0.7;
const PLAIN_LINE = 0.9;
const LANDSCAPE = 1.15;
const MAX_CROP = 0.1;
const MIN_STRIP = 0.04;
const WHITE = 235;

type Rgb = number[];
type Side = { color: Rgb; plain: boolean };
type Picture = {
  ratio: number;
  edges: Record<'top' | 'bottom' | 'left' | 'right', Side> | null;
  // Share of the height taken by the white strip.
  strip: number;
};
export type Fit = {
  fit: 'cover' | 'contain';
  background: string | null;
  // How much larger the picture is drawn, from its top edge, to push the strip out.
  zoom?: number;
};
const known = new Map<string, Picture>();

const draw = (img: HTMLImageElement, width: number, height: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height).data;
};

const pixel = (data: Uint8ClampedArray, i: number): Rgb => [
  data[i * 4],
  data[i * 4 + 1],
  data[i * 4 + 2],
];

const median = (colors: Rgb[]): Rgb =>
  [0, 1, 2].map((k) => colors.map((c) => c[k]).sort((a, b) => a - b)[colors.length >> 1]);

const near = (a: Rgb, b: Rgb) => a.every((v, k) => Math.abs(v - b[k]) <= TOLERANCE);

const plainShare = (colors: Rgb[], color: Rgb) =>
  colors.filter((c) => near(c, color)).length / colors.length;

// The pixels along the edges of the square sample.
const ring = () => {
  const points: number[] = [];
  for (let i = 0; i < SAMPLE; i += 1) {
    points.push(i, (SAMPLE - 1) * SAMPLE + i);
    if (i > 0 && i < SAMPLE - 1) points.push(i * SAMPLE, i * SAMPLE + SAMPLE - 1);
  }
  return points;
};

const isDrawing = (img: HTMLImageElement) => {
  const data = draw(img, SAMPLE, SAMPLE);
  const colors = ring().map((p) => pixel(data, p));
  return plainShare(colors, median(colors)) >= PLAIN_SHARE;
};

const sample = (img: HTMLImageElement) => {
  const scale = EDGE_SAMPLE / Math.max(img.naturalWidth, img.naturalHeight);
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  return { data: draw(img, w, h), w, h };
};

// The colour of each outer row and column, and whether it is (almost) all that colour.
const edges = (img: HTMLImageElement) => {
  const { data, w, h } = sample(img);
  const side = (colors: Rgb[]): Side => {
    const color = median(colors);
    return { color, plain: plainShare(colors, color) >= PLAIN_LINE };
  };
  const row = (y: number) => Array.from({ length: w }, (_, x) => pixel(data, y * w + x));
  const column = (x: number) => Array.from({ length: h }, (_, y) => pixel(data, y * w + x));
  return {
    top: side(row(0)),
    bottom: side(row(h - 1)),
    left: side(column(0)),
    right: side(column(w - 1)),
  };
};

const whiteStrip = (img: HTMLImageElement) => {
  const { data, w, h } = sample(img);
  const isWhite = (y: number) => {
    let count = 0;
    for (let x = 0; x < w; x += 1) {
      if (pixel(data, y * w + x).every((v) => v >= WHITE)) count += 1;
    }
    return count >= w * PLAIN_LINE;
  };
  let rows = 0;
  while (rows < h && isWhite(h - rows - 1)) rows += 1;
  // One row more: the border between the photo and the strip is blurred in the sample.
  const share = (rows + 1) / h;
  return rows / h >= MIN_STRIP && share < 0.5 ? share : 0;
};

const profile = (img: HTMLImageElement): Picture => {
  const ratio = img.naturalWidth / img.naturalHeight;
  try {
    return isDrawing(img)
      ? { ratio, edges: edges(img), strip: 0 }
      : { ratio, edges: null, strip: whiteStrip(img) };
  } catch {
    // Pixels are unreadable without CORS: treat the picture as a photo.
    return { ratio, edges: null, strip: 0 };
  }
};

const rgb = (a: Rgb, b: Rgb) => `rgb(${a.map((v, k) => Math.round((v + b[k]) / 2)).join(', ')})`;

// { fit, background } for a measured picture in a frame of the given width / height.
export const fitFor = (picture: Picture | undefined, frame: number): Fit | null => {
  if (!picture) return null;
  const { ratio, edges: sides, strip } = picture;
  if (strip) {
    const content = 1 - strip;
    const zoom = Math.max(1, ratio < frame ? ratio / (content * frame) : 1 / content);
    return { fit: 'cover', background: null, zoom };
  }
  if (!sides) return { fit: ratio >= LANDSCAPE ? 'cover' : 'contain', background: null };
  const wide = ratio > frame;
  const [a, b] = wide ? [sides.top, sides.bottom] : [sides.left, sides.right];
  const seamless = a.plain && b.plain && near(a.color, b.color);
  const crop = (1 - (wide ? frame / ratio : ratio / frame)) / 2;
  if (!seamless && crop <= MAX_CROP) return { fit: 'cover', background: null };
  return { fit: 'contain', background: rgb(a.color, b.color) };
};

const snapshot = (): Record<string, Picture> => Object.fromEntries(known);

// Returns the pictures measured so far and a function to call from an image's onLoad.
export const usePictures = () => {
  const [pictures, setPictures] = useState(snapshot);
  const measure = useCallback((src: string, img: HTMLImageElement | null) => {
    if (!img || !img.naturalWidth) return;
    if (!known.has(src)) known.set(src, profile(img));
    setPictures((current) => {
      const picture = known.get(src);
      return !picture || current[src] ? current : { ...current, [src]: picture };
    });
  }, []);
  return [pictures, measure] as const;
};
