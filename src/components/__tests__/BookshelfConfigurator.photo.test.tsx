import { beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { BookshelfConfigurator } from "../BookshelfConfigurator"

vi.mock("@/lib/shopify-checkout", () => ({ createShopifyCheckout: mocks.checkout }))
const mocks = vi.hoisted(() => ({ render: vi.fn(), capture: vi.fn(), checkout: vi.fn() }))
vi.mock("@tanstack/react-start", async (original) => ({ ...(await original<typeof import("@tanstack/react-start")>()), useServerFn: () => mocks.render }))
vi.mock("@/components/Bookshelf3DView", async () => {
  const React = await import("react")
  return { Bookshelf3DView: React.forwardRef((_, ref) => {
    React.useImperativeHandle(ref, () => ({ captureImage: mocks.capture }))
    return <span data-testid="photo-preview-ready" />
  }) }
})

function click(name: string) { fireEvent.click(screen.getByRole("button", { name })) }
async function finish() {
  render(<BookshelfConfigurator />)
  await screen.findByTestId("photo-preview-ready")
  click("Next"); click("Next"); click("See Quote")
  await waitFor(() => expect(screen.getByRole("button", { name: "Generate AI photo render of your bookshelf" })).toBeInTheDocument())
}
const trigger = () => click("Generate AI photo render of your bookshelf")
const events = vi.fn()
const emitted = (name: string) => events.mock.calls.filter(([event]) => event === `project.${name}`)
const image = "data:image/png;base64,bmV3"

beforeEach(() => {
  localStorage.removeItem("bookshelf-config")
  events.mockReset()
  window.__lovableEvents = { track: events }
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" })
  mocks.checkout.mockReset().mockRejectedValue(new Error("test checkout blocked"))
  mocks.render.mockReset()
  mocks.capture.mockReset().mockResolvedValue("data:image/png;base64,aGk=")
})

describe("Photos throughout the wizard", () => {
  it("generates only on click, uses grounded capture, and remains available in Review", async () => {
    mocks.render.mockResolvedValue({ imageDataUrl: image })
    await finish()
    expect(mocks.render).not.toHaveBeenCalled()
    trigger()
    await screen.findByAltText("Photoreal bookshelf render")
    expect(mocks.capture).toHaveBeenCalledWith({ grounded: true })
    click("Close")
    click("Maple")
    expect(screen.queryByRole("button", { name: "View generated photo" })).toBeNull()
    expect(mocks.render).toHaveBeenCalledTimes(1)
    click("Review")
    expect(screen.getByRole("button", { name: "Generate AI photo render of your bookshelf" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Checkout" })).toBeInTheDocument()
  })
  it("reopens the current photo in other steps without generating again, and regenerates explicitly", async () => {
    mocks.render.mockResolvedValue({ imageDataUrl: image })
    render(<BookshelfConfigurator />)
    await screen.findByTestId("photo-preview-ready")
    expect(mocks.render).not.toHaveBeenCalled()
    trigger()
    await screen.findByAltText("Photoreal bookshelf render")
    click("Close")
    click("Next")
    trigger()
    await screen.findByAltText("Photoreal bookshelf render")
    expect(mocks.render).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole("button", { name: /Regenerate/ }))
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(2))
    await screen.findByAltText("Photoreal bookshelf render")
    click("Close")
    expect(screen.getByRole("button", { name: "Back" })).toBeEnabled()
  })
  it("prevents duplicate clicks while generating without blocking navigation", async () => {
    mocks.render.mockImplementation(() => new Promise(() => {}))
    render(<BookshelfConfigurator />)
    await screen.findByTestId("photo-preview-ready")
    trigger()
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(1))
    click("Close")
    expect(screen.getByRole("button", { name: "Generate AI photo render of your bookshelf" })).toBeDisabled()
    trigger()
    expect(mocks.render).toHaveBeenCalledTimes(1)
    click("Next")
    expect(screen.getByRole("button", { name: "Back" })).toBeEnabled()
  })
  it("discards late responses after switching wood even when a new photo has finished", async () => {
    let resolveOld: ((value: { imageDataUrl: string }) => void) | undefined
    mocks.render.mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve }))
      .mockResolvedValueOnce({ imageDataUrl: image })
    await finish(); trigger()
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(1))
    click("Close"); click("Maple"); trigger()
    await screen.findByAltText("Photoreal bookshelf render")
    await act(async () => { resolveOld?.({ imageDataUrl: "old-image" }) })
    expect(screen.getByAltText("Photoreal bookshelf render")).toHaveAttribute("src", image)
    expect(mocks.render.mock.calls[1][0].data.finishId).toBe("Maple/Maple")
  })
  it("allows a new user click after an error", async () => {
    mocks.render.mockRejectedValueOnce(new Error("Photo service unavailable"))
      .mockResolvedValueOnce({ imageDataUrl: image })
    await finish(); trigger()
    await screen.findByText("Photo service unavailable")
    fireEvent.click(screen.getByRole("button", { name: /Regenerate/ }))
    await screen.findByAltText("Photoreal bookshelf render")
    expect(mocks.render).toHaveBeenCalledTimes(2)
  })
  it("does not request a paid photo when the 3D snapshot fails", async () => {
    mocks.capture.mockRejectedValue(new Error("Canvas not ready"))
    await finish(); trigger()
    await screen.findByText("Canvas not ready")
    expect(mocks.render).not.toHaveBeenCalled()
    click("Close"); click("Review")
    expect(screen.getByRole("button", { name: "Checkout" })).toBeInTheDocument()
  })
})

describe("Photo measurement", () => {
  it("counts one start and accepted result, not duplicate clicks or cached reopening", async () => {
    mocks.render.mockResolvedValue({ imageDataUrl: image })
    await finish(); trigger(); trigger()
    const img = await screen.findByAltText("Photoreal bookshelf render")
    expect(emitted("photo_generation_started")).toHaveLength(1)
    expect(emitted("photo_generation_ready")).toHaveLength(1)
    expect(emitted("photo_preview_displayed")).toHaveLength(0)
    fireEvent.load(img); fireEvent.load(img)
    expect(emitted("photo_preview_displayed")).toHaveLength(1)
    click("Close"); trigger()
    fireEvent.load(await screen.findByAltText("Photoreal bookshelf render"))
    expect(emitted("photo_preview_displayed")).toHaveLength(2)
    expect(emitted("photo_generation_started")).toHaveLength(1)
    expect(emitted("photo_preview_opened").at(-1)?.[1]).toMatchObject({ source: "cached", sequence: 1 })
  })

  it("records close while waiting, navigation, and a result received with window closed", async () => {
    let resolve: ((value: { imageDataUrl: string }) => void) | undefined
    mocks.render.mockImplementation(() => new Promise(r => { resolve = r }))
    render(<BookshelfConfigurator />); await screen.findByTestId("photo-preview-ready")
    trigger(); await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(1))
    click("Close"); click("Next")
    expect(emitted("photo_preview_closed")[0]?.[1]).toMatchObject({ state: "loading", displayed: false })
    expect(emitted("photo_preview_continued")[0]?.[1]).toMatchObject({ action: "navigation", step: 1 })
    await act(async () => resolve?.({ imageDataUrl: image }))
    expect(emitted("photo_generation_ready")[0]?.[1]).toMatchObject({ window_open: false })
    expect(emitted("photo_preview_displayed")).toHaveLength(0)
  })

  it("records invalidation once and never attributes an old result to a new attempt", async () => {
    let resolve: ((value: { imageDataUrl: string }) => void) | undefined
    mocks.render.mockImplementationOnce(() => new Promise(r => { resolve = r })).mockResolvedValueOnce({ imageDataUrl: image })
    await finish(); trigger(); await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(1))
    click("Close"); click("Maple"); trigger()
    await screen.findByAltText("Photoreal bookshelf render")
    await act(async () => resolve?.({ imageDataUrl: "old" }))
    expect(emitted("photo_generation_invalidated")).toHaveLength(1)
    expect(emitted("photo_generation_ready")).toHaveLength(1)
    expect(emitted("photo_generation_ready")[0]?.[1]).toMatchObject({ sequence: 2 })
  })

  it.each(["capture", "generation"])("categorizes %s errors without error text", async (phase) => {
    if (phase === "capture") mocks.capture.mockRejectedValue(new Error("private detail"))
    else mocks.render.mockRejectedValue(new Error("private detail"))
    await finish(); trigger(); await screen.findByText("private detail")
    expect(emitted("photo_preview_error")[0]?.[1]).toMatchObject({ category: phase })
    expect(JSON.stringify(events.mock.calls)).not.toContain("private detail")
    expect(emitted("photo_generation_ready")).toHaveLength(0)
  })

  it("waits until visible for display and records image errors only once", async () => {
    mocks.render.mockResolvedValue({ imageDataUrl: image })
    await finish(); trigger()
    const img = await screen.findByAltText("Photoreal bookshelf render")
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" })
    fireEvent.load(img)
    expect(emitted("photo_preview_displayed")).toHaveLength(0)
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" })
    fireEvent(document, new Event("visibilitychange"))
    expect(emitted("photo_preview_displayed")).toHaveLength(1)
    click("Close"); trigger()
    const reopened = await screen.findByAltText("Photoreal bookshelf render")
    fireEvent.error(reopened); fireEvent.error(reopened)
    fireEvent(document, new Event("visibilitychange"))
    expect(emitted("photo_preview_error")).toHaveLength(1)
    expect(emitted("photo_preview_error")[0]?.[1]).toMatchObject({ category: "image" })
    expect(emitted("photo_preview_displayed")).toHaveLength(1)
  })

  it("counts reaching Review and clicking Checkout without treating it as payment", async () => {
    window.localStorage.removeItem("pbs_quote_email")
    mocks.render.mockResolvedValue({ imageDataUrl: image })
    await finish(); trigger(); await screen.findByAltText("Photoreal bookshelf render")
    click("Close"); click("Review"); click("Checkout")
    await waitFor(() => expect(mocks.checkout).toHaveBeenCalledTimes(1))
    expect(emitted("photo_preview_continued").map(([, props]) => props.action)).toEqual(["review", "checkout_click"])
  })

  it.each(["absent", "throws"])("keeps navigation and generation working when measurement %s", async (mode) => {
    if (mode === "absent") delete window.__lovableEvents
    else events.mockImplementation(() => { throw new Error("analytics unavailable") })
    mocks.render.mockResolvedValue({ imageDataUrl: image })
    await finish(); trigger()
    fireEvent.load(await screen.findByAltText("Photoreal bookshelf render"))
    click("Close"); click("Review")
    expect(screen.getByRole("button", { name: "Checkout" })).toBeEnabled()
    if (mode === "throws") expect(emitted("photo_preview_continued").at(-1)?.[1]).toMatchObject({ action: "review" })
  })
})
