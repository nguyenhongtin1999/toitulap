# Compact App Library

Replaces the tall, stretched category cards with four compact cards in a 2 × 2 grid. The existing 27 apps stay in their original four categories. Each card exposes three direct launch icons and a group action; the remaining counts are +4, +8, +3 and a group button for the three-app category.

Opening a category shows all its apps in a four-column panel. The library title and global search remain above the independently scrolling content. The search supports Vietnamese with or without accents, matches existing keywords, and prioritizes exact application names. Empty search submission does not launch an arbitrary app.

Back and Escape clear an active search, then return from the group to the overview, then close the library. Returning from a group restores keyboard focus to its original action. Opening an app uses the existing `openMiniApp` route. This update writes no user data and preserves the existing icon renderer and all group memberships.

## Verification

- `node --test tests/app-library.test.mjs tests/system-back.test.mjs tests/system-back-ui.test.mjs`: 9 passing checks. The real AppLibrary component is exercised in a DOM harness for all 27 destinations, direct launches, group expansion, accent-insensitive search, name ranking, empty results, Enter, clear, Escape and system Back.
- Targeted ESLint on the new component, search helper and UI smoke test passed.
- TypeScript `--noEmit` passed during implementation; the production artifact build also performs its required validation.
- Managed browser preview at a 410 × 888 app surface: all four overview cards fit, each is 184.5 × 229 px; content has no horizontal overflow. The largest category contains 11 buttons in four equal 84.25 px columns.
- Browser interaction verified direct launch to Nhà ở, group return with restored focus, search for `nha o` with Nhà ở ranked first, and returning from search without closing the library.
- Light and dark appearances inspected. CSS compiled for Safari 17 with Lightning CSS. Physical iPhone Safari and the native keyboard viewport were not exercised.

Screenshots: `app-library-compact.jpg` and `app-library-dark.jpg`.
