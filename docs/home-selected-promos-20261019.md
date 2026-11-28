# Selected home carousel cards

Applied concepts 02 (Việc), 07 (Pro), 21 (shared bill), 45 (gift ideas) and 66 (repair log) after the existing calendar, meal, departure, home and incident cards.

- Native accessible content and the approved transparent illustration assets, with scoped light/dark palettes.
- Existing swipe, automatic rotation and two-button controls retained. The dot strip expands to fit the actual count.
- Layout v3 migrates once by appending the five additions while retaining valid order/hidden originals. Later visits retain v4 choices, including hidden new cards.
- Việc opens the existing hub. Bill opens the wallet bill tool. Pro opens membership with Pro selected; pricing/payment availability is unchanged.
- Gift and repair panels save only after an explicit form submission, using the existing account-scoped task store and capacity/record validation. Gift entries are intentions; repairs waiting for a shop retain the waiting state. Saved entries open their exact task IDs.
- Closing an edited form asks whether to keep editing or discard its unsaved draft. Existing saved records remain accessible from either panel.

Validation: TypeScript; 84 distinct targeted tests across home cards, task board, task hub, account persistence and membership analysis. Includes routing, owner guards, one-time migration, 10-slide loop, shared record normalization, invalid draft rejection, and the retained card actions.

Browser QA was unavailable in this managed session because the supported browser controller is not installed. No browser or preview infrastructure was substituted.

## Card 6 layout correction

The Việc card now uses two reserved columns, with its copy and CTA in normal vertical flow. The CTA is separated from the description, while the illustration has a dedicated rear sheet underneath an opaque front face. This removes the translucent sheet that covered the labels in IMG_2716. The adjustment is scoped to the Việc card, including the compact layout and dark palette; the other nine cards and carousel controls retain their existing styling and behavior.

Validation for this correction: eight existing home-card tests and the production build, including TypeScript. Direct browser/device visual QA remains unavailable in this session.
