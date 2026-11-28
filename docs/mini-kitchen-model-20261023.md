# Bếp nhỏ · Ăn uống

## Scope

Add a self-contained practice card immediately after the existing mini-fridge on the Ăn uống home view. The only changes to existing source are its import and one component slot in `components/pantry-workspace.tsx`. Refrigerator code, other meal cards, records, recipes, shopping and page navigation are unchanged. The card can open the existing recipe browser. All sample actions and lesson progress are transient and do not write pantry or meal records.

## Interaction and presentation

A native Three.js model presents a compact cabinet, stone worktop, one-zone induction hob, saucepan and trivet, water jug, prepared vegetable bowl, skimmer, plate and cloth. Drag to orbit through 360 degrees, pinch or use the zoom controls, or choose a camera preset. The orbit uses a fixed pivot without panning; its default fit includes the cookware and moving props throughout their swept paths. On unsupported or lost WebGL contexts, a working Colorfigures SVG fallback preserves the practice state.

Objects follow shared physical poses in both renderers: the pot travels between the trivet and hob; the handle turns inward; the jug and bowl lift and pour into the pot; the skimmer carries the same vegetable specimens to the plate; the cloth moves from its rail to the worktop. Supplies are not duplicated during transfers. Materials distinguish wood, metal, ceramic, glass and cloth. Four optional cabinet palettes are separate from teaching controls.

## Two opening cupboard doors · 23 October 2026

The two lower fronts are now independent 98-degree hinged doors. Each rotates around its outer edge. Touching the actual face or handle opens or closes it; the separate “Tủ bếp bên dưới” card, its two buttons and its inventory descriptions have been removed. SVG doors are keyboard-focusable and respond to Enter/Space; the native canvas also supports L/R shortcuts. Reversing an unfinished movement keeps its current pose. The right door carries the towel rail; the cloth's home pose follows that same hinge transform. Door actions explain that wiping must finish first, and starting a wipe waits for a moving door to stop, so the cloth does not detach from a moving rail.

The fronts now cover the full opening: each is 59.6 cm wide and 69 cm high, with a 3 mm centre reveal and 2.5 mm side reveals. The top reaches the counter underside, fixing the exposed strip above the former 65 cm-high doors. Bevels are small enough to retain a fine seam. Both renderers, the hinge transforms, handles, towel rail and camera sweep use these shared dimensions.

The cabinet is a hollow carcass with a back, two sides, a floor, a central partition and one shelf in each compartment. Eight fixed object groups have the same layout in native 3D and SVG:

| Compartment | Upper shelf | Lower shelf |
| --- | --- | --- |
| Left | Three nested bowls and four stacked plates | Two empty food containers with lids and a small ventilated basket |
| Right | Two lidded sample dry-food jars | A separate two-handled stockpot with lid and an upright frying pan |

Stored objects have been rebuilt with footed, hollow glazed bowls; plate wells and slim rims; rounded food containers with actual inner walls, lid seals and catches; a rounded ventilated basket; thick glass jars with wooden lids, gaskets and instanced rice/bean grains; a brushed metal pot with a glass lid and separate cool grips; and a nonstick pan with a metal neck and a wooden handle with a hanging hole. Instanced meshes have explicit disposal and remain allocated once. The SVG fallback mirrors the revised shapes, colours and details.

Items are actual meshes resting within each compartment; the SVG fallback clips the same shared layout to the cabinet openings. They are distinct from the saucepan, ingredient bowl and plate used in cooking lessons. Stored groups are hidden when their door is completely shut to avoid drawing invisible contents. Geometry is allocated once and disposed with the existing model. There is no new inventory record, meal write or pantry update.

An opening-aware camera fit includes both doors and the attached cloth throughout their sweep while retaining the original closed-model fit. Its pivot and orbit scale remain stable for a given opening state. The “Nhìn trong tủ” button selects a lower front view at 110% zoom; the close preset is checked at mobile aspect ratios. The fallback expands its viewBox only when necessary, and guidance positions use that same letterboxed viewBox. The model is followed directly by the existing learning guidance; no separate cupboard control card remains. Opening and closing pause when hidden, offscreen or suspended; reduced motion settles them immediately. Door movement does not change lesson progress, power, food placement or heat animation progress, and ending a lesson restores the previous explored cabinet state.

The outcome heading precedes the model. A compact curved arrow follows the relevant physical part, without a visible marker dot or ring, with native surface occlusion and fallback letterboxing accounted for. Cò Vàng's short instruction, previous-action feedback, next action or answer choices sit immediately beneath the model. Detailed reading, camera controls and customisation are collapsed by default. Vietnamese speech is opt-in and depends on device voice support. The power-off control remains available during the shortened heating animation.

## Practice

| Situation | Actual model actions |
| --- | --- |
| Chọn nồi hợp bếp từ | Inspect the cold sample pot, choose how to check a real induction-compatible base, then place the pot, turn its handle and add sample water. |
| Chủ động một lượt nấu | Place the pot, turn its handle, add sample water and prepared vegetables, run the sample heating, stir, switch off and transfer to the plate. |
| Hạ mức đun khi cần sôi nhẹ | Read the active setting, choose to reduce it, actually lower the model from 2 to 1, observe fewer bubbles and steam wisps, stir and switch off. |
| Hâm lại cho nóng đều | Place and heat the prepared sample pot, stir, distinguish steam from a real internal temperature check, switch off and transfer to the plate. |
| Rời chỗ nấu, nhớ tắt bếp | Choose a response, actually switch off the hob, then inspect its residual-heat display. |
| Đợi nguội rồi mới lau | Read residual heat, choose when to clean, observe the shortened cooling step, move the pot and wipe the sample worktop. |

The six situations are presented in preparation-to-cleanup order. The compact catalogue has All, Preparation, Cooking and Cleanup filters, with a bounded vertical list instead of expanding over the model. Each row shows the result to practise, a short summary and its step count.

Minus and plus are actual touch surfaces on the native hob and SVG fallback. Equivalent 44-pixel controls sit below the viewport while the hob is active or the simmer lesson is open. Both renderers show the same setting and a quieter boil at level 1. The two levels illustrate a change in setting only; they are not watts, degrees Celsius or a universal recipe. Reading an active display explains its current setting; H is explained only after switching off a hot hob.

Movement steps advance only when the object arrives. Incorrect choices retain progress and explain the missing action. Closing a lesson restores the previous exploration state. Empty heating, moving a hot pot and wiping a powered or hot surface receive contextual feedback. The model identifies sample objects and compressed time prominently: it does not measure real heat, determine food doneness or prescribe cooking times. A short practical takeaway is visible at each lesson's end.

The reheating lesson applies only to food that was stored correctly. It teaches the USDA recommendation to use a real food thermometer to check at least 74°C inside reheated leftovers. The model does not measure the learner's food or assert that steam, simulated heating or completing a lesson makes real food safe. Induction cookware guidance likewise asks the learner to inspect the real pot's induction symbol, magnetic base and appliance instructions; tapping the sample pot is observation, not a simulated material measurement.

Rendering is allocated when first visible, and drawing, practice animations and narration stop offscreen, when the document is hidden, or while existing meal dialogs are open. Reduced-motion mode completes object motions without requiring animation. Model resources remain bounded and are disposed on unmount.

## Handling actions taken early

If the learner actually switches off before the lesson's switch-off step, that action is credited when the step is reached. This works when stopping during stirring or before answering the leaving-the-kitchen question. Choosing an answer alone still does not stop an active hob, and interrupting the sample heating still requires completing it before progressing.

An actual early reduction to level 1 is also credited when the simmer lesson reaches that action. If the learner switched off before reducing, the guide offers a fresh sample heating cycle and then returns to the pending reduction, so the lesson has no dead end. Changing levels during sample heating preserves its current animation progress rather than restarting or completing it.

Native mesh taps and SVG object taps share one action resolver. The skimmer follows the pending stir/serve task even after an early switch-off. Reading the residual-heat display early does not change its required later inspection into an unintended cooling action. The power control always turns off an active hob, independent of the current task. Model geometry, appearance and other page components are unchanged by this correction.

## Primary references · reviewed 23 October 2026

| Content | Source |
| --- | --- |
| Stay with cooking; switch off before leaving | [US Fire Administration · Cooking fire safety](https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/cooking/) |
| Direct handles away from edges | [USFA · Pot handle pictograph](https://www.usfa.fema.gov/gallery/pictographs/pictograph34.html) |
| Induction cookware and residual heat | [Bosch · Induction cooking](https://www.bosch-home.com/us/products/cooking-baking/cooktops/what-is-induction-cooking/) |
| Checking a real induction-compatible pot | [Bosch · Induction cookware](https://www.bosch-home.com/us/owner-support/get-support/what-is-induction-cookware) |
| Changing settings for simmering, stirring and food quantities | [Bosch · Induction hob instructions, pages 10–11](https://media3.bosch-home.com/Documents/9001160767_D.pdf) |
| Reheating properly stored leftovers and checking their internal temperature | [USDA FSIS · Leftovers and Food Safety](https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/leftovers-and-food-safety) |
| Preparing produce | [FDA · Selecting and Serving Produce Safely](https://www.fda.gov/food/buy-store-serve-safe-food/selecting-and-serving-produce-safely) |

## Verification

The upgrade passes 26 targeted checks: 16 kitchen checks, five cabinet checks and five shared guide checks. Coverage includes all six courses through the actual React card in fallback and native modes, catalogue filtering and order, wrong choices, movement completion, early power-off and level-reduction recovery, active versus residual-heat inspection, actual native level-button rays, SVG actions, display 1/2/H and lighter boiling, bounded resources and disposal, full orbit, native picking and occlusion, complete swept geometry framing at mobile aspect ratios, scoped styles, Safari 17 compilation, suspension, context-loss recovery, speech opt-in, reduced motion and absence of pantry/meal writes. Cabinet checks exercise a grid of rays across the closed front (including the former upper gap), the narrow centre reveal, real closed/open handle rays, visibility of actual stored meshes through the open fronts, shelf clearances, independent reversal, attached rail/cloth transforms, the full door sweep at 280/430-pixel widths, stable orbit scale, fallback clipping/letterboxing, UI taps and keyboard actions without the removed card, hidden-tab suspension, reduced motion and restoring the explored cabinet after a lesson. The native UI fixture replaces only the GPU boundary; meshes, cameras and rays are real. TypeScript checking passes. The existing refrigerator door/freezer arrow suppression and other page components are unchanged.

Offline SVG fallback renders and software renders of actual native meshes were visually inspected, including the closed cabinet, both doors open from the front, and the open orbit view. Software shading and transparency approximate the GPU result. Actual browser layout, mobile gestures and device WebGL output have not been visually verified; the previously observed browser URL-policy block was not bypassed.

Targeted check command: `node --test --test-concurrency=1 tests/mini-kitchen.test.mjs tests/mini-kitchen-cabinet.test.mjs tests/smart-model-guide.test.mjs`.
