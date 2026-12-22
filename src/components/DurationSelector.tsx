import React from 'react';

interface DurationSelectorProps {
  selectedDuration: number;
  onDurationChange: (duration: number) => void;
  disabled: boolean;
  darkMode: boolean;
}

const DURATIONS = [5, 10, 15, 30, 45, 60];

// Pill-style segmented control (minutes). Colours come from the app theme tokens, so
// `darkMode` is kept only so existing callers keep compiling.
export const DurationSelector: React.FC<DurationSelectorProps> = ({
  selectedDuration,
  onDurationChange,
  disabled,
}) => {
  return (
    <div
      role="group"
      aria-label="Session length in minutes"
      className={`flex w-full flex-none rounded-full hairline border-edge-strong bg-chip p-[0.1875rem] ${disabled ? 'opacity-50' : ''}`}
    >
      {DURATIONS.map((duration) => {
        const selected = selectedDuration === duration;
        return (
          <button
            key={duration}
            type="button"
            onClick={() => onDurationChange(duration)}
            disabled={disabled}
            aria-pressed={selected}
            className={`min-h-[2.125rem] min-w-0 flex-1 rounded-full px-1 text-sm font-semibold transition-colors
              ${selected ? 'bg-btn text-btn-fg shadow-sm' : 'text-ink enabled:hover:bg-panel'}
              ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
          >
            {duration}
          </button>
        );
      })}
    </div>
  );
};
