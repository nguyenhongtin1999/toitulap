# Mini fridge in Ăn uống

This document records the initial card and v399 3D baseline. The current two-door replacement and preservation checks are documented in [mini-fridge-two-door-20261022.md](mini-fridge-two-door-20261022.md).

The model occupies one scoped card on the existing meal home view, after the priority links and before the starter recipes. The preceding card insertion in `components/pantry-workspace.tsx` is unchanged by the 3D upgrade. No other meal component, route, record, card, control, empty state, shared style or dependency changes.

## Model and interaction

- The main view is now a genuine Three.js model with an orbiting, Z-up camera, four view presets, mouse/touch rotation, pinch zoom/pan, zoom buttons and keyboard controls. Its frame includes the complete open door, prep table and transfer paths. Opening the door does not change the camera fit. The preceding Colourfigures-derived SVG remains a fully functional fallback when WebGL2 is unavailable or lost.
- A continuous rounded enamel shell has an actual open cavity, separate cream liner, shelves, produce drawer, four rubber feet, rear ventilation and a hinged door. The metal handle, gasket, small magnetic note and interior door bins all follow the same hinge. PBR enamel, metal, clear plastic and locally generated grain/scale/leaf textures provide material detail without external assets.
- The prep table is the source/destination for every sample. Containers have separate walls, rim, clips and one movable lid. The fish has a shaped body, fins, tail, eyes and scale bump; each rice box has 300 instanced grains with restrained colour variation; vegetables use curved leaves, stems and veins. “Xem gần” isolates the selected specimen's actual meshes and restores the saved full-scene view on exit. Starting an action restores the full model so its movement remains visible.
- Open/close, select, cover, place in a named zone and retrieve all have native part taps and equivalent HTML controls. A captured part press survives SVG redraws. Vertical pointer movement cancels a tap to preserve page scrolling; decorative translucent drawer glass does not intercept food selection.
- Transfers first lift vertically at the source, pass the open front, cross outside the cabinet, then lower at the destination; retrieval reverses that route. A shallow produce front leaves space to raise its box below the next shelf, and resting boxes sit behind the front instead of intersecting it. The specimen exists in one place at a time. A lesson advances only after the object arrives or the door reaches its target. Cover/placement mistakes explain the correction without moving the wrong item.
- An uncovered sample has its own loose lid resting in a narrow support groove on the prep table. Covering now lifts and turns that same lid onto its box over 0.8 seconds; the covered flag and lesson advance only after it reaches the rim. Native lid taps select and cover that lid's own box, even if another food was selected. The lid appears exactly once throughout its movement. Closing the fridge, changing specimens or placing a box waits for covering to finish.
- Three colour choices are local to the mounted model. There is no new saved preference, separate food inventory, backend field or dependency.

## Gravity, rendering and lifecycle

Cannon-es simulates the sample boxes in metres under gravity, with real shelf/counter/side-wall colliders, friction, damping and sleeping. Scripted transfers end at the release position; the small remaining drop is continuous and lands on a shelf. Settled poses survive camera, palette and selection changes. This is a bounded rigid-box simulation, not food deformation or a thermal refrigerator simulation.

The renderer is lazy-loaded, transparent and captures its drawing buffer for the existing recent-page preview workflow. Room reflections are optional: failed environment generation retains direct lighting. A lost context disposes resources and reveals the SVG, and retry recreates only the renderer while preserving practice state. Source specimens are pooled across lessons; inspection instances and all geometry, material and texture resources are released on exit/unmount.

Drawing is demand-driven and stops at rest. Physics and guided motion pause offscreen, behind an existing meal panel or while the document is hidden; hidden practices are not silently settled. Visible reduced-motion actions settle immediately. The default full scene is 217 meshes and about 93k triangles, including both rice instancers; device pixel ratio is capped at 2.

## Learning

Three short practices use public in-memory specimens: “Cất đồ đi chợ” (9 steps), “Lấy món cất trước” (4), and “Đọc nhiệt kế” (4). A Cò Vàng bubble explains the preceding action and asks for the next one. Optional browser narration is off by default and requests a Vietnamese voice; unavailable or failed speech leaves text and controls working.

The sample thermometer is explicitly a simulated reading. Turning the setting dial never changes that reading, preventing a numbered setting from being presented as measured Celsius. The retrieval example explicitly assumes both specimens have already been checked as suitable; stored order and labels do not certify real food safety.

The card has no pantry write/save callback. Practice cannot modify real ingredients, meals, water logs or shopping. Exit restores the prior free exploration. “Nguyên liệu của tôi” calls the existing pantry navigation only.

Animations stop offscreen, while the document is hidden, and while an existing meal panel/dialog is open; returning resumes the remaining motion. Reduced motion settles visible actions directly. Speech stops on suspension and unmount. RAF, observers and preference/visibility listeners are cleaned up.

## Content sources checked 22 October 2026

- [FDA — Are You Storing Food Safely?](https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely): covered storage, separation, air circulation and the refrigerator reference of 4°C or below.
- [FoodSafety.gov — 4 Steps to Food Safety](https://www.foodsafety.gov/keep-food-safe/4-steps-to-food-safety): separation, leakproof containers, chilling and an appliance thermometer.
- [USDA FSIS — Refrigeration & Food Safety](https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/refrigeration): keeping raw meat/seafood securely wrapped or in sealed containers.

The shelf layout is an example and must be checked against the user's actual appliance. The model does not measure or certify real food temperature, storage duration or safety. Source links and this scope are available in the card's compact disclosure.

## Verification

- Current upgrade: 27 targeted tests cover `mini-fridge-3d`, existing `mini-fridge`, `meal-os` and `meal-discovery`; TypeScript and the canonical build/content/artifact checks gate the release.
- Real Three geometry/camera/ray tests cover a full orbit at two narrow widths, door and transfer poses, closed-door/back occlusion, every selectable food and instrument, hinge attachment, single-lid continuity, gravity release/contact/sleep, inspection fit, pooled resources and idempotent disposal. A follow-up check first reproduced a produce-handle collision, then checks all four actual container bounds at 81 points in each direction against the front, handle and both shelves. Reflection failure is also exercised.
- The actual React 3D viewport completes all three lessons, drag/pinch/zoom/presets, inspection/restoration, captured presses during motion, hidden/offscreen/modal suspension, reduced motion, context loss/retry, sleep at rest and cleanup. Only the GPU boundary is replaced in this test; the model, camera, raycaster and Cannon world are real. No pantry/storage writes occur.
- Native Three SVGRenderer geometry inspections cover closed/open and back/front views plus enlarged fish, rice and vegetables. These validate form and framing, not WebGL shader appearance, physical reflections, browser compositing or actual iPhone gestures/audio. Browser preview was previously blocked and has not been retried through another surface.
- Technical primary references: [Three.js physical materials](https://threejs.org/docs/pages/MeshPhysicalMaterial.html), [Cannon-es World](https://pmndrs.github.io/cannon-es/docs/classes/World.html), [Cannon-es Body](https://pmndrs.github.io/cannon-es/docs/classes/Body.html).

Earlier SVG baseline retained by the upgrade:

- All 19 targeted tests passed after the lid improvement: model/state/React flows plus existing meal OS and discovery regression suites. TypeScript passed.
- The actual React card completed all three lessons, wrong selections/placements, native SVG part taps held through redraws, delayed arrival, free-state restoration, offscreen/document/modal suspension, reduced motion, explicit pantry navigation, speech opt-in/errors and complete lifecycle cleanup. There were no storage writes.
- A comparison against the preceding pushed source rendered all 8 meal views in 2 themes with empty, populated, loading and conflicted records (64 comparisons). After removing only the added card, existing markup matched exactly. The card appeared only on the ready, unconflicted home view.
- Two native SVG visual inspection rounds covered closed/open, fully stored specimens, transfers, the sample thermometer and the partly open hinge. The final frame fits all table legs and the open door. These are native vector render inspections, not full browser screenshots.
- A follow-up native SVG inspection covered the lid on its support, halfway through covering and fitted to the box. Regression checks first reproduced the missing lid source, then covered arrival timing, the single lid, physical endpoints, direct lid taps with another selection, offscreen suspension/resumption and reduced motion.
- Browser layout, actual device speech and iPhone touch rendering are not directly verified. The previously blocked browser preview is not retried through another browser surface.

The canonical release build is run after these checks.
