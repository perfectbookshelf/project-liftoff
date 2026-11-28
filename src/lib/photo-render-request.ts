import { splitFinish } from "./finish"

export interface PhotoRenderInput {
  imageDataUrl: string
  finishLabel: string
  typeLabel: string
  dimensions: string
  finishId?: string
  /** Number of closed modules in each shelf row, bottom row first. */
  moduleCounts?: number[]
}

/** Spell out, row by row, which bays are closed modules and which are open spaces. */
export function describeBays(moduleCounts: number[] | undefined): string {
  const rows = (moduleCounts ?? []).filter(count => Number.isInteger(count) && count > 0 && count <= 12).slice(0, 12)
  if (rows.length === 0) return ""
  const lines = rows.map((count, index) => {
    const bays = Array.from({ length: count * 2 - 1 }, (_, bay) => (bay % 2 === 0 ? "MODULE" : "OPEN SPACE"))
    return `Row ${index + 1}${index === 0 ? " (bottom)" : index === rows.length - 1 ? " (top)" : ""}, left to right: ${bays.join(" | ")} — ${count} modules, ${count - 1} open space${count === 2 ? "" : "s"}.`
  })
  return ` Exact bay sequence: ${lines.join(" ")}`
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
  const baguettes = `BAGUETTES (signature detail, must be clearly visible): a baguette is a separate slim solid-wood moulding strip, about 3/4 inch wide, in ${baguetteFinish}. One runs along the full front edge of EVERY horizontal board, top and bottom boards included, and one runs up the front edge of EVERY module side panel. Each baguette stands slightly proud of the panel behind it, with a fine visible joint line and a soft shadow, so every module opening is outlined by a crisp raised frame. They are applied strips, NOT flat edge banding and NOT merely a coloured board edge: the panel material remains visible just behind each strip. Do not omit, flatten, merge or thin out any baguette. Add this strip to a board or side panel even when the reference draws that edge plain.`
  const openSpaces = `OPEN SPACES BETWEEN MODULES: each shelf row alternates closed modules and open spaces. A MODULE is a box with two side panels and a back panel. An OPEN SPACE is the empty bay between two modules: it has NO back panel, NO side panels of its own and nothing inside it, so the room wall behind the furniture is seen straight through it, with the same wall colour, light and shadow as the wall around the furniture. In the reference the flat grey backdrop seen through those bays is empty air, not a panel: replace it with the real wall. Never close an open space with a back panel of any colour, and never remove a module's back panel.${describeBays(data.moduleCounts)}`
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
${openSpaces}
CHANGE ONLY: the surrounding room, lighting and material realism. Show natural wood grain with clean handcrafted joinery, a modest modern residential room, daylight, off-white wall and light wood plank floor. No gallery, oversized loft or dramatic low-angle perspective.
FLOOR CONTACT: preserve the grounded reference. The lowest existing board rests directly on the floor; its underside and floor meet with a tight contact shadow and absolutely no air gap. No levitation, wall mounting, feet, legs, pedestal, plinth or invented support. Keep the entire base and floor contact visible.
COMPOSITION: full furniture clearly visible, approximately 75% of image height, natural eye-level three-quarter view, crisp furniture detail. No people, text, logos, books or decorations. Do not crop the top or base.`)
  return form
}