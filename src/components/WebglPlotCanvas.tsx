// components/WebglPlotCanvas.tsx
'use client'
import { useEffect, useRef, useImperativeHandle, forwardRef } from 'react'
import { WebglPlot, WebglLine } from 'webgl-plot'
import { toColorRGBA, watchTheme } from './themeColor'


export type WebglPlotCanvasHandle = {
  /** Get the WebGL context */
  getContext: () => WebGLRenderingContext | null
  /** Get the current WebglPlot instance */
  getPlot: () => WebglPlot | null
  /** Force a redraw of the plot */
  redraw: () => void
  /** Get the canvas element */
  getCanvas: () => HTMLCanvasElement | null

  updateData: (channeldata: number[]) => void 
  gridnumber:number
}

// Width of the gap ahead of the sweep, as a share of the plot width.
const SWEEP_GAP = 0.01

// Define the Props type
type Props = {

  channels: number[]
  /** Line colour per channel: "#rrggbb" or a theme token such as "var(--sig-ecg)" */
  colors: Record<number, string>
  gridnumber: number
 
}

 const WebglPlotCanvas = forwardRef<WebglPlotCanvasHandle, Props>(
  ({ channels, colors,gridnumber }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const wglpRef = useRef<WebglPlot | null>(null)
    const linesRef = useRef<Record<string, WebglLine>>({})
    const sweepRef = useRef(0)
    const containerRef = useRef<HTMLDivElement>(null)
       // Constants (could be props if needed)
       const samplingRate = 500;
       const selectedBits = 10;
       const theme = 'dark';
       const gridCreatedRef = useRef(false);// Track if grid has been created

    // Create grid lines (only once)
    const createGridLines = () => {
      if (!containerRef.current || gridCreatedRef.current) return
      gridCreatedRef.current = true

      const canvasWrapper = document.createElement("div")
      canvasWrapper.className = "grid-lines-wrapper absolute inset-0 pointer-events-none"

      const opacityDarkMajor = "0.2"
      const opacityDarkMinor = "0.05"
      const opacityLightMajor = "0.4"
      const opacityLightMinor = "0.1"
      const distanceminor = samplingRate * 0.04
      const numGridLines = (Math.pow(2, selectedBits) * 4 / distanceminor)

      // Vertical lines
      for (let j = 1; j < numGridLines; j++) {
        const gridLineX = document.createElement("div")
        gridLineX.className = "absolute bg-[rgb(128,128,128)]"
        gridLineX.style.width = "var(--spacing-hair)"
        gridLineX.style.height = "100%"
        gridLineX.style.left = `${((j / numGridLines) * 100).toFixed(3)}%`
        gridLineX.style.opacity = j % 5 === 0
          ? (theme === "dark" ? opacityDarkMajor : opacityLightMajor)
          : (theme === "dark" ? opacityDarkMinor : opacityLightMinor)
        canvasWrapper.appendChild(gridLineX)
      }

      // Horizontal lines
      for (let j = 1; j < gridnumber; j++) {
        const gridLineY = document.createElement("div")
        gridLineY.className = "absolute bg-[rgb(128,128,128)]"
        gridLineY.style.height = "var(--spacing-hair)"
        gridLineY.style.width = "100%"
        gridLineY.style.top = `${((j / gridnumber) * 100).toFixed(3)}%`
        gridLineY.style.opacity = j % 5 === 0
          ? (theme === "dark" ? opacityDarkMajor : opacityLightMajor)
          : (theme === "dark" ? opacityDarkMinor : opacityLightMinor)
        canvasWrapper.appendChild(gridLineY)
      }

      containerRef.current.appendChild(canvasWrapper)
    }
    createGridLines();
    useImperativeHandle(
      ref,
      () => ({
        getContext: () => canvasRef.current?.getContext('webgl') || null,
        getPlot: () => wglpRef.current,
        redraw: () => wglpRef.current?.update(),
        getCanvas: () => canvasRef.current,
        updateData: (channeldata: number[]) => {
          const ch = channels[0]; // use correct channel key
          const line = linesRef.current[ch];
          const n = line?.numPoints ?? 0;
          if (!line || n === 0) return;

          const idx = sweepRef.current;

          const val = channeldata[1]; // Adjust if your data format is different

          line.setY(idx, val);

          // Blank the points just ahead of the sweep, so a small gap shows where the plot is updating.
          const gap = Math.max(1, Math.round(n * SWEEP_GAP));
          for (let k = 1; k <= gap; k++) line.setY((idx + k) % n, NaN);

          sweepRef.current = (idx + 1) % n;

          wglpRef.current?.update();
        },
        gridnumber:gridnumber
      }),
      [channels] // should depend on channels
    )



    // Initialize WebGL plot and lines
    const initWebglPlot = () => {
      const canvas = canvasRef.current
      if (!canvas) return

      // Set initial canvas size
      const { width, height } = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      canvas.width = width * dpr
      canvas.height = height * dpr

      // Create WebGL plot
      const wglp = new WebglPlot(canvas)
      wglpRef.current = wglp
      linesRef.current = {}

      // Create lines for each channel
      channels.forEach((ch: number) => {
        const line = new WebglLine(toColorRGBA(colors[ch]), 2000)
        line.lineSpaceX(-1, 2 / 2000)
        
        // Initialize with some default data (sin wave for example)
        for (let i = 0; i < line.numPoints; i++) {
          const x = (i / line.numPoints) * 4 * Math.PI
          line.setY(i, Math.sin(x) * 0.8)
        }

        linesRef.current[ch] = line
        wglp.addLine(line)
      })

      wglp.update()
      sweepRef.current = 0
      createGridLines()
    }
   useEffect(() => {
            const handleResize = () => {
                createGridLines();
                initWebglPlot();

            };
            window.addEventListener("resize", handleResize);
            return () => {
                window.removeEventListener("resize", handleResize);
            };
        }, [createGridLines,initWebglPlot]);
    // Recolour the lines when the theme switches, so they follow the theme tokens.
    // The latest colours are kept in a ref: the colors prop is a new object on every render.
    const colorsRef = useRef(colors)
    colorsRef.current = colors
    useEffect(() => watchTheme(() => {
      Object.entries(linesRef.current).forEach(([ch, line]) => {
        const c = colorsRef.current[Number(ch)]
        if (c) line.color = toColorRGBA(c)
      })
      wglpRef.current?.update()
    }), [])

    // 1) Initial setup effect
    useEffect(() => {
      initWebglPlot()

      // 2) Resize observer for responsive sizing
      const canvas = canvasRef.current
      if (!canvas) return

      const onResize = () => {
        const { width, height } = canvas.getBoundingClientRect()
        const dpr = window.devicePixelRatio || 1
        canvas.width = width * dpr
        canvas.height = height * dpr
        // Keep the WebGL drawing area the same size as the canvas, so the trace always runs
        // from the left edge to the right edge, even when the box changes size after start-up.
        wglpRef.current?.viewport(0, 0, canvas.width, canvas.height)
        wglpRef.current?.update()
      }

      const ro = new ResizeObserver(onResize)
      ro.observe(canvas)
      onResize() // Initial sizing

      return () => {
        ro.disconnect()
        wglpRef.current = null
        linesRef.current = {}
      }
    }, []) // Empty dependency array means this runs once on mount

    return (
      <div ref={containerRef} className="relative w-full h-full">

      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
            </div>

    )
  }
)

WebglPlotCanvas.displayName = 'WebglPlotCanvas'

export default WebglPlotCanvas