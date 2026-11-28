import { afterEach, describe, expect, it, vi } from "vitest"
import { enableCheckoutDiscountCodes } from "../shopify-draft-discounts.server"

afterEach(() => vi.unstubAllGlobals())

describe("checkout-entered discount codes", () => {
  it("enables native codes without overwriting a designer-applied discount", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ data: { draftOrderUpdate: {
      draftOrder: { allowDiscountCodesInCheckout: true }, userErrors: [],
    } } }))
    vi.stubGlobal("fetch", fetchMock)
    await enableCheckoutDiscountCodes("https://example.myshopify.com/", "test-token", 123)
    const call = fetchMock.mock.calls[0]
    if (!call) throw new Error("No Shopify request")
    const init = call[1] as RequestInit
    const payload = JSON.parse(String(init.body))
    expect(call[0]).toBe("https://example.myshopify.com/admin/api/2025-10/graphql.json")
    expect(payload.variables).toEqual({ id: "gid://shopify/DraftOrder/123", input: { allowDiscountCodesInCheckout: true } })
    expect(payload.variables.input).not.toHaveProperty("appliedDiscount")
  })

  it("refuses to return a checkout with discount codes still disabled", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data: { draftOrderUpdate: {
      draftOrder: { allowDiscountCodesInCheckout: false }, userErrors: [],
    } } })))
    await expect(enableCheckoutDiscountCodes("example", "test-token", 123)).rejects.toThrow("Could not prepare checkout discount codes")
  })

  it("surfaces a Shopify rejection instead of silently leaving codes disabled", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data: { draftOrderUpdate: {
      draftOrder: null, userErrors: [{ message: "Rejected" }],
    } } })))
    await expect(enableCheckoutDiscountCodes("example", "test-token", 123)).rejects.toThrow("Could not prepare checkout discount codes")
  })
})