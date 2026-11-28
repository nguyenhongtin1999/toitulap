# Hôm nay — Nhịp đời sống 24 giờ

Updated 06/10/2026 on the existing v82 application. The iPhone shell, header,
Dynamic Island, home layout, navigation and independent Việc/Checklist flows are
preserved.

## Content and navigation

The actual Asia/Ho_Chi_Minh clock selects eight daily windows: 00:00–05:00,
05:00–06:00, 06:00–11:00, 11:00–14:00, 14:00–17:00, 17:00–19:00,
19:00–22:00 and 22:00–24:00. Cards focus on breakfast and packing, lunch and
rest, afternoon breaks, groceries and dinner, evening leisure, and sleep.
The time rail has scroll-dependent edge fades. Manual previews are explicitly
labelled and suppress real countdowns, survey writes and private saved-record
suggestions. Returning to the current window restores the live context.

“Nhịp của tôi” accepts optional wake, start, end and sleep hours, selected work
days and estimated travel minutes. No routine, weekdays or travel times are
assumed. Night shifts use the weekday on which a shift began; returning from a
night shift and daytime sleep use rest content rather than generic morning work.
The overnight question can explicitly switch between wanting sleep, a night
shift and an early start. It is not reused on later days or beyond early morning.

Countdowns appear up to three hours before a saved appointment or a saved
routine departure. They use absolute timestamps and the actual clock. Travel
minutes come from the user; there is no traffic estimate. Opening a card does
not mark an appointment seen or create an alarm, task or notification.

Saved meals match the current breakfast/lunch/dinner slot. Saved shopping
suggestions exclude bought/deleted rows and prioritise the user's “Cần ngay”.
History opt-out and unresolved data conflicts suppress private suggestions.
Quiet windows do not push unfinished tasks or checklists. Original records
remain intact. Breakfast and no-cook actions open the actual recipe collection
with existing food preferences. Music opens the existing device library and
never starts playback automatically.

## Optional questions and actual statistics

One main question appears per window. Answering it shows a receipt rather than
automatically launching another question. Skipping is supported, remembered
for that question and day, and excluded from statistics. Sleep quality and
duration are separate optional questions. A food description is optional and
does not create a meal or nutrition measurement.

Statistics show actual recorded counts for 7 or 30 Vietnam calendar days.
Unknown duration stays unknown; absent days are not counted as failures. No
calories, health scores, sleep diagnoses or inferred average hours are produced.
Individual records, including older and skipped records, can be deleted only
after an explicit confirmation. Capacity is 540 answers; exceeding it rejects
the new record instead of truncating existing history. The existing Diary
export/import supports the full data, including unsynced device records.

Optional `Diary.rhythm` uses the existing Diary version, data key, owner vault,
server validation and separate sync-consent setting. There is no migration or
automatic enabling of sync. Older records remain valid. Settings edits, answer
replacement and deletion use baselines; failed saves retain the form/choice.

## Content sources and presentation

Approved existing photos and 3D sticker assets are reused in the actual UI.
The layout has one photo-led feature, two supporting cards, an optional paper
question card and existing direct tools. Small screens switch supporting cards
to one column; drawers retain the existing focus trap. Dark appearance and both
system/app reduced-motion preferences are supported.

Sleep reference text was checked against NHS Insomnia, NHS Every Mind Matters
sleep tips and NHLBI Healthy Sleep Habits on 06/10/2026. Links are displayed in
the relevant guide. These are brief general suggestions, not diagnosis or
medical treatment.

## Validation

- TypeScript, whitespace checks and all 557 project tests passed.
- 17 new tests cover clock boundaries, midnight, recurring appointments,
  estimated departure, shift-day ownership, survey validation, real statistics,
  capacity, stale writes, old Diary compatibility, backups, data opt-out,
  destinations and available image assets.
- Static React rendering checks the eight windows and private-record/long-text
  states. This checks output structure and asset references, not browser layout.
- Browser visual QA and screenshots are unavailable in this session: the
  managed-linux Sites preview requires the control-browser skill, which is not
  supplied. No substitute production browser path or fabricated screenshot is
  used. Build and publication verification are recorded by the native workflow.
