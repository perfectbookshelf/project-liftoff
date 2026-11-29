# Custom shelves in the normal store cart

## Goal

A customer can design a shelf, add it to the store cart, design a second one (or pick any other store product), and pay for everything in one checkout.

## What I confirmed today

- The designer creates one hidden product per design (name, render, price) and then a separate one-item checkout for it. That one-item checkout is the reason two shelves cannot be bought together.
- Those hidden products are not listed on the Online Store, so the store cart cannot accept them yet. There are 24 of them right now.
- The store connection is allowed to list products on the Online Store and to edit the theme, so no new access is needed.
- The live theme ("TPB Redesign 2026 2.0") already listens for the designer's "go to this address" message and follows it. The cart drawer also shows a "Continue to Checkout" link pointing at the old one-item checkout.
- BLACK20 is active, 20% off all products with a minimum subtotal, so it will apply to custom shelves in the cart.

## How it will work for the customer

```text
Designer (Preview step)
   [ Checkout ]
        |   shelf is added to the store cart behind the scenes
        v
Shopify checkout (never the cart page)
   Custom Bookshelf · Maple · 69¾" W × 59¾" H · 4 shelves   $2,152.37
   + anything already in the cart (an earlier shelf, other store products)
   one payment, one shipping address
```

- The button on the Preview step stays "Checkout". Clicking it adds the shelf to the store cart and takes the customer straight to checkout, never to the cart page.
- For a second shelf, the customer goes back to the designer, designs it and clicks Checkout again: checkout then shows both shelves.
- Each shelf appears at checkout (and in the store cart) with its render as thumbnail, descriptive name, price, and the visible details (wood, size, shelves, layout). Internal details stay hidden, as today.
- The store's cart drawer shows a "Design another shelf" link whenever it holds a custom shelf, for customers who return to the store.
- A code entered in the designer is carried into the cart; codes can also be typed at checkout as with any product.
- If adding to the cart fails for any reason, the designer falls back to today's one-item checkout so a sale is never blocked.

## Steps

1. **Prove the cart accepts a custom shelf.** On one test design: list its hidden product on the Online Store only, add it to the cart through a link that continues directly to checkout, and check that checkout opens without stopping at the cart and shows the right name, render, price and details, with internal details hidden. Also check that a discount link carries a code into the cart. Remove the test product afterwards. If the link cannot carry the details or skip the cart, the store page adds the item itself and then opens checkout (small theme script); the rest of the plan is unchanged.
2. **Designer: add to cart, then straight to checkout.** The server creates the design's product as today, lists it on the Online Store only (not Shop, Google, Facebook/Instagram or Pinterest), and returns an address that adds the shelf to the cart and opens checkout. The designer sends the customer there. The existing one-item checkout stays as the fallback.
3. **Keep custom shelves out of the catalog.** Each design product is marked hidden from search engines, the sitemap and store search. In the theme, products tagged as quotes are skipped in collection pages and recommendations, and get a plain product page (render, name, price, "Open the designer") instead of the standard product page.
4. **Theme cart.** Remove the old "Continue to Checkout" link from the cart drawer, and add "Design another shelf" to the cart drawer when a custom shelf is in the cart.
5. **Cleanup.** The daily cleanup deletes design products older than 30 days that were never ordered, and keeps the ordered ones. The 24 existing ones keep following the current rule.
6. **Test end to end** at phone and desktop widths on the live store: two different custom shelves plus one regular product in one cart; BLACK20 entered in the designer and typed at checkout; a shipping address is required; Shop Pay / PayPal / Affirm are offered. Stop before paying and remove test items.
7. **Go live.** Theme changes are made on a copy of the live theme first and checked there; then applied to the live theme and the designer is published, both in the same sitting so the two never disagree.

## What changes for you

- Orders for custom shelves arrive as normal orders rather than from draft orders. The line item keeps the same name, render and details.
- The customer's email from the designer is no longer pre-filled at checkout (the cart is anonymous until checkout). The email is still saved as a lead in the same way.
- Discounts follow normal store rules across the whole cart, including minimum subtotal.
- A custom shelf's quantity can be raised in the cart, which orders identical copies.

## Technical details

- `src/lib/shopify-quote-product.server.ts`: after `productCreate`, call `publishablePublish` with the Online Store publication only; set `seo.hidden = 1`; give the variant a unique SKU (`PBS-Q-<id>`); set `templateSuffix: "pbs-quote"`.
- `src/routes/api/pbs-create-checkout.ts`: new response shape `{ cartUrl, checkoutUrl? }`. `cartUrl` is `https://www.perfectbookshelf.com/cart/add?id=<variant>&quantity=1&properties[...]`, followed by `&return_to=/checkout` so the cart page is skipped, wrapped in `/discount/<CODE>?redirect=...` when a code was applied in the designer. Draft order is created only when the quote product or its publication fails.
- `src/lib/shopify-checkout.ts`, `src/lib/redirect-to-checkout.ts`, `BookshelfConfigurator.tsx`: use `cartUrl`; keep the existing `pbs-checkout-redirect` message (the theme already navigates on it) and the "click here" fallback link; stop writing `pbs_checkout_url` for cart adds.
- `cleanupStaleQuoteProducts`: for products without a `pbs-draft-*` tag, look up orders by `sku:` (the token has `read_all_orders`); delete when none and older than 30 days, otherwise retag `pbs-quote-ordered`.
- Theme (edited through the store connection, not in this repo): `sections/main-collection-product-grid.liquid`, `sections/related-products.liquid`, `sections/tpb-collection.liquid` skip `pbs-quote`; new `templates/product.pbs-quote.json`; `snippets/cart-drawer.liquid` and `sections/main-cart-items.liquid` for the link changes; confirm `_`-prefixed properties are hidden in both cart views.
- Tests: cart URL builder (properties, discount wrapper, encoding), cleanup rule for SKU-based products, fallback to draft order.
- `AGENTS.md`: replace the checkout rule with the cart rule and the Online-Store-only publication rule.

## Optional ideas

- A second, quieter "Add and design another" button beside Checkout that keeps the customer in the designer.
- A cart note showing the 5-year warranty beside custom shelves.
