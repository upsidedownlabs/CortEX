'use client';
import React, { useEffect, useRef, useImperativeHandle, forwardRef, useCallback } from 'react';
import { WebglPlot, WebglLine } from 'webgl-plot';
import { toColorRGBA, watchTheme } from './themeColor';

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
        // Constants (could be props if needed)
        const samplingRate = 500
        const selectedBits = 10
        const theme = 'dark'
        const gridCreatedRef = useRef(false) // Track if grid has been created
        const createGridLines = useCallback(() => {
            if (!containerRef.current) return;

            // Clear existing grid lines if they exist
            const existingWrapper = containerRef.current.querySelector('.grid-lines-wrapper');
            if (existingWrapper) {
                containerRef.current.removeChild(existingWrapper);
            }

            const canvasWrapper = document.createElement("div");
            canvasWrapper.className = "grid-lines-wrapper absolute inset-0 pointer-events-none";

            const opacityDarkMajor = "0.2";
            const opacityDarkMinor = "0.05";
            const opacityLightMajor = "0.2";
            const opacityLightMinor = "0.1";
            const distanceminor = samplingRate * 0.04;
            const numGridLines = (Math.pow(2, selectedBits) * 4 / distanceminor);

            // Vertical lines - modified to show only one minor line between major lines
            const majorLineStepv = 10; // Original major line spacing
            const linesPerMajorSegmentv = 2; // 1 major + 1 minor line per segment
            const totalMajorSegmentsv = Math.ceil(numGridLines / majorLineStepv);
            const totalLinesv = totalMajorSegmentsv * linesPerMajorSegmentv;
            
            for (let j = 1; j < totalLinesv; j++) {
                // Check if this is a major line (every linesPerMajorSegment-th line)
                const isMajorLine = j % linesPerMajorSegmentv === 0;

                // Calculate the original position index
                const originalPositionIndex = (j / linesPerMajorSegmentv) * majorLineStepv;

                // Skip if we exceed the original numGridLines
                if (originalPositionIndex >= numGridLines) continue;

                const gridLineX = document.createElement("div");
                gridLineX.className = "absolute bg-[rgb(128,128,128)]";
                gridLineX.style.width = "var(--spacing-hair)";
                gridLineX.style.height = "100%";
                gridLineX.style.left = `${((originalPositionIndex / numGridLines) * 100).toFixed(3)}%`;
                gridLineX.style.opacity = isMajorLine
                    ? (darkMode ? opacityDarkMajor : opacityLightMajor)
                    : (darkMode ? opacityDarkMinor : opacityLightMinor);
                canvasWrapper.appendChild(gridLineX);
            }

            // Horizontal lines with labels
            const horizontalline = 35;
            const maxValue = 1400;
            // Calculate the step between major lines (5 units apart in your original code)
            const majorLineStep = 5;
            // We want only one minor line between major lines, so total lines per major segment is 2 (1 major + 1 minor)
            const linesPerMajorSegment = 2;
            // Total major segments is horizontalline / majorLineStep
            const totalMajorSegments = Math.ceil(horizontalline / majorLineStep);
            // New total lines is totalMajorSegments * linesPerMajorSegment
            const totalLines = totalMajorSegments * linesPerMajorSegment;

            for (let j = 1; j < totalLines; j++) {
                // Check if this is a major line (every linesPerMajorSegment-th line)
                const isMajorLine = j % linesPerMajorSegment === 0;

                // Calculate the original position index (j / linesPerMajorSegment * majorLineStep)
                const originalPositionIndex = (j / linesPerMajorSegment) * majorLineStep;

                // Only proceed if we haven't exceeded our original horizontalline count
                if (originalPositionIndex >= horizontalline) continue;

                const gridLineY = document.createElement("div");
                gridLineY.className = "absolute bg-[rgb(128,128,128)]";
                gridLineY.style.height = "var(--spacing-hair)";
                gridLineY.style.width = "100%";
                gridLineY.style.top = `${((originalPositionIndex / horizontalline) * 100).toFixed(3)}%`;

                gridLineY.style.opacity = isMajorLine
                    ? (darkMode ? opacityDarkMajor : opacityLightMajor)
                    : (darkMode ? opacityDarkMinor : opacityLightMinor);

                canvasWrapper.appendChild(gridLineY);
                if (isMajorLine) {
                    const labelValue = Math.round(maxValue - (originalPositionIndex / horizontalline) * maxValue);
                    if (labelValue % 400 === 0 || labelValue === 0 || labelValue === maxValue) {
                        const label = document.createElement("div");
                        label.className = "absolute text-axis font-semibold leading-none pointer-events-none";
                        label.style.right = "var(--spacing-optical)"; // on the right edge, clear of the heading on the top left
                        label.style.top = `${((originalPositionIndex / horizontalline) * 100).toFixed(3)}%`;
                        label.style.transform = "translateY(-50%)";
                        label.style.color = "var(--ink)";
                        label.textContent = labelValue.toString();
                        canvasWrapper.appendChild(label);
                    }
                }
            }

            containerRef.current.appendChild(canvasWrapper);
        }, [darkMode]);
        createGridLines();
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

        useEffect(() => {
            const handleResize = () => {
                createGridLines();

            };
            window.addEventListener("resize", handleResize);
            return () => {
                window.removeEventListener("resize", handleResize);
            };
        }, [createGridLines]);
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
            </div>
        );
    }
);

HRVPlotCanvas.displayName = 'HRVPlotCanvas';

export default HRVPlotCanvas;
