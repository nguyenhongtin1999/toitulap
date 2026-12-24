// Ví · Sắp đến hạn: một danh sách cho mọi khoản có ngày, gồm khoản ghi ở Dòng tiền và khoản ở Hóa đơn & định kỳ, Nợ & cho vay.
// Chỉ đọc và xếp theo ngày; mỗi dòng vẫn mở đúng nơi đã ghi.
import { dueState, type DueItem } from './commitments.ts';

export type ScheduledLine = { id: string; title: string; day: string; kind: string; amount: number | null };
export type WalletDue = { key: string; title: string; day: string; income: boolean; amount: number | null; late: boolean; label: string; line: string | null; item: DueItem | null };

const when = (daysLeft: number) => daysLeft < 0 ? `trễ ${-daysLeft} ngày` : daysLeft === 0 ? 'hôm nay' : daysLeft === 1 ? 'ngày mai' : `còn ${daysLeft} ngày`;

export function walletDueList(lines: readonly ScheduledLine[], items: readonly DueItem[], today: string): WalletDue[] {
  const row = (daysLeft: number) => ({ late: daysLeft < 0, label: when(daysLeft) });
  return [
    ...lines.map((line): WalletDue => ({ key: line.id, title: line.title || 'Khoản chưa đặt tên', day: line.day, income: line.kind === 'income', amount: line.amount, ...row(dueState(line.day, today).daysLeft), line: line.id, item: null })),
    ...items.map((item): WalletDue => ({ key: item.key + item.kind, title: item.title, day: item.due.date, income: item.kind === 'lent', amount: item.amount, ...row(item.due.daysLeft), line: null, item })),
  ].sort((a, b) => a.day.localeCompare(b.day) || a.title.localeCompare(b.title, 'vi'));
}
