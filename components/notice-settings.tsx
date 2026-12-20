'use client';
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Bell, ChevronLeft, Inbox, MessageCircle, Moon, type LucideIcon } from 'lucide-react';
import { NOTICE_BELL_MODES, NOTICE_LOCK_MODES, NOTICE_TYPES, noticeWithType, type noticeSettings } from '../lib/notifications.mjs';
import { COACH_NOTICE_OPTIONS } from '../lib/coach-more.mjs';
import { isPlayEdition } from '../lib/store-edition';

type Settings = ReturnType<typeof noticeSettings>;
type Quiet = { from: string; to: string };
/** Hình và màu của ứng dụng gửi một loại thông báo, giống trên thẻ thông báo. */
export type NoticeAppLook = { Icon: LucideIcon; tone: string };

const LOCK_NOTE: Record<string, string> = {
  hidden: 'Ẩn hết: chỉ hiện số thông báo, không nói nguồn.',
  source: 'Chỉ nguồn: "Lịch: 2 thông báo". Tiêu đề chỉ hiện sau khi mở khoá.',
  full: 'Đầy đủ: hiện tiêu đề và ghi chú ngay trên màn khoá.',
};
// Chữ của ba dòng Cò Vàng theo mẫu 2.8.A (bảng Cò Vàng trong Trợ lý vẫn dùng chữ đầy đủ của nó).
const COACH_ROW: Record<string, [string, string]> = {
  morning: ['Gợi ý buổi sáng', '7:00 mỗi ngày'],
  unfinished: ['Nhắc việc còn dở', '20:30, chỉ khi còn việc hẹn hôm nay'],
  pinned: ['Xem lại cuộc đã ghim', 'Chủ nhật 9:00'],
};
// Khay riêng và nhắc hỏi thăm đến từ cùng ứng dụng với loại khác (Việc, Liên lạc) nên có hình riêng cho dễ phân biệt.
const OWN_ICON: Partial<Record<string, LucideIcon>> = { tray: Inbox, checkin: MessageCircle };

function Switch({ on, label, sub, look, onClick }: { on: boolean; label: string; sub?: string; look?: NoticeAppLook; onClick: () => void }) {
  const Icon = look?.Icon;
  return <button type="button" role="switch" aria-checked={on} className="notice-set-row" onClick={onClick}>
    {Icon && <span className={`notification-symbol tone-${look.tone} notice-set-tile`} aria-hidden="true"><Icon size={17} strokeWidth={2.1} /></span>}
    <b>{label}{sub && <small>{sub}</small>}</b><span className="notice-switch" aria-hidden="true"><i /></span>
  </button>;
}
/** Nút chọn một trong vài kiểu. Mũi tên trái phải đổi lựa chọn như nhóm nút chọn của hệ thống. */
function Segmented<K extends string>({ label, options, value, onChange }: { label: string; options: Record<K, string>; value: string; onChange: (next: K) => void }) {
  const keys = Object.keys(options) as K[];
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = keys[(Math.max(0, keys.indexOf(value as K)) + step + keys.length) % keys.length];
    onChange(next);
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-key="${next}"]`)?.focus();
  };
  return <div className="notice-seg" role="radiogroup" aria-label={label} onKeyDown={move}>
    {keys.map(key => <button key={key} type="button" role="radio" data-key={key} aria-checked={value === key} tabIndex={value === key ? 0 : -1} onClick={() => onChange(key)}>{options[key]}</button>)}
  </div>;
}
const Section = ({ title, id, note, children }: { title: string; id: string; note?: string; children: ReactNode }) =>
  <section className="notice-set-sec" aria-labelledby={id}><h2 id={id}>{title}</h2>{children}{note && <p className="notice-set-note">{note}</p>}</section>;

/** Màn Cài đặt thông báo (mẫu 2.8.A): một trang danh sách công tắc chia theo mục. Nằm trong khung trang Thông báo. */
export function NoticeSettings({ onExit, settings, onSettings, quiet, onQuiet, coach, onCoach, appLook }: {
  onExit: () => void;
  settings: Settings; onSettings: (next: Settings) => void;
  quiet: Quiet; onQuiet: (next: Quiet) => void;
  coach: Record<string, boolean>; onCoach: (next: Record<string, boolean>) => void;
  appLook: (app: string) => NoticeAppLook | undefined;
}) {
  const heading = useRef<HTMLHeadingElement | null>(null), play = isPlayEdition();
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => { if (event.key !== 'Escape') return; event.preventDefault(); onExit(); };
  const look = (type: { key: string; app: string }): NoticeAppLook => {
    const app = appLook(type.app);
    return { Icon: OWN_ICON[type.key] ?? app?.Icon ?? Bell, tone: app?.tone ?? 'blue' };
  };
  const quietOn = quiet.from !== quiet.to;
  return <div className="notice-settings-view" onKeyDown={onKey}>
    <header className="notice-header">
      <div className="notice-heading">
        <button type="button" className="notice-back" onClick={onExit} aria-label="Quay lại Thông báo"><ChevronLeft size={22} strokeWidth={2.3} /></button>
        <h1 ref={heading} tabIndex={-1}>Cài đặt thông báo</h1>
      </div>
    </header>
    <div className="notice-settings" role="region" aria-label="Cài đặt thông báo" tabIndex={0}>
      <Section title="Loại thông báo" id="notice-types-title" note="Thẻ cần ôn, Ký ức và nhắc hỏi thăm tắt sẵn. Mọi thông báo chỉ hiện trong app.">
        <div className="notice-set-card">
          {NOTICE_TYPES.filter(type => !(play && type.play === false)).map(type => <Switch key={type.key} on={settings.categories[type.key] === true} label={type.label} look={look(type)}
            onClick={() => onSettings(noticeWithType(settings, type.key, !settings.categories[type.key]))} />)}
        </div>
      </Section>
      <Section title="Giờ yên lặng" id="notice-quiet-title">
        <div className="notice-set-card">
          <Switch on={quietOn} label={quietOn ? `Từ ${quiet.from} đến ${quiet.to}` : 'Bật giờ yên lặng'} sub="Chuông không có chấm, không báo khi tới giờ" look={{ Icon: Moon, tone: 'violet' }}
            onClick={() => onQuiet(quietOn ? { from: quiet.from, to: quiet.from } : { from: '22:00', to: '08:00' })} />
          {quietOn && <div className="notice-set-times">
            <label>Từ<input type="time" value={quiet.from} onChange={event => event.target.value && onQuiet({ ...quiet, from: event.target.value })} /></label>
            <label>Đến<input type="time" value={quiet.to} onChange={event => event.target.value && onQuiet({ ...quiet, to: event.target.value })} /></label>
          </div>}
        </div>
      </Section>
      <Section title="Màn hình đã khoá" id="notice-lock-title" note={LOCK_NOTE[settings.lock]}>
        <div className="notice-set-card notice-set-pad">
          <Segmented label="Màn hình đã khoá hiện gì" options={NOTICE_LOCK_MODES} value={settings.lock} onChange={lock => onSettings({ ...settings, lock })} />
        </div>
      </Section>
      <Section title="Chấm trên chuông" id="notice-bell-title">
        <div className="notice-set-card notice-set-pad">
          <Segmented label="Khi nào chuông có chấm" options={NOTICE_BELL_MODES} value={settings.bell} onChange={bell => onSettings({ ...settings, bell })} />
        </div>
      </Section>
      <Section title="Cò Vàng" id="notice-coach-title">
        <div className="notice-set-card">
          {COACH_NOTICE_OPTIONS.map(option => <Switch key={option.id} on={coach[option.id] === true} label={COACH_ROW[option.id]?.[0] ?? option.title} sub={COACH_ROW[option.id]?.[1] ?? option.note} onClick={() => onCoach({ ...coach, [option.id]: !coach[option.id] })} />)}
        </div>
      </Section>
    </div>
  </div>;
}
