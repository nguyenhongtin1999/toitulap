'use client';
import { useMemo, useState } from 'react';
import { ChefHat, ChevronLeft, ChevronRight, Copy, KeyRound, Lock, Plus, ShoppingBasket, Sparkles, Trash2, UtensilsCrossed, Zap } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { useLifeSpace } from './use-life-space';
import { dayKey } from '../lib/habits';
import { addDays } from '../lib/health-records';
import { mondayOf } from '../lib/self-score';
import { MEAL_SLOTS, STASH_GROUPS, type LifeItem, type MealPlanEntry, type MyDish, type StashItem } from '../lib/life-spaces';
import { mergeMeals, prepEntries, slotOf, slotTitles, weekSlots, weekText, type Meal } from '../lib/meal-merge';
import { useLife } from './life-workspace';
import { CLEAN_DEFAULT_MONTHS, EVN_SOURCE, MEAL_SLOT_LABELS, ROOM_INFO, STASH_LABELS, STASH_SAMPLES, cleanChange, cleanDone, cleanSetup, deepCleanViews, electricForecast, ingredientNames, mealPlanChange, mealPrep, stashChange, stashRows, type CleanRoom, type MealSlot, type RecipeRef } from '../lib/home-more';

const short = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const full = (day: string) => `${short(day)}/${day.slice(0, 4)}`;
const vnd = (n: number) => n.toLocaleString('vi-VN') + ' đ';
const WEEK = ['Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật'];
const dishRows = (items: readonly LifeItem[]) => items.filter(i => i.kind === 'dish').map(i => ({ id: i.id, day: i.day, data: i.data as unknown as MyDish }));

// ---------------------------------------------------------------- Thực đơn tuần & nấu gộp (Bếp riêng)
// meals: bữa ghi ở trang Bữa, hiện chung trong từng ô; chạm vào thì mở trang Bữa đúng ngày đó.
export function MealWeekPanel({ recipes, meals, startDay, onOpenDay, onAddShopping, notify }: { recipes: readonly RecipeRef[]; meals: readonly Meal[]; startDay?: string; onOpenDay: (day: string) => void; onAddShopping: (titles: string[], source: string) => number | false; notify: (m: string) => void }) {
  const kitchen = useLifeSpace('kitchen');
  const today = dayKey(new Date());
  const [monday, setMonday] = useState(() => mondayOf(startDay ?? today));
  const [pick, setPick] = useState<{ day: string; slot: MealSlot; title: string; ref: string | null; note: string; query: string } | null>(null);
  const [prepDay, setPrepDay] = useState<string | null>(null);
  const week = useMemo(() => weekSlots(kitchen.items, meals, monday), [kitchen.items, meals, monday]);
  const dishes = useMemo(() => dishRows(kitchen.items), [kitchen.items]);
  const prep = useMemo(() => { const day = week.days.find(d => d.day === prepDay); return day ? mealPrep(prepEntries(day), recipes, dishes) : null; }, [prepDay, week, recipes, dishes]);
  const save = (entry: MealPlanEntry | null) => { if (!pick) return; const r = kitchen.apply([mealPlanChange(pick.day, pick.slot, entry)]); notify(r.ok ? (entry ? `Đã xếp ${entry.title} cho ${MEAL_SLOT_LABELS[pick.slot].toLowerCase()} ${short(pick.day)}.` : 'Đã bỏ món.') : r.reason); if (r.ok) setPick(null); };
  const options = pick ? [...dishes.map(d => ({ ref: `d:${d.id}`, title: d.data.name, note: 'Món tủ' })), ...recipes.map(r => ({ ref: `r:${r.id}`, title: r.title, note: `${r.minutes} phút` }))].filter(o => !pick.query.trim() || o.title.toLowerCase().includes(pick.query.trim().toLowerCase())).slice(0, 12) : [];
  const gather = () => { const names = ingredientNames(week.days.flatMap(prepEntries), recipes, dishes); if (!names.length) { notify('Các món trong tuần chưa có nguyên liệu: chọn món từ Món tủ hoặc công thức.'); return; } const n = onAddShopping(names, 'Ăn uống · thực đơn tuần'); if (n !== false) notify(n ? `Đã thêm ${n} nguyên liệu còn thiếu vào Cần mua.` : 'Cần mua đã có đủ các nguyên liệu này.'); };
  const copy = () => { const text = weekText(week.days); if (!text) { notify('Tuần này chưa xếp món nào.'); return; } void navigator.clipboard?.writeText(`Thực đơn tuần ${short(monday)} – ${short(addDays(monday, 6))}\n${text}`).then(() => notify('Đã chép thực đơn để gửi.'), () => notify('Trình duyệt chưa cho chép. Thử lại nhé.')); };
  return <section aria-label="Thực đơn tuần" className="meal-week">
    <div className="pill-nav meal-week-nav"><button type="button" className="life-icon" aria-label="Tuần trước" onClick={() => setMonday(addDays(monday, -7))}><ChevronLeft size={17} /></button><strong>{short(monday)} – {short(addDays(monday, 6))}</strong><button type="button" className="life-icon" aria-label="Tuần sau" onClick={() => setMonday(addDays(monday, 7))}><ChevronRight size={17} /></button></div>
    <ul className="meal-week-days">{week.days.map((d, i) => <li key={d.day} data-today={d.day === today || undefined}>
      <header><b>{WEEK[i]} {short(d.day)}</b>{prepEntries(d).length > 0 && <button type="button" className="life-text-button" onClick={() => setPrepDay(d.day)}><ChefHat size={14} aria-hidden="true" />Nấu gộp</button>}</header>
      <div className="meal-week-slots">{MEAL_SLOTS.map(s => { const { entry: e, own } = d.slots[s], titles = slotTitles(d.slots[s]), elsewhere = !e && own.length > 0; return <button type="button" key={s} data-empty={!titles.length || undefined} data-own={own.length > 0 || undefined} onClick={() => elsewhere ? onOpenDay(d.day) : setPick({ day: d.day, slot: s, title: e?.title ?? '', ref: e?.ref ?? null, note: e?.note ?? '', query: '' })}><small>{MEAL_SLOT_LABELS[s]}</small><span>{titles.length ? titles.join(', ') : '+'}</span></button>; })}</div>
    </li>)}</ul>
    <div className="life-actions meal-week-actions"><button type="button" className="life-secondary" onClick={gather}><ShoppingBasket size={16} aria-hidden="true" />Gom nguyên liệu vào Cần mua</button><button type="button" className="life-text-button" onClick={copy}><Copy size={15} aria-hidden="true" />Chép thực đơn</button></div>
    <p className="life-caption">Đã xếp {week.planned} bữa, gồm cả bữa ghi ở trang Bữa (ô có chấm cam). Món chọn từ Món tủ hoặc công thức có sẵn nguyên liệu; món tự ghi chỉ có tên.</p>
    {pick && <LifeDialog title={`${MEAL_SLOT_LABELS[pick.slot]} · ${WEEK[(new Date(pick.day + 'T00:00:00Z').getUTCDay() + 6) % 7]} ${short(pick.day)}`} onClose={() => setPick(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{week.days.find(d => d.day === pick.day)?.slots[pick.slot].entry && <button type="button" className="life-secondary" onClick={() => save(null)}>Bỏ món</button>}<button type="button" className="life-primary" disabled={!pick.title.trim()} onClick={() => save({ ref: pick.ref, title: pick.title.trim(), note: pick.note.trim() })}>Lưu</button></div>}>
      <label>Món<input maxLength={80} value={pick.title} placeholder="Gõ tên món hoặc chọn bên dưới" onChange={e => setPick({ ...pick, title: e.target.value, ref: null, query: e.target.value })} /></label>
      <ul className="meal-pick">{options.map(o => <li key={o.ref}><button type="button" aria-pressed={pick.ref === o.ref} onClick={() => setPick({ ...pick, ref: o.ref, title: o.title })}><span>{o.title}</span><small>{o.note}</small></button></li>)}</ul>
      <label>Ghi chú<input maxLength={120} value={pick.note} placeholder="Nấu sẵn tối hôm trước, ăn ngoài…" onChange={e => setPick({ ...pick, note: e.target.value })} /></label>
    </LifeDialog>}
    {prepDay && prep && <LifeDialog title={`Nấu gộp ${short(prepDay)}`} onClose={() => setPrepDay(null)} className="habits-sheet" scrollBody>
      {prep.order.length > 0 && <><h4 className="ledger-subhead">Thứ tự nấu gợi ý</h4><ol className="prep-order">{prep.order.map((o, i) => <li key={i}><span>{o.title}</span><small>{o.minutes ? `${o.minutes} phút` : 'chưa rõ thời gian'}</small></li>)}</ol>
        <p className="life-caption">Món lâu làm trước, món nhanh làm sau. Nấu nối tiếp khoảng {prep.totalMinutes} phút; làm song song sẽ nhanh hơn.</p></>}
      {prep.ingredients.length > 0 && <><h4 className="ledger-subhead">Nguyên liệu gộp</h4><ul className="records-plain money-break">{prep.ingredients.map(i => <li key={i.name}><span>{i.name.charAt(0).toUpperCase() + i.name.slice(1)}</span><b>{i.qty || '—'}</b></li>)}</ul>
        <button type="button" className="life-secondary commit-add" onClick={() => { const n = onAddShopping(prep.ingredients.map(i => i.name), 'Ăn uống · nấu gộp'); if (n !== false) notify(n ? `Đã thêm ${n} nguyên liệu vào Cần mua.` : 'Cần mua đã có đủ.'); }}><ShoppingBasket size={16} aria-hidden="true" />Thêm phần còn thiếu vào Cần mua</button></>}
      {prep.freeform.length > 0 && <p className="life-caption">Món tự ghi, chưa có công thức: {prep.freeform.join(', ')}.</p>}
    </LifeDialog>}
  </section>;
}
export function MealTodayCard({ today }: { today: string }) {
  const kitchen = useLifeSpace('kitchen'), life = useLife();
  if (!kitchen.ready || !life.ready) return null;
  const meals = mergeMeals(life.values.pantry.meals.filter(m => m.day === today), kitchen.items).filter(m => m.day === today).sort((a, b) => MEAL_SLOTS.indexOf(slotOf(a)) - MEAL_SLOTS.indexOf(slotOf(b)));
  if (!meals.length) return null;
  return <section className="today-daily-card meal-today" aria-labelledby="meal-today-title">
    <header><span id="meal-today-title"><UtensilsCrossed size={17} aria-hidden="true" />Thực đơn hôm nay</span></header>
    <ul>{meals.map(m => <li key={m.id}><span>{m.title}<small className="today-daily-sub">{[MEAL_SLOT_LABELS[slotOf(m)], m.status === 'eaten' ? 'đã ăn' : '', m.note].filter(Boolean).join(' · ')}</small></span></li>)}</ul>
  </section>;
}

// ---------------------------------------------------------------- Nơi cất đồ quan trọng (Giấy tờ & bảo hành)
export function StashPanel({ notify }: { notify: (m: string) => void }) {
  const papers = useLifeSpace('papers');
  const rows = useMemo(() => stashRows(papers.items), [papers.items]);
  const [form, setForm] = useState<(StashItem & { id: string | null; error: string }) | null>(null);
  const save = () => {
    if (!form) return;
    if (!form.name.trim() || !form.place.trim()) { setForm({ ...form, error: 'Ghi tên món đồ và nơi cất.' }); return; }
    const r = papers.apply([stashChange(form.id, { name: form.name.trim(), place: form.place.trim(), group: form.group, note: form.note.trim() })]);
    if (r.ok) { notify('Đã lưu nơi cất.'); setForm(null); } else setForm({ ...form, error: r.reason });
  };
  return <section aria-label="Nơi cất đồ quan trọng" className="stash-panel">
    <p className="life-caption stash-privacy"><Lock size={14} aria-hidden="true" /> Chỉ hiện ở đây, khi bạn tự mở. Không đưa lên trang Hôm nay, bản tin hay gợi ý nào. Đừng ghi mật khẩu hay mã két.</p>
    {STASH_GROUPS.map(g => { const list = rows.filter(r => r.s.group === g); return list.length ? <div key={g}><h4 className="ledger-subhead">{STASH_LABELS[g]}</h4>
      <ul className="commit-list">{list.map(r => <li key={r.id}><button type="button" className="commit-main" onClick={() => setForm({ id: r.id, ...r.s, error: '' })}><span><strong>{r.s.name}</strong><small><KeyRound size={12} aria-hidden="true" /> {r.s.place}{r.s.note ? ` · ${r.s.note}` : ''}</small></span></button></li>)}</ul></div> : null; })}
    {!rows.length && <p className="commit-empty">Ghi chỗ để chìa khoá dự phòng, giấy tờ gốc, ổ cứng sao lưu… để lúc cần không phải lục cả nhà.</p>}
    <button type="button" className="life-secondary commit-add" onClick={() => setForm({ id: null, name: '', place: '', group: 'docs', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Thêm nơi cất</button>
    {form && <LifeDialog title={form.id ? 'Sửa nơi cất' : 'Nơi cất đồ'} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{form.id && <button type="button" className="life-secondary" onClick={() => { const r = papers.apply([{ id: form.id!, deleted: true }]); if (r.ok) { notify('Đã xoá.'); setForm(null); } }}>Xoá</button>}<button type="button" className="life-primary" onClick={save}>Lưu</button></div>}>
      {!form.id && <div className="life-chips" role="group" aria-label="Gợi ý">{STASH_SAMPLES.map(x => <button type="button" key={x.name} onClick={() => setForm({ ...form, name: x.name, group: x.group, error: '' })}>{x.name}</button>)}</div>}
      <label>Món đồ<input maxLength={80} value={form.name} onChange={e => setForm({ ...form, name: e.target.value, error: '' })} /></label>
      <label>Cất ở đâu<input maxLength={160} value={form.place} placeholder="Ngăn kéo thứ 2 tủ đầu giường, nhờ chị Lan giữ…" onChange={e => setForm({ ...form, place: e.target.value, error: '' })} /></label>
      <label>Nhóm<select value={form.group} onChange={e => setForm({ ...form, group: e.target.value as StashItem['group'] })}>{STASH_GROUPS.map(g => <option key={g} value={g}>{STASH_LABELS[g]}</option>)}</select></label>
      <label>Ghi chú<input maxLength={200} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></label>
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
  </section>;
}

// ---------------------------------------------------------------- Dọn sâu theo phòng (Sổ nhà)
export function DeepCleanPanel({ notify }: { notify: (m: string) => void }) {
  const home = useLifeSpace('home');
  const today = dayKey(new Date());
  const rooms = useMemo(() => deepCleanViews(home.items, today).map((r, i) => ({ r, i })).sort((a, b) => Number(!!b.r.due) - Number(!!a.r.due) || Number(!!b.r.d) - Number(!!a.r.d) || (a.r.daysLeft ?? 9999) - (b.r.daysLeft ?? 9999) || a.i - b.i).map(x => x.r), [home.items, today]);
  const [setup, setSetup] = useState<{ room: CleanRoom; cycle: number; last: string } | null>(null);
  const [adding, setAdding] = useState<{ room: CleanRoom; text: string } | null>(null);
  const run = (changes: Parameters<typeof home.apply>[0], done: string) => { const r = home.apply(changes); notify(r.ok ? done : r.reason); return r.ok; };
  const due = rooms.filter(r => r.due);
  return <section aria-label="Dọn sâu theo phòng" className="deep-clean">
    {due.length > 0 && <p className="money-year-warn">Tới kỳ dọn sâu: {due.map(r => r.label.toLowerCase()).join(', ')}.</p>}
    {rooms.map(r => <div key={r.room} className="records-card clean-room" data-due={r.due || undefined}>
      <header className="body-head"><h3><Sparkles size={17} aria-hidden="true" />{r.label}</h3>{r.configured ? <span className="due-chip" data-tone={r.due ? 'late' : (r.daysLeft ?? 99) <= 14 ? 'soon' : 'later'}>{r.daysLeft === null ? 'Chưa dọn lần nào' : r.daysLeft < 0 ? `Quá ${-r.daysLeft} ngày` : r.daysLeft === 0 ? 'Tới kỳ hôm nay' : `Còn ${r.daysLeft} ngày`}</span> : null}</header>
      {!r.d ? <><p className="life-caption">Gợi ý: {ROOM_INFO[r.room].tasks.join(', ').toLowerCase()}.</p><button type="button" className="life-secondary" onClick={() => setSetup({ room: r.room, cycle: CLEAN_DEFAULT_MONTHS, last: '' })}><Plus size={16} aria-hidden="true" />Lên lịch dọn sâu</button></> : <>
        <p className="life-caption">Mỗi {r.d.cycleMonths} tháng{r.d.lastDone ? ` · lần gần nhất ${full(r.d.lastDone)} · kỳ tới ${full(r.next!)}` : ''}. <button type="button" className="life-text-button" onClick={() => setSetup({ room: r.room, cycle: r.d!.cycleMonths, last: r.d!.lastDone ?? '' })}>Đổi</button></p>
        <ul className="clean-tasks">{r.d.tasks.map((t, i) => <li key={i}><label className="commit-check"><input type="checkbox" checked={t.done} onChange={() => run([cleanChange(r.room, { ...r.d!, tasks: r.d!.tasks.map((x, j) => j === i ? { ...x, done: !x.done } : x) })], t.done ? 'Đã bỏ tick.' : 'Đã tick.')} />{t.text}</label><button type="button" className="coach-dismiss" aria-label={`Bỏ việc ${t.text}`} onClick={() => run([cleanChange(r.room, { ...r.d!, tasks: r.d!.tasks.filter((_, j) => j !== i) })], 'Đã bỏ việc.')}><Trash2 size={14} /></button></li>)}</ul>
        {adding?.room === r.room ? <div className="day-plan-tpl-save"><input maxLength={80} value={adding.text} aria-label="Việc mới" placeholder="Việc thêm cho phòng này" onChange={e => setAdding({ ...adding, text: e.target.value })} /><button type="button" className="life-secondary" disabled={!adding.text.trim() || r.d.tasks.length >= 20} onClick={() => { if (run([cleanChange(r.room, { ...r.d!, tasks: [...r.d!.tasks, { text: adding.text.trim(), done: false }] })], 'Đã thêm việc.')) setAdding(null); }}>Thêm</button></div>
          : <button type="button" className="life-text-button" onClick={() => setAdding({ room: r.room, text: '' })}>Thêm việc</button>}
        <div className="life-actions"><button type="button" className="life-primary" onClick={() => run([cleanChange(r.room, cleanDone(r.d!, today))], `Xong dọn sâu ${r.label.toLowerCase()}. Kỳ tới sau ${r.d!.cycleMonths} tháng.`)}>Đã dọn sâu xong hôm nay{r.total ? ` (${r.done}/${r.total})` : ''}</button></div>
        {r.d.logs.length > 0 && <p className="life-caption">Các lần đã dọn: {r.d.logs.slice(0, 5).map(full).join(', ')}.</p>}
      </>}
    </div>)}
    {setup && <LifeDialog title={`Dọn sâu ${ROOM_INFO[setup.room].label.toLowerCase()}`} onClose={() => setSetup(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-primary" onClick={() => { const cur = rooms.find(r => r.room === setup.room)!.d; const data = cur ? { ...cur, cycleMonths: setup.cycle, lastDone: setup.last || null } : cleanSetup(setup.room, setup.cycle, setup.last || null); if (run([cleanChange(setup.room, data)], 'Đã lưu lịch dọn sâu.')) setSetup(null); }}>Lưu</button></div>}>
      <fieldset className="life-scale"><legend>Bao lâu một lần</legend><div className="life-chips">{[1, 2, 3, 6, 12].map(m => <button type="button" key={m} aria-pressed={setup.cycle === m} className={setup.cycle === m ? 'selected' : ''} onClick={() => setSetup({ ...setup, cycle: m })}>{m} tháng</button>)}</div></fieldset>
      <label>Lần dọn sâu gần nhất (nếu nhớ)<input type="date" max={today} value={setup.last} onChange={e => setSetup({ ...setup, last: e.target.value })} /></label>
    </LifeDialog>}
  </section>;
}

// ---------------------------------------------------------------- Dự báo tiền điện (Sổ nhà › Điện nước)
export function ElectricForecastCard() {
  const home = useLifeSpace('home');
  const today = dayKey(new Date());
  const f = useMemo(() => electricForecast(home.items, today), [home.items, today]);
  if (!home.ready) return null;
  if (!f.available) return <div className="records-card electric-card"><h3><Zap size={18} aria-hidden="true" />Dự báo tiền điện</h3><p className="life-caption">{f.reason}</p></div>;
  return <div className="records-card electric-card">
    <h3><Zap size={18} aria-hidden="true" />Tiền điện kỳ tới dự kiến</h3>
    <div className="body-bmi"><strong>{vnd(f.withVat)}</strong><span>khoảng {f.kwh} kWh · {vnd(f.cost)} chưa thuế + {Math.round(f.vat * 100)}% thuế GTGT</span></div>
    <p className="life-caption">Cho lần ghi chỉ số tháng {Number(f.month.slice(5, 7))}/{f.month.slice(0, 4)}, theo nhịp {String(f.perDay).replace('.', ',')} kWh/ngày của {f.months.length} kỳ gần nhất. Kỳ ghi tháng {Number(f.lastMonth.slice(5, 7))} dùng {f.lastKwh} kWh ≈ {vnd(f.lastCost)} chưa thuế{f.diffPct !== null && f.diffPct !== 0 ? `; kỳ tới dự kiến ${f.diffPct > 0 ? 'nhiều hơn' : 'ít hơn'} ${Math.abs(f.diffPct)}%` : ''}.</p>
    <ul className="records-plain money-break">{f.tiers.map(t => <li key={t.from}><span>Bậc {t.from}–{t.to ?? '…'} kWh · {t.price.toLocaleString('vi-VN')} đ</span><b>{t.kwh} kWh</b></li>)}</ul>
    <p className="life-caption">Ước tính theo {EVN_SOURCE}, cho hộ dùng điện sinh hoạt một công tơ. Hoá đơn thật tính theo kỳ ghi chỉ số của điện lực.</p>
  </div>;
}
