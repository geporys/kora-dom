# Yandex Cloud setup for koradom.ru

Everything lives in the folder `default` (b1goa7ukvdvo2v84g7ok) of the cloud `cloud-ger266u`.

| What | Where |
| --- | --- |
| Site files | Object Storage bucket `koradom.ru`, static website hosting, `index.html` is also the error page |
| House catalog and photos | bucket `for-projects`, `kora-dom/home.json` and `kora-dom/houses/` (older photos in `kora-dom/homeN/`) |
| DNS | Cloud DNS zone `koradom-ru`: ANAME to the bucket, ACME and Postbox DKIM records, Google Search Console TXT |
| HTTPS | Certificate Manager, Let's Encrypt certificate `koradom-ru`, attached to the bucket |
| www.koradom.ru | Bucket `www.koradom.ru` redirects every request to `https://koradom.ru` (301, keeps the path, drops the query string); certificate `www-koradom-ru`; CNAME `www` in the zone |
| Order form | Cloud Function `koradom-order` (code in `order-function/`), public, runs as service account `koradom-mailer` |
| Order emails | Cloud Postbox address `koradom.ru`, sends from `noreply@koradom.ru` to `ger266.u@yandex.ru` |

## Deploy the site

Build locally (react-scripts 3 needs the legacy OpenSSL flag on Node 17+):

```bash
NODE_OPTIONS=--openssl-legacy-provider GENERATE_SOURCEMAP=false npx react-scripts build
```

Then upload `build/` with `cloud/deploy-site.sh build` from any machine with the `yc` CLI,
for example Cloud Shell in the console. The script sets the right content types and cache headers;
uploading through the console web page does not, and the site then loads without styles.

## Search engines

- `public/robots.txt` and `public/sitemap.xml` go out with every deploy. The site is one page,
  so the sitemap has one URL; change its `lastmod` when the page text changes.
- To change only these two files, upload them alone instead of a full deploy:

  ```bash
  yc storage s3 cp public/robots.txt s3://koradom.ru/robots.txt --content-type 'text/plain; charset=utf-8' --cache-control no-cache
  yc storage s3 cp public/sitemap.xml s3://koradom.ru/sitemap.xml --content-type 'application/xml; charset=utf-8' --cache-control no-cache
  ```

- Yandex Webmaster checks ownership of `https://koradom.ru` by the file
  `yandex_b7a3f80ca1a73cbe.html` (in `public/`, so every deploy keeps it) and the
  `yandex-verification` meta tag. Google Search Console has the domain property `koradom.ru`,
  verified by the `google-site-verification` TXT record in the zone. Do not delete either,
  or the consoles lose access. Both have `https://koradom.ru/sitemap.xml`.
- A missing path returns 404 with the page as its body (the bucket's error document), so typos in
  links do not create duplicate pages in search.
- The text inside `<div id="root">` in `public/index.html` (all page texts, made from
  `src/site/data.js`) is for robots and visitors without
  JavaScript; React replaces it on start. Keep it in step with the page, and never hide it with
  CSS (off-screen, `display: none`): Yandex and Google treat hidden text as spam.

## Add or change houses

Edit `kora-dom/home.json` in the `for-projects` bucket. Upload it with
`--content-type 'application/json; charset=utf-8' --cache-control no-cache`.
No rebuild is needed. Each house needs `id`, `imgs`, `title`, `description`, `floors`
and all eight price keys (`price`, `withBowl`, `withDrying`, `withBowlDrying`, `withLSize`,
`withLSizeBowl`, `withLSizeDrying`, `withAll`). `size` and `rooms` are optional.
Optional fields:
- `about`: a longer description, shown in the house card under the title.
- `timberChoice: false`: hides the 145x145 / 145x195 timber picker. Use it for projects
  with a fixed wall material; the `withLSize*` prices are then never used.
- `material`: `"stone"` for brick and block houses, `"frame"` for frame houses; leave it out
  for timber. It sets the badge and the catalog filter. Brick and frame houses have no
  options: only `price` is used, and the kit is «уточняется по телефону».
  A house that can be built of several materials has a list, `["timber", "frame"]`: the badge
  is «Брус, каркас», both filters show it, and the house card asks for the material.
- `priceFrom: true`: the price is a starting one, shown as «от 5 000 000 ₽».

To look at a new list before publishing it, put it next to a local build and build with
`REACT_APP_HOMES_URL=/home.preview.json` (any URL the browser can fetch). Build the site for
the bucket without it.

The list order in the file is the order on the site. A copy of each previous version
is kept next to it as `home.backup-YYYY-MM-DD.json`.

Photos go to `kora-dom/houses/`. The first one is the catalog card. The house card shows
them in a 3:2 frame: landscape photos fill it and lose a little at the edges, portrait
and square ones sit on a beige background. Plans and facade drawings on a plain white
or black background are recognised by their edges and are shown whole, on their own
background colour. A 3D plan on a shaded background is zoomed in to fill the frame
instead (it loses at most a tenth on each side), so no lines show around it. The hero
pictures open the house whose `imgs` contain them (see `src/site/Hero.jsx`).

## Lumber

The «Пиломатериалы» section is part of the site code, not of `home.json`: the products are the
`LUMBER` list in `src/site/data.js`, so a change needs a rebuild and a deploy. Repeat it in the
static text of `public/index.html`. The pictures are in `src/site/img/lumber/`: boards cut out on
a transparent background, running off the right edge, as WebP in three sizes: `<id>.webp`
(1000x750, the open card), `<id>-s.webp` (480x360, the grid) and `<id>-m.webp` (480x480, the
narrow cards of tablets and phones).

## Update the order function

```bash
yc serverless function version create --function-name koradom-order \
  --runtime python312 --entrypoint index.handler --memory 128m --execution-timeout 30s \
  --source-path cloud/order-function/index.py --service-account-id ajeg4pvuf0th48neii9l \
  --environment MAIL_TO=ger266.u@yandex.ru,MAIL_FROM=noreply@koradom.ru,SITE_NAME=koradom.ru
```

To send orders to another mailbox, change `MAIL_TO`. Postbox allows 200 emails a day per cloud;
the first 2000 a month are free.
