'use client';
import { useMemo, useState } from 'react';
import { PackageCheck, Plus, Truck } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { ORDER_STATUSES, type OnlineOrder } from '../lib/life-spaces';
import { ORDER_SHOPS, ORDER_STATUS_LABELS, orderChange, orderStatusChange, orderSummary, orderViews, type OrderFilter } from '../lib/online-orders';
import { amountOf, vnd } from '../lib/ledger';
import { addDays } from '../lib/health-records';
import { dayKey } from '../lib/habits';

const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
type Form = { id: string | null; itemName: string; shop: string; price: string; orderDate: string; expectedDate: string; status: OnlineOrder['status']; receivedDate: string | null; note: string; error: string };

// Đơn hàng online: ghi món đã đặt để biết đơn nào sắp tới, đơn nào trễ, tháng này đã chi bao nhiêu.
export function OnlineOrders({ notify }: { notify: (message: string) => void }) {
  const space = useLifeSpace('prices');
  const today = dayKey(new Date());
  const [filter, setFilter] = useState<OrderFilter>('active');
  const [form, setForm] = useState<Form | null>(null);
  const views = useMemo(() => orderViews(space.items, today, filter), [space.items, today, filter]);
  const sum = useMemo(() => orderSummary(space.items, today), [space.items, today]);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const apply = (changes: Parameters<typeof space.apply>[0], done: string) => { const r = space.apply(changes); notify(r.ok ? done : r.reason); return r.ok; };
  const open = (v?: typeof views[number]) => setForm(v ? { id: v.id, ...v.data, price: v.data.price ? String(v.data.price) : '', expectedDate: v.data.expectedDate ?? '', error: '' } : { id: null, itemName: '', shop: '', price: '', orderDate: today, expectedDate: '', status: 'da-dat', receivedDate: null, note: '', error: '' });
  const save = () => {
    if (!form) return;
    const itemName = form.itemName.trim(), price = form.price.trim() ? amountOf(form.price) : 0;
    if (!itemName) { setForm({ ...form, error: 'Ghi món đã đặt.' }); return; }
    if (price === null) { setForm({ ...form, error: 'Giá chưa đọc được, ví dụ 350k.' }); return; }
    const receivedDate = form.status === 'da-nhan' ? form.receivedDate ?? today : null;
    if (apply([orderChange(form.id, { itemName, shop: form.shop.trim(), price, orderDate: form.orderDate, expectedDate: form.expectedDate || null, status: form.status, receivedDate, note: form.note.trim() })], form.id ? 'Đã lưu đơn.' : `Đã ghi đơn ${itemName}.`)) setForm(null);
  };
  return <section className="orders-book" aria-label="Đơn hàng online">
    <div className="circle-summary"><Truck size={20} aria-hidden="true" /><span><strong>{sum.active ? `${sum.active} đơn đang chờ giao` : 'Không có đơn nào đang chờ'}</strong><small>{[sum.late ? `${sum.late} đơn trễ hẹn` : '', sum.today ? `${sum.today} đơn dự kiến tới hôm nay` : '', `Tháng này ${sum.monthCount} đơn · ${vnd(sum.monthSpent)}`].filter(Boolean).join(' · ')}</small></span></div>
    <div className="life-chips" role="group" aria-label="Lọc đơn">{([['active', 'Đang chờ'], ['done', 'Đã xong'], ['all', 'Tất cả']] as const).map(([id, label]) => <button type="button" key={id} aria-pressed={filter === id} className={filter === id ? 'selected' : ''} onClick={() => setFilter(id)}>{label}</button>)}</div>
    <ul className="commit-list">{views.map(v => <li key={v.id}>
      <button type="button" className="commit-main" onClick={() => open(v)}><span><strong>{v.data.itemName}<em className="commit-tag">{ORDER_STATUS_LABELS[v.data.status]}</em></strong><small>{[v.data.shop, v.data.price ? vnd(v.data.price) : '', `đặt ${shortDate(v.data.orderDate)}`].filter(Boolean).join(' · ')}</small></span><span className="due-chip" data-tone={v.late ? 'late' : v.arrivingToday ? 'today' : v.data.status === 'da-nhan' ? 'done' : undefined}>{v.label}</span></button>
      {v.active && <div className="commit-row-actions">
        <button type="button" className="life-secondary" onClick={() => apply([orderStatusChange(v, 'da-nhan', today)], `Đã nhận ${v.data.itemName}.`)}><PackageCheck size={15} aria-hidden="true" />Đã nhận</button>
        {v.data.status === 'da-dat' && <button type="button" className="life-text-button" onClick={() => apply([orderStatusChange(v, 'dang-giao', today)], 'Đơn đang được giao.')}>Đang giao</button>}
      </div>}
    </li>)}</ul>
    {!views.length && <p className="commit-empty">{filter === 'active' ? 'Đặt gì online thì ghi lại: món gì, ở đâu, bao nhiêu tiền, dự kiến giao khi nào. App không đọc dữ liệu từ sàn nào cả.' : 'Chưa có đơn ở mục này.'}</p>}
    <button type="button" className="life-secondary commit-add" onClick={() => open()}><Plus size={17} aria-hidden="true" />Ghi đơn mới</button>
    <LifeSyncCard space={space} what="sổ giá và đơn hàng" stored="Giá bạn đã ghi và các đơn hàng online" notify={notify} />

    {form && <LifeDialog title={form.id ? form.itemName || 'Đơn hàng' : 'Đơn hàng online'} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{form.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: form.id!, deleted: true }], 'Đã xoá đơn.')) setForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={save}>Lưu</button></div>}>
      <label>Món đã đặt<input maxLength={80} value={form.itemName} placeholder="Tai nghe, ốp lưng…" onChange={e => setForm({ ...form, itemName: e.target.value, error: '' })} /></label>
      <div className="records-two"><label>Nơi mua<input maxLength={60} list="order-shops" value={form.shop} placeholder="Shopee, Lazada…" onChange={e => setForm({ ...form, shop: e.target.value })} /><datalist id="order-shops">{ORDER_SHOPS.map(s => <option key={s} value={s} />)}</datalist></label><label>Giá (đ)<input inputMode="numeric" value={form.price} placeholder="350k" onChange={e => setForm({ ...form, price: e.target.value, error: '' })} /></label></div>
      <div className="records-two"><label>Ngày đặt<input type="date" value={form.orderDate} max={today} onChange={e => setForm({ ...form, orderDate: e.target.value || today })} /></label><label>Dự kiến giao<input type="date" value={form.expectedDate} min={form.orderDate} onChange={e => setForm({ ...form, expectedDate: e.target.value })} /></label></div>
      <div className="life-chips">{[2, 3, 5, 7].map(n => <button type="button" key={n} onClick={() => setForm({ ...form, expectedDate: addDays(form.orderDate, n) })}>Sau {n} ngày</button>)}</div>
      <label>Tình trạng<select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as OnlineOrder['status'] })}>{ORDER_STATUSES.map(s => <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>)}</select></label>
      <label>Ghi chú<textarea rows={2} maxLength={300} value={form.note} placeholder="Mã đơn, màu, size…" onChange={e => setForm({ ...form, note: e.target.value })} /></label>
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
  </section>;
}
