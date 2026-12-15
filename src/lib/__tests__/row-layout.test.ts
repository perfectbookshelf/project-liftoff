import { describe, expect, it } from "vitest"
import { calculateBookshelf } from "../bookshelf-calculator"
import { calculateCathedral } from "../cathedral-calculator"
import { calculateUSurround } from "../usurround-calculator"
import { buildOrderProperties } from "../order-properties"
import { describeBays } from "../photo-render-request"
import {
  CORNER_FREE_ENDS, UNEVEN_INSET_IN, isSteppedRow, moduleStarts, nominalRowInsets, parseLayoutMode, resolveRowInsets, steppedRowNumbers,
} from "../row-layout"

const shelves = (count: number) => Array.from({ length: count }, () => ({ height: 14, depth: 14 }))
const widths = (row: { modules: { width: number }[] }) => row.modules.map((m) => m.width)
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)

describe("uneven layout rule", () => {
  it("steps in 3 inches", () => {
    expect(UNEVEN_INSET_IN).toBe(3)
  })

  it("alternates from the bottom: full, stepped, full, stepped", () => {
    expect([0, 1, 2, 3, 4].map((row) => isSteppedRow(row, "uneven"))).toEqual([false, true, false, true, false])
    expect([0, 1, 2, 3].some((row) => isSteppedRow(row, "even"))).toBe(false)
  })

  it("removes 3 inches on the left AND 3 inches on the right, never one side only", () => {
    expect(nominalRowInsets(1, "uneven")).toEqual({ left: 3, right: 3 })
    expect(nominalRowInsets(0, "uneven")).toEqual({ left: 0, right: 0 })
  })

  it("a 50 inch board gives the stepped row 44 inches to distribute its modules", () => {
    const moduleWidths = [11.75, 14]
    const insets = resolveRowInsets(50, moduleWidths, 1, "uneven")
    const starts = moduleStarts(50, moduleWidths, insets)
    expect(starts[0]).toBe(3)
    expect(starts[1]! + 14).toBe(47)
    // The full row still runs edge to edge.
    const full = moduleStarts(50, moduleWidths, resolveRowInsets(50, moduleWidths, 0, "uneven"))
    expect(full[0]).toBe(0)
    expect(full[1]! + 14).toBe(50)
  })

  it("keeps a row flush when it could not hold two modules after stepping in", () => {
    expect(resolveRowInsets(30, [14, 16.25], 1, "uneven")).toEqual({ left: 0, right: 0 })
    expect(resolveRowInsets(30, [20], 1, "uneven")).toEqual({ left: 0, right: 0 })
  })

  it("leaves the end that meets another wall joined", () => {
    expect(nominalRowInsets(1, "uneven", CORNER_FREE_ENDS.arm1)).toEqual({ left: 3, right: 0 })
    expect(nominalRowInsets(1, "uneven", CORNER_FREE_ENDS.arm2)).toEqual({ left: 0, right: 3 })
  })

  it("defaults missing or invalid saved layouts to even", () => {
    expect(parseLayoutMode(undefined, "even")).toBe("even")
    expect(parseLayoutMode("invalid", "even")).toBe("even")
  })

  it("preserves both valid saved layouts", () => {
    expect(parseLayoutMode("even", "even")).toBe("even")
    expect(parseLayoutMode("uneven", "even")).toBe("uneven")
  })
})

describe("uneven layout in the calculators", () => {
  it("fits stepped rows in the width minus 6 inches and leaves boards and full rows unchanged", () => {
    const even = calculateBookshelf({ type: "bookshelf", totalWidth: 50, shelves: shelves(4), finish: "Oak/Oak" })
    const uneven = calculateBookshelf({ type: "bookshelf", totalWidth: 50, shelves: shelves(4), finish: "Oak/Oak", layout: "uneven" })
    expect(uneven.boards).toEqual(even.boards)
    expect(steppedRowNumbers(uneven.shelves.map((s) => s.inset!))).toEqual([2, 4])
    expect(steppedRowNumbers(even.shelves.map((s) => s.inset!))).toEqual([])
    expect(widths(uneven.shelves[0]!)).toEqual(widths(even.shelves[0]!))
    for (const row of [1, 3]) {
      expect(uneven.shelves[row]!.inset).toEqual({ left: 3, right: 3 })
      expect(sum(widths(uneven.shelves[row]!))).toBeLessThanOrEqual(44)
    }
  })

  it("uses fewer or narrower modules on a stepped row when the normal rule needs it", () => {
    const uneven = calculateBookshelf({ type: "bookshelf", totalWidth: 69.75, shelves: shelves(4), finish: "Oak/Oak", layout: "uneven" })
    for (const row of uneven.shelves) {
      const span = 69.75 - (row.inset!.left + row.inset!.right)
      const free = span - sum(widths(row))
      expect(free).toBeGreaterThanOrEqual(0)
      expect(free).toBeLessThanOrEqual(23 * (row.modules.length - 1))
    }
  })

  it("corner arms step in only at their open end", () => {
    const corner = calculateBookshelf({ type: "corner", totalWidth: 60, width2: 60, shelves: shelves(2), shelves2: shelves(2), finish: "Oak/Oak", layout: "uneven" })
    const arm1 = calculateBookshelf({ type: "bookshelf", totalWidth: 60, shelves: shelves(2), finish: "Oak/Oak", layout: "uneven", freeEnds: CORNER_FREE_ENDS.arm1 })
    expect(arm1.shelves[1]!.inset).toEqual({ left: 3, right: 0 })
    expect(corner.totalModules).toBeGreaterThan(0)
  })

  it("U-Surround keeps the back wall joined at both corners", () => {
    const u = calculateUSurround({ w1: 50, w: 70, w2: 50, shelvesLeft: shelves(2), shelvesFront: shelves(2), shelvesRight: shelves(2), finish: "Oak/Oak", layout: "uneven" })
    expect(u.frontResult.shelves[1]!.inset).toEqual({ left: 0, right: 0 })
    expect(u.leftResult.shelves[1]!.inset).toEqual({ left: 3, right: 0 })
    expect(u.rightResult.shelves[1]!.inset).toEqual({ left: 0, right: 3 })
  })

  it("Cathedral steps each second row in from its own ends", () => {
    const even = calculateCathedral(100, 60, 96, shelves(5), "left", "Oak/Oak")
    const uneven = calculateCathedral(100, 60, 96, shelves(5), "left", "Oak/Oak", "uneven")
    expect(uneven.totalArea).toBe(even.totalArea)
    expect(steppedRowNumbers(even.rowInsets)).toEqual([])
    expect(uneven.rowInsets[0]).toEqual({ left: 0, right: 0 })
    expect(uneven.rowInsets[1]).toEqual({ left: 3, right: 3 })
    uneven.rows.forEach((row, index) => {
      const inset = uneven.rowInsets[index]!
      expect(sum(uneven.modulesPerRow[index]!.map((m) => m.width))).toBeLessThanOrEqual(row.availableWidth - inset.left - inset.right)
    })
  })
})

describe("uneven layout downstream", () => {
  it("tells the workshop the layout and which shelves are stepped in", () => {
    const base = { mainType: "bookshelf", width: 50, shelves: shelves(4), finish: "White Oak" }
    const uneven = buildOrderProperties({ ...base, layout: "uneven", steppedRows: [2, 4] }).properties
    expect(uneven.find((p) => p.name === "Layout")?.value).toBe("Uneven")
    expect(uneven.find((p) => p.name === "Stepped-in Shelves")?.value).toContain("2, 4")
    const even = buildOrderProperties({ ...base, layout: "even" }).properties
    expect(even.find((p) => p.name === "Layout")?.value).toBe("Even")
    expect(even.some((p) => p.name === "Stepped-in Shelves")).toBe(false)
  })

  it("tells the photo which rows are stepped in and that boards overhang", () => {
    const text = describeBays([3, 3, 3, 3], [2, 4])
    expect(text).toContain("rows 2, 4")
    expect(text).toContain("3 inches")
    expect(text).toContain("overhang")
    expect(describeBays([3, 3, 3, 3])).not.toContain("UNEVEN")
  })
})
