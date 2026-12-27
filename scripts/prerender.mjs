// Puts the text of the page into build/index.html, for search robots and for a first paint
// before the scripts. The houses are not in it: they come from the cloud and change without
// a rebuild.
import { readFile, rm, writeFile } from 'node:fs/promises';

const { render } = await import('../.ssr/entry-server.js');
const page = new URL('../build/index.html', import.meta.url);
const html = await readFile(page, 'utf8');
const empty = '<div id="root"></div>';
if (!html.includes(empty)) throw new Error('No empty #root in build/index.html');
await writeFile(
  page,
  html.replace(empty, () => `<div id="root">${render()}</div>`)
);
await rm(new URL('../.ssr', import.meta.url), { recursive: true });
console.log('The text is in build/index.html');
