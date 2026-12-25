// Ví · Sắp đến hạn: một danh sách cho mọi khoản có ngày, gồm khoản ghi ở Dòng tiền và khoản ở Hóa đơn & định kỳ, Nợ & cho vay.
// Chỉ đọc và xếp theo ngày; mỗi khoản vẫn mở đúng nơi đã ghi.
import { dueState, type DueItem } from './commitments.ts';
import { linePicture, type PictureId } from './wallet-picture.ts';
import { dayMonth, weekdayName } from './wallet-widget.ts';

export type ScheduledLine = { id: string; title: string; day: string; kind: string; amount: number | null };
export type DueTone = 'late' | 'today' | 'soon';
export type WalletDue = { key: string; title: string; day: string; income: boolean; amount: number | null; tone: DueTone; label: string; ticket: readonly [string, string]; picture: PictureId; line: string | null; item: DueItem | null };

const when = (daysLeft: number) => daysLeft < 0 ? `trễ ${-daysLeft} ngày` : daysLeft === 0 ? 'hôm nay' : daysLeft === 1 ? 'ngày mai' : `còn ${daysLeft} ngày`;
/** Hai dòng trên nhãn: trong tuần thì nói thứ và ngày, xa hơn thì nói còn bao nhiêu ngày. */
const ticketOf = (day: string, daysLeft: number): readonly [string, string] => daysLeft < 0 ? ['Trễ', `${-daysLeft} ngày`] : daysLeft === 0 ? ['Hôm nay', dayMonth(day)] : daysLeft === 1 ? ['Ngày mai', dayMonth(day)]
  : daysLeft <= 7 ? [weekdayName(day), dayMonth(day)] : ['Còn', `${daysLeft} ngày`];

export function walletDueList(lines: readonly ScheduledLine[], items: readonly DueItem[], today: string): WalletDue[] {
  const row = (day: string, daysLeft: number) => ({ tone: (daysLeft < 0 ? 'late' : daysLeft === 0 ? 'today' : 'soon') as DueTone, label: when(daysLeft), ticket: ticketOf(day, daysLeft) });
  return [
    ...lines.map((line): WalletDue => { const income = line.kind === 'income'; return { key: line.id, title: line.title || 'Khoản chưa đặt tên', day: line.day, income, amount: line.amount, ...row(line.day, dueState(line.day, today).daysLeft), picture: linePicture({ title: line.title, income }), line: line.id, item: null }; }),
    ...items.map((item): WalletDue => { const income = item.kind === 'lent'; return { key: item.key + item.kind, title: item.title, day: item.due.date, income, amount: item.amount, ...row(item.due.date, item.due.daysLeft), picture: linePicture({ title: item.title, income: false, category: item.category, kind: item.kind }), line: null, item }; }),
  ].sort((a, b) => a.day.localeCompare(b.day) || a.title.localeCompare(b.title, 'vi'));
}
