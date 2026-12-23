// One size, one shape for every control in the top bar (connect, theme, contributors), so they
// always match. Sizes are in rem and scale with the rest of the UI.
const BASE =
    "flex h-button w-header-button cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full hairline px-3 text-header font-semibold tracking-wide transition-colors";

export const HEADER_BTN_OUTLINE = `${BASE} border-edge-strong bg-panel text-ink hover:bg-chip`;
// Icon-only ghost button (no border, hover fill), as on chords: theme toggle and contributors.
export const HEADER_BTN_GHOST =
    "flex h-button w-button cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-chip";
export const HEADER_BTN_PRIMARY = `${BASE} border-btn bg-btn text-btn-fg hover:opacity-90`;
// The icon sits 0.625rem inside its click area (h-button). Pulling the group out by that much makes the
// glyphs, not the invisible click areas, line up with the right edge of the cards.
export const HEADER_GHOST_GROUP_BLEED = "-mr-bleed";
