'use client';
import { useMemo, useState } from 'react';
import { Dumbbell, Plus, Ticket } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import type { useLifeSpace } from './use-life-space';
import { WORKOUT_KINDS, type LifeChange, type WorkoutPlan } from '../lib/life-spaces';
import { WEEKDAY_LABELS, WEEK_PRESETS, WORKOUT_KIND_LABELS, deletePack, deletePlan, logChange, logFromPlan, packChange, packageViews, planChange, weekdaysText, workoutWeek } from '../lib/workouts';
import { addDays } from '../lib/health-records';
import { ArticleLink } from './life-article';

type Space = ReturnType<typeof useLifeSpace>;
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const mins = (m: number) => m >= 60 ? `${Math.floor(m / 60)} giờ${m % 60 ? ` ${m % 60} phút` : ''}` : `${m} phút`;
const intOf = (raw: string) => /^\d+$/.test(raw.trim()) ? Number(raw.trim()) : null;
const ORDER = [1, 2, 3, 4, 5, 6, 0];
type LogForm = { id: string | null; day: string; name: string; kind: WorkoutPlan['kind']; minutes: string; planId: string | null; packageId: string | null; note: string; error: string };
type PlanForm = { id: string | null; name: string; kind: WorkoutPlan['kind']; weekdays: number[]; minutes: string; note: string; error: string };
type PackForm = { id: string | null; name: string; total: string; usedBefore: string; expiry: string; active: boolean; note: string; error: string };
function Actions({ onDelete, onCancel, onSave }: { onDelete?: () => void; onCancel: () => void; onSave: () => void }) {
  return <div className="life-actions">{onDelete ? <button type="button" className="life-secondary" onClick={onDelete}>Xoá</button> : <button type="button" className="life-secondary" onClick={onCancel}>Huỷ</button>}<button type="button" className="life-primary" onClick={onSave}>Lưu</button></div>;
}

// Sổ tập luyện: lịch tập tuần, buổi đã tập và gói buổi tập tự trừ.
export function WorkoutPanel({ space, today, notify }: { space: Space; today: string; notify: (message: string) => void }) {
  const w = useMemo(() => workoutWeek(space.items, today), [space.items, today]);
  const packs = useMemo(() => packageViews(space.items, today), [space.items, today]);
  const [log, setLog] = useState<LogForm | null>(null);
  const [plan, setPlan] = useState<PlanForm | null>(null);
  const [pack, setPack] = useState<PackForm | null>(null);
  const apply = (changes: LifeChange[], done: string) => { const r = space.apply(changes); notify(r.ok ? done : r.reason); return r.ok; };
  const usable = packs.filter(p => p.usable);
  const peak = Math.max(30, ...w.days.map(d => d.minutes));
  const saveLog = () => {
    if (!log) return;
    const name = log.name.trim() || WORKOUT_KIND_LABELS[log.kind], minutes = intOf(log.minutes);
    if (!minutes || minutes > 1440) { setLog({ ...log, error: 'Ghi số phút đã tập.' }); return; }
    if (apply([logChange(log.id, log.day, { name, kind: log.kind, minutes, planId: log.planId, packageId: log.packageId, note: log.note.trim() })], log.id ? 'Đã lưu buổi tập.' : `Đã ghi ${name} ${minutes} phút.`)) setLog(null);
  };
  const savePlan = () => {
    if (!plan) return;
    const name = plan.name.trim(), minutes = intOf(plan.minutes);
    if (!name || !minutes || minutes > 600) { setPlan({ ...plan, error: 'Ghi tên buổi tập và số phút.' }); return; }
    if (apply([planChange(plan.id, { name, kind: plan.kind, weekdays: plan.weekdays, minutes, note: plan.note.trim() })], 'Đã lưu lịch tập.')) setPlan(null);
  };
  const savePack = () => {
    if (!pack) return;
    const name = pack.name.trim(), total = intOf(pack.total), usedBefore = pack.usedBefore.trim() ? intOf(pack.usedBefore) : 0;
    if (!name || !total || usedBefore === null || usedBefore > total) { setPack({ ...pack, error: 'Ghi tên gói, tổng số buổi và số buổi đã dùng (không quá tổng).' }); return; }
    if (apply([packChange(pack.id, { name, total, usedBefore, expiry: pack.expiry || null, active: pack.active, note: pack.note.trim() })], 'Đã lưu gói buổi tập.')) setPack(null);
  };
  const newLog = (day = today) => setLog({ id: null, day, name: '', kind: 'chay-bo', minutes: '30', planId: null, packageId: null, note: '', error: '' });
  return <section aria-label="Tập luyện" className="workout-panel">
    <div className="circle-battery" data-tone={w.sessions >= Math.max(1, w.plannedSessions) ? 'up' : 'even'}>
      <Dumbbell size={26} aria-hidden="true" />
      <div><span className="habits-kicker">TUẦN NÀY · TỪ {shortDate(w.weekStart)}</span><strong>{w.plannedSessions ? `${w.sessions}/${w.plannedSessions} buổi · ${mins(w.minutes)}` : `${w.sessions} buổi · ${mins(w.minutes)}`}</strong><p>{w.streak > 1 ? `${w.streak} tuần liền có tập. ` : ''}Tháng này {w.monthSessions} buổi, {mins(w.monthMinutes)}.</p></div>
    </div>
    <div className="workout-days" aria-label="7 ngày trong tuần">{w.days.map(d => <div key={d.day} data-today={d.day === today || undefined}><span style={{ height: `${Math.round(d.minutes / peak * 100)}%` }} data-done={d.minutes > 0 || undefined} /><small>{d.label}</small>{d.planned > 0 && <i aria-label="có lịch tập" />}</div>)}</div>
    {w.dueToday.length > 0 && <div className="circle-hints">{w.dueToday.map(p => <button type="button" key={p.id} onClick={() => apply([logFromPlan(p, today, usable.length === 1 ? usable[0]!.id : null)], `Đã ghi ${p.data.name}.${usable.length === 1 ? ` Trừ 1 buổi gói ${usable[0]!.data.name}.` : ''}`)}><span><strong>Hôm nay: {p.data.name}</strong><small>{WORKOUT_KIND_LABELS[p.data.kind]} · {p.data.minutes} phút · chạm khi tập xong</small></span><Plus size={16} aria-hidden="true" /></button>)}</div>}
    <button type="button" className="life-primary commit-add" onClick={() => newLog()}><Plus size={17} aria-hidden="true" />Ghi buổi tập</button>
    {w.byKind.length > 0 && <div className="life-chips workout-kinds">{w.byKind.map(k => <span key={k.kind}>{WORKOUT_KIND_LABELS[k.kind]} · {k.count} buổi · {mins(k.minutes)}</span>)}</div>}

    <h3 className="records-subhead">Lịch tập tuần</h3>
    <ul className="records-plain">{w.plans.map(p => <li key={p.id}><button type="button" onClick={() => setPlan({ id: p.id, ...p.data, minutes: String(p.data.minutes), error: '' })}><span><strong>{p.data.name}</strong><small>{weekdaysText(p.data.weekdays)} · {p.data.minutes} phút · {WORKOUT_KIND_LABELS[p.data.kind]}</small></span></button></li>)}</ul>
    {!w.plans.length && <><p className="commit-empty">Chọn vài buổi cố định mỗi tuần. Đến ngày, app nhắc ở đây và bạn chạm một lần là ghi xong.</p><div className="life-chips">{WEEK_PRESETS.map(pr => <button type="button" key={pr.name} onClick={() => apply(pr.plans.map(pl => planChange(null, pl)), `Đã thêm mẫu “${pr.name}”.`)}><Plus size={14} aria-hidden="true" />{pr.name}</button>)}</div></>}
    <button type="button" className="life-secondary commit-add" onClick={() => setPlan({ id: null, name: '', kind: 'chay-bo', weekdays: [], minutes: '30', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Thêm buổi vào lịch</button>

    <h3 className="records-subhead">Gói buổi tập</h3>
    <ul className="commit-list">{packs.map(p => <li key={p.id} data-done={!p.usable || undefined}><button type="button" className="commit-main" onClick={() => setPack({ id: p.id, name: p.data.name, total: String(p.data.total), usedBefore: String(p.data.usedBefore), expiry: p.data.expiry ?? '', active: p.data.active, note: p.data.note, error: '' })}><span><strong>{p.data.name}</strong><small>Còn {p.left}/{p.data.total} buổi{p.perWeek !== null && p.usable ? ` · cần khoảng ${String(p.perWeek).replace('.', ',')} buổi/tuần để dùng hết` : ''}</small></span><span className="due-chip" data-tone={p.expired ? 'late' : !p.left ? 'done' : p.daysLeft !== null && p.daysLeft <= 14 ? 'soon' : undefined}>{p.expired ? 'Đã hết hạn' : !p.left ? 'Đã dùng hết' : p.data.expiry ? `Hạn ${shortDate(p.data.expiry)}` : 'Không hạn'}</span></button><i className="ledger-bar" data-limit><b style={{ width: Math.round(p.used / p.data.total * 100) + '%' }} /></i></li>)}</ul>
    {!packs.length && <p className="commit-empty">Mua gói gym, yoga hay bơi theo buổi? Ghi lại để biết còn bao nhiêu buổi và hạn dùng.</p>}
    <button type="button" className="life-secondary commit-add" onClick={() => setPack({ id: null, name: '', total: '', usedBefore: '', expiry: '', active: true, note: '', error: '' })}><Ticket size={17} aria-hidden="true" />Thêm gói buổi tập</button>

    <ArticleLink id="tap-luyen" />
    {w.recent.length > 0 && <><h3 className="records-subhead">Đã tập gần đây</h3><ul className="records-plain">{w.recent.map(l => <li key={l.id}><button type="button" onClick={() => setLog({ id: l.id, day: l.day!, name: l.data.name, kind: l.data.kind, minutes: String(l.data.minutes), planId: l.data.planId, packageId: l.data.packageId, note: l.data.note, error: '' })}><span><strong>{l.data.name}</strong><small>{shortDate(l.day!)} · {l.data.minutes} phút · {WORKOUT_KIND_LABELS[l.data.kind]}{l.data.packageId ? ` · trừ gói ${packs.find(p => p.id === l.data.packageId)?.data.name ?? ''}` : ''}</small></span></button></li>)}</ul></>}

    {log && <LifeDialog title={log.id ? 'Buổi tập' : 'Ghi buổi tập'} onClose={() => setLog(null)} className="habits-sheet" scrollBody footer={<Actions onDelete={log.id ? () => { if (apply([{ id: log.id!, deleted: true }], 'Đã xoá buổi tập.')) setLog(null); } : undefined} onCancel={() => setLog(null)} onSave={saveLog} />}>
      <div className="life-chips" role="group" aria-label="Loại">{WORKOUT_KINDS.map(k => <button type="button" key={k} aria-pressed={log.kind === k} className={log.kind === k ? 'selected' : ''} onClick={() => setLog({ ...log, kind: k })}>{WORKOUT_KIND_LABELS[k]}</button>)}</div>
      <label>Tên buổi (tuỳ chọn)<input maxLength={60} value={log.name} placeholder={WORKOUT_KIND_LABELS[log.kind]} onChange={e => setLog({ ...log, name: e.target.value })} /></label>
      <div className="records-two"><label>Ngày<input type="date" value={log.day} max={today} onChange={e => setLog({ ...log, day: e.target.value || today })} /></label><label>Số phút<input inputMode="numeric" value={log.minutes} onChange={e => setLog({ ...log, minutes: e.target.value, error: '' })} /></label></div>
      <div className="life-chips">{[15, 30, 45, 60, 90].map(n => <button type="button" key={n} onClick={() => setLog({ ...log, minutes: String(n), error: '' })}>{n} phút</button>)}</div>
      {(usable.length > 0 || log.packageId) && <label>Trừ vào gói<select value={log.packageId ?? ''} onChange={e => setLog({ ...log, packageId: e.target.value || null })}><option value="">Không trừ gói</option>{packs.filter(p => p.usable || p.id === log.packageId).map(p => <option key={p.id} value={p.id}>{p.data.name} (còn {p.left})</option>)}</select></label>}
      <label>Ghi chú<textarea rows={2} maxLength={200} value={log.note} placeholder="Cảm giác, quãng đường, mức tạ…" onChange={e => setLog({ ...log, note: e.target.value })} /></label>
      {log.error && <p className="habits-error" role="alert">{log.error}</p>}
    </LifeDialog>}
    {plan && <LifeDialog title={plan.id ? 'Buổi trong lịch' : 'Thêm vào lịch tập'} onClose={() => setPlan(null)} className="habits-sheet" scrollBody footer={<Actions onDelete={plan.id ? () => { if (apply(deletePlan(space.items, plan.id!), 'Đã xoá khỏi lịch. Các buổi đã ghi vẫn giữ.')) setPlan(null); } : undefined} onCancel={() => setPlan(null)} onSave={savePlan} />}>
      <label>Tên buổi<input maxLength={60} value={plan.name} placeholder="Chạy bộ sáng, gym đẩy ngực…" onChange={e => setPlan({ ...plan, name: e.target.value, error: '' })} /></label>
      <div className="life-chips" role="group" aria-label="Loại">{WORKOUT_KINDS.map(k => <button type="button" key={k} aria-pressed={plan.kind === k} className={plan.kind === k ? 'selected' : ''} onClick={() => setPlan({ ...plan, kind: k })}>{WORKOUT_KIND_LABELS[k]}</button>)}</div>
      <span className="life-caption">Tập vào các ngày</span>
      <div className="life-chips workout-weekdays" role="group" aria-label="Ngày trong tuần">{ORDER.map(d => <button type="button" key={d} aria-pressed={plan.weekdays.includes(d)} className={plan.weekdays.includes(d) ? 'selected' : ''} onClick={() => setPlan({ ...plan, weekdays: plan.weekdays.includes(d) ? plan.weekdays.filter(x => x !== d) : [...plan.weekdays, d] })}>{WEEKDAY_LABELS[d]}</button>)}</div>
      <label>Số phút mỗi buổi<input inputMode="numeric" value={plan.minutes} onChange={e => setPlan({ ...plan, minutes: e.target.value, error: '' })} /></label>
      <label>Ghi chú<textarea rows={2} maxLength={200} value={plan.note} onChange={e => setPlan({ ...plan, note: e.target.value })} /></label>
      {plan.error && <p className="habits-error" role="alert">{plan.error}</p>}
    </LifeDialog>}
    {pack && <LifeDialog title={pack.id ? pack.name || 'Gói buổi tập' : 'Gói buổi tập'} onClose={() => setPack(null)} className="habits-sheet" scrollBody footer={<Actions onDelete={pack.id ? () => { if (apply(deletePack(space.items, pack.id!), 'Đã xoá gói. Các buổi đã ghi vẫn giữ.')) setPack(null); } : undefined} onCancel={() => setPack(null)} onSave={savePack} />}>
      <label>Tên gói<input maxLength={60} value={pack.name} placeholder="Gói gym 20 buổi" onChange={e => setPack({ ...pack, name: e.target.value, error: '' })} /></label>
      <div className="records-two"><label>Tổng số buổi<input inputMode="numeric" value={pack.total} placeholder="20" onChange={e => setPack({ ...pack, total: e.target.value, error: '' })} /></label><label>Đã dùng trước đó<input inputMode="numeric" value={pack.usedBefore} placeholder="0" onChange={e => setPack({ ...pack, usedBefore: e.target.value, error: '' })} /></label></div>
      <label>Hạn dùng (tuỳ chọn)<input type="date" value={pack.expiry} onChange={e => setPack({ ...pack, expiry: e.target.value })} /></label>
      <div className="life-chips">{[30, 90, 180].map(n => <button type="button" key={n} onClick={() => setPack({ ...pack, expiry: addDays(today, n) })}>{n} ngày nữa</button>)}</div>
      {pack.id && <label className="commit-check"><input type="checkbox" checked={!pack.active} onChange={e => setPack({ ...pack, active: !e.target.checked })} />Đã ngưng dùng gói này</label>}
      <label>Ghi chú<textarea rows={2} maxLength={200} value={pack.note} placeholder="Phòng tập, huấn luyện viên…" onChange={e => setPack({ ...pack, note: e.target.value })} /></label>
      {pack.error && <p className="habits-error" role="alert">{pack.error}</p>}
    </LifeDialog>}
  </section>;
}
