import { formatPrice } from "@/lib/display-format"
import { buildOrderProperties } from "@/lib/order-properties"
import { createFileRoute } from "@tanstack/react-router"
import { uploadDataUrlToShopifyFiles } from "@/lib/shopify-files.server"
import { createQuoteProduct, deleteProduct, tagQuoteWithDraft } from "@/lib/shopify-quote-product.server"
import { buildCartCheckoutUrl } from "@/lib/cart-link"
import { enableCheckoutDiscountCodes } from "@/lib/shopify-draft-discounts.server"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
}

function normalizeShopifyStore(store: string) {
  return store
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/\.myshopify\.com$/i, "")
}

export const Route = createFileRoute("/api/pbs-create-checkout")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 200, headers: corsHeaders }),
      POST: async ({ request }: { request: Request }) => {
        try {
          const body = await request.json()
          const { price, config, imageDataUrl, schematicDataUrl, email, discountCode } = body
          const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
          const cleanEmail =
            typeof email === "string" && EMAIL_RE.test(email.trim()) && email.trim().length <= 255
              ? email.trim().toLowerCase()
              : null
          const amount = Number.parseFloat(price)

          if (Number.isNaN(amount) || amount <= 0) {
            return Response.json({ error: "Invalid price" }, { status: 400, headers: corsHeaders })
          }

          const SHOPIFY_STORE = process.env.SHOPIFY_STORE
          const SHOPIFY_ACCESS_TOKEN = process.env.SHOPIFY_ACCESS_TOKEN

          if (!SHOPIFY_STORE || !SHOPIFY_ACCESS_TOKEN) {
            return Response.json({ error: "Missing Shopify configuration" }, { status: 500, headers: corsHeaders })
          }

          const dimensions = config?.dimensions || {}
          const width = config?.width ?? dimensions.width ?? dimensions.W ?? dimensions.wallWidth
          const height = config?.height ?? dimensions.height ?? dimensions.H ?? dimensions.wallHeight
          const shelves = Array.isArray(config?.shelves) ? config.shelves : []
          const shelvesCount = config?.shelvesCount ?? shelves.length

          const { properties, title: orderTitle, summary: orderSummary } = buildOrderProperties(config)
          if (cleanEmail) properties.push({ name: "_quote_email", value: cleanEmail })

          const shopName = normalizeShopifyStore(SHOPIFY_STORE)

          // Best-effort: upload preview + schematic so the customer sees them
          // in the invoice/checkout. Never block checkout if upload fails.
          const ts = Date.now()
          let previewUrl: string | null = null
          if (typeof imageDataUrl === "string" && imageDataUrl.startsWith("data:")) {
            const url = await uploadDataUrlToShopifyFiles(
              shopName,
              SHOPIFY_ACCESS_TOKEN,
              imageDataUrl,
              `pbs-preview-${ts}.png`,
            )
            if (url) { previewUrl = url; properties.push({ name: "_preview_image", value: url }) }
          }
          if (typeof schematicDataUrl === "string" && schematicDataUrl.startsWith("data:")) {
            const url = await uploadDataUrlToShopifyFiles(
              shopName,
              SHOPIFY_ACCESS_TOKEN,
              schematicDataUrl,
              `pbs-schematic-${ts}.png`,
            )
            if (url) properties.push({ name: "_schematic", value: url })
          }

          // Resolve coupon -> Shopify draft order discount
          let appliedDiscount: Record<string, string> | null = null
          const cleanCode =
            typeof discountCode === "string" && discountCode.trim().length > 0
              ? discountCode.trim().toUpperCase()
              : null
          if (cleanCode) {
            try {
              const lookupRes = await fetch(
                `https://${shopName}.myshopify.com/admin/api/2025-01/discount_codes/lookup.json?code=${encodeURIComponent(cleanCode)}`,
                { headers: { "X-Shopify-Access-Token": SHOPIFY_ACCESS_TOKEN }, redirect: "follow" },
              )
              if (lookupRes.ok) {
                const dc = (await lookupRes.json())?.discount_code
                if (dc?.price_rule_id) {
                  const prRes = await fetch(
                    `https://${shopName}.myshopify.com/admin/api/2025-01/price_rules/${dc.price_rule_id}.json`,
                    { headers: { "X-Shopify-Access-Token": SHOPIFY_ACCESS_TOKEN } },
                  )
                  if (prRes.ok) {
                    const rule = (await prRes.json()).price_rule
                    const rawValue = Math.abs(Number.parseFloat(rule.value))
                    if (!Number.isNaN(rawValue) && rawValue > 0) {
                      const isPercentage = rule.value_type === "percentage"
                      const discountAmount = isPercentage
                        ? (amount * rawValue) / 100
                        : Math.min(rawValue, amount)
                      appliedDiscount = {
                        description: rule.title || cleanCode,
                        title: rule.title || cleanCode,
                        value_type: isPercentage ? "percentage" : "fixed_amount",
                        value: rawValue.toString(),
                        amount: discountAmount.toFixed(2),
                      }
                      properties.push({
                        name: "Coupon",
                        value: `${cleanCode} (${isPercentage ? `${rawValue}%` : formatPrice(rawValue)} off)`,
                      })
                    }
                  }
                }
              }
            } catch (e) {
              console.error("Discount lookup failed:", e)
            }
          }

          // Hidden per-quote product so checkout shows the 3D render as the thumbnail.
          // Falls back to a custom line item if anything fails. Set PBS_QUOTE_PRODUCTS=off to disable.
          const quote = process.env.PBS_QUOTE_PRODUCTS === "off"
            ? null
            : await createQuoteProduct(shopName, SHOPIFY_ACCESS_TOKEN, { title: orderTitle, price: amount.toFixed(2), imageUrl: previewUrl })

          // Server-side source of truth for follow-up suppression: even if
          // the browser's earlier beacon was blocked, this lead checked out.
          const markLeadCheckedOut = async () => {
            if (!cleanEmail) return
            try {
              const { supabaseAdmin } = await import("@/integrations/supabase/client.server")
              const { error } = await supabaseAdmin
                .from("quote_leads")
                .update({ step_reached: "checkout-created", updated_at: new Date().toISOString() })
                .eq("email", cleanEmail)
              if (error) console.warn("Could not mark quote lead as checked out:", error)
            } catch (error) {
              console.warn("Could not mark quote lead as checked out:", error)
            }
          }

          // Preferred path: add the shelf to the normal store cart and land on checkout,
          // so several shelves and other products are paid together. The draft order
          // below remains the fallback when the product could not be listed.
          if (quote?.storeOrigin) {
            const cartUrl = buildCartCheckoutUrl({
              storeOrigin: quote.storeOrigin,
              variantId: quote.variantId,
              properties,
              discountCode: appliedDiscount ? cleanCode : null,
            })
            if (cartUrl) {
              await markLeadCheckedOut()
              return Response.json({ checkoutUrl: cartUrl, mode: "cart" }, { headers: corsHeaders })
            }
          }

          const buildPayload = (withEmail: boolean) => ({
            draft_order: {
              line_items: [
                quote ? { variant_id: quote.variantId, quantity: 1, properties } : {
                  title: orderTitle,
                  quantity: 1,
                  price: amount.toFixed(2),
                  // Custom (non-variant) line items default to not requiring
                  // shipping, which makes Shopify skip the address step.
                  // Force it on so every order captures a shipping address.
                  requires_shipping: true,
                  properties,
                },
              ],
              note: `PBS Configurator | ${orderSummary}${appliedDiscount ? ` | Coupon: ${cleanCode}` : ""}`,
              use_customer_default_address: true,
              ...(appliedDiscount ? { applied_discount: appliedDiscount } : {}),
              // Attaching the email links the draft order to a customer so any
              // saved address is prefilled. Some domains are rejected by
              // Shopify ("invalid domain name"), so we retry without it.
              ...(withEmail && cleanEmail ? { email: cleanEmail } : {}),
            },
          })

          const postDraftOrder = (payload: unknown) =>
            fetch(`https://${shopName}.myshopify.com/admin/api/2025-01/draft_orders.json`, {
              method: "POST",
              headers: {
                "X-Shopify-Access-Token": SHOPIFY_ACCESS_TOKEN,
                "Content-Type": "application/json",
              },
              body: JSON.stringify(payload),
            })

          let createResponse = await postDraftOrder(buildPayload(true))
          let createText = await createResponse.text()

          if (!createResponse.ok && cleanEmail && createResponse.status >= 400 && createResponse.status < 500) {
            console.warn("Draft order with email failed, retrying without email:", createText)
            createResponse = await postDraftOrder(buildPayload(false))
            createText = await createResponse.text()
          }

          let createJson: any
          try {
            createJson = JSON.parse(createText)
          } catch {
            return Response.json({ error: "Invalid Shopify response" }, { status: 500, headers: corsHeaders })
          }

          if (!createResponse.ok) {
            console.error("Shopify create error:", createJson)
            if (quote) await deleteProduct(shopName, SHOPIFY_ACCESS_TOKEN, quote.productId)
            return Response.json({ error: "Error creating order", detail: createJson }, { status: 500, headers: corsHeaders })
          }

          if (quote && createJson.draft_order?.id) await tagQuoteWithDraft(shopName, SHOPIFY_ACCESS_TOKEN, quote.productId, createJson.draft_order.id)
          const checkoutUrl = createJson.draft_order?.invoice_url
          if (checkoutUrl) {
            if (!createJson.draft_order?.id) throw new Error("Missing checkout order")
            await enableCheckoutDiscountCodes(shopName, SHOPIFY_ACCESS_TOKEN, createJson.draft_order.id)
            await markLeadCheckedOut()
            return Response.json({ checkoutUrl, mode: "draft" }, { headers: corsHeaders })
          }

          return Response.json({ error: "No invoice URL" }, { status: 500, headers: corsHeaders })
        } catch (err: any) {
          console.error("Handler error:", err)
          return Response.json({ error: "Internal error", detail: err?.message }, { status: 500, headers: corsHeaders })
        }
      },
    },
  },
})