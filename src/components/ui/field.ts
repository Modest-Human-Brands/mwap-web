/** The control inside a UiRow: bare until hovered, focused or in error. */
export const rowInput = (bad = false) => [
  'h-9 w-full min-w-0 rounded-md border bg-transparent px-2 text-sm text-white placeholder:text-subtle hover:bg-white/8 focus:bg-white/8 focus:outline-none disabled:opacity-50',
  bad ? 'border-error' : 'border-transparent focus:border-vite',
]

/** The bordered small button of media rows and the logo card. */
export const smallButton =
  'h-8 shrink-0 cursor-pointer rounded-md border border-nickel px-3 text-xs font-medium text-stroke transition-colors hover:bg-white/8'