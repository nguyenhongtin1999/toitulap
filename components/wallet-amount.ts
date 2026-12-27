'use client';
// Ví · Cách gõ một số tiền, dùng cho số trên cuống vé và các dòng tiền phụ (wallet-ticket.tsx). Phần tính ở lib/wallet-panel.ts.
import { useId, useLayoutEffect, useRef, useState, type ChangeEvent } from 'react';
import { editAmount, groupDigits } from '../lib/wallet-panel';
import { amountOf } from '../lib/ledger';

/** Tự chấm hàng nghìn, nhận cả “35k”, “1tr2”; con trỏ đứng đúng chỗ khi sửa giữa số. `input` là phần gắn thẳng vào thẻ input. */
export function useAmountField({ value, onChange, max, digits }: { value: string; onChange: (value: string) => void; max?: number; digits?: number }) {
  const id = useId(), field = useRef<HTMLInputElement>(null), caret = useRef<number | null>(null);
  const plain = /^\d*$/.test(value), shown = plain ? groupDigits(value) : value, amount = plain ? (value === '' ? null : Number(value)) : amountOf(value), over = max !== undefined && amount !== null && amount > max;
  // Chấm lại hàng nghìn làm chuỗi dài ra hoặc ngắn đi: đặt con trỏ về đúng sau chữ số vừa gõ.
  useLayoutEffect(() => {
    const el = field.current, after = caret.current; caret.current = null;
    if (!el || after === null || document.activeElement !== el) return;
    let at = el.value.length;
    for (let left = after; left > 0 && at > 0; at--) if (/\d/.test(el.value[at - 1]!)) left--;
    el.setSelectionRange(at, at);
  });
  const type = (raw: string, at: number) => { const next = editAmount(value, raw, at, digits); caret.current = /^\d*$/.test(next.value) ? next.after : null; onChange(next.value); };
  const input = {
    ref: field, id, type: 'text', inputMode: 'numeric', autoComplete: 'off', value: shown, 'aria-invalid': over || undefined,
    onChange: (e: ChangeEvent<HTMLInputElement>) => type(e.target.value, e.target.selectionStart ?? e.target.value.length), onBlur: () => { if (!plain && amount !== null) onChange(String(amount)); },
  } as const;
  return { id, field, plain, shown, amount, over, input };
}

/** Ô tiền cho nơi lưu bằng số (kế hoạch theo kỳ): trống là chưa biết, khác với 0 đồng. Đang gõ “35k” thì giữ nguyên chữ cho tới khi rời ô. */
export function useMoneyText(value: number | null, onChange: (value: number | null) => void) {
  const [typing, setTyping] = useState<string | null>(null);
  const set = (next: string) => { const digits = /^\d*$/.test(next); setTyping(digits ? null : next); onChange(digits ? (next === '' ? null : Number(next)) : amountOf(next)); };
  return [typing !== null && amountOf(typing) === value ? typing : value === null ? '' : String(value), set] as const;
}
/** Ô tiền gõ thẳng trên trang (tổng hóa đơn, giảm giá, phí): nơi lưu chỉ nhận chữ số, nên “860k”, “1tr2” đang gõ dở được giữ ở đây và số đã đọc được thì lưu ngay. */
export function useDigitsText(value: string, onChange: (value: string) => void) {
  const [typing, setTyping] = useState<string | null>(null);
  const set = (next: string) => { const digits = /^\d*$/.test(next); setTyping(digits ? null : next); onChange(digits ? next : String(amountOf(next) ?? '')); };
  // Nơi khác vừa đổi số (bấm “Xem món khác”, “Hoàn tác”) thì chữ đang gõ dở không còn đúng nữa, hiện số mới.
  return [typing !== null && String(amountOf(typing) ?? '') === value ? typing : value, set] as const;
}
