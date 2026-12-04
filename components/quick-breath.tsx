'use client';
import { useEffect, useRef, useState } from 'react';
import { Square, Wind } from 'lucide-react';
import { useLifeSpace } from './use-life-space';
import { calmLogChange, PEACE_LABELS } from '../lib/calm';
import { QUICK_BREATH_MIN, QUICK_BREATH_SECONDS, moodBeforeFromToday, quickBreathLog } from '../lib/tidy-more';

// Thở đều 5-5 trong 60 giây ngay ở Hôm nay. Dừng sớm từ 30 giây vẫn được chấm và ghi thành một phiên Bình Yên;
// dưới 30 giây thì bỏ, không ghi gì.
export function QuickBreath({ today }: { today: string }) {
  const mood = useLifeSpace('mood');
  const [phase, setPhase] = useState<'idle' | 'run' | 'rate'>('idle');
  const [elapsed, setElapsed] = useState(0), [message, setMessage] = useState('');
  const started = useRef(0);
  useEffect(() => {
    if (phase !== 'run') return;
    started.current = performance.now();
    const id = window.setInterval(() => {
      const s = (performance.now() - started.current) / 1000;
      setElapsed(Math.min(QUICK_BREATH_SECONDS, s));
      if (s >= QUICK_BREATH_SECONDS) setPhase('rate');
    }, 250);
    return () => window.clearInterval(id);
  }, [phase]);
  if (!mood.ready) return null;
  const stop = () => {
    if (elapsed >= QUICK_BREATH_MIN) { setPhase('rate'); return; }
    setPhase('idle'); setElapsed(0); setMessage('Chưa đủ 30 giây nên không ghi lại. Lúc nào cần thì thở lại nhé.');
  };
  const save = (peace: number | null) => {
    const log = quickBreathLog(elapsed, moodBeforeFromToday(mood.items, today), peace);
    const r = log ? mood.apply([calmLogChange(today, log)]) : { ok: false, reason: 'Phiên quá ngắn nên không ghi.' };
    setMessage(r.ok ? `Đã ghi ${Math.round(log!.seconds)} giây thở vào Góc Bình Yên.` : r.reason ?? 'Chưa lưu được.');
    setPhase('idle'); setElapsed(0);
  };
  const inhale = Math.floor(elapsed / 5) % 2 === 0, left = Math.max(0, Math.ceil(QUICK_BREATH_SECONDS - elapsed));
  return <div className="quick-breath" data-phase={phase}>
    {phase === 'idle' && <button type="button" className="quick-breath-start" onClick={() => { setMessage(''); setElapsed(0); setPhase('run'); }}><Wind size={17} aria-hidden="true" /><span><strong>Thở 60 giây</strong><small>Nhịp đều: hít 5, thở 5</small></span></button>}
    {phase === 'run' && <div className="quick-breath-run" role="timer" aria-live="polite">
      <i className="quick-breath-orb" aria-hidden="true" />
      <span><strong>{inhale ? 'Hít vào' : 'Thở ra'}</strong><small>Còn {left} giây</small></span>
      <button type="button" className="life-secondary" onClick={stop}><Square size={14} aria-hidden="true" />Dừng</button>
    </div>}
    {phase === 'rate' && <div className="quick-breath-rate">
      <p>Giờ bạn thấy yên đến đâu?</p>
      <div className="peace-rating" role="group" aria-label="Mức bình yên sau khi thở">{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} onClick={() => save(n)}><b>{n}</b><small>{PEACE_LABELS[n]}</small></button>)}</div>
      <button type="button" className="life-text-button" onClick={() => save(null)}>Bỏ qua, chỉ ghi phiên</button>
    </div>}
    {message && <p className="life-caption" role="status">{message}</p>}
  </div>;
}
