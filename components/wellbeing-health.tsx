'use client';
import { useMemo, useState } from 'react';
import { BedDouble, Copy, HeartPulse, Link2, Maximize2, Phone, Pill, Sun } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { useLifeSpace } from './use-life-space';
import { useMoneyBook } from './use-money-book';
import { useMealWater } from './wellness-panel';
import { BLOOD_TYPES, type EmergencyCard, type LifeChange, type LifeItem } from '../lib/life-spaces';
import { dayKey } from '../lib/habits';
import { CORRELATION_DAYS, CORRELATION_MIN, MOOD_SCORE_NOTE, NAP_CHOICES, activeMedsText, correlations, emergencyChange, emergencyFilled, emergencyOf, emergencyText, emptyEmergency, napChange, napSummary, sleepRegularity, telHref, type PairResult } from '../lib/wellbeing-more';

type Apply = (changes: LifeChange[], done: string) => boolean;
const short = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

// ------------------------------------------------------------ Ngủ trưa (tab Giấc ngủ)
export function NapPanel({ items, today, apply }: { items: readonly LifeItem[]; today: string; apply: Apply }) {
  const nap = useMemo(() => napSummary(items, today), [items, today]);
  const top = Math.max(60, ...nap.week.map(d => d.minutes ?? 0));
  return <div className="records-card nap-card">
    <h3><Sun size={18} aria-hidden="true" />Ngủ trưa</h3>
    <p className="life-caption">{nap.today ? `Hôm nay bạn đã ngủ trưa ${nap.today} phút. Chạm mức khác để sửa.` : 'Hôm nay có chợp mắt không? Chạm một mức để ghi.'}</p>
    <div className="life-chips" role="group" aria-label="Ghi ngủ trưa hôm nay">
      {NAP_CHOICES.map(m => <button type="button" key={m} aria-pressed={nap.today === m} className={nap.today === m ? 'selected' : ''} onClick={() => apply([napChange(items, today, m)], `Đã ghi ngủ trưa ${m} phút hôm nay.`)}>{m} phút</button>)}
      {nap.today !== null && <button type="button" onClick={() => apply([napChange(items, today, null)], 'Đã bỏ giấc trưa hôm nay.')}>Không ngủ</button>}
    </div>
    <ol className="nap-week" aria-label="Ngủ trưa 7 ngày gần nhất">{nap.week.map(d => <li key={d.day} title={`${short(d.day)}: ${d.minutes ? `${d.minutes} phút` : 'không ghi'}`}><i><b style={{ height: d.minutes ? Math.max(8, Math.round(d.minutes / top * 100)) + '%' : '0%' }} /></i><small>{WEEKDAY[new Date(d.day + 'T00:00:00Z').getUTCDay()]}</small><em>{d.minutes ?? '–'}</em></li>)}</ol>
    <p className="life-caption">{nap.days ? `${nap.period} ngày qua: ngủ trưa ${nap.days} ngày, trung bình ${nap.average} phút.${nap.long ? ` Có ${nap.long} lần quá 60 phút; giấc trưa dài đôi khi làm khó ngủ hơn vào buổi tối.` : ''}` : 'Chưa ghi giấc trưa nào trong 30 ngày qua.'}</p>
  </div>;
}

// ------------------------------------------------------------ Độ đều giấc ngủ (tab Giấc ngủ)
export function SleepRegularityCard({ items, today }: { items: readonly LifeItem[]; today: string }) {
  const r = useMemo(() => sleepRegularity(items, today), [items, today]);
  return <div className="records-card sleep-regular">
    <h3><BedDouble size={18} aria-hidden="true" />Độ đều giấc ngủ · {r.nights} ngày</h3>
    {r.enough ? <>
      <dl className="regular-grid">
        <div><dt>Đi ngủ quanh</dt><dd>{r.bedMean}</dd><small>lệch ±{r.bedDeviation} phút</small></div>
        <div><dt>Thức dậy quanh</dt><dd>{r.wakeMean}</dd><small>lệch ±{r.wakeDeviation} phút</small></div>
        <div><dt>Nhận xét</dt><dd>{r.label}</dd><small>{r.samples} đêm có đủ giờ</small></div>
      </dl>
      <p className="life-caption">Độ lệch là trung bình mỗi đêm cách giờ quen bao nhiêu phút (tính cả đêm qua nửa đêm). Dưới 30 phút là rất đều; giữ giờ thức dậy đều thường dễ hơn giữ giờ đi ngủ.</p>
    </> : <><i className="ledger-bar" data-limit><b style={{ width: Math.min(100, r.samples / 10 * 100) + '%' }} /></i><p className="life-caption">Cần ít nhất 10 đêm ghi cả giờ ngủ và giờ dậy trong {r.nights} ngày (đang có {r.samples}). Đủ rồi app sẽ cho biết giờ ngủ quen và độ lệch.</p></>}
  </div>;
}

// ------------------------------------------------------------ Tương quan (tab riêng trong Sổ sức khoẻ)
function PairCard({ p }: { p: PairResult }) {
  return <li className="pair-card" data-strength={p.strength ?? 'none'}>
    <header><strong>{p.title}</strong><span>{p.enough ? (p.strength === 'clear' ? 'Khá rõ' : p.strength === 'weak' ? 'Nhẹ' : 'Chưa rõ') : `${p.n}/${CORRELATION_MIN} ngày`}</span></header>
    {!p.enough && <i className="ledger-bar" data-limit><b style={{ width: Math.min(100, p.n / CORRELATION_MIN * 100) + '%' }} /></i>}
    <p>{p.text}</p>
    {p.split && <dl className="pair-split"><div><dt>{p.split.highLabel}</dt><dd>{p.split.high}</dd></div><div><dt>{p.split.lowLabel}</dt><dd>{p.split.low}</dd></div></dl>}
    {p.rho !== null && <small>Hệ số tương quan thứ hạng {String(p.rho).replace('.', ',')} (từ −1 đến 1; gần 0 là không liên quan)</small>}
  </li>;
}
export function CorrelationPanel({ health, today }: { health: readonly LifeItem[]; today: string }) {
  const mood = useLifeSpace('mood'), money = useMoneyBook(), water = useMealWater();
  const ready = mood.ready && money.ready && water.ready;
  const list = useMemo(() => ready ? correlations({ health, mood: mood.items, money: money.items, water: water.rows, waterGoal: water.goal }, today) : null, [ready, health, mood.items, money.items, water.rows, water.goal, today]);
  if (!list) return <p role="status">Đang mở dữ liệu…</p>;
  return <section className="records-card correlations" aria-label="Tương quan">
    <h3><Link2 size={18} aria-hidden="true" />Những thứ hay đi cùng nhau</h3>
    <p className="life-caption">So {CORRELATION_DAYS} ngày gần nhất, chỉ những ngày bạn ghi đủ cả hai thứ, cần ít nhất {CORRELATION_MIN} ngày mỗi cặp.</p>
    <ul className="pair-list">{list.map(p => <PairCard key={p.key} p={p} />)}</ul>
    <p className="life-caption"><b>Tương quan không phải nguyên nhân.</b> Hai thứ đi cùng nhau có thể do một điều thứ ba (ốm, áp lực, cuối tuần…). Xem như gợi ý để tự thử, không phải kết luận. {MOOD_SCORE_NOTE}</p>
  </section>;
}

// ------------------------------------------------------------ Thẻ khẩn cấp (Sức khoẻ → Cấp cứu)
type CardForm = EmergencyCard & { error: string };
export function EmergencyCardPanel() {
  const health = useLifeSpace('health');
  const [form, setForm] = useState<CardForm | null>(null), [full, setFull] = useState(false), [message, setMessage] = useState('');
  if (!health.ready) return <p role="status">Đang mở thẻ…</p>;
  const today = dayKey(new Date());
  const card = emergencyOf(health.items), filled = emergencyFilled(card), meds = activeMedsText(health.items, today);
  const tel = card ? telHref(card.contactPhone) : null;
  const save = () => {
    if (!form) return;
    const { error: _e, ...data } = form; void _e;
    if (data.contactPhone && !telHref(data.contactPhone)) { setForm({ ...form, error: 'Số điện thoại người liên hệ chưa đúng.' }); return; }
    const r = health.apply([emergencyChange(data)]);
    if (!r.ok) { setForm({ ...form, error: r.reason }); return; }
    setMessage(emergencyFilled(data) ? 'Đã lưu thẻ khẩn cấp.' : 'Đã xoá thẻ khẩn cấp.'); setForm(null);
  };
  const copy = () => { if (!card) return; const fail = () => setMessage('Chưa chép được, bạn có thể chọn và chép tay.'); if (navigator.clipboard) navigator.clipboard.writeText(emergencyText(card)).then(() => setMessage('Đã chép nội dung thẻ.'), fail); else fail(); };
  const rows: [string, string | null][] = card ? [['Nhóm máu', card.bloodType], ['Dị ứng', card.allergies], ['Bệnh nền', card.conditions], ['Thuốc đang dùng', card.medications], ['Ghi chú', card.note]] : [];
  return <section className="health-panel emergency-card-panel" aria-label="Thẻ khẩn cấp của bạn">
    <h3>Thẻ khẩn cấp của bạn</h3>
    {filled && card ? <div className="emergency-card">
      <header><HeartPulse size={20} aria-hidden="true" /><strong>THÔNG TIN KHẨN CẤP</strong></header>
      <dl>{rows.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        {(card.contactName || card.contactPhone) && <div><dt>Người liên hệ</dt><dd>{[card.contactName, card.contactRelation && `(${card.contactRelation})`].filter(Boolean).join(' ')}{card.contactPhone && <> · {tel ? <a href={tel}>{card.contactPhone}</a> : card.contactPhone}</>}</dd></div>}</dl>
      <div className="life-actions">{tel && <a className="life-primary" href={tel}><Phone size={16} aria-hidden="true" />Gọi {card.contactName || 'người liên hệ'}</a>}<button type="button" className="life-secondary" onClick={() => setFull(true)}><Maximize2 size={16} aria-hidden="true" />Hiện toàn màn hình</button><button type="button" className="life-secondary" onClick={copy}><Copy size={16} aria-hidden="true" />Chép</button><button type="button" className="life-secondary" onClick={() => setForm({ ...card, error: '' })}>Sửa thẻ</button></div>
    </div> : <><p>Nhóm máu, dị ứng, bệnh nền, thuốc đang dùng và một người để gọi. Khi bạn không tự nói được, người giúp đỡ hoặc nhân viên y tế cần những dòng này đầu tiên.</p>
      <button type="button" className="health-primary" onClick={() => setForm({ ...emptyEmergency(), medications: meds, error: '' })}><HeartPulse size={18} aria-hidden="true" />Điền thẻ khẩn cấp</button></>}
    <p className="health-caption">Thẻ nằm trong Sổ sức khoẻ: ở trên máy này cho đến khi bạn bật lưu sổ vào tài khoản. Không ghi số giấy tờ hay mật khẩu vào đây.</p>
    {message && <p className="quick-log-result" role="status">{message}</p>}
    {form && <LifeDialog title="Thẻ khẩn cấp" onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions"><button type="button" className="life-primary" onClick={save}>Lưu thẻ</button>{filled && <button type="button" className="life-text-button" onClick={() => { const r = health.apply([{ id: 'emg-card', deleted: true }]); setMessage(r.ok ? 'Đã xoá thẻ khẩn cấp.' : r.reason); setForm(null); }}>Xoá thẻ</button>}</div>}>
      <div className="life-form">
        <fieldset className="life-chips emergency-blood"><legend>Nhóm máu</legend><button type="button" aria-pressed={!form.bloodType} className={!form.bloodType ? 'selected' : ''} onClick={() => setForm({ ...form, bloodType: null })}>Chưa biết</button>{BLOOD_TYPES.map(b => <button type="button" key={b} aria-pressed={form.bloodType === b} className={form.bloodType === b ? 'selected' : ''} onClick={() => setForm({ ...form, bloodType: b })}>{b.replace('-', '−')}</button>)}</fieldset>
        <label>Dị ứng (thuốc, thức ăn…)<input value={form.allergies} maxLength={200} placeholder="VD: penicillin, tôm" onChange={e => setForm({ ...form, allergies: e.target.value })} /></label>
        <label>Bệnh nền<input value={form.conditions} maxLength={200} placeholder="VD: hen suyễn" onChange={e => setForm({ ...form, conditions: e.target.value })} /></label>
        <label>Thuốc đang dùng<textarea rows={2} value={form.medications} maxLength={300} onChange={e => setForm({ ...form, medications: e.target.value })} /></label>
        {meds && form.medications !== meds && <button type="button" className="life-text-button" onClick={() => setForm({ ...form, medications: meds })}><Pill size={14} aria-hidden="true" />Lấy từ danh sách thuốc đang dùng</button>}
        <label>Người liên hệ<input value={form.contactName} maxLength={60} placeholder="Tên" onChange={e => setForm({ ...form, contactName: e.target.value })} /></label>
        <div className="life-form-row"><label>Quan hệ<input value={form.contactRelation} maxLength={40} placeholder="Mẹ, anh trai…" onChange={e => setForm({ ...form, contactRelation: e.target.value })} /></label><label>Số điện thoại<input inputMode="tel" value={form.contactPhone} maxLength={20} onChange={e => setForm({ ...form, contactPhone: e.target.value })} /></label></div>
        <label>Ghi chú thêm<textarea rows={2} value={form.note} maxLength={300} placeholder="VD: đang mang thai, có máy tạo nhịp" onChange={e => setForm({ ...form, note: e.target.value })} /></label>
        {form.error && <p className="habits-error" role="alert">{form.error}</p>}
      </div>
    </LifeDialog>}
    {full && card && <LifeDialog title="Thông tin khẩn cấp" onClose={() => setFull(false)} className="habits-sheet emergency-full">
      <dl className="emergency-big">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}{(card.contactName || card.contactPhone) && <div><dt>Gọi cho</dt><dd>{card.contactName}{card.contactRelation ? ` (${card.contactRelation})` : ''}<br />{card.contactPhone}</dd></div>}</dl>
    </LifeDialog>}
  </section>;
}
