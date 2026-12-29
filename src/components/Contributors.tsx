'use client'
// Header info button and its popup: a short note on what the EEG and ECG readings mean, then the contributors.
// A small dialog centred on the screen; it scales with the layout (a third of a 16:9 window) and its
// text stays at the capped text sizes like the rest of the UI.
import React from "react";
import Link from "next/link";
import { Info, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { HEADER_BTN_GHOST, HEADER_GHOST_GROUP_BLEED } from "./headerButton";
import packageJson from '../../package.json';

interface Contributor {
  name: string;
  github: string;
  avatar: string;
}

const contributors: Contributor[] = [
  {
    name: "Aman Maheshwari",
    github: "Amanmahe",
    avatar: "https://avatars.githubusercontent.com/Amanmahe",
  },
  {
    name: "Deepak Khatri",
    github: "lorforlinux",
    avatar: "https://avatars.githubusercontent.com/u/20015794?v=4",
  },
  {
    name: "Krishnanshu Mittal",
    github: "CIumsy",
    avatar: "https://avatars.githubusercontent.com/u/76506050?v=4",
  },
  {
    name: "Ritika Mishra",
    github: "Ritika8081",
    avatar: "https://avatars.githubusercontent.com/u/103934960?v=4",
  },
];

// Bands and ranges as computed in webworker/bandPower.worker.ts
const BANDS = [
  { name: "Delta", range: "0.5–4 Hz", meaning: "Deep sleep" },
  { name: "Theta", range: "4–8 Hz", meaning: "Drowsy, deep meditation" },
  { name: "Alpha", range: "8–12 Hz", meaning: "Calm, relaxed" },
  { name: "Beta", range: "12–30 Hz", meaning: "Alert, thinking" },
  { name: "Gamma", range: "30–45 Hz", meaning: "Intense focus" },
];

// Heart readouts as computed in webworker/bpm.worker.ts (last 5 s of ECG)
const HEART = [
  { name: "BPM", meaning: "Beats per minute, 60–100 at rest" },
  { name: "HRV", meaning: "Time between beats, in ms" },
  { name: "avg", meaning: "Average over the last 5 seconds" },
  { name: "low–high", meaning: "Range over the last 5 seconds" },
];

// Tile heading, same style as the heart card's tile labels
const HEADING = "text-label font-semibold tracking-wider text-ink-muted";
// Info tile, same surface as the heart card's tiles. A subgrid of the shared columns, so the
// label column lines up in both tiles.
const TILE = "col-span-full grid grid-cols-subgrid gap-y-tight rounded-2xl bg-chip p-inner";

export default function Contributors() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className={HEADER_BTN_GHOST} aria-label="About CortEX" title="About CortEX">
          <Info className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </button>
      </DialogTrigger>

      <DialogContent
        aria-describedby={undefined}
        className="w-popover max-w-[calc(100dvw_-_2*var(--spacing-page))] hairline border-edge bg-panel text-ink shadow-card"
      >
        {/* Title row like a card's: close button in a zero-height box, its icon on the padding edge */}
        <div className="flex items-center justify-between gap-inner">
          <DialogTitle className="flex items-center gap-tight">
            <span className="font-display text-xl font-semibold leading-none tracking-tight">
              Cort<span className="text-brand-ink">EX</span>
            </span>
            <span className="rounded-full bg-chip px-tight py-hair text-axis font-semibold text-ink-muted">v{packageJson.version}</span>
          </DialogTitle>
          <div className={`flex h-0 items-center ${HEADER_GHOST_GROUP_BLEED}`}>
            <DialogClose className={HEADER_BTN_GHOST} aria-label="Close" title="Close">
              <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </DialogClose>
          </div>
        </div>

        {/* Brain and heart tiles share one grid: label, value, meaning */}
        <div className="grid grid-cols-[auto_auto_minmax(0,1fr)] gap-x-inner gap-y-inner text-label leading-snug">
          <div className={TILE}>
            <div className="col-span-full flex items-baseline justify-between gap-inner">
              <span className={HEADING}>BRAIN (EEG)</span>
              <span className="text-axis text-ink-muted">CH1 left, CH0 right</span>
            </div>
            <div className="col-span-full grid grid-cols-subgrid tabular-nums">
              {BANDS.map((b) => (
                <React.Fragment key={b.name}>
                  <span className="font-semibold">{b.name}</span>
                  <span className="whitespace-nowrap text-ink-muted">{b.range}</span>
                  <span className="truncate text-ink-muted">{b.meaning}</span>
                </React.Fragment>
              ))}
            </div>
            <p className="col-span-full text-ink-muted">Alpha and theta usually rise as you relax.</p>
          </div>

          <div className={TILE}>
            <div className="col-span-full flex items-baseline justify-between gap-inner">
              <span className={HEADING}>HEART (ECG)</span>
              <span className="text-axis text-ink-muted">CH2</span>
            </div>
            <div className="col-span-full grid grid-cols-subgrid">
              {HEART.map((h) => (
                <React.Fragment key={h.name}>
                  <span className="whitespace-nowrap font-semibold">{h.name}</span>
                  <span className="col-span-2 truncate text-ink-muted">{h.meaning}</span>
                </React.Fragment>
              ))}
            </div>
            <p className="col-span-full text-ink-muted">More variation usually means calmer.</p>
          </div>
        </div>

        <div className="flex flex-col gap-tight">
          <span className={HEADING}>CONTRIBUTORS</span>
          <div className="grid grid-cols-2 gap-tight">
            {contributors.map((c) => (
              <Link
                key={c.github}
                href={`https://github.com/${c.github}`}
                target="_blank"
                rel="noopener noreferrer"
                title={`@${c.github}`}
                className="flex min-w-0 items-center gap-tight rounded-full p-optical pr-inner hover:bg-chip"
              >
                <Avatar className="h-control w-control">
                  <AvatarImage src={`${c.avatar}${c.avatar.includes("?") ? "&" : "?"}size=64`} alt="" className="object-cover" />
                  <AvatarFallback className="bg-chip text-axis font-semibold text-ink-muted">
                    {c.name.split(' ').map((n) => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate text-label font-medium">{c.name}</span>
              </Link>
            ))}
          </div>
        </div>

        <p className="text-axis text-ink-muted">For learning and wellness only, not a medical device.</p>
      </DialogContent>
    </Dialog>
  );
}
