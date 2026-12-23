// Theme colours for WebGL plots. CSS can use the theme tokens directly ("var(--sig-ecg)"), but WebGL
// needs real numbers, so a token is looked up on <html> when a line is drawn and again whenever the
// theme switches.
import { ColorRGBA } from 'webgl-plot'

/** Returns the colour a "var(--token)" stands for in the current theme; other colours are returned as they are. */
export function resolveColor(color: string): string {
  const m = /^var\((--[\w-]+)\)$/.exec(color.trim())
  if (!m || typeof document === 'undefined') return color
  return getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim() || color
}

/** A "#rrggbb" colour or a "var(--token)" holding one, as a WebGL colour. */
export function toColorRGBA(color: string): ColorRGBA {
  const hex = resolveColor(color)
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  return new ColorRGBA(r, g, b, 1)
}

/** Calls onChange whenever the theme class on <html> changes. Returns a function that stops watching. */
export function watchTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}
