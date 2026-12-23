"use client";

import { Brain } from "lucide-react";

// Lucide's "brain" icon is drawn from above with each half as its own outline. These are those two
// outlines, taken from lucide-react's brain icon (ISC licence), so one whole half can be filled in.
const HALF_OUTLINE = {
    left: "M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z",
    right: "M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z",
} as const;

// Brain icon with the left or right half filled in the channel colour.
// Sized by the caller (className), like any lucide icon.
export function HemisphereBrain({
    side,
    color,
    className = "",
}: {
    side: "left" | "right";
    color: string;
    className?: string;
}) {
    return (
        <span className={`relative inline-block flex-none ${className}`} aria-hidden="true">
            <svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full">
                <path d={HALF_OUTLINE[side]} fill={color} />
            </svg>
            <Brain className="relative h-full w-full" strokeWidth={1.75} />
        </span>
    );
}
