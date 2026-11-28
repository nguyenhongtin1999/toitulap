# Music library reload recovery

## Scope

Start from the deployed v511 source (`a93aa4a0d81674c5d9e5424428e983d98b77820b`). Preserve its UI and Dynamic Island. The repository's newer Island changes are reverted in this commit to keep the user's requested v511 baseline; only the music provider and library reader change relative to v511.

## Failure path and correction

Restoring a saved song updated the global MusicProvider and invoked `new MediaMetadata(...)` in a React effect without checking the constructor or handling native API exceptions. The provider wraps the whole application, so an unsupported or throwing Media Session implementation could unmount the app. A regression using the actual provider and persisted IndexedDB records failed before the fix with `ReferenceError: MediaMetadata is not defined`.

- Make native session discovery, metadata construction/assignment, playback state and action registration optional and guarded. Playback can continue without lock-screen integration.
- Reattach persisted files with `preload="none"` and no explicit `load()` call during startup. Audio starts only after a Play action. Browsers may still read metadata for local Blob URLs at their discretion.
- Handle synchronous Blob/audio failures and rejected play promises as local music messages.
- Validate stored track and collection shapes before rendering. Normalize missing text and lists; leave all original IndexedDB rows untouched, including unreadable rows. Do not clear application storage or migrate the database.
- Keep native Play and Pause actions idempotent instead of routing both through a toggle.

## Validation

- `node --test tests/music-restore.test.mjs` passed. Seven isolated browser-capability scenarios exercise the actual React provider and music UI, using fake IndexedDB with real Blob records: missing metadata constructor, throwing native APIs, missing native session, throwing session getter, unavailable Blob URLs, rejected playback, and supported APIs.
- Each scenario mounts, restores track/playlist/preferences, unmounts and mounts again. Checks verify no app unmount, no startup play/load call, and preservation of saved audio. Older incomplete track/playlist metadata renders safely without deleting raw records.
- Browser QA on the actual local app: import a generated 2-minute silent WAV, reload, open the existing library, play/pause, play and reload again. The same track remains available and the app stays interactive. `music-reload-library.jpg` records the library after reload.
- The original normal-file case did not crash in cloud Chrome before the fix; the unsupported-native-API failure was reproduced in the regression fixture. An on-device Safari run is not available in this environment.

No personal audio or user records were removed or used as test fixtures.
