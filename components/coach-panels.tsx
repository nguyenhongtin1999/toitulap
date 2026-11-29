'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Flag, Mail, MailOpen } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import type { useLifeSpace } from './use-life-space';
import { AREAS, type ScoreBooks } from '../lib/self-score';
import { WEEKLY_DEFS, WEEKLY_TARGET, letterReadChange, letterViews, missingLetters, weeklyChange, weeklyView } from '../lib/coach';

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
