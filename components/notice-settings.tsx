'use client';
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Bell, ChevronLeft, ChevronRight, ListChecks, LockKeyhole, MessageCircle, Moon, type LucideIcon } from 'lucide-react';
import { NOTICE_BELL_MODES, NOTICE_LEVELS, NOTICE_LOCK_MODES, NOTICE_TYPES, noticeTypesOn, noticeTypesTotal, noticeWithLevel, noticeWithType, type noticeSettings } from '../lib/notifications.mjs';
import { COACH_NOTICE_OPTIONS } from '../lib/coach-more.mjs';
import { isPlayEdition } from '../lib/store-edition';

export type NoticeSettingsView = 'root' | 'types' | 'quiet' | 'lock' | 'bell' | 'coach';
type Settings = ReturnType<typeof noticeSettings>;
type Quiet = { from: string; to: string };

const TITLE: Record<NoticeSettingsView, string> = {
  root: 'Cài đặt thông báo', types: 'Từng loại thông báo', quiet: 'Giờ yên lặng', lock: 'Màn hình đã khoá', bell: 'Chấm trên chuông', coach: 'Thông báo của Cò Vàng',
};
const LOCK_NOTE: Record<string, string> = {
  hidden: 'Chỉ hiện số thông báo, không nói nguồn.',
  source: 'Ví dụ "Lịch: 2 thông báo". Tiêu đề chỉ hiện sau khi mở khoá.',
  full: 'Hiện tiêu đề và ghi chú ngay trên màn khoá.',
};
const BELL_NOTE: Record<string, string> = {
  all: 'Chuông có chấm khi còn thẻ chưa xem.',
  urgent: 'Chỉ thẻ trễ hoặc tới hạn hôm nay làm chuông có chấm; thẻ Nhắc nhẹ thì không.',
};

function Row({ Icon, tone, title, sub, value, onClick }: { Icon: LucideIcon; tone: string; title: string; sub?: string; value?: string; onClick: () => void }) {
  return <button type="button" className="notice-set-row" onClick={onClick}>
    <span className={`notification-symbol tone-${tone}`} aria-hidden="true"><Icon size={17} strokeWidth={2.1} /></span>
    <b>{title}{sub && <small>{sub}</small>}</b>{value && <em>{value}</em>}
    <ChevronRight size={18} className="notice-set-chev" aria-hidden="true" />
  </button>;
}
function Switch({ on, label, sub, onClick }: { on: boolean; label: string; sub?: string; onClick: () => void }) {
  return <button type="button" role="switch" aria-checked={on} className="notice-set-row" onClick={onClick}>
    <b>{label}{sub && <small>{sub}</small>}</b><span className="notice-switch" aria-hidden="true"><i /></span>
  </button>;
}
function Choice({ on, label, sub, onClick }: { on: boolean; label: string; sub: string; onClick: () => void }) {
  return <button type="button" role="radio" aria-checked={on} className="notice-set-row notice-choice" onClick={onClick}>
    <b>{label}<small>{sub}</small></b><span className="notice-radio" aria-hidden="true" />
  </button>;
}
const Section = ({ title, id, note, children }: { title?: string; id?: string; note?: string; children: ReactNode }) =>
  <section className="notice-set-sec" aria-labelledby={id}>{title && <h2 id={id}>{title}</h2>}{children}{note && <p className="notice-set-note">{note}</p>}</section>;

/** Màn Cài đặt thông báo (mẫu 2.8.C): ba mức có sẵn và các dòng mở trang con. Nằm trong khung trang Thông báo. */
export function NoticeSettings({ view, onView, onExit, settings, onSettings, quiet, onQuiet, coach, onCoach }: {
  view: NoticeSettingsView; onView: (view: NoticeSettingsView) => void; onExit: () => void;
  settings: Settings; onSettings: (next: Settings) => void;
  quiet: Quiet; onQuiet: (next: Quiet) => void;
  coach: Record<string, boolean>; onCoach: (next: Record<string, boolean>) => void;
}) {
  const heading = useRef<HTMLHeadingElement | null>(null), play = isPlayEdition();
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [view]);
  const back = () => view === 'root' ? onExit() : onView('root');
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => { if (event.key !== 'Escape') return; event.preventDefault(); back(); };
  const on = noticeTypesOn(settings, play), total = noticeTypesTotal(play);
  const quietOn = quiet.from !== quiet.to, coachOn = COACH_NOTICE_OPTIONS.filter(option => coach[option.id]).length;
  return <div className="notice-settings-view" onKeyDown={onKey}>
    <header className="notice-header">
      <div className="notice-heading">
        <button type="button" className="notice-back" onClick={back} aria-label={view === 'root' ? 'Quay lại Thông báo' : 'Quay lại Cài đặt thông báo'}><ChevronLeft size={22} strokeWidth={2.3} /></button>
        <h1 ref={heading} tabIndex={-1}>{TITLE[view]}</h1>
      </div>
    </header>
    <div className="notice-settings" role="region" aria-label={TITLE[view]} tabIndex={0}>
      {view === 'root' && <>
        <Section title="Mức thông báo" id="notice-level-title" note={settings.level === 'custom' ? `Bạn đang dùng cách tuỳ chỉnh riêng: ${on} trên ${total} loại đang bật.` : undefined}>
          <div className="notice-levels" role="radiogroup" aria-labelledby="notice-level-title">
            {(['full', 'balanced', 'minimal'] as const).map(level => <button key={level} type="button" role="radio" aria-checked={settings.level === level} className="notice-level" onClick={() => onSettings(noticeWithLevel(settings, level))}>
              <i aria-hidden="true" /><span><b>{NOTICE_LEVELS[level].label}</b><small>{NOTICE_LEVELS[level].note}</small></span>
            </button>)}
          </div>
        </Section>
        <Section note="Mọi thông báo chỉ hiện trong app.">
          <div className="notice-set-card">
            <Row Icon={ListChecks} tone="violet" title="Từng loại thông báo" sub={`${on} trên ${total} loại đang bật`} onClick={() => onView('types')} />
            <Row Icon={Moon} tone="violet" title="Giờ yên lặng" value={quietOn ? `${quiet.from} đến ${quiet.to}` : 'Đang tắt'} onClick={() => onView('quiet')} />
            <Row Icon={LockKeyhole} tone="ink" title="Màn hình đã khoá" value={NOTICE_LOCK_MODES[settings.lock as keyof typeof NOTICE_LOCK_MODES]} onClick={() => onView('lock')} />
            <Row Icon={Bell} tone="yellow" title="Chấm trên chuông" value={settings.bell === 'urgent' ? 'Thẻ gấp' : 'Mọi thẻ'} onClick={() => onView('bell')} />
            <Row Icon={MessageCircle} tone="yellow" title="Thông báo của Cò Vàng" value={coachOn ? `${coachOn} đang bật` : 'Đang tắt'} onClick={() => onView('coach')} />
          </div>
        </Section>
      </>}
      {view === 'types' && <Section note={`Đang bật ${on} trên ${total} loại. Đổi ở đây mà không khớp mức có sẵn thì chuyển sang tuỳ chỉnh riêng.`}>
        <div className="notice-set-card">
          {NOTICE_TYPES.filter(type => !(play && type.play === false)).map(type => <Switch key={type.key} on={settings.categories[type.key] === true} label={type.label}
            onClick={() => onSettings(noticeWithType(settings, type.key, !settings.categories[type.key]))} />)}
        </div>
      </Section>}
      {view === 'quiet' && <Section note="Dùng chung với giờ yên lặng trong Lịch.">
        <div className="notice-set-card">
          <Switch on={quietOn} label="Bật giờ yên lặng" sub="Chuông không có chấm, không báo khi tới giờ" onClick={() => onQuiet(quietOn ? { from: quiet.from, to: quiet.from } : { from: '22:00', to: '08:00' })} />
          {quietOn && <div className="notice-set-times">
            <label>Từ<input type="time" value={quiet.from} onChange={event => event.target.value && onQuiet({ ...quiet, from: event.target.value })} /></label>
            <label>Đến<input type="time" value={quiet.to} onChange={event => event.target.value && onQuiet({ ...quiet, to: event.target.value })} /></label>
          </div>}
        </div>
      </Section>}
      {view === 'lock' && <Section>
        <div className="notice-set-card" role="radiogroup" aria-label="Màn hình đã khoá hiện gì">
          {(Object.keys(NOTICE_LOCK_MODES) as (keyof typeof NOTICE_LOCK_MODES)[]).map(mode => <Choice key={mode} on={settings.lock === mode} label={NOTICE_LOCK_MODES[mode]} sub={LOCK_NOTE[mode]} onClick={() => onSettings({ ...settings, lock: mode })} />)}
        </div>
      </Section>}
      {view === 'bell' && <Section>
        <div className="notice-set-card" role="radiogroup" aria-label="Khi nào chuông có chấm">
          {(Object.keys(NOTICE_BELL_MODES) as (keyof typeof NOTICE_BELL_MODES)[]).map(mode => <Choice key={mode} on={settings.bell === mode} label={NOTICE_BELL_MODES[mode]} sub={BELL_NOTE[mode]} onClick={() => onSettings({ ...settings, bell: mode })} />)}
        </div>
      </Section>}
      {view === 'coach' && <Section note="Cũng chỉnh được trong Trợ lý Cò Vàng.">
        <div className="notice-set-card">
          {COACH_NOTICE_OPTIONS.map(option => <Switch key={option.id} on={coach[option.id] === true} label={option.title} sub={option.note} onClick={() => onCoach({ ...coach, [option.id]: !coach[option.id] })} />)}
        </div>
      </Section>}
    </div>
  </div>;
}
