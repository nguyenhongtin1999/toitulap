import amlich from 'amlich.js';

// Input is the same Vietnam-local Gregorian day used by the calendar widget.
// Use UTC+7 explicitly: the Chinese calendar in Intl follows different rules.
export function vietnameseLunarDate(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const [year, month, date] = day.split('-').map(Number);
  if (year < 1900 || year > 2199) return null;
  const parsed = new Date(day + 'T12:00:00Z');
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== day) return null;
  const lunar = amlich.computeDateToLunarDate(date, month, year, 7);
  return { day: lunar.lunarDay, month: lunar.lunarMonth, year: lunar.lunarYear, leap: lunar.lunarLeap };
}
