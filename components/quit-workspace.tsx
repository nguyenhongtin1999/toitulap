'use client';
import { useState } from 'react';
import { Ban, Flame, PiggyBank, Plus, ShieldCheck, Smartphone } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import type { LifeChange } from '../lib/life-spaces';
import { QUIT_IDEAS, deleteQuit, hoursText, limitChange, parseMinutes, quitChange, quitLogChange, quitViews, screenChange, screenWeek } from '../lib/quit';
import { addDays } from '../lib/health-records';
import { dayKey } from '../lib/habits';
import { ArticleLink } from './life-article';

const vnd = (n: number) => n.toLocaleString('vi-VN') + ' đ';
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
type QuitForm = { id: string | null; name: string; cost: string; startDate: string; note: string; archived: boolean; error: string };
type SlipForm = { quitId: string; name: string; note: string };

function useQuit(notify: (message: string) => void) {
  const space = useLifeSpace('quit');
  const apply = (changes: LifeChange[], done: string) => { const r = space.apply(changes); notify(r.ok ? done : r.reason); return r.ok; };
  return { space, apply };
}

// Cai thói quen xấu: chuỗi ngày không trượt, tiền để dành, cơn thèm đã vượt qua.
export function QuitPanel({ notify }: { notify: (message: string) => void }) {
  const { space, apply } = useQuit(notify);
  const today = dayKey(new Date());
  const [form, setForm] = useState<QuitForm | null>(null);
  const [slip, setSlip] = useState<SlipForm | null>(null);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const views = quitViews(space.items, today), active = views.filter(v => !v.habit.archived), done = views.filter(v => v.habit.archived);
  const saved = active.reduce((s, v) => s + v.moneySaved, 0);
  const open = (v?: typeof views[number], name = '', cost = 0) => setForm(v ? { id: v.id, name: v.habit.name, cost: v.habit.dailyCost ? String(v.habit.dailyCost) : '', startDate: v.habit.startDate, note: v.habit.note, archived: v.habit.archived, error: '' } : { id: null, name, cost: cost ? String(cost) : '', startDate: today, note: '', archived: false, error: '' });
  const save = () => {
    if (!form) return;
    const name = form.name.trim(), cost = form.cost.trim() ? Number(form.cost.replace(/\D/g, '')) : 0;
    if (!name || !form.startDate) { setForm({ ...form, error: 'Ghi điều muốn cai và ngày bắt đầu.' }); return; }
    if (apply([quitChange(form.id, { name, dailyCost: cost, startDate: form.startDate, note: form.note.trim(), archived: form.archived })], form.id ? 'Đã lưu.' : `Bắt đầu cai “${name}”. Cố lên!`)) setForm(null);
  };
  const editing = form?.id ? views.find(v => v.id === form.id) : null;

  return <section className="life-records quit-panel" aria-label="Cai thói quen">
    {active.length > 0 && <div className="quit-summary"><PiggyBank size={20} aria-hidden="true" /><span><strong>{vnd(saved)}</strong><small>đã để dành nhờ những ngày không trượt</small></span></div>}
    <ul className="commit-list">{active.map(v => <li key={v.id} className="quit-card" data-slipped={v.slippedToday || undefined}>
      <button type="button" className="commit-main" onClick={() => open(v)}>
        <span><strong>{v.habit.name}</strong>
          <small>{!v.started ? `Bắt đầu ngày ${shortDate(v.habit.startDate)}` : `Kỷ lục ${v.bestStreak} ngày · ${v.cleanDays}/${v.totalDays} ngày không trượt${v.habit.dailyCost ? ` · để dành ${vnd(v.moneySaved)}` : ''}`}</small>
          {v.cravings > 0 && <small>Đã vượt qua {v.cravings} cơn thèm{v.cravingsToday ? `, hôm nay ${v.cravingsToday}` : ''}</small>}</span>
        <span className="quit-streak"><Flame size={16} aria-hidden="true" /><b>{v.currentStreak}</b><small>ngày</small></span>
      </button>
      {v.started && <div className="commit-row-actions">
        <button type="button" className="life-secondary" onClick={() => apply([quitLogChange(v.id, today, 'craving')], 'Giỏi lắm, thêm một lần vượt qua cơn thèm.')}><ShieldCheck size={15} aria-hidden="true" />Vượt qua cơn thèm</button>
        {!v.slippedToday ? <button type="button" className="life-text-button" onClick={() => setSlip({ quitId: v.id, name: v.habit.name, note: '' })}>Ghi lần trượt</button> : <small className="quit-note">Hôm nay đã trượt. Chuỗi mới bắt đầu từ mai.</small>}
      </div>}
    </li>)}</ul>
    {!active.length && <p className="commit-empty">Chọn một thói quen muốn bỏ. Mỗi ngày không trượt được tính, trượt một lần thì chuỗi làm lại từ hôm sau, các ngày tốt trước đó vẫn được giữ.</p>}
    <div className="life-chips">{QUIT_IDEAS.filter(([name]) => !active.some(v => v.habit.name === name)).map(([name, cost]) => <button type="button" key={name} onClick={() => open(undefined, name, cost)}><Plus size={14} aria-hidden="true" />{name}</button>)}<button type="button" onClick={() => open()}><Plus size={14} aria-hidden="true" />Tự đặt</button></div>
    {done.length > 0 && <><h3 className="records-subhead">Đã cất</h3><ul className="records-plain">{done.map(v => <li key={v.id}><button type="button" onClick={() => open(v)}><span><strong>{v.habit.name}</strong><small>Kỷ lục {v.bestStreak} ngày · {v.cleanDays} ngày không trượt</small></span></button></li>)}</ul></>}
    <ArticleLink id="cai-thoi-quen" />
    <LifeSyncCard space={space} what="cai thói quen và giờ màn hình" stored="Thói quen đang cai, cơn thèm, lần trượt, số phút dùng điện thoại và giới hạn" notify={notify} />

    {form && <LifeDialog title={form.id ? form.name || 'Cai thói quen' : 'Bắt đầu cai'} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{form.id ? <button type="button" className="life-secondary" onClick={() => { if (apply(deleteQuit(space.items, form.id!), 'Đã xoá.')) setForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={save}>Lưu</button></div>}>
      <label>Điều muốn cai<input maxLength={60} value={form.name} placeholder="Trà sữa, thuốc lá, lướt điện thoại khuya…" onChange={e => setForm({ ...form, name: e.target.value, error: '' })} /></label>
      <div className="records-two"><label>Mỗi ngày tốn khoảng (đ)<input inputMode="numeric" value={form.cost} placeholder="0" onChange={e => setForm({ ...form, cost: e.target.value })} /></label><label>Bắt đầu từ<input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value, error: '' })} /></label></div>
      <label>Vì sao muốn cai<textarea rows={2} maxLength={300} value={form.note} placeholder="Để dành tiền, ngủ ngon hơn…" onChange={e => setForm({ ...form, note: e.target.value })} /></label>
      {form.id && <label className="commit-check"><input type="checkbox" checked={form.archived} onChange={e => setForm({ ...form, archived: e.target.checked })} />Đã cai xong hoặc tạm dừng (cất vào danh sách cũ)</label>}
      {editing && editing.recent.length > 0 && <><h4 className="ledger-subhead">Ghi gần đây</h4><ul className="records-plain quit-log">{editing.recent.map(l => <li key={l.id}><span><strong>{l.data.kind === 'slip' ? 'Trượt' : 'Vượt qua cơn thèm'} · {shortDate(l.day!)}</strong>{l.data.note && <small>{l.data.note}</small>}</span><button type="button" className="life-text-button" onClick={() => apply([{ id: l.id, deleted: true }], 'Đã xoá dòng ghi.')}>Xoá</button></li>)}</ul></>}
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
    {slip && <LifeDialog title={`Trượt: ${slip.name}`} onClose={() => setSlip(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setSlip(null)}>Huỷ</button><button type="button" className="life-primary" onClick={() => { if (apply([quitLogChange(slip.quitId, today, 'slip', slip.note.trim())], 'Đã ghi. Ngày mai bắt đầu chuỗi mới.')) setSlip(null); }}>Ghi lần trượt</button></div>}>
      <p className="life-caption">Không sao cả. Chuỗi mới bắt đầu từ ngày mai, các ngày không trượt trước đó vẫn được tính.</p>
      <label>Lúc đó thế nào (tuỳ chọn)<input maxLength={200} value={slip.note} placeholder="Đi chơi với bạn, căng thẳng…" onChange={e => setSlip({ ...slip, note: e.target.value })} /></label>
    </LifeDialog>}
  </section>;
}

// Thời gian màn hình: tự ghi số phút mỗi ngày, so với giới hạn tự đặt.
export function ScreenPanel({ notify }: { notify: (message: string) => void }) {
  const { space, apply } = useQuit(notify);
  const today = dayKey(new Date());
  const [entry, setEntry] = useState<{ day: string; text: string; error: string } | null>(null);
  const [limitEdit, setLimitEdit] = useState<string | null>(null);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const w = screenWeek(space.items, today);
  const top = Math.max(w.limit * 1.5, ...w.days.map(d => d.minutes ?? 0));
  const saveEntry = () => {
    if (!entry) return;
    const minutes = parseMinutes(entry.text);
    if (minutes === null || minutes > 1440) { setEntry({ ...entry, error: 'Ghi số phút, hoặc dạng 2g30, tối đa 24 giờ.' }); return; }
    if (apply([screenChange(entry.day, minutes)], `Đã ghi ${hoursText(minutes)} ngày ${shortDate(entry.day)}.`)) setEntry(null);
  };
  const trend = w.avg7 !== null && w.avgPrev7 !== null ? w.avg7 - w.avgPrev7 : null;
  return <section className="life-records screen-panel" aria-label="Thời gian màn hình">
    <div className="records-card">
      <header className="sleep-head"><span><small>Trung bình 7 ngày</small><strong>{w.avg7 === null ? 'Chưa có' : hoursText(w.avg7)}</strong></span><span><small>Giới hạn mỗi ngày</small><strong>{hoursText(w.limit)}</strong></span></header>
      <ul className="sleep-bars screen-bars">{w.days.slice(-7).map(d => <li key={d.day}><button type="button" onClick={() => setEntry({ day: d.day, text: d.minutes !== null ? String(d.minutes) : '', error: '' })} aria-label={`${shortDate(d.day)}: ${d.minutes !== null ? hoursText(d.minutes) : 'chưa ghi'}`}><i><b data-over={d.minutes !== null && d.minutes > w.limit || undefined} style={{ height: d.minutes ? Math.min(100, Math.round(d.minutes / top * 100)) + '%' : '0' }} /></i><small>{d.day === today ? 'Nay' : shortDate(d.day)}</small></button></li>)}</ul>
      <p className="life-caption">{w.logged7 ? `${w.over7}/${w.logged7} ngày đã ghi vượt giới hạn.` : 'Chạm một cột để ghi ngày đó.'}{trend !== null ? ` So với 7 ngày trước: ${trend <= 0 ? 'ít hơn' : 'nhiều hơn'} ${hoursText(Math.abs(trend))} mỗi ngày.` : ''}</p>
    </div>
    <div className="screen-actions"><button type="button" className="life-secondary commit-add" onClick={() => setEntry({ day: addDays(today, -1), text: w.yesterday !== null ? String(w.yesterday) : '', error: '' })}><Smartphone size={17} aria-hidden="true" />Ghi giờ dùng hôm qua</button>
      <button type="button" className="life-text-button" onClick={() => setLimitEdit(String(w.limit))}><Ban size={15} aria-hidden="true" />Đổi giới hạn</button></div>
    <p className="life-caption">Xem số giờ trong Cài đặt → Thời gian sử dụng (iPhone) hoặc Sức khoẻ kỹ thuật số (Android), rồi ghi vào đây. App không tự đọc điện thoại của bạn.</p>
    <ArticleLink id="man-hinh" />
    <LifeSyncCard space={space} what="cai thói quen và giờ màn hình" stored="Thói quen đang cai, cơn thèm, lần trượt, số phút dùng điện thoại và giới hạn" notify={notify} />
    {entry && <LifeDialog title={`Giờ dùng điện thoại ${entry.day === today ? 'hôm nay' : entry.day === addDays(today, -1) ? 'hôm qua' : shortDate(entry.day)}`} onClose={() => setEntry(null)} className="habits-sheet" footer={<div className="life-actions">{w.days.find(d => d.day === entry.day)?.minutes != null ? <button type="button" className="life-secondary" onClick={() => { if (apply([screenChange(entry.day, null)], 'Đã xoá.')) setEntry(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setEntry(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={saveEntry}>Lưu</button></div>}>
      <label>Tổng thời gian (ví dụ 150, 2g30)<input inputMode="text" value={entry.text} autoComplete="off" onChange={e => setEntry({ ...entry, text: e.target.value, error: '' })} /></label>
      <label>Ngày<input type="date" value={entry.day} max={today} onChange={e => setEntry({ ...entry, day: e.target.value || entry.day })} /></label>
      {entry.error && <p className="habits-error" role="alert">{entry.error}</p>}
    </LifeDialog>}
    {limitEdit !== null && <LifeDialog title="Giới hạn mỗi ngày" onClose={() => setLimitEdit(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setLimitEdit(null)}>Huỷ</button><button type="button" className="life-primary" onClick={() => { const m = parseMinutes(limitEdit); if (m !== null && m >= 15 && m <= 1440 && apply([limitChange(m)], `Giới hạn mới: ${hoursText(m)}.`)) setLimitEdit(null); }}>Lưu</button></div>}>
      <label>Số phút (ví dụ 180 hoặc 3g)<input value={limitEdit} onChange={e => setLimitEdit(e.target.value)} /></label>
      <div className="life-chips">{[120, 180, 240, 300].map(m => <button type="button" key={m} className={limitEdit === String(m) ? 'selected' : ''} onClick={() => setLimitEdit(String(m))}>{hoursText(m)}</button>)}</div>
    </LifeDialog>}
  </section>;
}
