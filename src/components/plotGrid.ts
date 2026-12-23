// The grid behind every live plot (EEG, ECG and HRV). Lines are spaced in rem by the theme tokens
// --plot-grid-x and --plot-grid-y, not by a line count, so every plot shows exactly the same grid
// whatever its size. Every 5th line is a major line.
const MAJOR_EVERY = 5
const OPACITY_MAJOR = 0.2
const OPACITY_MINOR = 0.05

/** Draws the grid into `container` and redraws it when the container resizes. Returns a function that removes it. */
export function mountPlotGrid(container: HTMLElement): () => void {
  const wrapper = document.createElement('div')
  wrapper.className = 'grid-lines-wrapper pointer-events-none absolute inset-0 overflow-hidden'
  container.appendChild(wrapper)

  const draw = () => {
    const root = getComputedStyle(document.documentElement)
    const rem = parseFloat(root.fontSize) || 16
    const stepX = parseFloat(root.getPropertyValue('--plot-grid-x'))
    const stepY = parseFloat(root.getPropertyValue('--plot-grid-y'))
    if (!(stepX > 0 && stepY > 0)) return
    const widthRem = container.clientWidth / rem
    const heightRem = container.clientHeight / rem

    const line = (k: number, vertical: boolean, step: number) => {
      const opacity = k % MAJOR_EVERY === 0 ? OPACITY_MAJOR : OPACITY_MINOR
      const place = vertical
        ? `left:${(k * step).toFixed(4)}rem;top:0;width:var(--spacing-hair);height:100%`
        : `top:${(k * step).toFixed(4)}rem;left:0;height:var(--spacing-hair);width:100%`
      return `<div style="position:absolute;${place};background:var(--plot-gridline);opacity:${opacity}"></div>`
    }
    const lines: string[] = []
    for (let k = 1; k * stepX < widthRem; k++) lines.push(line(k, true, stepX))
    for (let k = 1; k * stepY < heightRem; k++) lines.push(line(k, false, stepY))
    wrapper.innerHTML = lines.join('')
  }

  const observer = new ResizeObserver(draw)
  observer.observe(container)
  draw()
  return () => {
    observer.disconnect()
    wrapper.remove()
  }
}
