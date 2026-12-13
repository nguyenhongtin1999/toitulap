'use client';
import { useMemo, useState } from 'react';
import { Check, ChevronRight, ClipboardList, Pill, Plus, Stethoscope } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { TextExport } from './everyday-shared';
import { WaterEnergyPanel } from './wellness-panel';
import { useLifeSpace } from './use-life-space';
import { TodayTileCard, type TodayTile } from './motion-expand';
import { APPOINTMENT_KINDS, MED_SLOTS, METRIC_TYPES, type Appointment, type HealthMetric, type LifeChange, type MedSlot } from '../lib/life-spaces';
import { APPOINTMENT_LABELS, METRIC_INFO, SLOT_LABELS, appointmentChange, decimal, deleteMedicine, dosesOn, healthToday, hoursText, medChange, medViews, metricChange, metricText, metricsByType, pastAppointments, sleepChange, sleepMinutes, sleepWeek, symptomChange, symptomViews, toggleDose, upcomingVisits, vaccinations, vaccineChange, visitSummary, addDays } from '../lib/health-records';
import { dayKey } from '../lib/habits';
import { WorkoutPanel } from './workout-panel';
import { CorrelationPanel, NapPanel, SleepRegularityCard } from './wellbeing-health';
import { emergencyFilled, emergencyOf, emergencyText } from '../lib/wellbeing-more';

// Tóm tắt mang đi khám: thẻ khẩn cấp (nếu đã điền) đứng đầu, rồi phần sổ sức khoẻ.
const summaryWithCard = (items: Parameters<typeof visitSummary>[0], today: string) => { const card = emergencyOf(items); return [emergencyFilled(card) ? emergencyText(card!) : '', visitSummary(items, today)].filter(Boolean).join('\n\n'); };
import { DreamPanel } from './me-dream';
import { isPlayEdition, PLAY_METRIC_TYPES, PLAY_RECORD_TABS } from '../lib/store-edition';
import { BodyPanel, EnergyHourPanel, HealthCsvButton, PillWeekPanel, SickPlanPanel, WaterSchedulePanel } from './health-more';

type Tab = 'meds' | 'visits' | 'metrics' | 'symptoms' | 'sleep' | 'water' | 'workout' | 'insights';
const TABS: [Tab, string][] = [['meds', 'Thuốc'], ['water', 'Nước & năng lượng'], ['sleep', 'Giấc ngủ'], ['workout', 'Tập luyện'], ['visits', 'Lịch hẹn'], ['metrics', 'Chỉ số'], ['symptoms', 'Triệu chứng'], ['insights', 'Tương quan']];
// A card elsewhere (Hôm nay) can ask the book to open on one tab.
const opening: { tab: Tab | null } = { tab: null };
export const openHealthTab = (tab: Tab) => { opening.tab = tab; };
// Bản Google Play chỉ có Nước & năng lượng, Giấc ngủ và Cân nặng (xem lib/store-edition.ts).
const visibleTabs = (): [Tab, string][] => isPlayEdition() ? TABS.filter(([id]) => (PLAY_RECORD_TABS as readonly string[]).includes(id)).map(([id, label]) => [id, id === 'metrics' ? 'Cân nặng' : label]) : TABS;
const takeOpening = (): Tab => { const tabs = visibleTabs(), wanted = opening.tab ?? 'meds'; opening.tab = null; return tabs.some(([id]) => id === wanted) ? wanted : tabs[0][0]; };
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const longDate = (day: string) => `${shortDate(day)}/${day.slice(0, 4)}`;
const num = (raw: string) => { const t = raw.trim().replace(',', '.'); return t && /^\d+(\.\d+)?$/.test(t) ? Number(t) : null; };
const Chip = ({ tone, children }: { tone: string; children: string }) => <span className="due-chip" data-tone={tone}>{children}</span>;
const Scale = ({ label, value, onChange, low, high }: { label: string; value: number | null; onChange: (v: number | null) => void; low: string; high: string }) => <fieldset className="life-scale"><legend>{label}</legend><div>{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-pressed={value === n} className={value === n ? 'selected' : ''} onClick={() => onChange(value === n ? null : n)}>{n}</button>)}</div><small><span>{low}</span><span>{high}</span></small></fieldset>;
const Footer = ({ onDelete, onCancel, onSave }: { onDelete?: () => void; onCancel: () => void; onSave: () => void }) => <div className="life-actions">{onDelete ? <button type="button" className="life-secondary" onClick={onDelete}>Xoá</button> : <button type="button" className="life-secondary" onClick={onCancel}>Huỷ</button>}<button type="button" className="life-primary" onClick={onSave}>Lưu</button></div>;

type MedForm = { id: string | null; name: string; dosage: string; slots: MedSlot[]; startDate: string; endDate: string; expiry: string; note: string; active: boolean; times: Partial<Record<MedSlot, string>>; error: string };
type ApptForm = { id: string | null; title: string; kind: Appointment['kind']; date: string; time: string; place: string; note: string; done: boolean; error: string };
type VaxForm = { id: string | null; name: string; dose: string; date: string; place: string; nextDate: string; note: string; error: string };
type MetricForm = { id: string | null; type: HealthMetric['type']; value: string; value2: string; date: string; time: string; note: string; error: string };
type SymptomForm = { id: string | null; name: string; severity: number | null; start: string; end: string; medication: string; note: string; error: string };
type SleepForm = { day: string; bed: string; wake: string; quality: number | null; nap: string; note: string; error: string };

export function HealthRecords() {
  const health = useLifeSpace('health');
  const today = dayKey(new Date());
  const [tab, setTab] = useState<Tab>(takeOpening);
  const [message, setMessage] = useState('');
  const [med, setMed] = useState<MedForm | null>(null);
  const [appt, setAppt] = useState<ApptForm | null>(null);
  const [vax, setVax] = useState<VaxForm | null>(null);
  const [metric, setMetric] = useState<MetricForm | null>(null);
  const [symptom, setSymptom] = useState<SymptomForm | null>(null);
  const [sleep, setSleep] = useState<SleepForm | null>(null);
  const [summary, setSummary] = useState(false);
  const [erase, setErase] = useState(false);
  const items = health.items;
  const meds = useMemo(() => medViews(items, today), [items, today]);
  const doses = useMemo(() => dosesOn(items, today), [items, today]);
  const visits = useMemo(() => upcomingVisits(items, today), [items, today]);
  const past = useMemo(() => pastAppointments(items, today), [items, today]);
  const vaxes = useMemo(() => vaccinations(items), [items]);
  const play = isPlayEdition(), tabs = visibleTabs(), metricTypes = play ? PLAY_METRIC_TYPES : METRIC_TYPES;
  const metrics = useMemo(() => metricsByType(items).filter(group => (metricTypes as readonly string[]).includes(group.type)), [items, metricTypes]);
  const symptoms = useMemo(() => symptomViews(items, today), [items, today]);
  const week = useMemo(() => sleepWeek(items, today), [items, today]);
  if (!health.ready) return <p role="status">Đang mở sổ sức khoẻ…</p>;
  const apply = (changes: LifeChange[], done: string) => { const r = health.apply(changes); setMessage(r.ok ? done : r.reason); return r.ok; };

  const saveMed = () => {
    if (!med) return;
    const name = med.name.trim();
    if (!name || !med.slots.length || !med.startDate) { setMed({ ...med, error: 'Nhập tên thuốc, chọn ít nhất một buổi và ngày bắt đầu.' }); return; }
    if (med.endDate && med.endDate < med.startDate) { setMed({ ...med, error: 'Ngày dừng phải sau ngày bắt đầu.' }); return; }
    if (apply([medChange(med.id, { name, dosage: med.dosage.trim(), slots: MED_SLOTS.filter(s => med.slots.includes(s)), startDate: med.startDate, endDate: med.endDate || null, expiry: med.expiry || null, note: med.note.trim(), active: med.active, times: Object.fromEntries(med.slots.filter(sl => med.times[sl]).map(sl => [sl, med.times[sl]!])) })], med.id ? 'Đã lưu thuốc.' : `Đã thêm ${name}.`)) setMed(null);
  };
  const saveAppt = () => {
    if (!appt) return;
    const title = appt.title.trim();
    if (!title || !appt.date) { setAppt({ ...appt, error: 'Nhập việc hẹn và ngày.' }); return; }
    if (apply([appointmentChange(appt.id, appt.date, { title, kind: appt.kind, time: appt.time || null, place: appt.place.trim(), note: appt.note.trim(), done: appt.done })], appt.id ? 'Đã lưu lịch hẹn.' : `Đã thêm lịch ${title} ngày ${shortDate(appt.date)}.`)) setAppt(null);
  };
  const saveVax = () => {
    if (!vax) return;
    const name = vax.name.trim();
    if (!name || !vax.date) { setVax({ ...vax, error: 'Nhập tên vắc xin và ngày đã tiêm.' }); return; }
    if (vax.nextDate && vax.nextDate <= vax.date) { setVax({ ...vax, error: 'Ngày mũi tiếp theo phải sau ngày đã tiêm.' }); return; }
    if (apply([vaccineChange(vax.id, vax.date, { name, dose: vax.dose.trim(), place: vax.place.trim(), nextDate: vax.nextDate || null, note: vax.note.trim() })], vax.id ? 'Đã lưu mũi tiêm.' : `Đã ghi ${name}.`)) setVax(null);
  };
  const saveMetric = () => {
    if (!metric) return;
    const value = num(metric.value), value2 = metric.type === 'bp' ? num(metric.value2) : null;
    if (value === null || (metric.type === 'bp' && value2 === null) || !metric.date) { setMetric({ ...metric, error: metric.type === 'bp' ? 'Nhập đủ hai số huyết áp, ví dụ 120 và 80.' : 'Nhập con số đã đo.' }); return; }
    if (!apply([metricChange(metric.id, metric.date, { type: metric.type, value, value2, time: metric.time || null, note: metric.note.trim() })], 'Đã ghi chỉ số.')) { setMetric({ ...metric, error: 'Con số nằm ngoài khoảng có thể đo được. Kiểm tra lại đơn vị.' }); return; }
    setMetric(null);
  };
  const saveSymptom = () => {
    if (!symptom) return;
    const name = symptom.name.trim();
    if (!name || !symptom.severity || !symptom.start) { setSymptom({ ...symptom, error: 'Nhập triệu chứng, mức độ và ngày bắt đầu.' }); return; }
    if (symptom.end && symptom.end < symptom.start) { setSymptom({ ...symptom, error: 'Ngày hết phải sau ngày bắt đầu.' }); return; }
    if (apply([symptomChange(symptom.id, symptom.start, { name, severity: symptom.severity, endDate: symptom.end || null, medication: symptom.medication.trim(), note: symptom.note.trim() })], symptom.id ? 'Đã lưu.' : `Đã ghi ${name}.`)) setSymptom(null);
  };
  const saveSleep = () => {
    if (!sleep) return;
    const nap = sleep.nap.trim() ? Number(sleep.nap) : null;
    if (nap !== null && !(Number.isInteger(nap) && nap >= 0 && nap <= 600)) { setSleep({ ...sleep, error: 'Ngủ trưa nhập số phút, từ 0 đến 600.' }); return; }
    if (!sleep.bed && !sleep.wake && !sleep.quality && nap === null && !sleep.note.trim()) { setSleep({ ...sleep, error: 'Ghi ít nhất giờ ngủ, giờ dậy hoặc chất lượng.' }); return; }
    if (apply([sleepChange(sleep.day, { bed: sleep.bed || null, wake: sleep.wake || null, quality: sleep.quality, napMinutes: nap, note: sleep.note.trim() })], `Đã ghi giấc ngủ đêm trước ${shortDate(sleep.day)}.`)) setSleep(null);
  };
  const openSleep = (day: string) => { const row = week.rows.find(r => r.day === day)?.log; setSleep({ day, bed: row?.bed ?? '', wake: row?.wake ?? '', quality: row?.quality ?? null, nap: row?.napMinutes == null ? '' : String(row.napMinutes), note: row?.note ?? '', error: '' }); };

  return <div className="life-records">
    <div className="commit-tabs records-tabs" role="tablist" aria-label="Phần của sổ">{tabs.map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} onClick={() => { setTab(id); setMessage(''); }}>{label}</button>)}</div>
    {message && <p className="quick-log-result" role="status">{message}</p>}

    {tab === 'meds' && <section aria-label="Thuốc">
      {doses.length > 0 && <div className="records-card"><h3><Pill size={18} aria-hidden="true" />Hôm nay</h3>
        {doses.map(group => <div key={group.slot} className="dose-group"><h4>{SLOT_LABELS[group.slot]}</h4><ul>{group.rows.map(row => <li key={row.id}><button type="button" className="dose-row" aria-pressed={row.taken} onClick={() => apply([toggleDose(row, today)], row.taken ? `Đã bỏ dấu ${row.name} buổi ${SLOT_LABELS[row.slot].toLowerCase()}.` : `Đã đánh dấu ${row.name} buổi ${SLOT_LABELS[row.slot].toLowerCase()}.`)}><span className="dose-box">{row.taken && <Check size={16} aria-hidden="true" />}</span><span><strong>{row.name}</strong>{row.dosage && <small>{row.dosage}</small>}</span></button></li>)}</ul></div>)}
      </div>}
      <ul className="commit-list">{meds.map(view => <li key={view.id} data-done={!view.today || undefined}><button type="button" className="commit-main" onClick={() => setMed({ id: view.id, ...view.med, endDate: view.med.endDate ?? '', expiry: view.med.expiry ?? '', times: view.med.times ?? {}, error: '' })}>
        <span><strong>{view.med.name}</strong><small>{[view.med.dosage, view.med.slots.map(s => SLOT_LABELS[s].toLowerCase() + (view.med.times?.[s] ? ` ${view.med.times[s]}` : '')).join(', '), view.med.endDate ? `đến ${shortDate(view.med.endDate)}` : 'chưa có ngày dừng'].filter(Boolean).join(' · ')}{!view.med.active ? ' · đã ngừng' : ''}</small>{view.planned7 > 0 && <small>7 ngày qua: đánh dấu {view.taken7}/{view.planned7} lần</small>}</span>
        {view.expiry && <Chip tone={view.expiry.tone === 'later' ? 'soon' : view.expiry.tone}>{view.expiry.label}</Chip>}
      </button></li>)}</ul>
      {!meds.length && <p className="commit-empty">Chưa có thuốc nào. Thêm thuốc đang dùng theo đơn để đánh dấu mỗi buổi và mang danh sách khi đi khám.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setMed({ id: null, name: '', dosage: '', slots: ['sang'], startDate: today, endDate: '', expiry: '', note: '', active: true, times: {}, error: '' })}><Plus size={17} aria-hidden="true" />Thêm thuốc</button>
      <PillWeekPanel items={items} apply={apply} today={today} />
      <SickPlanPanel items={items} apply={apply} today={today} />
      <p className="life-caption">App chỉ ghi lại thuốc và lần bạn tự đánh dấu. App không kê thuốc, không tính liều và không dò tương tác; liều dùng theo đơn và hướng dẫn của bác sĩ, dược sĩ.</p>
    </section>}

    {tab === 'visits' && <section aria-label="Lịch hẹn">
      <h3 className="records-subhead">Sắp tới</h3>
      <ul className="commit-list">{visits.map(row => <li key={row.id + row.kind}><button type="button" className="commit-main" onClick={() => { if (row.kind === 'appt') { const a = items.find(i => i.id === row.id)!; const d = a.data as unknown as Appointment; setAppt({ id: row.id, ...d, date: a.day!, time: d.time ?? '', error: '' }); } else { const v = vaxes.find(x => x.id === row.id)!; setVax({ id: v.id, name: v.data.name, dose: v.data.dose, date: v.day!, place: v.data.place, nextDate: v.data.nextDate ?? '', note: v.data.note, error: '' }); } }}>
        <span><strong>{row.title}</strong><small>{longDate(row.date)}{row.detail ? ` · ${row.detail}` : ''}</small></span><Chip tone={row.due.tone}>{row.due.label}</Chip></button>
        {row.kind === 'appt' && <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => { const a = items.find(i => i.id === row.id)!; apply([appointmentChange(row.id, a.day!, { ...(a.data as unknown as Appointment), done: true })], 'Đã đánh dấu đã đi khám.'); }}>Đã đi</button></div>}
      </li>)}</ul>
      {!visits.length && <p className="commit-empty">Không có lịch hẹn sắp tới.</p>}
      <div className="records-two"><button type="button" className="life-secondary" onClick={() => setAppt({ id: null, title: '', kind: 'kham', date: today, time: '', place: '', note: '', done: false, error: '' })}><Stethoscope size={17} aria-hidden="true" />Thêm lịch khám</button><button type="button" className="life-secondary" onClick={() => setVax({ id: null, name: '', dose: '', date: today, place: '', nextDate: '', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Ghi mũi tiêm</button></div>
      {vaxes.length > 0 && <><h3 className="records-subhead">Đã tiêm</h3><ul className="records-plain">{vaxes.map(v => <li key={v.id}><button type="button" onClick={() => setVax({ id: v.id, name: v.data.name, dose: v.data.dose, date: v.day!, place: v.data.place, nextDate: v.data.nextDate ?? '', note: v.data.note, error: '' })}><span><strong>{v.data.name}{v.data.dose ? ` · ${v.data.dose}` : ''}</strong><small>{longDate(v.day!)}{v.data.place ? ` · ${v.data.place}` : ''}</small></span><ChevronRight size={16} aria-hidden="true" /></button></li>)}</ul></>}
      {past.length > 0 && <><h3 className="records-subhead">Đã qua</h3><ul className="records-plain">{past.slice(0, 20).map(a => <li key={a.id}><button type="button" onClick={() => setAppt({ id: a.id, ...a.data, date: a.day!, time: a.data.time ?? '', error: '' })}><span><strong>{a.data.title}</strong><small>{longDate(a.day!)} · {APPOINTMENT_LABELS[a.data.kind]}{a.data.done ? '' : ' · chưa đánh dấu đã đi'}</small></span><ChevronRight size={16} aria-hidden="true" /></button></li>)}</ul></>}
    </section>}

    {tab === 'metrics' && <section aria-label="Chỉ số">
      <BodyPanel items={items} apply={apply} />
      <div className="life-chips">{metricTypes.map(type => <button type="button" key={type} onClick={() => setMetric({ id: null, type, value: '', value2: '', date: today, time: '', note: '', error: '' })}><Plus size={14} aria-hidden="true" />{METRIC_INFO[type].label}</button>)}</div>
      {metrics.map(group => { const info = METRIC_INFO[group.type], last = group.rows[0]!, line = group.rows.slice(0, 14).reverse(); const vals = line.map(r => r.metric.value), min = Math.min(...vals), max = Math.max(...vals); return <div key={group.type} className="records-card metric-card">
        <header><span><small>{info.label}</small><strong>{metricText(last.metric)} <em>{info.unit}</em></strong><small>{longDate(last.day)}{last.metric.time ? ` · ${last.metric.time}` : ''} · {group.rows.length} lần đo</small></span>
          {line.length >= 2 && <svg viewBox="0 0 120 40" className="metric-line" aria-label={`${line.length} lần đo gần nhất`} role="img"><polyline fill="none" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={line.map((r, i) => `${(i / (line.length - 1)) * 116 + 2},${max === min ? 20 : 36 - ((r.metric.value - min) / (max - min)) * 32}`).join(' ')} /></svg>}</header>
        <ul className="records-plain">{group.rows.slice(0, 5).map(r => <li key={r.id}><button type="button" onClick={() => setMetric({ id: r.id, type: r.metric.type, value: decimal(r.metric.value), value2: r.metric.value2 == null ? '' : String(r.metric.value2), date: r.day, time: r.metric.time ?? '', note: r.metric.note, error: '' })}><span><strong>{metricText(r.metric)} {info.unit}</strong><small>{longDate(r.day)}{r.metric.time ? ` · ${r.metric.time}` : ''}{r.metric.note ? ` · ${r.metric.note}` : ''}</small></span><ChevronRight size={16} aria-hidden="true" /></button></li>)}</ul>
      </div>; })}
      {!metrics.length && <p className="commit-empty">{play ? 'Bấm Cân nặng ở trên để ghi lần cân đầu tiên.' : 'Chọn một chỉ số ở trên để ghi lần đo đầu tiên.'}</p>}
      <p className="life-caption">{play ? 'App chỉ lưu số bạn tự ghi.' : 'App chỉ lưu số bạn đo, không đánh giá cao hay thấp. Khi đi khám, mang các lần đo để bác sĩ xem cùng.'}</p>
    </section>}

    {tab === 'symptoms' && <section aria-label="Triệu chứng">
      <ul className="commit-list">{symptoms.map(view => <li key={view.id} data-done={!view.ongoing || undefined}><button type="button" className="commit-main" onClick={() => setSymptom({ id: view.id, name: view.symptom.name, severity: view.symptom.severity, start: view.start, end: view.symptom.endDate ?? '', medication: view.symptom.medication, note: view.symptom.note, error: '' })}>
        <span><strong>{view.symptom.name}</strong><small>Mức {view.symptom.severity}/5 · từ {shortDate(view.start)}{view.ongoing ? ` · ngày thứ ${view.days}` : ` đến ${shortDate(view.symptom.endDate!)} (${view.days} ngày)`}{view.symptom.medication ? ` · đã dùng ${view.symptom.medication}` : ''}</small></span>
        {view.ongoing ? <Chip tone="soon">Đang có</Chip> : <Chip tone="done">Đã hết</Chip>}</button>
        {view.ongoing && <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => apply([symptomChange(view.id, view.start, { ...view.symptom, endDate: today })], `Đã ghi ${view.symptom.name} hết hôm nay.`)}>Đã hết</button></div>}
      </li>)}</ul>
      {!symptoms.length && <p className="commit-empty">Ghi khi có triệu chứng: bắt đầu từ ngày nào, mức độ, đã dùng gì. Đi khám sẽ dễ kể lại hơn.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setSymptom({ id: null, name: '', severity: null, start: today, end: '', medication: '', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Ghi triệu chứng</button>
      <p className="life-caption">Triệu chứng nặng lên, kéo dài hoặc bạn thấy lo: liên hệ cơ sở y tế. Trường hợp khẩn cấp gọi 113 hoặc 115.</p>
    </section>}

    {tab === 'sleep' && <section aria-label="Giấc ngủ">
      <div className="records-card"><header className="sleep-head"><span><small>Trung bình 7 đêm</small><strong>{week.average === null ? 'Chưa có' : hoursText(week.average)}</strong></span>{week.bedSpread !== null && <span><small>Giờ đi ngủ lệch nhau</small><strong>{week.bedSpread < 60 ? `${week.bedSpread} phút` : hoursText(week.bedSpread)}</strong></span>}</header>
        <ul className="sleep-bars">{week.rows.map(row => <li key={row.day}><button type="button" onClick={() => openSleep(row.day)} aria-label={`Đêm trước ${shortDate(row.day)}: ${row.minutes ? hoursText(row.minutes) : 'chưa ghi'}`}><i><b style={{ height: row.minutes ? Math.min(100, Math.round(row.minutes / 600 * 100)) + '%' : '0' }} /></i><small>{row.day === today ? 'Nay' : shortDate(row.day)}</small></button></li>).reverse()}</ul>
      </div>
      <button type="button" className="life-secondary commit-add" onClick={() => openSleep(today)}><Plus size={17} aria-hidden="true" />Ghi giấc ngủ đêm qua</button>
      <p className="life-caption">Chạm một cột để ghi hoặc sửa đêm đó. Ngày ghi là buổi sáng bạn thức dậy.</p>
      <SleepRegularityCard items={items} today={today} />
      <NapPanel items={items} today={today} apply={apply} />
      <DreamPanel space={health} today={today} notify={setMessage} />
    </section>}

    {tab === 'water' && <><WaterEnergyPanel items={items} today={today} apply={apply} /><WaterSchedulePanel items={items} apply={apply} today={today} /><EnergyHourPanel items={items} today={today} /></>}

    <div className="records-tools">{!play && <button type="button" className="life-secondary" onClick={() => setSummary(true)}><ClipboardList size={17} aria-hidden="true" />Tóm tắt để mang đi khám</button>}<HealthCsvButton items={items} /></div>
    {tab === 'insights' && <CorrelationPanel health={items} today={today} />}
    {tab === 'workout' && <WorkoutPanel space={health} today={today} notify={setMessage} />}

    <LifeSyncCard space={health} what="sổ sức khoẻ" stored={play ? 'Cân nặng, giấc ngủ, giấc mơ, nước và pin năng lượng' : 'Thuốc, lần đánh dấu uống, lịch hẹn, mũi tiêm, chỉ số, triệu chứng, giấc ngủ, giấc mơ, pin năng lượng và buổi tập'} notify={setMessage} />
    {items.length > 0 && <button type="button" className="life-text-button records-erase" onClick={() => setErase(true)}>Xoá toàn bộ sổ sức khoẻ</button>}

    {summary && <LifeDialog title="Tóm tắt sức khoẻ" onClose={() => setSummary(false)} className="habits-sheet" scrollBody><p className="life-caption">Do bạn tự ghi. Mở cho nhân viên y tế xem cùng, hoặc sao chép, tải về bên dưới.</p><pre className="records-summary">{summaryWithCard(items, today)}</pre><TextExport title="Tóm tắt sức khoẻ" text={summaryWithCard(items, today)} /></LifeDialog>}
    {erase && <LifeDialog title="Xoá toàn bộ sổ sức khoẻ?" onClose={() => setErase(false)} footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setErase(false)}>Giữ lại</button><button type="button" className="life-primary" onClick={() => { if (apply(items.map(item => ({ id: item.id, deleted: true as const })), 'Đã xoá toàn bộ sổ sức khoẻ.')) setErase(false); }}>Xoá hết</button></div>}><p>{items.length} mục trên máy này{health.mode === 'account' ? ' và trong tài khoản' : ''} sẽ bị xoá. Không hoàn tác được.</p></LifeDialog>}

    {med && <LifeDialog title={med.id ? 'Sửa thuốc' : 'Thêm thuốc'} onClose={() => setMed(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setMed(null)} onSave={saveMed} onDelete={med.id ? () => { if (apply(deleteMedicine(items, med.id!), `Đã xoá ${med.name} và các lần đánh dấu.`)) setMed(null); } : undefined} />}>
      <label>Tên thuốc<input maxLength={80} value={med.name} placeholder="Tên trên đơn hoặc vỉ thuốc" onChange={e => setMed({ ...med, name: e.target.value, error: '' })} /></label>
      <label>Liều theo đơn (tuỳ chọn)<input maxLength={60} value={med.dosage} placeholder="1 viên, sau ăn…" onChange={e => setMed({ ...med, dosage: e.target.value })} /></label>
      <fieldset className="life-scale"><legend>Uống vào buổi</legend><div className="life-chips">{MED_SLOTS.map(slot => <button type="button" key={slot} aria-pressed={med.slots.includes(slot)} className={med.slots.includes(slot) ? 'selected' : ''} onClick={() => setMed({ ...med, slots: med.slots.includes(slot) ? med.slots.filter(s => s !== slot) : [...med.slots, slot], error: '' })}>{SLOT_LABELS[slot]}</button>)}</div></fieldset>
      {med.slots.length > 0 && <div className="dose-times">{MED_SLOTS.filter(sl => med.slots.includes(sl)).map(sl => <label key={sl}>Giờ uống buổi {SLOT_LABELS[sl].toLowerCase()} (tuỳ chọn)<input type="time" value={med.times[sl] ?? ''} onChange={e => setMed({ ...med, times: { ...med.times, [sl]: e.target.value } })} /></label>)}</div>}
      <label>Bắt đầu<input type="date" value={med.startDate} onChange={e => setMed({ ...med, startDate: e.target.value, error: '' })} /></label>
      <label>Dừng (nếu đơn ghi số ngày)<input type="date" min={med.startDate} value={med.endDate} onChange={e => setMed({ ...med, endDate: e.target.value, error: '' })} /></label>
      <label>Hạn dùng trên vỉ, hộp (tuỳ chọn)<input type="date" value={med.expiry} onChange={e => setMed({ ...med, expiry: e.target.value })} /></label>
      <label>Ghi chú<input maxLength={300} value={med.note} placeholder="Bác sĩ kê, lý do dùng…" onChange={e => setMed({ ...med, note: e.target.value })} /></label>
      {med.id && <label className="commit-check"><input type="checkbox" checked={!med.active} onChange={e => setMed({ ...med, active: !e.target.checked })} />Đã ngừng dùng</label>}
      {med.error && <p className="habits-error" role="alert">{med.error}</p>}
    </LifeDialog>}

    {appt && <LifeDialog title={appt.id ? 'Sửa lịch hẹn' : 'Lịch khám'} onClose={() => setAppt(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setAppt(null)} onSave={saveAppt} onDelete={appt.id ? () => { if (apply([{ id: appt.id!, deleted: true }], 'Đã xoá lịch hẹn.')) setAppt(null); } : undefined} />}>
      <label>Việc hẹn<input maxLength={80} value={appt.title} placeholder="Tái khám dạ dày, lấy kết quả…" onChange={e => setAppt({ ...appt, title: e.target.value, error: '' })} /></label>
      <label>Loại<select value={appt.kind} onChange={e => setAppt({ ...appt, kind: e.target.value as Appointment['kind'] })}>{APPOINTMENT_KINDS.map(k => <option key={k} value={k}>{APPOINTMENT_LABELS[k]}</option>)}</select></label>
      <label>Ngày<input type="date" value={appt.date} onChange={e => setAppt({ ...appt, date: e.target.value, error: '' })} /></label>
      <label>Giờ (tuỳ chọn)<input type="time" value={appt.time} onChange={e => setAppt({ ...appt, time: e.target.value })} /></label>
      <label>Nơi khám<input maxLength={120} value={appt.place} placeholder="Bệnh viện, phòng khám, số phòng…" onChange={e => setAppt({ ...appt, place: e.target.value })} /></label>
      <label>Cần mang, cần hỏi<input maxLength={300} value={appt.note} placeholder="Nhịn ăn, mang kết quả cũ, thẻ BHYT…" onChange={e => setAppt({ ...appt, note: e.target.value })} /></label>
      {appt.id && <label className="commit-check"><input type="checkbox" checked={appt.done} onChange={e => setAppt({ ...appt, done: e.target.checked })} />Đã đi khám</label>}
      {appt.error && <p className="habits-error" role="alert">{appt.error}</p>}
    </LifeDialog>}

    {vax && <LifeDialog title={vax.id ? 'Sửa mũi tiêm' : 'Ghi mũi tiêm'} onClose={() => setVax(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setVax(null)} onSave={saveVax} onDelete={vax.id ? () => { if (apply([{ id: vax.id!, deleted: true }], 'Đã xoá mũi tiêm.')) setVax(null); } : undefined} />}>
      <label>Vắc xin<input maxLength={80} value={vax.name} placeholder="Cúm, viêm gan B, HPV…" onChange={e => setVax({ ...vax, name: e.target.value, error: '' })} /></label>
      <label>Mũi (tuỳ chọn)<input maxLength={40} value={vax.dose} placeholder="Mũi 1, nhắc lại…" onChange={e => setVax({ ...vax, dose: e.target.value })} /></label>
      <label>Ngày đã tiêm<input type="date" max={today} value={vax.date} onChange={e => setVax({ ...vax, date: e.target.value, error: '' })} /></label>
      <label>Nơi tiêm<input maxLength={120} value={vax.place} onChange={e => setVax({ ...vax, place: e.target.value })} /></label>
      <label>Hẹn mũi tiếp theo (theo phiếu tiêm)<input type="date" min={vax.date ? addDays(vax.date, 1) : undefined} value={vax.nextDate} onChange={e => setVax({ ...vax, nextDate: e.target.value, error: '' })} /></label>
      {vax.error && <p className="habits-error" role="alert">{vax.error}</p>}
    </LifeDialog>}

    {metric && <LifeDialog title={`${metric.id ? 'Sửa' : 'Ghi'} ${METRIC_INFO[metric.type].label.toLowerCase()}`} onClose={() => setMetric(null)} className="habits-sheet" footer={<Footer onCancel={() => setMetric(null)} onSave={saveMetric} onDelete={metric.id ? () => { if (apply([{ id: metric.id!, deleted: true }], 'Đã xoá lần đo.')) setMetric(null); } : undefined} />}>
      {metric.type === 'bp'
        ? <div className="records-two"><label>Tâm thu (số trên)<input inputMode="numeric" value={metric.value} placeholder="120" onChange={e => setMetric({ ...metric, value: e.target.value, error: '' })} /></label><label>Tâm trương (số dưới)<input inputMode="numeric" value={metric.value2} placeholder="80" onChange={e => setMetric({ ...metric, value2: e.target.value, error: '' })} /></label></div>
        : <label>{METRIC_INFO[metric.type].label} ({METRIC_INFO[metric.type].unit})<input inputMode="decimal" value={metric.value} placeholder={METRIC_INFO[metric.type].hint} onChange={e => setMetric({ ...metric, value: e.target.value, error: '' })} /></label>}
      <div className="records-two"><label>Ngày<input type="date" max={today} value={metric.date} onChange={e => setMetric({ ...metric, date: e.target.value })} /></label><label>Giờ (tuỳ chọn)<input type="time" value={metric.time} onChange={e => setMetric({ ...metric, time: e.target.value })} /></label></div>
      <label>Ghi chú<input maxLength={200} value={metric.note} placeholder="Sau ăn, đo ở nhà thuốc…" onChange={e => setMetric({ ...metric, note: e.target.value })} /></label>
      {metric.error && <p className="habits-error" role="alert">{metric.error}</p>}
    </LifeDialog>}

    {symptom && <LifeDialog title={symptom.id ? 'Sửa triệu chứng' : 'Ghi triệu chứng'} onClose={() => setSymptom(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setSymptom(null)} onSave={saveSymptom} onDelete={symptom.id ? () => { if (apply([{ id: symptom.id!, deleted: true }], 'Đã xoá.')) setSymptom(null); } : undefined} />}>
      <label>Triệu chứng<input maxLength={80} value={symptom.name} placeholder="Đau đầu, ho, sốt…" onChange={e => setSymptom({ ...symptom, name: e.target.value, error: '' })} /></label>
      <Scale label="Mức độ bạn cảm thấy" value={symptom.severity} onChange={severity => setSymptom({ ...symptom, severity, error: '' })} low="Nhẹ" high="Rất khó chịu" />
      <div className="records-two"><label>Bắt đầu<input type="date" max={today} value={symptom.start} onChange={e => setSymptom({ ...symptom, start: e.target.value, error: '' })} /></label><label>Hết (nếu đã hết)<input type="date" max={today} value={symptom.end} onChange={e => setSymptom({ ...symptom, end: e.target.value, error: '' })} /></label></div>
      <label>Đã dùng gì (tuỳ chọn)<input maxLength={120} value={symptom.medication} onChange={e => setSymptom({ ...symptom, medication: e.target.value })} /></label>
      <label>Hoàn cảnh, ghi chú<input maxLength={300} value={symptom.note} placeholder="Sau khi ăn, khi trời lạnh…" onChange={e => setSymptom({ ...symptom, note: e.target.value })} /></label>
      {symptom.error && <p className="habits-error" role="alert">{symptom.error}</p>}
    </LifeDialog>}

    {sleep && <LifeDialog title={`Giấc ngủ, sáng ${shortDate(sleep.day)}`} onClose={() => setSleep(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setSleep(null)} onSave={saveSleep} onDelete={week.rows.find(r => r.day === sleep.day)?.log ? () => { if (apply([{ id: `sl-${sleep.day.replace(/-/g, '')}`, deleted: true }], 'Đã xoá.')) setSleep(null); } : undefined} />}>
      <div className="records-two"><label>Đi ngủ lúc<input type="time" value={sleep.bed} onChange={e => setSleep({ ...sleep, bed: e.target.value, error: '' })} /></label><label>Thức dậy lúc<input type="time" value={sleep.wake} onChange={e => setSleep({ ...sleep, wake: e.target.value, error: '' })} /></label></div>
      {sleep.bed && sleep.wake && sleepMinutes({ bed: sleep.bed, wake: sleep.wake }) !== null && <p className="life-caption">Khoảng {hoursText(sleepMinutes({ bed: sleep.bed, wake: sleep.wake })!)}.</p>}
      <Scale label="Ngủ có ngon không" value={sleep.quality} onChange={quality => setSleep({ ...sleep, quality, error: '' })} low="Rất tệ" high="Rất ngon" />
      <label>Ngủ trưa (phút, tuỳ chọn)<input inputMode="numeric" value={sleep.nap} placeholder="20" onChange={e => setSleep({ ...sleep, nap: e.target.value.replace(/\D/g, '').slice(0, 3), error: '' })} /></label>
      <label>Ghi chú<input maxLength={200} value={sleep.note} placeholder="Thức giấc giữa đêm, uống cà phê muộn…" onChange={e => setSleep({ ...sleep, note: e.target.value })} /></label>
      {sleep.error && <p className="habits-error" role="alert">{sleep.error}</p>}
    </LifeDialog>}
  </div>;
}

// Hôm nay: medicines still to mark and visits within a week. Hidden when there is nothing.
// Góc Sức khoẻ trên Hôm nay: dùng chung cho thẻ đứng riêng và ô trong lưới bento.
export function useHealthTodayTile(today: string, onOpen: () => void): TodayTile | null {
  const health = useLifeSpace('health');
  const view = useMemo(() => healthToday(health.items, today), [health.items, today]);
  const [notice, setNotice] = useState('');
  if (!health.ready || (!view.total && !view.visits.length)) return null;
  const left = view.total ? `Còn ${view.left}/${view.total} liều thuốc` : '';
  const visit = view.visits[0];
  return {
    id: 'health', className: 'health-today', title: 'Sức khoẻ hôm nay', short: 'Sức khoẻ', icon: Pill, colors: ['#FF7AA2', '#FF8A5B'],
    count: view.total > 0 ? `${view.total - view.left}/${view.total}` : undefined,
    line: [view.total && !view.left ? 'Đã uống đủ thuốc hôm nay' : left, visit ? `${visit.title} · ${visit.due.label}` : ''].filter(Boolean).join(' · '),
    body: <>
    {view.doses.length > 0 && <ul>{view.doses.flatMap(group => group.rows.map(row => <li key={row.id}><button type="button" className="dose-row" aria-pressed={row.taken} onClick={() => { const r = health.apply([toggleDose(row, today)]); setNotice(r.ok ? '' : r.reason); }}><span className="dose-box">{row.taken && <Check size={16} aria-hidden="true" />}</span><span><strong>{row.name}</strong><small>{SLOT_LABELS[group.slot]}{row.dosage ? ` · ${row.dosage}` : ''}</small></span></button></li>))}</ul>}
    {view.visits.map(row => <button type="button" key={row.id + row.kind} className="health-today-visit" onClick={onOpen}><Stethoscope size={16} aria-hidden="true" /><span><strong>{row.title}</strong><small>{longDate(row.date)}{row.detail ? ` · ${row.detail}` : ''}</small></span><span className="due-chip" data-tone={row.due.tone}>{row.due.label}</span></button>)}
    {notice && <p className="habits-error" role="alert">{notice}</p>}
    </>,
    footer: <button type="button" className="life-text-button" onClick={onOpen}>Mở Sổ sức khoẻ</button>,
    openLabel: 'Mở Sổ sức khoẻ', onOpen,
  };
}
export function HealthTodayCard({ today, onOpen }: { today: string; onOpen: () => void }) {
  const tile = useHealthTodayTile(today, onOpen);
  return tile ? <TodayTileCard tile={tile} /> : null;
}
