// Small copies of the catalogue pictures, so the page does not load megabytes of originals:
//   npm run photos                 # from the live list of houses
//   npm run photos -- new.json     # from a local list, before it is published
// photos/cover: first pictures and plans for the cards; photos/thumb: strips in a house card.
// A picture without a copy is shown from the original, so new houses work before this is run.
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import sharp from 'sharp';

const ROOT = 'https://storage.yandexcloud.net/for-projects/kora-dom/';
const OUT = new URL('../public/photos/', import.meta.url);
const list = process.argv[2];
const homes = list
  ? JSON.parse(await readFile(list, 'utf8'))
  : await (await fetch(`${ROOT}home.json`)).json();
const plans = JSON.parse(await readFile(new URL('../src/content/plans.json', import.meta.url)));

const jobs = new Map();
const want = (url, kind) => {
  if (!url?.startsWith(ROOT)) return;
  const file = `${kind}/${url
    .slice(ROOT.length)
    .replaceAll('/', '_')
    .replace(/\.\w+$/, '')}.webp`;
  jobs.set(url, [...(jobs.get(url) || []), { kind, file }]);
};
homes.forEach((home) => {
  want(home.imgs[0], 'cover');
  (home.plans || (plans[home.title] || []).map((p) => ROOT + p))
    .slice(0, 1)
    .forEach((url) => want(url, 'cover'));
  home.imgs.forEach((url) => want(url, 'thumb'));
});

// Without the empty white strip that some photos have at the bottom. A drawing on white, which
// is white at the top as well, stays as it is.
const picture = async (source) => {
  const image = sharp(await sharp(source).rotate().flatten({ background: '#ffffff' }).toBuffer());
  const [w, h] = [8, 100];
  const data = await image.clone().resize(w, h, { fit: 'fill' }).removeAlpha().raw().toBuffer();
  const white = (y) => data.subarray(y * w * 3, (y + 1) * w * 3).every((v) => v > 244);
  let rows = 0;
  while (rows < h && white(h - rows - 1)) rows += 1;
  if (white(0) || rows < 4) return image;
  const { width, height } = await image.metadata();
  return image.extract({ left: 0, top: 0, width, height: Math.floor((height * (h - rows)) / h) });
};

await Promise.all(['cover', 'thumb'].map((d) => mkdir(new URL(d, OUT), { recursive: true })));
const exists = (file) =>
  access(new URL(file, OUT)).then(
    () => true,
    () => false
  );
const queue = [...jobs];
let made = 0;
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let job = queue.pop(); job; job = queue.pop()) {
      const [url, files] = job;
      const missing = [];
      for (const item of files) if (!(await exists(item.file))) missing.push(item);
      if (!missing.length) continue;
      const source = Buffer.from(await (await fetch(url)).arrayBuffer());
      for (const { kind, file } of missing) {
        const image = await picture(source);
        const data = await (
          kind === 'cover'
            ? image.resize({ width: 960, height: 960, fit: 'inside', withoutEnlargement: true })
            : image.resize({ width: 240, height: 180, fit: 'cover' })
        )
          .webp({ quality: kind === 'cover' ? 76 : 70 })
          .toBuffer();
        await writeFile(new URL(file, OUT), data);
        made += 1;
      }
    }
  })
);
console.log(`${homes.length} houses, ${made} new pictures`);
