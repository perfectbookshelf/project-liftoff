# Uneven layout in the designer

## What the customer gets

A new choice in the Shelves step, right under the shelf count:

- **Even** (today's look): every row has its first and last module flush with the edges.
- **Uneven**: rows alternate. The bottom row is flush, the next row has its end modules pulled in 3″ on each side, the next is flush again, and so on to the top.

The step-in always happens on both sides of the row, left and right, exactly as in the reference photo: the first module starts 3″ in from the left edge and the last module ends 3″ before the right edge. All horizontal boards keep their full length, so on those rows the board overhangs by 3″ at both ends. The choice is available on every type: Bookshelf, Corner, U-Surround and Cathedral.

```text
Even (all rows use the full 50")

|[####]    [######]    [####]|
|[######]    [####]  [######]|
|[####]    [######]    [####]|

Uneven (rows alternate 50" / 44")

|[####]    [######]    [####]|   full 50"
|   [####]  [####]  [####]   |   44": 3" in on the LEFT and 3" in on the RIGHT
|[####]    [######]    [####]|   full 50"
|   [####]  [####]  [####]   |   44": 3" in on the LEFT and 3" in on the RIGHT

 ^ boards (the | edges) stay 50" on every row
```

## Worked example

With 50″ boards:

- Shelf 1 distributes its modules across the full 50″, using the normal distribution rule.
- Shelf 2 distributes its modules across 44″ (3″ removed on the left, 3″ on the right), using the same distribution rule on that narrower span.
- Shelf 3 uses 50″ again, shelf 4 uses 44″, and so on, skipping one shelf at a time.

## Rules

1. Even stays the default, so saved designs and existing links look exactly as before.
2. Rows are counted from the bottom: rows 1, 3, 5… are flush; rows 2, 4, 6… are pulled in 3″ on the left and 3″ on the right, never on one side only.
3. Boards never change length; overall width, height and price are unchanged (price is based on overall size).
4. On pulled-in rows the modules are chosen and spaced by the same distribution rule as today, applied to the row width minus 6″ instead of the full width.
5. Corner and U-Surround: the 3″ step applies only to the free ends of each wall. Where two walls meet, rows stay joined so the corner is not broken.
6. Cathedral: the 3″ is measured from each row's own ends, including the end that follows the slope.
7. Very narrow shelves where a row could not keep two modules after stepping in keep that row flush.

## Where the choice shows up

- 3D preview on every step, updating the moment the customer taps Even or Uneven (the choice sits close to the 3D, like the other controls).
- Photo in the Preview step: the request tells the image which rows are flush and which are stepped in, with the board overhang described in words.
- Checkout image and saved quote: same drawing as the 3D.
- Order details for the workshop: a new "Layout: Even / Uneven" line, plus the list of pulled-in rows.
- Returning visitors: the choice is remembered with the rest of the design.

## Steps

1. Add one shared layout rule that decides, per row, whether it is flush or stepped in and where each module starts. Cover it with tests using the rules above (3″, alternate rows from the bottom, boards unchanged, corner joints untouched).
2. Use that rule in the Bookshelf and Corner drawing, then Cathedral, then U-Surround (first confirming how U-Surround currently places its modules, since it has its own drawing).
3. Add the Even / Uneven choice to the Shelves step and remember it with the saved design.
4. Pass the choice to the photo request, order details and saved quote.
5. Check on phone and desktop sizes for each type, generate one test photo in Uneven, and run a test checkout to confirm the image and the Layout line; remove the test checkout afterwards.

## Technical details

- New helper in `src/lib` (e.g. `row-layout.ts`) exporting the inset constant (3) and a function returning module x-positions for a row given row width, module widths, row index, layout mode and which ends are free.
- `Bookshelf3DView.tsx` (row placement around the `spaceWidth` calculation) and `Cathedral3DView.tsx` (same pattern) switch to the helper; `USurround3DView.tsx` to be read and aligned in step 2.
- `bookshelf-calculator.ts` / `cathedral-calculator.ts`: module selection for stepped rows uses the row width minus 6″ so gap limits (`MAX_GAP`) still hold; board SKUs untouched.
- `BookshelfConfigurator.tsx`: new `layoutMode` state ("even" | "uneven"), restored after hydration with the existing persistence, included in the configuration revision used for photo requests and in the checkout payload.
- `photo-render-request.ts`: extend the per-row bay description with "flush" / "stepped in 3 inches, board overhangs" per row; update `grounded-photo.test.ts`.
- `order-properties.ts`: add the Layout property (customer-visible, no underscore) and test it.
- `pricing.ts`: no change.
- Add one rule to `AGENTS.md`: row inset logic lives in the shared helper used by all 3D views and the photo request.

## Optional ideas

- A small icon pair (even / uneven) instead of text buttons.
- Let the customer choose whether the bottom row or the second row is the flush one.
