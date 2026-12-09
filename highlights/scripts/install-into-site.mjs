// Copies the built Highlights files into the site: css/highlights.css, js/highlights.js, js/highlights-engine.js and js/highlights-LICENSE.txt.
// The generated Highlights page (pages/highlights.html, written by QP-Processor) links to exactly these names.
import { copyFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const here = (path) => fileURLToPath(new URL(path, import.meta.url))
const site = (path) => here(`../../${path}`)

mkdirSync(site('css'), { recursive: true })
mkdirSync(site('js'), { recursive: true })
copyFileSync(here('../dist/highlights.css'), site('css/highlights.css'))
for (const name of ['highlights.js', 'highlights-engine.js']) copyFileSync(here(`../dist/${name}`), site(`js/${name}`))
copyFileSync(here('../LICENSE-codrops-depth-gallery'), site('js/highlights-LICENSE.txt'))
console.log('Installed css/highlights.css and js/highlights.js, highlights-engine.js, highlights-LICENSE.txt into the site.')
