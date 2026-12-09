// The Highlights page carries its photos as JSON (<script type="application/json" id="highlights-data">), written by the site generator (D180).
// This turns each one into the plane the gallery draws: the photo, its mood colours and its label.

const X_POSITIONS = [-0.9, 0.8, -0.7, 1.0, -0.8, 0.9, -0.7, 0.8, -1.0, 0.7, -0.8, 1.0, -0.7, 0.8, -0.9, 0.9, -0.8, 0.7, -1.0, 0.8, -0.7, 1.0, -0.9, 0.8, -0.7]

const HEX = /^#[0-9a-fA-F]{6}$/
const DARK_TEXT = '#2e2e2e'
const LIGHT_TEXT = '#f4f4f4'

function isUsable(item) {
  const palette = item?.palette
  return (
    typeof item?.src === 'string' &&
    item.src.length > 0 &&
    palette &&
    [palette.background, palette.blob1, palette.blob2, palette.accent].every((colour) => typeof colour === 'string' && HEX.test(colour))
  )
}

/** The planes for the items that can be drawn; an item with no image or with broken colours is left out, never half-drawn. */
export function planesFromPage(items) {
  return (Array.isArray(items) ? items : []).filter(isUsable).map((item, index) => ({
    fallbackColor: item.palette.blob1,
    accentColor: item.palette.accent,
    textureSrc: item.src,
    position: { x: X_POSITIONS[index % X_POSITIONS.length], y: 0 },
    backgroundColor: item.palette.background,
    blob1Color: item.palette.blob1,
    blob2Color: item.palette.blob2,
    label: {
      word: typeof item.location === 'string' ? item.location : '',
      month: typeof item.month === 'string' ? item.month : '',
      caption: typeof item.caption === 'string' ? item.caption : '',
      color: item.palette.lightText ? LIGHT_TEXT : DARK_TEXT,
    },
  }))
}
