import { describe, it, expect } from "vitest"
import * as THREE from "three"
import { prepareGroundedPhoto } from "../grounded-photo"
import { photoRenderForm } from "../photo-render-request"

describe("photo reference", () => {
  it("grounds even elevated furniture without changing the preview", () => {
    const group = new THREE.Group()
    group.position.y = 10
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(70, 60, 14))
    mesh.position.y = 30
    group.add(mesh)
    const before = new THREE.Box3().setFromObject(group)
    const photo = prepareGroundedPhoto(group, null, "hsl(0 0% 96%)")
    const after = new THREE.Box3().setFromObject(photo.model)
    expect(after.min.y).toBeCloseTo(0)
    expect(after.getSize(new THREE.Vector3()).toArray()).toEqual(before.getSize(new THREE.Vector3()).toArray())
    expect(group.position.y).toBe(10)
    expect(photo.floor.position.y).toBeCloseTo(-0.005)
    expect(photo.floor.receiveShadow).toBe(true)
  })
  it.each([[160, 84, 14], [24, 96, 7], [70, 60, 14], [140, 30, 10]])("shows the sides and keeps a %i x %i x %i design in frame", (w, h, d) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d))
    const photo = prepareGroundedPhoto(mesh, null, "#8f9499")
    expect(photo.camera.position.x).toBeGreaterThan(0)
    expect(Math.atan2(photo.camera.position.x, photo.camera.position.z)).toBeCloseTo(THREE.MathUtils.degToRad(30))
    photo.camera.updateProjectionMatrix()
    for (const x of [-w / 2, w / 2]) for (const y of [0, h]) for (const z of [-d / 2, d / 2]) {
      const ndc = new THREE.Vector3(x, y, z).project(photo.camera)
      expect(Math.abs(ndc.x)).toBeLessThan(0.95)
      expect(Math.abs(ndc.y)).toBeLessThan(0.95)
    }
  })
  it("uploads real image bytes for the selected finish", () => {
    const form = photoRenderForm({ imageDataUrl: "data:image/png;base64,aGk=", finishId: "Oak/White", finishLabel: "White Oak / White", typeLabel: "Bookshelf", dimensions: "70 × 60" })
    expect(form.get("model")).toBe("openai/gpt-image-2.5-sunburst")
    expect(form.get("image")).toBeInstanceOf(File)
    expect(form.has("response_format")).toBe(false)
  })
  it("forbids white baguettes for White Oak / White photos", () => {
    const form = photoRenderForm({ imageDataUrl: "data:image/png;base64,aGk=", finishId: "Oak/White", finishLabel: "White Oak / White", typeLabel: "Bookshelf", dimensions: "70 × 60" })
    const prompt = String(form.get("prompt"))
    expect(prompt).toContain("there are NO white baguettes")
    expect(prompt).toContain("Front baguettes/trim: Oak")
    expect(prompt).toContain("Horizontal boards and shelves, vertical sides: White")
    expect(prompt).toContain("Back panels: Oak")
  })
  it("preserves white baguettes for the all-white finish", () => {
    const form = photoRenderForm({ imageDataUrl: "data:image/png;base64,aGk=", finishId: "White/White", finishLabel: "White", typeLabel: "Bookshelf", dimensions: "70 × 60" })
    const prompt = String(form.get("prompt"))
    expect(prompt).toContain("Front baguettes/trim: White")
    expect(prompt).not.toContain("there are NO white baguettes")
  })
})
describe("photo request details", () => {
  const base = { imageDataUrl: "data:image/png;base64,aGk=", finishId: "Maple/Black", finishLabel: "Maple / Black", typeLabel: "Bookshelf", dimensions: "70 × 30" }
  it("requires raised baguettes in the accent finish on every board and module side", () => {
    const prompt = String(photoRenderForm(base).get("prompt"))
    expect(prompt).toContain("BAGUETTES")
    expect(prompt).toContain("about 3/4 inch wide and 1/2 inch thick, in Black")
    expect(prompt).toContain("stands PROUD")
    expect(prompt).toContain("LAP OVER the front edge of the horizontal board above and below")
    expect(prompt).toContain("NOT flat edge banding")
  })
  it("lists the open spaces between modules row by row, bottom first", () => {
    const prompt = String(photoRenderForm({ ...base, moduleCounts: [3, 2] }).get("prompt"))
    expect(prompt).toContain("NO back panel")
    expect(prompt).toContain("Row 1 (bottom), left to right: MODULE | OPEN SPACE | MODULE | OPEN SPACE | MODULE — 3 modules, 2 open spaces.")
    expect(prompt).toContain("Row 2 (top), left to right: MODULE | OPEN SPACE | MODULE — 2 modules, 1 open space.")
  })
  it("states each row's real depth and height, bottom first", () => {
    const prompt = String(photoRenderForm({ ...base, rows: [{ height: 14, depth: 14 }, { height: 14, depth: 14 }] }).get("prompt"))
    expect(prompt).toContain("Row 1 (bottom): modules 14 inches tall and 14 inches deep front to back — each module side panel is a SQUARE")
    expect(prompt).toContain("Every row has the same 14-inch depth")
    expect(prompt).toContain("Keep EXACTLY the camera angle")
    expect(prompt).not.toContain("natural eye-level three-quarter view")
  })
  it("names the shallower rows of a stepped profile", () => {
    const prompt = String(photoRenderForm({ ...base, rows: [{ height: 14, depth: 14 }, { height: 12, depth: 9 }, { height: 12, depth: 9 }] }).get("prompt"))
    expect(prompt).toContain("Row 2: modules 12 inches tall and 9 inches deep front to back — each module side panel is 0.75 times as deep as it is tall.")
    expect(prompt).toContain("STEPPED DEPTH: rows 2, 3 are shallower than the 14-inch rows")
  })
  it("omits the depth section when no rows are sent", () => {
    expect(String(photoRenderForm(base).get("prompt"))).not.toContain("DEPTH (must be preserved exactly)")
  })
  it("still states the open-space rule when no bay list is sent", () => {
    const prompt = String(photoRenderForm(base).get("prompt"))
    expect(prompt).toContain("OPEN SPACES BETWEEN MODULES")
    expect(prompt).not.toContain("Exact bay sequence")
  })
})
