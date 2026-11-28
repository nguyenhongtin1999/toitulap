import {occurrenceOnOrBefore} from './everyday-reminders.mjs';
import {taskAllowsAutomaticAction} from './task-hub-records.mjs';

/** Today's automatic shortlist never pulls in future, archived or deleted tasks. */
export function todayTasks(items, today) {
  return items.filter(i => i.promoted && !i.done && !i.deletedAt && !i.archivedAt && taskAllowsAutomaticAction(i) && (!i.dueOn || i.dueOn <= today))
    .sort((a,b) => (a.dueOn || '9999').localeCompare(b.dueOn || '9999'));
}

/** Monday-first calendar cells, using UTC so device time zones cannot move a date. */
export function monthCells(month) {
  const [year, number] = month.split('-').map(Number);
  const first = new Date(Date.UTC(year, number - 1, 1, 12));
  const offset = (first.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, number, 0, 12)).getUTCDate();
  const count = Math.ceil((offset + length) / 7) * 7;
  return Array.from({length:count}, (_,i) => {
    const date = new Date(Date.UTC(year, number - 1, i - offset + 1, 12));
    const day = date.toISOString().slice(0,10);
    return {day, number:date.getUTCDate(), inMonth:day.slice(0,7) === month};
  });
}
export function shiftMonth(month, amount) {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + amount, 1, 12)).toISOString().slice(0,7);
}
export function remindersOnDay(reminders, day) {
  return reminders.filter(r => occurrenceOnOrBefore(r,day) === day)
    .sort((a,b) => a.time.localeCompare(b.time) || a.title.localeCompare(b.title,'vi'));
}
