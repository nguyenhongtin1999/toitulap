'use client';
// Giai đoạn 10.1 · Danh sách chờ mua: muốn mua gì thì cho vào đây, đợi 24/48/72 giờ rồi mới quyết.
// "Vẫn mua" ghi luôn khoản chi vào Sổ chi tiêu; "Thôi" cộng giá vào số tiền đã giữ lại.
import { useEffect, useState } from 'react';
import { Check, Hourglass, Plus, ShoppingBag, Undo2, X } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { useLifeSpace } from './use-life-space';
import { EXPENSE_CATEGORIES, WISH_WAITS, type LifeChange, type LifeItem, type Wish } from '../lib/life-spaces';
import { amountOf, vnd, type Expense } from '../lib/ledger';
import { decideWish, newWish, shortDay, undoWish, wishStats, wishViews, type WishView } from '../lib/money-insights';

type Apply = (changes: LifeChange[], message: string) => boolean;
type Form = { name: string; price: string; reason: string; category: Expense['category']; waitHours: Wish['waitHours']; error: string };
const blank = (name = '', price = ''): Form => ({ name, price, reason: '', category: 'Mua sắm', waitHours: 48, error: '' });
// Re-render every 30 seconds so the countdown and the "đã hết giờ chờ" state stay current.
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(timer); }, []);
  return now;
}

export function WishList({ items, apply, today, notify }: { items: readonly LifeItem[]; apply: Apply; today: string; notify: (m: string) => void }) {
  const now = useNow();
  const views = wishViews(items, now), stats = wishStats(views);
  const waiting = views.filter(v => !v.wish.decision), decided = views.filter(v => v.wish.decision);
  const [form, setForm] = useState<Form | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const save = () => {
    if (!form) return;
    const name = form.name.trim(), price = amountOf(form.price);
    if (!name || !price) { setForm({ ...form, error: 'Nhập tên món và giá, ví dụ 890k.' }); return; }
    if (apply([newWish({ name, price, reason: form.reason, category: form.category, waitHours: form.waitHours }, Date.now(), today)], `Đã cho “${name}” vào danh sách chờ ${form.waitHours} giờ.`)) setForm(null);
  };
  const decide = (v: WishView, decision: 'bought' | 'dropped') => {
    const r = decideWish(v, decision, now, today);
    if (!r.ok) { notify(r.reason); return; }
    apply(r.changes, decision === 'bought' ? `Đã ghi khoản chi ${vnd(v.wish.price)} cho “${v.wish.name}”.` : `Giữ lại được ${vnd(v.wish.price)}. Cò tự hào về bạn!`);
  };

  return <div className="wish-list">
    <div className="records-card mm-hero wish-hero"><Hourglass size={22} aria-hidden="true" /><div className="money-stats">
      <span><small>Đang chờ</small><strong>{stats.waitingCount} món</strong></span>
      <span data-tone="up"><small>Đã giữ lại</small><strong>{vnd(stats.escapedTotal)}</strong></span>
      <span><small>Mua sau khi chờ</small><strong>{stats.boughtCount} món</strong></span>
    </div></div>
    <button type="button" className="life-primary commit-add" onClick={() => setForm(blank())}><Plus size={18} aria-hidden="true" />Thêm món muốn mua</button>
    <p className="life-caption">Cơn muốn mua thường dịu đi sau một hai ngày. Hết giờ chờ mà vẫn thấy cần thì mua thoải mái; không còn muốn thì bấm “Thôi” để thấy số tiền mình đã giữ lại.</p>

    {waiting.length > 0 && <ul className="wish-rows" aria-label="Món đang chờ">{waiting.map(v => <li key={v.id} data-ready={v.ready || undefined}>
      <div className="wish-head"><span><strong>{v.wish.name}</strong><small>{v.wish.category} · thêm ngày {shortDay(v.day)} · chờ {v.wish.waitHours} giờ</small></span><b>{vnd(v.wish.price)}</b></div>
      {v.wish.reason && <p className="wish-reason">“{v.wish.reason}”</p>}
      {v.ready ? <div className="wish-actions"><span className="wish-ready"><Check size={15} aria-hidden="true" />Đã hết giờ chờ. Giờ bạn còn muốn không?</span><button type="button" className="life-secondary" onClick={() => decide(v, 'dropped')}>Thôi, không mua</button><button type="button" className="life-primary" onClick={() => decide(v, 'bought')}>Vẫn mua</button></div>
        : <><i className="ledger-bar" role="progressbar" aria-label={`Giờ chờ của ${v.wish.name}`} aria-valuenow={v.progress} aria-valuemin={0} aria-valuemax={100}><b style={{ width: v.progress + '%' }} /></i><small className="wish-left">Còn {v.left} nữa mới quyết.</small></>}
      {removing === v.id ? <div className="wish-confirm"><span>Xoá món này khỏi danh sách?</span><button type="button" className="life-text-button" onClick={() => setRemoving(null)}>Không</button><button type="button" className="life-text-button danger" onClick={() => { if (apply([{ id: v.id, deleted: true }], `Đã xoá “${v.wish.name}”.`)) setRemoving(null); }}>Xoá</button></div>
        : <button type="button" className="life-text-button wish-remove" onClick={() => setRemoving(v.id)}><X size={14} aria-hidden="true" />Xoá</button>}
    </li>)}</ul>}
    {!waiting.length && <div className="records-card wish-empty"><ShoppingBag size={22} aria-hidden="true" /><p>Chưa có món nào đang chờ. Lần tới muốn chốt đơn ngay, thử cho vào đây trước.</p></div>}

    {decided.length > 0 && <details className="life-details wish-done"><summary>Đã quyết · {decided.length} món</summary><ul className="wish-rows">{decided.map(v => <li key={v.id} data-decision={v.wish.decision!}>
      <div className="wish-head"><span><strong>{v.wish.name}</strong><small>{v.wish.decision === 'dropped' ? 'Đã thôi' : 'Đã mua'} ngày {shortDay(v.wish.decidedOn!)}</small></span><b>{vnd(v.wish.price)}</b></div>
      <button type="button" className="life-text-button" onClick={() => apply(undoWish(v), v.wish.decision === 'bought' ? 'Đã đưa món về danh sách chờ và xoá khoản chi tự ghi.' : 'Đã đưa món về danh sách chờ.')}><Undo2 size={14} aria-hidden="true" />Đổi ý</button>
    </li>)}</ul></details>}

    {form && <LifeDialog title="Món muốn mua" onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setForm(null)}>Huỷ</button><button type="button" className="life-primary" onClick={save}>Bắt đầu chờ</button></div>}>
      <WishFields form={form} onChange={setForm} />
    </LifeDialog>}
  </div>;
}

function WishFields({ form, onChange }: { form: Form; onChange: (f: Form) => void }) {
  return <>
    <label>Tên món<input maxLength={80} value={form.name} placeholder="Tai nghe, giày chạy…" onChange={e => onChange({ ...form, name: e.target.value, error: '' })} /></label>
    <label>Giá<input inputMode="decimal" value={form.price} placeholder="890k" onChange={e => onChange({ ...form, price: e.target.value, error: '' })} /></label>
    {form.price && amountOf(form.price) !== null && <p className="life-caption">= {vnd(amountOf(form.price)!)}</p>}
    <label>Vì sao muốn mua (tuỳ chọn)<input maxLength={200} value={form.reason} placeholder="Đôi cũ đã mòn đế…" onChange={e => onChange({ ...form, reason: e.target.value })} /></label>
    <label>Nếu mua, ghi vào danh mục<select value={form.category} onChange={e => onChange({ ...form, category: e.target.value as Expense['category'] })}>{EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
    <div className="life-chips" role="group" aria-label="Thời gian chờ">{WISH_WAITS.map(h => <button type="button" key={h} aria-pressed={form.waitHours === h} className={form.waitHours === h ? 'selected' : ''} onClick={() => onChange({ ...form, waitHours: h })}>Chờ {h} giờ</button>)}</div>
    {form.error && <p className="habits-error" role="alert">{form.error}</p>}
  </>;
}

// Từ "Đừng mua vội": cho món đang cân nhắc vào danh sách chờ chỉ với một chạm.
export function WishQuickAdd({ title, price, notify, onOpenWish }: { title: string; price: number | null; notify: (m: string) => void; onOpenWish?: () => void }) {
  const money = useLifeSpace('money');
  const now = useNow();
  const [hours, setHours] = useState<Wish['waitHours']>(48);
  const [added, setAdded] = useState('');
  if (!money.ready) return null;
  const stats = wishStats(wishViews(money.items, now));
  const name = title.trim();
  const add = () => {
    if (!name || !price) return;
    const today = new Date(), day = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const r = money.apply([newWish({ name, price, waitHours: hours }, Date.now(), day)]);
    if (r.ok) { setAdded(name); notify(`Đã cho “${name}” vào danh sách chờ ${hours} giờ.`); } else notify(r.reason);
  };
  return <section className="pausebuy-genz-wish records-card" aria-labelledby="pausebuy-wish-title">
    <h3 id="pausebuy-wish-title"><Hourglass size={18} aria-hidden="true" />Chờ rồi hãy quyết</h3>
    <p className="life-caption">Cho món này vào Danh sách chờ mua. Hết giờ chờ, app hỏi lại bạn còn muốn không.</p>
    <div className="life-chips" role="group" aria-label="Thời gian chờ">{WISH_WAITS.map(h => <button type="button" key={h} aria-pressed={hours === h} className={hours === h ? 'selected' : ''} onClick={() => setHours(h)}>{h} giờ</button>)}</div>
    <button type="button" className="life-primary full" disabled={!name || !price || added === name} onClick={add}>{added === name && name ? 'Đã cho vào danh sách chờ' : !price ? 'Nhập tên và giá ở trên trước' : `Chờ ${hours} giờ rồi quyết`}</button>
    {(stats.waitingCount > 0 || stats.escapedCount > 0) && <p className="life-caption">Đang chờ {stats.waitingCount} món{stats.readyCount ? `, ${stats.readyCount} món đã hết giờ chờ` : ''}{stats.escapedTotal ? ` · đã giữ lại ${vnd(stats.escapedTotal)}` : ''}.</p>}
    {onOpenWish && <button type="button" className="life-text-button" onClick={onOpenWish}>Mở Danh sách chờ mua</button>}
  </section>;
}
