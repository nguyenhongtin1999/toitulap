# Two-door mini fridge redesign

Replaces the v399 appliance with a rounded two-compartment refrigerator. The four v399 food/container assets are retained, including both rice boxes, the fish, the greens, lids, clips, labels, material values, bump data and instanced rice geometry. Their local asset fingerprints were captured from v399 before editing and are checked by `mini-fridge-two-door.test.mjs`; only world placement changes to fit the new cabinet.

## Appliance and interaction

- Two separate crowned enamel doors, each with its own satin-metal handle on the viewer's **left** and a rigid hinge on the right. The geometric front crown and softened section normals produce a curved front rather than a flat rectangular door. A small pear magnet and cream note add restrained decoration.
- The upper freezer has a solid insulated separator, cream lining, rear cooling channels, an eight-cube ice tray, gasket and its own door liner. The lower cavity has cream moulded walls, glass shelves/runners, a shallow produce tray, a rear thermostat/sample thermometer, ceiling light and two inner-door shelves.
- Door-liner bounds fit inside their actual cavities when closed. Inner side liners cover the enamel on the cavity side. Stored boxes clear the closed inner-door shelves. The preparation table is on the left of the scene so it clears the right-hinged doors.
- Each handle tap and its equivalent HTML control opens only its own door. The freezer has independent progress/target state, supports reversal, reduced motion, suspension and cleanup, and cannot advance a lower-door lesson or expose food behind the closed lower door.
- Existing practice/state rules remain authoritative. No freezer food inventory or safety reading is invented: the ice tray is an appliance prop, and the existing sample thermometer still belongs to the fresh-food compartment. The four sample boxes remain isolated from real pantry records.
- The same two-door structure, handle side, table position and food route are available in the scoped native SVG fallback. No other meal screen, source data, route, component or dependency changes.

## Validation

The release is gated by 34 targeted tests across `mini-fridge-two-door`, `mini-fridge-3d`, `mini-fridge`, `meal-os` and `meal-discovery`, plus TypeScript, the canonical build and artifact validation. In particular:

- v399 asset fingerprints match all four containers, food meshes, lids and materials exactly.
- Real projected/raycasted handles are to the left and activate the correct independent hinge. Opaque side/back walls and either closed door block hidden food throughout a full orbit.
- Both liners fit their floors, ceilings and inner walls. Closed door bins clear stored samples. All storage/retrieval routes are checked at 81 positions per direction against shelf, produce-front/handle, freezer-divider and instrument bounds.
- Real React flows cover both 3D and SVG controls, freezer suspension/resumption, all three lessons, inspection, gestures/zoom, context recovery, speech, reduced motion, no food writes and cleanup. Only the GPU boundary is mocked in the 3D UI test.
- Native Three geometry was inspected using SVG projection and an offline software depth buffer. The depth-buffer inspection avoids painter-order artifacts in SVGRenderer. Neither is a browser/WebGL screenshot: physical-material shader/reflection appearance, device compositing, iPhone gestures and device audio are not directly verified. The earlier browser URL-policy block is respected; no alternate browser/preview path is used.

The full scene has 269 mesh draw objects and about 120k triangles including the unchanged rice instancers. It retains lazy GPU initialization, DPR capped at 2, demand-driven frames, physics sleep, optional environment reflections, context recovery and idempotent disposal.
