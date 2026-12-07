import { afterEach, describe, expect, it, vi } from "vitest"
import { redirectToCheckout } from "../redirect-to-checkout"

const url = "https://www.perfectbookshelf.com/cart/add?id=123&quantity=1&return_to=%2Fcheckout"

afterEach(() => vi.unstubAllGlobals())

function mockWindow(blockTop = false, blockMessage = false) {
  const navigate = vi.fn()
  const postMessage = vi.fn(() => {
    if (blockMessage) throw new Error("Messaging blocked")
  })
  const open = vi.fn(() => ({}))
  const top = { location: { set href(value: string) {
    if (blockTop) throw new Error("Top navigation blocked")
    navigate(value)
  } } }
  vi.stubGlobal("window", { self: {}, top, parent: { postMessage }, open })
  return { navigate, postMessage, open }
}

describe("one shelf addition per Checkout click", () => {
  it("navigates top once without also notifying the store listener", () => {
    const mocks = mockWindow()
    expect(redirectToCheckout(url)).toBe(true)
    expect(mocks.navigate).toHaveBeenCalledExactlyOnceWith(url)
    expect(mocks.postMessage).not.toHaveBeenCalled()
    expect(mocks.open).not.toHaveBeenCalled()
  })

  it("delegates once when top navigation is blocked, without opening another checkout", () => {
    const mocks = mockWindow(true)
    expect(redirectToCheckout(url)).toBe(true)
    expect(mocks.navigate).not.toHaveBeenCalled()
    expect(mocks.postMessage).toHaveBeenCalledExactlyOnceWith({ type: "pbs-checkout-redirect", checkoutUrl: url }, "*")
    expect(mocks.open).not.toHaveBeenCalled()
  })

  it("opens one tab only when both in-tab transports fail", () => {
    const mocks = mockWindow(true, true)
    expect(redirectToCheckout(url)).toBe(true)
    expect(mocks.open).toHaveBeenCalledExactlyOnceWith(url, "_blank", "noopener,noreferrer")
  })

  it("navigates once for a direct designer visit", () => {
    const location = { href: "" }
    const browser = { location, parent: { postMessage: vi.fn() }, open: vi.fn() }
    vi.stubGlobal("window", { ...browser, self: browser, top: browser })
    expect(redirectToCheckout(url)).toBe(true)
    expect(location.href).toBe(url)
    expect(browser.parent.postMessage).not.toHaveBeenCalled()
    expect(browser.open).not.toHaveBeenCalled()
  })
})