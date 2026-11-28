# Onboarding v173

The user requested restoring the previous version and rebuilding the presentation. The saved v171 deployment was restored first. Its onboarding component and stylesheet are the source baseline for this revision; the rest of the application and its storage bindings are preserved.

The warm-paper palette and circular welcome illustration return, together with v171's horizontal recipe preview, money summary, Checklist preview and enclosed conversation illustration. Typography is more compact with clearer spacing between the artwork, heading and description. The three daily tools have individual light tiles. Card shadows are lighter; the supplied gold/silver wordmark remains 100 px, or 94 px in narrow containers.

The primary action is a rounded rectangular yellow button with a simple arrow. Back is a separate circular button with an accessible label. Skip uses a soft background; feature-launch links remain subordinate text actions. All controls retain at least 44 px touch targets.

The five-page track now uses actual native horizontal scrolling and CSS scroll snap. The footer shows one continuous, non-interactive scrollbar whose thumb follows scrollLeft, along with the current page number. It contains no range input, pagination segments or draggable slider thumb. Next, Back and keyboard arrows scroll to the actual destination. User interaction can interrupt a pending smooth scroll. Resizing aligns the viewport to its active page. Long pages retain a thin vertical scrollbar.

The first screen remains a welcome introduction. The existing completion marker, optional replay entry, account-free entry and real feature destinations are preserved. Illustrations are labelled examples and cannot create records. Offscreen pages remain inert and hidden from assistive technology; the active heading receives focus without scrolling. Motion preferences disable entrance effects and request immediate programmatic scrolling.

Validation covers TypeScript, the existing navigation suite, all five destinations/skip paths, native scroll boundaries at 320/375/430 px, stylesheet scope and production artifact integrity. Browser rendering and physical-device Safari remain unverified because the supported browser-control skill is unavailable.
