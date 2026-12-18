/* ==========================================================================
   Marlowby: route map highlighting
   Used on the home page and the City boxes page. Pointing at (or tabbing to)
   anything marked with data-city lights up that city's pin on the map, the
   leg of the route that leads to it, and its row or card on the page.
   ========================================================================== */
export function linkRoute(map, ...lists) {
  if (!map) return;
  const roots = [map, ...lists.filter(Boolean)];

  const set = (id) => {
    map.querySelectorAll(".route-map__leg").forEach((leg) => leg.classList.toggle("is-active", leg.dataset.to === id));
    roots.forEach((root) =>
      root.querySelectorAll("[data-city]").forEach((el) => el.classList.toggle("is-active", el.dataset.city === id))
    );
  };
  const on = (e) => {
    const el = e.target.closest("[data-city]");
    if (el) set(el.dataset.city);
  };
  for (const root of roots) {
    root.addEventListener("pointerover", on);
    root.addEventListener("focusin", on);
    root.addEventListener("pointerleave", () => set(null));
    root.addEventListener("focusout", () => set(null));
  }
}
