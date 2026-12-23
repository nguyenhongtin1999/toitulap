// Ví · Sắp đến hạn: một danh sách cho mọi khoản có ngày, gồm khoản ghi ở Dòng tiền và khoản ở Hóa đơn & định kỳ, Nợ & cho vay.
// Chỉ đọc và xếp theo ngày; mỗi dòng vẫn mở đúng nơi đã ghi.
import { dueState, type DueItem, type DueState } from './commitments.ts';

export type ScheduledLine = { id: string; title: string; day: string; kind: string; amount: number | null };
export type WalletDue = { key: string; title: string; day: string; income: boolean; amount: number | null; tone: DueState['tone']; label: string; line: string | null; item: DueItem | null };

// Khoản thu không có “hạn”: nói theo ngày dự kiến nhận.
const incomeLabel = (due: DueState) => due.daysLeft < 0 ? `Trễ ${-due.daysLeft} ngày` : due.daysLeft === 0 ? 'Dự kiến hôm nay' : due.daysLeft === 1 ? 'Dự kiến ngày mai' : due.label;

export function walletDueList(lines: readonly ScheduledLine[], items: readonly DueItem[], today: string): WalletDue[] {
  const scheduled = lines.map((line): WalletDue => {
    const due = dueState(line.day, today), income = line.kind === 'income';
    return { key: line.id, title: line.title || 'Khoản chưa đặt tên', day: line.day, income, amount: line.amount, tone: due.tone, label: income ? incomeLabel(due) : due.label, line: line.id, item: null };
  });
  const recurring = items.map((item): WalletDue => {
    const income = item.kind === 'lent';
    return { key: item.key + item.kind, title: item.title, day: item.due.date, income, amount: item.amount, tone: item.due.tone, label: income ? incomeLabel(item.due) : item.due.label, line: null, item };
  });
  return [...scheduled, ...recurring].sort((a, b) => a.day.localeCompare(b.day) || a.title.localeCompare(b.title, 'vi'));
}
/** Tổng cần chi và sắp thu của cả danh sách. Khoản chưa có số tiền đếm riêng, không coi là 0. */
export function walletDueTotals(rows: readonly WalletDue[]) {
  const sum = (income: boolean) => rows.reduce((n, r) => n + (r.income === income ? r.amount ?? 0 : 0), 0);
  return { out: sum(false), in: sum(true), unknown: rows.filter(r => r.amount === null).length };
}
