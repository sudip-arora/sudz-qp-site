// The Highlights page (D180, qp-highlights.md). The page always carries a plain list of the photos; this adds the scroll-through-depth effect on top
// when the browser can run it, and leaves the list alone when it cannot or should not (FR-HLT-013). Built from the Codrops "Atmospheric Depth Gallery"
// by Houmahani Kane (MIT, Copyright (c) Codrops): see highlights-LICENSE.txt.
import '@/css/highlights.css'

const root = document.getElementById('highlights')
const canvas = document.getElementById('highlightsCanvas')

function readItems() {
  try {
    const data = JSON.parse(document.getElementById('highlights-data')?.textContent ?? '[]')
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

function hasWebGL2() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'))
  } catch {
    return false
  }
}

async function run() {
  if (!root || !(canvas instanceof HTMLCanvasElement)) return

  const items = readItems()
  if (items.length === 0 || prefersReducedMotion() || !hasWebGL2()) return // the plain list stays

  // The canvas is laid out but kept invisible while the photos load, so the list stays on screen until the effect is ready to replace it.
  canvas.hidden = false
  canvas.style.visibility = 'hidden'
  try {
    const { start } = await import('@/engine')
    await start(canvas, items)
  } catch (error) {
    console.warn('The Highlights effect could not start; the plain list stays.', error)
    canvas.hidden = true
    canvas.style.visibility = ''
    return
  }

  canvas.style.visibility = ''
  root.classList.add('highlights--effect')
  document.body.classList.add('highlights-effect')
}

// The page head sets html.hl-wait (only when motion is allowed) so the plain list does not flash before the effect is ready; every way out of run()
// (effect running, no WebGL2, no photos, any failure) lifts it, and the page head also lifts it after a few seconds in case this file never arrives.
void run().finally(() => document.documentElement.classList.remove('hl-wait'))
