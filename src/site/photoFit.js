import { useCallback, useState } from 'react';

// How a house picture fills the gallery frame:
// - landscape photos fill it (cropped a little), so they all have the same height;
// - portrait and square photos sit in the middle, on the beige background;
// - drawings (plans and facades on a plain white or black background) are never
//   cropped and sit on their own background colour, so the frame looks seamless.
// A drawing is recognised by its edges: almost all of them are one colour.
// The pixels can be read because the storage answers with CORS headers.
const SAMPLE = 24;
const TOLERANCE = 16;
const PLAIN_SHARE = 0.7;
const known = new Map();

const edgePixels = () => {
  const points = [];
  for (let i = 0; i < SAMPLE; i += 1) {
    points.push(i, (SAMPLE - 1) * SAMPLE + i);
    if (i > 0 && i < SAMPLE - 1) points.push(i * SAMPLE, i * SAMPLE + SAMPLE - 1);
  }
  return points;
};

const plainBackground = (img) => {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = SAMPLE;
    canvas.height = SAMPLE;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, SAMPLE, SAMPLE);
    const data = ctx.getImageData(0, 0, SAMPLE, SAMPLE).data;
    const colors = edgePixels().map((p) => [data[p * 4], data[p * 4 + 1], data[p * 4 + 2]]);
    const median = [0, 1, 2].map(
      (k) => colors.map((c) => c[k]).sort((a, b) => a - b)[colors.length >> 1]
    );
    const plain = colors.filter((c) => c.every((v, k) => Math.abs(v - median[k]) <= TOLERANCE));
    return plain.length / colors.length >= PLAIN_SHARE ? `rgb(${median.join(', ')})` : null;
  } catch (e) {
    // Pixels are unreadable without CORS: treat the picture as a photo.
    return null;
  }
};

const analyse = (img) => {
  const background = plainBackground(img);
  if (background) return { fit: 'contain', background };
  const landscape = img.naturalWidth / img.naturalHeight >= 1.15;
  return { fit: landscape ? 'cover' : 'contain', background: null };
};

const snapshot = () => {
  const fits = {};
  known.forEach((value, key) => {
    fits[key] = value;
  });
  return fits;
};

// Returns the fits measured so far and a function to call from an image's onLoad.
export const usePhotoFits = () => {
  const [fits, setFits] = useState(snapshot);
  const measure = useCallback((src, img) => {
    if (!img || !img.naturalWidth) return;
    if (!known.has(src)) known.set(src, analyse(img));
    setFits((current) => (current[src] ? current : { ...current, [src]: known.get(src) }));
  }, []);
  return [fits, measure];
};
