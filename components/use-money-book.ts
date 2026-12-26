'use client';
import { useMemo } from 'react';
import { useLife } from './life-workspace';
import { useLifeSpace } from './use-life-space';
import { monthOf, monthSummary } from '../lib/ledger';
import { moneyBook } from '../lib/money-book';

// Sổ chi tiêu đọc chung với các khoản đã chi, đã thu ghi ở phần khác của Ví (lib/money-book.ts), để trang nào cũng ra
// cùng một con số. `items` để xem và cộng; muốn sửa, xoá hay học cách ghi của người dùng thì lấy `own`.
export function useMoneyBook() {
  const space = useLifeSpace('money'), life = useLife(), finance = life.ready ? life.values.finance : null;
  const items = useMemo(() => moneyBook(space.items, finance), [space.items, finance]);
  return { ...space, items, own: space.items, ready: space.ready && life.ready };
}
/** Đã chi bao nhiêu trong tháng của `today`, tính cả khoản ghi ở phần khác của Ví. Chỉ trả về con số, cho nơi vừa ghi vào kho riêng vừa cần nhắc tổng tháng. */
export function useMonthSpent(today: string) {
  const { items } = useMoneyBook();
  return useMemo(() => monthSummary(items, monthOf(today), today).spent, [items, today]);
}
