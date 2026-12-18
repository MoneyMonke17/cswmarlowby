/* Builds the U.S. route map and the state outlines used on the site.

   Map data: us-atlas (U.S. Census Bureau cartographic boundaries, public
   domain; packaged by Mike Bostock under the ISC license). The "albers"
   files are already projected with d3.geoAlbersUsa at scale 1300, so city
   coordinates are projected the same way to line up with the shapes.

   Writes:
     src/partials/route-map.svg   inline SVG included on the home and boxes pages
     assets/js/states.js          one outline per featured state, for city cards
   Run with:  npm run map */
import { readFileSync, writeFileSync } from "node:fs";
import { geoAlbersUsa, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";
import { presimplify, simplify } from "topojson-simplify";

const root = new URL("../", import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, root)));
// drop detail smaller than about half a pixel at the map's full size
const us = simplify(presimplify(read("node_modules/us-atlas/states-albers-10m.json")), 0.6);

const nation = feature(us, us.objects.nation);
const states = feature(us, us.objects.states);
const borders = mesh(us, us.objects.states, (a, b) => a !== b);
const draw = geoPath().digits(0);
const project = geoAlbersUsa().scale(1300).translate([487.5, 305]);

// The 2027–28 route, in box order. dx/dy/anchor place each label.
const CITIES = [
  { id: "ocean-city", no: 1, name: "Ocean City", lat: 38.3365, lon: -75.0849, dx: 12, dy: 5, anchor: "start" },
  { id: "new-orleans", no: 2, name: "New Orleans", lat: 29.9511, lon: -90.0715, dx: 0, dy: 26, anchor: "middle" },
  { id: "santa-fe", no: 3, name: "Santa Fe", lat: 35.687, lon: -105.9378, dx: -12, dy: 5, anchor: "end" },
  { id: "portland-me", no: 4, name: "Portland", lat: 43.6591, lon: -70.2568, dx: 0, dy: -16, anchor: "middle" },
  { id: "nashville", no: 5, name: "Nashville", lat: 36.1627, lon: -86.7816, dx: 12, dy: 5, anchor: "start" },
  { id: "chicago", no: 6, name: "Chicago", lat: 41.8781, lon: -87.6298, dx: -12, dy: 5, anchor: "end" },
  { id: "san-antonio", no: 7, name: "San Antonio", lat: 29.4241, lon: -98.4936, dx: -12, dy: 5, anchor: "end" },
  { id: "seattle", no: 8, name: "Seattle", lat: 47.6062, lon: -122.3321, dx: 12, dy: 5, anchor: "start" },
  { id: "savannah", no: 9, name: "Savannah", lat: 32.0809, lon: -81.0912, dx: 12, dy: 5, anchor: "start" },
  { id: "detroit", no: 10, name: "Detroit", lat: 42.3314, lon: -83.0458, dx: 12, dy: 5, anchor: "start" },
  { id: "honolulu", no: 11, name: "Honolulu", lat: 21.3069, lon: -157.8583, dx: 12, dy: 5, anchor: "start" },
  { id: "minneapolis", no: 12, name: "Minneapolis", lat: 44.9778, lon: -93.265, dx: -12, dy: 5, anchor: "end" }
];
for (const c of CITIES) [c.x, c.y] = project([c.lon, c.lat]).map((v) => Math.round(v * 10) / 10);

// a gentle arc from one city to the next (bends to the left of travel)
function arc(a, b) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const bend = Math.min(60, len * 0.18);
  const cx = mx + (dy / len) * bend, cy = my - (dx / len) * bend;
  return `M${a.x} ${a.y}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x} ${b.y}`;
}

const legs = CITIES.slice(1).map((c, i) => `<path class="route-map__leg" data-to="${c.id}" d="${arc(CITIES[i], c)}"/>`).join("\n    ");
// The pins are part of the picture, so they are not links: keyboard and
// screen reader users reach the same boxes through the list of cities next
// to the map. A click on a pin is handled by the page's script.
const pins = CITIES.map((c) => `<g class="route-map__pin" data-city="${c.id}">
      <circle cx="${c.x}" cy="${c.y}" r="11"/>
      <text class="route-map__no" x="${c.x}" y="${c.y + 4}" text-anchor="middle">${c.no}</text>
      <text class="route-map__name" x="${c.x + c.dx}" y="${c.y + c.dy}" text-anchor="${c.anchor}">${c.name}</text>
    </g>`).join("\n    ");

const svg = `<svg class="route-map" viewBox="0 0 975 610" role="img" aria-labelledby="route-map-title route-map-desc">
  <title id="route-map-title">Map of the 2027–28 Marlowby route</title>
  <desc id="route-map-desc">Twelve numbered pins mark the cities in box order: ${CITIES.map((c) => `${c.no}. ${c.name}`).join(", ")}.</desc>
  <path class="route-map__land" d="${draw(nation)}"/>
  <path class="route-map__borders" d="${draw(borders)}"/>
  <g class="route-map__legs" aria-hidden="true">
    ${legs}
  </g>
  <g class="route-map__pins">
    ${pins}
  </g>
</svg>
`;
writeFileSync(new URL("src/partials/route-map.svg", root), svg);

// State outlines, each scaled into its own 100 x 100 box
const FIPS = { MD: "24", LA: "22", NM: "35", ME: "23", TN: "47", IL: "17", TX: "48", WA: "53", GA: "13", MI: "26", HI: "15", MN: "27" };
const out = {};
for (const [abbr, fips] of Object.entries(FIPS)) {
  const f = states.features.find((s) => s.id === fips);
  const [[x0, y0], [x1, y1]] = draw.bounds(f);
  const k = 100 / Math.max(x1 - x0, y1 - y0);
  const ox = (100 - (x1 - x0) * k) / 2, oy = (100 - (y1 - y0) * k) / 2;
  const d = geoPath({ stream: (s) => ({
    point: (x, y) => s.point((x - x0) * k + ox, (y - y0) * k + oy),
    lineStart: () => s.lineStart(), lineEnd: () => s.lineEnd(),
    polygonStart: () => s.polygonStart(), polygonEnd: () => s.polygonEnd(), sphere: () => {}
  }) }).digits(1)(f);
  out[abbr] = d;
}
writeFileSync(new URL("assets/js/states.js", root),
  `/* State outlines (100 x 100 boxes) generated by tools/map.mjs from us-atlas
   (U.S. Census Bureau boundaries, public domain). Do not edit by hand. */
export const STATES = ${JSON.stringify(out, null, 1)};
`);
console.log("route map + states written", CITIES.map((c) => `${c.id}:${c.x},${c.y}`).join(" "));
