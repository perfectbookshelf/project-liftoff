// Shared rule for the "uneven" layout: every second shelf row, counted from the
// bottom, distributes its modules across a span that stops 3" short of each
// free end. Boards never change length, so they overhang the stepped-in rows.
export type LayoutMode = "even" | "uneven"

/** Inches removed from each free end of a stepped-in row. */
export const UNEVEN_INSET_IN = 3

export interface FreeEnds { left: boolean; right: boolean }
export interface RowInsets { left: number; right: number }

export const BOTH_ENDS_FREE: FreeEnds = { left: true, right: true }
export const NO_INSETS: RowInsets = { left: 0, right: 0 }

/** Where two walls meet the row stays joined; only the open end steps in. */
export const CORNER_FREE_ENDS = {
  arm1: { left: true, right: false },
  arm2: { left: false, right: true },
} as const satisfies Record<string, FreeEnds>

export const U_FREE_ENDS = {
  left: { left: true, right: false },
  front: { left: false, right: false },
  right: { left: false, right: true },
} as const satisfies Record<string, FreeEnds>

export function parseLayoutMode(value: unknown, fallback: LayoutMode): LayoutMode {
  return value === "even" || value === "uneven" ? value : fallback
}

/** Rows are counted from the bottom: 1st, 3rd, 5th are full; 2nd, 4th, 6th step in. */
export function isSteppedRow(rowIndex: number, mode: LayoutMode): boolean {
  return mode === "uneven" && rowIndex % 2 === 1
}

/** The insets a row asks for, before checking that its modules fit. */
export function nominalRowInsets(rowIndex: number, mode: LayoutMode, freeEnds: FreeEnds = BOTH_ENDS_FREE): RowInsets {
  if (!isSteppedRow(rowIndex, mode)) return NO_INSETS
  return { left: freeEnds.left ? UNEVEN_INSET_IN : 0, right: freeEnds.right ? UNEVEN_INSET_IN : 0 }
}

/**
 * The insets a row really gets: a row that could not keep at least two modules
 * inside the narrower span stays flush.
 */
export function resolveRowInsets(
  rowWidth: number, moduleWidths: number[], rowIndex: number, mode: LayoutMode, freeEnds: FreeEnds = BOTH_ENDS_FREE,
): RowInsets {
  const nominal = nominalRowInsets(rowIndex, mode, freeEnds)
  if (nominal.left + nominal.right === 0) return NO_INSETS
  const total = moduleWidths.reduce((sum, w) => sum + w, 0)
  if (moduleWidths.length < 2 || total > rowWidth - nominal.left - nominal.right + 1e-6) return NO_INSETS
  return nominal
}

/** Left edge of each module, measured from the left end of the board. */
export function moduleStarts(rowWidth: number, moduleWidths: number[], insets: RowInsets = NO_INSETS): number[] {
  const span = rowWidth - insets.left - insets.right
  const total = moduleWidths.reduce((sum, w) => sum + w, 0)
  const gaps = moduleWidths.length - 1
  const gap = gaps > 0 ? (span - total) / gaps : 0
  const starts: number[] = []
  let x = insets.left
  for (const w of moduleWidths) {
    starts.push(x)
    x += w + gap
  }
  return starts
}

/** 1-based numbers of the rows that are stepped in, bottom row = 1. */
export function steppedRowNumbers(rowInsets: RowInsets[]): number[] {
  return rowInsets.flatMap((inset, index) => (inset.left + inset.right > 0 ? [index + 1] : []))
}
