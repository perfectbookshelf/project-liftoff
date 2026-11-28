# Keep choices close to the 3D preview

## Changes
1. **Type:** remove the descriptive paragraph shown in your first screenshot. Move the stars and testimonial below the type buttons and any required Corner/Cathedral style choices.
2. **Compact the shared step layout:** keep the selection summary, progress indicator and step title brief, followed immediately by the controls. Move Back/Next below the controls so navigation does not separate the choices from the furniture.
3. **Apply the same principle to Size, Shelves and Preview:** put dimension controls, shelf controls and wood choices before supporting descriptions. Move estimated-price notices below the controls, while keeping the estimate visible before the email request. Keep relevant field labels and warnings next to their controls.
4. **Review:** keep the size summary, total and Checkout prominent; leave reassurance, testimonials and customer photos below the checkout actions.

## Mobile and desktop
- Reduce excess space between the 3D, the step heading and the first controls, without shrinking readable text or touch targets.
- Keep the existing side-by-side desktop layout and normal page scrolling on every device. Do not reintroduce sticky previews, floating previews or nested scrolling.
- Aim to show the furniture and the first useful choices together on a 375px phone. Longer lists will still require normal scrolling; this change does not promise every control fits beside the 3D at once.

## Technical details
- `WizardShell.tsx` currently places notices, descriptions and the navigation block before step controls. Reorder that shared structure and reduce its oversized spacing.
- `BookshelfConfigurator.tsx` currently places the Type testimonial before the type grid. Move it after all type/style choices and stop supplying the Type description.
- Keep pricing, email collection, 3D geometry, photo generation and checkout behavior unchanged.

## Verification
- Check Type, Size, Shelves, Preview and Review at 375px and 390px mobile widths, the current 811px-wide view, and desktop.
- Select different types and woods and adjust dimensions to confirm the visible 3D responds normally.
- Confirm the testimonial follows the type/style choices, controls are closer to the preview, text does not overlap, and scrolling remains non-sticky.
- Run the existing wizard tests and check the full design-to-checkout flow without placing a paid order.