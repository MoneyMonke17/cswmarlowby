#!/usr/bin/env python3
"""Builds the site's HTML pages.

Each page body lives in src/pages/<name>.html. The first lines of that file
are settings written as HTML comments:

    <!-- title: Plans & Pricing -->
    <!-- description: Pick a Marlowby plan... -->
    <!-- nav: plans -->
    <!-- css: home -->          (optional extra stylesheet in assets/css)
    <!-- js: plans -->          (optional page script in assets/js)

The script wraps every body in the shared <head>, header and footer from
src/partials and writes <name>.html at the top of the project.
Run it from the project folder:  python3 tools/build.py
"""
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
SITE_NAME = "Marlowby"

HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{description}">
  <meta name="theme-color" content="#fbf3e6">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{description}">
  <meta property="og:type" content="website">
  <link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="assets/fonts/literata-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="assets/fonts/outfit-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="assets/css/main.css">{extra_css}
  <script type="module" src="assets/js/site.js"></script>{extra_js}
</head>
<body class="page-{name}">
"""


def settings(text):
    found = dict(re.findall(r"<!--\s*(\w+):\s*(.*?)\s*-->", text.split("\n\n", 1)[0]))
    body = re.sub(r"\A(\s*<!--.*?-->\s*)+", "", text, flags=re.S)
    return found, body


def photo_credits():
    """MLA-style entries for every photo in assets/img/photos/credits.json."""
    path = ROOT / "assets/img/photos/credits.json"
    if not path.exists():
        return ""
    items = []
    for c in sorted(json.loads(path.read_text()).values(), key=lambda c: c["author"].lower()):
        lic = f'<a href="{html.escape(c["licurl"])}">{html.escape(c["license"])}</a>' if c.get("licurl") else html.escape(c["license"])
        items.append(
            f'    <li>{html.escape(c["author"])}. <em>{html.escape(c["title"])}</em>. Wikimedia Commons, '
            f'<a href="{html.escape(c["page"])}">commons.wikimedia.org</a>. License: {lic}.</li>'
        )
    return "\n".join(items)


def build():
    header = (SRC / "partials/header.html").read_text()
    footer = (SRC / "partials/footer.html").read_text()
    for page in sorted((SRC / "pages").glob("*.html")):
        name = page.stem
        meta, body = settings(page.read_text())
        nav = meta.get("nav", name)
        head = HEAD.format(
            name=name,
            title=html.escape(f"{meta['title']} · {SITE_NAME}" if name != "index" else meta["title"]),
            description=html.escape(meta["description"]),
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
        body = body.replace("<!-- photo-credits -->", photo_credits())
        out = f"{head}{hdr}\n<main id=\"main\">\n{body.strip()}\n</main>\n\n{footer}</body>\n</html>\n"
        (ROOT / f"{name}.html").write_text(out)
        print("built", f"{name}.html")


if __name__ == "__main__":
    build()
