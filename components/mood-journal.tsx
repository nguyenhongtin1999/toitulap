'use client';
import { useMemo, useState } from 'react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { MOODS } from '../content/mood-catalog';
import type { MoodEntry } from '../lib/life-spaces';
import { checkinEntry, moodDays, moodEntryChange, moodEntryId, type MoodDraft } from '../lib/mood-journal';
import { dayKey } from '../lib/habits';

type Feeling = MoodEntry['feeling'];
const moodOf = (id: string) => MOODS.find(m => m.id === id)!;
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;

// Saved on purpose, one entry a day; kept on this device unless the person turns on saving to the account.
// draft: cảm xúc, mức sức và dòng ghi đang chọn ở phần trên, điền sẵn khi mở ô hôm nay để không phải chọn lại.
export function MoodJournal({ draft, onSaved }: { draft: MoodDraft; onSaved?: (entry: MoodEntry) => void }) {
  const space = useLifeSpace('mood');
  const today = dayKey(new Date());
  const view = useMemo(() => moodDays(space.items, today), [space.items, today]);
  const [form, setForm] = useState<{ day: string; feeling: Feeling | null; energy: number | null; note: string } | null>(null);
  const [message, setMessage] = useState('');
  const [erase, setErase] = useState(false);
  if (!space.ready) return null;
  const open = (day: string) => { const saved = view.rows.find(r => r.day === day)?.entry ?? null, entry = day === today ? checkinEntry(draft, saved) : saved; setForm({ day, feeling: entry?.feeling ?? null, energy: entry?.energy ?? null, note: entry?.note ?? (day === today ? draft.note : '') }); };
  const save = () => {
    if (!form?.feeling) return;
    const entry: MoodEntry = { feeling: form.feeling, energy: form.energy, note: form.note.trim() }, r = space.apply([moodEntryChange(form.day, entry)]);
    setMessage(r.ok ? `Đã lưu cảm xúc ${form.day === today ? 'hôm nay' : 'ngày ' + shortDate(form.day)}.` : r.reason);
    if (r.ok) { if (form.day === today) onSaved?.(entry); setForm(null); }
  };
  const exists = form ? !!view.rows.find(r => r.day === form.day)?.entry : false;
  return <section className="mood-card mood-journal" aria-labelledby="mood-journal-title">
    <span className="mood-kicker">NHẬT KÝ CẢM XÚC · 4 TUẦN</span>
    <h3 id="mood-journal-title">{view.today ? `Hôm nay: ${moodOf(view.today.feeling).emoji} ${moodOf(view.today.feeling).label}` : 'Lưu cảm xúc hôm nay?'}</h3>
    <p className="mood-meta">Chỉ lưu khi bạn bấm Lưu. Mỗi ngày một dòng, chạm một ô để ghi hoặc sửa ngày đó.</p>
    <ol className="mood-strip">{view.rows.map(row => <li key={row.day}><button type="button" onClick={() => open(row.day)} data-today={row.day === today || undefined} aria-label={`${shortDate(row.day)}: ${row.entry ? moodOf(row.entry.feeling).label : 'chưa ghi'}`}>{row.entry ? moodOf(row.entry.feeling).emoji : <span aria-hidden="true">·</span>}</button></li>)}</ol>
    {view.logged > 0 && <p className="mood-journal-counts">{view.counts.slice(0, 4).map(c => `${moodOf(c.feeling).emoji} ${moodOf(c.feeling).label} ${c.count}`).join(' · ')}{view.energy !== null ? ` · sức trung bình ${String(view.energy).replace('.', ',')}/5` : ''}</p>}
    <button type="button" className="mood-primary" onClick={() => open(today)}>{view.today ? 'Sửa cảm xúc hôm nay' : 'Lưu cảm xúc hôm nay'}</button>
    {message && <p className="mood-meta" role="status">{message}</p>}
    <div className="mood-journal-sync"><LifeSyncCard space={space} what="nhật ký cảm xúc" stored="Cảm xúc, mức sức và ghi chú bạn đã lưu mỗi ngày" notify={setMessage} /></div>
    {view.logged > 0 && <button type="button" className="mood-inline-action" onClick={() => setErase(true)}>Xoá toàn bộ nhật ký cảm xúc</button>}

    {form && <LifeDialog title={form.day === today ? 'Cảm xúc hôm nay' : `Cảm xúc ngày ${shortDate(form.day)}`} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{exists ? <button type="button" className="life-secondary" onClick={() => { const r = space.apply([{ id: moodEntryId(form.day), deleted: true }]); setMessage(r.ok ? 'Đã xoá dòng này.' : r.reason); if (r.ok) setForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setForm(null)}>Huỷ</button>}<button type="button" className="life-primary" disabled={!form.feeling} onClick={save}>Lưu</button></div>}>
      <fieldset className="life-scale"><legend>Gần nhất với điều mình đang thấy</legend><div className="life-chips">{MOODS.map(m => <button type="button" key={m.id} aria-pressed={form.feeling === m.id} className={form.feeling === m.id ? 'selected' : ''} onClick={() => setForm({ ...form, feeling: m.id as Feeling })}>{m.emoji} {m.label}</button>)}</div></fieldset>
      <fieldset className="life-scale"><legend>Mức sức (tuỳ chọn)</legend><div>{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-pressed={form.energy === n} className={form.energy === n ? 'selected' : ''} onClick={() => setForm({ ...form, energy: form.energy === n ? null : n })}>{n}</button>)}</div><small><span>Cạn sức</span><span>Dư sức</span></small></fieldset>
      <label>Một dòng cho ngày này (tuỳ chọn)<textarea rows={3} maxLength={600} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="Điều gì làm mình thấy vậy…" /></label>
      <p className="life-caption">Đây là ghi chép của riêng bạn, không phải đánh giá sức khoẻ tâm thần.</p>
    </LifeDialog>}
    {erase && <LifeDialog title="Xoá toàn bộ nhật ký cảm xúc?" onClose={() => setErase(false)} footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setErase(false)}>Giữ lại</button><button type="button" className="life-primary" onClick={() => { const r = space.apply(space.items.map(item => ({ id: item.id, deleted: true as const }))); setMessage(r.ok ? 'Đã xoá toàn bộ nhật ký cảm xúc.' : r.reason); setErase(false); }}>Xoá hết</button></div>}><p>{space.items.length} ngày đã lưu{space.mode === 'account' ? ' trên máy này và trong tài khoản' : ' trên máy này'} sẽ bị xoá. Không hoàn tác được.</p></LifeDialog>}
  </section>;
}
