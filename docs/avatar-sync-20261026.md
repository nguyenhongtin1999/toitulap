# Shared profile avatar — 26 October 2026

The profile avatar is now shared across Home, Tôi, avatar decoration, account details and summary, post composers, timelines, comments, friends, groups and Hôm nay community previews.

- `AvatarPhoto` fixes the intrinsic image sizing bug in grid-based avatar containers. Portrait and landscape images fill the intended circle or rounded square with `object-fit: cover`; badges remain outside. Failed images fall back to initials or a person icon, and recover when the source changes.
- New profile avatar uploads are re-encoded as centered squares up to 640 pixels. Cover and memory images retain their original aspect ratio.
- A single owner-scoped AccountProvider appearance drives every own-avatar surface. The shared profile photo takes precedence over a legacy private account photo. Stale or foreign profile replies cannot replace it; selecting a frame does not change the photo.
- `avatar_updated_at` distinguishes an explicit removal from an untouched legacy account. Migration 0007 adds only a constant-default metadata column; existing photos and account data are retained. Removing a shared photo never resurrects an older private one.
- Authenticated session responses restore the canonical photo across reloads/devices. Returning to the foreground refreshes the shared avatar without remounting the app or losing drafts.
- Author-avatar URLs resolve the current photo server-side and honor the profile audience, accepted friendships and public-preview mode. Legacy private photos remain visible only to their owner. Image responses are private and not cached.
- Avatar-only updates preserve cover, name, bio, interests and audience, enforce ownership, reject post-attached assets, and use the existing profile version to reject stale writes.

Validation: real SQLite/authentication tests cover canonical session restore, old-photo fallback, removal, stale updates, foreign photos, post/comment versioning, private/friends/public visibility and preview downgrade. Real React tests exercise three surfaces together, frame changes, image failures and account switching. Existing account, community, profile, avatar-frame and activity checks are included.

Browser QA used synthetic portrait (300×630) and landscape (700×260) images in the actual avatar, profile-style and account components. Images stayed square within their 64/80-pixel containers; mobile 320/390-pixel pages had no horizontal overflow. Both themes, broken-image fallback, recovery and native file selection through the real square-crop code were checked. The crop produced a 300×300 avatar. No live user profile or post was changed for QA.
