# Compact testimonials on every customizer step

## Goal
Show one short customer testimonial below the controls on all five steps: Type, Size, Shelves, Preview and Review. Keep the fuller customer reviews on the final step.

## Confirmed current state
- Type already displays a compact rating and customer quote.
- The email form has its own short testimonial.
- Review displays fuller customer reviews and customer photos.
- Size, Shelves and Preview have no testimonial block.
- The existing review source contains four attributed customer reviews; three fit the existing short-review limit. The displayed rating omits the review count.

## Changes
1. Reuse the existing customer review source for a compact testimonial treatment, with stars, a short verbatim quote and its attribution. Do not invent reviews or display “57 reviews.”
2. Place one compact testimonial after the choices on Type, Size, Shelves and Preview. Assign quotes consistently by step; reuse when necessary rather than inventing additional quotes. No automatic rotation.
3. Add the same compact treatment below the final step’s action controls, retaining the fuller reviews, customer photos and five-year warranty reassurance farther down.
4. Keep the email form’s testimonial unchanged. Preserve Back/Next above the progress tracker, the non-sticky page flow and the proximity of choices to the 3D preview.

## Technical details
- Extend the existing compact testimonial presentation in `src/components/wizard/SocialProof.tsx` to support a stable quote selection per step.
- Add the missing placements in `src/components/BookshelfConfigurator.tsx`, avoiding duplicate compact blocks on Type.
- No pricing, email-gate, checkout, cart, coupon or stored-data changes.

## Verification
- Check all five steps at 375px and desktop width: one compact testimonial per step, below the controls, with readable attribution and no horizontal page overflow.
- Confirm final-step fuller reviews and photos remain available and Checkout stays unobstructed.
- Confirm navigation placement and scrolling remain unchanged, then check the latest build result.
