/* ==========================================================================
   Marlowby — generated "city map" artwork
   Each city gets its own street map drawn in SVG from a seeded random
   generator, so the same city always gets the same streets and we don't
   rely on stock images.
   ========================================================================== */

/* small deterministic random generator (mulberry32) */
function rng(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Returns an SVG string: a tilted street grid, a few avenues, a river or
 * coastline and a pin marking the "box" location.
 */
export function cityMapSVG(id, { pin = true } = {}) {
  const r = rng(hash(id));
  const W = 400;
  const H = 320;
  const angle = (r() - 0.5) * 40;
  const step = 18 + r() * 14;
  let streets = "";

  for (let x = -200; x < W + 200; x += step) {
    const w = r() < 0.12 ? 2.4 : 0.8;
    streets += `<line x1="${x}" y1="-200" x2="${x}" y2="${H + 200}" stroke-width="${w}"/>`;
  }
  for (let y = -200; y < H + 200; y += step * (0.8 + r() * 0.6)) {
    const w = r() < 0.12 ? 2.4 : 0.8;
    streets += `<line x1="-200" y1="${y}" x2="${W + 200}" y2="${y}" stroke-width="${w}"/>`;
  }

  // a diagonal avenue or two
  let avenues = "";
  const nAve = 1 + Math.floor(r() * 2);
  for (let i = 0; i < nAve; i++) {
    const y1 = r() * H;
    const y2 = r() * H;
    avenues += `<line x1="-20" y1="${y1}" x2="${W + 20}" y2="${y2}" stroke-width="3"/>`;
  }

  // water: a smooth curve along one side
  const side = r();
  const p = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    p.push([t * W, H * (0.68 + side * 0.25) + Math.sin(t * Math.PI * (1 + r())) * 26]);
  }
  let d = `M ${p[0][0]} ${p[0][1]}`;
  for (let i = 1; i < p.length; i++) {
    const [px, py] = p[i - 1];
    const [x, y] = p[i];
    d += ` Q ${px + (x - px) / 2} ${py} ${x} ${y}`;
  }
  const water = `<path d="${d} L ${W} ${H + 10} L 0 ${H + 10} Z" fill="rgba(0,0,0,.35)" stroke="none"/>`;

  const px = 90 + r() * 220;
  const py = 70 + r() * 110;
  const pinMark = pin
    ? `<g transform="translate(${px} ${py})"><circle r="16" fill="none" stroke="#ffedd7" stroke-width="1" opacity=".7"/><circle r="5" fill="#ffedd7"/></g>`
    : "";

  return `<svg class="map" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
  <g stroke="#ffedd7" fill="none" transform="rotate(${angle.toFixed(1)} ${W / 2} ${H / 2})">${streets}${avenues}</g>
  ${water}${pinMark}
</svg>`;
}

/**
 * Returns an <img> for a real photo (with a shade for text legibility and a
 * small credit), or the generated map when no photo is available.
 */
export function photoOrMap(photo, id, { pin = true, credit = true } = {}) {
  if (!photo) return cityMapSVG(id, { pin });
  return `<img class="photo" src="${photo.src}" alt="${photo.alt}" loading="lazy" decoding="async" width="${photo.w}" height="${photo.h}"><span class="shade" aria-hidden="true"></span>${
    credit ? `<span class="credit">Photo: ${photo.author}</span>` : ""
  }`;
}
