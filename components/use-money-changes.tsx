'use client';
// Ví · Lưu một nhóm thay đổi vào sổ tiền rồi nhớ cách hoàn tác. Dùng cho các trang ghi thẳng vào sổ (hóa đơn, nợ, tiết kiệm, tài sản, làm thêm, sự kiện…).
import { useState } from 'react';
import { DoneLine } from './wallet-page-kit';
import { useLifeSpace } from './use-life-space';
import type { LifeChange, LifeItem } from '../lib/life-spaces';

/** Muốn hoàn tác thì đặt lại đúng những gì có trước khi đổi. */
export function inverseOf(items: readonly LifeItem[], changes: readonly LifeChange[]): LifeChange[] {
  const before = new Map(items.map(item => [item.id, item]));
  return changes.map(change => { const prev = before.get(change.id); return prev ? { id: prev.id, kind: prev.kind, day: prev.day, data: prev.data } : { id: change.id, deleted: true as const }; });
}
/** `book`: trang cần đọc cả khoản ghi ở phần khác của Ví thì đưa useMoneyBook() vào. `apply` báo bằng dòng thông báo chung; `undoable` thì báo ngay trong trang bằng `done`, kèm nút Hoàn tác. */
export function useMoneyChanges(notify: (message: string) => void, book?: ReturnType<typeof useLifeSpace>) {
  const own = useLifeSpace('money'), money = book ?? own, [undo, setUndo] = useState<{ message: string; changes: LifeChange[] } | null>(null);
  const apply = (changes: LifeChange[], message: string, undoable = false) => {
    const inverse = inverseOf(money.items, changes), result = money.apply(changes);
    if (!result.ok) { notify(result.reason); return false; }
    if (undoable) setUndo({ message, changes: inverse }); else { setUndo(null); notify(message); }
    return true;
  };
  /** Lưu lặng lẽ cho việc nhỏ (đánh dấu một ô), chỉ lên tiếng khi không lưu được. */
  const quiet = (changes: LifeChange[]) => { const r = money.apply(changes); if (!r.ok) notify(r.reason); return r.ok; };
  const done = undo && <DoneLine text={undo.message} onUndo={() => { const r = money.apply(undo.changes); notify(r.ok ? 'Đã hoàn tác.' : r.reason); setUndo(null); }} />;
  return { money, apply, quiet, done };
}
