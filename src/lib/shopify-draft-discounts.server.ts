/** REST-created drafts default to refusing codes entered on the checkout page.
 * Enable native Shopify eligibility checks without altering an existing discount.
 */
export async function enableCheckoutDiscountCodes(shop: string, token: string, draftId: number | string) {
  const handle = shop.trim().replace(/^https?:\/\//, "").split("/")[0]?.replace(/\.myshopify\.com$/i, "")
  if (!handle) throw new Error("Missing Shopify store")
  const response = await fetch(`https://${handle}.myshopify.com/admin/api/2025-10/graphql.json`, {
    method: "POST",
    headers: { "X-Shopify-Access-Token": token, "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `mutation($id: ID!, $input: DraftOrderInput!) {
        draftOrderUpdate(id: $id, input: $input) {
          draftOrder { id allowDiscountCodesInCheckout }
          userErrors { field message }
        }
      }`,
      variables: {
        id: `gid://shopify/DraftOrder/${draftId}`,
        input: { allowDiscountCodesInCheckout: true },
      },
    }),
  })
  if (!response.ok) {
    console.error("Shopify checkout discount setting failed", response.status, await response.text())
    throw new Error("Could not prepare checkout discount codes. Please try again.")
  }
  const result = await response.json() as {
    errors?: unknown
    data?: { draftOrderUpdate?: {
      draftOrder?: { allowDiscountCodesInCheckout?: boolean }
      userErrors?: Array<{ message: string }>
    } }
  }
  const update = result.data?.draftOrderUpdate
  if (result.errors || update?.userErrors?.length || update?.draftOrder?.allowDiscountCodesInCheckout !== true) {
    console.error("Shopify checkout discount setting rejected", result.errors ?? update?.userErrors)
    throw new Error("Could not prepare checkout discount codes. Please try again.")
  }
}