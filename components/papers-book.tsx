'use client';
import { useMemo, useState } from 'react';
import { KeyRound, Phone, Plus, ShieldCheck, UserRoundCheck } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { StashPanel } from './home-more';
import { TextExport } from './everyday-shared';
import { useLifeSpace } from './use-life-space';
import { ACCOUNT_CATEGORIES, POLICY_KINDS, type DigitalAccount, type LifeChange, type Policy } from '../lib/life-spaces';
import { amountOf, vnd } from '../lib/ledger';
import { ACCOUNT_LABELS, POLICY_LABELS, STATUS_LABELS, WISH_LABELS, accountChange, accounts, cardChange, cards, legacyLetter, policies, policyChange, trustedChange, trustedPeople, warranties, warrantyChange, yearlyInsurance } from '../lib/papers-book';
import { dayKey } from '../lib/habits';

const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}/${day.slice(0, 4)}`;
const STORED = 'Bảo hành, bảo hiểm, thẻ thành viên, nơi cất đồ, danh sách tài khoản số và người tin cậy';
type WForm = { id: string | null; name: string; category: string; serial: string; store: string; purchased: string; until: string; receiptAt: string; note: string; error: string };
type PForm = { id: string | null; kind: Policy['kind']; company: string; number: string; fee: string; renewal: string; claimsPhone: string; note: string; active: boolean; error: string };
type CForm = { id: string | null; name: string; number: string; points: string; pointsExpiry: string; cardExpiry: string; benefits: string; note: string; error: string };
const looksSecret = (s: string) => /m[aậ]t\s*kh[aẩ]u|password|\bpass\b|\bmk\b|\bpin\b|otp/i.test(s);

function Footer({ onDelete, onCancel, onSave }: { onDelete?: () => void; onCancel: () => void; onSave: () => void }) {
  return <div className="life-actions">{onDelete ? <button type="button" className="life-secondary" onClick={onDelete}>Xoá</button> : <button type="button" className="life-secondary" onClick={onCancel}>Huỷ</button>}<button type="button" className="life-primary" onClick={onSave}>Lưu</button></div>;
}

export function WarrantyBook({ notify }: { notify: (message: string) => void }) {
  const space = useLifeSpace('papers');
  const today = dayKey(new Date());
  const [tab, setTab] = useState<'warranty' | 'policy' | 'card' | 'stash'>('warranty');
  const ws = useMemo(() => warranties(space.items, today), [space.items, today]);
  const ps = useMemo(() => policies(space.items, today), [space.items, today]);
  const cs = useMemo(() => cards(space.items, today), [space.items, today]);
  const [w, setW] = useState<WForm | null>(null);
  const [p, setP] = useState<PForm | null>(null);
  const [c, setC] = useState<CForm | null>(null);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const apply = (changes: LifeChange[], message: string) => { const r = space.apply(changes); notify(r.ok ? message : r.reason); return r.ok; };
  const saveW = () => {
    if (!w) return;
    const name = w.name.trim();
    if (!name) { setW({ ...w, error: 'Nhập tên món đồ.' }); return; }
    if (w.purchased && w.until && w.until < w.purchased) { setW({ ...w, error: 'Ngày hết bảo hành phải sau ngày mua.' }); return; }
    if (apply([warrantyChange(w.id, { name, category: w.category.trim(), serial: w.serial.trim(), store: w.store.trim(), purchased: w.purchased || null, until: w.until || null, receiptAt: w.receiptAt.trim(), note: w.note.trim() })], w.id ? 'Đã lưu.' : `Đã thêm ${name}.`)) setW(null);
  };
  const saveP = () => {
    if (!p) return;
    const company = p.company.trim(), fee = p.fee.trim() ? amountOf(p.fee) : null;
    if (!company || (p.fee.trim() && fee === null)) { setP({ ...p, error: 'Nhập công ty bảo hiểm; phí như 1tr2.' }); return; }
    if (!apply([policyChange(p.id, { kind: p.kind, company, number: p.number.trim(), yearlyFee: fee, renewal: p.renewal || null, claimsPhone: p.claimsPhone.trim(), note: p.note.trim(), active: p.active })], 'Đã lưu hợp đồng bảo hiểm.')) { setP({ ...p, error: 'Số điện thoại bồi thường chỉ gồm chữ số.' }); return; }
    setP(null);
  };
  const saveC = () => {
    if (!c) return;
    const name = c.name.trim(), points = c.points.trim() ? Number(c.points.replace(/[ .,]/g, '')) : null;
    if (!name || (points !== null && !Number.isInteger(points))) { setC({ ...c, error: 'Nhập tên nơi cấp thẻ; điểm là số nguyên.' }); return; }
    if (apply([cardChange(c.id, { name, number: c.number.trim(), points, pointsExpiry: c.pointsExpiry || null, cardExpiry: c.cardExpiry || null, benefits: c.benefits.trim(), note: c.note.trim() })], 'Đã lưu thẻ.')) setC(null);
  };
  return <section className="life-records papers-book">
    <div className="commit-tabs records-tabs" role="tablist" aria-label="Phần">{([['warranty', 'Bảo hành', ws.length], ['policy', 'Bảo hiểm', ps.length], ['card', 'Thẻ thành viên', cs.length], ['stash', 'Nơi cất đồ', 0]] as const).map(([id, label, n]) => <button type="button" role="tab" key={id} aria-selected={tab === id} onClick={() => setTab(id)}>{label}{n > 0 && <small>{n}</small>}</button>)}</div>
    {tab === 'warranty' && <>
      <ul className="commit-list">{ws.map(x => <li key={x.id} data-done={!x.active && !!x.w.until || undefined}><button type="button" className="commit-main" onClick={() => setW({ id: x.id, ...x.w, purchased: x.w.purchased ?? '', until: x.w.until ?? '', error: '' })}>
        <span><strong>{x.w.name}</strong><small>{[x.w.category, x.w.store, x.w.purchased ? `mua ${shortDate(x.w.purchased)}` : ''].filter(Boolean).join(' · ')}</small>{x.w.receiptAt && <small>Hoá đơn, phiếu BH: {x.w.receiptAt}</small>}</span>
        {x.due ? <span className="due-chip" data-tone={x.active ? (x.due.daysLeft <= 30 ? 'soon' : 'done') : 'later'}>{x.active ? `BH đến ${shortDate(x.w.until!)}` : 'Hết bảo hành'}</span> : <span className="due-chip" data-tone="later">Chưa ghi hạn</span>}</button></li>)}</ul>
      {!ws.length && <p className="commit-empty">Ghi điện thoại, laptop, tủ lạnh, máy lạnh… cùng ngày hết bảo hành và nơi cất phiếu. Hỏng thì biết ngay còn bảo hành hay không.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setW({ id: null, name: '', category: '', serial: '', store: '', purchased: '', until: '', receiptAt: '', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Thêm món có bảo hành</button>
    </>}
    {tab === 'policy' && <>
      {ps.length > 0 && <p className="life-caption">Tổng phí mỗi năm (hợp đồng còn hiệu lực): {vnd(yearlyInsurance(space.items))}.</p>}
      <ul className="commit-list">{ps.map(x => <li key={x.id} data-done={!x.p.active || undefined}><button type="button" className="commit-main" onClick={() => setP({ id: x.id, kind: x.p.kind, company: x.p.company, number: x.p.number, fee: x.p.yearlyFee ? String(x.p.yearlyFee) : '', renewal: x.p.renewal ?? '', claimsPhone: x.p.claimsPhone, note: x.p.note, active: x.p.active, error: '' })}>
        <span><strong>{POLICY_LABELS[x.p.kind]} · {x.p.company}</strong><small>{[x.p.number ? `Số ${x.p.number}` : '', x.p.yearlyFee ? `${vnd(x.p.yearlyFee)}/năm` : '', x.p.active ? '' : 'đã ngừng'].filter(Boolean).join(' · ')}</small></span>
        {x.due && <span className="due-chip" data-tone={x.due.daysLeft <= 14 ? x.due.tone : 'later'}>Gia hạn {shortDate(x.p.renewal!)}</span>}</button>
        {x.p.claimsPhone && <div className="commit-row-actions"><a className="people-link" href={`tel:${x.p.claimsPhone.replace(/[ .-]/g, '')}`}><Phone size={16} aria-hidden="true" />Gọi bồi thường</a></div>}</li>)}</ul>
      {!ps.length && <p className="commit-empty">Ghi số hợp đồng, ngày gia hạn và số tổng đài bồi thường. Khi cần không phải lục giấy.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setP({ id: null, kind: 'health', company: '', number: '', fee: '', renewal: '', claimsPhone: '', note: '', active: true, error: '' })}><ShieldCheck size={17} aria-hidden="true" />Thêm hợp đồng bảo hiểm</button>
    </>}
    {tab === 'card' && <>
      <ul className="commit-list">{cs.map(x => <li key={x.id}><button type="button" className="commit-main" onClick={() => setC({ id: x.id, name: x.c.name, number: x.c.number, points: x.c.points === null ? '' : String(x.c.points), pointsExpiry: x.c.pointsExpiry ?? '', cardExpiry: x.c.cardExpiry ?? '', benefits: x.c.benefits, note: x.c.note, error: '' })}>
        <span><strong>{x.c.name}</strong><small>{[x.c.number ? `Mã ${x.c.number}` : '', x.c.points !== null ? `${x.c.points.toLocaleString('vi-VN')} điểm` : '', x.c.benefits].filter(Boolean).join(' · ')}</small></span>
        {x.pointsDue && x.pointsDue.daysLeft >= 0 ? <span className="due-chip" data-tone={x.pointsDue.daysLeft <= 14 ? 'soon' : 'later'}>Điểm hết hạn {shortDate(x.c.pointsExpiry!)}</span> : x.cardDue ? <span className="due-chip" data-tone={x.cardDue.daysLeft < 0 ? 'late' : 'later'}>{x.cardDue.daysLeft < 0 ? 'Thẻ hết hạn' : `Thẻ đến ${shortDate(x.c.cardExpiry!)}`}</span> : null}</button></li>)}</ul>
      {!cs.length && <p className="commit-empty">Thẻ siêu thị, nhà sách, rạp phim… và điểm sắp hết hạn để kịp dùng.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setC({ id: null, name: '', number: '', points: '', pointsExpiry: '', cardExpiry: '', benefits: '', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Thêm thẻ</button>
    </>}
    {tab === 'stash' && <StashPanel notify={notify} />}
    <LifeSyncCard space={space} what="bảo hành và các thẻ" stored={STORED} notify={notify} />

    {w && <LifeDialog title={w.id ? 'Sửa' : 'Món có bảo hành'} onClose={() => setW(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setW(null)} onSave={saveW} onDelete={w.id ? () => { if (apply([{ id: w.id!, deleted: true }], 'Đã xoá.')) setW(null); } : undefined} />}>
      <label>Món đồ<input maxLength={80} value={w.name} placeholder="Laptop Asus, tủ lạnh…" onChange={e => setW({ ...w, name: e.target.value, error: '' })} /></label>
      <div className="records-two"><label>Nhóm<input maxLength={40} value={w.category} placeholder="Điện tử" onChange={e => setW({ ...w, category: e.target.value })} /></label><label>Nơi mua<input maxLength={80} value={w.store} onChange={e => setW({ ...w, store: e.target.value })} /></label></div>
      <div className="records-two"><label>Ngày mua<input type="date" max={today} value={w.purchased} onChange={e => setW({ ...w, purchased: e.target.value, error: '' })} /></label><label>Bảo hành đến<input type="date" value={w.until} onChange={e => setW({ ...w, until: e.target.value, error: '' })} /></label></div>
      <label>Số seri, IMEI (tuỳ chọn)<input maxLength={60} value={w.serial} onChange={e => setW({ ...w, serial: e.target.value })} /></label>
      <label>Hoá đơn, phiếu bảo hành cất ở đâu<input maxLength={120} value={w.receiptAt} placeholder="Hộp giấy tờ, ảnh trong album Bảo hành…" onChange={e => setW({ ...w, receiptAt: e.target.value })} /></label>
      <label>Ghi chú<input maxLength={300} value={w.note} placeholder="Trung tâm bảo hành, số tổng đài…" onChange={e => setW({ ...w, note: e.target.value })} /></label>
      {w.error && <p className="habits-error" role="alert">{w.error}</p>}
    </LifeDialog>}
    {p && <LifeDialog title={p.id ? 'Sửa bảo hiểm' : 'Hợp đồng bảo hiểm'} onClose={() => setP(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setP(null)} onSave={saveP} onDelete={p.id ? () => { if (apply([{ id: p.id!, deleted: true }], 'Đã xoá.')) setP(null); } : undefined} />}>
      <label>Loại<select value={p.kind} onChange={e => setP({ ...p, kind: e.target.value as Policy['kind'] })}>{POLICY_KINDS.map(k => <option key={k} value={k}>{POLICY_LABELS[k]}</option>)}</select></label>
      <label>Công ty<input maxLength={80} value={p.company} onChange={e => setP({ ...p, company: e.target.value, error: '' })} /></label>
      <div className="records-two"><label>Số hợp đồng<input maxLength={40} value={p.number} onChange={e => setP({ ...p, number: e.target.value })} /></label><label>Phí mỗi năm<input inputMode="decimal" value={p.fee} placeholder="1tr2" onChange={e => setP({ ...p, fee: e.target.value, error: '' })} /></label></div>
      <div className="records-two"><label>Ngày gia hạn<input type="date" value={p.renewal} onChange={e => setP({ ...p, renewal: e.target.value })} /></label><label>Số gọi bồi thường<input inputMode="tel" maxLength={20} value={p.claimsPhone} onChange={e => setP({ ...p, claimsPhone: e.target.value, error: '' })} /></label></div>
      <label>Ghi chú<input maxLength={300} value={p.note} placeholder="Quyền lợi chính, người được bảo hiểm…" onChange={e => setP({ ...p, note: e.target.value })} /></label>
      {p.id && <label className="commit-check"><input type="checkbox" checked={!p.active} onChange={e => setP({ ...p, active: !e.target.checked })} />Đã ngừng hợp đồng</label>}
      {p.error && <p className="habits-error" role="alert">{p.error}</p>}
    </LifeDialog>}
    {c && <LifeDialog title={c.id ? 'Sửa thẻ' : 'Thẻ thành viên'} onClose={() => setC(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setC(null)} onSave={saveC} onDelete={c.id ? () => { if (apply([{ id: c.id!, deleted: true }], 'Đã xoá.')) setC(null); } : undefined} />}>
      <label>Nơi cấp thẻ<input maxLength={60} value={c.name} placeholder="Siêu thị, nhà sách…" onChange={e => setC({ ...c, name: e.target.value, error: '' })} /></label>
      <div className="records-two"><label>Mã thẻ<input maxLength={40} value={c.number} onChange={e => setC({ ...c, number: e.target.value })} /></label><label>Điểm hiện có<input inputMode="numeric" value={c.points} onChange={e => setC({ ...c, points: e.target.value, error: '' })} /></label></div>
      <div className="records-two"><label>Điểm hết hạn<input type="date" value={c.pointsExpiry} onChange={e => setC({ ...c, pointsExpiry: e.target.value })} /></label><label>Thẻ hết hạn<input type="date" value={c.cardExpiry} onChange={e => setC({ ...c, cardExpiry: e.target.value })} /></label></div>
      <label>Quyền lợi<input maxLength={200} value={c.benefits} placeholder="Giảm 5% thứ Ba…" onChange={e => setC({ ...c, benefits: e.target.value })} /></label>
      {c.error && <p className="habits-error" role="alert">{c.error}</p>}
    </LifeDialog>}
  </section>;
}

type AForm = { id: string | null; service: string; login: string; category: DigitalAccount['category']; status: DigitalAccount['status']; lastUsed: string; wish: DigitalAccount['wish']; note: string; error: string };
export function DigitalLegacy({ notify }: { notify: (message: string) => void }) {
  const space = useLifeSpace('papers');
  const today = dayKey(new Date());
  const groups = useMemo(() => accounts(space.items), [space.items]);
  const people = useMemo(() => trustedPeople(space.items), [space.items]);
  const [a, setA] = useState<AForm | null>(null);
  const [t, setT] = useState<{ id: string | null; name: string; phone: string; role: string; error: string } | null>(null);
  const [letter, setLetter] = useState(false);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const apply = (changes: LifeChange[], message: string) => { const r = space.apply(changes); notify(r.ok ? message : r.reason); return r.ok; };
  const total = groups.reduce((s, g) => s + g.rows.length, 0), undecided = groups.reduce((s, g) => s + g.rows.filter(r => !r.data.wish && r.data.status !== 'closed').length, 0);
  const saveA = () => {
    if (!a) return;
    const service = a.service.trim();
    if (!service) { setA({ ...a, error: 'Nhập tên dịch vụ.' }); return; }
    if ([a.login, a.note].some(looksSecret)) { setA({ ...a, error: 'Có vẻ bạn đang ghi mật khẩu hoặc mã. Không lưu mật khẩu ở đây; dùng trình quản lý mật khẩu.' }); return; }
    if (apply([accountChange(a.id, { service, login: a.login.trim(), category: a.category, status: a.status, lastUsed: a.lastUsed || null, wish: a.wish, note: a.note.trim() })], a.id ? 'Đã lưu.' : `Đã thêm ${service}.`)) setA(null);
  };
  return <section className="life-records papers-book">
    <div className="records-card legacy-intro"><h3><KeyRound size={18} aria-hidden="true" />Di sản số</h3><p className="life-caption">Danh sách tài khoản bạn đang có và mong muốn của bạn với từng cái, để một người tin cậy biết cần làm gì nếu bạn không tự làm được. <strong>Không ghi mật khẩu.</strong></p>
      {total > 0 && <p className="life-caption">{total} tài khoản · {undecided} chưa dặn.</p>}</div>
    {groups.map(g => <div key={g.category} className="records-card"><h3>{ACCOUNT_LABELS[g.category]}</h3><ul className="records-plain">{g.rows.map(r => <li key={r.id}><button type="button" onClick={() => setA({ id: r.id, ...r.data, lastUsed: r.data.lastUsed ?? '', error: '' })}><span><strong>{r.data.service}</strong><small>{[r.data.login, STATUS_LABELS[r.data.status], r.data.wish ? WISH_LABELS[r.data.wish] : 'chưa dặn'].filter(Boolean).join(' · ')}</small></span></button></li>)}</ul></div>)}
    {!total && <p className="commit-empty">Bắt đầu với email chính, ngân hàng, ví điện tử và mạng xã hội. Ghi tên đăng nhập hoặc email dùng để vào, không ghi mật khẩu.</p>}
    <button type="button" className="life-secondary commit-add" onClick={() => setA({ id: null, service: '', login: '', category: 'mail', status: 'active', lastUsed: '', wish: '', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Thêm tài khoản</button>
    <div className="records-card"><h3><UserRoundCheck size={18} aria-hidden="true" />Người tin cậy</h3>
      <ul className="records-plain">{people.map(p => <li key={p.id}><button type="button" onClick={() => setT({ id: p.id, ...p.data, error: '' })}><span><strong>{p.data.name}</strong><small>{[p.data.phone, p.data.role].filter(Boolean).join(' · ')}</small></span></button></li>)}</ul>
      {people.length < 10 && <button type="button" className="life-text-button" onClick={() => setT({ id: null, name: '', phone: '', role: '', error: '' })}><Plus size={14} aria-hidden="true" />Thêm người</button>}</div>
    {total > 0 && <button type="button" className="life-secondary commit-add" onClick={() => setLetter(true)}>Xem thư để gửi người tin cậy</button>}
    <LifeSyncCard space={space} what="danh sách tài khoản số" stored={STORED} notify={notify} />

    {letter && <LifeDialog title="Thư cho người tin cậy" onClose={() => setLetter(false)} className="habits-sheet" scrollBody><p className="life-caption">Đọc lại trước khi gửi. Gửi qua kênh riêng với người đó; cân nhắc kèm cách lấy mật khẩu qua trình quản lý mật khẩu có chức năng truy cập khẩn cấp.</p><pre className="records-summary">{legacyLetter(space.items)}</pre><TextExport title={`Danh sách tài khoản số ${today}`} text={legacyLetter(space.items)} /></LifeDialog>}
    {a && <LifeDialog title={a.id ? 'Sửa tài khoản' : 'Tài khoản số'} onClose={() => setA(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setA(null)} onSave={saveA} onDelete={a.id ? () => { if (apply([{ id: a.id!, deleted: true }], 'Đã xoá.')) setA(null); } : undefined} />}>
      <label>Dịch vụ<input maxLength={60} value={a.service} placeholder="Gmail, Facebook, Vietcombank…" onChange={e => setA({ ...a, service: e.target.value, error: '' })} /></label>
      <label>Tên đăng nhập hoặc email (không ghi mật khẩu)<input maxLength={80} value={a.login} onChange={e => setA({ ...a, login: e.target.value, error: '' })} /></label>
      <div className="records-two"><label>Nhóm<select value={a.category} onChange={e => setA({ ...a, category: e.target.value as DigitalAccount['category'] })}>{ACCOUNT_CATEGORIES.map(k => <option key={k} value={k}>{ACCOUNT_LABELS[k]}</option>)}</select></label><label>Tình trạng<select value={a.status} onChange={e => setA({ ...a, status: e.target.value as DigitalAccount['status'] })}>{(['active', 'rare', 'closed'] as const).map(k => <option key={k} value={k}>{STATUS_LABELS[k]}</option>)}</select></label></div>
      <label>Nếu bạn không tự làm được, mong muốn<select value={a.wish} onChange={e => setA({ ...a, wish: e.target.value as DigitalAccount['wish'] })}>{(['', 'close', 'keep', 'handover'] as const).map(k => <option key={k} value={k}>{WISH_LABELS[k]}</option>)}</select></label>
      <label>Lần dùng gần nhất<input type="date" max={today} value={a.lastUsed} onChange={e => setA({ ...a, lastUsed: e.target.value })} /></label>
      <label>Ghi chú<input maxLength={300} value={a.note} placeholder="Ảnh gia đình ở đây, nhờ tải về…" onChange={e => setA({ ...a, note: e.target.value, error: '' })} /></label>
      {a.error && <p className="habits-error" role="alert">{a.error}</p>}
    </LifeDialog>}
    {t && <LifeDialog title={t.id ? 'Sửa người tin cậy' : 'Người tin cậy'} onClose={() => setT(null)} className="habits-sheet" footer={<Footer onCancel={() => setT(null)} onSave={() => { const name = t.name.trim(); if (!name) { setT({ ...t, error: 'Nhập tên.' }); return; } if (!apply([trustedChange(t.id, { name, phone: t.phone.trim(), role: t.role.trim() })], 'Đã lưu.')) { setT({ ...t, error: 'Số điện thoại chỉ gồm chữ số.' }); return; } setT(null); }} onDelete={t.id ? () => { if (apply([{ id: t.id!, deleted: true }], 'Đã xoá.')) setT(null); } : undefined} />}>
      <label>Tên<input maxLength={60} value={t.name} onChange={e => setT({ ...t, name: e.target.value, error: '' })} /></label>
      <label>Số điện thoại<input inputMode="tel" maxLength={20} value={t.phone} onChange={e => setT({ ...t, phone: e.target.value, error: '' })} /></label>
      <label>Nhờ việc gì<input maxLength={160} value={t.role} placeholder="Em gái: xử lý email, ảnh gia đình" onChange={e => setT({ ...t, role: e.target.value })} /></label>
      {t.error && <p className="habits-error" role="alert">{t.error}</p>}
    </LifeDialog>}
  </section>;
}
