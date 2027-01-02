'use client';
import { useMemo, useState } from 'react';
import { Check, Droplets, Hammer, Home, Leaf, Phone, Plus, ShieldCheck, Zap } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { DeepCleanPanel, ElectricForecastCard } from './home-more';
import { useLifeSpace } from './use-life-space';
import { CHECKOUT_ITEMS, INFO_GROUPS, KIT_ITEMS, SAFETY_ITEMS } from '../content/home-book';
import { CHECKOUT_KEYS, HOME_INFO_GROUPS, type HomeInfo, type KitItem, type LifeChange, type MeterReading, type SafetyCheck } from '../lib/life-spaces';
import { amountOf, vnd } from '../lib/ledger';
import { infoChange, infoGroups, kitChange, kitRows, leaseChange, leaseView, meterChange, meterRows, plantChange, plantRows, repairChange, repairs, safetyChange, safetyRows } from '../lib/home-book';
import { dayKey } from '../lib/habits';

const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}/${day.slice(0, 4)}`;
const monthText = (m: string) => `Tháng ${Number(m.slice(5))}/${m.slice(0, 4)}`;
type Tab = 'repairs' | 'meters' | 'clean' | 'info' | 'safety' | 'plants' | 'lease';
const opening: { tab: Tab | null } = { tab: null };
export const openHomeBookTab = (tab: Tab) => { opening.tab = tab; };
const takeOpening = (): Tab => { const tab = opening.tab ?? 'repairs'; opening.tab = null; return tab; };
const TABS: [Tab, string][] = [['repairs', 'Sửa chữa'], ['meters', 'Điện nước'], ['clean', 'Dọn sâu'], ['info', 'Thông tin nhà'], ['safety', 'An toàn'], ['plants', 'Cây xanh'], ['lease', 'Thuê nhà']];
type RepairForm = { id: string | null; day: string; title: string; area: string; device: string; cost: string; repairer: string; phone: string; warrantyUntil: string; note: string; error: string };
type MeterForm = { kind: MeterReading['kind']; month: string; reading: string; note: string; error: string };
type InfoForm = { id: string | null; group: HomeInfo['group']; label: string; value: string; note: string; error: string };
type PlantForm = { id: string | null; name: string; waterDays: string; fertDays: string; lastWater: string; note: string; error: string };
type LeaseForm = { id: string | null; address: string; landlord: string; phone: string; rent: string; deposit: string; startDate: string; endDate: string; payDay: number; note: string; checks: string[]; error: string };
const KIT_INFO = Object.fromEntries(Object.entries(KIT_ITEMS).map(([k, v]) => [k, { name: v.name, recommended: v.recommended }]));

export function HomeBook() {
  const [message, notify] = useState('');
  const home = useLifeSpace('home');
  const today = dayKey(new Date());
  const [tab, setTab] = useState<Tab>(takeOpening);
  const items = home.items;
  const repairList = useMemo(() => repairs(items, today), [items, today]);
  const power = useMemo(() => meterRows(items, 'dien'), [items]), water = useMemo(() => meterRows(items, 'nuoc'), [items]);
  const info = useMemo(() => infoGroups(items), [items]);
  const safety = useMemo(() => safetyRows(items, today), [items, today]);
  const kit = useMemo(() => kitRows(items, today, KIT_INFO), [items, today]);
  const plants = useMemo(() => plantRows(items, today), [items, today]);
  const lease = useMemo(() => leaseView(items, today), [items, today]);
  const [repair, setRepair] = useState<RepairForm | null>(null);
  const [meter, setMeter] = useState<MeterForm | null>(null);
  const [infoForm, setInfoForm] = useState<InfoForm | null>(null);
  const [safetyForm, setSafetyForm] = useState<{ key: typeof safety[number]['key']; status: SafetyCheck['status']; note: string } | null>(null);
  const [kitForm, setKitForm] = useState<{ key: typeof kit[number]['key']; quantity: string; expiry: string; note: string } | null>(null);
  const [plant, setPlant] = useState<PlantForm | null>(null);
  const [leaseForm, setLeaseForm] = useState<LeaseForm | null>(null);
  if (!home.ready) return <p role="status">Đang mở sổ nhà…</p>;
  const apply = (changes: LifeChange[], message: string) => { const r = home.apply(changes); notify(r.ok ? message : r.reason); return r.ok; };
  const thisMonth = today.slice(0, 7);

  const saveRepair = () => {
    if (!repair) return;
    const title = repair.title.trim(), cost = repair.cost.trim() ? amountOf(repair.cost) : 0;
    if (!title || !repair.day || cost === null) { setRepair({ ...repair, error: 'Nhập việc đã sửa và ngày.' }); return; }
    if (repair.warrantyUntil && repair.warrantyUntil < repair.day) { setRepair({ ...repair, error: 'Ngày hết bảo hành phải sau ngày sửa.' }); return; }
    if (!apply([repairChange(repair.id, repair.day, { title, area: repair.area.trim(), device: repair.device.trim(), cost, repairer: repair.repairer.trim(), phone: repair.phone.trim(), warrantyUntil: repair.warrantyUntil || null, note: repair.note.trim() })], repair.id ? 'Đã lưu.' : `Đã ghi ${title}.`)) { setRepair({ ...repair, error: 'Số điện thoại chỉ gồm chữ số, dấu cách hoặc dấu chấm.' }); return; }
    setRepair(null);
  };
  const saveMeter = () => {
    if (!meter) return;
    const reading = Number(meter.reading.replace(',', '.'));
    if (!meter.month || !meter.reading.trim() || !(reading >= 0)) { setMeter({ ...meter, error: 'Nhập chỉ số trên công tơ.' }); return; }
    if (apply([meterChange(meter.kind, meter.month, reading, meter.note.trim())], `Đã ghi chỉ số ${meter.kind === 'dien' ? 'điện' : 'nước'} ${monthText(meter.month).toLowerCase()}.`)) setMeter(null);
  };
  const saveInfo = () => {
    if (!infoForm) return;
    const label = infoForm.label.trim(), value = infoForm.value.trim();
    if (!label || !value) { setInfoForm({ ...infoForm, error: 'Nhập tên và nội dung.' }); return; }
    if (apply([infoChange(infoForm.id, { group: infoForm.group, label, value, note: infoForm.note.trim() })], 'Đã lưu.')) setInfoForm(null);
  };
  const savePlant = () => {
    if (!plant) return;
    const name = plant.name.trim(), w = Number(plant.waterDays), f = plant.fertDays.trim() ? Number(plant.fertDays) : null;
    if (!name || !Number.isInteger(w) || w < 1 || w > 60 || (f !== null && (!Number.isInteger(f) || f < 7 || f > 180))) { setPlant({ ...plant, error: 'Nhập tên cây; tưới mỗi 1–60 ngày, bón phân mỗi 7–180 ngày (nếu có).' }); return; }
    const prev = plants.find(p => p.id === plant.id)?.plant;
    if (apply([plantChange(plant.id, { name, waterDays: w, fertDays: f, lastWater: plant.lastWater || null, lastFert: prev?.lastFert ?? null, note: plant.note.trim() })], plant.id ? 'Đã lưu.' : `Đã thêm ${name}.`)) setPlant(null);
  };
  const saveLease = () => {
    if (!leaseForm) return;
    const address = leaseForm.address.trim(), rent = leaseForm.rent.trim() ? amountOf(leaseForm.rent) : 0, deposit = leaseForm.deposit.trim() ? amountOf(leaseForm.deposit) : 0;
    if (!address || !leaseForm.startDate || rent === null || deposit === null) { setLeaseForm({ ...leaseForm, error: 'Nhập địa chỉ và ngày bắt đầu; tiền thuê, cọc như 3tr5.' }); return; }
    if (leaseForm.endDate && leaseForm.endDate < leaseForm.startDate) { setLeaseForm({ ...leaseForm, error: 'Ngày kết thúc phải sau ngày bắt đầu.' }); return; }
    if (!apply([leaseChange(leaseForm.id, { address, landlord: leaseForm.landlord.trim(), phone: leaseForm.phone.trim(), rent, deposit, startDate: leaseForm.startDate, endDate: leaseForm.endDate || null, payDay: leaseForm.payDay, checks: leaseForm.checks, note: leaseForm.note.trim() })], 'Đã lưu hợp đồng thuê.')) { setLeaseForm({ ...leaseForm, error: 'Số điện thoại chủ nhà chỉ gồm chữ số.' }); return; }
    setLeaseForm(null);
  };
  const toggleCheck = (key: string) => { if (!lease) return; const checks = lease.lease.checks.includes(key) ? lease.lease.checks.filter(k => k !== key) : [...lease.lease.checks, key]; apply([leaseChange(lease.id, { ...lease.lease, checks: CHECKOUT_KEYS.filter(k => checks.includes(k)) })], 'Đã cập nhật danh sách trả nhà.'); };

  return <section className="life-records home-book" aria-labelledby="home-book-title">
    <header className="records-head"><h3 id="home-book-title"><Home size={18} aria-hidden="true" />Sổ nhà</h3><span>Thứ cần tìm khi có chuyện</span></header>
    {message && <p className="quick-log-result" role="status">{message}</p>}
    <div className="commit-tabs records-tabs" role="tablist" aria-label="Phần của sổ nhà">{TABS.map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>

    {tab === 'repairs' && <>
      <ul className="commit-list">{repairList.map(r => <li key={r.id}><button type="button" className="commit-main" onClick={() => setRepair({ id: r.id, day: r.day, title: r.data.title, area: r.data.area, device: r.data.device, cost: r.data.cost ? String(r.data.cost) : '', repairer: r.data.repairer, phone: r.data.phone, warrantyUntil: r.data.warrantyUntil ?? '', note: r.data.note, error: '' })}>
        <span><strong>{r.data.title}</strong><small>{[shortDate(r.day), r.data.device || r.data.area, r.data.cost ? vnd(r.data.cost) : ''].filter(Boolean).join(' · ')}</small>{r.data.repairer && <small>Thợ: {r.data.repairer}</small>}</span>{r.underWarranty && <span className="due-chip" data-tone="done">BH đến {r.data.warrantyUntil!.slice(8)}/{r.data.warrantyUntil!.slice(5, 7)}</span>}</button>
        {r.data.phone && <div className="commit-row-actions"><a className="people-link" href={`tel:${r.data.phone.replace(/[ .-]/g, '')}`}><Phone size={16} aria-hidden="true" />Gọi {r.data.repairer || 'thợ'}</a></div>}</li>)}</ul>
      {!repairList.length && <p className="commit-empty">Ghi lần sửa máy lạnh, ống nước, điện… cùng tên và số thợ, hạn bảo hành. Lần sau hỏng gọi lại đúng người.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setRepair({ id: null, day: today, title: '', area: '', device: '', cost: '', repairer: '', phone: '', warrantyUntil: '', note: '', error: '' })}><Hammer size={17} aria-hidden="true" />Ghi lần sửa chữa</button>
    </>}

    {tab === 'meters' && <>
      <ElectricForecastCard />
      {([['dien', 'Điện', 'kWh', power, Zap], ['nuoc', 'Nước', 'm³', water, Droplets]] as const).map(([kind, label, unit, rows, Icon]) => <div key={kind} className="records-card"><h3><Icon size={18} aria-hidden="true" />{label}</h3>
        {rows.length ? <ul className="records-plain">{rows.slice(0, 6).map(r => <li key={r.id}><button type="button" onClick={() => setMeter({ kind, month: r.month, reading: String(r.reading).replace('.', ','), note: r.note, error: '' })}><span><strong>{monthText(r.month)}: {String(r.reading).replace('.', ',')}</strong><small>{r.usage === null ? 'Lần ghi đầu' : `Dùng ${String(r.usage).replace('.', ',')} ${unit}${r.months > 1 ? ` trong ${r.months} tháng` : ''}`}</small></span></button></li>)}</ul> : <p className="life-caption">Ghi chỉ số trên công tơ mỗi tháng để biết đã dùng bao nhiêu.</p>}
        <button type="button" className="life-secondary commit-add" onClick={() => setMeter({ kind, month: thisMonth, reading: '', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Ghi chỉ số {label.toLowerCase()}</button>
      </div>)}
      <p className="life-caption">Số đã dùng = chỉ số tháng này trừ lần ghi trước. Đối chiếu với hoá đơn của bên cung cấp hoặc chủ nhà.</p>
    </>}

    {tab === 'clean' && <DeepCleanPanel notify={notify} />}

    {tab === 'info' && <>
      {info.map(group => <div key={group.group} className="records-card"><h3>{INFO_GROUPS[group.group].label}</h3><p className="life-caption">{INFO_GROUPS[group.group].hint}</p>
        <ul className="records-plain">{group.rows.map(r => <li key={r.id}><button type="button" onClick={() => setInfoForm({ id: r.id, ...r.data, error: '' })}><span><strong>{r.data.label}</strong><small>{r.data.value}{r.data.note ? ` · ${r.data.note}` : ''}</small></span></button></li>)}</ul>
        <button type="button" className="life-text-button" onClick={() => setInfoForm({ id: null, group: group.group, label: '', value: '', note: '', error: '' })}><Plus size={14} aria-hidden="true" />Thêm</button></div>)}
      <p className="life-caption">Đừng ghi mật khẩu tài khoản ngân hàng hay email ở đây.</p>
    </>}

    {tab === 'safety' && <>
      <div className="records-card"><h3><ShieldCheck size={18} aria-hidden="true" />Rà an toàn mỗi năm</h3><p className="life-caption">{safety.filter(s => !s.due).length}/{safety.length} mục đã ổn trong 12 tháng qua.</p>
        <ul className="records-plain">{safety.map(s => <li key={s.key}><button type="button" onClick={() => setSafetyForm({ key: s.key, status: s.check?.status ?? 'ok', note: s.check?.note ?? '' })}><span><strong>{SAFETY_ITEMS[s.key].label}</strong><small>{s.check ? `${s.check.status === 'ok' ? 'Ổn' : s.check.status === 'fix' ? 'Cần xử lý' : 'Chưa có / hỏng'} · ${shortDate(s.check.checkedOn)}` : 'Chưa kiểm tra'}</small></span><span className="due-chip" data-tone={s.due ? (s.check && s.check.status !== 'ok' ? 'late' : 'soon') : 'done'}>{s.due ? (s.check && s.check.status !== 'ok' ? 'Cần xử lý' : 'Nên kiểm tra') : 'Ổn'}</span></button></li>)}</ul></div>
      <div className="records-card"><h3>Túi khẩn cấp</h3><p className="life-caption">Đủ dùng khoảng 3 ngày cho một người khi mất điện, mất nước hoặc phải rời nhà.</p>
        <ul className="records-plain">{kit.map(k => <li key={k.key}><button type="button" onClick={() => setKitForm({ key: k.key, quantity: k.item?.quantity == null ? '' : String(k.item.quantity), expiry: k.item?.expiry ?? '', note: k.item?.note ?? '' })}><span><strong>{KIT_ITEMS[k.key].name}</strong><small>{k.item?.quantity != null ? `Có ${k.item.quantity.toLocaleString('vi-VN')} ${KIT_ITEMS[k.key].unit}` : 'Chưa ghi'} · nên có {KIT_ITEMS[k.key].recommended.toLocaleString('vi-VN')}{k.item?.expiry ? ` · hạn ${shortDate(k.item.expiry)}` : ''}</small></span>{k.expiry ? <span className="due-chip" data-tone={k.expiry.tone}>{k.expiry.label}</span> : <span className="due-chip" data-tone={k.enough ? 'done' : 'later'}>{k.enough ? 'Đủ' : 'Thiếu'}</span>}</button></li>)}</ul></div>
    </>}

    {tab === 'plants' && <>
      <ul className="commit-list">{plants.map(p => <li key={p.id}><button type="button" className="commit-main" onClick={() => setPlant({ id: p.id, name: p.plant.name, waterDays: String(p.plant.waterDays), fertDays: p.plant.fertDays ? String(p.plant.fertDays) : '', lastWater: p.plant.lastWater ?? '', note: p.plant.note, error: '' })}>
        <span><strong>{p.plant.name}</strong><small>Tưới mỗi {p.plant.waterDays} ngày{p.plant.lastWater ? ` · lần cuối ${shortDate(p.plant.lastWater)}` : ''}{p.plant.fertDays ? ` · bón phân mỗi ${p.plant.fertDays} ngày` : ''}</small></span>
        <span className="due-chip" data-tone={p.water ? 'today' : 'later'}>{p.water ? 'Cần tưới' : p.waterIn === 1 ? 'Mai tưới' : `${p.waterIn} ngày nữa`}</span></button>
        <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => apply([plantChange(p.id, { ...p.plant, lastWater: today })], `Đã tưới ${p.plant.name}.`)}><Droplets size={16} aria-hidden="true" />Đã tưới</button>{p.plant.fertDays && <button type="button" className="life-text-button" onClick={() => apply([plantChange(p.id, { ...p.plant, lastFert: today })], `Đã bón phân ${p.plant.name}.`)}>{p.fert ? 'Đã bón phân (đến hạn)' : 'Đã bón phân'}</button>}</div></li>)}</ul>
      {!plants.length && <p className="commit-empty">Thêm cây trong nhà, chọn bao lâu tưới một lần. App nhắc khi đến ngày.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setPlant({ id: null, name: '', waterDays: '3', fertDays: '', lastWater: today, note: '', error: '' })}><Leaf size={17} aria-hidden="true" />Thêm cây</button>
    </>}

    {tab === 'lease' && <>
      {lease ? <div className="records-card"><button type="button" className="commit-main" onClick={() => setLeaseForm({ id: lease.id, ...lease.lease, rent: lease.lease.rent ? String(lease.lease.rent) : '', deposit: lease.lease.deposit ? String(lease.lease.deposit) : '', endDate: lease.lease.endDate ?? '', error: '' })}><span><strong>{lease.lease.address}</strong><small>{vnd(lease.lease.rent)}/tháng · cọc {vnd(lease.lease.deposit)} · đóng ngày {lease.lease.payDay}</small><small>Từ {shortDate(lease.lease.startDate)}{lease.lease.endDate ? ` đến ${shortDate(lease.lease.endDate)}` : ''}{lease.lease.landlord ? ` · chủ nhà ${lease.lease.landlord}` : ''}</small></span>{lease.end && <span className="due-chip" data-tone={lease.end.daysLeft <= 30 ? lease.end.tone : 'later'}>{lease.end.daysLeft < 0 ? 'Đã hết hạn' : `Còn ${lease.end.daysLeft} ngày`}</span>}</button>
        <p className="life-caption">Kỳ đóng tiền tới: {shortDate(lease.nextPay.date)} ({lease.nextPay.label.toLowerCase()}). Muốn được nhắc và tự ghi chi, thêm tiền nhà ở Ví → Hóa đơn & định kỳ.</p>
        {lease.lease.phone && <a className="people-link" href={`tel:${lease.lease.phone.replace(/[ .-]/g, '')}`}><Phone size={16} aria-hidden="true" />Gọi chủ nhà</a>}
        <h4 className="ledger-subhead">Trước khi trả nhà ({lease.lease.checks.length}/{CHECKOUT_KEYS.length})</h4>
        <ul className="records-plain">{CHECKOUT_KEYS.map(k => <li key={k}><button type="button" className="dose-row" aria-pressed={lease.lease.checks.includes(k)} onClick={() => toggleCheck(k)}><span className="dose-box">{lease.lease.checks.includes(k) && <Check size={16} aria-hidden="true" />}</span><span><strong>{CHECKOUT_ITEMS[k]}</strong></span></button></li>)}</ul>
      </div> : <p className="commit-empty">Ghi hợp đồng thuê: tiền thuê, cọc, ngày đóng tiền, ngày hết hạn và số chủ nhà. Gần ngày trả nhà có danh sách việc cần làm để lấy lại cọc.</p>}
      {!lease && <button type="button" className="life-secondary commit-add" onClick={() => setLeaseForm({ id: null, address: '', landlord: '', phone: '', rent: '', deposit: '', startDate: today, endDate: '', payDay: 5, note: '', checks: [], error: '' })}><Plus size={17} aria-hidden="true" />Ghi hợp đồng thuê</button>}
    </>}

    <LifeSyncCard space={home} what="sổ nhà" stored="Lần sửa chữa, chỉ số điện nước, thông tin nhà, an toàn, túi khẩn cấp, cây xanh, hợp đồng thuê, cùng quy ước và việc nhà ở trang Ở ghép" notify={notify} />

    {repair && <LifeDialog title={repair.id ? 'Sửa ghi chép' : 'Lần sửa chữa'} onClose={() => setRepair(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{repair.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: repair.id!, deleted: true }], 'Đã xoá.')) setRepair(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setRepair(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={saveRepair}>Lưu</button></div>}>
      <label>Đã sửa gì<input maxLength={100} value={repair.title} placeholder="Nạp gas máy lạnh, thay vòi sen…" onChange={e => setRepair({ ...repair, title: e.target.value, error: '' })} /></label>
      <div className="records-two"><label>Thiết bị<input maxLength={60} value={repair.device} placeholder="Máy lạnh" onChange={e => setRepair({ ...repair, device: e.target.value })} /></label><label>Khu vực<input maxLength={40} value={repair.area} placeholder="Phòng ngủ" onChange={e => setRepair({ ...repair, area: e.target.value })} /></label></div>
      <div className="records-two"><label>Ngày<input type="date" max={today} value={repair.day} onChange={e => setRepair({ ...repair, day: e.target.value, error: '' })} /></label><label>Chi phí<input inputMode="decimal" value={repair.cost} placeholder="350k" onChange={e => setRepair({ ...repair, cost: e.target.value, error: '' })} /></label></div>
      <div className="records-two"><label>Thợ, cửa hàng<input maxLength={60} value={repair.repairer} onChange={e => setRepair({ ...repair, repairer: e.target.value })} /></label><label>Số điện thoại<input inputMode="tel" maxLength={20} value={repair.phone} onChange={e => setRepair({ ...repair, phone: e.target.value, error: '' })} /></label></div>
      <label>Bảo hành đến (nếu có)<input type="date" value={repair.warrantyUntil} onChange={e => setRepair({ ...repair, warrantyUntil: e.target.value, error: '' })} /></label>
      <label>Ghi chú<input maxLength={300} value={repair.note} onChange={e => setRepair({ ...repair, note: e.target.value })} /></label>
      <p className="life-caption">Muốn tính vào chi tiêu, ghi khoản này ở Sổ chi tiêu (danh mục Nhà ở).</p>
      {repair.error && <p className="habits-error" role="alert">{repair.error}</p>}
    </LifeDialog>}
    {meter && <LifeDialog title={`Chỉ số ${meter.kind === 'dien' ? 'điện' : 'nước'}`} onClose={() => setMeter(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setMeter(null)}>Huỷ</button><button type="button" className="life-primary" onClick={saveMeter}>Lưu</button></div>}>
      <div className="records-two"><label>Tháng<input type="month" max={thisMonth} value={meter.month} onChange={e => setMeter({ ...meter, month: e.target.value, error: '' })} /></label><label>Chỉ số ({meter.kind === 'dien' ? 'kWh' : 'm³'})<input inputMode="decimal" value={meter.reading} onChange={e => setMeter({ ...meter, reading: e.target.value, error: '' })} /></label></div>
      <label>Ghi chú<input maxLength={200} value={meter.note} placeholder="Chụp lúc 8h sáng ngày 1…" onChange={e => setMeter({ ...meter, note: e.target.value })} /></label>
      {meter.error && <p className="habits-error" role="alert">{meter.error}</p>}
    </LifeDialog>}
    {infoForm && <LifeDialog title={INFO_GROUPS[infoForm.group].label} onClose={() => setInfoForm(null)} className="habits-sheet" footer={<div className="life-actions">{infoForm.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: infoForm.id!, deleted: true }], 'Đã xoá.')) setInfoForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setInfoForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={saveInfo}>Lưu</button></div>}>
      <label>Nhóm<select value={infoForm.group} onChange={e => setInfoForm({ ...infoForm, group: e.target.value as HomeInfo['group'] })}>{HOME_INFO_GROUPS.map(g => <option key={g} value={g}>{INFO_GROUPS[g].label}</option>)}</select></label>
      <label>Tên<input maxLength={60} value={infoForm.label} placeholder={INFO_GROUPS[infoForm.group].labelPh} onChange={e => setInfoForm({ ...infoForm, label: e.target.value, error: '' })} /></label>
      <label>Nội dung<input maxLength={200} value={infoForm.value} placeholder={INFO_GROUPS[infoForm.group].valuePh} onChange={e => setInfoForm({ ...infoForm, value: e.target.value, error: '' })} /></label>
      <label>Ghi chú<input maxLength={200} value={infoForm.note} onChange={e => setInfoForm({ ...infoForm, note: e.target.value })} /></label>
      {infoForm.error && <p className="habits-error" role="alert">{infoForm.error}</p>}
    </LifeDialog>}
    {safetyForm && <LifeDialog title={SAFETY_ITEMS[safetyForm.key].label} onClose={() => setSafetyForm(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setSafetyForm(null)}>Huỷ</button><button type="button" className="life-primary" onClick={() => { if (apply([safetyChange(safetyForm.key, { status: safetyForm.status, checkedOn: today, note: safetyForm.note.trim() })], `Đã ghi kiểm tra ${SAFETY_ITEMS[safetyForm.key].label.toLowerCase()} hôm nay.`)) setSafetyForm(null); }}>Ghi đã kiểm tra hôm nay</button></div>}>
      <p className="life-caption">{SAFETY_ITEMS[safetyForm.key].hint}</p>
      <div className="life-chips" role="group" aria-label="Tình trạng">{([['ok', 'Đã ổn'], ['fix', 'Cần xử lý'], ['missing', 'Chưa có / hỏng']] as const).map(([k, l]) => <button type="button" key={k} aria-pressed={safetyForm.status === k} className={safetyForm.status === k ? 'selected' : ''} onClick={() => setSafetyForm({ ...safetyForm, status: k })}>{l}</button>)}</div>
      <label>Ghi chú<input maxLength={200} value={safetyForm.note} placeholder="Bình hết hạn 6/2027…" onChange={e => setSafetyForm({ ...safetyForm, note: e.target.value })} /></label>
    </LifeDialog>}
    {kitForm && <LifeDialog title={KIT_ITEMS[kitForm.key].name} onClose={() => setKitForm(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setKitForm(null)}>Huỷ</button><button type="button" className="life-primary" onClick={() => { const q = kitForm.quantity.trim() ? Number(kitForm.quantity.replace(/[ .]/g, '')) : null; if (q !== null && !(Number.isInteger(q) && q >= 0)) { notify('Số lượng là số nguyên.'); return; } const item: KitItem = { quantity: q, expiry: kitForm.expiry || null, note: kitForm.note.trim() }; if (apply([kitChange(kitForm.key, item)], 'Đã cập nhật túi khẩn cấp.')) setKitForm(null); }}>Lưu</button></div>}>
      <p className="life-caption">{KIT_ITEMS[kitForm.key].hint}</p>
      <div className="records-two"><label>Đang có ({KIT_ITEMS[kitForm.key].unit})<input inputMode="numeric" value={kitForm.quantity} onChange={e => setKitForm({ ...kitForm, quantity: e.target.value })} /></label><label>Hạn dùng sớm nhất<input type="date" value={kitForm.expiry} onChange={e => setKitForm({ ...kitForm, expiry: e.target.value })} /></label></div>
      <label>Ghi chú<input maxLength={200} value={kitForm.note} placeholder="Để ở tủ đầu giường…" onChange={e => setKitForm({ ...kitForm, note: e.target.value })} /></label>
    </LifeDialog>}
    {plant && <LifeDialog title={plant.id ? 'Sửa cây' : 'Thêm cây'} onClose={() => setPlant(null)} className="habits-sheet" footer={<div className="life-actions">{plant.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: plant.id!, deleted: true }], 'Đã xoá.')) setPlant(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setPlant(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={savePlant}>Lưu</button></div>}>
      <label>Tên cây<input maxLength={60} value={plant.name} placeholder="Trầu bà ban công" onChange={e => setPlant({ ...plant, name: e.target.value, error: '' })} /></label>
      <div className="records-two"><label>Tưới mỗi (ngày)<input inputMode="numeric" value={plant.waterDays} onChange={e => setPlant({ ...plant, waterDays: e.target.value.replace(/\D/g, ''), error: '' })} /></label><label>Bón phân mỗi (ngày)<input inputMode="numeric" value={plant.fertDays} placeholder="Không" onChange={e => setPlant({ ...plant, fertDays: e.target.value.replace(/\D/g, ''), error: '' })} /></label></div>
      <label>Lần tưới gần nhất<input type="date" max={today} value={plant.lastWater} onChange={e => setPlant({ ...plant, lastWater: e.target.value })} /></label>
      {plant.error && <p className="habits-error" role="alert">{plant.error}</p>}
    </LifeDialog>}
    {leaseForm && <LifeDialog title="Hợp đồng thuê" onClose={() => setLeaseForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{leaseForm.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: leaseForm.id!, deleted: true }], 'Đã xoá hợp đồng.')) setLeaseForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setLeaseForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={saveLease}>Lưu</button></div>}>
      <label>Địa chỉ<input maxLength={160} value={leaseForm.address} onChange={e => setLeaseForm({ ...leaseForm, address: e.target.value, error: '' })} /></label>
      <div className="records-two"><label>Chủ nhà<input maxLength={60} value={leaseForm.landlord} onChange={e => setLeaseForm({ ...leaseForm, landlord: e.target.value })} /></label><label>Số chủ nhà<input inputMode="tel" maxLength={20} value={leaseForm.phone} onChange={e => setLeaseForm({ ...leaseForm, phone: e.target.value, error: '' })} /></label></div>
      <div className="records-two"><label>Tiền thuê/tháng<input inputMode="decimal" value={leaseForm.rent} placeholder="3tr5" onChange={e => setLeaseForm({ ...leaseForm, rent: e.target.value, error: '' })} /></label><label>Tiền cọc<input inputMode="decimal" value={leaseForm.deposit} placeholder="3tr5" onChange={e => setLeaseForm({ ...leaseForm, deposit: e.target.value, error: '' })} /></label></div>
      <div className="records-two"><label>Bắt đầu<input type="date" value={leaseForm.startDate} onChange={e => setLeaseForm({ ...leaseForm, startDate: e.target.value, error: '' })} /></label><label>Kết thúc<input type="date" value={leaseForm.endDate} onChange={e => setLeaseForm({ ...leaseForm, endDate: e.target.value, error: '' })} /></label></div>
      <label>Đóng tiền ngày<select value={leaseForm.payDay} onChange={e => setLeaseForm({ ...leaseForm, payDay: Number(e.target.value) })}>{Array.from({ length: 31 }, (_, i) => i + 1).map(d => <option key={d} value={d}>{d === 31 ? 'Cuối tháng' : `Ngày ${d}`}</option>)}</select></label>
      <label>Ghi chú<input maxLength={300} value={leaseForm.note} placeholder="Điện 3.500đ/số, nước 100k/người…" onChange={e => setLeaseForm({ ...leaseForm, note: e.target.value })} /></label>
      {leaseForm.error && <p className="habits-error" role="alert">{leaseForm.error}</p>}
    </LifeDialog>}
  </section>;
}
