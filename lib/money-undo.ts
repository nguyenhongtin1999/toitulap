// Ví · Hoàn tác một lần sửa bảng tiền (số dư, khoản sắp thu, sắp chi, khoản dành, quỹ, chia tiền). Chỉ trả lại đúng phần lần sửa ấy đã đổi:
// việc người dùng làm sau đó ở phần khác vẫn còn nguyên.
import type { Finance } from './everyday';

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
type Row = { id: string };
const isRows = (v: unknown): v is Row[] => Array.isArray(v) && v.every(r => !!r && typeof (r as Row).id === 'string');
const isPlain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Trong danh sách: dòng vừa thêm thì bỏ đi, dòng vừa sửa thì trả lại như cũ, dòng vừa xoá thì đặt lại đúng chỗ cũ. */
function rowsBack(now: Row[], before: Row[], after: Row[]): Row[] {
  const old = new Map(before.map(r => [r.id, r])), next = new Map(after.map(r => [r.id, r]));
  const rows = now.flatMap(r => { const a = old.get(r.id), b = next.get(r.id); return a ? [same(a, b) ? r : a] : b ? [] : [r]; });
  before.forEach((r, i) => {
    if (next.has(r.id) || rows.some(x => x.id === r.id)) return;
    const above = before.slice(0, i).reverse().find(p => rows.some(x => x.id === p.id));
    rows.splice(above ? rows.findIndex(x => x.id === above.id) + 1 : 0, 0, r);
  });
  return rows;
}
function partBack(now: unknown, before: unknown, after: unknown): unknown {
  if (same(before, after)) return now;
  if (same(now, after)) return before;
  if (isRows(now) && isRows(before) && isRows(after)) return rowsBack(now, before, after);
  if (isPlain(now) && isPlain(before) && isPlain(after)) return fieldsBack(now, before, after);
  return before;
}
function fieldsBack(now: Record<string, unknown>, before: Record<string, unknown>, after: Record<string, unknown>, skip: readonly string[] = []): Record<string, unknown> {
  const next = { ...now };
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (skip.includes(key) || same(before[key], after[key])) continue;
    const value = partBack(now[key], before[key], after[key]);
    if (value === undefined) delete next[key]; else next[key] = value;
  }
  return next;
}
/** `now` là bảng tiền lúc bấm Hoàn tác, `before` và `after` là trước và sau lần sửa cần bỏ. Kế hoạch của kỳ (các hũ, lần chuyển) chỉ trả lại được khi chưa có thay đổi nào sau đó: có rồi thì trả về null. */
export function revertFinance(now: Finance, before: Finance, after: Finance): Finance | null {
  const next = fieldsBack(now as unknown as Record<string, unknown>, before as unknown as Record<string, unknown>, after as unknown as Record<string, unknown>, ['updatedAt', 'activity', 'budget']) as unknown as Finance;
  if (same(before.budget, after.budget)) return next;
  if (!same(now.budget, after.budget)) return null;
  // Số thứ tự và các lệnh đã chạy vẫn đi tới, để bảng đang mở ở nơi khác biết kế hoạch vừa đổi và một lệnh không chạy hai lần.
  if (before.budget) next.budget = { ...before.budget, revision: now.budget!.revision + 1, commands: now.budget!.commands }; else delete next.budget;
  return next;
}
/** Vì sao bảng tiền không lưu được: đã đủ số khoản thì nói đúng chỗ cần dọn, không đổ cho bộ nhớ của máy. */
export function whyNotSaved(next: Finance): string {
  if (next.lines.length > 200) return 'Ví giữ được 200 khoản, tính cả khoản đã xong. Xoá bớt khoản cũ ở Dòng tiền rồi thêm lại.';
  if (next.outing.lines.length > 80) return 'Dự tính đi chơi giữ được 80 khoản. Xoá bớt rồi thêm lại.';
  if (next.bill.lines.length > 100) return 'Một hóa đơn giữ được 100 món. Gộp bớt món rồi thêm lại.';
  return 'Chưa lưu được. Kiểm tra bộ nhớ của trình duyệt rồi thử lại.';
}
