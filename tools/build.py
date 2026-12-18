#!/usr/bin/env python3
"""Builds the Marlowby website: HTML pages, site data, sitemap and robots file.

Content lives in one place, src/data/content.json (cities, makers, plans,
search pages and the team). This script turns it into:

  * assets/js/data.js   the same content as a JavaScript module, used by the
                        site search and the sign-up form
  * repeated HTML       city cards, maker profiles, plan cards and so on,
                        written straight into the pages so they work and can
                        be indexed by search engines without JavaScript

Each page body lives in src/pages/<name>.html. The first lines of that file
are settings written as HTML comments:

    <!-- title: Plans and prices -->
    <!-- description: Pick a Marlowby plan... -->
    <!-- nav: plans -->      which menu item is marked as the current page
    <!-- css: pages -->      optional extra stylesheet in assets/css
    <!-- js: plans -->       optional page script in assets/js

Inside a page body:

    <!-- include: route-map.svg -->     pastes in a file from src/partials
    <!-- render: city-cards -->         HTML made from content.json (see RENDER)
    <!-- photo-credits -->              the photo credits for the Works Cited page
    <!-- faq-jsonld -->                 structured data made from the page's FAQ

Every body is wrapped in the shared <head>, header and footer from
src/partials and written to <name>.html at the top of the project.

Run it from the project folder:  python3 tools/build.py   (or: npm run html)
"""
import datetime
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
SITE_NAME = "Marlowby"
SITE_URL = "https://moneymonke17.github.io/cswmarlowby/"

CONTENT = json.loads((SRC / "data/content.json").read_text())
PHOTOS = json.loads((ROOT / "assets/img/photos/credits.json").read_text())
CITIES = CONTENT["cities"]
MAKERS = CONTENT["makers"]
PLANS = CONTENT["plans"]


def load_states():
    """State outlines from assets/js/states.js (written by tools/map.mjs)."""
    text = (ROOT / "assets/js/states.js").read_text()
    return json.loads(text[text.index("{"): text.rindex("}") + 1])


STATES = load_states()

HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <script>document.documentElement.classList.add("js")</script>
  <title>{title}</title>
  <meta name="description" content="{description}">
  <meta name="theme-color" content="#fcfbf7">
  <link rel="canonical" href="{url}">
  <meta property="og:site_name" content="Marlowby">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{description}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="{url}">
  <meta property="og:image" content="{site}assets/img/og-image.jpg">
  <meta property="og:image:alt" content="The Marlowby logo and the words “Explore your city, one box at a time,” next to a bag of Wexley’s caramel kettle corn on the Ocean City boardwalk">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="assets/fonts/archivo-latin-wdth-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="assets/css/main.css">{extra_css}
  <script type="module" src="assets/js/site.js"></script>{extra_js}
</head>
<body class="page-{name}">
"""


# Small helpers ---------------------------------------------------------------

def esc(value):
    return html.escape(str(value), quote=True)


def maker_for_box(no):
    return next(m for m in MAKERS if m["box"] == no)


def city_for_box(no):
    return next(c for c in CITIES if c["no"] == no)


def credit(photo):
    """Short credit line, for example 'Photo: David, CC BY 2.0'."""
    return f"Photo: {esc(photo['author'])}, {esc(photo['license'])}"


def people(m):
    """'The Garza sisters' -> 'the Garza sisters', for use mid-sentence."""
    p = m["people"]
    return p[0].lower() + p[1:] if p.split()[0] in ("The", "A") else p


def money(n):
    return f"${n:,.0f}" if n == int(n) else f"${n:,.2f}"


# Renderers: <!-- render: name args --> ------------------------------------

def hangtag(m):
    """A maker's mark printed on a hang tag. It is decorative: the page names
    the maker in text next to it, so the tag is hidden from screen readers."""
    t = m["tag"]
    tilt = {"l": " tag--tilt-l", "r": " tag--tilt-r"}.get(t["tilt"], "")
    return (
        f'<div class="tag{tilt}" aria-hidden="true">'
        f'<div class="hangtag mark-{t["mark"]}" style="--tag-bg:{t["bg"]};--tag-ink:{t["ink"]}">'
        f'<span class="hangtag__name">{esc(t["name"])}</span>'
        f'<span class="hangtag__rule"></span>'
        f'<span class="hangtag__sub">{esc(t["sub"])}<br>{esc(m["place"])}</span>'
        f"</div></div>"
    )


def quote(m):
    return (
        f'<figure class="maker__quote"><blockquote><p>{esc(m["quote"])}</p></blockquote>'
        f'<figcaption>{esc(m["people"])}</figcaption></figure>'
    )


def render_maker_cards(*ids):
    """Short maker cards for the home page."""
    out = []
    for mid in ids:
        m = next(x for x in MAKERS if x["id"] == mid)
        c = city_for_box(m["box"])
        out.append(
            f'<article class="maker">\n  {hangtag(m)}\n'
            f'  <div>\n    <h3><a href="makers.html#{m["id"]}">{esc(m["name"])}</a></h3>\n'
            f'    <p class="maker__meta">{esc(m["craft"])} for Box {m["box"]}, {esc(c["city"])}</p>\n  </div>\n'
            f'  {quote(m)}\n</article>'
        )
    return "\n".join(out)


def render_maker_list():
    """Every featured maker, in box order, for the makers page."""
    out = []
    for m in MAKERS:
        c = city_for_box(m["box"])
        out.append(
            f'<li class="maker-entry" id="{m["id"]}">\n'
            f'  {hangtag(m)}\n'
            f'  <article class="maker-entry__text" aria-labelledby="{m["id"]}-name">\n'
            f'    <h2 id="{m["id"]}-name">{esc(m["name"])}</h2>\n'
            f'    <p class="maker__meta">{esc(m["craft"])} in {esc(m["place"])}, since {m["since"]}</p>\n'
            f'    <p>{esc(m["story"])}</p>\n'
            f'    {quote(m)}\n'
            f'    <p class="maker-entry__box">In Box {m["box"]}: <a href="boxes.html#{c["id"]}">{esc(c["city"])}, {esc(c["month"])} {c["year"]}</a></p>\n'
            f"  </article>\n</li>"
        )
    return "\n".join(out)


def render_route_list():
    """The twelve cities as a list next to the route map (home page)."""
    return "\n".join(
        f'<li><a href="boxes.html#{c["id"]}" data-city="{c["id"]}">'
        f'<span class="route__when">{esc(c["month"])} {c["year"]}</span> '
        f'<span class="route__city">{esc(c["city"])}, {esc(c["state"])}</span> '
        f'<span class="route__theme">{esc(c["theme"])}</span></a></li>'
        for c in CITIES
    )


def render_plan_cards(heading="h3"):
    """Plan cards. prices.js switches the prices between monthly and yearly."""
    out = []
    for p in PLANS:
        featured = p.get("featured")
        badge = '\n  <p class="plan__badge">Most popular</p>' if featured else ""
        items = "".join(f"\n    <li>{esc(i)}</li>" for i in p["includes"])
        out.append(
            f'<article class="plan{" plan--featured" if featured else ""}" id="plan-{p["id"]}" '
            f'data-plan="{p["id"]}" data-monthly="{p["monthly"]}" data-yearly="{p["yearly"]}" '
            f'aria-labelledby="plan-{p["id"]}-name">\n'
            f'  <{heading} id="plan-{p["id"]}-name">{esc(p["name"])}</{heading}>{badge}\n'
            f'  <p class="plan__desc">{esc(p["desc"])}</p>\n'
            f'  <p class="price"><span class="price__num">${p["monthly"]}</span><span class="price__per">a month</span></p>\n'
            f'  <p class="price__note">Billed monthly</p>\n'
            f"  <ul>{items}\n  </ul>\n"
            f'  <a class="btn {"btn--primary" if featured else "btn--secondary"} btn--block" '
            f'href="subscribe.html?plan={p["id"]}">Choose {esc(p["name"])}</a>\n</article>'
        )
    return "\n".join(out)


def render_plan_choices():
    """Plan radio buttons for the sign-up form. subscribe.js updates the
    prices when the billing changes."""
    out = []
    for p in PLANS:
        checked = " checked" if p.get("featured") else ""
        out.append(
            f'<input type="radio" name="plan" id="choose-{p["id"]}" value="{p["id"]}"{checked}>\n'
            f'<label for="choose-{p["id"]}"><span class="choices__name">{esc(p["name"])}</span>'
            f'<span class="choices__price" data-price="{p["id"]}">${p["monthly"]}<small> a month</small></span>'
            f'<span class="choices__what">{esc(p["items"])} in each box</span></label>'
        )
    return "\n".join(out)


US_STATES = [
    ("AL", "Alabama"), ("AK", "Alaska"), ("AZ", "Arizona"), ("AR", "Arkansas"), ("CA", "California"),
    ("CO", "Colorado"), ("CT", "Connecticut"), ("DE", "Delaware"), ("DC", "District of Columbia"),
    ("FL", "Florida"), ("GA", "Georgia"), ("HI", "Hawaiʻi"), ("ID", "Idaho"), ("IL", "Illinois"),
    ("IN", "Indiana"), ("IA", "Iowa"), ("KS", "Kansas"), ("KY", "Kentucky"), ("LA", "Louisiana"),
    ("ME", "Maine"), ("MD", "Maryland"), ("MA", "Massachusetts"), ("MI", "Michigan"), ("MN", "Minnesota"),
    ("MS", "Mississippi"), ("MO", "Missouri"), ("MT", "Montana"), ("NE", "Nebraska"), ("NV", "Nevada"),
    ("NH", "New Hampshire"), ("NJ", "New Jersey"), ("NM", "New Mexico"), ("NY", "New York"),
    ("NC", "North Carolina"), ("ND", "North Dakota"), ("OH", "Ohio"), ("OK", "Oklahoma"), ("OR", "Oregon"),
    ("PA", "Pennsylvania"), ("RI", "Rhode Island"), ("SC", "South Carolina"), ("SD", "South Dakota"),
    ("TN", "Tennessee"), ("TX", "Texas"), ("UT", "Utah"), ("VT", "Vermont"), ("VA", "Virginia"),
    ("WA", "Washington"), ("WV", "West Virginia"), ("WI", "Wisconsin"), ("WY", "Wyoming"),
    ("AA", "Armed Forces Americas (AA)"), ("AE", "Armed Forces Europe (AE)"), ("AP", "Armed Forces Pacific (AP)"),
]


def render_state_options():
    return "\n".join(f'<option value="{a}">{esc(n)}</option>' for a, n in US_STATES)


def state_outline(c, cls):
    return (
        f'<svg class="{cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">'
        f'<path d="{STATES[c["state"]]}"/></svg>'
    )


def render_city_cards():
    """One card per box for the City boxes page. Each card opens its sheet."""
    out = []
    for c in CITIES:
        p = PHOTOS[c["photo"]]
        m = maker_for_box(c["no"])
        words = " ".join(
            [c["city"], c["stateName"], c["state"], c["theme"], c["region"], m["name"], c["extra"]["what"], c["extra"]["maker"]]
            + [f'{i["what"]} {i["maker"]} {i["town"]}' for i in c["items"]]
            + c["tags"]
        ).lower()
        out.append(
            f'<li class="city-card" id="{c["id"]}" data-city="{c["id"]}" data-region="{c["region"].lower()}" data-words="{esc(words)}">\n'
            f'  <img src="{esc(p["src"])}" width="{p["w"]}" height="{p["h"]}" alt="{esc(p["alt"])}" loading="lazy">\n'
            f'  <div class="city-card__body">\n'
            f'    {state_outline(c, "city-card__state")}\n'
            f'    <p class="city-card__when">Box {c["no"]}, {esc(c["month"])} {c["year"]}</p>\n'
            f'    <h3><a class="city-card__link" href="#{c["id"]}" data-open="{c["id"]}">'
            f'{esc(c["city"])}, {esc(c["stateName"])}</a></h3>\n'
            f'    <p class="city-card__theme">{esc(c["theme"])}</p>\n'
            f'    <p class="city-card__blurb">{esc(c["blurb"])}</p>\n'
            f'    <p class="city-card__cta" aria-hidden="true">See what’s inside</p>\n'
            f"  </div>\n"
            f"</li>"
        )
    return "\n".join(out)


def render_city_rail():
    """The twelve cities as large photo cards for the home page. home.js
    moves them sideways as you scroll and draws the route on the map."""
    out = []
    for c in CITIES:
        p = PHOTOS[c["photo"]]
        out.append(
            f'<li class="rail__card" data-city="{c["id"]}">\n'
            f'  <img src="{esc(p["src"])}" width="{p["w"]}" height="{p["h"]}" alt="{esc(p["alt"])}" loading="lazy">\n'
            f'  <div class="rail__text">\n'
            f'    <p class="rail__when">Box {c["no"]}, {esc(c["month"])} {c["year"]}</p>\n'
            f'    <h3 class="rail__city"><a href="boxes.html#{c["id"]}">{esc(c["city"])}'
            f'<span class="rail__state">{esc(c["stateName"])}</span></a></h3>\n'
            f'    <p class="rail__theme">{esc(c["theme"])}</p>\n'
            f"  </div>\n"
            f"</li>"
        )
    return "\n".join(out)


def render_city_sheets():
    """A dialog for each box: photo, the full packing list and the maker."""
    close = (
        '<button class="sheet__close" type="button" data-close aria-label="Close">'
        '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" '
        'stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>'
    )
    out = []
    for c in CITIES:
        p = PHOTOS[c["photo"]]
        m = maker_for_box(c["no"])
        rows = []
        for n, i in enumerate(c["items"]):
            plans = "All plans" if n < 3 else "Weekender and Local"
            rows.append(
                f'<tr><th scope="row">{esc(i["what"])} <span class="slip__maker">{esc(i["maker"])}, {esc(i["town"])}</span></th>'
                f"<td>{plans}</td></tr>"
            )
        e = c["extra"]
        rows.append(
            f'<tr><th scope="row">{esc(e["what"])} <span class="slip__maker">{esc(e["maker"])}, {esc(e["town"])}</span></th>'
            f"<td>Local</td></tr>"
        )
        body = "\n          ".join(rows)
        out.append(f"""<dialog class="sheet" id="sheet-{c["id"]}" aria-labelledby="sheet-{c["id"]}-title">
  {close}
  <figure class="sheet__photo">
    <img src="{esc(p["src"])}" width="{p["w"]}" height="{p["h"]}" alt="{esc(p["alt"])}" loading="lazy">
    <figcaption>{credit(p)}</figcaption>
  </figure>
  <div class="sheet__body">
    <div class="sheet__intro">
      <p class="sheet__when">Box {c["no"]}, {esc(c["month"])} {c["year"]}</p>
      <h2 id="sheet-{c["id"]}-title">{esc(c["city"])}, {esc(c["stateName"])}</h2>
      <p class="sheet__theme">{esc(c["theme"])}</p>
      <p>{esc(c["blurb"])}</p>
      <div class="sheet__maker">
        {hangtag(m)}
        <div>
          <h3>{esc(m["name"])}</h3>
          <p class="sheet__quote">“{esc(m["quote"])}”</p>
          <p class="sheet__meet"><a href="makers.html#{m["id"]}">Meet {esc(people(m))}</a></p>
        </div>
      </div>
    </div>
    <div class="sheet__list">
      <div class="slip">
        <table>
          <caption><strong>Packing list</strong> {esc(c["month"])} {c["year"]} box</caption>
          <thead><tr><th scope="col">Item and maker</th><th scope="col">In plans</th></tr></thead>
          <tbody>
          {body}
          </tbody>
          <tfoot><tr><td colspan="2">Also in every plan: {esc(c["guide"])}.</td></tr></tfoot>
        </table>
      </div>
      <p class="sheet__order">Order by {esc(c["month"])} 1, {c["year"]}, to get this box. It ships on {esc(c["month"])} 10.</p>
      <div class="btn-row">
        <a class="btn btn--primary" href="subscribe.html">Subscribe</a>
        <a class="btn btn--secondary" href="plans.html">Compare plans</a>
      </div>
    </div>
  </div>
</dialog>""")
    return "\n".join(out)


def render_gift_rows():
    """Gift prices: 3 and 6 months at the monthly price, 12 at the yearly."""
    return "\n".join(
        f'<tr><th scope="row">{esc(p["name"])}</th><td>{money(p["monthly"] * 3)}</td>'
        f'<td>{money(p["monthly"] * 6)}</td><td>{money(p["yearly"] * 12)}</td></tr>'
        for p in PLANS
    )


def render_money_rows():
    """How each plan's monthly price is paid out (About page)."""
    rows = []
    for p in PLANS:
        s = p["split"]
        assert abs(sum(s.values()) - p["monthly"]) < 0.001, f"{p['id']} split does not add up"
        cells = "".join(f"<td>${s[k]:.2f}</td>" for k in ("makers", "shipping", "packaging", "community", "marlowby"))
        rows.append(f'<tr><th scope="row">{esc(p["name"])} <span class="muted">{money(p["monthly"])}</span></th>{cells}</tr>')
    return "\n".join(rows)


def render_team_rows():
    return "\n".join(
        f'<tr><th scope="row">{esc(t["name"])}</th><td>{esc(t["role"])}</td><td>{esc(t["did"])}</td></tr>'
        for t in CONTENT["team"]
    )


RENDER = {
    "maker-cards": render_maker_cards,
    "maker-list": render_maker_list,
    "route-list": render_route_list,
    "plan-cards": render_plan_cards,
    "city-cards": render_city_cards,
    "city-rail": render_city_rail,
    "city-sheets": render_city_sheets,
    "gift-rows": render_gift_rows,
    "money-rows": render_money_rows,
    "team-rows": render_team_rows,
    "plan-choices": render_plan_choices,
    "state-options": render_state_options,
}


def render(match):
    name, *args = match.group(1).split()
    return RENDER[name](*args)


def faq_jsonld(body):
    """Structured data for search engines, made from the page's FAQ."""
    pairs = re.findall(r"<summary>(.*?)</summary>\s*<div class=\"faq__a\">(.*?)</div>", body, flags=re.S)

    def plain(s):
        return " ".join(html.unescape(re.sub(r"<[^>]+>", "", s)).split())

    data = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {"@type": "Question", "name": plain(q), "acceptedAnswer": {"@type": "Answer", "text": plain(a)}}
            for q, a in pairs
        ],
    }
    return f'<script type="application/ld+json">\n{json.dumps(data, ensure_ascii=False, indent=1)}\n</script>'


def photo_credits():
    """MLA-style Works Cited entries for every photo on the site."""
    seen, items = set(), []
    for c in sorted(PHOTOS.values(), key=lambda c: (c["author"].lower(), c["title"])):
        if c["page"] in seen:  # the same photo can be used twice
            continue
        seen.add(c["page"])
        lic = f'<a href="{esc(c["licurl"])}">{esc(c["license"])}</a>' if c.get("licurl") else esc(c["license"])
        title = c["title"].rsplit(".", 1)[0]
        items.append(
            f'<li>{esc(c["author"])}. “{esc(title)}.” <i>Wikimedia Commons</i>, '
            f'<a href="{esc(c["page"])}">commons.wikimedia.org/wiki/{esc(c["page"].split("/wiki/")[-1])}</a>. '
            f"License: {lic}.</li>"
        )
    return "\n".join(items)


# The JavaScript copy of the content ------------------------------------------

DATA_JS = """/* ==========================================================================
   Marlowby: site content for the search and the sign-up form.
   Generated by tools/build.py from src/data/content.json. Do not edit this
   file by hand: change content.json and run the build.

   Marlowby is a fictional company created for the BPA Website Design and
   Development Team event. Every business, person and review on the site is
   invented. Real city and neighborhood names are used only to describe where
   the fictional makers work.
   ========================================================================== */

export const SEASON = {season};
export const CITIES = {cities};
export const MAKERS = {makers};
export const PLANS = {plans};
export const PAGES = {pages};

export const cityById = (id) => CITIES.find((c) => c.id === id);
export const makerForBox = (no) => MAKERS.find((m) => m.box === no);
"""


def write_data_js():
    def dump(v):
        return json.dumps(v, ensure_ascii=False, indent=1)

    makers = [{k: v for k, v in m.items() if k != "tag"} for m in MAKERS]
    plans = [{k: v for k, v in p.items() if k != "split"} for p in PLANS]
    (ROOT / "assets/js/data.js").write_text(
        DATA_JS.format(
            season=dump(CONTENT["season"]),
            cities=dump(CITIES),
            makers=dump(makers),
            plans=dump(plans),
            pages=dump(CONTENT["pages"]),
        )
    )
    print("built assets/js/data.js")


# Pages -------------------------------------------------------------------------

def settings(text):
    found = dict(re.findall(r"<!--\s*(\w+):\s*(.*?)\s*-->", text.split("\n\n", 1)[0]))
    body = re.sub(r"\A(\s*<!--.*?-->\s*)+", "", text, flags=re.S)
    return found, body


def include(match):
    return (SRC / "partials" / match.group(1).strip()).read_text().strip()


def build():
    write_data_js()
    header = (SRC / "partials/header.html").read_text()
    footer = (SRC / "partials/footer.html").read_text()
    pages = []
    for page in sorted((SRC / "pages").glob("*.html")):
        name = page.stem
        meta, body = settings(page.read_text())
        nav = meta.get("nav", name)
        url = SITE_URL if name == "index" else f"{SITE_URL}{name}.html"
        head = HEAD.format(
            name=name,
            url=url,
            site=SITE_URL,
            title=esc(meta["title"] if name == "index" else f"{meta['title']} | {SITE_NAME}"),
            description=esc(meta["description"]),
            extra_css="".join(
                f'\n  <link rel="stylesheet" href="assets/css/{c.strip()}.css">'
                for c in meta.get("css", "").split(",") if c.strip()
            ),
            extra_js="".join(
                f'\n  <script type="module" src="assets/js/{j.strip()}.js"></script>'
                for j in meta.get("js", "").split(",") if j.strip()
            ),
        )
        # mark the current page in the navigation
        hdr = re.sub(
            r"\{\{cur:(\w+)\}\}",
            lambda m: ' aria-current="page"' if m.group(1) == nav else "",
            header,
        )
        body = re.sub(r"<!--\s*include:\s*(.*?)\s*-->", include, body)
        body = re.sub(r"<!--\s*render:\s*(.*?)\s*-->", render, body)
        body = body.replace("<!-- photo-credits -->", photo_credits())
        if "<!-- faq-jsonld -->" in body:
            body = body.replace("<!-- faq-jsonld -->", faq_jsonld(body))
        out = f"{head}{hdr}\n<main id=\"main\">\n{body.strip()}\n</main>\n\n{footer}</body>\n</html>\n"
        (ROOT / f"{name}.html").write_text(out)
        pages.append(url)
        print("built", f"{name}.html")

    today = datetime.date.today().isoformat()
    urls = "\n".join(f"  <url><loc>{u}</loc><lastmod>{today}</lastmod></url>" for u in pages)
    (ROOT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n'
    )
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}sitemap.xml\n")
    print("built sitemap.xml and robots.txt")


if __name__ == "__main__":
    build()
