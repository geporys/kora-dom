# KORA DOM

The website of KORA DOM, https://koradom.ru: React 19, TypeScript, Vite and three.js. No UI
library: all styles are in `src/styles.css`.

## Run

Node 22 (`nvm use 22`).

```bash
npm install
npm run dev       # http://localhost:5173, also open to phones in the same network
npm run build     # type check, build/ and the text of the page in build/index.html
npm run preview   # serves build/
npm run photos    # small copies of the catalog photos, after new houses are added
```

`/lab.html` on the dev server shows the 3D scene alone: `?at=story:0.5&look=stone&season=summer`.
On the site itself `?season=summer`, `?season=winter` and `?scene=off` (no WebGL) show what other
visitors get.

## Code

* `src/App.tsx`: the page, section by section, and the open cards. A house has its own address,
  `?dom=bp-90`.
* `src/ui/`: sections and components.
* `src/content/`: texts, contacts, lumber and the floor plans of the houses.
* `src/scene/`: the 3D house, drawn on one canvas behind the page.
  * `parts.ts`, `house.ts`: the model of БП-90, beam by beam, in three materials.
  * `plan.ts`: the drawing on the ground; `trees.ts`, `world.ts`, `details.ts`: everything around.
  * `moods.ts`: colours of the materials, daylight, evening and night, winter and summer.
  * `photo.ts`: where the camera of the real photo of БП-90 stood.
  * `stage.ts`: camera moves and what happens at each point of the scroll.
* `src/lib/`: the list of houses and prices, how photos fit their frames, dialogs, motion.
* `src/fonts/`: Manrope (SIL Open Font License), the only font, served from the site itself.
* The houses come from `home.json` in Object Storage, not from the code. That, the order form,
  the domain and the deploy are described in `cloud/README.md`.
