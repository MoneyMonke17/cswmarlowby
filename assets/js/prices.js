/* ==========================================================================
   Marlowby: monthly / yearly price switch
   Used on the home page and the plans page. Each plan card carries its two
   prices in data attributes, so the page still shows monthly prices if
   JavaScript is off.
   ========================================================================== */
export function wirePlanPrices(root) {
  const group = root.querySelector("[data-billing]");
  const cards = root.querySelectorAll("[data-plan]");
  if (!group || !cards.length) return;

  const update = () => {
    const yearly = group.querySelector("input:checked")?.value === "yearly";
    cards.forEach((card) => {
      const monthly = Number(card.dataset.monthly);
      const perYear = Number(card.dataset.yearly);
      card.querySelector(".price__num").textContent = `$${yearly ? perYear : monthly}`;
      card.querySelector(".price__note").textContent = yearly
        ? `Billed $${perYear * 12} once a year (you save $${(monthly - perYear) * 12})`
        : "Billed monthly";
      const link = card.querySelector("a[href*='subscribe.html']");
      if (link) {
        const url = new URL(link.getAttribute("href"), window.location.href);
        url.searchParams.set("billing", yearly ? "yearly" : "monthly");
        link.setAttribute("href", `subscribe.html${url.search}`);
      }
    });
  };
  group.addEventListener("change", update);
  update();
}
