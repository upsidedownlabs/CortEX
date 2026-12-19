"use client";
// components/StateIndicator.tsx
import React from "react";

const icons = {
  stressed: "😰",
  relaxed: "😌",
  happy: "😄",
  focused: "🧠",
  neutral: "😐",
  mild_stress: "😟",
  no_data: "⏳"
};

// Every colour has a darker light-theme shade and a lighter dark-theme shade so the label
// stays readable on both panel backgrounds.
const colors = {
  stressed: "text-red-600 dark:text-red-400",
  relaxed: "text-blue-600 dark:text-blue-400",
  happy: "text-green-700 dark:text-green-400",
  focused: "text-yellow-700 dark:text-yellow-400",
  neutral: "text-cyan-700 dark:text-cyan-400",
  mild_stress: "text-orange-700 dark:text-orange-400",
  no_data: "text-ink-muted animate-pulse"
};

export type State = keyof typeof icons;

export function StateIndicator({ state }: { state: State }) {
  const displayText = state === "no_data" ? "Analyzing..." : state.replace("_", " ");

  return (
    <div className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-chip px-3 py-0.5 ${colors[state]}`}>
      <span aria-hidden="true">{icons[state]}</span>
      <span className="text-[0.8125rem] font-bold capitalize">{displayText}</span>
    </div>
  );
}
