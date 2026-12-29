// app/SignalVisualizer.tsx
"use client";
import { useState, useRef, useCallback, useEffect, useLayoutEffect } from "react";
import { flushSync } from "react-dom";
import { useMotionValue } from "framer-motion";
import {
    ResponsiveContainer,
    RadarChart,
    PolarGrid,
    PolarAngleAxis,
    PolarRadiusAxis,
    Radar,
} from 'recharts';
import { Heart, Moon, Sun } from 'lucide-react';
import { useBleStream } from '../components/Bledata';
import WebglPlotCanvas from '../components/WebglPlotCanvas';
import Contributors from './Contributors';
import { HeartInfo, HemisphereInfo } from './CardInfo';
import { WebglPlotCanvasHandle } from "../components/WebglPlotCanvas";
import HRVPlotCanvas, { HRVPlotCanvasHandle } from '@/components/Hrvwebglplot'
import { StateIndicator, State } from "@/components/StateIndicator";
import { HemisphereBrain } from "@/components/HemisphereBrain";
import { HEADER_BTN_GHOST, HEADER_BTN_OUTLINE, HEADER_BTN_PRIMARY, HEADER_GHOST_GROUP_BLEED } from "./headerButton";
import { SessionResultsModal } from "../components/SessionResultsModal";
import { predictState } from "@/lib/stateClassifier";
import { MeditationSession } from '../components/MeditationSession';
import Link from "next/link";

// GitHub's own mark, mark-github-16 from GitHub's Octicons (github.com/primer/octicons, MIT).
// Lucide only has an outline version. The viewBox has a small margin so the mark is as wide as
// the outer edge of the lucide icons beside it.
const GithubMark = ({ className }: { className?: string }) => (
    <svg viewBox="-0.75 -0.75 17.5 17.5" fill="currentColor" className={className} aria-hidden="true">
        <path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656" />
    </svg>
);

// Signal colours are theme tokens (globals.css), so every plot, icon and legend dot follows the theme.
// EEG channel 0 (A0P) is on the right of the forehead, channel 1 (A1P) on the left; colours follow the side.
const CHANNEL_COLORS: Record<string, string> = {
    ch0: "var(--sig-eeg-r)", // EEG channel 0, right hemisphere
    ch1: "var(--sig-eeg-l)", // EEG channel 1, left hemisphere
    ch2: "var(--sig-ecg)", // ECG channel
};

const CARD = "rounded-card hairline border-edge bg-panel shadow-card";
// Shown in place of a value that is not available yet.
const NO_VALUE = "—";

// Live-trace strip at the bottom of the heart and both EEG cards: one shared size, so the three
// plots have identical height and sit on the same baseline across the row.
const PLOT_STRIP = "relative h-plot portrait:h-plot-portrait flex-none overflow-hidden rounded-2xl bg-chip";

type RadarPoint = { subject: string; value: number };

// Pentagon radar that fills its box exactly: the gap from the box edge to the top label (Delta)
// and to the bottom labels (Alpha, Beta) is the same, so the chart sits evenly between the
// "Electroencephalogram (EEG)" line above and the "Dominant" line below. Recharts only centres
// the pentagon itself, not its labels, so the labels are measured once the chart has drawn and
// the radius and centre are solved from the box size.
function FittedRadar({ data, color, name, rem, gridLines, axisColor }: {
    data: RadarPoint[];
    color: string;
    name: string;
    rem: number;
    gridLines: string;
    axisColor: string;
}) {
    const wrapRef = useRef<HTMLDivElement>(null);
    const [fit, setFit] = useState<{ cx: number; cy: number; r: number } | null>(null);

    useLayoutEffect(() => {
        const el = wrapRef.current;
        if (!el) return;
        let raf = 0;
        let tries = 0;
        const measure = () => {
            const grid = el.querySelector(".recharts-polar-grid");
            const labels = el.querySelectorAll(".recharts-polar-angle-axis text");
            const box = el.getBoundingClientRect();
            if (!grid || labels.length === 0 || box.width === 0 || box.height === 0) {
                if (tries++ < 30) raf = requestAnimationFrame(measure);
                return;
            }
            const g = grid.getBoundingClientRect();
            let top = Infinity, bottom = -Infinity, left = Infinity, right = -Infinity;
            labels.forEach((t) => {
                const b = t.getBoundingClientRect();
                top = Math.min(top, b.top); bottom = Math.max(bottom, b.bottom);
                left = Math.min(left, b.left); right = Math.max(right, b.right);
            });
            const extraT = Math.max(0, g.top - top), extraB = Math.max(0, bottom - g.bottom);
            const extraL = Math.max(0, g.left - left), extraR = Math.max(0, right - g.right);
            const tall = 1 + Math.cos(Math.PI / 5);      // pentagon height / radius
            const wide = 2 * Math.sin((2 * Math.PI) / 5); // pentagon width / radius
            const r = Math.max(0, Math.min(
                (box.height - extraT - extraB) / tall,
                (box.width - extraL - extraR) / wide,
            ));
            const slack = box.height - extraT - extraB - tall * r;
            const next = { cx: box.width / 2 + (extraL - extraR) / 2, cy: extraT + slack / 2 + r, r };
            setFit((prev) =>
                prev && Math.abs(prev.cx - next.cx) < 0.5 && Math.abs(prev.cy - next.cy) < 0.5 && Math.abs(prev.r - next.r) < 0.5
                    ? prev
                    : next,
            );
        };
        const schedule = () => {
            cancelAnimationFrame(raf);
            tries = 0;
            raf = requestAnimationFrame(measure);
        };
        const ro = new ResizeObserver(schedule);
        ro.observe(el);
        schedule();
        return () => {
            ro.disconnect();
            cancelAnimationFrame(raf);
        };
    }, [rem]);

    return (
        <div ref={wrapRef} className="h-full w-full">
            <ResponsiveContainer width="100%" height="100%">
                <RadarChart
                    data={data}
                    cx={fit ? fit.cx : "50%"}
                    cy={fit ? fit.cy : "50%"}
                    outerRadius={fit ? fit.r : "65%"}
                >
                    <PolarGrid strokeDasharray={`${rem * 0.125} ${rem * 0.1875}`} stroke={gridLines} strokeWidth={rem * 0.0625} />
                    <PolarAngleAxis
                        dataKey="subject"
                        tick={{ fill: axisColor, fontSize: rem * 0.9375, fontWeight: 500 }}
                    />
                    <PolarRadiusAxis domain={[0, "auto"]} tick={false} axisLine={false} tickLine={false} />
                    <Radar
                        name={name}
                        dataKey="value"
                        stroke={color}
                        strokeWidth={rem * 0.11}
                        fill={color}
                        fillOpacity={0.22}
                        dot={{ fill: color, strokeWidth: rem * 0.0625, r: rem * 0.125 }}
                    />
                </RadarChart>
            </ResponsiveContainer>
        </div>
    );
}


// Current root font size in CSS pixels (1rem). Needed only for chart libraries that take plain
// numbers; it follows window resizes and zoom because the root size is fluid (see globals.css).
function useRootRem() {
    const [rem, setRem] = useState(16);
    useEffect(() => {
        const update = () => setRem(parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
        update();
        window.addEventListener("resize", update);
        return () => window.removeEventListener("resize", update);
    }, []);
    return rem;
}

export default function SignalVisualizer() {
    const [darkMode, setDarkMode] = useState(true);

    // Restore the saved theme (dark by default) after mount, then mirror it onto <html>
    // so Tailwind `dark:` classes and portal content (dialogs) follow the same switch.
    useEffect(() => {
        let saved: string | null = null;
        try {
            saved = localStorage.getItem("cortex-theme");
        } catch {
            /* storage unavailable */
        }
        if (saved === "dark" || saved === "light") {
            setDarkMode(saved === "dark");
        } else {
            setDarkMode(true); // dark is the default theme
        }
    }, []);

    useEffect(() => {
        document.documentElement.classList.toggle("dark", darkMode);
    }, [darkMode]);

    const canvaseeg1Ref = useRef<WebglPlotCanvasHandle>(null);
    const canvaseeg2Ref = useRef<WebglPlotCanvasHandle>(null);
    const canvasecgRef = useRef<WebglPlotCanvasHandle>(null);
    const buf0Ref = useRef<number[]>([]);
    const buf1Ref = useRef<number[]>([]);
    const radarDataCh0Ref = useRef<{ subject: string; value: number }[]>([]);
    const radarDataCh1Ref = useRef<{ subject: string; value: number }[]>([]);
    const workerRef = useRef<Worker | null>(null);
    const dataProcessorWorkerRef = useRef<Worker | null>(null);
    // Animation state
    const [isBeating, setIsBeating] = useState(false);
    const [displayState, setDisplayState] = useState<State>("no_data");
    const stateWindowRef = useRef<{ state: State; timestamp: number }[]>([]);
    const lastStateUpdateRef = useRef<number>(0);
    const connectionStartRef = useRef<number | null>(null);
    const [sessionResults, setSessionResults] = useState<{
        duration: number;
        averages: {
            alpha: number;
            beta: number;
            theta: number;
            delta: number;
            symmetry: number;
        };
        mentalState: string;
        stateDescription: string;
        focusScore: string;
        symmetry: string;
        data: typeof sessionDataRef.current;
        dominantBands: Record<string, number>;
        mostFrequent: string;
        convert: (ticks: number) => string;
        avgSymmetry: string;
        formattedDuration: string;
        statePercentages: Record<string, string>;
        goodMeditationPct: string;
        weightedEEGScore: number;
        averageHRV: number;  
        averageBPM: number;   
    } | null>(null);
    // 1) Create refs for each display element
    const currentRef = useRef<HTMLDivElement>(null);
    const highRef = useRef<HTMLDivElement>(null);
    const lowRef = useRef<HTMLDivElement>(null);
    const avgRef = useRef<HTMLDivElement>(null);
    const bpmWorkerRef = useRef<Worker | null>(null);
    // new HRV refs
    const hrvRef = useRef<HTMLSpanElement>(null);
    const hrvHighRef = useRef<HTMLSpanElement>(null);
    const hrvLowRef = useRef<HTMLSpanElement>(null);
    const hrvAvgRef = useRef<HTMLSpanElement>(null);
    const hrvplotRef = useRef<HRVPlotCanvasHandle>(null);
    const leftMV = useMotionValue(0);
    const rightMV = useMotionValue(0);
    // onNewECG: buffer ECG and every 500 samples (1 s) send to BPM worker ---
    const ecgBufRef = useRef<number[]>([]);
    const [viewMode, setViewMode] = useState<"radar" | "meditation">("radar");
    const [selectedGoal, setSelectedGoal] = useState<"anxiety" | "meditation" | "sleep">("anxiety");
    const [showResults, setShowResults] = useState(false);
    const lastBPMRef = useRef<number | null>(null);
    const lastHRVRef = useRef<number | null>(null);

    const selectedGoalRef = useRef(selectedGoal);

    useEffect(() => {
        selectedGoalRef.current = selectedGoal;
    }, [selectedGoal]);

    const [calmScore, setCalmScore] = useState<number | null>(null);
    const sessionDataRef = useRef<{ timestamp: number; alpha: number; beta: number; theta: number; delta: number, symmetry: number }[]>([]);
    const isMeditatingRef = useRef(false); // Add this line to define isMeditatingRef
    const SAMPLE_RATE = 500;
    const FFT_SIZE = 256;

    const sampleCounterRef = useRef(0);

    // Create beating heart animation effect
    useEffect(() => {
        const interval = setInterval(() => {
            setIsBeating(true);
            setTimeout(() => setIsBeating(false), 200);
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    const datastream = useCallback((data: number[]) => {
        // Only send raw data to worker (no direct canvas updates)
        dataProcessorWorkerRef.current?.postMessage({
            command: "process",
            rawData: {
                counter: data[0],
                raw0: data[1], // EEG 1
                raw1: data[2], // EEG 2
                raw2: data[3], // ECG
            },
        });

    }, []);

    const { connected, connect, disconnect } = useBleStream(datastream);


    // inside your component, before the return:
    const bandData = [
        { subject: "Delta", value: 0 },
        { subject: "Theta", value: 0 },
        { subject: "Alpha", value: 0 },
        { subject: "Beta", value: 0 },
        { subject: "Gamma", value: 0 },
    ];
    // 2. Let the worker's onmessage handle ALL visualization updates
    useEffect(() => {
        const worker = new Worker(
            new URL("../webworker/dataProcessor.worker.ts", import.meta.url),
            { type: "module" }
        );
        worker.onmessage = (e) => {
            if (e.data.type === "processedData") {
                const { counter, eeg0, eeg1, ecg } = e.data.data;
                canvaseeg1Ref.current?.updateData([counter, eeg0, 1]);
                canvaseeg2Ref.current?.updateData([counter, eeg1, 2]);
                canvasecgRef.current?.updateData([counter, ecg, 3]);
                onNewSample(eeg0, eeg1); // For radar charts
            }

        };
        dataProcessorWorkerRef.current = worker;
        return () => worker.terminate();
    }, []);

    useEffect(() => {
        const w = new Worker(
            new URL("../webworker/bandPower.worker.ts", import.meta.url),
            { type: "module" }
        );

        w.onmessage = (
            e: MessageEvent<{
                smooth0: Record<string, number>;
                smooth1: Record<string, number>;
            }>
        ) => {
            const { smooth0, smooth1 } = e.data;

            // Radar data
            leftMV.set(smooth0.beta);
            rightMV.set(smooth1.beta);

            function capitalize(subject: string): string {
                return subject.charAt(0).toUpperCase() + subject.slice(1);
            }

            radarDataCh0Ref.current = Object.entries(smooth0).map(
                ([subject, value]) => ({ subject: capitalize(subject), value })
            );

            radarDataCh1Ref.current = Object.entries(smooth1).map(
                ([subject, value]) => ({ subject: capitalize(subject), value })
            );

            let score = 0;
            const goal = selectedGoalRef.current;

            if (goal === "anxiety") {
                score = (Number(smooth0.alpha) + Number(smooth1.alpha)) / (Number(smooth0.beta) + Number(smooth1.beta) + 0.001);
            } else if (goal === "meditation") {
                score = (smooth0.theta + smooth1.theta) / 2;
            } else if (goal === "sleep") {
                score = (smooth0.delta + smooth1.delta) / 2;
            }

            const currentData = {
                timestamp: Date.now(),
                alpha: (smooth0.alpha + smooth1.alpha) / 2,
                beta: (smooth0.beta + smooth1.beta) / 2,
                theta: (smooth0.theta + smooth1.theta) / 2,
                delta: (smooth0.delta + smooth1.delta) / 2,
                symmetry: Math.abs(smooth0.alpha - smooth1.alpha),
                bpm: lastBPMRef.current ?? null,
                hrv: lastHRVRef.current ?? null,
            };

            // ✅ Only record data if meditating
            if (isMeditatingRef.current) {
                sessionDataRef.current.push(currentData);
            }

            setCalmScore(score);
        };

        workerRef.current = w;

        return () => {
            w.terminate();
        };
    }, []);


    const onNewSample = useCallback((eeg0: number, eeg1: number) => {
        buf0Ref.current.push(eeg0);
        buf1Ref.current.push(eeg1);
        sampleCounterRef.current++;

        // Maintain a rolling buffer of 256 samples
        if (buf0Ref.current.length > FFT_SIZE) {
            buf0Ref.current.shift();
            buf1Ref.current.shift();
        }

        // Run FFT every 10 samples (≈ every 20ms at 500Hz)
        if (sampleCounterRef.current % 10 === 0 && buf0Ref.current.length === FFT_SIZE) {
            workerRef.current?.postMessage({
                eeg0: [...buf0Ref.current],
                eeg1: [...buf1Ref.current],
                sampleRate: SAMPLE_RATE,
                fftSize: FFT_SIZE,
            });
        }
    }, []);

    const onNewECG = useCallback((ecg: number) => {
        ecgBufRef.current.push(ecg);
        // keep last 4 s @500 Hz = 2500 samples
        if (ecgBufRef.current.length > 2500) {
            ecgBufRef.current.shift();
        }
        // every full second → 500 new samples
        if (ecgBufRef.current.length % 500 === 0) {
            bpmWorkerRef.current?.postMessage({
                ecgBuffer: [...ecgBufRef.current],
                sampleRate: 500,
            });
        }
    }, []);

    useEffect(() => {
        const worker = new Worker(
            new URL("../webworker/bpm.worker.ts", import.meta.url),
            { type: "module" }
        );

        const bpmWindow: number[] = [];
        const windowSize = 5;
        let displayedBPM: number | null = null;
        const maxChange = 2;

        worker.onmessage = (
            e: MessageEvent<{
                bpm: number | null;
                high: number | null;
                low: number | null;
                avg: number | null;
                peaks: number[];
                hrv: number | null;
                hrvHigh: number | null;
                hrvLow: number | null;
                hrvAvg: number | null;
                sdnn: number;      // true SDNN from worker
                rmssd: number;     // latest RMSSD from worker
                pnn50: number;     // pNN50 from worker
            }>
        ) => {
            const { bpm, high, low, avg, hrv, hrvHigh, hrvLow, hrvAvg, sdnn, rmssd, pnn50 } = e.data;


            if (hrv !== null && !isNaN(hrv)) {
                hrvplotRef.current?.updateHRV(hrv);
            }

            // Update BPM values
            if (bpm !== null) {
                bpmWindow.push(bpm);
                if (bpmWindow.length > windowSize) bpmWindow.shift();
                const avgBPM = bpmWindow.reduce((a, b) => a + b, 0) / bpmWindow.length;
                if (displayedBPM === null) displayedBPM = avgBPM;
                else {
                    const diff = avgBPM - displayedBPM;
                    displayedBPM += Math.sign(diff) * Math.min(Math.abs(diff), maxChange);
                }
                if (currentRef.current) currentRef.current.textContent = `${Math.round(displayedBPM)}`;
            } else {
                bpmWindow.length = 0;
                displayedBPM = null;
                if (currentRef.current) currentRef.current.textContent = NO_VALUE;
            }

            if (highRef.current) highRef.current.textContent = high !== null ? `${high}` : NO_VALUE;
            if (lowRef.current) lowRef.current.textContent = low !== null ? `${low}` : NO_VALUE;
            if (avgRef.current) avgRef.current.textContent = avg !== null ? `${avg}` : NO_VALUE;

            // Update HRV values
            if (hrvRef.current) hrvRef.current.textContent = hrv !== null ? `${hrv}` : NO_VALUE;
            if (hrvHighRef.current) hrvHighRef.current.textContent = hrvHigh !== null ? `${hrvHigh}` : NO_VALUE;
            if (hrvLowRef.current) hrvLowRef.current.textContent = hrvLow !== null ? `${hrvLow}` : NO_VALUE;
            if (hrvAvgRef.current) hrvAvgRef.current.textContent = hrvAvg !== null ? `${hrvAvg}` : NO_VALUE;


            const currentState = predictState({ sdnn, rmssd, pnn50 });

            // State window management for 5-second updates
            const now = Date.now();

            // Initialize connection time
            if (connectionStartRef.current === null) {
                connectionStartRef.current = now;
                lastStateUpdateRef.current = now;
            }

            if (bpm !== null) lastBPMRef.current = bpm;
            if (hrv !== null) lastHRVRef.current = hrv;

            // Add current state to window
            stateWindowRef.current.push({
                state: currentState,
                timestamp: now
            });

            // Configuration - easy to change
            const STATE_UPDATE_INTERVAL = 5000; // 5 seconds in milliseconds
            const fiveSecondsAgo = now - STATE_UPDATE_INTERVAL;
            stateWindowRef.current = stateWindowRef.current.filter(
                item => item.timestamp >= fiveSecondsAgo
            );

            // Check if it's time to update display state (every 5 seconds)
            const timeSinceLastUpdate = now - lastStateUpdateRef.current;
            const timeSinceConnection = now - connectionStartRef.current;

            if (timeSinceConnection < STATE_UPDATE_INTERVAL) {
                // Show "no_data" for first 5 seconds
                setDisplayState("no_data");
            } else if (timeSinceLastUpdate >= STATE_UPDATE_INTERVAL) {
                // Update display state every 5 seconds
                if (stateWindowRef.current.length > 0) {
                    // Count frequency of each state in the last 5 seconds
                    const stateCounts: Record<string, number> = {};
                    stateWindowRef.current.forEach(item => {
                        stateCounts[item.state] = (stateCounts[item.state] || 0) + 1;
                    });

                    // Find the most dominant state
                    const dominantState = Object.entries(stateCounts).reduce((a, b) =>
                        a[1] > b[1] ? a : b
                    )[0] as State;

                    setDisplayState(dominantState);
                    lastStateUpdateRef.current = now;

                }
            }

        };


        bpmWorkerRef.current = worker;

        return () => {
            worker.terminate();
        };
    }, []);

    useEffect(() => {
        isMeditatingRef.current = viewMode === "meditation";
    }, [viewMode]);

    useEffect(() => {
        if (connected) {
            // Reset all state tracking when device connects
            connectionStartRef.current = Date.now();
            lastStateUpdateRef.current = Date.now();
            stateWindowRef.current = [];
            setDisplayState("no_data");
        } else {
            // Reset when device disconnects
            connectionStartRef.current = null;
            lastStateUpdateRef.current = 0;
            stateWindowRef.current = [];
            setDisplayState("no_data");
        }
    }, [connected]);


    // 5) Hook into your existing dataProcessor worker
    useEffect(() => {
        const dp = dataProcessorWorkerRef.current!;
        const handler = (e: MessageEvent) => {
            if (e.data.type === "processedData") {
                const { eeg0, eeg1, ecg } = e.data.data;
                onNewSample(eeg0, eeg1);
                onNewECG(ecg);
            }
        };
        dp.addEventListener("message", handler);
        return () => {
            dp.removeEventListener("message", handler);
        };
    }, [onNewSample, onNewECG]);

    // 1rem in CSS pixels. The radar chart draws SVG text and strokes in plain user units, so they
    // are scaled from the live root font size to stay in proportion with the rest of the UI.
    const rem = useRootRem();
    const gridLines = "var(--plot-grid)";
    const axisColor = "var(--plot-axis)";

    const toggleTheme = () => {
        const next = !darkMode;
        // Switch with colour transitions off, so the whole page changes on the same frame;
        // they come back two frames later, once the new colours are painted.
        const root = document.documentElement;
        root.classList.add("theme-switching");
        root.classList.toggle("dark", next);
        flushSync(() => setDarkMode(next));
        requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-switching")));
        try {
            localStorage.setItem("cortex-theme", next ? "dark" : "light");
        } catch {
            /* storage unavailable: theme just won't persist */
        }
    };

    const renderRadar = (data: { subject: string; value: number }[], color: string, name: string) => (
        <FittedRadar
            data={data.length ? data : bandData}
            color={color}
            name={name}
            rem={rem}
            gridLines={gridLines}
            axisColor={axisColor}
        />
    );

    // Strongest band of the smoothed spectrum, shown under each radar.
    const dominantBand = (data: { subject: string; value: number }[]) =>
        data.length ? data.reduce((a, b) => (b.value > a.value ? b : a)).subject : NO_VALUE;

    const renderHemisphere = (opts: {
        title: string;
        code: string;
        color: string;
        data: { subject: string; value: number }[];
        canvasRef: React.Ref<WebglPlotCanvasHandle>;
        channel: number;
        pin: string;
        side: "left" | "right";
    }) => (
        <section className={`${CARD} flex min-h-0 min-w-0 flex-col gap-card p-card`} aria-label={opts.title}>
            <div className="flex-none">
                {/* Brain icon after the title, centred on the title line in a zero-height box so the row stays the title's height.
                    Hover info at the top right; it opens under this row. */}
                <div className="relative flex items-center justify-between gap-inner">
                    <div className="flex items-center gap-tight">
                        <h2 className="title-trim font-display text-xl font-medium leading-none tracking-tight">{opts.title}</h2>
                        <div className="flex h-0 items-center">
                            <HemisphereBrain side={opts.side} color={opts.color} className="h-title w-title" />
                        </div>
                    </div>
                    <HemisphereInfo side={opts.side} code={opts.code} pin={opts.pin} />
                </div>
                <p className="mt-tight text-label text-ink-muted">Electroencephalogram (EEG)</p>
            </div>
            <div className="relative min-h-0 flex-1">
                <div className="absolute inset-0">{renderRadar(opts.data, opts.color, opts.code)}</div>
            </div>
            {/* Footer block: caption and plot stay together, 0.75rem apart */}
            <div className="flex flex-none flex-col gap-inner">
                <div className="flex flex-none items-baseline gap-1.5 text-body text-ink-muted">
                    <span>Dominant</span>
                    <span className="font-semibold text-ink">{dominantBand(opts.data)}</span>
                </div>
                <div className={PLOT_STRIP}>
                    <div className="absolute inset-0">
                        {/* Keyed by channel: the plot builds its line once, for the channel it mounts with */}
                        <WebglPlotCanvas
                            key={opts.channel}
                            ref={opts.canvasRef}
                            channels={[opts.channel]}
                            colors={{ [opts.channel]: opts.color }}
                            gridnumber={50}
                        />
                    </div>
                    <span className="pointer-events-none absolute left-inner top-inner text-label font-semibold tracking-wider text-ink-muted">
                        EEG
                    </span>
                    <span className="pointer-events-none absolute right-inner top-inner flex items-center gap-1.5 text-label font-semibold tracking-wider text-ink-muted">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: opts.color }} />
                        {opts.code}
                    </span>
                </div>
            </div>
        </section>
    );

    return (
        // Single-screen layout: the page is exactly the window size and never scrolls. All sizes are
        // in rem and the root font size follows the window (see globals.css), so the layout is the
        // same at every screen size, resolution and zoom level.
        <div className="flex h-dvh w-full flex-col overflow-hidden bg-app text-sm text-ink">
            {/* Header: wordmark on the left, connection centred, theme + info on the right */}
            <header className="grid flex-none grid-cols-[1fr_auto_1fr] items-center gap-inner px-page py-page">
                <h1 className="font-display text-wordmark font-semibold tracking-tight">
                    Cort<span className="text-brand-ink">EX</span>
                </h1>

                <div className="flex items-center gap-tight">
                    <button
                        type="button"
                        onClick={connected ? disconnect : connect}
                        title={connected ? "NPG Lite connected" : "Not connected"}
                        className={connected ? HEADER_BTN_OUTLINE : HEADER_BTN_PRIMARY}
                    >
                        <span
                            aria-hidden="true"
                            className={`h-2.5 w-2.5 flex-none rounded-full ${connected ? "bg-ok" : "bg-btn-fg opacity-50"}`}
                        />
                        {connected ? "Disconnect" : "Connect"}
                    </button>
                </div>

                <div className={`flex justify-end gap-tight ${HEADER_GHOST_GROUP_BLEED}`}>
                    <Link
                        href="https://github.com/upsidedownlabs/CortEX"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="CortEX on GitHub"
                        title="CortEX on GitHub"
                        className={HEADER_BTN_GHOST}
                    >
                        <GithubMark className="h-5 w-5" />
                    </Link>
                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                        className={HEADER_BTN_GHOST}
                    >
                        {darkMode ? <Sun className="h-5 w-5" strokeWidth={2} /> : <Moon className="h-5 w-5" strokeWidth={2} />}
                    </button>
                    <Contributors />
                </div>
            </header>

            <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-page px-page pb-page portrait:grid-cols-2 portrait:grid-rows-[minmax(0,1.45fr)_minmax(0,1fr)]">
                {renderHemisphere({
                    title: "Left hemisphere",
                    side: "left",
                    code: "CH1",
                    pin: "A1P",
                    color: CHANNEL_COLORS.ch1,
                    data: radarDataCh1Ref.current,
                    canvasRef: canvaseeg2Ref,
                    channel: 1,
                })}

                {/* Centre: meditation session on top, heart below */}
                <div className="flex min-h-0 min-w-0 flex-col gap-page portrait:order-first portrait:col-span-2">
                    <section
                        className={`${CARD} flex flex-none flex-col p-card`}
                        style={{ background: "var(--hero)" }}
                        aria-label="Meditation session"
                    >
                        <MeditationSession
                            connected={connected}
                            onStartSession={() => {
                                sessionDataRef.current = [];
                                isMeditatingRef.current = true;
                            }}
                            onEndSession={() => {
                                isMeditatingRef.current = false;
                            }}
                            sessionData={sessionDataRef.current}
                            darkMode={darkMode}
                            sessionResults={sessionResults}
                            setSessionResults={setSessionResults}
                            setShowResults={setShowResults}
                            renderSessionResults={(results) => (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => setSessionResults(null)}
                                        className="min-h-control min-w-0 flex-auto cursor-pointer whitespace-nowrap rounded-full px-1 text-label font-semibold text-ink hover:bg-panel"
                                    >
                                        New session
                                    </button>

                                    {showResults && (
                                        <SessionResultsModal
                                            results={results}
                                            data={sessionDataRef.current}
                                            darkMode={darkMode}
                                            onClose={() => setShowResults(false)}
                                        />
                                    )}
                                </>
                            )}
                        />
                    </section>

                    <section
                        className={`${CARD} flex min-h-0 flex-1 flex-col gap-card p-card`}
                        aria-label="Heart"
                    >
                        <div className="relative flex flex-none items-center justify-between gap-inner">
                            {/* Heart icon after the title, like the brain icons: centred on the title line in a zero-height box */}
                            <div className="flex items-center gap-tight">
                                <h2 className="title-trim font-display text-xl font-medium leading-none">Heart</h2>
                                <div className="flex h-0 items-center">
                                    <Heart
                                        className={`h-title w-title text-red-600 transition-transform duration-200 dark:text-red-400 ${connected && isBeating ? "scale-125" : "scale-100"}`}
                                        fill={connected && isBeating ? "currentColor" : "none"}
                                        strokeWidth={1.75}
                                    />
                                </div>
                            </div>
                            {/* State chip (only while connected), then the hover info at the top right; both in zero-height boxes, centred on the title line */}
                            <div className="flex items-center gap-inner">
                                {connected && (
                                    <div className="flex h-0 items-center">
                                        <StateIndicator state={displayState} />
                                    </div>
                                )}
                                <HeartInfo />
                            </div>
                        </div>

                        {/* Readouts: BPM, HRV and the HRV trend. Same tile: label on top, 0.75rem padding all round.
                            Three equal tiles at any window size. */}
                        <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-[minmax(0,1fr)] gap-inner">
                            <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-chip p-inner">
                                <div className="text-label font-semibold tracking-wider text-ink-muted">HEART RATE</div>
                                <div className="mt-auto flex flex-col gap-tight">
                                    <div className="flex items-baseline gap-1.5">
                                        <span ref={currentRef} className="font-display text-stat font-medium leading-none tracking-tight tabular-nums">{NO_VALUE}</span>
                                        <span className="text-sm text-ink-muted">BPM</span>
                                    </div>
                                    <div className="flex flex-col whitespace-nowrap text-axis leading-tight tabular-nums">
                                        <div className="flex gap-tight">
                                            <span className="text-ink-muted">avg</span>
                                            <span ref={avgRef} className="font-semibold text-brand-ink">{NO_VALUE}</span>
                                        </div>
                                        {/* low–high range */}
                                        <div className="flex gap-hair font-semibold"><span ref={lowRef}>{NO_VALUE}</span><span className="text-ink-muted">–</span><span ref={highRef}>{NO_VALUE}</span></div>
                                    </div>
                                </div>
                            </div>
                            <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-chip p-inner" title="HRV: current (ms), average, and low–high range">
                                <div className="text-label font-semibold tracking-wider text-ink-muted">HRV</div>
                                <div className="mt-auto flex flex-col gap-tight">
                                    <div className="flex items-baseline gap-1.5">
                                        <span ref={hrvRef} className="font-display text-stat font-medium leading-none tracking-tight tabular-nums">{NO_VALUE}</span>
                                        <span className="text-sm text-ink-muted">ms</span>
                                    </div>
                                    <div className="flex flex-col whitespace-nowrap text-axis leading-tight tabular-nums">
                                        <div className="flex gap-tight">
                                            <span className="text-ink-muted">avg</span>
                                            <span ref={hrvAvgRef} className="font-semibold text-brand-ink">{NO_VALUE}</span>
                                        </div>
                                        {/* low–high range */}
                                        <div className="flex gap-hair font-semibold"><span ref={hrvLowRef}>{NO_VALUE}</span><span className="text-ink-muted">–</span><span ref={hrvHighRef}>{NO_VALUE}</span></div>
                                    </div>
                                </div>
                            </div>
                            <div className="relative min-w-0 overflow-hidden rounded-2xl bg-chip">
                                {/* Like the ECG and EEG strips: the plot fills the whole tile, label on top left */}
                                <div className="absolute inset-0">
                                    <HRVPlotCanvas
                                        ref={hrvplotRef}
                                        numPoints={2000}
                                        color="var(--sig-hrv)"
                                        darkMode={darkMode}
                                    />
                                </div>
                                <span className="pointer-events-none absolute left-inner top-inner text-label font-semibold tracking-wider text-ink-muted">
                                    HRV
                                </span>
                            </div>
                        </div>

                        {/* ECG: same size and baseline as the two EEG strips */}
                        <div className={PLOT_STRIP}>
                            <div className="absolute inset-0">
                                <WebglPlotCanvas
                                    ref={canvasecgRef}
                                    channels={[2]} // ECG Channel 2
                                    colors={{ 2: CHANNEL_COLORS.ch2 }}
                                    gridnumber={50}
                                />
                            </div>
                            <span className="pointer-events-none absolute left-inner top-inner text-label font-semibold tracking-wider text-ink-muted">
                                ECG
                            </span>
                            <span className="pointer-events-none absolute right-inner top-inner flex items-center gap-1.5 text-label font-semibold tracking-wider text-ink-muted">
                                <span className="h-1.5 w-1.5 rounded-full" style={{ background: CHANNEL_COLORS.ch2 }} />
                                CH2
                            </span>
                        </div>
                    </section>
                </div>

                {renderHemisphere({
                    title: "Right hemisphere",
                    side: "right",
                    code: "CH0",
                    pin: "A0P",
                    color: CHANNEL_COLORS.ch0,
                    data: radarDataCh0Ref.current,
                    canvasRef: canvaseeg1Ref,
                    channel: 0,
                })}
            </main>

            {/* Footer: copyright on the left, links on the right */}
            <footer className="flex flex-none items-center justify-between gap-card hairline-t border-divider px-page py-inner text-label text-ink-muted">
                <span className="whitespace-nowrap">
                    CortEX | &copy; {new Date().getFullYear()}{" "}
                    <Link className="underline-offset-4 hover:underline" href="https://upsidedownlabs.tech/" target="_blank" rel="noopener noreferrer">
                        Upside Down Labs
                    </Link>
                </span>
                <nav className="flex items-center gap-card whitespace-nowrap">
                    <Link
                        className="underline-offset-4 hover:underline"
                        target="_blank"
                        rel="noopener noreferrer"
                        href="https://docs.upsidedownlabs.tech/guides/index.html"
                    >
                        Guides
                    </Link>
                    <Link
                        className="underline-offset-4 hover:underline"
                        href="https://www.upsidedownlabs.in/shop"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Store
                    </Link>
                </nav>
            </footer>
        </div>
    );
}
