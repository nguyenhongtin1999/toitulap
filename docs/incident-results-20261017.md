# Incident tool result breakdowns — 17/10/2026

Base: published v283, commit `253ddfe30cd82eb1408fd1ab77b34755c52f6669`.

## Problem and change

Tool results were primarily presented in a four-row text area. It was hard to scan the individual facts or locate the input behind an amount while checking a result.

- All 36 active cases now display labelled result rows. Record tools show actual entered text and mark empty fields as “Chưa ghi”; numeric tools show their input amounts and relevant calculation components.
- Source rows have a 44px edit control. It focuses the exact original input and requests scrolling below the measured sticky navigation. Derived rows remain read-only. This does not change any input, ticket, safety status or stored work by itself.
- Edit navigation respects both the system and app reduced-motion settings.
- The bill view separates readings, usage, reported rate, usage subtotal, separate fees and billed amount. The subtotal is also included in the copyable bill result. All amounts use the existing fixed-point calculator and rounding; no tariff or payment-right conclusion is added.
- The exact result remains available in “Bản nguyên văn để sao chép”. Copy, Ghi nhanh, Soạn lời, message append/undo and reviewed ticket capture still use that exact serialized result.
- If tool copying fails, its text disclosure opens for manual selection. A message-copy failure points to the edited message instead, so the user is not directed to the wrong content.

## Scope

This is a presentation and edit-navigation change. No account/storage/session schema, Calendar logic, checklist progress, main SOS card, source guidance, image asset or consent behavior changed. Reading a breakdown does not mark an incident safe or resolved, agree to a quote, alter a bill, send a message or save a ticket. Unsaved inputs retain the existing session-only behavior.

## Verification

149 tests passed across the relevant incident, account, record, handoff, Calendar-related, task, checklist, UUID and QR suites. The new fixture exercises 450 labelled rows across the 36 cases and three motion modes, 756 SSR/controller states and 1,734 explicit actions. It covers source-field targets, edit/disabled guards, offset/focus requests, escaped multiline text, empty versus known zero, invalid numeric input, bill rounding and upper bounds, exact copy/note/message output, reviewed capture and clipboard fallback. Existing tests retain their assertions.

TypeScript passed. Updated CSS parses/emits without warnings for Safari 16 targets. The supported workflow builds and packages the exact source before publication, with separate archive integrity and asset checks.

Supported browser control is unavailable in this managed environment. Physical layout, keyboard/viewport behavior, native focus and actual clipboard interaction remain unverified; SSR/controller checks do not replace browser QA.
