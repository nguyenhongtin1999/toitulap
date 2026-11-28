# Guided practice on the life skills models

The washer, wardrobe and suitcase now teach through actions on their existing models. A short Cò Vàng speech bubble sits immediately below the model, explains the preceding action and asks for the next one. The old reader remains available under the collapsed “Đọc thêm khi cần” disclosure.

## Scenarios

| Model | Practice | What the learner does |
| --- | --- | --- |
| Washer | Nhận đúng ngăn | Opens the actual drawer, locates II / S / I, closes it. |
| Washer | Thử một mẻ giặt | Loads, adds sample detergent, starts and observes wash / rinse / spin, unloads. |
| Washer | Thử đong chất giặt | Measures a fictional 30 ml label in 10 ml increments and pours into II. |
| Wardrobe | Treo hay gấp? | Folds the knit specimen into a drawer and hangs the woven coat. |
| Wardrobe | Lấy áo dễ hơn | Lifts the top item, retrieves the middle item, makes two low groups. |
| Wardrobe | Một quần, ba bộ | Changes three sample outfits while keeping the same navy trousers. |
| Suitcase | Xếp sao dễ lấy? | Packs and retrieves a charger, then chooses where to keep it en route. |
| Suitcase | Thử gấp, thử cuộn | Follows folding closeups, turns the native shirt into a roll, packs it. |
| Suitcase | Đêm đầu chuyển trọ | Packs and retrieves one pregrouped overnight sample bag. |

There are 49 steps across the nine scenarios. Steps progress through matching native actions or completed model transitions, rather than a reading timer. Incorrect explicit choices show a reason and keep the current step. Buttons alongside the bubble mirror the same native controls; model part taps remain supported. The sample 30 ml quantity is explicitly an exercise, not a detergent dose recommendation. Existing source references remain in the reader.

## Data and lifecycle

- Washer practice uses the existing demo simulation. Restart clears only that simulation; guided cycles stay on the normal program.
- Wardrobe practice uses public specimens, restores the previous free exploration state on exit and never invokes inventory/write callbacks.
- Suitcase practice uses a separate in-memory list, never invokes real trip save/add/edit callbacks and restores current real packing props on exit. It is also available before creating a trip.
- Folding a sample into a roll changes both native Three geometry and the SVG fallback. Wardrobe practice changes the existing specimen placement, without duplicating items.
- Voice is off by default. “Nghe lời dẫn” opts into browser speech synthesis with `vi-VN`; installed voice quality/support depends on the device. Errors keep text and model controls usable. Speech cancels on exit, suspension, document hiding, model offscreen and unmount.
- Practice itself has no persistence, network requests, repeating timers or effect on saved guide bookmarks. Decorative closeups are inert; actual controls remain keyboard accessible.

## Recovery while exploring

Learners can rotate models, change filters, close parts and pause the washer while practicing. The instruction must remain achievable after those actions:

- Guided suitcase transfers require the current scenario's item and direction. Moving the initially selected shirt before the charger selection is rejected with an explanation, rather than changing the specimen early and accidentally satisfying a later step.
- Picking an item in another zone changes the zone filter so the picked item really becomes selected. During a transfer step, the coach offers the required item again when the learner has selected something else.
- Guided retrieval uses the native transfer animation; instant Undo is available outside unfinished practice, so it cannot skip the retrieval demonstration.
- Washer practice offers opening the drawer again, closing an open door/drawer before starting, and resuming a paused cycle. The bubble also reports the simulator's immediate response to native controls. Starting a new practice preserves the reduced-motion preference.
- Wardrobe practice requires the relevant drawer or hanging compartment to be fully open before demonstrating its change. Contextual controls reopen it; repeated “open” commands keep it open instead of toggling it shut mid-step.

The interaction smoke reproduces the original early suitcase transfer failure and covers recovery through actual native controls, changed filters, closed doors/drawers, repeated open commands and a paused washer. Saved wardrobe and packing records remain unchanged throughout.

## Returning to a practice (22 October)

Guided movement pauses when the model is offscreen, the document is hidden, or the reader is open. The wardrobe preserves its current pose and excludes hidden time from its guided animation clock. Suitcase practice preserves its opening/closing pose and in-flight specimen rather than settling them in the background. Returning resumes the remaining movement before its next learning step. Ordinary packing still settles saved transfers on suspension as before; explicit reduced-motion preferences still settle visible practice immediately.

Wardrobe sample sessions now begin at the lesson's actual initial pose. Starting or replaying “Treo hay gấp?” creates a closed sample cabinet directly, so an immediate Open command cannot satisfy the lesson using a stale open pose from free exploration.

The native React smoke uses one consistent performance/animation clock. It checks an offscreen wardrobe and suitcase, document hiding during washer and suitcase movement, opening/closing the real reader mid-motion, immediate start/replay, reduced motion, and unchanged real records. It first reproduced a hidden wardrobe advancing to the next item while the learner was away.

## Time to observe and hear the explanation (22 October)

The guided washer cycle has four observation stops: after starting and at representative wash, rinse and spin frames. The phase stops allow 0.8 simulated seconds into the phase before holding, so fresh rinse water or the corresponding drum movement has appeared. The actual native simulation pauses; the learner can listen, read and rotate the machine, then use the existing Continue control. A reading timer or speech completion callback never advances the model. Free exploration keeps the original uninterrupted cycles.

Across all three models, the bubble now presents the explanation before the next instruction, in the same order as the optional narration. Explanation text is slightly larger and the status region announces the message as one unit. The washer prompts explicitly request Continue at the observation stops.

The interaction smoke completes all four stops through native controls, verifies that five seconds of waiting at each stop changes neither the explanation nor native progress, and checks that narration remains the same while observing. It also covers manual pause, document hiding and unloading the finished cycle. The original free washer cycle remains covered separately.

## Acting on the selected object (22 October)

Wardrobe folding and hanging require the lesson's garment to be selected. If the learner selects something else, the bubble asks them to select the right garment and offers that action; neither the step nor the specimen changes. The explicit lift controls also select the garment they actually lift. Suitcase folding follows the same selection rule, including the closeup and the eventual rolled native mesh.

Packed objects can now be selected directly on both the native Three model and its SVG fallback. An illustration representing one source record selects that record, even when its quantity is greater than one. When several records share the same illustrated kind, the illustration opens the full organiser instead of guessing a record. Item taps take precedence over the enclosing organiser and suitcase lid. Selection never marks an item packed or writes to the trip.

Regressions first reproduced a hanging action operating on a different garment from the selection and missing direct selection on packed objects. The React checks now cover selecting another garment before hanging, selecting the charger before folding a shirt, recovering through the coach, and tapping a packed item inside its organiser. Actual Three raycasts select the unique packed meshes from the native camera; shared-kind records retain their full count and list.

## Continuing on the wardrobe fallback (22 October)

The SVG drawer contains the garment illustrations. A garment click previously bubbled to the drawer's click handler: selecting a middle shirt also closed the drawer, even when selection had just opened it. Garment taps now stop at the garment and issue only its item action; the surrounding drawer remains independently operable.

The actual React regression first reproduced the unintended closing. It now loses the GPU context midway through “Lấy áo dễ hơn”, selects and lifts the illustrated shirts through nested SVG shapes, then retries 3D before completing the lesson. Progress, selected garment, open drawer, lifted specimens and optional narration survive the renderer changes. The sequence invokes no wardrobe writes and cleans up both renderer instances. This tests event/state recovery with the GPU boundary replaced, rather than actual device GPU loss.

## Verification

- The preceding full regression run passed 56 tests across guided practice, the existing reader, all three models, clothing/laundry pages and dialog navigation. After the fallback tap correction, all 11 focused checks passed across guided practice, the wardrobe and clothing UI.
- Guided practice checks exercise all nine real React flows, wrong choices, selected-item recovery, native SVG part taps, native canvas picks, delayed animation completion, restored records and lifecycle cleanup. Speech opt-in, hiding and synchronous device errors are covered.
- TypeScript passed with the selected-object and fallback tap changes; the canonical release build also performs type/build checks.
- Direct SVG render inspection covers the open washer drawer and the suitcase rolled specimen. DOM tests replace only the GPU renderer boundary while using actual native geometry, cameras and physics.
- Full browser layout, device audio and actual iPhone/WebGL rendering are not verified in this environment. The browser preview surface is blocked by the browser URL policy; no alternate browser surface is used to bypass it.
