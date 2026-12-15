import { beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { BookshelfConfigurator } from "../BookshelfConfigurator"

const mocks = vi.hoisted(() => ({ render: vi.fn(), capture: vi.fn() }))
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
const image = "data:image/png;base64,bmV3"

beforeEach(() => {
  localStorage.removeItem("bookshelf-config")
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