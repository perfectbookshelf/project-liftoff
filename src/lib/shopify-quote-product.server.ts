// One hidden Shopify product per checkout quote, so the 3D render shows as the
// checkout thumbnail. Products are tagged "pbs-quote" and listed on the Online Store
// channel only (so the store cart accepts them), hidden from search and the sitemap.
import { shopifyGraphQL } from "./shopify-files.server"

export const QUOTE_TAG = "pbs-quote"
const DRAFT_TAG_PREFIX = "pbs-draft-"
export const QUOTE_SKU_PREFIX = "PBS-Q-"

/** Store address and Online Store channel, needed to put a quote product in the store cart. */
async function getStorefront(shop: string, token: string): Promise<{ origin: string; publicationId: string } | null> {
  const data = await shopifyGraphQL<any>(shop, token,
    `query { shop { primaryDomain { url } } publications(first: 25) { nodes { id name } } }`, {})
  const origin: string | undefined = data?.shop?.primaryDomain?.url
  const publicationId: string | undefined = data?.publications?.nodes?.find((n: any) => n?.name === "Online Store")?.id
  return origin && publicationId ? { origin: origin.replace(/\/+$/, ""), publicationId } : null
}

export async function createQuoteProduct(
  shop: string, token: string,
  input: { title: string; price: string; imageUrl: string | null },
): Promise<{ productId: string; variantId: number; sku: string; storeOrigin: string | null } | null> {
  const sku = `${QUOTE_SKU_PREFIX}${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`.toUpperCase()
  const created = await shopifyGraphQL<any>(shop, token,
    `mutation($product: ProductCreateInput!, $media: [CreateMediaInput!]) {
      productCreate(product: $product, media: $media) {
        product { id variants(first: 1) { nodes { id } } }
        userErrors { field message }
      }
    }`,
    {
      product: { title: input.title.slice(0, 255), status: "ACTIVE", tags: [QUOTE_TAG], productType: "Custom quote", vendor: "The Perfect Bookshelf",
        templateSuffix: "pbs-quote",
        // Keeps the product out of search engines, the sitemap and store search.
        metafields: [{ namespace: "seo", key: "hidden", type: "number_integer", value: "1" }] },
      media: input.imageUrl ? [{ originalSource: input.imageUrl, mediaContentType: "IMAGE", alt: input.title.slice(0, 255) }] : [],
    })
  const product = created?.productCreate?.product
  const variantGid: string | undefined = product?.variants?.nodes?.[0]?.id
  if (!product?.id || !variantGid) {
    console.warn("Quote productCreate failed", JSON.stringify(created?.productCreate?.userErrors))
    return null
  }
  const updated = await shopifyGraphQL<any>(shop, token,
    `mutation($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
      productVariantsBulkUpdate(productId: $productId, variants: $variants) { userErrors { field message } }
    }`,
    { productId: product.id, variants: [{ id: variantGid, price: input.price, taxable: true, inventoryPolicy: "CONTINUE", inventoryItem: { tracked: false, requiresShipping: true, sku } }] })
  const errors = updated?.productVariantsBulkUpdate?.userErrors
  if (!updated || errors?.length) {
    console.warn("Quote variant price update failed", JSON.stringify(errors))
    await deleteProduct(shop, token, product.id)
    return null
  }
  // Without the Online Store listing the cart rejects the variant; the caller then uses a draft order.
  let storeOrigin: string | null = null
  const storefront = await getStorefront(shop, token)
  if (storefront) {
    const published = await shopifyGraphQL<any>(shop, token,
      `mutation($id: ID!, $input: [PublicationInput!]!) {
        publishablePublish(id: $id, input: $input) { userErrors { field message } }
      }`,
      { id: product.id, input: [{ publicationId: storefront.publicationId }] })
    const publishErrors = published?.publishablePublish?.userErrors
    if (published?.publishablePublish && !publishErrors?.length) storeOrigin = storefront.origin
    else console.warn("Quote product publish failed", JSON.stringify(publishErrors))
  }
  return { productId: product.id, variantId: Number(variantGid.split("/").pop()), sku, storeOrigin }
}

/** True when any order contains this quote SKU. Null when Shopify could not answer. */
async function quoteSkuWasOrdered(shop: string, token: string, sku: string): Promise<boolean | null> {
  const data = await shopifyGraphQL<any>(shop, token,
    `query($q: String!) { orders(first: 1, query: $q) { nodes { id } } }`, { q: `sku:${sku}` })
  const nodes = data?.orders?.nodes
  return Array.isArray(nodes) ? nodes.length > 0 : null
}

export async function tagQuoteWithDraft(shop: string, token: string, productId: string, draftId: number | string) {
  await shopifyGraphQL(shop, token,
    `mutation($id: ID!, $tags: [String!]!) { tagsAdd(id: $id, tags: $tags) { userErrors { message } } }`,
    { id: productId, tags: [`${DRAFT_TAG_PREFIX}${draftId}`] })
}

export async function deleteProduct(shop: string, token: string, productId: string) {
  await shopifyGraphQL(shop, token,
    `mutation($input: ProductDeleteInput!) { productDelete(input: $input) { deletedProductId } }`,
    { input: { id: productId } })
}

/** An ordered quote must remain in order history, but never remain a public store product. */
async function unpublishAndArchiveOrderedQuote(shop: string, token: string, productId: string): Promise<boolean> {
  const storefront = await getStorefront(shop, token)
  if (!storefront) return false
  const unpublished = await shopifyGraphQL<any>(shop, token,
    `mutation($id: ID!, $input: [PublicationInput!]!) {
      publishableUnpublish(id: $id, input: $input) { userErrors { field message } }
    }`,
    { id: productId, input: [{ publicationId: storefront.publicationId }] })
  const unpublishErrors = unpublished?.publishableUnpublish?.userErrors
  if (!unpublished?.publishableUnpublish || unpublishErrors?.length) {
    console.warn("Ordered quote unpublish failed", JSON.stringify(unpublishErrors))
    return false
  }
  const archived = await shopifyGraphQL<any>(shop, token,
    `mutation($product: ProductUpdateInput!) {
      productUpdate(product: $product) { product { id status } userErrors { field message } }
    }`,
    { product: { id: productId, status: "ARCHIVED" } })
  const archiveErrors = archived?.productUpdate?.userErrors
  if (!archived?.productUpdate?.product || archiveErrors?.length) {
    console.warn("Ordered quote archive failed", JSON.stringify(archiveErrors))
    return false
  }
  return true
}

/** Deletes quote products older than `days` that were never ordered: cart quotes by SKU, draft quotes by draft status. */
export async function cleanupStaleQuoteProducts(shop: string, token: string, days = 30, now = new Date()) {
  const cutoff = new Date(now.getTime() - days * 86_400_000).toISOString()
  const data = await shopifyGraphQL<any>(shop, token,
    `query($q: String!) { products(first: 50, query: $q) { nodes { id tags variants(first: 1) { nodes { sku } } } } }`,
    { q: `tag:${QUOTE_TAG} AND created_at:<'${cutoff}'` })
  const result = { checked: 0, deleted: 0, kept: 0 }
  for (const p of data?.products?.nodes ?? []) {
    if (!p.tags.includes(QUOTE_TAG)) continue
    result.checked++
    const draftTag: string | undefined = p.tags.find((t: string) => t.startsWith(DRAFT_TAG_PREFIX))
    let open = true
    if (draftTag) {
      const res = await fetch(`https://${shop}.myshopify.com/admin/api/2025-01/draft_orders/${draftTag.slice(DRAFT_TAG_PREFIX.length)}.json`,
        { headers: { "X-Shopify-Access-Token": token } })
      if (res.ok) open = (await res.json())?.draft_order?.status === "open"
      else if (res.status !== 404) { result.kept++; continue }
    } else {
      const sku: string | undefined = p.variants?.nodes?.[0]?.sku
      if (sku?.startsWith(QUOTE_SKU_PREFIX)) {
        const ordered = await quoteSkuWasOrdered(shop, token, sku)
        if (ordered === null) { result.kept++; continue }
        open = !ordered
      }
    }
    if (open) { await deleteProduct(shop, token, p.id); result.deleted++ }
    else {
      // Ordered: retain order history, but remove the public product before stopping checks.
      const hidden = await unpublishAndArchiveOrderedQuote(shop, token, p.id)
      if (!hidden) { result.kept++; continue }
      await shopifyGraphQL(shop, token,
        `mutation($id: ID!, $tags: [String!]!) { tagsRemove(id: $id, tags: $tags) { userErrors { message } } }`,
        { id: p.id, tags: [QUOTE_TAG] })
      await shopifyGraphQL(shop, token,
        `mutation($id: ID!, $tags: [String!]!) { tagsAdd(id: $id, tags: $tags) { userErrors { message } } }`,
        { id: p.id, tags: ["pbs-quote-ordered"] })
      result.kept++
    }
  }
  return result
}
