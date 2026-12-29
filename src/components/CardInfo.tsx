'use client'
// Small "i" at the top right of a card: hovering it (or focusing it with the keyboard) shows a short
// note about the card. Place it last in the card's title row, which must be `relative` and span the
// card's content width: the note opens under that row, from the card's right content edge, so it
// never leaves the card or the screen.
import React from "react";
import { Info } from "lucide-react";

export function CardInfo({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      {/* Zero-height box, like the title icons: the row stays the title's height */}
      <span
        tabIndex={0}
        aria-label={label}
        className="peer flex h-0 cursor-help items-center text-ink-muted outline-none hover:text-ink focus-visible:text-ink"
      >
        <Info className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      </span>
      <div
        role="tooltip"
        className="invisible absolute right-0 top-full z-20 mt-tight flex w-tip flex-col gap-tight rounded-2xl hairline border-edge bg-panel p-inner text-label font-normal leading-snug tracking-normal text-ink shadow-card peer-hover:visible peer-focus-visible:visible"
      >
        {children}
      </div>
    </>
  );
}

// Bands and ranges as computed in webworker/bandPower.worker.ts
const BANDS = [
  { name: "Delta", range: "0.5–4 Hz", meaning: "Deep sleep" },
  { name: "Theta", range: "4–8 Hz", meaning: "Drowsy, meditation" },
  { name: "Alpha", range: "8–12 Hz", meaning: "Calm, relaxed" },
  { name: "Beta", range: "12–30 Hz", meaning: "Alert, thinking" },
  { name: "Gamma", range: "30–45 Hz", meaning: "Intense focus" },
];

export function HemisphereInfo({ side, code, pin }: { side: string; code: string; pin: string }) {
  return (
    <CardInfo label={`About the ${side} hemisphere card`}>
      <p className="text-ink-muted">{code} ({pin}), {side} side of the forehead.</p>
      <div className="grid grid-cols-[auto_auto_minmax(0,1fr)] gap-x-inner tabular-nums">
        {BANDS.map((b) => (
          <React.Fragment key={b.name}>
            <span className="font-semibold">{b.name}</span>
            <span className="whitespace-nowrap text-ink-muted">{b.range}</span>
            <span className="truncate text-ink-muted">{b.meaning}</span>
          </React.Fragment>
        ))}
      </div>
    </CardInfo>
  );
}

// Heart readouts as computed in webworker/bpm.worker.ts (last 5 s of ECG)
const HEART = [
  { name: "BPM", meaning: "Beats per minute, 60–100 at rest" },
  { name: "HRV", meaning: "Time between beats, in ms" },
  { name: "avg", meaning: "Average over the last 5 s" },
  { name: "low–high", meaning: "Range over the last 5 s" },
];

export function HeartInfo() {
  return (
    <CardInfo label="About the heart card">
      <p className="text-ink-muted">CH2, ECG.</p>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-inner">
        {HEART.map((h) => (
          <React.Fragment key={h.name}>
            <span className="whitespace-nowrap font-semibold">{h.name}</span>
            <span className="truncate text-ink-muted">{h.meaning}</span>
          </React.Fragment>
        ))}
      </div>
      <p className="text-ink-muted">More variation usually means calmer.</p>
    </CardInfo>
  );
}

export function SessionInfo() {
  return (
    <CardInfo label="About the meditation session card">
      <p className="text-ink-muted">Connect the device, pick a length and begin.</p>
      <p className="text-ink-muted">The session is recorded until 00:00, then you get an overall summary to view or save.</p>
    </CardInfo>
  );
}
