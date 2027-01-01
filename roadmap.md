# Roadmap — checkout friction & line item (2026-11-15)
- [x] 1 Passive return-policy line under Checkout (checkbox already removed)
- [x] 2 Line item title with finish + size + shelves
- [x] 3 Hide preview/email/schematic attributes (underscore)
- [x] 4 Quote product with render thumbnail + 30-day cleanup job; test one quote
- [x] 5 Review copy + Shop Pay/Affirm line
- [x] 8 Loader until 3D canvas paints
- [x] 9 Size summary line at top of review step
- [x] Acceptance at 375px

# Conversion improvements (2026-11-19)
- [x] Show an estimated price range before the email request
- [x] Replace delivery/24-hour-change reassurance with the 5-year warranty
- [ ] Send follow-up email on saved quotes that do not check out — blocked on sender-domain setup; final design/price capture and checkout suppression are ready
- [x] Skip the deposit option
- [x] Add real customer reviews and installation photos to the final preview
- [x] Verify the complete phone flow and publish-ready build

# Choices close to 3D (2026-11-28)
- [x] Remove Type description and move testimonial below choices
- [x] Compact the shared shell and place controls before support/navigation
- [x] Move wood swatches before photo controls
- [x] Verify phone, tablet and desktop layouts, wizard tests and checkout flow
- [x] Move Back/Next immediately above progress and remove the duplicate step heading

# Checkout discount codes (2026-11-28)
- [x] Enable Shopify checkout-entered discount codes on both designer checkout paths
- [x] Verify BLACK20 on a $1,372 quote and remove unpaid test quotes
- [ ] Repair the customer's existing checkout — waiting for her checkout link

# Uneven layout (2026-11-28)
- [x] Shared row rule: every second row from the bottom fits its modules in width minus 6" (3" each free end); boards unchanged
- [x] Apply to Bookshelf, Corner, U-Surround and Cathedral 3D
- [x] Uneven | Even switch on the 3D preview, Uneven first for new designs, remembered with the design
- [x] Pass layout to photo request, order details and saved quote
- [ ] Generate one real Uneven photo and run one test checkout to confirm the image and the Layout line
- [ ] Refresh the stale step screenshot baselines (tests/__screenshots__/step-visual)

# Restore horizontal boards (2026-11-28)
- [x] Restore original plain single-wood boards and Cathedral boards, keeping vertical baguettes and Uneven unchanged
- [x] Verify geometry tests and before/after screenshots across all four types — 41 tests passed, mobile render checked too
- [x] Generate one real single-wood photo from the corrected reference — White Oak, two rows, Uneven, photo displayed successfully
- [x] Keep changes unpublished

# Custom shelves in the store cart (2026-11-29)
- [x] Prove the cart accepts a custom shelf through a link that lands on checkout, with details and discount code
- [x] Checkout adds the shelf to the store cart and goes straight to checkout; one-item quote stays as fallback
- [x] Hide custom shelves from the catalog (theme) and give them a plain product page
- [x] Theme cart drawer: remove old "Continue to Checkout", add "Design another shelf"
- [x] Cleanup deletes never-ordered cart shelves after 30 days (test)
- [x] End-to-end test: two shelves + one store product, BLACK20 both ways; remove test items
- [x] Apply theme changes to the live theme and publish the designer together
- [x] Second Checkout click adds another shelf (user confirmed "Both shelves")

# Duplicate shelf at checkout (2026-12-07)
- [x] Use a single checkout redirect path instead of notifying the parent and navigating simultaneously
- [x] Verify product-page and direct-designer checkout against the corrected preview: one cart addition, one shelf, payment screen reached; remove test products
- [x] Publish the fix and verify the deployed checkout adds exactly one shelf; remove the test quote and store contact
- [x] Keep quote products out of search, collections, recommendations and public product pages; archive the 10 existing ordered quotes
- [x] Leave BLACK20 expired; no reactivation requested

# Testimonials throughout the customizer (2026-12-15)
- [x] Add a compact real customer quote below controls on all five steps; retain final reviews and email testimonial
- [x] Verify all steps at 375px and desktop, including unchanged navigation and scrolling

# Live review on phone and desktop (2026-12-15)
- [x] Walk all five types to the payment page on the live site, phone and desktop, direct and store page; remove test quotes and contacts
- [x] U-Surround and Cathedral orders carry their design picture to checkout (preview check passed)
- [x] Review step shows every wall for U-Surround and the low/high sides for Cathedral (test)
- [x] Cathedral drawing labels no longer cut off; Corner view clear of the layout switch on phones (screenshots checked)
- [x] Hide the store Chat button on the customizer page (live store theme, backup kept)
- [x] Published; live U-Surround order carries its picture, correct size and no Chat button over Checkout; test quote removed

# Simplify layout choice (2026-12-15)
- [x] Compare recorded checkout clicks before and after the selector; reported preliminary rates and test/attribution limitations
- [x] Remove the selector and use Even for new/reset designs without changing saved layouts
- [x] Test restoration, reset, all wizard steps on phone/desktop, and captured checkout payload (91 tests passed)
- [ ] Verify the live store designer and payment page once the deployment serves the new version — publish requested twice; browser still showed the old selector despite published commit a1ff346

# Discreet photo preview (2026-12-15)
- [x] Replace the step-4 photo card with a small shared Preview control near the 3D on all steps
- [x] Test click-only generation, cached reopening, regeneration, errors and obsolete responses — 23 targeted tests passed
- [x] Check mobile and desktop placement and all five steps — 375px and 1280px browser checks passed; Checkout stays enabled

# Back on the last step (2026-12-15)
- [x] Show Back in the top navigation bar on Review, in the same place as every other step
- [x] Remove the "← Back" control at the bottom of Review
- [x] Test the top-bar Back on Review and the step round-trips (147 tests passed; screenshot suite skipped — no /bin/chromium here)
- [x] Check phone and desktop in the preview: one Back above the tracker, no Next, no bottom Back

# Module depth in the preview (2026-12-15)
- [x] Restore the original frontal camera for straight bookshelves, as chosen by Fabrizio; geometry, pricing and checkout unchanged
- [x] Verify frontal view, 14"→7" depth change and manual rotation on phone/desktop; Reset checked on desktop (not offered on phone); 12 focused 3D tests passed

# Email-step drop-off (2026-12-23)
- [x] Identify the largest abandonment point and inspect recorded runtime, click and checkout errors by device — 322 Shelves visits, 15 email completions, no recorded checkout_error
- [x] Show the exact current price before optional email capture and let shoppers advance without an email
- [x] Test the no-email and optional-email paths on phone and desktop, including saved-step restoration and checkout payload
- [ ] After publish, compare Shelves → Preview and Review/Checkout against the 16–23 December baseline

# Photo Preview measurement (2027-01-01)
- [x] Add generation, display, close, invalidation and continuation events without changing Preview
- [x] Validate all eight event schemas and photo lifecycle on phone and desktop — 25 focused tests and 390px/1280px browser checks passed
- [ ] Publish and confirm event delivery on the published app — awaits publication; local tests exercise calls but do not enter visitor analytics
- [ ] First behavioural comparison — needs seven complete days of recorded visits after publication
