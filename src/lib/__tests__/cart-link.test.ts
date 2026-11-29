import { describe, expect, it } from "vitest"
import { buildCartCheckoutUrl, isCartCheckoutUrl } from "../cart-link"

const base = { storeOrigin: "https://www.perfectbookshelf.com", variantId: 123 }

describe("add-to-cart link", () => {
  it("adds the shelf to the cart and lands on checkout, never the cart page", () => {
    const url = new URL(buildCartCheckoutUrl({ ...base, properties: [{ name: "Finish", value: "Maple / Black" }] })!)
    expect(url.pathname).toBe("/cart/add")
    expect(url.searchParams.get("id")).toBe("123")
    expect(url.searchParams.get("quantity")).toBe("1")
    expect(url.searchParams.get("return_to")).toBe("/checkout")
    expect(url.searchParams.get("properties[Finish]")).toBe("Maple / Black")
  })

  it("keeps hidden details but never puts the customer's email in the link", () => {
    const link = buildCartCheckoutUrl({ ...base, properties: [
      { name: "_preview_image", value: "https://cdn.shopify.com/a.png" },
      { name: "_quote_email", value: "jane@example.com" },
    ] })!
    expect(new URL(link).searchParams.get("properties[_preview_image]")).toBe("https://cdn.shopify.com/a.png")
    expect(link).not.toContain("jane")
  })

  it("carries a code entered in the designer: add first, then the store's discount link, then checkout", () => {
    const url = new URL(buildCartCheckoutUrl({ ...base, properties: [{ name: "Width", value: '50"' }], discountCode: "BLACK20" })!)
    expect(url.pathname).toBe("/cart/add")
    expect(url.searchParams.get("properties[Width]")).toBe('50"')
    expect(url.searchParams.get("return_to")).toBe("/discount/BLACK20?redirect=/checkout")
    expect(isCartCheckoutUrl(url.href)).toBe(true)
  })

  it("ignores a code that is not a plain discount code", () => {
    expect(new URL(buildCartCheckoutUrl({ ...base, properties: [], discountCode: "A/../B" })!).searchParams.get("return_to")).toBe("/checkout")
  })

  it("returns nothing when the link is unusable, so checkout falls back to a quote", () => {
    expect(buildCartCheckoutUrl({ ...base, storeOrigin: "http://x", properties: [] })).toBeNull()
    expect(buildCartCheckoutUrl({ ...base, properties: [{ name: "Notes", value: "x".repeat(7000) }] })).toBeNull()
  })
})
