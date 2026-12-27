'use client';
import { useEffect, useRef, useState } from 'react';
import { useLife } from './life-workspace';
import { useFinanceBack } from './use-money-changes';
import type { Notify } from './wallet-page-kit';
import { applyBudgetCommand } from '../lib/wallet-budget.mjs';
import { uid } from '../lib/everyday';

/** Chạy một lệnh trên kế hoạch sáu hũ và sổ quỹ. Lưu được thì gọi `done`, kèm việc làm khi người dùng bấm Hoàn tác để đưa vào thông báo. */
export function useBudgetCommands(notify: Notify) {
  const life = useLife(), finance = life.values.finance, undo = useFinanceBack(notify), [error, setError] = useState(''), busy = useRef(false), operation = useRef<string | null>(null);
  useEffect(() => { busy.current = false; }, [finance]);
  const reset = () => { setError(''); operation.current = null; };
  const run = (type: string, payload: Record<string, unknown>, done?: (back: () => void) => void, expectedRevision = finance.budget?.revision || 0) => {
    if (busy.current) return false;
    try {
      const id = operation.current || uid(); operation.current = id;
      const next = applyBudgetCommand(finance, { ...payload, type, id, at: Date.now(), expectedRevision });
      if (!life.set('finance', next)) { setError('Chưa lưu được. Phần đang nhập vẫn ở đây; thử lại hoặc tải bản nháp trước khi rời trang.'); return false; }
      busy.current = true; operation.current = null; setError(''); done?.(undo(finance, next));
      return true;
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Chưa lưu được. Phần đang nhập được giữ.'); return false; }
  };
  return { life, finance, error, setError, run, reset };
}
