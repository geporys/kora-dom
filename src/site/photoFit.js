import { useCallback, useState } from 'react';

// How a house picture fills a frame (the gallery's 3:2 stage or a thumbnail):
// - photos wider than about 8:7 fill it and lose a little at the edges, so landscape
//   photos all have the same height; portrait and square photos sit in the middle,
//   on the beige background;
// - drawings (plans and facades on a plain background) are shown whole, on the colour
//   of their own edges, so the bands around them cannot be seen. If the edges next to
//   the bands are not one colour (a 3D plan with a shadow or a gradient), the bands
//   would show as lines: such a drawing fills the frame instead, when that cuts off
//   no more than a tenth on each side.
// A drawing is recognised by its edges: almost all of them are one colour.
// The pixels can be read because the storage answers with CORS headers.
const SAMPLE = 24;
const EDGE_SAMPLE = 96;
const TOLERANCE = 16;
const PLAIN_SHARE = 0.7;
const PLAIN_LINE = 0.9;
const LANDSCAPE = 1.15;
const MAX_CROP = 0.1;
const known = new Map();

const draw = (img, width, height) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height).data;
};

const pixel = (data, i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];

const median = (colors) =>
  [0, 1, 2].map((k) => colors.map((c) => c[k]).sort((a, b) => a - b)[colors.length >> 1]);

const near = (a, b) => a.every((v, k) => Math.abs(v - b[k]) <= TOLERANCE);

const plainShare = (colors, color) => colors.filter((c) => near(c, color)).length / colors.length;

// The pixels along the edges of the square sample.
const ring = () => {
  const points = [];
  for (let i = 0; i < SAMPLE; i += 1) {
    points.push(i, (SAMPLE - 1) * SAMPLE + i);
    if (i > 0 && i < SAMPLE - 1) points.push(i * SAMPLE, i * SAMPLE + SAMPLE - 1);
  }
  return points;
};

const isDrawing = (img) => {
  const data = draw(img, SAMPLE, SAMPLE);
  const colors = ring().map((p) => pixel(data, p));
  return plainShare(colors, median(colors)) >= PLAIN_SHARE;
};

// The colour of each outer row and column, and whether it is (almost) all that colour.
const edges = (img) => {
  const scale = EDGE_SAMPLE / Math.max(img.naturalWidth, img.naturalHeight);
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const data = draw(img, w, h);
  const side = (colors) => {
    const color = median(colors);
    return { color, plain: plainShare(colors, color) >= PLAIN_LINE };
  };
  const row = (y) => Array.from({ length: w }, (_, x) => pixel(data, y * w + x));
  const column = (x) => Array.from({ length: h }, (_, y) => pixel(data, y * w + x));
  return {
    top: side(row(0)),
    bottom: side(row(h - 1)),
    left: side(column(0)),
    right: side(column(w - 1)),
  };
};

const profile = (img) => {
  const ratio = img.naturalWidth / img.naturalHeight;
  try {
    return { ratio, edges: isDrawing(img) ? edges(img) : null };
  } catch (e) {
    // Pixels are unreadable without CORS: treat the picture as a photo.
    return { ratio, edges: null };
  }
};

const rgb = (a, b) => `rgb(${a.map((v, k) => Math.round((v + b[k]) / 2)).join(', ')})`;

// { fit, background } for a measured picture in a frame of the given width / height.
export const fitFor = (picture, frame) => {
  if (!picture) return null;
  const { ratio, edges: sides } = picture;
  if (!sides) return { fit: ratio >= LANDSCAPE ? 'cover' : 'contain', background: null };
  const wide = ratio > frame;
  const [a, b] = wide ? [sides.top, sides.bottom] : [sides.left, sides.right];
  const seamless = a.plain && b.plain && near(a.color, b.color);
  const crop = (1 - (wide ? frame / ratio : ratio / frame)) / 2;
  if (!seamless && crop <= MAX_CROP) return { fit: 'cover', background: null };
  return { fit: 'contain', background: rgb(a.color, b.color) };
};

const snapshot = () => {
  const pictures = {};
  known.forEach((value, key) => {
    pictures[key] = value;
  });
  return pictures;
};

// Returns the pictures measured so far and a function to call from an image's onLoad.
export const usePictures = () => {
  const [pictures, setPictures] = useState(snapshot);
  const measure = useCallback((src, img) => {
    if (!img || !img.naturalWidth) return;
    if (!known.has(src)) known.set(src, profile(img));
    setPictures((current) => (current[src] ? current : { ...current, [src]: known.get(src) }));
  }, []);
  return [pictures, measure];
};
