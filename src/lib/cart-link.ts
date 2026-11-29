// Link that adds one custom shelf to the normal Shopify cart and lands on checkout
// (never the cart page), so several shelves and store products share one payment.
type Prop = { name: string; value: string }

/** Longer links risk being cut by browsers or proxies; the caller falls back to a draft order. */
export const MAX_CART_URL_LENGTH = 6000

// Never put the customer's email in a URL (history, logs, analytics).
const URL_EXCLUDED = new Set(["_quote_email"])
const SAFE_CODE = /^[A-Za-z0-9_-]{1,64}$/

export function buildCartCheckoutUrl(input: {
  storeOrigin: string
  variantId: number
  properties: Prop[]
  discountCode?: string | null
}): string | null {
  const origin = input.storeOrigin.trim().replace(/\/+$/, "")
  if (!/^https:\/\/[^/]+$/.test(origin) || !Number.isInteger(input.variantId) || input.variantId <= 0) return null
  const parts = [`id=${input.variantId}`, "quantity=1"]
  for (const { name, value } of input.properties) {
    if (!name || !value || URL_EXCLUDED.has(name)) continue
    parts.push(`${encodeURIComponent(`properties[${name}]`)}=${encodeURIComponent(value)}`)
  }
  const code = input.discountCode?.trim() ?? ""
  // Add first, then let the store's discount link put the code on the session and open checkout.
  // (The reverse order loses the details: the discount link re-encodes its redirect.)
  const returnTo = SAFE_CODE.test(code) ? `/discount/${code}?redirect=/checkout` : "/checkout"
  parts.push(`return_to=${encodeURIComponent(returnTo)}`)
  const url = `${origin}/cart/add?${parts.join("&")}`
  return url.length <= MAX_CART_URL_LENGTH ? url : null
}

export const isCartCheckoutUrl = (url: string) => url.includes("/cart/add?")
