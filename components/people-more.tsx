'use client';
import { useMemo, useState } from 'react';
import { BatteryCharging, Gift, HandHeart, MessageCircle, Minus, Package, Plus } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import type { useLifeSpace } from './use-life-space';
import type { LifeChange } from '../lib/life-spaces';
import { ENERGY_LEVELS, GIFT_OCCASIONS, GIFT_STATUS_LABELS, SOCIAL_KIND_LABELS, energyText, giftChange, giftStatusChange, giftViews, giftYear, gotChange, gotThankChange, gotViews, lentChange, lentReturnChange, lentSummary, lentViews, socialChange, socialGoalChange, socialStats, type GiftPlan, type SocialLog } from '../lib/circle';
import { dateViews, personViews } from '../lib/people';
import { amountOf, vnd } from '../lib/ledger';
import { addDays } from '../lib/health-records';

type Space = ReturnType<typeof useLifeSpace>;
type Props = { space: Space; today: string; notify: (message: string) => void };
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const money = (raw: string) => raw.trim() ? amountOf(raw) : 0;
function useApply(space: Space, notify: (message: string) => void) {
  return (changes: LifeChange[], done: string) => { const r = space.apply(changes); notify(r.ok ? done : r.reason); return r.ok; };
}
function PersonPick({ space, today, value, onPick }: { space: Space; today: string; value: string | null; onPick: (id: string | null, name: string) => void }) {
  const people = useMemo(() => personViews(space.items, today), [space.items, today]);
  if (!people.length) return null;
  return <label>Người trong danh bạ (tuỳ chọn)<select value={value ?? ''} onChange={e => { const p = people.find(v => v.id === e.target.value); onPick(p ? p.id : null, p ? p.person.name : ''); }}>
    <option value="">Không liên kết</option>{people.map(p => <option key={p.id} value={p.id}>{p.person.name}</option>)}
  </select></label>;
}

// ---- Cho mượn đồ ----
type LendForm = { id: string | null; itemName: string; borrower: string; personId: string | null; borrowedDate: string; dueDate: string; returnedDate: string | null; note: string; error: string };
export function LendPanel({ space, today, notify }: Props) {
  const apply = useApply(space, notify);
  const views = useMemo(() => lentViews(space.items, today), [space.items, today]);
  const phones = useMemo(() => new Map(personViews(space.items, today).map(p => [p.id, p.person.phone])), [space.items, today]);
  const [form, setForm] = useState<LendForm | null>(null);
  const sum = lentSummary(views), out = views.filter(v => !v.returned), back = views.filter(v => v.returned).slice(0, 12);
  const open = (v?: typeof views[number]) => setForm(v ? { id: v.id, ...v.data, dueDate: v.data.dueDate ?? '', error: '' } : { id: null, itemName: '', borrower: '', personId: null, borrowedDate: today, dueDate: '', returnedDate: null, note: '', error: '' });
  const save = () => {
    if (!form) return;
    const itemName = form.itemName.trim(), borrower = form.borrower.trim();
    if (!itemName || !borrower) { setForm({ ...form, error: 'Ghi món đồ và người mượn.' }); return; }
    if (form.dueDate && form.dueDate < form.borrowedDate) { setForm({ ...form, error: 'Ngày hẹn trả cần sau ngày cho mượn.' }); return; }
    if (apply([lentChange(form.id, { itemName, borrower, personId: form.personId, borrowedDate: form.borrowedDate, dueDate: form.dueDate || null, returnedDate: form.returnedDate, note: form.note.trim() })], form.id ? 'Đã lưu.' : `Đã ghi: ${borrower} mượn ${itemName}.`)) setForm(null);
  };
  return <section className="people-section circle-panel" aria-label="Cho mượn đồ">
    <div className="circle-summary"><Package size={20} aria-hidden="true" /><span><strong>{sum.out ? `${sum.out} món đang cho mượn` : 'Không có món nào đang cho mượn'}</strong><small>{sum.overdue ? `${sum.overdue} món đã quá hẹn trả` : sum.dueSoon ? `${sum.dueSoon} món sắp tới hẹn trả` : sum.returned ? `${sum.returned} món đã được trả lại` : 'Ghi lại để khỏi quên ai đang giữ đồ của bạn.'}</small></span></div>
    <ul className="commit-list">{out.map(v => { const phone = v.data.personId ? phones.get(v.data.personId) : ''; return <li key={v.id}>
      <button type="button" className="commit-main" onClick={() => open(v)}><span><strong>{v.data.itemName}</strong><small>{v.data.borrower} · mượn từ {shortDate(v.data.borrowedDate)}</small></span><span className="due-chip" data-tone={v.overdue ? 'late' : v.daysLeft === 0 ? 'today' : v.dueSoon ? 'soon' : undefined}>{v.label}</span></button>
      <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => apply([lentReturnChange(v, today)], `Đã nhận lại ${v.data.itemName}.`)}>Đã trả</button>
        {phone && <a className="people-link" href={`sms:${phone.replace(/[ .-]/g, '')}`}><MessageCircle size={16} aria-hidden="true" />Nhắn hỏi</a>}</div>
    </li>; })}</ul>
    {!out.length && <p className="commit-empty">Máy khoan, sách, lều cắm trại… Ghi món đồ, ai mượn và hẹn trả khi nào. App nhắc khi tới hẹn, không tự nhắn cho ai.</p>}
    <button type="button" className="life-secondary commit-add" onClick={() => open()}><Plus size={17} aria-hidden="true" />Ghi món cho mượn</button>
    {back.length > 0 && <><h3 className="records-subhead">Đã trả</h3><ul className="records-plain">{back.map(v => <li key={v.id}><button type="button" onClick={() => open(v)}><span><strong>{v.data.itemName}</strong><small>{v.data.borrower} · {v.label.toLowerCase()}</small></span></button></li>)}</ul></>}

    {form && <LifeDialog title={form.id ? form.itemName || 'Món cho mượn' : 'Cho mượn đồ'} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{form.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: form.id!, deleted: true }], 'Đã xoá.')) setForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={save}>Lưu</button></div>}>
      <label>Món đồ<input maxLength={80} value={form.itemName} placeholder="Máy khoan, sách, lều…" onChange={e => setForm({ ...form, itemName: e.target.value, error: '' })} /></label>
      <PersonPick space={space} today={today} value={form.personId} onPick={(personId, name) => setForm({ ...form, personId, borrower: name || form.borrower, error: '' })} />
      <label>Người mượn<input maxLength={60} value={form.borrower} placeholder="Tên người mượn" onChange={e => setForm({ ...form, borrower: e.target.value, error: '' })} /></label>
      <div className="records-two"><label>Ngày cho mượn<input type="date" value={form.borrowedDate} onChange={e => setForm({ ...form, borrowedDate: e.target.value || today })} /></label><label>Hẹn trả (tuỳ chọn)<input type="date" value={form.dueDate} min={form.borrowedDate} onChange={e => setForm({ ...form, dueDate: e.target.value, error: '' })} /></label></div>
      <div className="life-chips">{[7, 14, 30].map(n => <button type="button" key={n} onClick={() => setForm({ ...form, dueDate: addDays(form.borrowedDate, n), error: '' })}>Sau {n} ngày</button>)}</div>
      {form.id && <label className="commit-check"><input type="checkbox" checked={form.returnedDate !== null} onChange={e => setForm({ ...form, returnedDate: e.target.checked ? today : null })} />Đã trả lại{form.returnedDate ? ` (${shortDate(form.returnedDate)})` : ''}</label>}
      <label>Ghi chú<textarea rows={2} maxLength={300} value={form.note} placeholder="Tình trạng lúc cho mượn, phụ kiện kèm theo…" onChange={e => setForm({ ...form, note: e.target.value })} /></label>
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
  </section>;
}

// ---- Sổ quà tặng ----
type GiftForm = { id: string | null; recipient: string; personId: string | null; occasion: string; occasionDate: string; idea: string; budget: string; actual: string; status: GiftPlan['status']; note: string; error: string };
type GotForm = { id: string | null; giver: string; occasion: string; giftName: string; receivedDate: string; thanked: boolean; note: string; error: string };
export function GiftPanel({ space, today, notify }: Props) {
  const apply = useApply(space, notify);
  const [side, setSide] = useState<'give' | 'got'>('give');
  const gifts = useMemo(() => giftViews(space.items, today), [space.items, today]);
  const got = useMemo(() => gotViews(space.items), [space.items]);
  const dates = useMemo(() => dateViews(space.items, today), [space.items, today]);
  const [form, setForm] = useState<GiftForm | null>(null);
  const [gotForm, setGotForm] = useState<GotForm | null>(null);
  const year = giftYear(gifts, today.slice(0, 4)), active = gifts.filter(g => g.data.status !== 'given'), given = gifts.filter(g => g.data.status === 'given').slice(0, 12);
  const planned = new Set(active.map(g => `${g.data.occasion}|${g.data.occasionDate}`));
  const soonDates = dates.filter(d => d.daysLeft <= 30 && !planned.has(`${d.date.title}|${d.next}`)).slice(0, 3);
  const thanksDue = got.filter(g => !g.data.thanked).length;
  const blank = (prefill?: Partial<GiftForm>): GiftForm => ({ id: null, recipient: '', personId: null, occasion: '', occasionDate: '', idea: '', budget: '', actual: '', status: 'pending', note: '', error: '', ...prefill });
  const open = (g?: typeof gifts[number]) => setForm(g ? { id: g.id, ...g.data, occasionDate: g.data.occasionDate ?? '', budget: g.data.budget ? String(g.data.budget) : '', actual: g.data.actual === null ? '' : String(g.data.actual), error: '' } : blank());
  const save = () => {
    if (!form) return;
    const recipient = form.recipient.trim(), occasion = form.occasion.trim(), budget = money(form.budget), actual = form.actual.trim() ? amountOf(form.actual) : null;
    if (!recipient || !occasion) { setForm({ ...form, error: 'Ghi người nhận và dịp tặng.' }); return; }
    if (budget === null || (form.actual.trim() && actual === null)) { setForm({ ...form, error: 'Số tiền chưa đọc được, ví dụ 300k.' }); return; }
    if (apply([giftChange(form.id, { recipient, personId: form.personId, occasion, occasionDate: form.occasionDate || null, idea: form.idea.trim(), budget, actual, status: form.status, note: form.note.trim() })], form.id ? 'Đã lưu.' : `Đã thêm quà cho ${recipient}.`)) setForm(null);
  };
  const saveGot = () => {
    if (!gotForm) return;
    const giver = gotForm.giver.trim(), giftName = gotForm.giftName.trim();
    if (!giver || !giftName) { setGotForm({ ...gotForm, error: 'Ghi người tặng và món quà.' }); return; }
    if (apply([gotChange(gotForm.id, { giver, giftName, occasion: gotForm.occasion.trim(), receivedDate: gotForm.receivedDate, thanked: gotForm.thanked, note: gotForm.note.trim() })], gotForm.id ? 'Đã lưu.' : `Đã ghi quà từ ${giver}.`)) setGotForm(null);
  };
  const next: Record<GiftPlan['status'], GiftPlan['status'] | null> = { pending: 'bought', bought: 'given', given: null };
  return <section className="people-section circle-panel" aria-label="Sổ quà tặng">
    <div className="life-chips circle-switch" role="group" aria-label="Loại quà"><button type="button" aria-pressed={side === 'give'} className={side === 'give' ? 'selected' : ''} onClick={() => setSide('give')}><Gift size={15} aria-hidden="true" />Sẽ tặng{active.length > 0 && ` · ${active.length}`}</button><button type="button" aria-pressed={side === 'got'} className={side === 'got' ? 'selected' : ''} onClick={() => setSide('got')}><HandHeart size={15} aria-hidden="true" />Đã nhận{thanksDue > 0 && ` · ${thanksDue} chưa cảm ơn`}</button></div>
    {side === 'give' && <>
      <div className="circle-summary"><Gift size={20} aria-hidden="true" /><span><strong>Năm {today.slice(0, 4)}: {year.given}/{year.count} món đã tặng</strong><small>Đã chi {vnd(year.spent)}{year.budget ? ` · ngân sách ${vnd(year.budget)}` : ''}{year.overBudget ? ` · ${year.overBudget} món vượt ngân sách` : ''}</small></span></div>
      {soonDates.length > 0 && <div className="circle-hints">{soonDates.map(d => <button type="button" key={d.id} onClick={() => setForm(blank({ recipient: d.person ?? '', personId: d.date.personId, occasion: d.date.title, occasionDate: d.next }))}><span><strong>{d.date.title}</strong><small>{d.label} · chưa có ý tưởng quà</small></span><Plus size={16} aria-hidden="true" /></button>)}</div>}
      <ul className="commit-list">{active.map(g => <li key={g.id}>
        <button type="button" className="commit-main" onClick={() => open(g)}><span><strong>{g.data.recipient}<em className="commit-tag">{GIFT_STATUS_LABELS[g.data.status]}</em></strong><small>{g.data.occasion}{g.data.idea ? ` · ${g.data.idea}` : ''}{g.data.budget ? ` · ${vnd(g.data.budget)}` : ''}</small></span><span className="due-chip" data-tone={g.daysLeft !== null && g.daysLeft < 0 ? 'late' : g.daysLeft === 0 ? 'today' : g.upcoming ? 'soon' : undefined}>{g.label}</span></button>
        <div className="commit-row-actions">{next[g.data.status] && <button type="button" className="life-secondary" onClick={() => apply([giftStatusChange(g, next[g.data.status]!)], next[g.data.status] === 'given' ? `Đã tặng quà cho ${g.data.recipient}.` : 'Đã đánh dấu đã mua.')}>{next[g.data.status] === 'bought' ? 'Đã mua' : 'Đã tặng'}</button>}</div>
      </li>)}</ul>
      {!active.length && <p className="commit-empty">Ghi ý tưởng quà và ngân sách trước mỗi dịp. Sinh nhật trong Ngày quan trọng sẽ hiện ở đây khi còn dưới 30 ngày.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => open()}><Plus size={17} aria-hidden="true" />Thêm quà sẽ tặng</button>
      {given.length > 0 && <><h3 className="records-subhead">Đã tặng</h3><ul className="records-plain">{given.map(g => <li key={g.id}><button type="button" onClick={() => open(g)}><span><strong>{g.data.recipient} · {g.data.occasion}</strong><small>{g.data.actual !== null ? vnd(g.data.actual) : 'Chưa ghi số tiền'}{g.overBudget ? ' · vượt ngân sách' : ''}{g.data.occasionDate ? ` · ${shortDate(g.data.occasionDate)}` : ''}</small></span></button></li>)}</ul></>}
    </>}
    {side === 'got' && <>
      <ul className="commit-list">{got.map(g => <li key={g.id}>
        <button type="button" className="commit-main" onClick={() => setGotForm({ id: g.id, ...g.data, error: '' })}><span><strong>{g.data.giftName}</strong><small>Từ {g.data.giver}{g.data.occasion ? ` · ${g.data.occasion}` : ''} · {shortDate(g.data.receivedDate)}</small></span><span className="due-chip" data-tone={g.data.thanked ? 'done' : 'soon'}>{g.data.thanked ? 'Đã cảm ơn' : 'Chưa cảm ơn'}</span></button>
        {!g.data.thanked && <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => apply([gotThankChange(g, true)], `Đã cảm ơn ${g.data.giver}.`)}>Đã cảm ơn</button></div>}
      </li>)}</ul>
      {!got.length && <p className="commit-empty">Ghi món quà bạn nhận để nhớ cảm ơn, và để lần sau đáp lễ cho vừa.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setGotForm({ id: null, giver: '', occasion: '', giftName: '', receivedDate: today, thanked: false, note: '', error: '' })}><Plus size={17} aria-hidden="true" />Ghi quà đã nhận</button>
    </>}

    {form && <LifeDialog title={form.id ? `Quà cho ${form.recipient || '…'}` : 'Quà sẽ tặng'} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{form.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: form.id!, deleted: true }], 'Đã xoá.')) setForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={save}>Lưu</button></div>}>
      <PersonPick space={space} today={today} value={form.personId} onPick={(personId, name) => setForm({ ...form, personId, recipient: name || form.recipient, error: '' })} />
      <label>Người nhận<input maxLength={60} value={form.recipient} placeholder="Mẹ, bạn An…" onChange={e => setForm({ ...form, recipient: e.target.value, error: '' })} /></label>
      <label>Dịp<input maxLength={60} value={form.occasion} placeholder="Sinh nhật mẹ, Tết…" onChange={e => setForm({ ...form, occasion: e.target.value, error: '' })} /></label>
      <div className="life-chips">{GIFT_OCCASIONS.map(o => <button type="button" key={o} onClick={() => setForm({ ...form, occasion: o, error: '' })}>{o}</button>)}</div>
      <div className="records-two"><label>Ngày của dịp<input type="date" value={form.occasionDate} onChange={e => setForm({ ...form, occasionDate: e.target.value })} /></label><label>Tình trạng<select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as GiftPlan['status'] })}>{(Object.keys(GIFT_STATUS_LABELS) as GiftPlan['status'][]).map(s => <option key={s} value={s}>{GIFT_STATUS_LABELS[s]}</option>)}</select></label></div>
      <label>Ý tưởng quà<input maxLength={120} value={form.idea} placeholder="Khăn len, sách nấu ăn…" onChange={e => setForm({ ...form, idea: e.target.value })} /></label>
      <div className="records-two"><label>Ngân sách (đ)<input inputMode="numeric" value={form.budget} placeholder="300k" onChange={e => setForm({ ...form, budget: e.target.value, error: '' })} /></label><label>Đã chi thật (đ)<input inputMode="numeric" value={form.actual} placeholder="Chưa mua" onChange={e => setForm({ ...form, actual: e.target.value, error: '' })} /></label></div>
      <label>Ghi chú<textarea rows={2} maxLength={300} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></label>
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
    {gotForm && <LifeDialog title={gotForm.id ? gotForm.giftName || 'Quà đã nhận' : 'Quà đã nhận'} onClose={() => setGotForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{gotForm.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: gotForm.id!, deleted: true }], 'Đã xoá.')) setGotForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setGotForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={saveGot}>Lưu</button></div>}>
      <label>Món quà<input maxLength={80} value={gotForm.giftName} placeholder="Bình giữ nhiệt, hộp bánh…" onChange={e => setGotForm({ ...gotForm, giftName: e.target.value, error: '' })} /></label>
      <label>Người tặng<input maxLength={60} value={gotForm.giver} placeholder="Chị Lan, bạn An…" onChange={e => setGotForm({ ...gotForm, giver: e.target.value, error: '' })} /></label>
      <div className="records-two"><label>Dịp (tuỳ chọn)<input maxLength={60} value={gotForm.occasion} placeholder="Sinh nhật, tân gia…" onChange={e => setGotForm({ ...gotForm, occasion: e.target.value })} /></label><label>Ngày nhận<input type="date" value={gotForm.receivedDate} onChange={e => setGotForm({ ...gotForm, receivedDate: e.target.value || today })} /></label></div>
      <label className="commit-check"><input type="checkbox" checked={gotForm.thanked} onChange={e => setGotForm({ ...gotForm, thanked: e.target.checked })} />Đã cảm ơn người tặng</label>
      <label>Ghi chú<textarea rows={2} maxLength={300} value={gotForm.note} onChange={e => setGotForm({ ...gotForm, note: e.target.value })} /></label>
      {gotForm.error && <p className="habits-error" role="alert">{gotForm.error}</p>}
    </LifeDialog>}
  </section>;
}

// ---- Pin xã hội ----
type BatteryForm = { id: string | null; title: string; day: string; kind: SocialLog['kind']; energy: number; note: string; error: string };
export function BatteryPanel({ space, today, notify }: Props) {
  const apply = useApply(space, notify);
  const s = useMemo(() => socialStats(space.items, today), [space.items, today]);
  const [form, setForm] = useState<BatteryForm | null>(null);
  const peak = Math.max(1, ...s.weeks.map(w => w.count));
  const save = () => {
    if (!form) return;
    const title = form.title.trim();
    if (!title) { setForm({ ...form, error: 'Ghi tên buổi gặp hoặc nhóm bạn.' }); return; }
    if (apply([socialChange(form.id, form.day, { title, kind: form.kind, energy: form.energy, note: form.note.trim() })], form.id ? 'Đã lưu.' : 'Đã ghi buổi gặp.')) setForm(null);
  };
  const goal = (n: number) => { if (n >= 1 && n <= 14) apply([socialGoalChange(n)], `Mục tiêu ${n} buổi mỗi tuần.`); };
  return <section className="people-section circle-panel" aria-label="Pin xã hội">
    <div className="circle-battery" data-tone={s.net > 0 ? 'up' : s.net < 0 ? 'down' : 'even'}>
      <BatteryCharging size={26} aria-hidden="true" />
      <div><span className="habits-kicker">TUẦN NÀY · TỪ {shortDate(s.weekStart)}</span><strong>{s.count}/{s.weeklyGoal} buổi gặp · pin {energyText(s.net)}</strong><p>{s.text}</p></div>
    </div>
    <div className="circle-goal"><span>Mục tiêu mỗi tuần</span><button type="button" aria-label="Giảm mục tiêu" onClick={() => goal(s.weeklyGoal - 1)} disabled={s.weeklyGoal <= 1}><Minus size={15} /></button><b>{s.weeklyGoal}</b><button type="button" aria-label="Tăng mục tiêu" onClick={() => goal(s.weeklyGoal + 1)} disabled={s.weeklyGoal >= 14}><Plus size={15} /></button></div>
    <div className="circle-weeks" aria-label="4 tuần gần đây">{s.weeks.map(w => <div key={w.start}><span style={{ height: `${Math.round(w.count / peak * 100)}%` }} data-tone={w.net > 0 ? 'up' : w.net < 0 ? 'down' : 'even'} /><small>{shortDate(w.start)}</small><b>{w.count}</b></div>)}</div>
    {s.byKind.length > 0 && <ul className="records-plain circle-kinds">{s.byKind.map(k => <li key={k.kind}><span><strong>{SOCIAL_KIND_LABELS[k.kind]}</strong><small>{k.count} buổi · trung bình {energyText(k.avg)}{s.mostCharging === k.kind ? ' · nạp pin nhiều nhất' : s.mostDraining === k.kind ? ' · hao pin nhất' : ''}</small></span></li>)}</ul>}
    <button type="button" className="life-primary commit-add" onClick={() => setForm({ id: null, title: '', day: today, kind: 'friends', energy: 0, note: '', error: '' })}><Plus size={17} aria-hidden="true" />Ghi buổi gặp</button>
    {s.recent.length > 0 ? <ul className="records-plain">{s.recent.map(l => <li key={l.id}><button type="button" onClick={() => setForm({ id: l.id, title: l.data.title, day: l.day!, kind: l.data.kind, energy: l.data.energy, note: l.data.note, error: '' })}><span><strong>{l.data.title}</strong><small>{shortDate(l.day!)} · {SOCIAL_KIND_LABELS[l.data.kind]} · {ENERGY_LEVELS.find(([v]) => v === l.data.energy)![1]} ({energyText(l.data.energy)})</small></span></button></li>)}</ul>
      : <p className="commit-empty">Sau mỗi buổi gặp, tự chấm xem mình được nạp pin hay bị rút pin. Vài tuần sau bạn sẽ thấy kiểu gặp gỡ nào hợp với mình.</p>}

    {form && <LifeDialog title={form.id ? 'Buổi gặp' : 'Ghi buổi gặp'} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{form.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: form.id!, deleted: true }], 'Đã xoá.')) setForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={save}>Lưu</button></div>}>
      <label>Buổi gặp<input maxLength={80} value={form.title} placeholder="Cà phê với nhóm đại học…" onChange={e => setForm({ ...form, title: e.target.value, error: '' })} /></label>
      <label>Ngày<input type="date" value={form.day} max={today} onChange={e => setForm({ ...form, day: e.target.value || today })} /></label>
      <span className="life-caption">Gặp ai</span>
      <div className="life-chips">{(Object.keys(SOCIAL_KIND_LABELS) as SocialLog['kind'][]).map(k => <button type="button" key={k} aria-pressed={form.kind === k} className={form.kind === k ? 'selected' : ''} onClick={() => setForm({ ...form, kind: k })}>{SOCIAL_KIND_LABELS[k]}</button>)}</div>
      <span className="life-caption">Sau buổi đó, pin của bạn</span>
      <div className="life-chips circle-energy">{ENERGY_LEVELS.map(([v, label]) => <button type="button" key={v} data-energy={v} aria-pressed={form.energy === v} className={form.energy === v ? 'selected' : ''} onClick={() => setForm({ ...form, energy: v })}>{energyText(v)} · {label}</button>)}</div>
      <label>Ghi chú<textarea rows={2} maxLength={300} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></label>
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
  </section>;
}
