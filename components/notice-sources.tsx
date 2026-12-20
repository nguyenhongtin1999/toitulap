'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useLife } from './life-workspace';
import { useQuickBooks } from './quick-view-sources';
import { quickSummary, type QuickAlert } from '../lib/quick-summary';
import type { PersonalTask } from '../lib/task-board';

/**
 * Trang Thông báo dùng chung bộ "Cần để ý" với Xem nhanh: đọc cùng các kho (Ví, Giấy tờ, Sức khoẻ, Thú cưng…)
 * rồi báo danh sách mốc tới hạn lên trang chính. Không vẽ gì. Chỉ báo lại khi danh sách thật sự đổi.
 */
export function NoticeSources({ today, items, now, onAlerts }: { today: string; items: PersonalTask[]; now: number; onAlerts: (alerts: QuickAlert[] | null) => void }) {
  const life = useLife();
  const quick = useQuickBooks(today);
  const alerts = useMemo(() => quick.ready && life.ready
    ? quickSummary(life.values, items, now, { books: quick.books, play: quick.play, hasFixes: quick.hasFixes, follows: quick.follows }).alerts
    : null, [quick, life.ready, life.values, items, now]);
  const sent = useRef('');
  useEffect(() => {
    const key = alerts ? JSON.stringify(alerts) : 'null';
    if (key === sent.current) return;
    sent.current = key;
    onAlerts(alerts);
  }, [alerts, onAlerts]);
  return null;
}
