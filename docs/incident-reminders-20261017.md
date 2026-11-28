# Incident reminder continuity — 17/10/2026

Base: published v282, commit `dd9ab053ae1c5f5c535d17be9cddca27f889d7a2`.

## Behavior

The incident date/time composer used local component state, so leaving the page discarded its inputs. Repeating a Calendar draft launch also minted another reminder ID even when the first launch had already been saved.

- Reminder title/date/time and one generated UUID now stay in the existing owner-scoped incident session. Each linked case has a separate draft; legacy unlinked tickets use a separate `unlinked` slot.
- Date and time begin empty. The user still chooses a future Vietnamese date/time before a new handoff. “Để sau” collapses the editor and keeps its draft. “Bỏ bản nháp mốc này” removes only that session draft.
- The source matches a saved Calendar reminder by UUID, never by title. The saved card displays the current Calendar title/date/time and disabled state, and opens the existing reminder through the existing reminder-ID launch.
- “Đặt mốc khác” explicitly creates another draft identity with blank date/time. It does not delete or rewrite the earlier Calendar record.
- The Calendar draft entry also resolves a supplied UUID against current-account Calendar records before creating a new editor. Repeated launches reuse the record and preserve its actual repeat/active/ack values and edits. Existing ID-less callers retain their previous behavior.
- Unavailable/conflicted Calendar data does not imply that a reminder is absent. The composer blocks new handoff and offers the Calendar destination for checking its data.
- A deleted Calendar record is not recreated automatically. The remaining source form is a draft; a new explicit review/save is required, and a past source date is rejected.

## Data boundaries and limits

Only “Lưu lời nhắc” in Calendar writes the reminder. Reading, opening, closing and discarding a source draft do not change tickets, safety, legacy ticks, calendar records or another case's inputs. Calendar write failure keeps its editor open.

The application already discards the incident session on owner changes. Launch callbacks additionally check the active navigation owner. Reminder source drafts, their per-case associations and form visibility are not added to account/browser persistence, search or guide exports. Unsaved form continuity and the incident-to-Calendar association therefore last only for the current session; saved reminders themselves retain the existing Calendar storage behavior. This change does not add background notifications or guarantee cloud sync.

No source guidance, main SOS card, assets, consent rules or stored Reminder schema changed. `id` is optional launch metadata; launch `nonce` and other transport metadata never enter a new Reminder record.

## Validation

148 tests passed across incident, Calendar-related handoff, account, record, UUID, checklist, pet and task suites. The new fixture covers all 36 linked case drafts in both themes, 1,314 SSR/controller states and 1,156 explicit actions, including parent workspace wiring, remounts, defensive copies, owner checks, real Calendar controller cancellation/save/failure, identity reuse, edited/past/disabled/deleted records, readiness/conflicts and invalid input. Existing reminder assertions now also require a valid generated UUID while retaining exact title/date/time checks. Missing runtime packages in the restored local environment were recovered with the locked dependency installer; the full checks, including actual QR encode/decode, passed afterward.

CSS parsing targets Safari 16. TypeScript, production build and archive integrity checks are performed before publication. Supported browser control is unavailable; physical layout, native date controls and native focus remain unverified.
