# Marlowby — Explore Your City, One Box at a Time

Website for the BPA 2026–27 **Website Design & Development Team** event (topic: *Marlowby*, a monthly subscription box featuring local products from a different U.S. city).

## Pages

| Page | File | What it shows |
| --- | --- | --- |
| Home | `index.html` | 3D scroll story: the launch box's popcorn bag turns, moves and bursts open as you scroll; how it works, featured cities, plans, reviews, mission |
| City Boxes | `boxes.html` | All 12 city boxes with live search, region filters and a detail popup |
| Makers | `makers.html` | The small businesses inside each box |
| Plans | `plans.html` | Pricing with a monthly/yearly toggle, comparison table, gifting and FAQ |
| About | `about.html` | Mission, values, how cities are chosen and team roles |
| Subscribe | `subscribe.html` | Three-step sign-up form with validation (demo, nothing is sent) |
| Works Cited | `works-cited.html` | Sources, credits and AI usage |

Press <kbd>/</kbd> on any page to search the whole site.

## How it's built

- Plain **HTML5, CSS3 and JavaScript modules**, with no framework and no build tools needed to view it.
- **three.js** (`vendor/three/`) renders the 3D popcorn bag on the home page (`assets/js/bag3d.js`). The bag is two curved surfaces textured with the product photo and our own back label; popcorn kernels are generated shapes.
- City map artwork is drawn with our own code (`assets/js/art.js`), so every city has a unique, repeatable street map.
- All content (cities, makers, plans) lives in one file, `assets/js/data.js`; pages and the site search read from it.
- Fonts are self-hosted in `assets/fonts/` so the site works without internet once it's on your laptop.
- Accessibility: skip link, landmarks, keyboard-friendly tabs and dialogs, visible focus, `prefers-reduced-motion` support and a still image if WebGL is unavailable.

## Editing pages

Each page's content is in `src/pages/`. The shared header and footer are in `src/partials/`. After editing, rebuild the HTML files:

```bash
python3 tools/build.py
```

## Running it locally

JavaScript modules need a web server (opening the file directly won't load the 3D scene):

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Credits

See `works-cited.html`. Marlowby is a fictional company. Except for Fisher's Popcorn, all makers are fictional.
