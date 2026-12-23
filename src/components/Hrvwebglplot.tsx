'use client';
import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { WebglPlot, WebglLine } from 'webgl-plot';
import { toColorRGBA, watchTheme } from './themeColor';
import { mountPlotGrid } from './plotGrid';

// HRV axis: the plot spans 0 ms at the bottom to MAX_HRV at the top (the range updateHRV maps).
// Labelled every 400 ms.
const MAX_HRV = 1500;
const AXIS_LABELS = [1200, 800, 400];

export type HRVPlotCanvasHandle = {
    /** Force a redraw of the plot */
    redraw: () => void;
    /** Push a new HRV value into the ring buffer */
    updateHRV: (hrv: number) => void;
    /** Get the canvas element */
    getCanvas: () => HTMLCanvasElement | null;
    darkMode: boolean;
};

type Props = {
    /** Number of points to display */
    numPoints?: number;
    /** Line colour: "#rrggbb" or a theme token such as "var(--sig-hrv)" */
    color?: string;
    darkMode?: boolean;
};


const HRVPlotCanvas = forwardRef<HRVPlotCanvasHandle, Props>(
    ({ numPoints = 2000, color = 'var(--sig-hrv)', darkMode = false }, ref) => {
        const canvasRef = useRef<HTMLCanvasElement>(null);
        const plotRef = useRef<WebglPlot | null>(null);
        const lineRef = useRef<WebglLine | null>(null);
        // Two copies of the trace, drawn half a hairline (--spacing-hair, in rem) above and below it,
        // make the thin WebGL line read as a thicker stroke. They only mirror the main line's values.
        const edgeLinesRef = useRef<{ line: WebglLine; sign: number }[]>([]);
        const sweepRef = useRef(0);

        // expose imperative methods
        useImperativeHandle(ref, () => ({
            redraw: () => plotRef.current?.update() ?? undefined,
            updateHRV: (hrv: number) => {
                const safeHRV = Math.max(0, Math.min(hrv, 1500));  // Clamp to safe range
                const a = (safeHRV - 750) * (2 / 1500);            // Normalize around 750ms

                const line = lineRef.current;
                if (!line) return;
                const idx = sweepRef.current;
                line.setY(idx, a);
                const canvasEl = canvasRef.current;
                // Offset = half a hairline, converted from rem to canvas pixels, then to clip space (2 units tall).
                const rootStyle = getComputedStyle(document.documentElement);
                const remPx = parseFloat(rootStyle.fontSize) || 16;
                const hairRem = parseFloat(rootStyle.getPropertyValue('--spacing-hair')) || 0.0625;
                const stroke = canvasEl && canvasEl.height > 0
                    ? ((hairRem * remPx / 2) * (window.devicePixelRatio || 1) * 2) / canvasEl.height
                    : 0;
                edgeLinesRef.current.forEach(({ line: edge, sign }) => edge.setY(idx, a + sign * stroke));
                sweepRef.current = (idx + 1) % line.numPoints;
                plotRef.current?.update();
            },
            getCanvas: () => canvasRef.current,
            darkMode: darkMode,
        }), [darkMode]);
       
        const containerRef = useRef<HTMLDivElement>(null)
        // Shared plot grid (plotGrid.ts): the same in every plot, whatever its size.
        useEffect(() => (containerRef.current ? mountPlotGrid(containerRef.current) : undefined), []);

        useEffect(() => {
            const canvas = canvasRef.current!;
            const resize = () => {
                const { width, height } = canvas.getBoundingClientRect();

                const dpr = window.devicePixelRatio || 1;
                canvas.width = width * dpr;
                canvas.height = height * dpr;

                const gl = canvas.getContext('webgl');
                if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
                plotRef.current?.update();
            };
            // observe container resizes
            const ro = new ResizeObserver(resize);
            ro.observe(canvas);
            // **initial** sizing
            resize();

            return () => {
                ro.disconnect();
            };
        }, []);

        // Update the initialization part in HRVPlotCanvas.tsx
        useEffect(() => {
            if (!canvasRef.current) return;
            const canvas = canvasRef.current;
            const plot = new WebglPlot(canvas);
            const line = new WebglLine(toColorRGBA(color), numPoints);

            // space X from -1 to 1
            line.lineSpaceX(-1, 2 / numPoints);

            // Initialize with 0 instead of NaN
            for (let i = 0; i < line.numPoints; i++) {
                line.setY(i, 0); // Changed from NaN to 0
            }


            const edges = [1, -1].map((sign) => {
                const edge = new WebglLine(toColorRGBA(color), numPoints);
                edge.lineSpaceX(-1, 2 / numPoints);
                for (let i = 0; i < edge.numPoints; i++) edge.setY(i, 0);
                plot.addLine(edge);
                return { line: edge, sign };
            });
            plot.addLine(line);
            edgeLinesRef.current = edges;
            plotRef.current = plot;
            lineRef.current = line;
            sweepRef.current = 0;

            plot.update();

            return () => {
                plotRef.current = null;
                lineRef.current = null;
                edgeLinesRef.current = [];
            };
        }, [numPoints, color]);

        // Recolour the trace when the theme switches, so it follows the theme token.
        useEffect(() => watchTheme(() => {
            const lines = [lineRef.current, ...edgeLinesRef.current.map((e) => e.line)];
            lines.forEach((l) => { if (l) l.color = toColorRGBA(color); });
            plotRef.current?.update();
        }), [color]);


        return (
            <div ref={containerRef} className="relative w-full h-full">

                <canvas
                    ref={canvasRef}
                    style={{ width: '100%', height: '100%', display: 'block' }}
                />
                {/* Axis values on the right edge, clear of the heading on the top left */}
                {AXIS_LABELS.map((v) => (
                    <div
                        key={v}
                        className="pointer-events-none absolute right-optical -translate-y-1/2 text-axis font-semibold leading-none text-ink"
                        style={{ top: `${((1 - v / MAX_HRV) * 100).toFixed(3)}%` }}
                    >
                        {v}
                    </div>
                ))}
            </div>
        );
    }
);

HRVPlotCanvas.displayName = 'HRVPlotCanvas';

export default HRVPlotCanvas;
