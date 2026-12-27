'use client';
// Ví · Lưu một nhóm thay đổi vào sổ tiền rồi nhớ cách hoàn tác. Dùng cho các trang ghi thẳng vào sổ (hóa đơn, nợ, tiết kiệm, tài sản, làm thêm, sự kiện…).
// `finance` (số dư, khoản sắp thu, sắp chi, khoản dành, quỹ, chia tiền) là bảng riêng, hoàn tác bằng useFinanceBack().
import { useState } from 'react';
import { DoneLine, type Notify } from './wallet-page-kit';
import { useLife } from './life-workspace';
import { useLifeSpace } from './use-life-space';
import { revertFinance } from '../lib/money-undo';
import type { Finance } from '../lib/everyday';
import type { LifeChange, LifeItem } from '../lib/life-spaces';

/** Cách bỏ một lần sửa bảng tiền: đưa bản trước và bản vừa lưu, nhận về việc làm khi bấm Hoàn tác. Việc làm sau đó ở phần khác không bị mất. */
export function useFinanceBack(notify: Notify) {
  const life = useLife();
  return (before: Finance, after: Finance, then?: () => void) => () => {
    let late = false;
    const ok = life.set('finance', now => { const next = revertFinance(now, before, after); late = !next; return next && { ...next, updatedAt: Date.now() }; });
    if (ok || late) then?.();
    notify(ok ? 'Đã hoàn tác.' : late ? 'Kế hoạch vừa đổi thêm lần nữa nên chưa hoàn tác được. Chạm vào khoản để sửa lại.' : 'Chưa hoàn tác được. Thử lại nhé.');
  };
}

/** Muốn hoàn tác thì đặt lại đúng những gì có trước khi đổi. */
export function inverseOf(items: readonly LifeItem[], changes: readonly LifeChange[]): LifeChange[] {
  const before = new Map(items.map(item => [item.id, item]));
  return changes.map(change => { const prev = before.get(change.id); return prev ? { id: prev.id, kind: prev.kind, day: prev.day, data: prev.data } : { id: change.id, deleted: true as const }; });
}
/** `book`: trang cần đọc cả khoản ghi ở phần khác của Ví thì đưa useMoneyBook() vào. Lưu gì cũng hoàn tác được: `apply` báo bằng thông báo chung kèm nút Hoàn tác;
    `undoable` thì báo ngay trong trang bằng `done` (dòng ấy khuất tầm nhìn thì tự chuyển sang thông báo chung). */
export function useMoneyChanges(notify: Notify, book?: ReturnType<typeof useLifeSpace>) {
  const own = useLifeSpace('money'), money = book ?? own, [undo, setUndo] = useState<{ message: string; back: () => void; /** Mỗi lần làm một số, để lời báo giống nhau vẫn được báo lại. */ turn: number } | null>(null);
  const apply = (changes: LifeChange[], message: string, undoable = false) => {
    const inverse = inverseOf(money.items, changes), result = money.apply(changes);
    if (!result.ok) { notify(result.reason); return false; }
    const back = () => { const r = money.apply(inverse); setUndo(null); notify(r.ok ? 'Đã hoàn tác.' : r.reason); };
    if (undoable) setUndo(old => ({ message, back, turn: (old?.turn ?? 0) + 1 })); else { setUndo(null); notify(message, back); }
    return true;
  };
  /** Lưu lặng lẽ cho việc nhỏ (đánh dấu một ô), chỉ lên tiếng khi không lưu được. */
  const quiet = (changes: LifeChange[]) => { const r = money.apply(changes); if (!r.ok) notify(r.reason); return r.ok; };
  const done = undo && <DoneLine key={undo.turn} text={undo.message} onUndo={undo.back} notify={notify} />;
  return { money, apply, quiet, done };
}
