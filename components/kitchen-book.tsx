'use client';
import { useMemo, useState, type ReactNode } from 'react';
import { ChefHat, Dices, MapPin, PartyPopper, Plus, ShoppingBasket, Star, Trash2, Users } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { MealWeekPanel } from './home-more';
import { useLifeSpace } from './use-life-space';
import type { Eatery, HostEvent, LifeChange, MyDish } from '../lib/life-spaces';
import { dishChange, dishCookedChange, dishRateChange, dishSummary, dishViews, eateryAreas, eateryChange, eateryPick, eateryTriedChange, eateryViews, hostChange, hostDefaultChecklist, hostIngredients, hostKey, hostToggleChange, hostViews, splitLines, type DishSort, type EateryFilter } from '../lib/kitchen-book';
import { amountOf, vnd } from '../lib/ledger';
import { dayKey } from '../lib/habits';
import type { Meal } from '../lib/meal-merge';
import type { Recipe } from '../content/meal-catalog';

export type KitchenTab = 'dishes' | 'week' | 'eateries' | 'hosting';
const TABS: [KitchenTab, string][] = [['dishes', 'Món tủ của tôi'], ['week', 'Thực đơn tuần'], ['eateries', 'Quán ngon'], ['hosting', 'Tiếp khách']];
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const intOrNull = (raw: string) => raw.trim() && /^\d+$/.test(raw.trim()) ? Number(raw.trim()) : null;
const moneyOrNull = (raw: string) => raw.trim() ? amountOf(raw) : null;

type DishForm = { id: string | null; name: string; minutes: string; cost: string; servings: string; ingredients: string; steps: string; note: string; keep: Pick<MyDish, 'rating' | 'cookCount' | 'lastCooked'>; error: string };
type EateryForm = { id: string | null; name: string; area: string; status: Eatery['status']; bestDish: string; rating: number | null; avgPrice: string; lastVisit: string; wantReason: string; wantSource: string; note: string; error: string };
type TriedForm = { id: string; name: string; rating: number | null; bestDish: string; avgPrice: string };
type HostForm = { id: string | null; title: string; eventDate: string; guestCount: string; note: string; menu: HostEvent['menu']; keep: Pick<HostEvent, 'checklist' | 'shoppingAdded'>; pick: string; error: string };
type Mode = { type: 'dish'; form: DishForm } | { type: 'dishView'; id: string } | { type: 'eatery'; form: EateryForm } | { type: 'tried'; form: TriedForm } | { type: 'host'; form: HostForm } | { type: 'hostView'; id: string } | null;

function Stars({ value, onPick, label }: { value: number; onPick?: (n: number) => void; label: string }) {
  return <span className="kb-stars" role={onPick ? 'group' : 'img'} aria-label={`${label}: ${value || 'chưa chấm'}${value ? '/5' : ''}`}>{[1, 2, 3, 4, 5].map(n => onPick
    ? <button type="button" key={n} aria-label={`${n} sao`} aria-pressed={value >= n} onClick={() => onPick(n)}><Star size={18} fill={value >= n ? 'currentColor' : 'none'} /></button>
    : <Star key={n} size={13} fill={value >= n ? 'currentColor' : 'none'} aria-hidden="true" />)}</span>;
}

// Bếp riêng: món tủ tự ghi, sổ quán ngon và kế hoạch tiếp khách, trong một cửa sổ của Ăn uống.
export function KitchenBook({ initial, weekDay, meals, onOpenDay, onClose, notify, recipes, onAddShopping }: { initial: KitchenTab; weekDay?: string; meals: readonly Meal[]; onOpenDay: (day: string) => void; onClose: () => void; notify: (message: string) => void; recipes: readonly Recipe[]; onAddShopping: (titles: string[], source: string) => number | false }) {
  const space = useLifeSpace('kitchen');
  const today = dayKey(new Date());
  const [tab, setTab] = useState<KitchenTab>(initial);
  const [mode, setMode] = useState<Mode>(null);
  const [sort, setSort] = useState<DishSort>('name');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<EateryFilter>('all');
  const [area, setArea] = useState('');
  const [seed, setSeed] = useState<number | null>(null);
  const [newCheck, setNewCheck] = useState('');
  const dishes = useMemo(() => dishViews(space.items, sort, query), [space.items, sort, query]);
  const allDishes = useMemo(() => dishViews(space.items), [space.items]);
  const summary = useMemo(() => dishSummary(space.items, today), [space.items, today]);
  const eateries = useMemo(() => eateryViews(space.items, filter, area), [space.items, filter, area]);
  const areas = useMemo(() => eateryAreas(space.items), [space.items]);
  const hosts = useMemo(() => hostViews(space.items, today), [space.items, today]);
  const apply = (changes: LifeChange[], done: string) => { const r = space.apply(changes); notify(r.ok ? done : r.reason); return r.ok; };
  const back = () => setMode(null);
  const toShopping = (titles: string[], source: string) => { if (!titles.length) { notify('Món này chưa có nguyên liệu nào.'); return false; } const n = onAddShopping(titles, source); if (n === false) return false; notify(n ? `Đã thêm ${n} nguyên liệu vào Cần mua.` : 'Các nguyên liệu đã có trong Cần mua.'); return true; };

  // ---- forms ----
  const openDish = (d?: typeof allDishes[number]) => setMode({ type: 'dish', form: d ? { id: d.id, name: d.data.name, minutes: d.data.minutes ? String(d.data.minutes) : '', cost: d.data.cost ? String(d.data.cost) : '', servings: d.data.servings ? String(d.data.servings) : '', ingredients: d.data.ingredients.join('\n'), steps: d.data.steps.join('\n'), note: d.data.note, keep: { rating: d.data.rating, cookCount: d.data.cookCount, lastCooked: d.data.lastCooked }, error: '' } : { id: null, name: '', minutes: '', cost: '', servings: '', ingredients: '', steps: '', note: '', keep: { rating: 0, cookCount: 0, lastCooked: null }, error: '' } });
  const saveDish = (form: DishForm) => {
    const name = form.name.trim(), cost = moneyOrNull(form.cost);
    if (!name) { setMode({ type: 'dish', form: { ...form, error: 'Ghi tên món.' } }); return; }
    if (form.cost.trim() && cost === null) { setMode({ type: 'dish', form: { ...form, error: 'Chi phí chưa đọc được, ví dụ 60k.' } }); return; }
    const minutes = intOrNull(form.minutes), servings = intOrNull(form.servings);
    if (apply([dishChange(form.id, { name, minutes: minutes && minutes <= 1440 ? minutes : null, cost, servings: servings && servings <= 50 ? servings : null, ingredients: splitLines(form.ingredients, 30), steps: splitLines(form.steps, 15), note: form.note.trim(), ...form.keep })], form.id ? 'Đã lưu món.' : `Đã thêm “${name}” vào Món tủ.`)) setMode(form.id ? { type: 'dishView', id: form.id } : null);
  };
  const openEatery = (r?: typeof eateries[number]) => setMode({ type: 'eatery', form: r ? { id: r.id, ...r.data, avgPrice: r.data.avgPrice === null ? '' : String(r.data.avgPrice), lastVisit: r.data.lastVisit ?? '', error: '' } : { id: null, name: '', area: area || '', status: 'want', bestDish: '', rating: null, avgPrice: '', lastVisit: '', wantReason: '', wantSource: '', note: '', error: '' } });
  const saveEatery = (form: EateryForm) => {
    const name = form.name.trim(), placeArea = form.area.trim(), avgPrice = moneyOrNull(form.avgPrice);
    if (!name || !placeArea) { setMode({ type: 'eatery', form: { ...form, error: 'Ghi tên quán và khu vực.' } }); return; }
    if (form.avgPrice.trim() && avgPrice === null) { setMode({ type: 'eatery', form: { ...form, error: 'Giá chưa đọc được, ví dụ 70k.' } }); return; }
    if (apply([eateryChange(form.id, { name, area: placeArea, status: form.status, bestDish: form.bestDish.trim(), rating: form.rating, avgPrice, lastVisit: form.lastVisit || null, wantReason: form.wantReason.trim(), wantSource: form.wantSource.trim(), note: form.note.trim() })], form.id ? 'Đã lưu quán.' : `Đã thêm ${name}.`)) back();
  };
  const openHost = (h?: typeof hosts[number]) => setMode({ type: 'host', form: h ? { id: h.id, title: h.data.title, eventDate: h.data.eventDate, guestCount: String(h.data.guestCount), note: h.data.note, menu: h.data.menu, keep: { checklist: h.data.checklist, shoppingAdded: h.data.shoppingAdded }, pick: '', error: '' } : { id: null, title: '', eventDate: today, guestCount: '4', note: '', menu: [], keep: { checklist: hostDefaultChecklist(), shoppingAdded: false }, pick: '', error: '' } });
  const saveHost = (form: HostForm) => {
    const title = form.title.trim(), guests = intOrNull(form.guestCount);
    if (!title || !form.eventDate) { setMode({ type: 'host', form: { ...form, error: 'Ghi tên buổi và ngày đón khách.' } }); return; }
    if (!guests || guests > 50) { setMode({ type: 'host', form: { ...form, error: 'Số khách từ 1 tới 50.' } }); return; }
    const change = hostChange(form.id, { title, eventDate: form.eventDate, guestCount: guests, note: form.note.trim(), menu: form.menu, ...form.keep });
    if (apply([change], form.id ? 'Đã lưu buổi tiếp khách.' : `Đã lên kế hoạch “${title}”.`)) setMode({ type: 'hostView', id: (change as { id: string }).id });
  };
  const menuOptions = [...allDishes.map(d => ({ ref: 'd:' + d.id, title: d.data.name, mine: true })), ...recipes.map(r => ({ ref: 'r:' + r.id, title: r.title, mine: false }))];

  // ---- render ----
  let title = 'Bếp riêng', body: ReactNode = null, footer: ReactNode = undefined;
  if (mode?.type === 'dish') {
    const f = mode.form, set = (patch: Partial<DishForm>) => setMode({ type: 'dish', form: { ...f, ...patch, error: '' } });
    title = f.id ? 'Sửa món' : 'Thêm món tủ';
    body = <div className="kb-form">
      <label>Tên món<input maxLength={80} value={f.name} placeholder="Canh chua cá, gà kho gừng…" onChange={e => set({ name: e.target.value })} /></label>
      <div className="records-two kb-three"><label>Phút<input inputMode="numeric" value={f.minutes} placeholder="30" onChange={e => set({ minutes: e.target.value })} /></label><label>Chi phí (đ)<input inputMode="numeric" value={f.cost} placeholder="60k" onChange={e => set({ cost: e.target.value })} /></label><label>Phần ăn<input inputMode="numeric" value={f.servings} placeholder="2" onChange={e => set({ servings: e.target.value })} /></label></div>
      <label>Nguyên liệu, mỗi dòng một thứ<textarea rows={5} value={f.ingredients} placeholder={'Cá basa 300g\nCà chua\nDứa'} onChange={e => set({ ingredients: e.target.value })} /></label>
      <label>Cách làm, mỗi dòng một bước<textarea rows={5} value={f.steps} placeholder={'Sơ chế cá\nNấu nước dùng'} onChange={e => set({ steps: e.target.value })} /></label>
      <label>Ghi chú<textarea rows={2} maxLength={300} value={f.note} placeholder="Mẹo nhỏ, ai thích ăn món này…" onChange={e => set({ note: e.target.value })} /></label>
      {f.error && <p className="habits-error" role="alert">{f.error}</p>}
    </div>;
    footer = <div className="life-actions"><button type="button" className="life-secondary" onClick={() => setMode(f.id ? { type: 'dishView', id: f.id } : null)}>Huỷ</button><button type="button" className="life-primary" onClick={() => saveDish(f)}>Lưu</button></div>;
  } else if (mode?.type === 'dishView') {
    const d = allDishes.find(x => x.id === mode.id);
    if (d) {
      title = d.data.name;
      body = <div className="kb-detail">
        <p className="kb-meta">{[d.data.minutes ? `${d.data.minutes} phút` : '', d.data.cost ? `khoảng ${vnd(d.data.cost)}` : '', d.data.servings ? `${d.data.servings} phần` : ''].filter(Boolean).join(' · ') || 'Món của bạn'}</p>
        <Stars value={d.data.rating} label="Chấm điểm" onPick={n => apply([dishRateChange(d, n)], n === d.data.rating ? 'Đã bỏ điểm.' : `Đã chấm ${n} sao.`)} />
        <p className="kb-meta">{d.data.cookCount ? `Đã nấu ${d.data.cookCount} lần · lần gần nhất ${shortDate(d.data.lastCooked!)}` : 'Chưa nấu lần nào'}</p>
        <div className="life-actions kb-actions"><button type="button" className="life-primary" onClick={() => apply([dishCookedChange(d, today)], `Đã ghi: nấu ${d.data.name} hôm nay.`)}><ChefHat size={16} aria-hidden="true" />Đã nấu hôm nay</button><button type="button" className="life-secondary" onClick={() => toShopping(d.data.ingredients, 'Ăn uống · món tủ')}><ShoppingBasket size={16} aria-hidden="true" />Nguyên liệu vào Cần mua</button></div>
        {d.data.ingredients.length > 0 && <><h4 className="ledger-subhead">Nguyên liệu</h4><ul className="kb-bullets">{d.data.ingredients.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
        {d.data.steps.length > 0 && <><h4 className="ledger-subhead">Cách làm</h4><ol className="kb-steps">{d.data.steps.map((x, i) => <li key={i}>{x}</li>)}</ol></>}
        {d.data.note && <p className="life-caption">{d.data.note}</p>}
      </div>;
      footer = <div className="life-actions"><button type="button" className="life-secondary" onClick={() => { if (apply([{ id: d.id, deleted: true }], 'Đã xoá món.')) back(); }}><Trash2 size={15} aria-hidden="true" />Xoá</button><button type="button" className="life-primary" onClick={() => openDish(d)}>Sửa</button></div>;
    }
  } else if (mode?.type === 'eatery') {
    const f = mode.form, set = (patch: Partial<EateryForm>) => setMode({ type: 'eatery', form: { ...f, ...patch, error: '' } });
    title = f.id ? f.name || 'Quán' : 'Thêm quán';
    body = <div className="kb-form">
      <div className="life-chips" role="group" aria-label="Tình trạng">{([['want', 'Muốn thử'], ['tried', 'Đã thử']] as const).map(([id, label]) => <button type="button" key={id} aria-pressed={f.status === id} className={f.status === id ? 'selected' : ''} onClick={() => set({ status: id })}>{label}</button>)}</div>
      <label>Tên quán<input maxLength={80} value={f.name} placeholder="Phở Hòa, bún chả…" onChange={e => set({ name: e.target.value })} /></label>
      <label>Khu vực<input maxLength={60} list="kb-areas" value={f.area} placeholder="Quận 1, Cầu Giấy…" onChange={e => set({ area: e.target.value })} /><datalist id="kb-areas">{areas.map(a => <option key={a} value={a} />)}</datalist></label>
      {f.status === 'tried' ? <>
        <span className="life-caption">Bạn chấm</span><Stars value={f.rating ?? 0} label="Chấm quán" onPick={n => set({ rating: f.rating === n ? null : n })} />
        <div className="records-two"><label>Món ngon nhất<input maxLength={80} value={f.bestDish} onChange={e => set({ bestDish: e.target.value })} /></label><label>Lần gần nhất<input type="date" value={f.lastVisit} max={today} onChange={e => set({ lastVisit: e.target.value })} /></label></div>
      </> : <div className="records-two"><label>Vì sao muốn thử<input maxLength={160} value={f.wantReason} placeholder="Nghe nói bánh xèo giòn" onChange={e => set({ wantReason: e.target.value })} /></label><label>Ai gợi ý<input maxLength={80} value={f.wantSource} placeholder="Bạn Mai, TikTok…" onChange={e => set({ wantSource: e.target.value })} /></label></div>}
      <label>Giá mỗi người (đ)<input inputMode="numeric" value={f.avgPrice} placeholder="70k" onChange={e => set({ avgPrice: e.target.value })} /></label>
      <label>Ghi chú<textarea rows={2} maxLength={300} value={f.note} placeholder="Giờ mở cửa, chỗ gửi xe…" onChange={e => set({ note: e.target.value })} /></label>
      {f.error && <p className="habits-error" role="alert">{f.error}</p>}
    </div>;
    footer = <div className="life-actions">{f.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: f.id!, deleted: true }], 'Đã xoá quán.')) back(); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={back}>Huỷ</button>}<button type="button" className="life-primary" onClick={() => saveEatery(f)}>Lưu</button></div>;
  } else if (mode?.type === 'tried') {
    const f = mode.form, set = (patch: Partial<TriedForm>) => setMode({ type: 'tried', form: { ...f, ...patch } });
    title = `Đã thử ${f.name}`;
    body = <div className="kb-form">
      <span className="life-caption">Bạn chấm quán này</span><Stars value={f.rating ?? 0} label="Chấm quán" onPick={n => set({ rating: f.rating === n ? null : n })} />
      <label>Món ngon nhất<input maxLength={80} value={f.bestDish} onChange={e => set({ bestDish: e.target.value })} /></label>
      <label>Giá mỗi người (đ)<input inputMode="numeric" value={f.avgPrice} placeholder="70k" onChange={e => set({ avgPrice: e.target.value })} /></label>
    </div>;
    footer = <div className="life-actions"><button type="button" className="life-secondary" onClick={back}>Huỷ</button><button type="button" className="life-primary" onClick={() => { const row = eateries.find(r => r.id === f.id) ?? eateryViews(space.items).find(r => r.id === f.id); if (row && apply([eateryTriedChange(row, { rating: f.rating, bestDish: f.bestDish.trim(), avgPrice: moneyOrNull(f.avgPrice), day: today })], `Đã chuyển ${f.name} sang Đã thử.`)) back(); }}>Lưu</button></div>;
  } else if (mode?.type === 'host') {
    const f = mode.form, set = (patch: Partial<HostForm>) => setMode({ type: 'host', form: { ...f, ...patch, error: '' } });
    const chosen = new Set(f.menu.map(m => m.ref)), q = f.pick.trim().toLowerCase();
    const options = menuOptions.filter(o => !chosen.has(o.ref) && (!q || o.title.toLowerCase().includes(q))).slice(0, q ? 12 : 8);
    title = f.id ? 'Sửa buổi tiếp khách' : 'Tiếp khách';
    body = <div className="kb-form">
      <label>Buổi gì, ai tới<input maxLength={80} value={f.title} placeholder="Bạn đại học tới ăn tối" onChange={e => set({ title: e.target.value })} /></label>
      <div className="records-two"><label>Ngày<input type="date" value={f.eventDate} onChange={e => set({ eventDate: e.target.value })} /></label><label>Số khách<input inputMode="numeric" value={f.guestCount} onChange={e => set({ guestCount: e.target.value })} /></label></div>
      <label>Ghi chú<textarea rows={2} maxLength={300} value={f.note} placeholder="Giờ đến, ai kiêng món gì…" onChange={e => set({ note: e.target.value })} /></label>
      <h4 className="ledger-subhead">Thực đơn {f.menu.length > 0 && `· ${f.menu.length} món`}</h4>
      {f.menu.length > 0 && <ul className="kb-menu">{f.menu.map(m => <li key={m.ref}><span>{m.title}</span><button type="button" aria-label={`Bỏ ${m.title}`} onClick={() => set({ menu: f.menu.filter(x => x.ref !== m.ref) })}>Bỏ</button></li>)}</ul>}
      {f.menu.length < 12 && <><label>Thêm món vào thực đơn<input value={f.pick} placeholder="Tìm trong Món tủ và công thức" onChange={e => set({ pick: e.target.value })} /></label>
        <div className="life-chips">{options.map(o => <button type="button" key={o.ref} onClick={() => set({ menu: [...f.menu, { ref: o.ref, title: o.title }], pick: '' })}><Plus size={14} aria-hidden="true" />{o.title}{o.mine ? ' ★' : ''}</button>)}</div></>}
      {f.error && <p className="habits-error" role="alert">{f.error}</p>}
    </div>;
    footer = <div className="life-actions"><button type="button" className="life-secondary" onClick={() => setMode(f.id ? { type: 'hostView', id: f.id } : null)}>Huỷ</button><button type="button" className="life-primary" onClick={() => saveHost(f)}>Lưu</button></div>;
  } else if (mode?.type === 'hostView') {
    const h = hosts.find(x => x.id === mode.id);
    if (h) {
      const ingredients = hostIngredients(h.data, recipes, allDishes);
      const addCheck = () => { const label = newCheck.trim(); if (!label || h.data.checklist.length >= 20) return; if (apply([hostChange(h.id, { ...h.data, checklist: [...h.data.checklist, { key: hostKey(), label, done: false }] })], 'Đã thêm việc chuẩn bị.')) setNewCheck(''); };
      title = h.data.title;
      body = <div className="kb-detail">
        <p className="kb-meta"><Users size={14} aria-hidden="true" /> {h.data.guestCount} khách · {shortDate(h.data.eventDate)} · {h.label}</p>
        {h.data.note && <p className="life-caption">{h.data.note}</p>}
        <h4 className="ledger-subhead">Chuẩn bị · {h.done}/{h.total}</h4>
        <ul className="kb-checks">{h.data.checklist.map(c => <li key={c.key}><label className="commit-check"><input type="checkbox" checked={c.done} onChange={() => apply([hostToggleChange(h, c.key)], c.done ? 'Đã bỏ đánh dấu.' : 'Xong một việc.')} />{c.label}</label>{!['don-nha', 'mua-do', 'du-phong'].includes(c.key) && <button type="button" className="life-text-button" aria-label={`Xoá ${c.label}`} onClick={() => apply([hostChange(h.id, { ...h.data, checklist: h.data.checklist.filter(x => x.key !== c.key) })], 'Đã xoá việc.')}>Xoá</button>}</li>)}</ul>
        {h.data.checklist.length < 20 && <div className="kb-addcheck"><input aria-label="Việc chuẩn bị khác" maxLength={120} value={newCheck} placeholder="Mượn thêm ghế, mua đá…" onChange={e => setNewCheck(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addCheck(); }} /><button type="button" className="life-secondary" onClick={addCheck}>Thêm</button></div>}
        <h4 className="ledger-subhead">Thực đơn</h4>
        {h.data.menu.length ? <ul className="kb-bullets">{h.data.menu.map(m => <li key={m.ref}>{m.title}</li>)}</ul> : <p className="life-caption">Chưa chọn món. Bấm Sửa để thêm từ Món tủ hoặc công thức.</p>}
        {ingredients.length > 0 && <button type="button" className="life-secondary full" onClick={() => { if (toShopping(ingredients, 'Ăn uống · tiếp khách') && !h.data.shoppingAdded) space.apply([hostChange(h.id, { ...h.data, shoppingAdded: true })]); }}><ShoppingBasket size={16} aria-hidden="true" />{h.data.shoppingAdded ? 'Thêm lại' : 'Thêm'} {ingredients.length} nguyên liệu vào Cần mua</button>}
        {ingredients.length > 0 && <p className="life-caption">Tên nguyên liệu lấy từ công thức, chưa nhân theo {h.data.guestCount} khách. Bạn chỉnh số lượng trong Cần mua.</p>}
      </div>;
      footer = <div className="life-actions"><button type="button" className="life-secondary" onClick={() => { if (apply([{ id: h.id, deleted: true }], 'Đã xoá buổi tiếp khách.')) back(); }}><Trash2 size={15} aria-hidden="true" />Xoá</button><button type="button" className="life-primary" onClick={() => openHost(h)}>Sửa</button></div>;
    }
  }
  if (!body) {
    const pick = seed === null ? null : eateryPick(space.items, today, area, seed);
    body = !space.ready ? <p role="status">Đang mở…</p> : <div className="kb-home">
      <div className="commit-tabs records-tabs" role="tablist" aria-label="Bếp riêng">{TABS.map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>
      {tab === 'dishes' && <section aria-label="Món tủ của tôi">
        <div className="circle-summary"><ChefHat size={20} aria-hidden="true" /><span><strong>{summary.count ? `${summary.count} món của riêng bạn` : 'Món tủ của riêng bạn'}</strong><small>{summary.count ? `Đã nấu ${summary.cooked} lần · tháng này ${summary.thisMonth} món` : 'Ghi những món bạn nấu quen tay, kèm nguyên liệu và cách làm.'}</small></span></div>
        {summary.forgotten.length > 0 && <p className="life-caption">Lâu rồi chưa nấu: {summary.forgotten.slice(0, 3).map(d => d.data.name).join(', ')}.</p>}
        {summary.count > 3 && <label className="life-search kb-search"><input aria-label="Tìm món tủ" value={query} placeholder="Tìm theo tên hoặc nguyên liệu" onChange={e => setQuery(e.target.value)} /></label>}
        {summary.count > 1 && <div className="life-chips" role="group" aria-label="Sắp xếp">{([['name', 'Tên'], ['rating', 'Chấm cao'], ['cooked', 'Nấu nhiều']] as const).map(([id, label]) => <button type="button" key={id} aria-pressed={sort === id} className={sort === id ? 'selected' : ''} onClick={() => setSort(id)}>{label}</button>)}</div>}
        <ul className="records-plain">{dishes.map(d => <li key={d.id}><button type="button" onClick={() => setMode({ type: 'dishView', id: d.id })}><span><strong>{d.data.name}</strong><small>{[d.data.minutes ? `${d.data.minutes} phút` : '', d.data.cookCount ? `nấu ${d.data.cookCount} lần` : 'chưa nấu', d.data.ingredients.length ? `${d.data.ingredients.length} nguyên liệu` : ''].filter(Boolean).join(' · ')}</small></span>{d.data.rating > 0 && <Stars value={d.data.rating} label="Điểm" />}</button></li>)}</ul>
        {query && !dishes.length && <p className="commit-empty">Chưa thấy món khớp “{query}”.</p>}
        <button type="button" className="life-secondary commit-add" onClick={() => openDish()}><Plus size={17} aria-hidden="true" />Thêm món tủ</button>
      </section>}
      {tab === 'eateries' && <section aria-label="Sổ quán ngon">
        <div className="life-chips" role="group" aria-label="Lọc quán">{([['all', 'Tất cả'], ['tried', 'Đã thử'], ['want', 'Muốn thử']] as const).map(([id, label]) => <button type="button" key={id} aria-pressed={filter === id} className={filter === id ? 'selected' : ''} onClick={() => setFilter(id)}>{label}</button>)}</div>
        {areas.length > 1 && <label className="kb-area"><MapPin size={15} aria-hidden="true" /><select aria-label="Khu vực" value={area} onChange={e => setArea(e.target.value)}><option value="">Mọi khu vực</option>{areas.map(a => <option key={a} value={a}>{a}</option>)}</select></label>}
        {eateryViews(space.items).length > 0 && <button type="button" className="life-secondary full" onClick={() => setSeed(Math.random())}><Dices size={16} aria-hidden="true" />Hôm nay ăn đâu?</button>}
        {pick && <div className="kb-pick"><span>{pick.why}</span><strong>{pick.place.data.name}</strong><small>{pick.place.data.area}{pick.place.data.bestDish ? ` · ${pick.place.data.bestDish}` : ''}{pick.place.data.avgPrice ? ` · khoảng ${vnd(pick.place.data.avgPrice)}/người` : ''}</small></div>}
        {seed !== null && !pick && <p className="life-caption">Chưa có quán muốn thử hay quán chấm 4 sao trở lên lâu chưa ghé{area ? ` ở ${area}` : ''}.</p>}
        <ul className="commit-list">{eateries.map(r => <li key={r.id}>
          <button type="button" className="commit-main" onClick={() => openEatery(r)}><span><strong>{r.data.name}<em className="commit-tag">{r.data.area}</em></strong><small>{r.data.status === 'tried' ? [r.data.bestDish, r.data.avgPrice ? `${vnd(r.data.avgPrice)}/người` : '', r.data.lastVisit ? `ghé ${shortDate(r.data.lastVisit)}` : ''].filter(Boolean).join(' · ') || 'Đã thử' : [r.data.wantReason, r.data.wantSource ? `gợi ý: ${r.data.wantSource}` : ''].filter(Boolean).join(' · ') || 'Muốn thử'}</small></span>{r.data.status === 'tried' ? (r.data.rating ? <Stars value={r.data.rating} label="Điểm" /> : null) : <span className="due-chip" data-tone="soon">Muốn thử</span>}</button>
          {r.data.status === 'want' && <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => setMode({ type: 'tried', form: { id: r.id, name: r.data.name, rating: null, bestDish: '', avgPrice: r.data.avgPrice ? String(r.data.avgPrice) : '' } })}>Đã thử</button></div>}
        </li>)}</ul>
        {!eateries.length && <p className="commit-empty">{filter === 'want' ? 'Quán bạn bè giới thiệu, quán thấy trên mạng… ghi lại để lần sau khỏi quên.' : filter === 'tried' ? 'Ghi quán đã thử, món ngon nhất và giá để lần sau chọn nhanh.' : 'Ghi quán đã thử và quán muốn thử, kèm khu vực, món ngon và giá.'}</p>}
        <button type="button" className="life-secondary commit-add" onClick={() => openEatery()}><Plus size={17} aria-hidden="true" />Thêm quán</button>
      </section>}
      {tab === 'hosting' && <section aria-label="Tiếp khách">
        <ul className="commit-list">{hosts.map(h => <li key={h.id}><button type="button" className="commit-main" onClick={() => setMode({ type: 'hostView', id: h.id })}><span><strong>{h.data.title}</strong><small>{h.data.guestCount} khách · {shortDate(h.data.eventDate)} · {h.data.menu.length} món · chuẩn bị {h.done}/{h.total}</small></span><span className="due-chip" data-tone={h.past ? undefined : h.daysLeft <= 1 ? 'today' : h.daysLeft <= 7 ? 'soon' : undefined}>{h.label}</span></button></li>)}</ul>
        {!hosts.length && <p className="commit-empty">Có khách tới nhà? Lên thực đơn từ Món tủ và công thức, đánh dấu việc chuẩn bị, rồi đẩy nguyên liệu sang Cần mua.</p>}
        <button type="button" className="life-secondary commit-add" onClick={() => openHost()}><PartyPopper size={17} aria-hidden="true" />Lên kế hoạch tiếp khách</button>
      </section>}
      {tab === 'week' && <MealWeekPanel recipes={recipes} meals={meals} startDay={weekDay} onOpenDay={onOpenDay} onAddShopping={onAddShopping} notify={notify} />}
      <LifeSyncCard space={space} what="bếp riêng" stored="Món tủ tự ghi, thực đơn tuần, quán ngon và các buổi tiếp khách" notify={notify} />
    </div>;
  }
  return <LifeDialog title={title} onClose={onClose} onBack={mode ? back : undefined} className="habits-sheet kitchen-book" scrollBody footer={footer}>{body}</LifeDialog>;
}
