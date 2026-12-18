# Marlowby: explore your city, one box at a time

Website for the Business Professionals of America (BPA) 2026–27 **Website Design and Development Team** event. The topic is Marlowby, a monthly subscription box with snacks, pantry goods and handmade things from small businesses in a different U.S. city each month.

Marlowby, its makers, its customers and its reviews are fictional. They were made up for this project.

## Pages

| Page | File | What it shows |
| --- | --- | --- |
| Home | `index.html` | A scroll story in full-screen chapters starring the launch box’s popcorn bag in 3D. The bag stands in front of a giant Marlowby wordmark, turns while you read how Marlowby works, then tears open and bursts popcorn across a giant “Ocean City”. The twelve city cards slide past while the route draws itself on the map, and the bag comes back at the end. Also the Box 01 packing list, makers, plans, where the money goes and questions. |
| City boxes | `boxes.html` | All twelve city boxes with a region filter, a search box and a full packing list for each city |
| Makers | `makers.html` | The small business behind each box, and a form to suggest a maker |
| Plans | `plans.html` | Prices with monthly and yearly billing, a comparison table, gift subscriptions and common questions |
| About | `about.html` | Our mission, how we choose cities, where each dollar goes and the team’s roles |
| Subscribe | `subscribe.html` | A three-step sign-up form with validation. It is a demo, so nothing is sent. |
| Works cited | `works-cited.html` | Sources, photo credits, fonts, code libraries, AI use and copyright |

Press <kbd>/</kbd> on any page to search the whole site.

## How it’s built

- **HTML, Sass and JavaScript modules.** No framework is needed to view the site.
- **One content file.** Cities, makers, plans, the team and the search index live in `src/data/content.json`.
- **A Python build script** (`tools/build.py`) puts each page in `src/pages/` together with the shared header and footer in `src/partials/`. It also writes the parts of pages that come from the content file (maker cards, plan cards, city cards, packing lists and tables). It writes `assets/js/data.js` for the scripts that run in the browser, plus `sitemap.xml` and `robots.txt`.
- **Sass** (`src/scss/`) compiles to `assets/css/`. `main.scss` styles every page, `home.scss` the home page and `pages.scss` the other pages.
- **three.js** (`vendor/three/`) draws the 3D bag (`assets/js/bag3d.js`). The label artwork, the kraft-paper texture and the popcorn shapes are our own. The bag’s poses are keyframes tied to parts of the page. A monotone cubic curve (Fritsch and Carlson) joins them, and a critically damped spring (Lowe) smooths the scroll, so the motion never stops short or overshoots. With reduced motion on, the bag doesn’t move on its own: each chapter shows one still view of it that scrolls with the page. When 3D can’t run, each chapter shows a picture of the bag rendered from the same model.
- **The home page chapters** (`assets/js/home.js`) stay on screen for a few scrolls each. The script turns the scroll position into each chapter’s progress, brings in the words at set points, and moves the city cards sideways while it draws the route on the map. With reduced motion on, nothing is pinned and the home page scrolls like any other page.
- **The route map** is drawn by `tools/map.mjs` from U.S. Census Bureau state boundaries (the `us-atlas` package) with `d3-geo`.
- **Fonts** (Archivo and Literata) are stored in `assets/fonts/`, so the site works without an internet connection.
- **Accessibility:** a skip link, landmarks, real headings, labeled forms with clear error messages, keyboard support everywhere, visible focus, reduced motion and still pictures of the bag when 3D can’t run. The goal is WCAG 2.2 AA.

## Editing

1. Change words on a page in `src/pages/`, the header or footer in `src/partials/`, or the content in `src/data/content.json`.
2. Change styles in `src/scss/`.
3. Rebuild:

```bash
npm install
```

```bash
npm run build:site
```

`npm run build:site` runs three steps that also work on their own: `npm run map` (route map), `npm run css` (Sass) and `npm run html` (pages). Only Python 3 is needed for `npm run html`. Commit the rebuilt files along with your changes.

The script is not called `build` on purpose. Vercel runs a script named `build` on every deploy, but the finished pages are already in the repository, so Vercel only needs to serve them.

The team table on the About page reads from the `team` list in `src/data/content.json`. Put each member’s name and role there, then run `npm run html`.

## Viewing it on your computer

The pages use JavaScript modules, so open them through a local web server, not by double-clicking the file:

```bash
npm run serve
```

Then go to http://localhost:8000. Without npm, `python3 -m http.server 8000` does the same thing.

## Publishing

The site is published on Vercel and on GitHub Pages (https://moneymonke17.github.io/cswmarlowby/). Both update by themselves a minute or two after a change is pushed to `main`. Neither one needs a build step, because the finished pages are committed.

To set up GitHub Pages on a new copy of the repository, open **Settings**, then **Pages**. Under **Build and deployment**, choose **Deploy from a branch**, pick the `main` branch and the `/ (root)` folder, and save.

## Credits

Every source, photo, font, library and AI tool is listed on `works-cited.html`.
