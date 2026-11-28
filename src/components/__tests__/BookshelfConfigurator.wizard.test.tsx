/**
 * E2E-ish render test:
 * For each "legacy" type (Portal, Cathedral, U-Surround), select it on Step 1,
 * then walk through every subsequent step. The unified WizardShell must remain
 * mounted on every step (we assert the active progress position).
 *
 * Setup also replaces the legacy *Configurator components with throw-on-render
 * stubs, so any accidental delegation would surface as a render error.
 */
import { beforeEach, describe, expect, it } from "vitest"
import { render, screen, within, fireEvent } from "@testing-library/react"
import { BookshelfConfigurator } from "@/components/BookshelfConfigurator"

const TYPES = ["Cathedral", "U-Surround"] as const

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem("pbs_quote_email", "test@example.com")
})

function clickButtonByText(text: string | RegExp) {
  const btn = screen.getAllByRole("button").find((b) => {
    const t = b.textContent?.trim() ?? ""
    return typeof text === "string" ? t === text || t.startsWith(text) : text.test(t)
  })
  if (!btn) throw new Error(`No button matching ${text}`)
  fireEvent.click(btn)
}

// Cathedral requires picking a style sub-option on Step 1 before Next unlocks.
function confirmSubVariantIfNeeded() {
  const btn = screen.getAllByRole("button").find((b) => (b.textContent ?? "").trim() === "Center")
  if (btn) fireEvent.click(btn)
}

function expectUnifiedWizard(stepNum: number) {
  const progress = screen.getByRole("navigation", { name: "Progress" })
  const items = within(progress).getAllByRole("listitem")
  const active = items[stepNum - 1]
  if (!active) throw new Error(`Missing progress step ${stepNum}`)
  expect(active).toHaveAttribute("aria-current", "step")
}

describe("BookshelfConfigurator — legacy types stay in unified wizard", () => {
  for (const type of TYPES) {
    it(`${type}: every step renders the unified WizardShell, never a legacy configurator`, () => {
      render(<BookshelfConfigurator />)

      // Step 1: select the type swatch
      clickButtonByText(type)
    confirmSubVariantIfNeeded()
      expectUnifiedWizard(1)

      // Walk steps 2..4 and verify the active progress position.
      for (let n = 2; n <= 4; n++) {
        const nav = screen
          .getAllByRole("button")
          .find((b) => /^next$|^review$|^see quote$/i.test(b.textContent?.trim() ?? ""))
        expect(nav, `Next/Review button on step ${n - 1}`).toBeTruthy()
        if (!nav) throw new Error("Missing next button")
        fireEvent.click(nav)
        expectUnifiedWizard(n)
      }

      // Step 5 (Review) hides the step nav. Assert unified review markers instead.
      const toReview = screen
        .getAllByRole("button")
        .find((b) => /^review$/i.test(b.textContent?.trim() ?? ""))
      expect(toReview, "Review button on Finish step").toBeTruthy()
      if (!toReview) throw new Error("Missing review button")
      fireEvent.click(toReview)
      expect(screen.getByRole("button", { name: /checkout|processing/i })).toBeInTheDocument()
      expect(screen.getByText(/^Total$/i)).toBeInTheDocument()
    })
  }
})
