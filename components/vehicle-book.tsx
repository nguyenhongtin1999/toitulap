'use client';
import { useMemo, useState } from 'react';
import { Fuel, Gauge, Plus, Wrench } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { VEHICLE_PAPER_KINDS, VEHICLE_TYPES, type LifeChange, type Vehicle, type VehiclePaper } from '../lib/life-spaces';
import { amountOf, vnd } from '../lib/ledger';
import { KM_PRESETS, PAPER_LABELS, SERVICE_SUGGESTIONS, VEHICLE_TYPE_LABELS, deleteVehicle, fuelChanges, fuelStats, garageDue, kmPlanChange, kmStale, kmText, kmViews, paperChange, paperViews, serviceChanges, serviceViews, vehicleChange, vehicles } from '../lib/vehicle-book';
import { dayKey } from '../lib/habits';

const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}/${day.slice(0, 4)}`;
const kmOf = (raw: string) => { const t = raw.replace(/[ .,]/g, ''); return t ? (/^\d{1,7}$/.test(t) ? Number(t) : NaN) : null; };
type Tab = 'service' | 'km' | 'papers' | 'fuel';
type VehicleForm = { id: string | null; name: string; type: Vehicle['type']; plate: string; km: string; note: string; error: string };
type ServiceForm = { id: string | null; title: string; day: string; km: string; cost: string; nextDate: string; nextKm: string; note: string; logExpense: boolean; error: string };
type KmForm = { id: string | null; name: string; interval: string; last: string; note: string; error: string };
type PaperForm = { id: string | null; kind: VehiclePaper['kind']; expiry: string; fee: string; note: string; error: string };
type FuelForm = { day: string; liters: string; amount: string; km: string; full: boolean; logExpense: boolean; note: string; error: string };

export function VehicleBook() {
  const [message, notify] = useState('');
  const garage = useLifeSpace('garage'), money = useLifeSpace('money');
  const today = dayKey(new Date());
  const list = useMemo(() => vehicles(garage.items), [garage.items]);
  const [picked, setPicked] = useState<string | null>(null);
  const current = list.find(v => v.id === picked) ?? list[0] ?? null;
  const vid = current?.id ?? '', km = current?.data.currentKm ?? null;
  const services = useMemo(() => vid ? serviceViews(garage.items, vid, today, km) : [], [garage.items, vid, today, km]);
  const plans = useMemo(() => vid ? kmViews(garage.items, vid, km) : [], [garage.items, vid, km]);
  const papers = useMemo(() => vid ? paperViews(garage.items, vid, today) : [], [garage.items, vid, today]);
  const fuel = useMemo(() => vid ? fuelStats(garage.items, vid, today) : null, [garage.items, vid, today]);
  const due = useMemo(() => garageDue(garage.items, today).filter(d => current && d.title.endsWith(' · ' + current.data.name)), [garage.items, today, current]);
  const [tab, setTab] = useState<Tab>('service');
  const [vForm, setVForm] = useState<VehicleForm | null>(null);
  const [sForm, setSForm] = useState<ServiceForm | null>(null);
  const [kForm, setKForm] = useState<KmForm | null>(null);
  const [pForm, setPForm] = useState<PaperForm | null>(null);
  const [fForm, setFForm] = useState<FuelForm | null>(null);
  const [kmEdit, setKmEdit] = useState<string | null>(null);
  if (!garage.ready || !money.ready) return <p role="status">Đang mở sổ xe…</p>;
  const apply = (changes: LifeChange[], message: string, moneyChanges: LifeChange[] = []) => {
    if (moneyChanges.length) { const m = money.apply(moneyChanges); if (!m.ok) { notify(m.reason); return false; } }
    const r = garage.apply(changes); notify(r.ok ? message : r.reason); return r.ok;
  };
  const saveVehicle = () => {
    if (!vForm) return;
    const name = vForm.name.trim(), k = kmOf(vForm.km);
    if (!name || Number.isNaN(k)) { setVForm({ ...vForm, error: 'Nhập tên xe; số km chỉ gồm chữ số.' }); return; }
    const prev = list.find(v => v.id === vForm.id)?.data;
    const change = vehicleChange(vForm.id, { name, type: vForm.type, plate: vForm.plate.trim(), currentKm: k, kmOn: k === null ? null : k === prev?.currentKm ? prev.kmOn ?? today : today, note: vForm.note.trim() });
    if (apply([change], vForm.id ? 'Đã lưu xe.' : `Đã thêm ${name}.`)) { setPicked(change.id); setVForm(null); }
  };
  const saveService = () => {
    if (!sForm || !current) return;
    const title = sForm.title.trim(), at = kmOf(sForm.km), cost = sForm.cost.trim() ? amountOf(sForm.cost) : 0, nextKm = kmOf(sForm.nextKm);
    if (!title || !sForm.day || Number.isNaN(at) || Number.isNaN(nextKm) || cost === null) { setSForm({ ...sForm, error: 'Nhập việc đã làm và ngày; km, tiền chỉ gồm chữ số.' }); return; }
    if ((sForm.nextDate && sForm.nextDate <= sForm.day) || (nextKm !== null && at !== null && nextKm <= at)) { setSForm({ ...sForm, error: 'Lần tới phải sau lần này (ngày hoặc km).' }); return; }
    const prev = services.find(s => s.id === sForm.id)?.service;
    const c = serviceChanges(garage.items, sForm.id, sForm.day, { vehicleId: current.id, title, km: at, cost, nextDate: sForm.nextDate || null, nextKm, note: sForm.note.trim() }, sForm.logExpense, prev);
    if (apply(c.garage, sForm.id ? 'Đã lưu.' : `Đã ghi ${title}${c.money.length ? ' và khoản chi' : ''}.`, c.money)) setSForm(null);
  };
  const saveKm = () => {
    if (!kForm || !current) return;
    const name = kForm.name.trim(), interval = kmOf(kForm.interval), last = kmOf(kForm.last);
    if (!name || !interval || interval < 100 || interval > 100000 || Number.isNaN(last)) { setKForm({ ...kForm, error: 'Nhập tên và chu kỳ km (100–100.000).' }); return; }
    if (apply([kmPlanChange(kForm.id, { vehicleId: current.id, name, intervalKm: interval, lastDoneKm: last, note: kForm.note.trim() })], kForm.id ? 'Đã lưu.' : `Đã thêm mốc ${name}.`)) setKForm(null);
  };
  const savePaper = () => {
    if (!pForm || !current) return;
    const fee = pForm.fee.trim() ? amountOf(pForm.fee) : null;
    if (!pForm.expiry || (pForm.fee.trim() && fee === null)) { setPForm({ ...pForm, error: 'Nhập ngày hết hạn.' }); return; }
    if (apply([paperChange(pForm.id, { vehicleId: current.id, kind: pForm.kind, expiry: pForm.expiry, fee, note: pForm.note.trim() })], 'Đã lưu hạn giấy tờ.')) setPForm(null);
  };
  const saveFuel = () => {
    if (!fForm || !current) return;
    const liters = Number(fForm.liters.replace(',', '.')), amount = amountOf(fForm.amount), at = kmOf(fForm.km);
    if (!(liters >= 0.1 && liters <= 500) || !amount || Number.isNaN(at)) { setFForm({ ...fForm, error: 'Nhập số lít và số tiền; km chỉ gồm chữ số.' }); return; }
    const c = fuelChanges(garage.items, null, fForm.day, { vehicleId: current.id, liters, amount, km: at, full: fForm.full, note: fForm.note.trim() }, fForm.logExpense);
    if (apply(c.garage, `Đã ghi ${String(liters).replace('.', ',')} lít.`, c.money)) setFForm(null);
  };

  return <section className="life-records vehicle-book" aria-labelledby="vehicle-book-title">
    <header className="records-head"><h3 id="vehicle-book-title"><Wrench size={18} aria-hidden="true" />Sổ xe</h3><span>Lưu lại, mở lần sau vẫn còn</span></header>
    {message && <p className="quick-log-result" role="status">{message}</p>}
    <div className="life-chips">{list.map(v => <button type="button" key={v.id} aria-pressed={current?.id === v.id} className={current?.id === v.id ? 'selected' : ''} onClick={() => setPicked(v.id)}>{v.data.name}</button>)}<button type="button" onClick={() => setVForm({ id: null, name: '', type: 'motorbike', plate: '', km: '', note: '', error: '' })}><Plus size={14} aria-hidden="true" />Thêm xe</button></div>
    {!current && <p className="commit-empty">Thêm xe đang dùng để ghi bảo dưỡng, mốc thay nhớt theo km, hạn đăng kiểm và mức hao xăng.</p>}
    {current && <>
      <div className="records-card vehicle-card">
        <button type="button" className="commit-main" onClick={() => setVForm({ id: current.id, name: current.data.name, type: current.data.type, plate: current.data.plate, km: current.data.currentKm === null ? '' : String(current.data.currentKm), note: current.data.note, error: '' })}><span><strong>{current.data.name}</strong><small>{VEHICLE_TYPE_LABELS[current.data.type]}{current.data.plate ? ` · ${current.data.plate}` : ''}</small></span></button>
        <div className="vehicle-km"><Gauge size={20} aria-hidden="true" /><span><small>Đồng hồ</small><strong>{current.data.currentKm === null ? 'Chưa ghi km' : kmText(current.data.currentKm)}</strong>{current.data.kmOn && <small>cập nhật {shortDate(current.data.kmOn)}</small>}</span><button type="button" className="life-secondary" onClick={() => setKmEdit(current.data.currentKm === null ? '' : String(current.data.currentKm))}>Cập nhật km</button></div>
        {kmStale(current.data, today) && <p className="life-caption">Cập nhật số km khoảng mỗi tháng để mốc theo km tính đúng.</p>}
        {due.length > 0 && <ul className="records-plain">{due.map(d => <li key={d.key}><span className="vehicle-due"><span><strong>{d.title.replace(' · ' + current.data.name, '')}</strong><small>{d.detail}</small></span><span className="due-chip" data-tone={d.due.tone}>{d.due.label}</span></span></li>)}</ul>}
      </div>
      <div className="commit-tabs records-tabs" role="tablist" aria-label="Phần của sổ xe">{([['service', 'Bảo dưỡng'], ['km', 'Theo km'], ['papers', 'Giấy tờ xe'], ['fuel', 'Xăng']] as const).map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>

      {tab === 'service' && <>
        <ul className="commit-list">{services.map(s => <li key={s.id}><button type="button" className="commit-main" onClick={() => setSForm({ id: s.id, title: s.service.title, day: s.day, km: s.service.km === null ? '' : String(s.service.km), cost: s.service.cost ? String(s.service.cost) : '', nextDate: s.service.nextDate ?? '', nextKm: s.service.nextKm === null ? '' : String(s.service.nextKm), note: s.service.note, logExpense: !!s.service.expenseId, error: '' })}>
          <span><strong>{s.service.title}</strong><small>{shortDate(s.day)}{s.service.km !== null ? ` · ${kmText(s.service.km)}` : ''}{s.service.cost ? ` · ${vnd(s.service.cost)}` : ''}</small>{(s.service.nextDate || s.service.nextKm !== null) && <small>Lần tới: {[s.service.nextDate ? shortDate(s.service.nextDate) : '', s.service.nextKm !== null ? kmText(s.service.nextKm) : ''].filter(Boolean).join(' hoặc ')}</small>}</span></button></li>)}</ul>
        {!services.length && <p className="commit-empty">Chưa có lần bảo dưỡng nào.</p>}
        <button type="button" className="life-secondary commit-add" onClick={() => setSForm({ id: null, title: '', day: today, km: km === null ? '' : String(km), cost: '', nextDate: '', nextKm: '', note: '', logExpense: true, error: '' })}><Plus size={17} aria-hidden="true" />Ghi lần bảo dưỡng</button>
      </>}
      {tab === 'km' && <>
        <ul className="commit-list">{plans.map(p => <li key={p.id}><button type="button" className="commit-main" onClick={() => setKForm({ id: p.id, name: p.plan.name, interval: String(p.plan.intervalKm), last: p.plan.lastDoneKm === null ? '' : String(p.plan.lastDoneKm), note: p.plan.note, error: '' })}>
          <span><strong>{p.plan.name}</strong><small>Mỗi {kmText(p.plan.intervalKm)}{p.plan.lastDoneKm !== null ? ` · lần cuối ở ${kmText(p.plan.lastDoneKm)}` : ' · chưa ghi lần cuối'}</small></span>
          <span className="due-chip" data-tone={p.tone === 'unknown' ? 'later' : p.tone}>{p.left === null ? (p.plan.lastDoneKm === null ? 'Chưa có mốc' : 'Chưa có km') : p.left <= 0 ? `Quá ${kmText(-p.left)}` : `Còn ${kmText(p.left)}`}</span></button>
          {p.left !== null && <i className="ledger-bar" data-limit data-over={p.left <= 0 || undefined}><b style={{ width: Math.max(0, Math.min(100, Math.round((p.plan.intervalKm - p.left) / p.plan.intervalKm * 100))) + '%' }} /></i>}
          {km !== null && <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => apply([kmPlanChange(p.id, { ...p.plan, lastDoneKm: km })], `Đã ghi ${p.plan.name} ở ${kmText(km)}.`)}>Vừa làm ở {kmText(km)}</button></div>}
        </li>)}</ul>
        <div className="life-chips">{KM_PRESETS.filter(([name]) => !plans.some(p => p.plan.name === name)).map(([name, interval]) => <button type="button" key={name} onClick={() => setKForm({ id: null, name, interval: String(interval), last: km === null ? '' : String(km), note: '', error: '' })}><Plus size={14} aria-hidden="true" />{name}</button>)}<button type="button" onClick={() => setKForm({ id: null, name: '', interval: '', last: '', note: '', error: '' })}><Plus size={14} aria-hidden="true" />Mốc khác</button></div>
        <p className="life-caption">Chu kỳ gợi ý chỉ để bắt đầu; theo sổ bảo hành hoặc lời khuyên của tiệm cho đúng xe của bạn.</p>
      </>}
      {tab === 'papers' && <>
        <ul className="commit-list">{papers.map(p => <li key={p.id}><button type="button" className="commit-main" onClick={() => setPForm({ id: p.id, kind: p.paper.kind, expiry: p.paper.expiry, fee: p.paper.fee ? String(p.paper.fee) : '', note: p.paper.note, error: '' })}><span><strong>{PAPER_LABELS[p.paper.kind]}</strong><small>Hết hạn {shortDate(p.paper.expiry)}{p.paper.fee ? ` · ${vnd(p.paper.fee)}` : ''}{p.paper.note ? ` · ${p.paper.note}` : ''}</small></span><span className="due-chip" data-tone={p.due.tone}>{p.due.label.replace('Hạn ', '')}</span></button></li>)}</ul>
        {!papers.length && <p className="commit-empty">Ghi hạn đăng kiểm, phí đường bộ, bảo hiểm bắt buộc để được nhắc trước 2 tuần.</p>}
        <button type="button" className="life-secondary commit-add" onClick={() => setPForm({ id: null, kind: 'insurance', expiry: '', fee: '', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Thêm hạn giấy tờ</button>
      </>}
      {tab === 'fuel' && fuel && <>
        <div className="records-card sleep-head"><span><small>Mức hao gần nhất</small><strong>{fuel.latest === null ? 'Chưa đủ dữ liệu' : `${String(fuel.latest).replace('.', ',')} lít/100 km`}</strong></span><span><small>Tháng này</small><strong>{vnd(fuel.monthAmount)}</strong><small>{String(fuel.monthLiters).replace('.', ',')} lít</small></span></div>
        <ul className="records-plain">{fuel.rows.slice(0, 20).map(r => <li key={r.id} className="records-row"><span><strong>{String(r.fuel.liters).replace('.', ',')} lít · {vnd(r.fuel.amount)}</strong><small>{shortDate(r.day)}{r.fuel.km !== null ? ` · ${kmText(r.fuel.km)}` : ''}{r.fuel.full ? ' · đầy bình' : ''}</small></span><button type="button" className="life-text-button" onClick={() => apply([{ id: r.id, deleted: true }], 'Đã xoá lần đổ. Khoản chi đã ghi (nếu có) vẫn còn trong Sổ chi tiêu.')}>Xoá</button></li>)}</ul>
        <button type="button" className="life-secondary commit-add" onClick={() => setFForm({ day: today, liters: '', amount: '', km: '', full: true, logExpense: true, note: '', error: '' })}><Fuel size={17} aria-hidden="true" />Ghi lần đổ xăng</button>
        <p className="life-caption">Mức hao tính giữa hai lần đổ đầy bình có ghi km: số lít đổ vào chia cho quãng đường.</p>
      </>}
    </>}
    <LifeSyncCard space={garage} what="sổ xe" stored="Xe, lần bảo dưỡng, mốc km, hạn giấy tờ xe và lần đổ xăng" notify={notify} />

    {kmEdit !== null && current && <LifeDialog title="Số km trên đồng hồ" onClose={() => setKmEdit(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setKmEdit(null)}>Huỷ</button><button type="button" className="life-primary" onClick={() => { const k = kmOf(kmEdit); if (k === null || Number.isNaN(k)) { notify('Nhập số km, chỉ gồm chữ số.'); return; } if (apply([vehicleChange(current.id, { ...current.data, currentKm: k, kmOn: today })], `Đã cập nhật ${kmText(k)}.`)) setKmEdit(null); }}>Lưu</button></div>}>
      <label>Số km hiện tại<input inputMode="numeric" value={kmEdit} onChange={e => setKmEdit(e.target.value)} /></label>
    </LifeDialog>}
    {vForm && <LifeDialog title={vForm.id ? 'Sửa xe' : 'Thêm xe'} onClose={() => setVForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{vForm.id ? <button type="button" className="life-secondary" onClick={() => { if (apply(deleteVehicle(garage.items, vForm.id!), `Đã xoá ${vForm.name} và sổ của xe này.`)) { setPicked(null); setVForm(null); } }}>Xoá xe</button> : <button type="button" className="life-secondary" onClick={() => setVForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={saveVehicle}>Lưu</button></div>}>
      <label>Tên gợi nhớ<input maxLength={60} value={vForm.name} placeholder="Xe đi làm, Vision đỏ…" onChange={e => setVForm({ ...vForm, name: e.target.value, error: '' })} /></label>
      <label>Loại<select value={vForm.type} onChange={e => setVForm({ ...vForm, type: e.target.value as Vehicle['type'] })}>{VEHICLE_TYPES.map(t => <option key={t} value={t}>{VEHICLE_TYPE_LABELS[t]}</option>)}</select></label>
      <label>Biển số (tuỳ chọn)<input maxLength={20} value={vForm.plate} onChange={e => setVForm({ ...vForm, plate: e.target.value })} /></label>
      <label>Số km hiện tại (tuỳ chọn)<input inputMode="numeric" value={vForm.km} onChange={e => setVForm({ ...vForm, km: e.target.value, error: '' })} /></label>
      <label>Ghi chú<input maxLength={300} value={vForm.note} placeholder="Đời xe, tiệm quen, bảo hành đến…" onChange={e => setVForm({ ...vForm, note: e.target.value })} /></label>
      {vForm.error && <p className="habits-error" role="alert">{vForm.error}</p>}
    </LifeDialog>}
    {sForm && <LifeDialog title={sForm.id ? 'Sửa lần bảo dưỡng' : 'Lần bảo dưỡng'} onClose={() => setSForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{sForm.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: sForm.id!, deleted: true }], 'Đã xoá. Khoản chi đã ghi (nếu có) vẫn còn trong Sổ chi tiêu.')) setSForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setSForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={saveService}>Lưu</button></div>}>
      <label>Việc đã làm<input maxLength={80} list="vehicle-service-list" value={sForm.title} onChange={e => setSForm({ ...sForm, title: e.target.value, error: '' })} /><datalist id="vehicle-service-list">{SERVICE_SUGGESTIONS.map(s => <option key={s} value={s} />)}</datalist></label>
      <div className="records-two"><label>Ngày<input type="date" max={today} value={sForm.day} onChange={e => setSForm({ ...sForm, day: e.target.value, error: '' })} /></label><label>Km lúc làm<input inputMode="numeric" value={sForm.km} onChange={e => setSForm({ ...sForm, km: e.target.value, error: '' })} /></label></div>
      <label>Chi phí<input inputMode="decimal" value={sForm.cost} placeholder="150k" onChange={e => setSForm({ ...sForm, cost: e.target.value, error: '' })} /></label>
      {sForm.cost.trim() && <label className="commit-check"><input type="checkbox" checked={sForm.logExpense} onChange={e => setSForm({ ...sForm, logExpense: e.target.checked })} />Ghi vào Sổ chi tiêu (Đi lại)</label>}
      <div className="records-two"><label>Lần tới (ngày)<input type="date" value={sForm.nextDate} onChange={e => setSForm({ ...sForm, nextDate: e.target.value, error: '' })} /></label><label>Hoặc ở km<input inputMode="numeric" value={sForm.nextKm} onChange={e => setSForm({ ...sForm, nextKm: e.target.value, error: '' })} /></label></div>
      <label>Ghi chú<input maxLength={300} value={sForm.note} placeholder="Tiệm, loại nhớt, bảo hành…" onChange={e => setSForm({ ...sForm, note: e.target.value })} /></label>
      {sForm.error && <p className="habits-error" role="alert">{sForm.error}</p>}
    </LifeDialog>}
    {kForm && <LifeDialog title={kForm.id ? 'Sửa mốc km' : 'Mốc theo km'} onClose={() => setKForm(null)} className="habits-sheet" footer={<div className="life-actions">{kForm.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: kForm.id!, deleted: true }], 'Đã xoá mốc.')) setKForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setKForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={saveKm}>Lưu</button></div>}>
      <label>Hạng mục<input maxLength={60} value={kForm.name} onChange={e => setKForm({ ...kForm, name: e.target.value, error: '' })} /></label>
      <div className="records-two"><label>Cứ mỗi (km)<input inputMode="numeric" value={kForm.interval} onChange={e => setKForm({ ...kForm, interval: e.target.value, error: '' })} /></label><label>Lần cuối ở km<input inputMode="numeric" value={kForm.last} onChange={e => setKForm({ ...kForm, last: e.target.value, error: '' })} /></label></div>
      {kForm.error && <p className="habits-error" role="alert">{kForm.error}</p>}
    </LifeDialog>}
    {pForm && <LifeDialog title={pForm.id ? 'Sửa hạn giấy tờ' : 'Hạn giấy tờ xe'} onClose={() => setPForm(null)} className="habits-sheet" footer={<div className="life-actions">{pForm.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: pForm.id!, deleted: true }], 'Đã xoá.')) setPForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setPForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={savePaper}>Lưu</button></div>}>
      <label>Loại<select value={pForm.kind} onChange={e => setPForm({ ...pForm, kind: e.target.value as VehiclePaper['kind'] })}>{VEHICLE_PAPER_KINDS.map(k => <option key={k} value={k}>{PAPER_LABELS[k]}</option>)}</select></label>
      <label>Hết hạn ngày<input type="date" value={pForm.expiry} onChange={e => setPForm({ ...pForm, expiry: e.target.value, error: '' })} /></label>
      <label>Phí (tuỳ chọn)<input inputMode="decimal" value={pForm.fee} placeholder="66k" onChange={e => setPForm({ ...pForm, fee: e.target.value, error: '' })} /></label>
      <label>Ghi chú<input maxLength={200} value={pForm.note} placeholder="Nơi đăng kiểm, công ty bảo hiểm…" onChange={e => setPForm({ ...pForm, note: e.target.value })} /></label>
      <p className="life-caption">Gia hạn xong thì mở lại và đổi sang ngày hết hạn mới.</p>
      {pForm.error && <p className="habits-error" role="alert">{pForm.error}</p>}
    </LifeDialog>}
    {fForm && <LifeDialog title="Lần đổ xăng" onClose={() => setFForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setFForm(null)}>Huỷ</button><button type="button" className="life-primary" onClick={saveFuel}>Lưu</button></div>}>
      <div className="records-two"><label>Số lít<input inputMode="decimal" value={fForm.liters} placeholder="3,5" onChange={e => setFForm({ ...fForm, liters: e.target.value, error: '' })} /></label><label>Số tiền<input inputMode="decimal" value={fForm.amount} placeholder="80k" onChange={e => setFForm({ ...fForm, amount: e.target.value, error: '' })} /></label></div>
      <div className="records-two"><label>Ngày<input type="date" max={today} value={fForm.day} onChange={e => setFForm({ ...fForm, day: e.target.value })} /></label><label>Km lúc đổ<input inputMode="numeric" value={fForm.km} onChange={e => setFForm({ ...fForm, km: e.target.value, error: '' })} /></label></div>
      <label className="commit-check"><input type="checkbox" checked={fForm.full} onChange={e => setFForm({ ...fForm, full: e.target.checked })} />Đổ đầy bình</label>
      <label className="commit-check"><input type="checkbox" checked={fForm.logExpense} onChange={e => setFForm({ ...fForm, logExpense: e.target.checked })} />Ghi vào Sổ chi tiêu (Đi lại)</label>
      {fForm.error && <p className="habits-error" role="alert">{fForm.error}</p>}
    </LifeDialog>}
  </section>;
}
