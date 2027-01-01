'use client';
// Hai phần còn lại của trang Thói quen: Cai thói quen và Màn hình. Khung, thẻ đầu trang và bảng dùng chung ở habit-parts.tsx,
// kiểu dáng ở app/habit-bento.css (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Check, ChevronRight, Pencil, Plus, Trash2, X } from 'lucide-react';
import { HabitArticlePanel, HabitHead, HabitHero, HabitPanel, HabitSyncPanel, HabitTile, HeroPicture } from './habit-parts';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import type { HabitTone, LifeChange } from '../lib/life-spaces';
import { QUIT_IDEAS, deleteQuit, hoursText, limitChange, parseMinutes, quitChange, quitLogChange, quitViews, screenChange, screenWeek } from '../lib/quit';
import { addDays } from '../lib/health-records';
import { dayKey, WEEKDAY_SHORT } from '../lib/habits';
import { quitArt } from '../lib/habit-art';
import { quitDays, shortDay, weekdayIndex } from '../lib/habit-bento';
import { ArticleLink } from './life-article';

const vnd = (n: number) => n.toLocaleString('vi-VN') + ' đ';
const amount = (text: string) => text.trim() ? Number(text.replace(/\D/g, '')) : 0;
const QUIT_TONES: readonly HabitTone[] = ['coral', 'violet', 'blue', 'yellow', 'mint'];
const quitTone = (i: number) => QUIT_TONES[i % QUIT_TONES.length]!;
const order = (i: number) => ({ ['--i' as string]: i }) as CSSProperties;
type QuitView = ReturnType<typeof quitViews>[number];
type QuitForm = { id: string | null; name: string; cost: string; startDate: string; note: string; archived: boolean; error: string };
type SlipForm = { quitId: string; name: string; note: string };

function useQuit(notify: (message: string) => void) {
  const space = useLifeSpace('quit');
  const apply = (changes: LifeChange[], done: string) => { const r = space.apply(changes); notify(r.ok ? done : r.reason); return r.ok; };
  return { space, apply };
}
const SYNC = { what: 'cai thói quen và giờ màn hình', stored: 'Thói quen đang cai, cơn thèm, lần trượt, số phút dùng điện thoại và giới hạn' };

/** 14 ngày gần đây của một việc đang cai: ô màu là ngày không trượt, ô đen có dấu x là ngày trượt. */
function QuitStrip({ view, today }: { view: QuitView; today: string }) {
  const days = quitDays(view.habit.startDate, new Set(view.slipDays), today), slips = days.filter(day => day.state === 'slip').length;
  return <div className="tq-strip"><p aria-hidden="true">{days.map(day => <i key={day.day} data-state={day.state} data-today={day.today || undefined}>{day.state === 'slip' && <X size={11} strokeWidth={4} />}</i>)}</p>
    <div><small>14 ngày qua{slips ? `, trượt ${slips} ngày` : ', chưa trượt ngày nào'}</small>{view.habit.dailyCost > 0 && <small>Để dành <b>{vnd(view.moneySaved)}</b></small>}</div></div>;
}

// Cai thói quen xấu: chuỗi ngày không trượt, tiền để dành, cơn thèm đã vượt qua.
export function QuitPanel({ notify }: { notify: (message: string) => void }) {
  const { space, apply } = useQuit(notify);
  const today = dayKey(new Date());
  const [form, setForm] = useState<QuitForm | null>(null);
  const [slip, setSlip] = useState<SlipForm | null>(null);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const views = quitViews(space.items, today), active = views.filter(v => !v.habit.archived), done = views.filter(v => v.habit.archived);
  const saved = active.reduce((s, v) => s + v.moneySaved, 0), longest = active.reduce<QuitView | null>((top, v) => !top || v.currentStreak > top.currentStreak ? v : top, null);
  const open = (v?: QuitView, name = '', cost = 0) => setForm(v ? { id: v.id, name: v.habit.name, cost: v.habit.dailyCost ? String(v.habit.dailyCost) : '', startDate: v.habit.startDate, note: v.habit.note, archived: v.habit.archived, error: '' } : { id: null, name, cost: cost ? String(cost) : '', startDate: today, note: '', archived: false, error: '' });
  const save = () => {
    if (!form) return;
    const name = form.name.trim(), cost = amount(form.cost);
    if (!name || !form.startDate) { setForm({ ...form, error: 'Ghi điều muốn cai và ngày bắt đầu.' }); return; }
    if (apply([quitChange(form.id, { name, dailyCost: cost, startDate: form.startDate, note: form.note.trim(), archived: form.archived })], form.id ? 'Đã lưu.' : `Bắt đầu cai “${name}”. Cố lên!`)) setForm(null);
  };
  const editing = form?.id ? views.find(v => v.id === form.id) ?? null : null, tone = quitTone(editing ? Math.max(0, active.findIndex(v => v.id === editing.id)) : active.length);
  const ideas = QUIT_IDEAS.filter(([name]) => !active.some(v => v.habit.name === name));
  const edit = (part: Partial<QuitForm>) => setForm(now => now && { ...now, ...part });
  const fields = form && <>
    <label className="tq-field tq-field-name">Điều muốn cai<input maxLength={60} value={form.name} placeholder="Trà sữa, thuốc lá…" autoComplete="off" onChange={e => edit({ name: e.target.value, error: '' })} /></label>
    {form.error && <p className="tq-error" role="alert">{form.error}</p>}
    <div className="tq-pair"><label className="tq-field">Mỗi ngày tốn (đ)<input inputMode="numeric" value={form.cost} placeholder="0" onChange={e => edit({ cost: e.target.value })} /></label><label className="tq-field">Bắt đầu từ<input type="date" value={form.startDate} onChange={e => edit({ startDate: e.target.value, error: '' })} /></label></div>
    <label className="tq-field">Vì sao muốn cai<textarea rows={2} maxLength={300} value={form.note} placeholder="Để dành tiền, ngủ ngon hơn…" onChange={e => edit({ note: e.target.value })} /></label>
  </>;

  return <div className="tq-page">
    <HabitHead note="Trượt một ngày, ngày trước vẫn còn" title="Cai thói quen" />
    {!active.length ? <HabitHero tag="Bắt đầu" title="Chọn một thói quen muốn bỏ" text="Mỗi ngày không trượt được tính." art={<HeroPicture name="shield" />} />
      : saved > 0 ? <HabitHero tag="Đã để dành" big={<><b>{saved.toLocaleString('vi-VN')}</b> <small>đ</small></>} digits={saved.toLocaleString('vi-VN').length} text="Nhờ những ngày không trượt" art={<HeroPicture name="savings" />} />
      : <HabitHero tag="Đang giữ được" big={<><b>{longest!.currentStreak}</b> <small>ngày</small></>} text={<>Không trượt: <strong>{longest!.habit.name}</strong></>} art={<HeroPicture name="shield" />} />}

    {!active.length ? <ul className="tq-list" aria-label="Chọn một việc để bắt đầu cai">{[...ideas, ['', 0] as const].map(([name, cost], i) => <li key={name || 'tu-dat'} className="tq-row" data-tone={quitTone(i)} style={order(i)}>
      <button type="button" className="tq-idea" aria-label={name ? `Bắt đầu cai ${name}` : 'Tự đặt điều muốn cai'} onClick={() => open(undefined, name, cost)}>{name ? <HabitTile name={quitArt(name)} /> : <OwnTile />}<strong>{name || 'Tự đặt'}</strong><span className="tq-mark">Bắt đầu</span></button></li>)}</ul>
      : <ul className="tq-list tq-quits" aria-label="Đang cai">{active.map((v, i) => <li key={v.id} className="tq-row" data-tone={quitTone(i)} style={order(i)}>
        <button type="button" className="tq-quit-open" onClick={() => open(v)}><HabitTile name={quitArt(v.habit.name)} size={84} large /><span><strong>{v.habit.name}</strong>
          {v.started ? <span className="tq-count"><b>{v.currentStreak}</b> ngày không trượt</span> : <span className="tq-count">Bắt đầu ngày {shortDay(v.habit.startDate)}</span>}
          <small>{v.cravings ? `Đã vượt qua ${v.cravings} cơn thèm${v.cravingsToday ? `, hôm\u00a0nay\u00a0${v.cravingsToday}` : ''}` : v.started ? 'Chưa ghi cơn thèm nào' : 'Chạm để đổi ngày'}</small></span><ChevronRight size={20} strokeWidth={2.3} aria-hidden="true" /></button>
        {v.started && <>
          <QuitStrip view={v} today={today} />
          {v.slippedToday ? <p className="tq-quiet">Hôm nay đã trượt. Chuỗi mới bắt đầu từ mai.</p> : <div className="tq-duo">
            <button type="button" className="tq-main" onClick={() => apply([quitLogChange(v.id, today, 'craving')], 'Giỏi lắm, thêm một lần vượt qua cơn thèm.')}><Check size={19} strokeWidth={3.2} aria-hidden="true" />Vượt qua cơn thèm</button>
            <button type="button" className="tq-soft" onClick={() => setSlip({ quitId: v.id, name: v.habit.name, note: '' })}>Ghi lần trượt</button></div>}
        </>}
      </li>)}</ul>}
    {!active.length ? <p className="tq-note">Trượt một lần thì chuỗi làm lại từ hôm sau, các ngày tốt trước đó vẫn được giữ.</p> : <>
      <h3 className="tq-title">Bắt đầu cai thêm</h3>
      <div className="tq-more" data-count={ideas.length + 1}>{ideas.map(([name, cost], i) => <button type="button" key={name} data-tone={['yellow', 'blue', 'mint', 'coral', 'violet'][i % 5]} onClick={() => open(undefined, name, cost)}><HabitTile name={quitArt(name)} size={57} /><strong>{name}</strong></button>)}<button type="button" onClick={() => open()}><OwnTile /><strong>Tự đặt</strong></button></div></>}
    {done.length > 0 && <><h3 className="tq-title">Đã cất</h3><ul className="tq-list">{done.map(v => <li key={v.id} className="tq-row"><button type="button" className="tq-idea" onClick={() => open(v)}><HabitTile name={quitArt(v.habit.name)} /><span><strong>{v.habit.name}</strong><small>Kỷ lục {v.bestStreak} ngày, {v.cleanDays} ngày không trượt</small></span><ChevronRight size={20} strokeWidth={2.3} aria-hidden="true" /></button></li>)}</ul></>}
    <ArticleLink id="cai-thoi-quen" Panel={HabitArticlePanel} />
    <LifeSyncCard space={space} {...SYNC} notify={notify} Panel={HabitSyncPanel} />

    {form && !editing && <HabitPanel title="Bắt đầu cai" onClose={() => setForm(null)} footer={<><button type="button" className="tq-soft" onClick={() => setForm(null)}>Huỷ</button><button type="button" className="tq-main" onClick={save}>Lưu</button></>}>
      <div className="tq-preview" data-tone={tone}><HabitTile key={quitArt(form.name)} name={quitArt(form.name)} size={84} large /><div><strong>{form.name.trim() || 'Điều muốn cai'}</strong><small>{amount(form.cost) ? `Mỗi ngày không trượt, để dành ${vnd(amount(form.cost))}` : 'Hình tự đổi theo tên bạn đặt'}</small></div></div>
      {fields}
    </HabitPanel>}
    {form && editing && <HabitPanel title={editing.habit.name} tone={tone} onClose={() => setForm(null)}
      cover={{ art: quitArt(editing.habit.name), tag: editing.habit.archived ? 'Đã cất' : editing.started ? 'Đang cai' : 'Sắp bắt đầu', note: editing.started ? `${editing.currentStreak} ngày không trượt` : `Từ ngày ${shortDay(editing.habit.startDate)}` }}
      footer={<><button type="button" className="tq-soft" onClick={() => { if (apply(deleteQuit(space.items, editing.id), 'Đã xoá.')) setForm(null); }}><Trash2 size={18} aria-hidden="true" />Xoá</button><button type="button" className="tq-main" onClick={save}>Lưu</button></>}>
      {editing.started && <dl className="tq-stats"><div><dt>ngày, kỷ lục</dt><dd>{editing.bestStreak}</dd></div><div><dt>ngày giữ được</dt><dd>{editing.cleanDays}<small>/{editing.totalDays}</small></dd></div><div><dt>cơn thèm đã qua</dt><dd>{editing.cravings}</dd></div></dl>}
      {fields}
      <label className="tq-check"><input type="checkbox" checked={form.archived} onChange={e => edit({ archived: e.target.checked })} /><span>Đã cai xong hoặc tạm dừng (cất vào danh sách cũ)</span></label>
      {editing.recent.length > 0 && <section className="tq-box"><h4>Ghi gần đây</h4><ul className="tq-log">{editing.recent.map(l => <li key={l.id}><span><strong>{l.data.kind === 'slip' ? 'Trượt' : 'Vượt qua cơn thèm'}, {shortDay(l.day!)}</strong>{l.data.note && <small>{l.data.note}</small>}</span><button type="button" aria-label={`Xoá dòng ${l.data.kind === 'slip' ? 'trượt' : 'vượt qua cơn thèm'} ngày ${shortDay(l.day!)}`} onClick={() => apply([{ id: l.id, deleted: true }], 'Đã xoá dòng ghi.')}>Xoá</button></li>)}</ul></section>}
    </HabitPanel>}
    {slip && <HabitPanel title={`Trượt: ${slip.name}`} tone={quitTone(Math.max(0, active.findIndex(v => v.id === slip.quitId)))} picture={quitArt(slip.name)} onClose={() => setSlip(null)} footer={<><button type="button" className="tq-soft" onClick={() => setSlip(null)}>Huỷ</button><button type="button" className="tq-main" onClick={() => { if (apply([quitLogChange(slip.quitId, today, 'slip', slip.note.trim())], 'Đã ghi. Ngày mai bắt đầu chuỗi mới.')) setSlip(null); }}>Ghi lần trượt</button></>}>
      <p className="tq-say">Không sao cả. Chuỗi mới bắt đầu từ ngày mai, các ngày không trượt trước đó vẫn được tính.</p>
      <label className="tq-field">Lúc đó thế nào (tuỳ chọn)<input maxLength={200} value={slip.note} placeholder="Đi chơi với bạn, căng thẳng…" onChange={e => setSlip({ ...slip, note: e.target.value })} /></label>
    </HabitPanel>}
  </div>;
}
const OwnTile = () => <span className="tq-tile tq-tile-own" aria-hidden="true"><Plus size={26} strokeWidth={2.7} /></span>;

/** Giờ ngắn cho cột hẹp: 4g40, 55p. */
const shortHours = (minutes: number) => minutes < 60 ? `${minutes}p` : `${Math.floor(minutes / 60)}g${minutes % 60 ? String(minutes % 60).padStart(2, '0') : ''}`;
const bigHours = (minutes: number): ReactNode => minutes < 60 ? <><b>{minutes}</b> <small>phút</small></> : <><b>{Math.floor(minutes / 60)}</b> <small>giờ</small>{minutes % 60 > 0 && <> <b>{minutes % 60}</b> <small>phút</small></>}</>;

// Thời gian màn hình: tự ghi số phút mỗi ngày, so với giới hạn tự đặt.
export function ScreenPanel({ notify }: { notify: (message: string) => void }) {
  const { space, apply } = useQuit(notify);
  const today = dayKey(new Date()), yesterday = addDays(today, -1);
  const [entry, setEntry] = useState<{ day: string; text: string; error: string } | null>(null);
  const [limitEdit, setLimitEdit] = useState<{ text: string; error: string } | null>(null);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const w = screenWeek(space.items, today);
  const top = Math.max(w.limit * 1.25, ...w.days.slice(-7).map(d => d.minutes ?? 0));
  const logged = (day: string) => w.days.find(d => d.day === day)?.minutes ?? null;
  const write = (day: string) => { const minutes = logged(day); setEntry({ day, text: minutes === null ? '' : shortHours(minutes), error: '' }); };
  const saveEntry = () => {
    if (!entry) return;
    const minutes = parseMinutes(entry.text);
    if (minutes === null || minutes > 1440) { setEntry({ ...entry, error: 'Ghi số phút, hoặc dạng 2g30, tối đa 24 giờ.' }); return; }
    if (apply([screenChange(entry.day, minutes)], `Đã ghi ${hoursText(minutes)} ngày ${shortDay(entry.day)}.`)) setEntry(null);
  };
  const saveLimit = () => {
    if (!limitEdit) return;
    const minutes = parseMinutes(limitEdit.text);
    if (minutes === null || minutes < 15 || minutes > 1440) { setLimitEdit({ ...limitEdit, error: 'Ghi từ 15 phút tới 24 giờ, ví dụ 180 hoặc 3g.' }); return; }
    if (apply([limitChange(minutes)], `Giới hạn mới: ${hoursText(minutes)}.`)) setLimitEdit(null);
  };
  const trend = w.avg7 !== null && w.avgPrev7 !== null ? w.avg7 - w.avgPrev7 : null;
  const tag = trend === null ? w.avg7 === null ? 'Mỗi ngày' : `Giới hạn ${hoursText(w.limit)}` : trend === 0 ? 'Giữ nguyên' : `${trend < 0 ? 'Bớt' : 'Tăng'} ${hoursText(Math.abs(trend))}`;
  const text = w.avg7 === null ? 'Ghi giờ dùng mỗi ngày để xem nhịp của mình.' : trend === null ? `${w.over7}/${w.logged7} ngày đã ghi vượt giới hạn.` : trend === 0 ? 'Bằng đúng 7 ngày trước.' : `${trend < 0 ? 'Ít hơn' : 'Nhiều hơn'} 7 ngày trước ${hoursText(Math.abs(trend)).replace(/ /g, '\u00a0')} mỗi ngày.`;
  return <div className="tq-page">
    <HabitHead note="Trung bình 7 ngày qua" title="Màn hình" />
    <HabitHero tag={tag} big={w.avg7 === null ? undefined : bigHours(w.avg7)} digits={w.avg7 !== null && w.avg7 >= 600 ? 7 : 1} title="Chưa ghi ngày nào" text={text} art={<HeroPicture name="screen-time" />}
      action={<button type="button" className="tq-main" onClick={() => write(yesterday)}><Pencil size={19} strokeWidth={2.5} aria-hidden="true" />Ghi giờ hôm qua</button>} />
    <section className="tq-card" aria-labelledby="screen-week-title">
      <header><div><h3 id="screen-week-title">7 ngày gần đây</h3><p>Giới hạn {hoursText(w.limit)}{w.logged7 ? `, vượt ${w.over7} ngày` : ''}</p></div><button type="button" className="tq-soft tq-small" onClick={() => setLimitEdit({ text: shortHours(w.limit), error: '' })}>Đổi giới hạn</button></header>
      <ul className="tq-hours" style={{ ['--limit' as string]: `${(w.limit / top * 100).toFixed(1)}%` } as CSSProperties}>{w.days.slice(-7).reverse().map((d, i) => <li key={d.day} style={order(i)}><button type="button" data-today={d.day === today || undefined} data-over={d.minutes !== null && d.minutes > w.limit || undefined} aria-label={`${shortDay(d.day)}: ${d.minutes !== null ? hoursText(d.minutes) : 'chưa ghi'}`} onClick={() => write(d.day)}>
        <small>{d.day === today ? 'Nay' : WEEKDAY_SHORT[weekdayIndex(d.day)]}</small><span><i style={{ width: d.minutes === null ? 0 : `${Math.min(100, d.minutes / top * 100).toFixed(1)}%` }} /></span><b>{d.minutes === null ? 'Ghi' : shortHours(d.minutes)}</b></button></li>)}</ul>
    </section>
    <p className="tq-note">Xem số giờ trong Cài đặt, mục Thời gian sử dụng (iPhone) hoặc Sức khoẻ kỹ thuật số (Android), rồi ghi vào đây. App không tự đọc điện thoại của bạn.</p>
    <ArticleLink id="man-hinh" Panel={HabitArticlePanel} />
    <LifeSyncCard space={space} {...SYNC} notify={notify} Panel={HabitSyncPanel} />
    {entry && <HabitPanel title={`Giờ dùng điện thoại ${entry.day === today ? 'hôm nay' : entry.day === yesterday ? 'hôm qua' : 'ngày ' + shortDay(entry.day)}`} tone="mint" picture="screen-time" onClose={() => setEntry(null)} footer={<>{logged(entry.day) !== null ? <button type="button" className="tq-soft" onClick={() => { if (apply([screenChange(entry.day, null)], 'Đã xoá.')) setEntry(null); }}>Xoá</button> : <button type="button" className="tq-soft" onClick={() => setEntry(null)}>Huỷ</button>}<button type="button" className="tq-main" onClick={saveEntry}>Lưu</button></>}>
      <label className="tq-field tq-field-big">Tổng thời gian (ví dụ 150, 2g30)<input inputMode="text" value={entry.text} placeholder="2g30" autoComplete="off" onChange={e => setEntry({ ...entry, text: e.target.value, error: '' })} /></label>
      {entry.error && <p className="tq-error" role="alert">{entry.error}</p>}
      <label className="tq-field">Ngày<input type="date" value={entry.day} max={today} onChange={e => setEntry({ ...entry, day: e.target.value || entry.day })} /></label>
    </HabitPanel>}
    {limitEdit && <HabitPanel title="Giới hạn mỗi ngày" tone="mint" picture="screen-time" onClose={() => setLimitEdit(null)} footer={<><button type="button" className="tq-soft" onClick={() => setLimitEdit(null)}>Huỷ</button><button type="button" className="tq-main" onClick={saveLimit}>Lưu</button></>}>
      <label className="tq-field tq-field-big">Số phút (ví dụ 180 hoặc 3g)<input value={limitEdit.text} autoComplete="off" onChange={e => setLimitEdit({ text: e.target.value, error: '' })} /></label>
      {limitEdit.error && <p className="tq-error" role="alert">{limitEdit.error}</p>}
      <div className="tq-picks" role="group" aria-label="Chọn nhanh">{[120, 180, 240, 300].map(m => <button type="button" key={m} aria-pressed={parseMinutes(limitEdit.text) === m} onClick={() => setLimitEdit({ text: shortHours(m), error: '' })}>{hoursText(m)}</button>)}</div>
    </HabitPanel>}
  </div>;
}
