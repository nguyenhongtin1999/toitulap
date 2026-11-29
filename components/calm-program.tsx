'use client';
import { useState } from 'react';
import { Check, Lock, Sparkles } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { useLifeSpace } from './use-life-space';
import { CALM_DAYS, calmChange, calmComplete, calmRunOf, calmStart, calmState, type CalmTool } from '../lib/calm-program';
import { dayKey } from '../lib/habits';
import type { MoodView } from '../content/mood-catalog';

const TOOL_LABELS: Record<CalmTool, string> = { relax: 'Thả lỏng', atmosphere: 'Không khí', release: 'Xả lòng', friends: 'Cùng bạn', step: 'Một bước' };
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;

// Góc Bình Yên 7 ngày: một chủ đề mỗi ngày, một việc nhỏ trong Tâm trạng và một câu hỏi để viết.
export function CalmProgram({ onNavigate }: { onNavigate: (view: MoodView) => void }) {
  const space = useLifeSpace('mood');
  const today = dayKey(new Date());
  const [answer, setAnswer] = useState('');
  const [edit, setEdit] = useState<{ day: number; text: string } | null>(null);
  const [restart, setRestart] = useState(false);
  const [message, setMessage] = useState('');
  if (!space.ready) return null;
  const run = calmRunOf(space.items), state = calmState(run, today);
  const save = (next: Parameters<typeof calmChange>[0], done: string) => { const r = space.apply([calmChange(next)]); setMessage(r.ok ? done : r.reason); return r.ok; };

  if (!state.started) return <section className="mood-card calm-program" aria-label="Góc Bình Yên 7 ngày">
    <span className="mood-meta calm-kicker"><Sparkles size={15} aria-hidden="true" />GÓC BÌNH YÊN · 7 NGÀY</span>
    <h3>Bảy ngày, mỗi ngày một điều nhẹ nhàng.</h3>
    <p>Mỗi ngày mở một chủ đề, một việc nhỏ trong Tâm trạng và một câu hỏi để viết vài dòng. Ngày lỡ có thể làm bù theo thứ tự, không cần vội.</p>
    <div className="calm-themes">{CALM_DAYS.map(d => <span key={d.day}><b>{d.day}</b>{d.theme}</span>)}</div>
    <div className="mood-actions"><button className="mood-primary" onClick={() => save(calmStart(today, null), 'Ngày 1 đã mở. Bắt đầu nhẹ nhàng thôi.')}>Bắt đầu từ hôm nay</button></div>
    <p className="mood-meta">Câu trả lời lưu trong sổ Tâm trạng trên máy này, chỉ lên tài khoản khi bạn bật lưu.</p>
    {message && <p className="mood-meta" role="status">{message}</p>}
  </section>;

  const current = state.days.find(d => d.status === 'open') ?? null;
  const nextLocked = !current && !state.finished ? state.days.find(d => d.day === state.nextDay) ?? null : null;
  const complete = () => {
    if (!current) return;
    const r = calmComplete(state.run, current.day, answer, today);
    if (!r.ok) { setMessage(r.reason); return; }
    if (save(r.run, r.finished ? 'Bạn đã đi hết 7 ngày bình yên.' : `Xong ngày ${current.day}. ${current.day < state.unlockedDay ? 'Ngày tiếp theo đã mở.' : 'Mai mở ngày tiếp theo.'}`)) setAnswer('');
  };
  return <section className="mood-card calm-program" aria-label="Góc Bình Yên 7 ngày">
    <span className="mood-meta calm-kicker"><Sparkles size={15} aria-hidden="true" />GÓC BÌNH YÊN · {state.finished ? 'ĐÃ ĐI HẾT 7 NGÀY' : `NGÀY ${Math.min(state.unlockedDay, 7)}/7`}</span>
    <ol className="calm-dots" aria-label="Tiến độ 7 ngày">{state.days.map(d => <li key={d.day} data-status={d.status} aria-label={`Ngày ${d.day}, ${d.theme}: ${d.status === 'done' ? 'đã xong' : d.status === 'open' ? 'đang mở' : d.status === 'waiting' ? 'chờ làm bù' : `mở ngày ${shortDate(d.opensOn)}`}`}>{d.status === 'done' ? <Check size={13} /> : d.status === 'locked' ? <Lock size={11} /> : d.day}</li>)}</ol>
    {state.behind > 0 && <p className="mood-meta">Bạn đang chậm {state.behind} ngày. Cứ làm bù theo thứ tự, không sao cả.</p>}
    {current && <div className="calm-day">
      <h3>Ngày {current.day} · {current.theme}</h3>
      <p>{current.intro}</p>
      <div className="calm-activity"><span>Việc nhỏ hôm nay</span><p>{current.activity}</p><button className="mood-secondary" onClick={() => onNavigate(current.tool)}>Mở {TOOL_LABELS[current.tool]}</button></div>
      <label className="calm-question">{current.question}<textarea rows={3} maxLength={600} value={answer} placeholder="Vài dòng là đủ" onChange={e => setAnswer(e.target.value)} /></label>
      <div className="mood-actions"><button className="mood-primary" disabled={!answer.trim()} onClick={complete}>Hoàn thành ngày {current.day}</button></div>
    </div>}
    {nextLocked && <div className="calm-day"><h3>Đã xong hôm nay</h3><p>Ngày {nextLocked.day} · {nextLocked.theme} sẽ mở vào {shortDate(nextLocked.opensOn)}. Hẹn bạn ngày mai.</p></div>}
    {state.finished && <div className="calm-day"><h3>Bạn đã đi hết 7 ngày.</h3><p>Từ {shortDate(state.run.startDate)} tới {shortDate(state.run.finishedAt!)}, bạn đã viết {state.completed} câu trả lời. Đọc lại khi cần, hoặc đi lại hành trình khi muốn.{state.run.completedRuns > 1 ? ` Đây là lần thứ ${state.run.completedRuns} bạn đi trọn.` : ''}</p></div>}
    {state.completed > 0 && <ul className="calm-answers">{state.days.filter(d => d.status === 'done').map(d => <li key={d.day}><button onClick={() => setEdit({ day: d.day, text: d.answer })}><strong>Ngày {d.day} · {d.theme}</strong><span>{d.answer}</span></button></li>)}</ul>}
    {!restart ? <button className="mood-link calm-restart" onClick={() => setRestart(true)}>{state.finished ? 'Đi lại từ đầu' : 'Bắt đầu lại từ ngày 1'}</button>
      : <div className="calm-confirm"><p>Câu trả lời của lượt này sẽ được xoá, ngày 1 mở lại từ hôm nay.</p><div className="mood-actions"><button className="mood-secondary" onClick={() => setRestart(false)}>Giữ nguyên</button><button className="mood-primary" onClick={() => { if (save(calmStart(today, state.run), 'Đã bắt đầu lại từ ngày 1.')) { setRestart(false); setAnswer(''); } }}>Bắt đầu lại</button></div></div>}
    {message && <p className="mood-meta" role="status">{message}</p>}
    {edit && <LifeDialog title={`Ngày ${edit.day} · ${CALM_DAYS[edit.day - 1].theme}`} onClose={() => setEdit(null)} footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setEdit(null)}>Đóng</button><button type="button" className="life-primary" onClick={() => { const r = calmComplete(state.run, edit.day, edit.text, today); if (!r.ok) { setMessage(r.reason); return; } if (save(r.run, 'Đã sửa câu trả lời.')) setEdit(null); }}>Lưu</button></div>}>
      <p className="life-caption">{CALM_DAYS[edit.day - 1].question}</p>
      <label>Câu trả lời<textarea rows={5} maxLength={600} value={edit.text} onChange={e => setEdit({ ...edit, text: e.target.value })} /></label>
    </LifeDialog>}
  </section>;
}
