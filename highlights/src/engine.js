// The heavy part (Three.js and the demo's code), loaded only when the effect can run: a visitor who gets the plain list never downloads it.
import { Engine } from '@/Experience/Engine'
import { Experience } from '@/Experience/'
import { planesFromPage } from '@/data/fromPage'

/** Draws the photos into the canvas. Throws when nothing could be drawn, so the caller keeps the plain list. */
export async function start(canvas, items) {
  const planes = planesFromPage(items)
  if (planes.length === 0) {
    throw new Error('No photo on the page can be drawn')
  }

  const engine = new Engine(canvas, new Experience(planes))
  await engine.init()
  if (engine.preloadedTextures.size === 0) {
    engine.dispose()
    throw new Error('None of the photos could be loaded')
  }

  return engine
}
