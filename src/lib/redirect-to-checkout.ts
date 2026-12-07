/**
 * Redirect the user to an external URL (Shopify checkout, consultation, etc.).
 *
 * Preference order:
 *  1. Top-level navigation in the same tab (works when not iframed, or when
 *     the iframe is same-origin / allow-top-navigation).
 *  2. postMessage to the parent so an integrator can handle the redirect.
 *  3. Fallback: open in a new tab only if neither path can be attempted.
 *
 * Each call must use exactly one path: cart/add URLs mutate the cart, so
 * notifying the parent AND navigating top can add the same shelf twice.
 *
 * Returns true if some redirect path was attempted, false otherwise.
 */
export function redirectToCheckout(checkoutUrl: string): boolean {
  if (typeof window === "undefined") return false

  const inIframe = window.self !== window.top
  if (!inIframe) {
    window.location.href = checkoutUrl
    return true
  }

  // Try to navigate the top window in the same tab.
  try {
    if (window.top) {
      window.top.location.href = checkoutUrl
      return true
    }
  } catch {
    /* blocked — delegate to the embedding page instead */
  }

  // The store listener owns navigation after this message. Do not also
  // open a tab: that would issue a second cart/add request.
  try {
    window.parent.postMessage({ type: "pbs-checkout-redirect", checkoutUrl }, "*")
    return true
  } catch {
    /* messaging unavailable — fall through to new-tab fallback */
  }

  // Last resort: new tab (popup may be blocked).
  const w = window.open(checkoutUrl, "_blank", "noopener,noreferrer")
  return !!w
}
