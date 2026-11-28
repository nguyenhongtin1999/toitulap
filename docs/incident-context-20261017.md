# Saved incident case context

Base: hosted v280, source `a40128b9ce0b93c0e530198af486c5c7c54edfea`.

## Problem and behavior

A ticket had only an incident ID. After reload, a rental-deposit follow-up could reopen the first rent case (split payments), with the wrong tool/message. The app now saves an optional case ID on newly created tickets and explicitly linked follow-ups. Opening a ticket resolves that saved case; the original private drafts of other cases remain in the session archive. Explicit search selection still takes precedence when browsing a different guide.

The ticket shows its linked case and a direct action to open that route. The overview and ticket-search descriptions show the public case label. Existing notes/evidence are not parsed to guess a case. Old unlinked work can be linked through the follow-up editor's optional selector; changes, including unlinking, require the normal save action. Cancelling keeps the previous association.

Follow-up messages include the linked case and use the matching writing scenario (landlord/work/support). Unknown legacy context uses the general support scenario. Tool capture carries the case displayed in its review; it only initializes case context for a new ticket, never silently relabels existing evidence/follow-ups.

New ticket creation now acknowledges storage success before opening the ticket. Failed writes leave the current guide/draft available and show the failure message.

## Data compatibility

- Optional `caseId` on `IncidentTicket` and `IncidentFollowup`; no account keys, consent or credential changes.
- A small frozen registry is shared with account normalization; tests require exact correspondence with all 36 content cases.
- Invalid or cross-incident optional case metadata is removed while preserving valid original evidence and follow-up fields.
- The explicitly linked follow-up determines the resume route before the ticket's original creation context.
- Editing an association participates in the existing expected-baseline guard, so a stale editor cannot overwrite a changed association.
- Saved safety, legacy completed-step strings, contacts, evidence and outcomes remain independent. Linking a case never completes a task or verifies a result.
- Typed tool fields and message drafts remain session-only unless their output is explicitly retained through the existing record/note flow. This update does not promise restoration of unsaved tool fields after a page reload.

## Validation

- All related incident, handoff, navigation, notes, task and storage tests, plus the account API suite.
- New context fixture: 36 cases, 1,020 SSR/controller states and 793 explicit actions. Covers normalization/reload, session archive restoration, case-specific tools/scenarios, explicit create/capture, selector/cancel/unlink behavior, stale and owner guards, legacy no-inference, exports, search and overview labels.
- New account API test round-trips context through authenticated reload, checks another account cannot read it, and verifies malformed optional context does not erase private work.
- TypeScript, CSS parsing for Safari 16, production build and archive/source/asset verification.

No supported control-browser capability is available. Native browser layout, select UI, focus and real account interactions are not verified by the SSR/controller harness.
