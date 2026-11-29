'use client';
import { useMemo, useState } from 'react';
import { Check, Plus, Syringe } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { PET_CARE_KINDS, type LifeChange, type PetCareItem } from '../lib/life-spaces';
import { PET_CARE_LABELS, careChange, careViews, deletePetMed, foodChange, foodView, markCareDone, petMedChange, petMedViews, toggleDose } from '../lib/pet-care-book';
import { dayKey } from '../lib/habits';

const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}/${day.slice(0, 4)}`;
type CareForm = { id: string | null; kind: PetCareItem['kind']; name: string; dueDate: string; doneDate: string; repeatMonths: number; note: string; error: string };
type MedForm = { id: string | null; name: string; dosesPerDay: number; startDate: string; endDate: string; note: string; error: string };
type FoodForm = { id: string | null; name: string; stock: string; daily: string; error: string };
const SUGGESTED: Record<PetCareItem['kind'], number> = { vaccine: 12, deworm: 3, flea: 1, checkup: 12, other: 0 };

// Lịch tiêm, tẩy giun, thuốc và thức ăn của một bé. Records only; the schedule itself comes from the vet.
export function PetCareBook({ pet, notify }: { pet: { id: string; name: string }; notify: (message: string) => void }) {
  const space = useLifeSpace('petcare');
  const today = dayKey(new Date());
  const care = useMemo(() => careViews(space.items, pet.id, today), [space.items, pet.id, today]);
  const meds = useMemo(() => petMedViews(space.items, pet.id, today), [space.items, pet.id, today]);
  const food = useMemo(() => foodView(space.items, pet.id, today), [space.items, pet.id, today]);
  const [careForm, setCareForm] = useState<CareForm | null>(null);
  const [medForm, setMedForm] = useState<MedForm | null>(null);
  const [foodForm, setFoodForm] = useState<FoodForm | null>(null);
  if (!space.ready) return <p role="status">Đang mở lịch chăm…</p>;
  const apply = (changes: LifeChange[], message: string) => { const r = space.apply(changes); notify(r.ok ? message : r.reason); return r.ok; };
  const done = (view: typeof care.open[number]) => {
    const changes = markCareDone(view, today), next = changes[1] && 'data' in changes[1] ? (changes[1].data as { dueDate: string }).dueDate : null;
    apply(changes, next ? `Đã ghi xong. Lần tới: ${shortDate(next)}.` : 'Đã ghi xong.');
  };
  const saveCare = () => {
    if (!careForm) return;
    const name = careForm.name.trim();
    if (!name || !careForm.dueDate) { setCareForm({ ...careForm, error: 'Nhập tên việc và ngày hẹn.' }); return; }
    if (apply([careChange(careForm.id, { petId: pet.id, kind: careForm.kind, name, dueDate: careForm.dueDate, doneDate: careForm.doneDate || null, repeatMonths: careForm.repeatMonths, note: careForm.note.trim() })], careForm.id ? 'Đã lưu.' : `Đã thêm ${name} cho ${pet.name}.`)) setCareForm(null);
  };
  const saveMed = () => {
    if (!medForm) return;
    const name = medForm.name.trim();
    if (!name || !medForm.startDate) { setMedForm({ ...medForm, error: 'Nhập tên thuốc và ngày bắt đầu.' }); return; }
    if (medForm.endDate && medForm.endDate < medForm.startDate) { setMedForm({ ...medForm, error: 'Ngày dừng phải sau ngày bắt đầu.' }); return; }
    if (apply([petMedChange(medForm.id, { petId: pet.id, name, dosesPerDay: medForm.dosesPerDay, startDate: medForm.startDate, endDate: medForm.endDate || null, note: medForm.note.trim() })], medForm.id ? 'Đã lưu.' : `Đã thêm ${name}.`)) setMedForm(null);
  };
  const saveFood = () => {
    if (!foodForm) return;
    const stock = Number(foodForm.stock), daily = Number(foodForm.daily);
    if (!foodForm.stock || !Number.isInteger(stock) || stock < 0 || stock > 100000 || !Number.isInteger(daily) || daily < 1 || daily > 5000) { setFoodForm({ ...foodForm, error: 'Nhập số gram còn lại và số gram bé ăn mỗi ngày.' }); return; }
    if (apply([foodChange(foodForm.id, { petId: pet.id, name: foodForm.name.trim(), stockGrams: stock, dailyGrams: daily, updatedOn: today })], 'Đã cập nhật thức ăn.')) setFoodForm(null);
  };
  return <div className="life-records pet-care-book">
    <section className="records-card"><h3>Thức ăn còn lại</h3>
      {food ? <><p className="pet-food-line"><strong>{food.daysLeft > 0 ? `Đủ khoảng ${food.daysLeft} ngày` : 'Đã hết hoặc sắp hết'}</strong><span>Còn ~{food.left.toLocaleString('vi-VN')} g{food.food.name ? ` ${food.food.name}` : ''} · bé ăn {food.food.dailyGrams} g/ngày · đếm lần cuối {shortDate(food.food.updatedOn)}</span></p>
        {food.daysLeft <= 5 && <span className="due-chip" data-tone={food.daysLeft <= 2 ? 'late' : 'soon'}>Nên mua thêm trước {shortDate(food.runsOut)}</span>}</> : <p className="life-caption">Ghi số gram còn trong túi và lượng bé ăn mỗi ngày để biết khi nào cần mua.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setFoodForm({ id: food?.id ?? null, name: food?.food.name ?? '', stock: food ? String(food.left) : '', daily: food ? String(food.food.dailyGrams) : '', error: '' })}>{food ? 'Đếm lại thức ăn' : 'Ghi thức ăn'}</button>
    </section>

    <h3 className="records-subhead"><Syringe size={17} aria-hidden="true" /> Lịch tiêm, tẩy giun, khám</h3>
    <ul className="commit-list">{care.open.map(view => <li key={view.id}><button type="button" className="commit-main" onClick={() => setCareForm({ id: view.id, ...view.care, doneDate: view.care.doneDate ?? '', error: '' })}><span><strong>{view.care.name}</strong><small>{PET_CARE_LABELS[view.care.kind]} · hẹn {shortDate(view.care.dueDate)}{view.care.repeatMonths ? ` · lặp ${view.care.repeatMonths} tháng` : ''}</small></span>{view.due && <span className="due-chip" data-tone={view.due.tone}>{view.due.label}</span>}</button>
      <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => done(view)}>Đã làm hôm nay</button></div></li>)}</ul>
    {!care.open.length && <p className="commit-empty">Chưa có lịch hẹn nào. Ghi theo sổ tiêm hoặc lời dặn của thú y.</p>}
    <button type="button" className="life-secondary commit-add" onClick={() => setCareForm({ id: null, kind: 'vaccine', name: '', dueDate: today, doneDate: '', repeatMonths: SUGGESTED.vaccine, note: '', error: '' })}><Plus size={17} aria-hidden="true" />Thêm lịch</button>
    {care.done.length > 0 && <details className="commit-form-more"><summary>Đã làm ({care.done.length})</summary><ul className="records-plain">{care.done.slice(0, 20).map(view => <li key={view.id}><button type="button" onClick={() => setCareForm({ id: view.id, ...view.care, doneDate: view.care.doneDate ?? '', error: '' })}><span><strong>{view.care.name}</strong><small>Xong {shortDate(view.care.doneDate!)} · {PET_CARE_LABELS[view.care.kind]}</small></span></button></li>)}</ul></details>}

    <h3 className="records-subhead">Thuốc của {pet.name}</h3>
    <ul className="commit-list">{meds.map(view => <li key={view.id} data-done={!view.active || undefined}><button type="button" className="commit-main" onClick={() => setMedForm({ id: view.id, name: view.med.name, dosesPerDay: view.med.dosesPerDay, startDate: view.med.startDate, endDate: view.med.endDate ?? '', note: view.med.note, error: '' })}><span><strong>{view.med.name}</strong><small>{view.med.dosesPerDay} lần/ngày · từ {shortDate(view.med.startDate)}{view.med.endDate ? ` đến ${shortDate(view.med.endDate)}` : ''}{view.med.note ? ` · ${view.med.note}` : ''}</small></span></button>
      {view.active && <div className="pet-doses" role="group" aria-label={`Liều hôm nay của ${view.med.name}`}>{view.doses.map(d => <button type="button" key={d.id} className="dose-row" aria-pressed={d.taken} onClick={() => apply([toggleDose(view.id, d, today)], d.taken ? `Đã bỏ dấu liều ${d.dose}.` : `Đã cho uống liều ${d.dose}.`)}><span className="dose-box">{d.taken && <Check size={16} aria-hidden="true" />}</span><span><strong>Liều {d.dose}</strong></span></button>)}</div>}
    </li>)}</ul>
    <button type="button" className="life-secondary commit-add" onClick={() => setMedForm({ id: null, name: '', dosesPerDay: 1, startDate: today, endDate: '', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Thêm thuốc cho bé</button>
    <p className="life-caption">Lịch tiêm, liều thuốc và loại thức ăn theo hướng dẫn của bác sĩ thú y. App chỉ giúp ghi và nhắc lại.</p>
    <LifeSyncCard space={space} what="lịch chăm của các bé" stored="Lịch tiêm, tẩy giun, thuốc, lần cho uống và thức ăn của các bé" notify={notify} />

    {careForm && <LifeDialog title={careForm.id ? 'Sửa lịch' : `Lịch cho ${pet.name}`} onClose={() => setCareForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{careForm.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: careForm.id!, deleted: true }], 'Đã xoá.')) setCareForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setCareForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={saveCare}>Lưu</button></div>}>
      <label>Loại<select value={careForm.kind} onChange={e => { const kind = e.target.value as PetCareItem['kind']; setCareForm({ ...careForm, kind, repeatMonths: careForm.id ? careForm.repeatMonths : SUGGESTED[kind] }); }}>{PET_CARE_KINDS.map(k => <option key={k} value={k}>{PET_CARE_LABELS[k]}</option>)}</select></label>
      <label>Tên<input maxLength={80} value={careForm.name} placeholder="Vắc xin dại, tẩy giun định kỳ…" onChange={e => setCareForm({ ...careForm, name: e.target.value, error: '' })} /></label>
      <label>Ngày hẹn<input type="date" value={careForm.dueDate} onChange={e => setCareForm({ ...careForm, dueDate: e.target.value, error: '' })} /></label>
      <label>Lặp lại sau<select value={careForm.repeatMonths} onChange={e => setCareForm({ ...careForm, repeatMonths: Number(e.target.value) })}>{[0, 1, 2, 3, 6, 12, 24, 36].map(n => <option key={n} value={n}>{n === 0 ? 'Không lặp' : `${n} tháng`}</option>)}</select></label>
      {careForm.id && <label>Ngày đã làm (nếu xong)<input type="date" max={today} value={careForm.doneDate} onChange={e => setCareForm({ ...careForm, doneDate: e.target.value })} /></label>}
      <label>Ghi chú<input maxLength={200} value={careForm.note} placeholder="Phòng khám, loại thuốc…" onChange={e => setCareForm({ ...careForm, note: e.target.value })} /></label>
      <p className="life-caption">Khoảng lặp gợi ý chỉ để bắt đầu; hỏi thú y lịch đúng với tuổi và tình trạng của bé.</p>
      {careForm.error && <p className="habits-error" role="alert">{careForm.error}</p>}
    </LifeDialog>}
    {medForm && <LifeDialog title={medForm.id ? 'Sửa thuốc' : `Thuốc cho ${pet.name}`} onClose={() => setMedForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{medForm.id ? <button type="button" className="life-secondary" onClick={() => { if (apply(deletePetMed(space.items, medForm.id!), 'Đã xoá thuốc và các lần cho uống.')) setMedForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setMedForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={saveMed}>Lưu</button></div>}>
      <label>Tên thuốc<input maxLength={80} value={medForm.name} onChange={e => setMedForm({ ...medForm, name: e.target.value, error: '' })} /></label>
      <label>Số lần mỗi ngày (theo đơn)<select value={medForm.dosesPerDay} onChange={e => setMedForm({ ...medForm, dosesPerDay: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n} lần</option>)}</select></label>
      <div className="records-two"><label>Bắt đầu<input type="date" value={medForm.startDate} onChange={e => setMedForm({ ...medForm, startDate: e.target.value, error: '' })} /></label><label>Dừng<input type="date" min={medForm.startDate} value={medForm.endDate} onChange={e => setMedForm({ ...medForm, endDate: e.target.value, error: '' })} /></label></div>
      <label>Liều, cách cho uống<input maxLength={200} value={medForm.note} placeholder="Nửa viên, trộn vào pate…" onChange={e => setMedForm({ ...medForm, note: e.target.value })} /></label>
      {medForm.error && <p className="habits-error" role="alert">{medForm.error}</p>}
    </LifeDialog>}
    {foodForm && <LifeDialog title="Thức ăn của bé" onClose={() => setFoodForm(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setFoodForm(null)}>Huỷ</button><button type="button" className="life-primary" onClick={saveFood}>Lưu</button></div>}>
      <label>Loại thức ăn (tuỳ chọn)<input maxLength={60} value={foodForm.name} placeholder="Hạt, pate…" onChange={e => setFoodForm({ ...foodForm, name: e.target.value })} /></label>
      <div className="records-two"><label>Còn lại (gram)<input inputMode="numeric" value={foodForm.stock} placeholder="2000" onChange={e => setFoodForm({ ...foodForm, stock: e.target.value.replace(/\D/g, '').slice(0, 6), error: '' })} /></label><label>Bé ăn mỗi ngày (gram)<input inputMode="numeric" value={foodForm.daily} placeholder="60" onChange={e => setFoodForm({ ...foodForm, daily: e.target.value.replace(/\D/g, '').slice(0, 4), error: '' })} /></label></div>
      <p className="life-caption">Mở túi mới thì đếm lại. App tự trừ dần theo số gram mỗi ngày.</p>
      {foodForm.error && <p className="habits-error" role="alert">{foodForm.error}</p>}
    </LifeDialog>}
  </div>;
}
