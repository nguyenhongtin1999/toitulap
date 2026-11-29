'use client';
import { useMemo, useState } from 'react';
import { CloudMoon, Plus, Search, Trash2 } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { useLifeSpace } from './use-life-space';
import { DREAM_TAGS, type Dream } from '../lib/life-spaces';
import { ME_TIME_MINUTES, ME_TIME_SUGGESTIONS, dreamChange, dreamRows, dreamTagStats, meTimeChange, meTimeNote, meTimeWeek } from '../lib/me-dream';
import { dayKey } from '../lib/habits';

type Space = ReturnType<typeof useLifeSpace>;
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const WEEK_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

// Nhật ký giấc mơ trong Giấc ngủ: vài dòng buổi sáng, tối đa 3 thẻ cảm xúc, thư viện để tìm lại.
export function DreamPanel({ space, today, notify }: { space: Space; today: string; notify: (m: string) => void }) {
  const [form, setForm] = useState<{ id: string | null; day: string; text: string; tags: Dream['tags']; error: string } | null>(null);
  const [library, setLibrary] = useState(false);
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState<string | null>(null);
  const all = useMemo(() => dreamRows(space.items), [space.items]);
  const shown = useMemo(() => dreamRows(space.items, { tag, query }), [space.items, tag, query]);
  const stats = useMemo(() => dreamTagStats(space.items), [space.items]);
  const save = () => {
    if (!form) return;
    if (!form.text.trim()) { setForm({ ...form, error: 'Viết vài dòng về giấc mơ trước nhé.' }); return; }
    const r = space.apply([dreamChange(form.id, form.day, { text: form.text.trim(), tags: form.tags })]);
    if (!r.ok) { setForm({ ...form, error: r.reason }); return; }
    notify(form.id ? 'Đã lưu giấc mơ.' : 'Đã ghi giấc mơ.'); setForm(null);
  };
  const toggleTag = (t: Dream['tags'][number]) => form && setForm({ ...form, error: '', tags: form.tags.includes(t) ? form.tags.filter(x => x !== t) : form.tags.length >= 3 ? form.tags : [...form.tags, t] });
  const item = (r: (typeof all)[number]) => <li key={r.id}><button type="button" className="dream-row" onClick={() => setForm({ id: r.id, day: r.day, text: r.data.text, tags: r.data.tags, error: '' })}>
    <span><b>{shortDate(r.day)}</b>{r.data.tags.map(t => <em key={t}>{t}</em>)}</span><p>{r.data.text}</p></button></li>;
  return <div className="records-card dream-panel">
    <h3><CloudMoon size={18} aria-hidden="true" />Giấc mơ</h3>
    <p className="life-caption">Ghi ngay khi vừa thức dậy, lúc giấc mơ còn rõ. Chỉ để bạn đọc lại, app không giải mã giấc mơ.</p>
    {all.length > 0 && <ul className="dream-list">{all.slice(0, 3).map(item)}</ul>}
    {all.length > 3 && <button type="button" className="life-text-button dream-more" onClick={() => setLibrary(true)}>Xem cả {all.length} giấc mơ</button>}
    <button type="button" className="life-secondary commit-add" onClick={() => setForm({ id: null, day: today, text: '', tags: [], error: '' })}><Plus size={16} aria-hidden="true" />Ghi giấc mơ đêm qua</button>
    {form && <LifeDialog title={form.id ? 'Sửa giấc mơ' : 'Giấc mơ đêm qua'} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{form.id && <button type="button" className="life-secondary" onClick={() => { const r = space.apply([{ id: form.id!, deleted: true }]); notify(r.ok ? 'Đã xoá giấc mơ.' : r.reason); if (r.ok) setForm(null); }}>Xoá</button>}<button type="button" className="life-primary" onClick={save}>Lưu</button></div>}>
      <label>Bạn mơ thấy gì?<textarea rows={5} maxLength={1500} value={form.text} placeholder="Mơ thấy mình bay qua cánh đồng, gặp lại bạn cũ thời cấp 3…" onChange={e => setForm({ ...form, text: e.target.value, error: '' })} /></label>
      <fieldset className="life-scale"><legend>Cảm giác (tối đa 3)</legend><div className="life-chips">{DREAM_TAGS.map(t => <button type="button" key={t} className={form.tags.includes(t) ? 'selected' : ''} aria-pressed={form.tags.includes(t)} onClick={() => toggleTag(t)}>{t}</button>)}</div></fieldset>
      <label>Ngày thức dậy<input type="date" max={today} value={form.day} onChange={e => setForm({ ...form, day: e.target.value || today })} /></label>
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
    {library && <LifeDialog title="Thư viện giấc mơ" onClose={() => setLibrary(false)} className="habits-sheet" scrollBody>
      <label className="dream-search"><Search size={16} aria-hidden="true" /><input value={query} placeholder="Tìm trong giấc mơ" aria-label="Tìm trong giấc mơ" onChange={e => setQuery(e.target.value)} /></label>
      {stats.length > 0 && <div className="life-chips" role="group" aria-label="Lọc theo cảm giác"><button type="button" className={!tag ? 'selected' : ''} onClick={() => setTag(null)}>Tất cả</button>{stats.map(s => <button type="button" key={s.tag} className={tag === s.tag ? 'selected' : ''} aria-pressed={tag === s.tag} onClick={() => setTag(tag === s.tag ? null : s.tag)}>{s.tag} · {s.count}</button>)}</div>}
      {shown.length ? <ul className="dream-list">{shown.map(item)}</ul> : <p className="life-caption">Không có giấc mơ nào khớp.</p>}
    </LifeDialog>}
  </div>;
}

// Thời gian cho mình trong Góc vui: ghi nhanh một khoảng, cột phút theo ngày của tuần này.
export function MeTimePanel() {
  const space = useLifeSpace('mood');
  const today = dayKey(new Date());
  const [activity, setActivity] = useState('');
  const [minutes, setMinutes] = useState(20);
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const w = useMemo(() => meTimeWeek(space.items, today), [space.items, today]);
  if (!space.ready) return null;
  const max = Math.max(30, ...w.week.map(d => d.minutes));
  const log = () => {
    if (!activity.trim()) { setMessage('Chọn hoặc gõ một hoạt động trước nhé.'); return; }
    const r = space.apply([meTimeChange(null, today, { activity: activity.trim(), minutes, note: note.trim() })]);
    setMessage(r.ok ? `Đã ghi ${minutes} phút ${activity.trim().toLowerCase()}.` : r.reason);
    if (r.ok) { setActivity(''); setNote(''); }
  };
  return <section className="mood-card metime-panel" aria-label="Thời gian cho mình">
    <span className="mood-meta">THỜI GIAN CHO MÌNH</span>
    <h3>{w.total ? `${w.total} phút cho mình tuần này` : 'Một khoảng nhỏ cho riêng mình'}</h3>
    <p>{meTimeNote(w.total, w.daysWith)}</p>
    <ol className="metime-week" aria-label="Phút cho mình mỗi ngày trong tuần">{w.week.map((d, i) => <li key={d.day} data-today={d.day === today || undefined} data-future={d.future || undefined}><i><b style={{ height: Math.round(d.minutes / max * 100) + '%' }} /></i><small>{WEEK_LABELS[i]}</small><span className="day-visually-hidden">{d.minutes} phút</span></li>)}</ol>
    <div className="mood-chips" role="group" aria-label="Gợi ý hoạt động">{ME_TIME_SUGGESTIONS.map(a => <button type="button" key={a} aria-pressed={activity === a} onClick={() => setActivity(a)}>{a}</button>)}</div>
    <label className="metime-field">Hoạt động<input maxLength={60} value={activity} placeholder="Hoặc tự gõ: ngồi cà phê một mình…" onChange={e => setActivity(e.target.value)} /></label>
    <div className="mood-chips" role="group" aria-label="Thời lượng">{ME_TIME_MINUTES.map(m => <button type="button" key={m} aria-pressed={minutes === m} onClick={() => setMinutes(m)}>{m} phút</button>)}</div>
    <label className="metime-field">Ghi chú (tuỳ chọn)<input maxLength={200} value={note} onChange={e => setNote(e.target.value)} /></label>
    <div className="mood-actions"><button type="button" className="mood-primary" onClick={log}>Ghi khoảng này</button></div>
    {w.top.length > 0 && <p className="mood-meta">30 ngày qua nhiều nhất: {w.top.map(t => `${t.activity} ${t.minutes} phút`).join(' · ')}</p>}
    {w.recent.length > 0 && <ul className="metime-recent">{w.recent.slice(0, 5).map(r => <li key={r.id}><span>{r.day === today ? 'Hôm nay' : shortDate(r.day)}</span><strong>{r.data.activity}</strong><small>{r.data.minutes} phút</small>
      <button type="button" aria-label={`Xoá ${r.data.activity} ${r.data.minutes} phút`} onClick={() => { const x = space.apply([{ id: r.id, deleted: true }]); setMessage(x.ok ? 'Đã xoá.' : x.reason); }}><Trash2 size={14} /></button></li>)}</ul>}
    {message && <p className="mood-meta" role="status">{message}</p>}
    <p className="mood-meta">Lưu trong sổ Tâm trạng trên máy này, chỉ lên tài khoản khi bạn bật lưu.</p>
  </section>;
}
