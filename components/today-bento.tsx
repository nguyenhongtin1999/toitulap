'use client';
// Hôm nay theo mẫu đã duyệt ở Ví: đầu trang Bento, ba khối Bây giờ, Nhịp 24 giờ, Trước mắt có viền ngoài kiểu cũ.
// Bố cục mượn từ ScreenBench · Color Bento và Soft Wallet (MIT © 2026 ScreenBench). Chỉ trình bày dữ liệu đã lưu.
import type { CSSProperties } from 'react';
import { ArrowLeftRight, ArrowUpRight, CalendarDays, ChartNoAxesColumn, Clock3, ListTodo, RefreshCw, Settings2 } from 'lucide-react';
import type { DayAction } from './day-action-view';
import type { rhythmContext } from '../lib/day-rhythm.mjs';
import type { dueToday, rhythmBars } from '../lib/today-bento.mjs';

type Context = ReturnType<typeof rhythmContext>;
type Bars = ReturnType<typeof rhythmBars>;
type Due = ReturnType<typeof dueToday>;

export function TodayBentoTop({ context, preview, dateLabel, revision, bars, due, onRefresh, onSettings, onStats, onTasks, onCalendar, onPreview, onOpen }: {
  context: Context; preview: string | null; dateLabel: string; revision: number; bars: Bars; due: Due;
  onRefresh: () => void; onSettings: () => void; onStats: () => void; onTasks: () => void; onCalendar: () => void;
  onPreview: (phase: string | null) => void; onOpen: (action: DayAction) => void;
}) {
  const chosen = bars.bars.find(bar => bar.selected);
  const open = (row: Due['rows'][number]) => onOpen(row.kind === 'reminder'
    ? { id: 'today:' + row.id, kind: 'reminder', appId: 'calendar', recordId: row.recordId, title: row.title, label: 'Xem lịch hẹn', reason: '', source: 'Lịch' }
    : { id: 'today:' + row.id, kind: 'task', appId: 'tasks', recordId: row.recordId, title: row.title, label: 'Xem phần chuẩn bị', reason: row.note, source: 'Mốc bạn đã lưu' });

  return <div className="hb-top">
    <header className="hb-head">
      <div><h2>Hôm nay</h2><p>{dateLabel} · giờ Việt Nam</p></div>
      <div className="hb-tools" role="group" aria-label="Công cụ Hôm nay">
        <button type="button" className="hb-round" aria-label="Đổi gợi ý Hôm nay" onClick={onRefresh}><RefreshCw key={revision} size={19} data-turn={revision > 0 || undefined} /></button>
        <button type="button" className="hb-round" aria-label="Chỉnh giờ sinh hoạt" onClick={onSettings}><Settings2 size={19} /></button>
      </div>
    </header>

    <section className="hb-now" aria-label="Bây giờ">
      <span className="hb-eyebrow">{preview ? 'XEM THỬ · ' : 'BÂY GIỜ · '}{context.label.toUpperCase()}</span>
      <time className="hb-clock" dateTime={context.day + 'T' + context.time + ':00+07:00'}><strong key={context.time} className="mw-roll">{context.time}</strong></time>
      <span className="hb-chip" data-quiet={context.quiet || undefined}><Clock3 size={13} aria-hidden="true" />{preview ? 'Hiện tại ' + context.time : context.range}</span>
      <span className="hb-now-art" aria-hidden="true"><img src={context.quiet ? '/today-art/night-desk-v2.webp' : '/today-art/day-desk-v2.webp'} alt="" width={1254} height={1254} decoding="async" /></span>
      <p className="hb-line">{context.quiet ? 'Nhạc nhẹ, góc yên. Chọn một khoảng hợp mình.' : 'Ăn gì, nghỉ sao, làm gì cho tiện? Chọn theo ý mình.'}</p>
      <div className="hb-pair">
        <button type="button" onClick={onTasks}><ListTodo size={16} aria-hidden="true" />Việc</button>
        <span className="hb-pair-knot" aria-hidden="true"><ArrowLeftRight size={13} strokeWidth={2.6} /></span>
        <button type="button" onClick={onCalendar}><CalendarDays size={16} aria-hidden="true" />Lịch</button>
      </div>
      <div className="hb-facts">
        <span><small>Việc cho hôm nay</small><b>{due.tasks}</b></span>
        <span><small>Lời nhắc hôm nay</small><b>{due.reminders}</b></span>
        <button type="button" onClick={onStats}><ChartNoAxesColumn size={14} aria-hidden="true" />7 ngày</button>
      </div>
    </section>

    <section className="hb-rhythm" aria-label="Nhịp 24 giờ">
      <div className="hb-module-head"><h3>Nhịp 24 giờ</h3>{preview
        ? <button type="button" onClick={() => onPreview(null)}>Về khung hiện tại<ArrowUpRight size={13} aria-hidden="true" /></button>
        : <button type="button" onClick={onSettings}>Theo giờ sinh hoạt<ArrowUpRight size={13} aria-hidden="true" /></button>}</div>
      <div className="hb-bars" role="group" aria-label="Xem gợi ý theo khung giờ" data-flat={!bars.total || undefined}>
        {bars.bars.map((bar, i) => <button type="button" key={bar.id} className="hb-bar-col" aria-pressed={bar.selected} aria-label={`${bar.label}, từ ${bar.sample}${bar.count ? `, ${bar.count} lời nhắc` : ''}${bar.now ? ', khung hiện tại' : ''}`}
          onClick={() => onPreview(bar.id === bars.current ? null : bar.id)}>
          <span className="hb-bar" data-now={bar.now || undefined} data-selected={bar.selected || undefined} style={{ height: bar.height, ['--k' as string]: i } as CSSProperties}><i>{bar.sample}</i></span>
          <small>{bar.short}</small>
        </button>)}
      </div>
      <p className="hb-note">{chosen ? `${preview ? 'Đang xem thử' : 'Đang ở'} ${chosen.label.toLowerCase()} · ` : ''}{bars.total ? `${bars.total} lời nhắc hôm nay; cột cao hơn ở khung có lời nhắc.` : 'Chạm một khung để xem gợi ý cho giờ đó.'}</p>
    </section>

    <section className="hb-due" aria-label="Trước mắt">
      <div className="hb-module-head"><h3>Trước mắt</h3>{due.total > due.rows.length && <button type="button" onClick={onCalendar}>Xem cả {due.total} mốc<ArrowUpRight size={13} aria-hidden="true" /></button>}</div>
      {due.rows.length ? due.rows.map(row => <button type="button" key={row.id} className="hb-due-row" data-kind={row.kind} data-late={row.late || undefined} onClick={() => open(row)}>
        <span className="hb-due-day">{row.badge}</span>
        <span className="hb-due-title">{row.title}{row.note && <small>{row.note}</small>}</span>
        <ArrowUpRight size={16} aria-hidden="true" />
      </button>) : <div className="hb-due-empty"><img src="/today-art/keys-v1.webp" alt="" decoding="async" /><span><strong>Hôm nay chưa có mốc nào</strong><small>Lời nhắc và việc có ngày hôm nay sẽ xếp ở đây.</small></span></div>}
    </section>
  </div>;
}
