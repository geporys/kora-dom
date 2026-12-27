// Pictures of the 3D models: covers for the catalogue and thumbs for the strip in a house card.
// Also writes the list of houses that have a model, src/content/models.json.
//   npm run models              # all of them
//   npm run models -- kd-08     # after a change in one model
// The models are drawn by /model.html in the Google Chrome of this computer.
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import { createServer } from 'vite';

const OUT = new URL('../public/photos/model/', import.meta.url);
const KINDS = [
  { suffix: '', size: [960, 640], quality: 80 },
  { suffix: '-thumb', size: [240, 180], scale: 2, quality: 74 },
];

const server = await createServer({
  cacheDir: 'node_modules/.vite-models',
  logLevel: 'error',
  server: { port: 5190, hmr: false },
});
await server.listen();
const browser = await puppeteer.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage();
  page.on('pageerror', (error) => console.error(error.message));
  // Drawn twice as large and scaled down: smooth edges.
  await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 2 });
  await page.goto(new URL('/model.html', server.resolvedUrls.local[0]).href);
  await page.waitForFunction('window.shoot');
  const all = await page.evaluate(() => Object.keys(window.houses));
  const only = process.argv.slice(2);
  await mkdir(OUT, { recursive: true });
  for (const house of only.length ? only : all) {
    for (const { suffix, size, scale = 1, quality } of KINDS) {
      const url = await page.evaluate((shot) => window.shoot(shot), {
        house,
        size: size.map((v) => v * scale),
      });
      const data = await sharp(Buffer.from(url.split(',')[1], 'base64'))
        .resize(...size)
        .webp({ quality })
        .toBuffer();
      await writeFile(new URL(`${house}${suffix}.webp`, OUT), data);
    }
  }
  const files = all.flatMap((house) => KINDS.map(({ suffix }) => `${house}${suffix}.webp`));
  for (const name of await readdir(OUT)) {
    if (!files.includes(name)) await rm(new URL(name, OUT));
  }
  await writeFile(
    new URL('../src/content/models.json', import.meta.url),
    `${JSON.stringify(all, null, 2)}\n`
  );
  console.log(`${all.length} models, ${only.length || all.length} drawn`);
} finally {
  await browser.close();
  await server.close();
}
