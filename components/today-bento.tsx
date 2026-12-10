'use client';
// Hôm nay theo mẫu Bento Sống đã chọn ở đợt thiết kế (ScreenBench · Color Bento và Soft Wallet, MIT © 2026 ScreenBench):
// lời chào, dải 7 ngày, khối Đang diễn ra, lưới Hôm nay cần, lời nhắc kế tiếp. Chỉ trình bày và ghi những gì người dùng chọn.
import { useMemo, useState, type CSSProperties } from 'react';
import { BellRing, CalendarClock, Droplets, RefreshCw, Repeat, Search, Settings2, Sun, WalletCards } from 'lucide-react';
import { useAccount } from './account-provider';
import { AvatarPhoto } from './avatar-photo';
import { useLife } from './life-workspace';
import { useLifeSpace } from './use-life-space';
import { useMealWater } from './wellness-panel';
import type { DayAction } from './day-action-view';
import { appStorage } from '../lib/app-storage';
import { habitViews } from '../lib/habits';
import { waterOn } from '../lib/wellness';
import { shortMoney } from '../lib/wallet-widget';
import { walletInsights } from '../lib/wallet-os.mjs';
import { readAmount } from '../lib/everyday-math.mjs';
import { todayTasks } from '../lib/workspace-view.mjs';
import type { rhythmContext } from '../lib/day-rhythm.mjs';
import type { PersonalTask } from '../lib/task-board';
import { nextReminder, nowPhase, todayNeeds, weekStrip } from '../lib/today-bento.mjs';

type Context = ReturnType<typeof rhythmContext>;
const dm = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const ml = (n: number) => n.toLocaleString('vi-VN');
const money = (n: number) => shortMoney(n) + (Math.abs(n) >= 1_000_000 ? ' tr' : Math.abs(n) >= 1_000 ? '' : ' đ');
const greeting = (phase: string) => ['early', 'morning'].includes(phase) ? 'Chào buổi sáng' : phase === 'noon' ? 'Chào buổi trưa' : ['afternoon', 'homeward'].includes(phase) ? 'Chào buổi chiều' : phase === 'evening' ? 'Chào buổi tối' : 'Khuya rồi';
const plusDays = (day: string, n: number) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

function profileName(fallback: string): string {
  try { const profile = JSON.parse(appStorage.getItem('ttl-os-user-profile') || 'null'); if (typeof profile?.name === 'string' && profile.name.trim()) return profile.name.trim().slice(0, 60); } catch { /* Không đọc được hồ sơ thì chào không kèm tên. */ }
  return fallback;
}

export function TodayBentoTop({ context, preview, revision, items, now, onRefresh, onSearch, onSettings, onProfile, onTasks, onHabits, onWallet, onWater, onDay, onOpen, notify }: {
  context: Context; preview: string | null; revision: number; items: PersonalTask[]; now: Date;
  onRefresh: () => void; onSearch?: () => void; onSettings: () => void; onProfile?: () => void; onTasks: () => void; onHabits: () => void;
  onWallet: () => void; onWater: () => void; onDay: (day: string) => void; onOpen: (action: DayAction) => void; notify: (message: string) => void;
}) {
  const life = useLife(), account = useAccount(), habits = useLifeSpace('habits'), water = useMealWater();
  const [saving, setSaving] = useState(false);
  const today = context.day, diary = life.values.diary, reminders = life.conflicts.diary ? [] : diary.reminders;
  const habitList = useMemo(() => habits.ready ? habitViews(habits.items, today) : [], [habits.ready, habits.items, today]);
  const waterMl = water.ready ? waterOn(water.rows, today) : 0;
  const needs = todayNeeds({ habits: habitList, items, today, waterMl, waterGoal: water.ready && water.goalSet ? water.goal : null });
  const week = weekStrip(reminders, today), phase = nowPhase(context, preview), next = nextReminder(reminders, now.getTime());
  const pendingTasks = todayTasks(items, today) as PersonalTask[];
  const wallet = life.conflicts.finance ? null : walletInsights(life.values.finance, today);
  const bill = wallet?.pending.find((line: { kind: string; day: string }) => line.kind !== 'income' && line.day >= today && line.day <= plusDays(today, 3)) as { title: string; day: string; amount: string } | undefined;
  const billAmount = bill ? readAmount(bill.amount) : null;
  const name = profileName(account.isMember ? account.session.account?.name?.trim() || '' : '');
  const initials = name.split(/\s+/).filter(Boolean).slice(-2).map(word => word[0]).join('').toLocaleUpperCase('vi-VN');
  const longDate = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Ho_Chi_Minh' }).format(now);
  const firstHabit = habitList.find(view => !view.doneToday);

  const drink = () => { if (!water.ready || saving) return; setSaving(true); const ok = !!water.add(today, 250); setSaving(false); if (!ok) notify('Chưa lưu được nước uống.'); };
  const acknowledge = () => {
    if (!next || life.conflicts.diary || !life.ready) return;
    const ok = life.set('diary', { ...diary, reminders: diary.reminders.map(row => row.id === next.id ? { ...row, ack: next.occurrence } : row), updatedAt: Date.now() });
    notify(ok ? 'Đã đánh dấu đã xem lời nhắc.' : 'Chưa lưu được. Mở Lịch để thử lại.');
  };
  const openReminder = () => next && onOpen({ id: 'today:reminder:' + next.id + ':' + next.occurrence, kind: 'reminder', appId: 'calendar', recordId: next.id, title: next.title, label: 'Xem lịch hẹn', reason: '', source: 'Lịch' });

  return <div className="hb-top">
    <header className="hb-head">
      <button type="button" className="hb-avatar" aria-label="Mở hồ sơ của bạn" onClick={onProfile} disabled={!onProfile}><AvatarPhoto src={account.appearance.avatar}>{initials || <Sun size={20} aria-hidden="true" />}</AvatarPhoto></button>
      <div><h2>{greeting(context.clockPhase)}{name ? ', ' + name : ''}</h2><p>{longDate.charAt(0).toLocaleUpperCase('vi-VN') + longDate.slice(1)}</p></div>
      {onSearch
        ? <button type="button" className="hb-round" aria-label="Tìm kiếm" onClick={onSearch}><Search size={20} /></button>
        : <button type="button" className="hb-round" aria-label="Chỉnh giờ sinh hoạt" onClick={onSettings}><Settings2 size={20} /></button>}
    </header>

    <div className="hb-week" role="group" aria-label="Tuần này">
      {week.map(cell => <button type="button" key={cell.day} aria-current={cell.today ? 'date' : undefined} aria-label={`${cell.label}, ${dm(cell.day)}${cell.marks ? `, ${cell.marks} lời nhắc` : ''}. Mở Lịch`} onClick={() => onDay(cell.day)}>
        <small>{cell.label}</small><b>{cell.number}</b>{cell.marks > 0 && <i aria-hidden="true" />}
      </button>)}
    </div>

    <section className="hb-now" aria-label="Đang diễn ra" data-quiet={context.quiet || undefined}>
      <span className="hb-tag">{phase.preview ? 'XEM THỬ' : 'ĐANG DIỄN RA'}</span>
      <h3>{phase.title}</h3>
      <p>{phase.detail}</p>
      {phase.progress !== null && <span className="hb-progress" role="progressbar" aria-label={'Đã qua của ' + phase.title.toLowerCase()} aria-valuemin={0} aria-valuemax={100} aria-valuenow={phase.progress}><i style={{ width: phase.progress + '%' } as CSSProperties} /></span>}
      <button type="button" className="hb-swap" onClick={onRefresh} aria-label="Đổi gợi ý trong khung này"><RefreshCw key={revision} size={14} data-turn={revision > 0 || undefined} />Đổi gợi ý</button>
      <span className="hb-now-art" aria-hidden="true"><img src={context.quiet ? '/today-art/night-desk-v2.webp' : '/today-art/day-desk-v2.webp'} alt="" width={1254} height={1254} decoding="async" /></span>
    </section>

    <div className="hb-needs-head"><h3>Hôm nay cần</h3>{needs.total > 0 && <span>{needs.done}/{needs.total} xong</span>}</div>
    <div className="hb-grid">
      <article className="hb-tile hb-water">
        <button type="button" className="hb-tile-open" onClick={onWater}><span className="hb-tile-label"><Droplets size={15} aria-hidden="true" />Nước</span><strong>{ml(waterMl)}<small> / {ml(water.goal)} ml</small></strong></button>
        <button type="button" className="hb-tile-action" onClick={drink} disabled={!water.ready || saving}>+ 250 ml</button>
      </article>
      <button type="button" className="hb-tile hb-habit" onClick={onHabits}>
        <span className="hb-tile-label"><Repeat size={15} aria-hidden="true" />Thói quen</span>
        {habitList.length ? <strong>{habitList.filter(view => view.doneToday).length}<small> / {habitList.length} xong</small></strong> : <strong className="hb-quiet-value">Chưa có</strong>}
        <small className="hb-tile-foot">{!habitList.length ? 'Tạo thói quen đầu tiên' : firstHabit ? 'Còn: ' + firstHabit.habit.name : 'Đã đủ hôm nay'}</small>
      </button>
      <button type="button" className="hb-tile hb-money" onClick={onWallet}>
        <span className="hb-tile-label"><WalletCards size={15} aria-hidden="true" />Tiền thực có</span>
        {wallet?.budget.balance !== null && wallet?.budget.balance !== undefined ? <strong>{wallet.budget.balance.toLocaleString('vi-VN')} đ</strong> : <strong className="hb-quiet-value">Chưa nhập</strong>}
        <small className="hb-tile-foot">{bill ? `${bill.title || 'Khoản chưa đặt tên'}${billAmount !== null ? ' ' + money(billAmount) : ''} · hạn ${dm(bill.day)}` : wallet?.budget.balance === null ? 'Nhập ở Ví để theo dõi' : 'Không có khoản tới hạn trong 3 ngày'}</small>
      </button>
      <button type="button" className="hb-tile hb-tasks" onClick={onTasks}>
        <span className="hb-tile-label"><CalendarClock size={15} aria-hidden="true" />Việc cần làm</span>
        <strong>{pendingTasks.length} việc</strong>
        <small className="hb-tile-foot">{pendingTasks[0]?.text || (needs.finished ? `Đã xong ${needs.finished} việc hôm nay` : 'Chưa chọn việc cho hôm nay')}</small>
      </button>
    </div>

    {next && <div className="hb-remind">
      <button type="button" className="hb-remind-open" onClick={openReminder}>
        <span className="hb-remind-icon" aria-hidden="true"><BellRing size={19} /></span>
        <span><strong>{next.title}</strong><small>{next.time} · {next.past ? 'đã tới giờ' : 'lời nhắc hôm nay'}</small></span>
      </button>
      <button type="button" className="hb-done" onClick={acknowledge} aria-label={'Đánh dấu đã xem: ' + next.title}>Xong</button>
    </div>}
  </div>;
}
