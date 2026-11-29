'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Flag, HeartHandshake, Mail, MailOpen } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import type { useLifeSpace } from './use-life-space';
import { AREAS, type ScoreBooks } from '../lib/self-score';
import { WEEKLY_DEFS, WEEKLY_TARGET, letterReadChange, letterViews, missingLetters, weeklyChange, weeklyView } from '../lib/coach';
import { COMMIT_EXAMPLES, COMMIT_TARGETS, commitChange, commitDelete, commitView } from '../lib/week-commit';
import { WEEKLY_AREAS, type WeekCommitment } from '../lib/life-spaces';

type Space = ReturnType<typeof useLifeSpace>;
const short = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const areaLabel = (key: string) => AREAS.find(a => a.key === key)?.label ?? key;

// Hộp thư Cò: thư tổng kết tuần và tháng, viết một lần rồi giữ lại.
// The opening greeting is the same in every letter, so the list shows what comes after it.
const preview = (body: string) => { const text = body.replace(/^Chào bạn, Cò đây\.[^.]*\.\s*/, '').replace(/\s+/g, ' '); return text.length > 120 ? text.slice(0, 118).trimEnd() + '…' : text; };
export function LettersPanel({ coach, books, today }: { coach: Space; books: ScoreBooks; today: string }) {
  const letters = useMemo(() => letterViews(coach.items), [coach.items]);
  const [openId, setOpenId] = useState<string | null>(null);
  const wrote = useRef(false);
  useEffect(() => { if (wrote.current) return; wrote.current = true; const add = missingLetters({ ...books, coach: coach.items }, today); if (add.length) coach.apply(add); }, [books, coach, today]);
  const open = letters.find(l => l.id === openId) ?? null;
  const read = (id: string) => { setOpenId(id); const row = letters.find(l => l.id === id); if (row && !row.data.read) coach.apply([letterReadChange(row)]); };
  const unread = letters.filter(l => !l.data.read).length;
  return <section className="life-records" aria-label="Thư của Cò">
    <div className="circle-summary"><Mail size={20} aria-hidden="true" /><span><strong>{letters.length ? `${letters.length} lá thư${unread ? ` · ${unread} chưa đọc` : ''}` : 'Hộp thư đang trống'}</strong><small>Sau mỗi tuần và mỗi tháng có dữ liệu, Cò viết một lá thư tổng kết từ chính sổ của bạn.</small></span></div>
    <ul className="commit-list coach-letters">{letters.map(l => <li key={l.id} data-unread={!l.data.read || undefined}><button type="button" className="commit-main" onClick={() => read(l.id)}><span><strong>{l.data.read ? <MailOpen size={15} aria-hidden="true" /> : <Mail size={15} aria-hidden="true" />} {l.data.title}</strong><small>{preview(l.data.body)}</small></span>{l.data.score !== null && <span className="due-chip" data-tone={l.data.score >= 70 ? 'done' : undefined}>{l.data.score} điểm</span>}</button></li>)}</ul>
    {!letters.length && <p className="commit-empty">Ghi thói quen, chi tiêu hay nước uống trong tuần này, sang tuần Cò sẽ gửi lá thư đầu tiên.</p>}
    {open && <LifeDialog title={open.data.title} onClose={() => setOpenId(null)} className="habits-sheet article-sheet" scrollBody footer={<div className="life-actions"><button type="button" className="life-primary" onClick={() => setOpenId(null)}>Đóng</button></div>}>
      <p className="life-caption">{open.data.periodLabel} · Cò viết ngày {short(open.data.createdDate)}</p>
      {open.data.body.split('\n\n').map((p, i) => <p key={i} className="article-para">{p}</p>)}
    </LifeDialog>}
  </section>;
}

// Thử thách theo tuần: lấy mảng yếu nhất làm việc của tuần.
export function WeeklyChallengeCard({ goals, books, today }: { goals: Space; books: ScoreBooks; today: string }) {
  const v = useMemo(() => weeklyView({ ...books, goals: goals.items }, today), [books, goals.items, today]);
  const [message, setMessage] = useState('');
  if (!v.challenge) return <div className="weekly-card" data-state="empty"><Flag size={20} aria-hidden="true" /><div><strong>Thử thách tuần</strong><p>Ghi thêm dữ liệu vài ngày, Cò sẽ đề xuất thử thách cho mảng còn yếu.</p></div></div>;
  const def = WEEKLY_DEFS[v.challenge.area], status = v.challenge.status;
  const respond = (accept: boolean) => { const r = goals.apply([weeklyChange(v.monday, { ...v.challenge!, status: accept ? 'accepted' : 'declined' })]); setMessage(r.ok ? (accept ? 'Đã nhận thử thách tuần này. Cố lên!' : 'Đã bỏ qua tuần này.') : r.reason); };
  return <div className="weekly-card" data-state={v.done ? 'done' : status}>
    <Flag size={20} aria-hidden="true" />
    <div>
      <span className="habits-kicker">THỬ THÁCH TUẦN · {areaLabel(v.challenge.area).toUpperCase()} · CÒN {v.daysLeft} NGÀY</span>
      <strong>{def.title}</strong>
      <p>{def.text} Đích: mảng {areaLabel(v.challenge.area).toLowerCase()} đạt {WEEKLY_TARGET} điểm.{v.challenge.basedOn === 'last' && status === 'suggested' ? ' Gợi ý vì đây là mảng thấp nhất tuần trước.' : ''}</p>
      {status === 'accepted' && <><i className="ledger-bar" data-limit><b style={{ width: Math.min(100, Math.round((v.score ?? 0) / WEEKLY_TARGET * 100)) + '%' }} /></i><small>{v.done ? `Xong! Mảng này đang ${v.score} điểm.` : `Đang ${v.score ?? 0}/${WEEKLY_TARGET} điểm.`}</small></>}
      <div className="ritual-actions">{status !== 'accepted' && <button type="button" className="life-primary" onClick={() => respond(true)}>Nhận thử thách</button>}{status === 'suggested' && <button type="button" className="life-text-button" onClick={() => respond(false)}>Để tuần sau</button>}{status === 'declined' && <small>Bạn đã bỏ qua tuần này.</small>}</div>
      {v.history.length > 0 && <small className="weekly-history">Đã đạt {v.completedCount} tuần. Gần đây: {v.history.slice(0, 3).map(h => `tuần ${short(h.monday)} ${h.completed ? 'đạt' : 'chưa đạt'}`).join(', ')}.</small>}
      {message && <small role="status">{message}</small>}
    </div>
  </div>;
}

// Cam kết tuần: một câu tự viết, một mảng và mốc điểm; cuối tuần điểm mảng đó cho biết đã giữ lời chưa.
export function CommitCard({ goals, books, today }: { goals: Space; books: ScoreBooks; today: string }) {
  const v = useMemo(() => commitView({ ...books, goals: goals.items }, today), [books, goals.items, today]);
  const [form, setForm] = useState<(WeekCommitment & { error: string }) | null>(null);
  const [message, setMessage] = useState('');
  const save = () => {
    if (!form) return;
    if (!form.text.trim()) { setForm({ ...form, error: 'Viết một câu cam kết cụ thể, ví dụ như dòng gợi ý.' }); return; }
    const r = goals.apply([commitChange(v.monday, { text: form.text.trim(), area: form.area, target: form.target })]);
    if (r.ok) { setForm(null); setMessage('Đã ghi cam kết tuần này.'); } else setForm({ ...form, error: r.reason });
  };
  const c = v.current;
  return <div className="records-card commit-card" data-met={c?.met || undefined}>
    <h3><HeartHandshake size={18} aria-hidden="true" />Cam kết tuần {short(v.monday)} – {short(v.sunday)}</h3>
    {c ? <>
      <blockquote>“{c.text}”</blockquote>
      <small className="life-caption">Mảng {areaLabel(c.area).toLowerCase()} · mốc {c.target} điểm · còn {v.daysLeft} ngày</small>
      <i className="ledger-bar" data-limit><b style={{ width: Math.min(100, Math.round((c.score ?? 0) / c.target * 100)) + '%' }} /></i>
      <p className="life-caption">{c.score === null ? 'Mảng này chưa có dữ liệu trong tuần.' : c.met ? `Đã tới mốc: ${c.score}/${c.target} điểm. Giữ nhịp tới hết tuần nhé.` : `Đang ${c.score}/${c.target} điểm.`}</p>
      <div className="ritual-actions"><button type="button" className="life-text-button" onClick={() => setForm({ ...c, error: '' })}>Sửa</button><button type="button" className="life-text-button" onClick={() => { const r = goals.apply([commitDelete(v.monday)]); setMessage(r.ok ? 'Đã xoá cam kết tuần này.' : r.reason); }}>Xoá</button></div>
    </> : <>
      <p className="life-caption">Tự viết một lời hứa nhỏ cho tuần này. Cuối tuần, điểm của mảng bạn chọn cho biết đã giữ lời hay chưa.</p>
      <button type="button" className="life-primary commit-add" onClick={() => setForm({ text: '', area: 'habits', target: 70, error: '' })}>Viết cam kết tuần này</button>
    </>}
    {v.pastCount > 0 && <small className="weekly-history">Đã giữ lời {v.metCount}/{v.pastCount} tuần. Gần đây: {v.history.slice(0, 3).map(h => `tuần ${short(h.monday)} ${h.met ? 'đạt' : h.final === null ? 'chưa có dữ liệu' : `${h.final}/${h.c.target}`}`).join(', ')}.</small>}
    {message && <small role="status">{message}</small>}
    {form && <LifeDialog title="Cam kết tuần này" onClose={() => setForm(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setForm(null)}>Huỷ</button><button type="button" className="life-primary" onClick={save}>Lưu cam kết</button></div>}>
      <fieldset className="life-scale"><legend>Mảng muốn giữ</legend><div className="life-chips">{WEEKLY_AREAS.map(a => <button type="button" key={a} className={form.area === a ? 'selected' : ''} aria-pressed={form.area === a} onClick={() => setForm({ ...form, area: a })}>{areaLabel(a)}</button>)}</div></fieldset>
      <label>Lời cam kết<textarea rows={3} maxLength={200} value={form.text} placeholder={COMMIT_EXAMPLES[form.area]} onChange={e => setForm({ ...form, text: e.target.value, error: '' })} /></label>
      <fieldset className="life-scale"><legend>Mốc điểm của mảng cuối tuần</legend><div className="life-chips">{COMMIT_TARGETS.map(t => <button type="button" key={t} className={form.target === t ? 'selected' : ''} aria-pressed={form.target === t} onClick={() => setForm({ ...form, target: t })}>{t} điểm</button>)}</div></fieldset>
      <p className="life-caption">Mốc vừa sức dễ giữ hơn mốc cao. Điểm mảng được tính như ở thẻ Điểm Tự Lập.</p>
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
  </div>;
}
