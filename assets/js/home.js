/* ==========================================================================
   Marlowby: home page
   1. Load the 3D popcorn bag (falls back to a still picture without WebGL)
   2. Monthly / yearly price switch on the plan cards
   3. Route map and city list highlight each other; a pin opens that box
   ========================================================================== */
import { wirePlanPrices } from "./prices.js";
import { linkRoute } from "./route.js";

/* 1. The 3D bag is optional: if WebGL or the module fails, the still image
      in the hero stays visible. */
import("./bag3d.js").catch(() => document.documentElement.classList.add("no-webgl"));

/* 2. Prices */
wirePlanPrices(document);

/* 3. Route map and list */
const map = document.querySelector(".route-map");
linkRoute(map, document.querySelector(".route__list"));
map?.addEventListener("click", (e) => {
  const pin = e.target.closest(".route-map__pin");
  if (pin) window.location.href = `boxes.html#${pin.dataset.city}`;
});
