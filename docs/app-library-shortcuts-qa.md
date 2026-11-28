# App Library: shared quick actions and session positions

The library now uses the same LauncherIconButton hold controller and global AppQuickActionPanel as the home screen. This covers both the category icons and application search results. A hold opens the existing panel over the still-mounted library; its release cannot trigger an app or an action. Fresh taps select the existing shortcuts through `runAppQuickAction`, including money/bill and laundry/dose. Keyboard Context Menu and Shift+F10 are available through the shared controller.

The controller accepts a custom class and optional row content, keeping the home-screen default intact. Library glyph sizes, label sizes, category layout and icon colors retain their existing styles.

Library positions live in a parent-owned in-memory session. The overview and most recent normalized search query keep separate positions. Native scroll events and explicit open/close/query actions capture the offset; a layout effect restores it before paint. Changing the account owner replaces the memory. No scroll position or search history is written to browser storage, backups or the server. Reloading the app starts a new in-memory session. The existing Close behavior still clears the query; reopening the same retained query after launching an app restores its result offset.

## Verification

- TypeScript `--noEmit` passed.
- `node --test tests/app-library.test.mjs tests/app-quick-actions.test.mjs tests/system-back.test.mjs tests/system-back-ui.test.mjs`: 12 checks passed.
- Actual React library and shared-panel DOM integration exercises 27 direct routes; hold and trailing-release guards; fresh money/bill and laundry/dose actions; cancellation during a vertical drag; keyboard opening; modal Back, Escape, focus and inert restoration; closing/reopening overview and search positions; capture before queued scroll events; new-owner reset; and pending-hold cleanup on unmount.
- Browser native 700 ms holds opened the Ví and Giặt đồ panels from library icons. A fresh Chia hoá đơn click opened Ví → Chia tiền. A fresh Đong nước giặt click opened the real Đong nước giặt dialog.
- Browser overview scrollTop was 53 before closing, 53 after reopening and 53 again after using a quick action and returning to the library.
- Browser confirmed 44 px glyphs and unchanged 9/8 px library labels.
- A physical iPhone and its native Safari edge gestures were not exercised.

Screenshot: `app-library-shortcuts.jpg`.
