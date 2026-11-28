# Mini-fridge · learn beside the model

## Product change

The mini-fridge now has a discoverable learning flow within the existing Ăn uống card. Six short topics sit above the model: raw fish, rice after a meal, prepared vegetables, temperature, the freezer and air circulation. “Tự khám phá” and “Thực hành” switch between exploration and a five-course catalogue. Starting a course collapses its catalogue so the model remains prominent.

The Cò Vàng speech bubble is immediately below the model image, before camera controls, hardware and customisation. It contains one current instruction, feedback from the previous action, a brief application to the real kitchen, an optional Vietnamese voice, the next action/choice and a relevant source link. The original course set is supplemented with “Cất cơm sau bữa” and “Ngăn đông & rã đông”. Progress counts completed steps, not points. Closing a course restores the previous exploration state. Appearance customisation remains available below the teaching and food controls.

A single labelled teaching marker follows the current part or destination. Native 3D markers project world points from the actual hinged handles, box/lid poses, shelf positions and controls; opaque surfaces occlude them. A “Xem phía trước” button provides an intentional way to see an interior part without overriding ongoing orbit gestures. Marker positions account for SVG letterboxing in fallback mode; rear controls hidden by the isometric shell receive no false marker. The fallback freezer marker identifies the visible compartment opening. Hidden, suspended and food-inspection states hide the marker. There is no new animation loop or model geometry for annotations.

## Correct physical lesson

The raw-food sample and its catch tray now occupy the lowest level (9 cm); prepared vegetables are above it (26 cm), then cooked food (43 cm). Native labels, SVG shelves, transfers and Cannon shelf contacts use the same ordering. This corrects the previous diagram where prepared vegetables were below the raw-food shelf. Local meshes, lids, labels, textures, materials and instancing for the four v399 food samples remain exact; only sample placement changes. The two doors, both left handles, metallic gold, front/side decoration and fixed orbit are preserved.

The new courses combine actual model manipulation with a small number of contextual choices. Lid and transfer steps are acknowledged only on arrival. Freezer steps likewise wait until its hinge finishes. Incorrect choices explain the reason and retain progress. Storage examples are explicitly samples, do not simulate instant cooling/thawing and cannot determine whether real food is safe. The model still cannot modify pantry records. No learning progress or sample food is stored; the existing appearance-only preference remains separate.

## Source review · 22 October 2026

The copy uses short Vietnamese paraphrases and contextual links; reference temperatures are distinguished from sample readings. UK-specific date-labelling or egg-industry rules are not generalised to Vietnamese users.

| Topic | Primary reference |
| --- | --- |
| Temperature, covered storage and circulation | [FDA · Are You Storing Food Safely?](https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely) |
| Raw food below ready-to-eat food | [Safefood · Keeping food safe in your fridge](https://www.safefood.net/food-safety/storing-food-safely/storing-food-fridge) |
| Rice cooling, storage and reheating | [FSA · Home food fact checker, Rice](https://www.gov.uk/government/publications/home-food-fact-checker/home-food-fact-checker#rice) |
| Prepared produce and separation | [FDA · Selecting and Serving Produce Safely](https://www.fda.gov/food/buy-store-serve-safe-food/selecting-and-serving-produce-safely) |
| Covered raw foods and shallow leftover containers | [FoodSafety.gov · 4 Steps to Food Safety](https://www.foodsafety.gov/keep-food-safe/4-steps-to-food-safety) |
| Freezing and refrigerator thawing | [FSA · How to chill, freeze and defrost food safely](https://www.gov.uk/government/publications/how-to-chill-freeze-and-defrost-food-safely/how-to-chill-freeze-and-defrost-food-safely) |

## Validation

46 relevant tests pass across learning, state/React integration, native 3D, two-door/v399 preservation, appearance, orbit stability and meal integration. After correcting fallback label placement for occluded controls and letterboxing, the four learning checks and the affected React/native checks were rerun successfully. Coverage includes all five courses through the actual React card, incorrect answers, native marker interaction, scope/order of the teaching panel, the changed shelf ordering and collision clearance, bounded/disposed resources, no pantry/food/progress writes, model restoration, speech opt-in, hidden/modal/offscreen suspension, context loss/retry and both themes.

Offline SVG renders of the actual lesson states and computed annotation positions were visually inspected. The 3D UI test replaces only the GPU boundary and retains real native meshes, cameras, rays and physics. Direct iPhone/WebGL rendering and browser layout remain unverified. The earlier browser URL-policy block was not bypassed.

Check command: `node --test tests/mini-fridge-learning.test.mjs tests/mini-fridge.test.mjs tests/mini-fridge-3d.test.mjs tests/mini-fridge-two-door.test.mjs tests/mini-fridge-appearance.test.mjs tests/mini-fridge-camera-stability.test.mjs tests/meal-os.test.mjs tests/meal-discovery.test.mjs`.
