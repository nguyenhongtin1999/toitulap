'use client';
import { useEffect, useMemo, useState } from 'react';
import { CalendarRange, Check, ChevronRight, LayoutTemplate, Plus, Sparkles, Trash2 } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { habitViews } from '../lib/habits';
import { choreViews } from '../lib/chores';
import { addDays } from '../lib/health-records';
import { mondayOf } from '../lib/self-score';
import { BLOCK_SOURCE_LABELS, applyTemplate, blockChange, blockDelete, blockGaps, blockProblem, blocksOn, blockToggle, nowAndNext, templateChange, templateViews, weekTemplateRows, type BlockRow } from '../lib/day-blocks';
import type { TimeBlock } from '../lib/life-spaces';
import { energyByHour, goldenStart } from '../lib/health-more';

const GOLDEN_TITLE = 'Tập trung sâu · giờ vàng';

const nowHHMM = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const span = (b: TimeBlock) => b.end ? `${b.start}–${b.end}` : b.start;
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
// Re-renders once a minute so "đang diễn ra" moves with the clock.
function useMinute() {
  const [now, setNow] = useState(nowHHMM);
  useEffect(() => { const t = setInterval(() => setNow(nowHHMM()), 60_000); return () => clearInterval(t); }, []);
  return now;
}

// Thẻ ở Hôm nay: khung giờ của hôm nay, khung đang diễn ra và nút mở bảng xếp giờ.
export function DayBlocksCard({ today }: { today: string }) {
  const plan = useLifeSpace('plan');
  const now = useMinute();
  const [open, setOpen] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const rows = useMemo(() => blocksOn(plan.items, today), [plan.items, today]);
  const tomorrow = useMemo(() => blocksOn(plan.items, addDays(today, 1)).length, [plan.items, today]);
  if (!plan.ready) return null;
  const sheet = open && <DayPlanner day={open} today={today} onClose={() => setOpen(null)} />;
  if (!rows.length) return <>
    <button type="button" className="today-daily-invite day-blocks-invite" onClick={() => setOpen(new Date().getHours() >= 18 ? addDays(today, 1) : today)}><CalendarRange size={18} aria-hidden="true" /><span><strong>{new Date().getHours() >= 18 ? 'Xếp khung giờ cho ngày mai' : 'Xếp khung giờ cho hôm nay'}</strong><small>{tomorrow ? `Ngày mai đã có ${tomorrow} khung giờ.` : 'Đặt việc vào giờ cụ thể, kéo từ thói quen và việc nhà.'}</small></span><ChevronRight size={16} aria-hidden="true" /></button>
    {sheet}
  </>;
  const { current, next } = nowAndNext(rows, now), done = rows.filter(r => r.data.done).length;
  const toggle = (row: BlockRow) => { const r = plan.apply([blockToggle(row)]); setNotice(r.ok ? (row.data.done ? `Đã bỏ đánh dấu ${row.data.title}.` : `Xong ${row.data.title}.`) : r.reason); };
  return <section className="today-daily-card day-blocks-card" aria-labelledby="day-blocks-title">
    <header><span id="day-blocks-title"><CalendarRange size={17} aria-hidden="true" />Khung giờ hôm nay</span><strong>{done}/{rows.length}</strong></header>
    {(current || next) && <p className="day-blocks-now">{current ? <>Đang diễn ra: <b>{current.data.title}</b>{current.data.end ? ` đến ${current.data.end}` : ''}</> : <>Tiếp theo lúc {next!.data.start}: <b>{next!.data.title}</b></>}</p>}
    <ul>{rows.map(row => <li key={row.id} data-now={row.id === current?.id || undefined}>
      <button type="button" className="today-daily-check" aria-pressed={row.data.done} aria-label={`${row.data.done ? 'Bỏ đánh dấu' : 'Đánh dấu xong'} ${row.data.title}`} onClick={() => toggle(row)}><Check size={15} aria-hidden="true" /></button>
      <span>{row.data.title}<small className="today-daily-sub">{span(row.data)}{row.data.source !== 'custom' ? ` · ${BLOCK_SOURCE_LABELS[row.data.source]}` : ''}</small></span>
    </li>)}</ul>
    <button type="button" className="today-daily-open" onClick={() => setOpen(today)}>Xếp khung giờ<ChevronRight size={16} aria-hidden="true" /></button>
    {notice && <p className="day-visually-hidden" role="status">{notice}</p>}
    {sheet}
  </section>;
}

type Draft = { id: string | null; title: string; start: string; end: string; source: TimeBlock['source']; sourceId: string | null; done: boolean; error: string };
const blank = (start = '08:00'): Draft => ({ id: null, title: '', start, end: '', source: 'custom', sourceId: null, done: false, error: '' });

// Bảng xếp giờ: hôm nay hoặc ngày mai, gợi ý từ thói quen và việc nhà, khoảng trống, mẫu tuần.
export function DayPlanner({ day: firstDay, today, onClose }: { day: string; today: string; onClose: () => void }) {
  const plan = useLifeSpace('plan'), habits = useLifeSpace('habits'), chores = useLifeSpace('chores'), health = useLifeSpace('health');
  const [day, setDay] = useState(firstDay);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [tplName, setTplName] = useState('');
  const [message, setMessage] = useState('');
  const rows = useMemo(() => blocksOn(plan.items, day), [plan.items, day]);
  const gaps = useMemo(() => blockGaps(rows), [rows]);
  // Giờ vàng từ pin năng lượng theo giờ: gợi ý một phiên 25 phút vào giờ trống đầu tiên của khung đó.
  const golden = useMemo(() => { const g = energyByHour(health.items, today).golden; if (!g || rows.some(r => r.data.title === GOLDEN_TITLE)) return null; const now = new Date(), at = goldenStart(g, rows.map(r => r.data), day === today ? now.getHours() * 60 + now.getMinutes() : day < today ? 24 * 60 : null); return at.taken ? null : { ...g, start: at.start }; }, [health.items, today, rows, day]);
  const templates = useMemo(() => templateViews(plan.items), [plan.items]);
  const picks = useMemo(() => {
    const placed = new Set(rows.map(r => r.data.sourceId).filter(Boolean));
    const h = habitViews(habits.items, today).filter(v => !(day === today && v.doneToday) && !placed.has(v.id)).map(v => ({ source: 'habit' as const, id: v.id, title: v.habit.name }));
    const c = choreViews(chores.items, day).filter(v => v.due && !v.done && !placed.has(v.id)).map(v => ({ source: 'chore' as const, id: v.id, title: v.chore.title }));
    return [...h, ...c].slice(0, 10);
  }, [habits.items, chores.items, rows, day, today]);
  const say = (r: { ok: boolean; reason?: string }, done: string) => { setMessage(r.ok ? done : r.reason || 'Chưa lưu được.'); return r.ok; };
  const save = () => {
    if (!draft) return;
    const problem = blockProblem(rows, { title: draft.title, start: draft.start, end: draft.end || null }, draft.id);
    if (problem) { setDraft({ ...draft, error: problem }); return; }
    if (say(plan.apply([blockChange(draft.id, day, { start: draft.start, end: draft.end || null, title: draft.title.trim(), source: draft.source, sourceId: draft.sourceId, done: draft.done })]), draft.id ? 'Đã lưu khung giờ.' : `Đã thêm ${draft.title.trim()} lúc ${draft.start}.`)) setDraft(null);
  };
  const monday = mondayOf(day);
  const saveTemplate = () => {
    const name = tplName.trim(), blocks = weekTemplateRows(plan.items, monday);
    if (!name) { setMessage('Đặt tên cho mẫu, ví dụ “Tuần đi làm”.'); return; }
    if (!blocks.length) { setMessage('Tuần này chưa có khung giờ nào để lưu thành mẫu.'); return; }
    if (say(plan.apply([templateChange(null, { name, blocks })]), `Đã lưu mẫu “${name}” với ${blocks.length} khung giờ.`)) setTplName('');
  };
  const applyTpl = (tpl: (typeof templates)[number], start: string) => {
    const { changes, skipped } = applyTemplate(plan.items, tpl.data, start);
    if (!changes.length) { setMessage(skipped ? 'Mọi khung giờ của mẫu đều trùng giờ đã xếp, không thêm gì.' : 'Mẫu này trống.'); return; }
    say(plan.apply(changes.slice(0, 150)), `Đã thêm ${changes.length} khung giờ cho tuần ${shortDate(start)}${skipped ? `, bỏ qua ${skipped} khung trùng giờ` : ''}.`);
  };
  const days: [string, string][] = [[today, 'Hôm nay'], [addDays(today, 1), 'Ngày mai']];
  if (!days.some(([d]) => d === day)) days.push([day, shortDate(day)]);
  return <LifeDialog title="Khung giờ trong ngày" onClose={onClose} className="habits-sheet day-planner" scrollBody>
    <div className="commit-tabs" role="tablist" aria-label="Chọn ngày">{days.map(([d, label]) => <button type="button" role="tab" key={d} aria-selected={day === d} onClick={() => { setDay(d); setDraft(null); setMessage(''); }}>{label}</button>)}</div>
    {rows.length ? <ol className="day-plan-list">{rows.map(row => <li key={row.id} data-done={row.data.done || undefined}>
      <button type="button" className="today-daily-check" aria-pressed={row.data.done} aria-label={`${row.data.done ? 'Bỏ đánh dấu' : 'Đánh dấu xong'} ${row.data.title}`} onClick={() => say(plan.apply([blockToggle(row)]), row.data.done ? 'Đã bỏ đánh dấu.' : 'Đã đánh dấu xong.')}><Check size={15} aria-hidden="true" /></button>
      <button type="button" className="day-plan-main" onClick={() => setDraft({ id: row.id, title: row.data.title, start: row.data.start, end: row.data.end ?? '', source: row.data.source, sourceId: row.data.sourceId, done: row.data.done, error: '' })}><b>{span(row.data)}</b><span>{row.data.title}</span>{row.data.source !== 'custom' && <small>{BLOCK_SOURCE_LABELS[row.data.source]}</small>}</button>
      <button type="button" className="coach-dismiss" aria-label={`Xoá khung giờ ${row.data.title}`} onClick={() => say(plan.apply([blockDelete(row.id)]), `Đã xoá ${row.data.title}.`)}><Trash2 size={15} /></button>
    </li>)}</ol> : <p className="life-caption">{day === today ? 'Hôm nay' : 'Ngày này'} chưa có khung giờ nào. Thêm một khung, hoặc chạm một việc gợi ý bên dưới.</p>}
    {golden && !draft && <div className="day-plan-golden"><Sparkles size={16} aria-hidden="true" /><span>Giờ vàng của bạn là {golden.label.toLowerCase()} ({golden.from}–{golden.to} giờ).</span><button type="button" className="life-text-button" onClick={() => { const [h, m] = golden.start.split(':').map(Number), end = `${String(h + Math.floor((m + 25) / 60)).padStart(2, '0')}:${String((m + 25) % 60).padStart(2, '0')}`; say(plan.apply([blockChange(null, day, { start: golden.start, end, title: GOLDEN_TITLE, source: 'custom', sourceId: null, done: false })]), `Đã thêm 25 phút tập trung lúc ${golden.start}.`); }}>Thêm 25 phút lúc {golden.start}</button></div>}
    {gaps.length > 0 && <p className="life-caption day-plan-gaps">Khoảng trống: {gaps.slice(0, 3).map(g => <button type="button" key={g.start} className="life-text-button" onClick={() => setDraft({ ...blank(g.start), end: g.end })}>{g.start}–{g.end}</button>)}</p>}
    {draft ? <div className="records-card day-plan-form">
      <label>Việc<input maxLength={120} value={draft.title} placeholder="Đi chợ, học tiếng Anh, gọi về nhà…" onChange={e => setDraft({ ...draft, title: e.target.value, source: 'custom', sourceId: null, error: '' })} /></label>
      <div className="day-plan-times"><label>Bắt đầu<input type="time" value={draft.start} onChange={e => setDraft({ ...draft, start: e.target.value, error: '' })} /></label><label>Kết thúc (tuỳ chọn)<input type="time" value={draft.end} onChange={e => setDraft({ ...draft, end: e.target.value, error: '' })} /></label></div>
      {!draft.end && <p className="life-caption">Không ghi giờ kết thúc thì tính là 30 phút khi kiểm tra trùng giờ.</p>}
      {draft.error && <p className="habits-error" role="alert">{draft.error}</p>}
      <div className="life-actions"><button type="button" className="life-secondary" onClick={() => setDraft(null)}>Huỷ</button><button type="button" className="life-primary" onClick={save}>{draft.id ? 'Lưu' : 'Thêm vào giờ này'}</button></div>
    </div> : <button type="button" className="life-secondary commit-add" onClick={() => setDraft(blank(rows.length ? rows[rows.length - 1].data.end ?? rows[rows.length - 1].data.start : '08:00'))}><Plus size={17} aria-hidden="true" />Thêm khung giờ</button>}
    {picks.length > 0 && <><h4 className="ledger-subhead">Kéo việc có sẵn vào giờ</h4><div className="life-chips day-plan-picks">{picks.map(p => <button type="button" key={p.source + p.id} onClick={() => setDraft({ ...(draft ?? blank()), title: p.title, source: p.source, sourceId: p.id, error: '' })}>{p.title}<small> · {BLOCK_SOURCE_LABELS[p.source]}</small></button>)}</div></>}
    <details className="commit-form-more day-plan-templates"><summary><LayoutTemplate size={15} aria-hidden="true" /> Mẫu tuần ({templates.length})</summary>
      <p className="life-caption">Lưu các khung giờ của tuần {shortDate(monday)} – {shortDate(addDays(monday, 6))} thành mẫu, rồi áp lại cho tuần khác. Khung trùng giờ đã xếp sẽ được bỏ qua.</p>
      <div className="day-plan-tpl-save"><input maxLength={60} value={tplName} placeholder="Tên mẫu: Tuần đi làm" aria-label="Tên mẫu" onChange={e => setTplName(e.target.value)} /><button type="button" className="life-secondary" onClick={saveTemplate}>Lưu mẫu</button></div>
      {templates.map(t => <div key={t.id} className="day-plan-tpl"><span><strong>{t.data.name}</strong><small>{t.data.blocks.length} khung giờ</small></span>
        <button type="button" className="life-text-button" onClick={() => applyTpl(t, mondayOf(today))}>Tuần này</button>
        <button type="button" className="life-text-button" onClick={() => applyTpl(t, addDays(mondayOf(today), 7))}>Tuần sau</button>
        <button type="button" className="coach-dismiss" aria-label={`Xoá mẫu ${t.data.name}`} onClick={() => say(plan.apply([{ id: t.id, deleted: true }]), `Đã xoá mẫu ${t.data.name}.`)}><Trash2 size={15} /></button>
      </div>)}
    </details>
    {message && <p className="life-caption" role="status">{message}</p>}
    <LifeSyncCard space={plan} what="khung giờ trong ngày" stored="Các khung giờ đã xếp và mẫu tuần" notify={setMessage} />
  </LifeDialog>;
}
