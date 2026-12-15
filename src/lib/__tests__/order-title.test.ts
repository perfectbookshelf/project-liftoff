import { describe, it, expect } from "vitest"
import { lineItemTitle, designSizeLine, designDimensions } from "../order-title"
const s = (n: number) => Array.from({ length: n }, () => ({ height: 14, depth: 12 }))
describe("line item title", () => {
  it("straight bookshelf has finish, size and shelves", () => {
    expect(lineItemTitle({ mainType: "bookshelf", finish: "Maple", width: 69.75, dimensions: { height: 59.75 }, shelves: s(4) }))
      .toBe("Custom Bookshelf · Maple · 69¾″ W × 59¾″ H · 4 shelves")
  })
  it("corner lists both arms", () => {
    expect(lineItemTitle({ mainType: "corner", finish: "Walnut", width: 66, width2: 57, dimensions: { height: 30.25 }, shelves: s(4), shelves2: s(4) }))
      .toBe("Custom Corner · Walnut · 66″ + 57″ W × 30¼″ H · 4 shelves")
  })
  it("one shelf is singular", () => {
    expect(designSizeLine({ mainType: "bookshelf", width: 40, dimensions: { height: 14 }, shelves: s(1) })).toBe("40″ W × 14″ H · 1 shelf")
  })
  it("review dimensions list all three U-Surround walls", () => {
    expect(designDimensions({ mainType: "usurround", width: 69.75, uSurround: { w1: 50, w: 70, w2: 50 }, dimensions: { height: 59.75 } }))
      .toBe("50″ + 70″ + 50″ × 59¾″")
  })
  it("review dimensions give the cathedral width with its low and high sides", () => {
    expect(designDimensions({ mainType: "cathedral", width: 69.75, cathedral: { width: 100, lowHeight: 60, highHeight: 96 }, dimensions: { height: 74.5 } }))
      .toBe("100″ × 60″–96″")
  })
  it("review dimensions keep both corner arms and the straight shelf size", () => {
    expect(designDimensions({ mainType: "corner", width: 66, width2: 57, dimensions: { height: 30.25 } })).toBe("66″ × 57″ × 30¼″")
    expect(designDimensions({ mainType: "bookshelf", width: 69.75, dimensions: { height: 59.75 } })).toBe("69¾″ × 59¾″")
  })
})
