'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Droplets, HeartPulse, Phone, Pill, Plus, Scale, Settings2, Sparkles, Trash2 } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { useLifeSpace } from './use-life-space';
import { useMealWater } from './wellness-panel';
import { RECIPES } from '../content/meal-catalog';
import { dayKey } from '../lib/habits';
import { addDays, dosesOn, toggleDose, SLOT_LABELS } from '../lib/health-records';
import { mondayOf } from '../lib/self-score';
import type { LifeChange, LifeItem, SickPlan, WaterPlan } from '../lib/life-spaces';
import { BMI_BANDS, BMI_SOURCE, GOLDEN_MIN_SAMPLES, SICK_PLAN_EMPTY, bodyChange, bodyView, comma, goalTooLow, energyByHour, healthCsv, pillToggle, pillWeek, sickMode, sickPlan, sickPlanChange, sickSwitch, sickTouch, toggleWaterSlot, waterPlanChange, waterPlanProblem, waterSlotView } from '../lib/health-more';

type Apply = (changes: LifeChange[], done: string) => boolean;
const short = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const nowHHMM = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const numIn = (raw: string) => { const t = raw.trim().replace(',', '.'); return t && /^\d+(\.\d+)?$/.test(t) ? Number(t) : null; };
const WEEK = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

// ---------------------------------------------------------------- BMI & cân nặng mục tiêu (tab Chỉ số)
export function BodyPanel({ items, apply }: { items: readonly LifeItem[]; apply: Apply }) {
  const v = useMemo(() => bodyView(items), [items]);
  const [form, setForm] = useState<{ height: string; goal: string; error: string } | null>(null);
  const save = () => {
    if (!form) return;
    const heightCm = form.height.trim() ? numIn(form.height) : null, goalKg = form.goal.trim() ? numIn(form.goal) : null;
    if ((form.height.trim() && (heightCm === null || heightCm < 100 || heightCm > 250)) || (form.goal.trim() && (goalKg === null || goalKg < 20 || goalKg > 300))) { setForm({ ...form, error: 'Chiều cao 100–250 cm, cân nặng mục tiêu 20–300 kg.' }); return; }
    if (goalKg !== null && heightCm === null) { setForm({ ...form, error: 'Nhập chiều cao để đặt cân nặng mục tiêu.' }); return; }
    if (goalKg !== null && heightCm !== null && goalTooLow(goalKg, heightCm)) { setForm({ ...form, error: 'Mục tiêu này thấp hơn mức cân nặng khoẻ mạnh của người lớn (BMI dưới 18,5), nên app không đặt. Hãy hỏi bác sĩ hoặc chuyên gia dinh dưỡng về mức phù hợp với bạn.' }); return; }
    if (apply([bodyChange({ heightCm, goalKg })], 'Đã lưu.')) setForm(null);
  };
  const lo = Math.min(...v.series.map(s => s.bmi)) - 0.5, hi = Math.max(...v.series.map(s => s.bmi)) + 0.5;
  return <div className="records-card body-panel">
    <header className="body-head"><h3><Scale size={18} aria-hidden="true" />BMI & cân nặng mục tiêu</h3><button type="button" className="life-icon" aria-label="Sửa chiều cao và mục tiêu" onClick={() => setForm({ height: v.profile.heightCm ? comma(v.profile.heightCm) : '', goal: v.profile.goalKg ? comma(v.profile.goalKg) : '', error: '' })}><Settings2 size={17} /></button></header>
    {!v.profile.heightCm ? <p className="life-caption">Nhập chiều cao để tính BMI từ lần cân gần nhất.</p>
      : !v.latest ? <p className="life-caption">Ghi cân nặng ở mục Cân nặng bên dưới để tính BMI.</p>
      : <>
        <div className="body-bmi"><strong>{comma(v.bmi!)}</strong><span>BMI từ {comma(v.latest.kg)} kg · cao {comma(v.profile.heightCm)} cm</span></div>
        <ol className="bmi-scale" aria-label="Thang BMI người lớn của WHO">{BMI_BANDS.map((b, i) => <li key={b.label} data-on={v.band === i || undefined}><b>{b.label}</b><small>{i === 0 ? '< 18,5' : i === 3 ? '≥ 30' : `${comma(BMI_BANDS[i - 1].max)}–${comma(b.max - 0.1)}`}</small></li>)}</ol>
        <p className="life-caption">BMI chỉ là con số tham khảo chung cho người lớn, không tính cơ bắp, tuổi hay vóc người, và không thay thế lời khuyên của bác sĩ. Với người châu Á, WHO gợi ý thêm mốc 23 và 27,5 để chú ý sớm. <a href={BMI_SOURCE} target="_blank" rel="noreferrer">Nguồn</a></p>
        {v.series.length > 1 && <ol className="bmi-bars" aria-label={`BMI ${v.series.length} lần cân gần nhất`}>{v.series.map((s, i) => <li key={i} data-mid={s.bmi >= 18.5 && s.bmi < 25 || undefined}><i style={{ height: Math.round(25 + (s.bmi - lo) / (hi - lo) * 75) + '%' }} /><span className="day-visually-hidden">{short(s.day)}: {comma(s.bmi)}</span></li>)}</ol>}
      </>}
    {v.goalBlocked && <p className="life-caption body-goal-note" role="note">Mục tiêu cân nặng đã lưu thấp hơn mức khoẻ mạnh của người lớn hoặc chưa có chiều cao, nên app không theo dõi tiến độ. Sửa mục tiêu, hoặc hỏi bác sĩ, chuyên gia dinh dưỡng về mức phù hợp.</p>}
    {v.goal && <div className="body-goal"><i className="ledger-bar" data-limit><b style={{ width: v.goal.pct + '%' }} /></i>
      <p className="life-caption">Mục tiêu {comma(v.goal.target)} kg: {v.goal.left === 0 ? 'đã tới.' : v.goal.left > 0 ? `còn ${comma(v.goal.left)} kg (đi được ${v.goal.pct}% từ lần cân đầu).` : `đã qua mục tiêu ${comma(-v.goal.left)} kg.`}</p></div>}
    {form && <LifeDialog title="Chiều cao & mục tiêu" onClose={() => setForm(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-primary" onClick={save}>Lưu</button></div>}>
      <label>Chiều cao (cm)<input inputMode="decimal" value={form.height} placeholder="165" onChange={e => setForm({ ...form, height: e.target.value, error: '' })} /></label>
      <label>Cân nặng mục tiêu (kg, tuỳ chọn)<input inputMode="decimal" value={form.goal} placeholder="Để trống nếu không đặt" onChange={e => setForm({ ...form, goal: e.target.value, error: '' })} /></label>
      <p className="life-caption">Nếu muốn đổi cân nặng nhiều, nên hỏi bác sĩ hoặc chuyên gia dinh dưỡng về mức phù hợp với bạn.</p>
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
  </div>;
}

// ---------------------------------------------------------------- Lịch uống nước theo khung (tab Nước & năng lượng)
export function WaterSchedulePanel({ items, apply, today }: { items: readonly LifeItem[]; apply: Apply; today: string }) {
  const water = useMealWater();
  const v = useMemo(() => waterSlotView(items, water.goal, today, nowHHMM()), [items, water.goal, today]);
  const [form, setForm] = useState<(WaterPlan & { error: string }) | null>(null);
  const tick = (index: number, ml: number) => {
    const t = toggleWaterSlot(items, today, index, ml);
    if (!water.ready) return;
    if (apply([t.change], t.deltaMl > 0 ? `Đã cộng ${t.deltaMl} ml.` : `Đã bỏ ${-t.deltaMl} ml.`)) water.add(today, t.deltaMl);
  };
  const save = () => { if (!form) return; const problem = waterPlanProblem(form); if (problem) { setForm({ ...form, error: problem }); return; } if (apply([waterPlanChange({ wake: form.wake, sleep: form.sleep, count: form.count })], 'Đã lưu lịch uống nước.')) setForm(null); };
  return <div className="records-card water-slots">
    <header className="body-head"><h3><Droplets size={18} aria-hidden="true" />Lịch uống nước</h3><button type="button" className="life-icon" aria-label="Sửa giờ thức, giờ ngủ, số khung" onClick={() => setForm({ ...v.plan, error: '' })}><Settings2 size={17} /></button></header>
    <p className="life-caption">{v.done === v.slots.length ? 'Đủ các khung hôm nay.' : v.next ? `Khung tiếp theo ${v.next.time} · khoảng ${v.next.ml} ml · đã xong ${v.done}/${v.slots.length}.` : ''}</p>
    <ul className="water-slot-grid">{v.slots.map(s => <li key={s.index}><button type="button" aria-pressed={s.done} data-next={v.next?.index === s.index || undefined} disabled={!water.ready} onClick={() => tick(s.index, s.ml)}><b>{s.time}</b><small>{s.ml} ml</small></button></li>)}</ul>
    <p className="life-caption">Mốc {water.goal.toLocaleString('vi-VN')} ml chia đều {v.plan.count} khung từ {v.plan.wake} đến trước {v.plan.sleep}. Chạm một khung là cộng phần nước đó vào hôm nay; chạm lại để bỏ.</p>
    {form && <LifeDialog title="Lịch uống nước" onClose={() => setForm(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-primary" onClick={save}>Lưu</button></div>}>
      <label>Giờ thức<input type="time" value={form.wake} onChange={e => setForm({ ...form, wake: e.target.value, error: '' })} /></label>
      <label>Giờ ngủ<input type="time" value={form.sleep} onChange={e => setForm({ ...form, sleep: e.target.value, error: '' })} /></label>
      <label>Số khung<select value={form.count} onChange={e => setForm({ ...form, count: Number(e.target.value), error: '' })}>{[4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => <option key={n} value={n}>{n} khung</option>)}</select></label>
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
  </div>;
}

// ---------------------------------------------------------------- Năng lượng theo giờ & giờ vàng
export function EnergyHourPanel({ items, today }: { items: readonly LifeItem[]; today: string }) {
  const e = useMemo(() => energyByHour(items, today), [items, today]);
  return <div className="records-card energy-hours">
    <h3><Sparkles size={18} aria-hidden="true" />Năng lượng theo giờ</h3>
    <ol className="energy-bands">{e.bands.map(b => <li key={b.key} data-gold={e.golden?.key === b.key || undefined}><i><b style={{ height: b.avg ? Math.round(b.avg / 5 * 100) + '%' : '0%' }} /></i><small>{b.label}</small><em>{b.count ? `${comma(b.avg!)} · ${b.count}` : '–'}</em></li>)}</ol>
    {e.golden ? <p className="life-caption">Giờ vàng của bạn: <b>{e.golden.label.toLowerCase()} ({e.golden.from}–{e.golden.to} giờ)</b>, pin trung bình {comma(e.golden.avg!)}/5. Thử xếp việc khó hay phiên tập trung vào khung này. Đây là mẫu hình từ những gì bạn ghi, không phải quy luật.</p>
      : <><i className="ledger-bar" data-limit><b style={{ width: Math.min(100, e.samples / GOLDEN_MIN_SAMPLES * 100) + '%' }} /></i><p className="life-caption">Đã có {e.samples}/{GOLDEN_MIN_SAMPLES} lần ghi kèm giờ. Mỗi lần chạm mức pin, app ghi luôn giờ đó; đủ 10 lần sẽ thấy khung giờ bạn khoẻ nhất.</p></>}
  </div>;
}

// ---------------------------------------------------------------- Hộp thuốc tuần (tab Thuốc)
export function PillWeekPanel({ items, apply, today }: { items: readonly LifeItem[]; apply: Apply; today: string }) {
  const [monday, setMonday] = useState(() => mondayOf(today));
  const w = useMemo(() => pillWeek(items, monday, today), [items, monday, today]);
  if (!w.rows.length) return null;
  const thisWeek = mondayOf(today);
  return <div className="records-card pill-week">
    <header className="body-head"><h3><Pill size={18} aria-hidden="true" />Hộp thuốc tuần</h3>
      <span className="pill-nav"><button type="button" className="life-icon" aria-label="Tuần trước" onClick={() => setMonday(addDays(monday, -7))}><ChevronLeft size={17} /></button><small>{short(monday)} – {short(addDays(monday, 6))}</small><button type="button" className="life-icon" aria-label="Tuần sau" disabled={monday >= thisWeek} onClick={() => setMonday(addDays(monday, 7))}><ChevronRight size={17} /></button></span></header>
    <div className="pill-grid" role="table" aria-label="Liều thuốc theo ngày">
      <div role="row" className="pill-row pill-head"><span role="columnheader" />{w.days.map((d, i) => <span role="columnheader" key={d} data-today={d === today || undefined}>{WEEK[i]}<small>{Number(d.slice(8, 10))}</small></span>)}</div>
      {w.rows.map(r => <div role="row" className="pill-row" key={r.medId + r.slot}><span role="rowheader"><b>{r.name}</b><small>{r.label}{r.time ? ` ${r.time}` : ''}{r.dosage ? ` · ${r.dosage}` : ''}</small>{r.expired && <em>Đã quá hạn dùng</em>}</span>
        {r.cells.map(c => <span role="cell" key={c.day}><button type="button" data-state={c.state} disabled={c.state === 'future' || c.state === 'off'} aria-label={`${r.name} ${r.label.toLowerCase()} ${short(c.day)}: ${c.state === 'taken' ? 'đã uống' : c.state === 'off' ? 'không dùng' : c.state === 'future' ? 'chưa tới' : 'chưa đánh dấu'}`}
          onClick={() => apply([pillToggle(c, r.medId, r.slot)], c.state === 'taken' ? 'Đã bỏ đánh dấu.' : r.expired ? `Đã đánh dấu. Lưu ý: ${r.name} đã quá hạn dùng ghi trên hộp.` : 'Đã đánh dấu đã uống.')} /></span>)}</div>)}
    </div>
    <p className="life-caption">Tuần này đã uống {w.week ?? 0}% liều tới hôm nay{w.month !== null ? ` · tháng này ${w.month}%` : ''}. Chạm ô của ngày đã qua để ghi bù nếu quên đánh dấu.</p>
  </div>;
}

// ---------------------------------------------------------------- Kế hoạch ngày ốm (tab Thuốc) và thẻ ở Hôm nay
type SickForm = SickPlan & { error: string };
const dishLabel = (ref: string, dishes: readonly LifeItem[]) => ref.startsWith('r:') ? RECIPES.find(r => r.id === ref.slice(2))?.title ?? 'Món đã xoá' : (dishes.find(d => d.id === ref.slice(2))?.data as { name?: string } | undefined)?.name ?? 'Món đã xoá';
export function SickPlanPanel({ items, apply, today }: { items: readonly LifeItem[]; apply: Apply; today: string }) {
  const kitchen = useLifeSpace('kitchen');
  const plan = sickPlan(items), mode = sickMode(items);
  const [form, setForm] = useState<SickForm | null>(null);
  const dishes = kitchen.items.filter(i => i.kind === 'dish');
  const choices = [...RECIPES.filter(r => /cháo|canh|súp|soup|chao|cháo/i.test(r.title) || r.minutes <= 15).slice(0, 10).map(r => ({ ref: `r:${r.id}`, title: r.title })), ...dishes.slice(0, 10).map(d => ({ ref: `d:${d.id}`, title: (d.data as { name: string }).name }))];
  const save = () => {
    if (!form) return;
    const contacts = form.contacts.map(c => ({ ...c, name: c.name.trim(), phone: c.phone.trim(), relation: c.relation.trim() })).filter(c => c.name);
    if (apply([sickPlanChange({ contacts, meds: form.meds.trim(), dishIds: form.dishIds, pause: form.pause.trim() })], 'Đã lưu kế hoạch ngày ốm.')) setForm(null);
  };
  return <div className="records-card sick-panel" data-on={mode.since ? true : undefined}>
    <header className="body-head"><h3><HeartPulse size={18} aria-hidden="true" />Kế hoạch ngày ốm</h3>{plan && <button type="button" className="life-text-button" onClick={() => setForm({ ...plan, error: '' })}>Sửa</button>}</header>
    {plan ? <ul className="records-plain sick-summary">
      {plan.contacts.length > 0 && <li><span>Gọi khi cần</span><b>{plan.contacts.map(c => `${c.name}${c.relation ? ` (${c.relation})` : ''}`).join(', ')}</b></li>}
      {plan.meds && <li><span>Thuốc trong nhà</span><b>{plan.meds}</b></li>}
      {plan.dishIds.length > 0 && <li><span>Món dễ nấu</span><b>{plan.dishIds.map(r => dishLabel(r, dishes)).join(', ')}</b></li>}
      {plan.pause && <li><span>Hoãn lại</span><b>{plan.pause}</b></li>}
    </ul> : <p className="life-caption">Soạn trước lúc còn khoẻ: ai để gọi, thuốc cơ bản trong nhà, vài món dễ nấu, việc gì có thể hoãn. Khi ốm, bật chế độ ngày ốm để trang Hôm nay hiện sẵn những thứ đó.</p>}
    <div className="life-actions sick-actions">
      {!plan && <button type="button" className="life-secondary" onClick={() => setForm({ ...SICK_PLAN_EMPTY, contacts: [{ name: '', phone: '', relation: '' }], error: '' })}><Plus size={16} aria-hidden="true" />Soạn kế hoạch</button>}
      {mode.since ? <button type="button" className="life-primary" onClick={() => apply([sickSwitch(items, today, false)], 'Mừng bạn đã khoẻ lại.')}>Đã khoẻ rồi</button>
        : <button type="button" className="life-secondary" onClick={() => apply([sickSwitch(items, today, true)], 'Đã bật chế độ ngày ốm. Nghỉ ngơi nhé.')}>Bật chế độ ngày ốm</button>}
    </div>
    {mode.days.length > 0 && <p className="life-caption">{mode.since ? `Đang bật từ ${short(mode.since)}. ` : ''}Đã có {mode.days.length} ngày ốm được ghi.</p>}
    <p className="life-caption">Sốt cao, khó thở hay đau dữ dội thì gọi 113, 115 hoặc đến cơ sở y tế gần nhất, đừng chờ.</p>
    {form && <LifeDialog title="Kế hoạch ngày ốm" onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions"><button type="button" className="life-primary" onClick={save}>Lưu</button></div>}>
      <h4 className="ledger-subhead">Người có thể gọi</h4>
      {form.contacts.map((c, i) => <div key={i} className="sick-contact">
        <input aria-label="Tên" maxLength={60} value={c.name} placeholder="Tên" onChange={e => setForm({ ...form, contacts: form.contacts.map((x, j) => j === i ? { ...x, name: e.target.value } : x) })} />
        <input aria-label="Số điện thoại" inputMode="tel" maxLength={20} value={c.phone} placeholder="Số điện thoại" onChange={e => setForm({ ...form, contacts: form.contacts.map((x, j) => j === i ? { ...x, phone: e.target.value } : x) })} />
        <input aria-label="Quan hệ" maxLength={40} value={c.relation} placeholder="Bạn, mẹ, hàng xóm…" onChange={e => setForm({ ...form, contacts: form.contacts.map((x, j) => j === i ? { ...x, relation: e.target.value } : x) })} />
        <button type="button" className="coach-dismiss" aria-label="Bỏ người này" onClick={() => setForm({ ...form, contacts: form.contacts.filter((_, j) => j !== i) })}><Trash2 size={15} /></button>
      </div>)}
      {form.contacts.length < 5 && <button type="button" className="life-text-button" onClick={() => setForm({ ...form, contacts: [...form.contacts, { name: '', phone: '', relation: '' }] })}>Thêm người</button>}
      <label>Thuốc cơ bản trong nhà<textarea rows={2} maxLength={600} value={form.meds} placeholder="Hạ sốt, oresol, nhiệt kế…" onChange={e => setForm({ ...form, meds: e.target.value })} /></label>
      <fieldset className="life-scale"><legend>Món dễ nấu (tối đa 12)</legend><div className="life-chips">{choices.map(c => <button type="button" key={c.ref} aria-pressed={form.dishIds.includes(c.ref)} className={form.dishIds.includes(c.ref) ? 'selected' : ''} onClick={() => setForm({ ...form, dishIds: form.dishIds.includes(c.ref) ? form.dishIds.filter(x => x !== c.ref) : form.dishIds.length < 12 ? [...form.dishIds, c.ref] : form.dishIds })}>{c.title}</button>)}</div></fieldset>
      <label>Việc có thể hoãn<textarea rows={2} maxLength={300} value={form.pause} placeholder="Báo sếp nghỉ, dời buổi tập, nhờ bạn đón đồ…" onChange={e => setForm({ ...form, pause: e.target.value })} /></label>
    </LifeDialog>}
  </div>;
}

/** Đang bật chế độ ngày ốm thì đếm hôm nay, mỗi ngày một lần. Trang Hôm nay và thẻ dưới đây dùng chung. */
export function useSickDay(today: string) {
  const health = useLifeSpace('health'), touched = useRef('');
  useEffect(() => { if (!health.ready || touched.current === today) return; touched.current = today; const c = sickTouch(health.items, today); if (c) health.apply([c]); }, [health.ready, health.items, health, today]);
  return sickMode(health.items);
}
export function SickTodayCard({ today }: { today: string }) {
  const health = useLifeSpace('health'), kitchen = useLifeSpace('kitchen'), mode = useSickDay(today);
  if (!health.ready || !mode.since) return null;
  const plan = sickPlan(health.items), doses = dosesOn(health.items, today), dishes = kitchen.items.filter(i => i.kind === 'dish');
  const day = mode.days.filter(d => d >= mode.since!).length;
  return <section className="today-daily-card sick-today" aria-labelledby="sick-today-title">
    <header><span id="sick-today-title"><HeartPulse size={17} aria-hidden="true" />Ngày ốm thứ {day}</span><button type="button" className="life-text-button" onClick={() => health.apply([sickSwitch(health.items, today, false)])}>Đã khoẻ rồi</button></header>
    <p className="life-caption">Hôm nay chỉ cần nghỉ, uống đủ nước và ăn nhẹ.{plan?.pause ? ` Có thể hoãn: ${plan.pause.charAt(0).toLowerCase() + plan.pause.slice(1).replace(/[.。]+$/, '')}.` : ''}</p>
    {plan && plan.contacts.length > 0 && <ul className="sick-call">{plan.contacts.map((c, i) => <li key={i}><a href={c.phone ? `tel:${c.phone.replace(/\s/g, '')}` : undefined}><Phone size={14} aria-hidden="true" />{c.name}{c.relation ? ` · ${c.relation}` : ''}</a></li>)}</ul>}
    {doses.length > 0 && <ul>{doses.flatMap(g => g.rows).map(row => <li key={row.id}><button type="button" className="today-daily-check" aria-pressed={row.taken} aria-label={`${row.taken ? 'Bỏ đánh dấu' : 'Đánh dấu đã uống'} ${row.name}`} onClick={() => health.apply([toggleDose(row, today)])}><Pill size={14} aria-hidden="true" /></button><span>{row.name}<small className="today-daily-sub">{SLOT_LABELS[row.slot]}{row.dosage ? ` · ${row.dosage}` : ''}</small></span></li>)}</ul>}
    {plan && plan.dishIds.length > 0 && <p className="life-caption">Món dễ nấu: {plan.dishIds.map(r => dishLabel(r, dishes)).join(', ')}.</p>}
  </section>;
}

// ---------------------------------------------------------------- Xuất CSV sức khoẻ
export function HealthCsvButton({ items }: { items: readonly LifeItem[] }) {
  const water = useMealWater();
  const [done, setDone] = useState('');
  const run = () => {
    const url = URL.createObjectURL(new Blob([healthCsv(items, water.rows)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `suc-khoe-toi-tu-lap-${dayKey(new Date())}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDone('Đã tạo tệp CSV. Mở bằng Excel, Google Trang tính hoặc Numbers.');
  };
  return <><button type="button" className="life-secondary" onClick={run}><Download size={17} aria-hidden="true" />Xuất CSV sức khoẻ</button>{done && <p className="life-caption" role="status">{done}</p>}</>;
}
