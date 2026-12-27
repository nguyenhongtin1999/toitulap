'use client';
// Giai đoạn 10.1 · Danh sách chờ mua: muốn mua gì thì cho vào đây, đợi 24/48/72 giờ rồi mới quyết.
// "Vẫn mua" ghi luôn khoản chi vào Sổ chi tiêu; "Thôi" cộng giá vào số tiền đã giữ lại.
import { useEffect, useState } from 'react';
import { Hourglass, Plus, Trash2, Undo2 } from 'lucide-react';
import type { TabProps } from './saving-wealth';
import { WishPanel, type WishForm } from './share-panels';
import { useLifeSpace } from './use-life-space';
import { CATEGORY_TONES } from './wallet-home-cards';
import { HeroStats, HeroTag, Meter, PageHero, RowInside, Sum, sized, type PageTone } from './wallet-page-kit';
import { IdeaTiles, type Idea } from './wallet-page-parts';
import { WISH_WAITS, type Wish } from '../lib/life-spaces';
import { amountOf, vnd } from '../lib/ledger';
import { decideWish, newWish, shortDay, undoWish, wishChange, wishStats, wishViews, type WishView } from '../lib/money-insights';
import { linePicture } from '../lib/wallet-picture';
import { roundMoney } from '../lib/wallet-widget';

const stamp = () => Date.now();
const blank = (name = '', price = ''): WishForm => ({ id: null, addedAt: null, name, price, reason: '', category: 'Mua sắm', waitHours: 48, error: '' });
const IDEAS: readonly Idea[] = [{ title: 'Giày mới', picture: 'sport', tone: 'sky', text: 'Để chờ' }, { title: 'Tai nghe', picture: 'fun', tone: 'lime', text: 'Để chờ' }, { title: 'Áo khoác', picture: 'clothes', tone: 'peach', text: 'Để chờ' }, { title: 'Đồ trang trí', picture: 'boxes', tone: 'mint', text: 'Để chờ' }];
// Re-render every 30 seconds so the countdown and the "đã hết giờ chờ" state stay current.
export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(timer); }, []);
  return now;
}

/** Phần Chờ mua của trang Tiết kiệm: món nào hết giờ chờ thì hỏi lại ngay tại hàng, món đã quyết vẫn đổi ý được. */
export function WishList({ items, apply, today, now, hidden, eye, done, notify }: TabProps & { now: number; notify: (m: string) => void }) {
  const views = wishViews(items, now), stats = wishStats(views), waiting = views.filter(v => !v.wish.decision).sort((a, b) => Number(b.ready) - Number(a.ready)), decided = views.filter(v => v.wish.decision), [form, setForm] = useState<WishForm | null>(null);
  const amount = (n: number) => hidden ? '••••' : vnd(n), big = amount(stats.escapedTotal), held = waiting.reduce((n, v) => n + v.wish.price, 0), looks = (v: WishView) => ({ picture: linePicture({ title: v.wish.name, income: false, category: v.wish.category }), tone: CATEGORY_TONES[v.wish.category] as PageTone, title: v.wish.name, value: <Sum>{amount(v.wish.price)}</Sum> });
  const save = () => {
    if (!form) return;
    const name = form.name.trim(), price = amountOf(form.price);
    if (!name || !price) { setForm({ ...form, error: 'Nhập tên món và giá, ví dụ 890k.' }); return; }
    const old = views.find(v => v.id === form.id), fields = { name, price, reason: form.reason, category: form.category, waitHours: form.waitHours };
    if (apply([old ? wishChange(old.id, old.day, { ...old.wish, ...fields, reason: form.reason.trim() }) : newWish(fields, stamp(), today)], old ? `Đã sửa ${name}.` : `Đã cho “${name}” vào danh sách chờ ${form.waitHours} giờ.`, true)) setForm(null);
  };
  const edit = (v: WishView) => setForm({ id: v.id, addedAt: v.wish.addedAt, name: v.wish.name, price: String(v.wish.price), reason: v.wish.reason, category: v.wish.category, waitHours: v.wish.waitHours, error: '' }), drop = (v: WishView) => apply([{ id: v.id, deleted: true }], `Đã xoá ${v.wish.name}.`, true);
  const decide = (v: WishView, decision: 'bought' | 'dropped') => {
    const r = decideWish(v, decision, now, today);
    if (!r.ok) { notify(r.reason); return; }
    apply(r.changes, decision === 'bought' ? `Đã ghi khoản chi ${vnd(v.wish.price)} cho ${v.wish.name}.` : `Giữ lại được ${vnd(v.wish.price)}. Cò tự hào về bạn!`, true);
  };
  const remove = (v: WishView) => <button type="button" className="wq-act" aria-label={`Xoá ${v.wish.name}`} onClick={() => { drop(v); }}><Trash2 size={17} strokeWidth={2.2} aria-hidden="true" /></button>;
  return <>
    <PageHero hue="green" label="Danh sách chờ mua" picture="shift" tag={<HeroTag Icon={Hourglass}>Chờ rồi hãy mua</HeroTag>} lead={<>Đã giữ lại{eye}</>} value={big} size={sized(big)} sub={stats.escapedCount ? <>Nhờ <b>{stats.escapedCount} lần</b> thôi không mua</> : 'Đợi một hai ngày, cơn muốn mua thường dịu đi'}>
      <HeroStats items={[[`${stats.waitingCount} món`, 'Đang chờ'], [waiting.length ? hidden ? '••••' : roundMoney(held) : '0 ₫', 'Đang cân nhắc'], [`${stats.boughtCount} món`, 'Vẫn mua']]} />
      <div className="wq-do"><button type="button" data-main="" onClick={() => setForm(blank())}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Món muốn mua</button></div>
    </PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-wishes"><div className="wh-head"><h3 className="wh-title" id="wq-wishes">{waiting.length ? 'Đang chờ' : 'Lần tới muốn chốt đơn ngay'}</h3>{stats.readyCount > 0 && <span className="wq-chip">{stats.readyCount} món hết giờ chờ</span>}</div>
      {waiting.length > 0 && <ul className="wq-asks" aria-label="Món đang chờ">{waiting.map(v => <li key={v.id}><div className="wq-acted"><button type="button" className="wq-row" aria-label={`Sửa ${v.wish.name}`} onClick={() => edit(v)}><RowInside {...looks(v)} detail={v.wish.reason ? <span className="wq-one">{v.wish.reason}</span> : `Thêm ngày ${shortDay(v.day)}`} /></button>{remove(v)}</div>
        {v.ready ? <><p className="wq-note">Đã đợi đủ {v.wish.waitHours} giờ. Giờ bạn còn muốn không?</p><div className="wq-do"><button type="button" onClick={() => decide(v, 'bought')}>Vẫn mua</button><button type="button" data-main="" onClick={() => decide(v, 'dropped')}>Thôi, giữ tiền</button></div></> : <div className="wq-wait"><Meter value={v.progress / 100} label={`Đã đợi ${v.progress}%`} /><span>Còn {v.left} nữa mới quyết</span></div>}</li>)}</ul>}
      {!waiting.length && <IdeaTiles label="Món hay muốn mua" items={IDEAS} onPick={i => setForm(blank(i.title))} />}
      {!waiting.length && <p className="wq-note">Cho món ấy vào đây trước. Hết giờ chờ, app hỏi lại bạn còn muốn không.</p>}</section>
    {decided.length > 0 && <section className="wh-card" aria-labelledby="wq-decided"><div className="wh-head"><h3 className="wh-title" id="wq-decided">Đã quyết<small>{decided.length} món</small></h3></div><ul className="wq-rows">{decided.map(v => <li key={v.id} className="wq-acted"><div className="wq-row"><RowInside {...looks(v)} detail={`${v.wish.decision === 'dropped' ? 'Đã thôi' : 'Đã mua'} ngày ${shortDay(v.wish.decidedOn!)}`} income={v.wish.decision === 'dropped'} /></div><button type="button" className="wq-act" aria-label={`Đổi ý về ${v.wish.name}`} onClick={() => apply(undoWish(v), v.wish.decision === 'bought' ? `Đã đưa ${v.wish.name} về danh sách chờ và xoá khoản chi tự ghi.` : `Đã đưa ${v.wish.name} về danh sách chờ.`, true)}><Undo2 size={17} strokeWidth={2.2} aria-hidden="true" /></button></li>)}</ul></section>}

    {form && <WishPanel form={form} onChange={setForm} onSave={save} onDelete={form.id ? () => { const v = views.find(x => x.id === form.id); if (v && drop(v)) setForm(null); } : undefined} onClose={() => setForm(null)} />}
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
