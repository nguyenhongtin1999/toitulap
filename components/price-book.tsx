'use client';
import { useMemo, useState } from 'react';
import { Plus, Search, Store } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { PRICE_UNITS, type PriceLog } from '../lib/life-spaces';
import { amountOf, vnd } from '../lib/ledger';
import { knownItems, knownStores, priceChange, priceGroups, type PriceGroup } from '../lib/price-book';
import { dayKey } from '../lib/habits';

const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
type Form = { item: string; price: string; unit: PriceLog['unit']; store: string; day: string; note: string; error: string };

// Sổ giá chợ: write down what you paid, see it again next time.
export function PriceBook({ notify }: { notify: (message: string) => void }) {
  const space = useLifeSpace('prices');
  const today = dayKey(new Date());
  const [query, setQuery] = useState('');
  const groups = useMemo(() => priceGroups(space.items, query), [space.items, query]);
  const items = useMemo(() => knownItems(space.items), [space.items]), stores = useMemo(() => knownStores(space.items), [space.items]);
  const [form, setForm] = useState<Form | null>(null);
  const [open, setOpen] = useState<PriceGroup | null>(null);
  if (!space.ready) return null;
  const save = () => {
    if (!form) return;
    const item = form.item.trim(), price = amountOf(form.price);
    if (!item || !price) { setForm({ ...form, error: 'Nhập tên món và giá, ví dụ 140k.' }); return; }
    const r = space.apply([priceChange(null, form.day, { item, price, unit: form.unit, store: form.store.trim(), note: form.note.trim() })]);
    notify(r.ok ? `Đã ghi giá ${item}: ${vnd(price)}/${form.unit}.` : r.reason);
    if (r.ok) setForm(null);
  };
  const live = open ? groups.find(g => g.key === open.key) ?? null : null;
  return <section className="life-records price-book" aria-labelledby="price-book-title">
    <header className="records-head"><h3 id="price-book-title"><Store size={18} aria-hidden="true" />Sổ giá chợ</h3><span>Giá bạn đã trả, theo thời gian</span></header>
    {space.items.length > 4 && <label className="life-search price-search"><Search size={17} aria-hidden="true" /><input aria-label="Tìm trong sổ giá" value={query} placeholder="Thịt, trứng, Co.op…" onChange={e => setQuery(e.target.value)} /></label>}
    <ul className="commit-list">{groups.map(g => <li key={g.key}><button type="button" className="commit-main" onClick={() => setOpen(g)}>
      <span><strong>{g.item}</strong><small>{vnd(g.latest.log.price)}/{g.unit}{g.latest.log.store ? ` · ${g.latest.log.store}` : ''} · {shortDate(g.latest.day)}</small>{g.entries.length > 1 && <small>Thấp nhất {vnd(g.min.log.price)}{g.min.log.store ? ` (${g.min.log.store})` : ''} · cao nhất {vnd(g.max.log.price)}</small>}</span>
      {g.change !== null && g.change !== 0 && <span className="due-chip" data-tone={g.change > 0 ? 'late' : 'done'}>{g.change > 0 ? '+' : ''}{g.change}%</span>}</button></li>)}</ul>
    {!groups.length && <p className="commit-empty">{query ? 'Không có món nào khớp.' : 'Mỗi lần đi chợ, ghi giá vài món hay mua. Lần sau biết chỗ nào rẻ hơn và giá đang lên hay xuống.'}</p>}
    <button type="button" className="life-secondary commit-add" onClick={() => setForm({ item: '', price: '', unit: 'kg', store: stores[0] ?? '', day: today, note: '', error: '' })}><Plus size={17} aria-hidden="true" />Ghi giá</button>
    <LifeSyncCard space={space} what="sổ giá chợ" stored="Tên món, giá, đơn vị, nơi mua và ngày bạn ghi" notify={notify} />

    {form && <LifeDialog title="Ghi giá" onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setForm(null)}>Huỷ</button><button type="button" className="life-primary" onClick={save}>Lưu</button></div>}>
      <label>Món<input maxLength={60} list="price-items" value={form.item} placeholder="Thịt ba chỉ" onChange={e => { const item = e.target.value; const last = groups.find(g => g.item.toLowerCase() === item.toLowerCase()); setForm({ ...form, item, unit: last?.unit ?? form.unit, error: '' }); }} /><datalist id="price-items">{items.map(i => <option key={i} value={i} />)}</datalist></label>
      <div className="records-two"><label>Giá<input inputMode="decimal" value={form.price} placeholder="140k" onChange={e => setForm({ ...form, price: e.target.value, error: '' })} /></label><label>Mỗi<select value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value as PriceLog['unit'] })}>{PRICE_UNITS.map(u => <option key={u}>{u}</option>)}</select></label></div>
      {form.price && amountOf(form.price) !== null && <p className="life-caption">= {vnd(amountOf(form.price)!)}/{form.unit}</p>}
      <div className="records-two"><label>Nơi mua<input maxLength={60} list="price-stores" value={form.store} placeholder="Chợ gần nhà" onChange={e => setForm({ ...form, store: e.target.value })} /><datalist id="price-stores">{stores.map(s => <option key={s} value={s} />)}</datalist></label><label>Ngày<input type="date" max={today} value={form.day} onChange={e => setForm({ ...form, day: e.target.value || today })} /></label></div>
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
    {live && <LifeDialog title={`${live.item} · ${live.unit}`} onClose={() => setOpen(null)} className="habits-sheet" scrollBody>
      {live.stores.length > 1 && <><h4 className="ledger-subhead">Theo nơi mua (giá gần nhất)</h4><ul className="records-plain">{live.stores.map(s => <li key={s.store} className="records-row"><span><strong>{s.store}</strong><small>{shortDate(s.latest.day)}</small></span><strong>{vnd(s.latest.log.price)}</strong></li>)}</ul></>}
      <h4 className="ledger-subhead">Các lần ghi</h4>
      <ul className="records-plain">{live.entries.map(e => <li key={e.id} className="records-row"><span><strong>{vnd(e.log.price)}</strong><small>{shortDate(e.day)}/{e.day.slice(0, 4)}{e.log.store ? ` · ${e.log.store}` : ''}</small></span><button type="button" className="life-text-button" onClick={() => { const r = space.apply([{ id: e.id, deleted: true }]); notify(r.ok ? 'Đã xoá lần ghi.' : r.reason); if (live.entries.length === 1) setOpen(null); }}>Xoá</button></li>)}</ul>
    </LifeDialog>}
  </section>;
}
