'use client';
import { ArticleLink } from './life-article';
import { useMemo, useState } from 'react';
import { BatteryMedium, ChevronRight, Droplets, Plus, Undo2 } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { useLifeSpace } from './use-life-space';
import { useLife } from './life-workspace';
import { QuickBreath } from './quick-breath';
import { useDeviceToggle } from './device-toggle';
import type { LifeChange, LifeItem } from '../lib/life-spaces';
import { mealOS } from '../lib/meal-os.mjs';
import type { Pantry, MealOS } from '../lib/everyday';
import { ENERGY_LABELS, ENERGY_PARTS, addMealWater, energyOn, legacyWater, moveLegacyWater, partOfDay, setEnergy, setMealWaterGoal, waterGoalOf, waterGoalSet, waterOn, wellnessWeek, type EnergyPart } from '../lib/wellness';
import { waterSlotView } from '../lib/health-more';

const ml = (n: number) => n.toLocaleString('vi-VN') + ' ml';
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const dec = (n: number) => String(n).replace('.', ',');
export const useWellnessCardShown = () => useDeviceToggle('ttl-wellness-today-v1');

// Sổ nước chung với app Ăn uống (mục Uống nước).
export function useMealWater() {
  const life = useLife();
  const pantry = life.values.pantry as Pantry;
  const os = mealOS(pantry) as MealOS;
  const ready = life.ready && !life.conflicts.pantry;
  const save = (next: MealOS) => ready && life.set('pantry', { ...pantry, os: next, updatedAt: Date.now() }, { base: pantry });
  return { ready, rows: os.water, goal: waterGoalOf(os), goalSet: waterGoalSet(os), add: (day: string, amount: number) => save(addMealWater(os, day, amount)), setGoal: (amount: number) => save(setMealWaterGoal(os, amount)), move: (legacy: ReturnType<typeof legacyWater>) => save(moveLegacyWater(os, legacy)) };
}

function EnergyRow({ label, value, onPick }: { label: string; value: number | null; onPick: (v: number | null) => void }) {
  return <div className="energy-row" role="group" aria-label={`Pin năng lượng buổi ${label.toLowerCase()}`}><span>{label}</span>
    {[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-pressed={value === n} aria-label={`${n}: ${ENERGY_LABELS[n]}`} className={value !== null && n <= value ? 'on' : ''} onClick={() => onPick(value === n ? null : n)}><i /></button>)}
    <small>{value ? ENERGY_LABELS[value] : 'Chưa ghi'}</small></div>;
}

// Tab "Nước & năng lượng" trong Sổ sức khoẻ.
export function WaterEnergyPanel({ items, today, apply }: { items: readonly LifeItem[]; today: string; apply: (changes: LifeChange[], done: string) => boolean }) {
  const water = useMealWater();
  const week = useMemo(() => wellnessWeek(items, water.rows, water.goal, today), [items, water.rows, water.goal, today]);
  const legacy = useMemo(() => legacyWater(items), [items]);
  const [goalEdit, setGoalEdit] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [shown, setShown] = useWellnessCardShown();
  const todayMl = waterOn(water.rows, today), energy = energyOn(items, today);
  const low = (Object.entries(week.byPart) as [EnergyPart, number | null][]).filter(([, v]) => v !== null).sort((a, b) => a[1]! - b[1]!)[0];
  const add = (amount: number, done: string) => setMessage(water.add(today, amount) ? done : 'Chưa lưu được nước uống. Kiểm tra trạng thái lưu của Ăn uống.');
  return <section aria-label="Nước và năng lượng">
    {legacy.length > 0 && <div className="records-card"><p className="life-caption">Có {legacy.filter(l => l.day).length} ngày nước đã ghi ở bản trước của tab này. Nước giờ dùng chung sổ với app Ăn uống.</p>
      <button type="button" className="life-secondary" onClick={() => { if (water.move(legacy) && apply(legacy.map(l => ({ id: l.id, deleted: true as const })), 'Đã chuyển sang sổ nước chung.')) setMessage(''); }}>Chuyển sang sổ nước chung</button></div>}
    <div className="records-card water-card">
      <header className="water-head"><Droplets size={20} aria-hidden="true" /><span><small>Nước hôm nay</small><strong>{ml(todayMl)} <em>/ {ml(week.goal)}</em></strong></span></header>
      <i className="ledger-bar water-bar"><b style={{ width: Math.min(100, Math.round(todayMl / week.goal * 100)) + '%' }} /></i>
      <div className="water-actions"><button type="button" className="life-secondary" disabled={!water.ready} onClick={() => add(250, 'Đã cộng 250 ml.')}><Plus size={15} aria-hidden="true" />1 ly · 250 ml</button><button type="button" className="life-secondary" disabled={!water.ready} onClick={() => add(500, 'Đã cộng 500 ml.')}><Plus size={15} aria-hidden="true" />1 chai · 500 ml</button><button type="button" className="life-text-button" disabled={!todayMl || !water.ready} onClick={() => add(-1, 'Đã bỏ lần ghi gần nhất.')}><Undo2 size={15} aria-hidden="true" />Bỏ lần vừa ghi</button></div>
      <button type="button" className="life-text-button" onClick={() => setGoalEdit(String(water.goalSet ? water.goal : ''))}>{water.goalSet ? 'Đổi mốc nước mỗi ngày' : 'Đặt mốc riêng (đang dùng 2.000 ml tham khảo)'}</button>
      <p className="life-caption">Dùng chung với mục Uống nước của app Ăn uống.</p>
    </div>
    <div className="records-card"><h3><BatteryMedium size={18} aria-hidden="true" />Pin năng lượng hôm nay</h3>
      {ENERGY_PARTS.map(([part, label]) => <EnergyRow key={part} label={label} value={energy?.[part] ?? null} onPick={v => apply([setEnergy(items, today, part, v, new Date().getHours())], v ? `Đã ghi pin buổi ${label.toLowerCase()}: ${v}/5.` : 'Đã bỏ mức đã ghi.')} />)}
      <p className="life-caption">1 là cạn pin, 5 là đầy pin. Ghi vài tuần sẽ thấy buổi nào bạn hay mệt.</p>
    </div>
    <div className="records-card"><h3>7 ngày gần đây</h3>
      <ul className="sleep-bars water-week">{week.days.map(d => <li key={d.day}><span className="growth-bar"><em>{d.energyAvg !== null ? `⚡${dec(Math.round(d.energyAvg * 10) / 10)}` : ''}</em><i><b style={{ height: Math.min(100, Math.round(d.water / week.goal * 100)) + '%' }} /></i><small>{d.day === today ? 'Nay' : shortDate(d.day)}</small></span></li>)}</ul>
      <p className="life-caption">{week.waterAvg === null ? 'Cột xanh là lượng nước so với mốc, số trên cột là pin trung bình.' : `Trung bình ${ml(week.waterAvg)} mỗi ngày đã ghi, ${week.goalDays}/7 ngày đủ mốc.`}{low && week.energyAvg !== null ? ` Pin thấp nhất vào buổi ${ENERGY_PARTS.find(([p]) => p === low[0])![1].toLowerCase()} (${dec(Math.round(low[1]! * 10) / 10)}/5).` : ''}</p>
    </div>
    <ArticleLink id="pin-co-the" />
    <label className="commit-check"><input type="checkbox" checked={shown} onChange={e => setShown(e.target.checked)} />Hiện nước và năng lượng ở trang Hôm nay</label>
    <p className="life-caption">2 lít là mức tham khảo. Nhu cầu thật tuỳ cơ thể, thời tiết và vận động; nếu bác sĩ dặn hạn chế nước, hãy làm theo bác sĩ.</p>
    {message && <p className="day-visually-hidden" role="status">{message}</p>}
    {goalEdit !== null && <LifeDialog title="Mốc nước mỗi ngày" onClose={() => setGoalEdit(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setGoalEdit(null)}>Huỷ</button><button type="button" className="life-primary" onClick={() => { const n = Number(goalEdit.replace(/\D/g, '')); if (n >= 500 && n <= 5000 && water.setGoal(n)) { setGoalEdit(null); setMessage(`Mốc mới: ${ml(n)}.`); } }}>Lưu</button></div>}>
      <label>Số ml mỗi ngày (500–5.000)<input inputMode="numeric" value={goalEdit} onChange={e => setGoalEdit(e.target.value)} /></label>
      <div className="life-chips">{[1500, 2000, 2500, 3000].map(n => <button type="button" key={n} className={goalEdit === String(n) ? 'selected' : ''} onClick={() => setGoalEdit(String(n))}>{ml(n)}</button>)}</div>
    </LifeDialog>}
  </section>;
}

// Thẻ nhỏ ở Hôm nay: cộng nước một chạm và ghi pin của buổi hiện tại.
export function WaterEnergyTodayCard({ today, onOpen }: { today: string; onOpen: () => void }) {
  const health = useLifeSpace('health');
  const water = useMealWater();
  const [shown] = useWellnessCardShown();
  const [notice, setNotice] = useState('');
  if (!health.ready || !shown) return null;
  const items = health.items, todayMl = waterOn(water.rows, today);
  const part = partOfDay(new Date().getHours()), label = ENERGY_PARTS.find(([p]) => p === part)![1];
  const value = energyOn(items, today)?.[part] ?? null;
  const run = (change: LifeChange) => { const r = health.apply([change]); setNotice(r.ok ? '' : r.reason); };
  const drink = (amount: number) => setNotice(water.add(today, amount) ? '' : 'Chưa lưu được nước uống.');
  // Khung nước chỉ hiện khi bạn đã đặt lịch uống nước trong Sổ sức khoẻ.
  const slots = items.some(i => i.id === 'wsch-settings') ? waterSlotView(items, water.goal, today, `${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`) : null;
  return <section className="today-daily-card water-today" aria-labelledby="water-today-title">
    <header><span id="water-today-title"><Droplets size={17} aria-hidden="true" />Nước & năng lượng</span><strong>{ml(todayMl)}</strong></header>
    <i className="ledger-bar water-bar" aria-hidden="true"><b style={{ width: Math.min(100, Math.round(todayMl / water.goal * 100)) + '%' }} /></i>
    <div className="water-actions"><button type="button" className="life-secondary" disabled={!water.ready} onClick={() => drink(250)}><Plus size={15} aria-hidden="true" />250 ml</button><button type="button" className="life-secondary" disabled={!water.ready} onClick={() => drink(500)}><Plus size={15} aria-hidden="true" />500 ml</button><small>Mốc {ml(water.goal)}</small></div>
    {slots && slots.next && <p className="life-caption water-next">Khung nước tiếp theo {slots.next.time} · khoảng {slots.next.ml} ml · đã xong {slots.done}/{slots.slots.length} khung</p>}
    {slots && !slots.next && <p className="life-caption water-next">Đủ các khung nước hôm nay.</p>}
    <EnergyRow label={label} value={value} onPick={v => run(setEnergy(items, today, part, v, new Date().getHours()))} />
    <QuickBreath today={today} />
    {notice && <p className="habits-error" role="alert">{notice}</p>}
    <button type="button" className="today-daily-open" onClick={onOpen}>Xem 7 ngày<ChevronRight size={16} aria-hidden="true" /></button>
  </section>;
}
