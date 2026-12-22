// components/SessionResultsModal.tsx
"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import { Activity, BedDouble, Brain, Circle, Flower2, Leaf, Moon, Star, Target, TriangleAlert } from "lucide-react";
import MeditationWaveform from "./MeditationWaveform";

type SessionData = {
    timestamp: number;
    alpha: number;
    beta: number;
    theta: number;
    delta: number;
    symmetry: number;
};

export type SessionTrend = { label: string; text: string; color: string; Icon: LucideIcon };

export type SessionResultsView = {
    mostFrequent: string;
    avgSymmetry: string;
    duration: string;
    statePercentages: Record<string, string>;
    goodMeditationPct: string;
    averageHRV: number;
    averageBPM: number;
    trends?: SessionTrend[];
};

// Post-session summary dialog.
// Sized in rem (see globals.css), so it always fits inside the window at any size or zoom and
// never needs to scroll: the same fixed layout is simply scaled with the rest of the UI.
export function SessionResultsModal({
    results,
    data,
    darkMode,
    onClose,
}: {
    results: SessionResultsView;
    data: SessionData[];
    darkMode: boolean;
    onClose: () => void;
}) {
    const symmetryValue = Number(results.avgSymmetry);
    const goodPct = Number(results.goodMeditationPct);

    const headline =
        results.mostFrequent === "alpha" ? { Icon: Flower2, text: "Deep Relaxation" } :
            results.mostFrequent === "theta" ? { Icon: BedDouble, text: "Profound Meditation" } :
                results.mostFrequent === "beta" ? { Icon: Target, text: "Active Focus" } :
                    results.mostFrequent === "delta" ? { Icon: Moon, text: "Restful State" } : { Icon: Circle, text: "Balanced State" };
    const HeadlineIcon = headline.Icon;
    const verdict =
        goodPct >= 75 ? { Icon: Star, text: "Excellent Session!" } :
            goodPct >= 50 ? { Icon: Leaf, text: "Great Progress!" } : { Icon: TriangleAlert, text: "Keep Practicing!" };
    const VerdictIcon = verdict.Icon;

    const alphaPct = results.statePercentages.Relaxed;
    const thetaPct = results.statePercentages["Meditation"];
    const betaPct = results.statePercentages.Focused;
    const dominantText =
        results.mostFrequent === "alpha" ? "a calm, relaxed state" :
            results.mostFrequent === "theta" ? "a deeply meditative state" :
                results.mostFrequent === "beta" ? "an alert or focused state" :
                    "a restful, sleepy state";
    const symmetryText =
        Math.abs(symmetryValue) < 0.05
            ? "showed balanced brain hemisphere activity"
            : symmetryValue > 0
                ? "showed left hemisphere dominance (analytical thinking)"
                : "showed right hemisphere dominance (creative thinking)";
    const feedback =
        Number(betaPct) > 30
            ? "Consider focusing on breath awareness to reduce mental chatter in future sessions."
            : Number(thetaPct) > 40
                ? "Excellent deep meditation achieved! You're developing strong mindfulness skills."
                : "Good foundation building. Regular practice will deepen your meditative states.";

    const sessionMinutes =
        data.length > 1
            ? Math.floor((data[data.length - 1].timestamp - data[0].timestamp) / 60000)
            : 0;

    const tile = "rounded-xl hairline border-edge bg-chip px-2 py-2 text-center";
    const tileLabel = "text-xs font-semibold uppercase tracking-wider text-ink-muted";

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Session results"
                onClick={(e) => e.stopPropagation()}
                className="flex flex-col gap-3 overflow-hidden rounded-3xl hairline border-edge bg-panel p-5 text-ink shadow-2xl landscape:h-dialog-h landscape:w-dialog-w portrait:h-dialog-h-portrait portrait:w-dialog-w-portrait"
            >
                {/* Header */}
                <div className="flex flex-none items-center justify-between gap-4">
                    <h2 className="font-display text-xl font-semibold text-brand-ink">
                        Session Complete: Meditation Insights
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="min-h-field cursor-pointer rounded-lg hairline border-edge-strong bg-panel px-4 text-sm font-semibold hover:bg-chip"
                    >
                        Close
                    </button>
                </div>

                <div className="grid min-h-0 flex-1 grid-cols-2 gap-5">
                    {/* Left: phases chart + brainwave analysis */}
                    <div className="flex min-h-0 min-w-0 flex-col gap-3">
                        <div className="min-h-0 flex-1">
                            <MeditationWaveform data={data} sessionDuration={sessionMinutes} darkMode={darkMode} />
                        </div>
                        <div className="flex-none">
                            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-brand-ink"><Brain className="h-4 w-4" strokeWidth={2} aria-hidden="true" />Brainwave Analysis</h3>
                            <div className="grid grid-cols-2 gap-2">
                                {Object.entries(results.statePercentages).map(([state, pct]) => (
                                    <div
                                        key={state}
                                        className="flex items-center justify-between rounded-xl hairline border-edge bg-chip px-3 py-2"
                                    >
                                        <span className="text-xs font-medium text-ink-muted">{state}</span>
                                        <span className="text-sm font-bold">{pct}%</span>
                                    </div>
                                ))}
                            </div>
                            {results.trends && results.trends.length > 0 && (
                                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                                    <span className="text-ink-muted">Recent trends</span>
                                    {results.trends.map(({ label, text, color, Icon }) => (
                                        <span key={label} className={`flex items-center gap-1 whitespace-nowrap ${color}`}>
                                            <span className="text-ink">{label}</span>
                                            <Icon className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                                            {text}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: summary */}
                    <div className="flex min-h-0 min-w-0 flex-col gap-2.5">
                        <div className="flex-none rounded-xl hairline border-edge bg-chip px-3 py-2.5 text-center">
                            <div className="flex items-center justify-center gap-2 text-base font-bold"><HeadlineIcon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />{headline.text}</div>
                            <div className="text-xs text-ink-muted">Primary mental state during session</div>
                        </div>

                        <div className="grid flex-none grid-cols-3 gap-2">
                            <div className={tile}>
                                <div className={tileLabel}>Dominant State</div>
                                <div className="mt-1 text-sm font-bold capitalize">{results.mostFrequent}</div>
                            </div>
                            <div className={tile}>
                                <div className={tileLabel}>Session Duration</div>
                                <div className="mt-1 text-sm font-bold">{results.duration}</div>
                            </div>
                            <div className={tile}>
                                <div className={tileLabel}>Brain Symmetry</div>
                                <div className="mt-1 text-sm font-bold">
                                    {Math.abs(symmetryValue) < 0.1
                                        ? "Balanced"
                                        : symmetryValue > 0
                                            ? "Left Dominant"
                                            : "Right Dominant"}
                                </div>
                            </div>
                        </div>

                        <div className="grid flex-none grid-cols-2 gap-2">
                            <div className={tile}>
                                <div className={tileLabel}>Average HRV</div>
                                <div className="mt-1 text-sm font-bold">{results.averageHRV ?? "--"} ms</div>
                            </div>
                            <div className={tile}>
                                <div className={tileLabel}>Average BPM</div>
                                <div className="mt-1 text-sm font-bold">{results.averageBPM ?? "--"}</div>
                            </div>
                        </div>

                        <div className="flex-none rounded-xl hairline border-edge bg-chip px-3 py-2.5 text-center">
                            <div className="flex items-center justify-center gap-1.5 text-sm font-bold">
                                <VerdictIcon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                                {verdict.text}
                            </div>
                            <div className="text-xs text-ink-muted">
                                {goodPct >= 75
                                    ? `You spent ${Math.round(goodPct)}% in a strong meditative state.`
                                    : goodPct >= 50
                                        ? `You spent ${Math.round(goodPct)}% in a good meditation state.`
                                        : "You're building your meditation foundation. Keep going!"}
                            </div>
                        </div>

                        <div className="min-h-0 flex-1 overflow-hidden rounded-xl hairline border-edge bg-chip px-3 py-2.5">
                            <h3 className="mb-1.5 flex items-center gap-1.5 text-sm font-bold"><Activity className="h-4 w-4" strokeWidth={2} aria-hidden="true" />Session Insights</h3>
                            <div className="space-y-1.5 text-xs leading-relaxed text-ink-muted">
                                <p>
                                    <strong className="text-ink">State Analysis:</strong> You maintained {dominantText} for {results.duration},
                                    with {alphaPct}% relaxation and {thetaPct}% deep meditation activity.
                                </p>
                                <p>
                                    <strong className="text-ink">Brain Balance:</strong> Your session {symmetryText}.
                                </p>
                                <p>
                                    <strong className="text-ink">Recommendation:</strong> {feedback}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
