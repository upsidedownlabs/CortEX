// One size, one shape for every control in the top bar (connect, theme, contributors), so they
// always match. Sizes are in rem and scale with the rest of the UI.
const BASE =
    "flex h-10 w-[9.75rem] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full hairline px-3 text-[1.0625rem] font-semibold tracking-wide transition-colors";

export const HEADER_BTN_OUTLINE = `${BASE} border-edge bg-panel text-ink hover:bg-chip`;
export const HEADER_BTN_PRIMARY = `${BASE} border-brand bg-brand text-brand-fg hover:opacity-90`;
