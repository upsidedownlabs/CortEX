"use client";
// components/StateIndicator.tsx
import React from "react";
import { Annoyed, Brain, Frown, Hourglass, Laugh, Meh, Smile } from "lucide-react";

const icons = {
  stressed: Frown,
  relaxed: Smile,
  happy: Laugh,
  focused: Brain,
  neutral: Meh,
  mild_stress: Annoyed,
  no_data: Hourglass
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
  const Icon = icons[state];

  return (
    <div className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-chip px-3 py-0.5 ${colors[state]}`}>
      <Icon className="h-4 w-4 flex-none" strokeWidth={2} aria-hidden="true" />
      <span className="text-[0.8125rem] font-bold capitalize">{displayText}</span>
    </div>
  );
}
