# sudz-qp-site

The QuietPostcards travel blog. QP-Processor generates most of it; a few files are yours to edit.

**Branches:** `test` is served by GitHub Pages and is where **Publish to test** in QP-Processor writes; `main` is the production site.

## Yours to edit by hand
- `css/style.css`, `js/main.js`
- `highlights/`, the source of the Highlights page effect (see `highlights/README.md`). Its built files, `css/highlights.css` and `js/highlights.js`, `js/highlights-engine.js`, `js/highlights-LICENSE.txt`, are output of `npm run build` there: change the source, not them.
- The body of `pages/about.html` and `pages/contact.html`. Keep the four marker comments in each file
  (`qp:nav:start`/`qp:nav:end`, `qp:footer:start`/`qp:footer:end`): QP-Processor replaces only what lies between them,
  and a publish fails with a message naming the file if one is missing.

## Written by QP-Processor (do not edit; the next publish overwrites it)
- `index.html`, `pages/gallery.html`, `pages/highlights.html` (only while at least one photo is ticked Highlight), everything in `destinations/` and `categories/`
- `.nojekyll`, an empty file that makes GitHub Pages serve the files as they are (without it, Pages shows this README instead of the site).
- `qp-manifest.json`, the list of files it wrote, so it can remove pages for deleted destinations and categories.
  Files that are not in the list are never touched.
