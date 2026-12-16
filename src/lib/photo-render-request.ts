import { splitFinish } from "./finish"

export interface PhotoRenderInput {
  imageDataUrl: string
  finishLabel: string
  typeLabel: string
  dimensions: string
  finishId?: string
  /** Number of closed modules in each shelf row, bottom row first. */
  moduleCounts?: number[]
  /** 1-based numbers of the rows whose end modules sit 3" in from the board ends. */
  steppedRows?: number[]
  /** Module height and front-to-back depth of each shelf row in inches, bottom row first. */
  rows?: PhotoRow[]
}

export interface PhotoRow { height: number; depth: number }

const inches = (value: number) => String(Math.round(value * 100) / 100)

/** State each row's real front-to-back depth; the image model otherwise draws shallow modules. */
export function describeDepth(rows: PhotoRow[] | undefined): string {
  const valid = (rows ?? []).filter(row => row.height > 0 && row.depth > 0 && row.height <= 120 && row.depth <= 60).slice(0, 12)
  if (valid.length === 0) return ""
  const lines = valid.map((row, index) => {
    const ratio = row.depth / row.height
    const shape = Math.abs(ratio - 1) < 0.03
      ? "each module side panel is a SQUARE, exactly as deep as it is tall"
      : `each module side panel is ${inches(ratio)} times as deep as it is tall`
    return `Row ${index + 1}${index === 0 ? " (bottom)" : index === valid.length - 1 ? " (top)" : ""}: modules ${inches(row.height)} inches tall and ${inches(row.depth)} inches deep front to back — ${shape}.`
  })
  const deepest = Math.max(...valid.map(row => row.depth))
  const shallower = valid.map((row, index) => (row.depth < deepest ? index + 1 : 0)).filter(Boolean)
  const stepped = shallower.length === 0
    ? ` Every row has the same ${inches(deepest)}-inch depth, so the furniture is one straight block from front to back.`
    : ` STEPPED DEPTH: row${shallower.length === 1 ? "" : "s"} ${shallower.join(", ")} ${shallower.length === 1 ? "is" : "are"} shallower than the ${inches(deepest)}-inch rows; keep each step exactly where the reference shows it.`
  return `
DEPTH (must be preserved exactly): the reference is drawn to scale, so the visible side panels show the true front-to-back depth. ${lines.join(" ")}${stepped} The horizontal boards are as deep as the modules they carry. Do NOT make the modules or boards shallower or thinner front to back than in the reference; this is deep furniture, not a shallow wall grid.`
}

/** Spell out, row by row, which bays are closed modules and which are open spaces. */
export function describeBays(moduleCounts: number[] | undefined, steppedRows: number[] = []): string {
  const rows = (moduleCounts ?? []).filter(count => Number.isInteger(count) && count > 0 && count <= 12).slice(0, 12)
  if (rows.length === 0) return ""
  const lines = rows.map((count, index) => {
    const bays = Array.from({ length: count * 2 - 1 }, (_, bay) => (bay % 2 === 0 ? "MODULE" : "OPEN SPACE"))
    return `Row ${index + 1}${index === 0 ? " (bottom)" : index === rows.length - 1 ? " (top)" : ""}, left to right: ${bays.join(" | ")} — ${count} modules, ${count - 1} open space${count === 2 ? "" : "s"}.`
  })
  const stepped = steppedRows.filter(row => Number.isInteger(row) && row >= 1 && row <= rows.length)
  const uneven = stepped.length === 0 ? "" : ` UNEVEN LAYOUT (must be preserved exactly as in the reference): every horizontal board has the same full length, but the rows alternate. In row${stepped.length === 1 ? "" : "s"} ${stepped.join(", ")} the modules are STEPPED IN: the first module starts about 3 inches in from the open end of the boards and the last module ends about 3 inches before the opposite open end, so the boards above and below overhang past those end modules. Where two walls of the furniture meet in a corner the row stays joined and is not stepped in. In every other row the end modules are flush with the board ends. Do not align the stepped-in rows with the flush rows and do not shorten any board.`
  return ` Exact bay sequence: ${lines.join(" ")}${uneven}`
}

export function photoRenderForm(data: PhotoRenderInput): FormData {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(data.imageDataUrl)
  if (!match) throw new Error("Invalid image input")
  const binary = atob(match[2])
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0))
  const finish = data.finishId ? splitFinish(data.finishId) : null
  const materials = finish
    ? `Horizontal boards and shelves, vertical sides: ${finish.internalFinish}. Back panels: ${finish.backFinish}. Front baguettes/trim: ${finish.frameFinish}. Oak means natural white oak wood, NOT white paint. White is solid matte white, Black is solid matte black. Do not reverse these finishes.`
    : `Match the material placement in the reference and the selected finish: ${data.finishLabel}.`
  const trimConstraint = finish?.internalFinish === "White" && finish.frameFinish === "Oak"
    ? " WHITE OAK / WHITE OVERRIDE: there are NO white baguettes. Every front baguette, edge trim and cubby frame is natural oak with visible wood grain, never white-painted. White applies ONLY to the sides and horizontal shelf boards; existing back panels remain oak. Apply this assignment even if the reference appears ambiguous."
    : ""
  const baguetteFinish = finish?.frameFinish ?? "the selected finish"
  const baguettes = `BAGUETTES (signature detail, must be clearly visible): a baguette is a separate slim solid-wood strip, about 3/4 inch wide and 1/2 inch thick, in ${baguetteFinish}. HORIZONTAL: one runs along the full front edge of EVERY horizontal board, top and bottom boards included. VERTICAL (the defining detail): one is applied to the front edge of EVERY module side panel, and it is the frontmost element of the furniture. Each vertical baguette stands PROUD, about 1/4 inch further forward than the front edges of the horizontal boards, so it casts a thin shadow onto them. Each vertical baguette is also slightly TALLER than its module opening: its top end and its bottom end each run about 5/16 inch past the opening and LAP OVER the front edge of the horizontal board above and below, covering a little under half of that board's edge. The horizontal board edge passes continuously BEHIND the vertical baguettes; the vertical baguettes are never cut off flush where they meet a board, never mitred into it and never set back behind it. Each vertical baguette ends in a crisp square-cut end sitting on the face of the board edge, and a thin sliver of board edge stays visible between the baguette ends of two stacked rows, so the verticals of one row do not merge with those of the next row into one long post. The front of the furniture is therefore NOT one flat flush grid: it reads as horizontal board edges with short raised vertical strips overlapping them. Baguettes are applied strips, NOT flat edge banding and NOT merely a coloured board edge. Do not omit, flatten, merge or thin out any baguette, and add them even when the reference draws an edge plain.`
  const openSpaces = `OPEN SPACES BETWEEN MODULES: each shelf row alternates closed modules and open spaces. A MODULE is a box with two side panels and a back panel. An OPEN SPACE is the empty bay between two modules: it has NO back panel, NO side panels of its own and nothing inside it, so the room wall behind the furniture is seen straight through it, with the same wall colour, light and shadow as the wall around the furniture. In the reference the flat grey backdrop seen through those bays is empty air, not a panel: replace it with the real wall. Never close an open space with a back panel of any colour, and never remove a module's back panel.${describeBays(data.moduleCounts, data.steppedRows)}`
  const form = new FormData()
  form.set("model", "openai/gpt-image-2.5-sunburst")
  form.set("image", new File([bytes], "grounded-furniture.png", { type: match[1] }))
  form.set("size", "1536x1024")
  form.set("quality", "high")
  form.set("output_format", "png")
  form.set("prompt", `Edit the reference into a photorealistic furniture catalogue photograph.
REFERENCE ROLE: the supplied image is the exact furniture design with its base already grounded. Furniture: ${data.typeLabel}, dimensions in inches: ${data.dimensions}, finish: ${data.finishLabel}.
KEEP UNCHANGED: the exact silhouette, proportions, shelf count, stepped/sloped profile, divisions, open gaps between modules, panel thickness and material assignment. Do not add, remove or rearrange pieces. ${materials}${trimConstraint}
${baguettes}
${openSpaces}${describeDepth(data.rows)}
CHANGE ONLY: the surrounding room, lighting and material realism. Show natural wood grain with clean handcrafted joinery, a modest modern residential room, daylight, off-white wall and light wood plank floor. No gallery, oversized loft or dramatic low-angle perspective.
FLOOR CONTACT: preserve the grounded reference. The lowest existing board rests directly on the floor; its underside and floor meet with a tight contact shadow and absolutely no air gap. No levitation, wall mounting, feet, legs, pedestal, plinth or invented support. Keep the entire base and floor contact visible.
COMPOSITION: full furniture clearly visible, approximately 75% of image height, crisp furniture detail. Keep EXACTLY the camera angle, viewpoint and perspective of the reference (a three-quarter view that shows the module sides); do not turn the furniture to face the camera. No people, text, logos, books or decorations. Do not crop the top or base.`)
  return form
}