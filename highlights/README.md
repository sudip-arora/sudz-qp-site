# Highlights page effect

The scroll-through-depth effect of the **Highlights** page (D180 in the VESARU docs, `docs/functional/qp-highlights.md`). The page itself,
`pages/highlights.html`, is written by QP-Processor with a plain list of the photos and a JSON data block; this folder builds the script and styles that
turn that list into the effect when the browser can run it.

Based on the Codrops *Atmospheric Depth Gallery* by Houmahani Kane, MIT licence, copyright Codrops (`LICENSE-codrops-depth-gallery`).
Changes from the demo: it reads its photos and colours from the page instead of a built-in list, has no debug panel, FPS counter or key shortcut,
and falls back to the plain list when the visitor prefers reduced motion, WebGL2 is missing, or the photos cannot be loaded.

## Build

```
cd highlights
npm ci --ignore-scripts
npm run build
```

This writes, into the site (not into this folder):

| File | What it is |
|---|---|
| `css/highlights.css` | the plain list, the header band, the canvas and the label |
| `js/highlights.js` | a small loader (about 2 KB): decides between the effect and the plain list |
| `js/highlights-engine.js` | Three.js and the effect (about 540 KB, 136 KB gzipped); downloaded only when the effect runs |
| `js/highlights-LICENSE.txt` | the Codrops licence |

These four files are **built output: do not edit them**, change `highlights/src` and build again. The page links to exactly these names, so do not rename them.

## What the page gives the script

`<script type="application/json" id="highlights-data">` holds an array of `{ id, src, width, height, caption, location, month, palette }`, where `palette`
is `{ background, blob1, blob2, accent, lightText }` (`#rrggbb` colours). `main.js` reads it; `src/data/fromPage.js` turns each item into a plane and
leaves out any item whose image or colours are missing.

## The waiting state

A small inline script in the page head adds `hl-wait` to `<html>` before the first paint (unless the visitor prefers reduced motion). While it is set,
`highlights.css` keeps the plain list out of sight and shows a dark screen with a pulsing dot, so the list does not flash while the effect loads.
`main.js` removes `hl-wait` on every way out (effect running, no WebGL2, no photos, any failure), and the head script removes it after 12 seconds in
case `highlights.js` never arrives. With no script the class is never set and the list shows. The inline script is written by QP-Processor
(`SiteHtml.HighlightsHead`); keep the class name and the 12 seconds in step with it.
