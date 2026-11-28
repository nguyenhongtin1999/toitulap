# Onboarding v179 — screen five from v171

The fifth screen uses CoachPreview from the saved v171 source, commit f565625cc514b5aa97e4dfd798d7a88eb1b9bcd5. Its question sits above a reply-and-mascot grid, with the smaller Cò Vàng on the right. The incident guidance card remains below it.

The scene restores 44 coach-related style rules and 33 scene-scoped shared rules from v171, including typography, panel geometry and compact layouts. Later cinematic lighting and the whole-scene camera entrance are removed from this screen. The original panel and conversation entrance timings are retained, triggered by the current carousel's settled-page state.

Screens one to four and the shared header progress bar, wide primary buttons and native navigation are retained from v178. Existing completion markers, account-free entry and tool destinations remain in use. No example creates or completes a user record.

Validation compares CoachPreview and the dedicated styles directly with the saved v171 source. The other four scene functions and all shared navigation code match v178. TypeScript, all 18 onboarding/navigation checks and scoped stylesheet/keyframe parsing pass. Production build and archive validation precede publication. Physical-device Safari and browser layout remain unverified because the supported browser control is unavailable.
