// Một sổ chi tiêu cho cả Ví. Khoản đã chi, đã thu được lưu ở hai nơi: Sổ chi tiêu (ghi từng khoản hằng ngày) và bảng tiền
// của Ví (trả khoản trong Kỳ này, đánh dấu đã chi ở Dòng tiền, mua ở Đi chợ, Cò Vàng ghi giúp). Hai nơi lưu vẫn riêng;
// ở đây chỉ đọc chung để mọi trang hiện cùng một con số. Không ghi ngược lại, không nhân đôi bản ghi.
import { uid, type Finance, type MoneyLine } from './everyday.ts';
import { EXPENSE_CATEGORIES, type Expense, type LifeItem } from './life-spaces.ts';
import { guessExpenseCategory, guessIncomeSource } from './ledger.ts';
import { foldText, readAmount } from './everyday-math.mjs';
import { expenseEnvelopeGroups, refundedAmount } from './wallet-ledger.mjs';

// Mã có dấu hai chấm nên kho Sổ chi tiêu không bao giờ nhận: dòng đọc từ Ví chỉ để xem, sửa vẫn ở nơi đã ghi.
const PREFIX = 'vi:';
export const isWalletRecord = (id: string) => id.startsWith(PREFIX);
export const walletRecordLine = (id: string) => id.slice(PREFIX.length);

const ENVELOPE_CATEGORY: Record<string, Expense['category']> = { groceries: 'Ăn uống', essentials: 'Mua sắm', learning: 'Học tập', leisure: 'Giải trí', required: 'Hóa đơn' };
/** Danh mục của một khoản ghi ở bảng tiền: danh mục đã chọn khi ghi, rồi tới tên khoản, rồi tới hũ. */
export function walletLineCategory(finance: Finance, line: MoneyLine): Expense['category'] {
  if ((EXPENSE_CATEGORIES as readonly string[]).includes(line.note ?? '')) return line.note as Expense['category'];
  if (line.kitchenItems?.length) return 'Ăn uống';
  const guess = guessExpenseCategory(line.title);
  if (guess !== 'Khác') return guess;
  const cycle = finance.budget?.cycles.find(c => c.id === line.budget?.cycleId);
  const key = cycle?.envelopes.find(e => e.id === line.budget?.envelopeId)?.key ?? '';
  return ENVELOPE_CATEGORY[key] ?? (line.paymentFor ? 'Hóa đơn' : 'Khác');
}
/** Nơi đã ghi khoản này, để người dùng biết sửa ở đâu. */
export const walletLinePlace = (line: MoneyLine) => line.kitchenItems?.length ? 'Đi chợ' : line.paymentFor || line.budget ? 'Kỳ này' : 'Dòng tiền';

const cap = (s: string) => s.charAt(0).toLocaleUpperCase('vi-VN') + s.slice(1);
// Tiền thật sự đã chi: trừ phần được hoàn, tính vào ngày của khoản gốc. null là khoản chưa có số tiền.
const netSpent = (finance: Finance, line: MoneyLine): number | null => {
  const gross = readAmount(line.amount);
  return gross === null ? null : Math.max(0, gross - refundedAmount(finance, line.id));
};

/** Khoản đã chi, đã thu ghi ở bảng tiền của Ví, đọc dưới dạng dòng của Sổ chi tiêu. */
export function walletRecords(finance: Finance): LifeItem[] {
  const out: LifeItem[] = [];
  for (const line of finance.lines) {
    if (!line.paid || !line.day) continue;
    if (line.kind === 'expense') {
      const amount = netSpent(finance, line);
      if (amount) out.push({ id: PREFIX + line.id, kind: 'expense', day: line.day, data: { amount, category: walletLineCategory(finance, line), note: line.title.trim(), method: null, emotion: null, place: walletLinePlace(line) } });
    } else if (line.kind === 'income') {
      const amount = readAmount(line.amount);
      if (amount) out.push({ id: PREFIX + line.id, kind: 'income', day: line.day, data: { amount, source: guessIncomeSource(line.title), note: line.title.trim(), place: walletLinePlace(line) } });
    }
  }
  return out;
}
/** Sổ chi tiêu cộng các khoản ghi ở bảng tiền. Trả lại đúng danh sách cũ khi bảng tiền chưa có gì. */
export function moneyBook(items: readonly LifeItem[], finance: Finance | null | undefined): LifeItem[] {
  const extra = finance ? walletRecords(finance) : [];
  return extra.length ? [...items, ...extra] : items as LifeItem[];
}

export type SpendingRow = { id: string; day: string; title: string; detail: string; amount: number | null; refunded: number; line: MoneyLine | null };
// Mọi khoản đã chi thoả điều kiện ngày, mới nhất trước. Dòng ghi ở bảng tiền giữ `line` để mở lại đúng chỗ đã ghi.
function spendingRows(finance: Finance, items: readonly LifeItem[], inScope: (day: string) => boolean): SpendingRow[] {
  const own: SpendingRow[] = items.filter(i => i.kind === 'expense' && !isWalletRecord(i.id) && inScope(i.day ?? '')).map(i => {
    const e = i.data as unknown as Expense;
    return { id: i.id, day: i.day ?? '', title: cap(e.note || e.category), detail: e.note ? e.category : '', amount: e.amount, refunded: 0, line: null };
  });
  const wallet: SpendingRow[] = finance.lines.filter(l => l.kind === 'expense' && l.paid && inScope(l.day)).map(line => ({ id: PREFIX + line.id, day: line.day, title: cap(line.title || 'Khoản chưa đặt tên'), detail: `Ghi ở ${walletLinePlace(line)}`, amount: netSpent(finance, line), refunded: refundedAmount(finance, line.id), line }));
  return [...own.reverse(), ...wallet].sort((a, b) => b.day.localeCompare(a.day));
}
const sumRows = (rows: readonly SpendingRow[]) => rows.reduce((n, r) => n + (r.amount ?? 0), 0);
const unknownRows = (rows: readonly SpendingRow[]) => rows.filter(r => r.amount === null).length;

/** Tổng đã chi từ ngày này tới ngày kia, tính cả hai đầu. */
export function spendingBetween(finance: Finance, items: readonly LifeItem[], from: string, to: string) {
  const rows = spendingRows(finance, items, day => day >= from && day <= to);
  return { total: sumRows(rows), count: rows.length, unknown: unknownRows(rows) };
}
/**
 * Trang “Chi đã ghi” và thẻ “Chi tháng”: mọi khoản đã chi, kể cả khoản thiếu số tiền hoặc thiếu ngày. Tổng luôn bằng
 * “Đã chi” của Sổ chi tiêu trong cùng tháng.
 */
export function spendingBook(finance: Finance, items: readonly LifeItem[], today: string, scope: 'month' | 'all' = 'month') {
  const month = today.slice(0, 7), rows = spendingRows(finance, items, day => scope === 'all' || day.startsWith(month));
  // Hũ chỉ có nghĩa khi có khoản gán hũ; khi đó các khoản của Sổ chi tiêu đứng thành một nhóm riêng.
  const own = rows.filter(r => !r.line), kept = new Set(rows.flatMap(r => r.line ? [r.line.id] : []));
  const linked = finance.lines.filter(l => kept.has(l.id) || l.kind === 'refund' && l.paid && kept.has(l.refundFor ?? ''));
  const groups = linked.some(l => l.budget?.envelopeId) ? [...expenseEnvelopeGroups(finance, linked), ...(own.length ? [{ id: 'ledger', name: 'Ghi trong Sổ chi tiêu', cycleTitle: '', tone: 'blue', total: sumRows(own), count: own.length, refunds: 0, unknown: 0 }] : [])] : [];
  return { rows, groups, total: sumRows(rows), count: rows.length, unknown: unknownRows(rows), undated: finance.lines.filter(l => l.kind === 'expense' && l.paid && !l.day).length, refunded: rows.reduce((n, r) => n + r.refunded, 0) };
}

export type BookMatch = { id: string; kind: 'expense' | 'income'; day: string; title: string; amount: number };
// Khoản đã chi, đã thu dưới dạng một dòng để đọc, mới nhất trước. `text` là chữ để tìm, đã bỏ dấu.
const bookLines = (items: readonly LifeItem[]): (BookMatch & { text: string })[] => items.filter(i => i.kind === 'expense' || i.kind === 'income').map(i => {
  const d = i.data as { amount: number; note: string; category?: string; source?: string }, group = d.category ?? d.source ?? '';
  return { id: i.id, kind: i.kind as BookMatch['kind'], day: i.day ?? '', title: cap(d.note || group), amount: d.amount, text: foldText([d.note, group, i.day].join(' ')) as string };
}).reverse().sort((a, b) => b.day.localeCompare(a.day));
const plainLine = ({ id, kind, day, title, amount }: BookMatch): BookMatch => ({ id, kind, day, title, amount });
/** Tìm trong Sổ chi tiêu theo ghi chú, danh mục, nguồn thu hoặc ngày; gõ không dấu cũng được. Mới nhất trước. */
export function ledgerMatches(items: readonly LifeItem[], query: string, limit = 20): BookMatch[] {
  const q = foldText(query.trim());
  return q ? bookLines(items).filter(row => row.text.includes(q)).slice(0, limit).map(plainLine) : [];
}
/** Vài khoản ghi gần đây nhất, để mở lại nhanh ở bảng Tìm kiếm. */
export const ledgerRecent = (items: readonly LifeItem[], limit = 3): BookMatch[] => bookLines(items).slice(0, limit).map(plainLine);

/** Ghi một khoản đã chi vào một hũ của kỳ đang dùng. Danh mục đi theo khoản, để Sổ chi tiêu xếp đúng chỗ. */
export function addEnvelopeExpense(finance: Finance, entry: { title: string; amount: number; day: string; envelopeId: string; category: Expense['category'] }, id: string = uid(), at = Date.now()): Finance {
  const cycle = finance.budget?.cycles.find(c => c.id === finance.budget?.activeId && c.status === 'active');
  if (!cycle?.envelopes.some(e => e.id === entry.envelopeId)) throw new Error('Phần dành đã chọn không còn trong kỳ này. Chọn lại hoặc để trống.');
  if (finance.lines.length >= 200) throw new Error('Kỳ này đã đủ 200 khoản. Để trống “Phần dành của kỳ” để ghi vào Sổ chi tiêu.');
  const line: MoneyLine = { id, title: entry.title.trim().slice(0, 120) || entry.category, amount: String(entry.amount), day: entry.day, kind: 'expense', paid: true, note: entry.category, budget: { cycleId: cycle.id, envelopeId: entry.envelopeId } };
  return { ...finance, updatedAt: at, lines: [...finance.lines, line] };
}
