import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanupStaleQuoteProducts } from "../shopify-quote-product.server"

afterEach(() => vi.unstubAllGlobals())

const product = (id: string, sku: string) => ({ id, tags: ["pbs-quote"], variants: { nodes: [{ sku }] } })

function stubShopify(orderedSkus: string[], products: unknown[]) {
  const mutations: { query: string; variables: any }[] = []
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => {
    const { query, variables } = JSON.parse(String(init.body))
    if (query.includes("products(first")) return Response.json({ data: { products: { nodes: products } } })
    if (query.includes("orders(first")) {
      const ordered = orderedSkus.some((sku) => variables.q === `sku:${sku}`)
      return Response.json({ data: { orders: { nodes: ordered ? [{ id: "o1" }] : [] } } })
    }
    if (query.includes("publications(first")) {
      return Response.json({ data: { shop: { primaryDomain: { url: "https://example.com" } }, publications: { nodes: [{ id: "gid://shopify/Publication/1", name: "Online Store" }] } } })
    }
    mutations.push({ query, variables })
    if (query.includes("publishableUnpublish")) return Response.json({ data: { publishableUnpublish: { userErrors: [] } } })
    if (query.includes("productUpdate")) return Response.json({ data: { productUpdate: { product: { id: variables.product.id, status: "ARCHIVED" }, userErrors: [] } } })
    return Response.json({ data: {} })
  }))
  return mutations
}

describe("30-day cleanup of cart shelves", () => {
  it("deletes a shelf that was never ordered and keeps one that was", async () => {
    const mutations = stubShopify(["PBS-Q-PAID"], [product("gid://p/1", "PBS-Q-ABANDONED"), product("gid://p/2", "PBS-Q-PAID")])
    const result = await cleanupStaleQuoteProducts("example", "token")
    expect(result).toEqual({ checked: 2, deleted: 1, kept: 1 })
    const deleted = mutations.filter((m) => m.query.includes("productDelete")).map((m) => m.variables.input.id)
    expect(deleted).toEqual(["gid://p/1"])
    const unpublished = mutations.filter((m) => m.query.includes("publishableUnpublish"))
    expect(unpublished.map((m) => m.variables.id)).toEqual(["gid://p/2"])
    const archived = mutations.filter((m) => m.query.includes("productUpdate"))
    expect(archived.map((m) => m.variables.product)).toEqual([{ id: "gid://p/2", status: "ARCHIVED" }])
  })

  it("keeps a shelf when the store cannot say whether it was ordered", async () => {
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => {
      const { query } = JSON.parse(String(init.body))
      if (query.includes("products(first")) return Response.json({ data: { products: { nodes: [product("gid://p/1", "PBS-Q-X")] } } })
      return new Response("error", { status: 500 })
    }))
    expect(await cleanupStaleQuoteProducts("example", "token")).toEqual({ checked: 1, deleted: 0, kept: 1 })
  })
})
