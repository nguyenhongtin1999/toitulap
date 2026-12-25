'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CalendarCheck, Landmark, PiggyBank, Plus, RefreshCw, ShoppingBag, TrendingDown, TrendingUp } from 'lucide-react';
import { PanelActions, PanelAmount, PanelDay, PanelFacts, PanelIdeas, PanelNote, PanelPick, PanelSelect, PanelSwitch, PanelText, WalletPanel } from './wallet-panel';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { useMoneyBook } from './use-money-book';
import { ASSET_KINDS, INVEST_KINDS, type Asset, type Challenge52, type Investment, type LifeChange, type LifeItem, type RetireProfile, type SavingsJar } from '../lib/life-spaces';
import { amountOf, vnd } from '../lib/ledger';
import { dayKey, monthGrid } from '../lib/habits';
import { dueMark } from '../lib/wallet-due';
import { monthEnd } from '../lib/wallet-panel';
import { wordPicture, type PictureId } from '../lib/wallet-picture';
import { addToPurchase, etaLabel, purchaseChange, purchaseViews, type PurchaseView } from '../lib/money-plans';
import { CashPlanPanel, RunwayPanel } from './cash-plan-panels';
import { WishList } from './wish-list';
import { CompoundPanel, FreedomCard, InvestExtras } from './money-long';
import { ASSET_LABELS, INVEST_LABELS, RETIRE_DEFAULT_AGE, assetChange, c52Target, c52Views, deleteInvest, investChange, investValueChange, investViews, markWeek, mondayOf, netWorth, newC52, noSpendView, renewSaving, retireChange, retirementPlan, snapshotChange, snapshots, toggleNoSpend, weekAmount } from '../lib/money-more';

const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const longDate = (day: string) => `${shortDate(day)}/${day.slice(0, 4)}`;
const big = (n: number) => Math.abs(n) >= 1e9 ? `${String(Math.round(n / 1e8) / 10).replace('.', ',')} tỷ` : Math.abs(n) >= 1e6 ? `${String(Math.round(n / 1e5) / 10).replace('.', ',')} tr` : vnd(n);
const k = (n: number) => n >= 1_000_000 ? `${String(Math.round(n / 100_000) / 10).replace('.', ',')}tr` : `${Math.round(n / 1000)}k`;
const pct = (n: number) => String(n).replace('.', ',') + '%';
const BUY_IDEAS = ([['Laptop', 'desk'], ['Điện thoại', 'phone'], ['Xe máy', 'scooter'], ['Tủ lạnh', 'home'], ['Máy giặt', 'laundry'], ['Du lịch', 'trip']] as const).map(([title, picture]) => ({ key: title, title, picture: picture as PictureId, data: title as string }));
const ASSET_PICTURES: Record<Asset['kind'], PictureId> = { cash: 'pay', bank: 'savings', gold: 'wallet', vehicle: 'scooter', property: 'home', other: 'boxes' };
const INVEST_PICTURES: Record<Investment['kind'], PictureId> = { savings: 'savings', gold: 'wallet', stocks: 'goals', fund: 'pay', other: 'files' };
/** Cùng ngày của `n` tháng sau; tháng ngắn hơn thì lấy ngày cuối tháng. */
const addMonthsTo = (day: string, n: number) => { const last = monthEnd(day, n), same = last.slice(0, 8) + day.slice(8); return same < last ? same : last; };
function Tabs<T extends string>({ tabs, value, onChange }: { tabs: [T, string][]; value: T; onChange: (t: T) => void }) {
  // Keep the chosen tab visible when the row scrolls sideways (e.g. opened straight on "Chờ mua").
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => { const box = row.current, tab = box?.querySelector<HTMLElement>('[aria-selected="true"]'); if (!box || !tab) return; const a = box.getBoundingClientRect(), b = tab.getBoundingClientRect(); if (b.left < a.left || b.right > a.right) box.scrollLeft += b.left - a.left - 12; }, [value]);
  return <div ref={row} className="commit-tabs records-tabs" role="tablist" aria-label="Phần">{tabs.map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={value === id} onClick={() => onChange(id)}>{label}</button>)}</div>;
}
function useMoney(notify: (m: string) => void) {
  const space = useMoneyBook();
  const apply = (changes: LifeChange[], done: string) => { const r = space.apply(changes); notify(r.ok ? done : r.reason); return r.ok; };
  return { space, apply, items: space.items as readonly LifeItem[] };
}
const Sync = ({ space, notify }: { space: ReturnType<typeof useLifeSpace>; notify: (m: string) => void }) => <LifeSyncCard space={space} what="sổ tiền" stored="Chi tiêu, khoản thu, hóa đơn, nợ, hũ, ngày không chi, thử thách tiết kiệm, danh sách chờ mua, tài sản, đầu tư, hưu trí, ca làm thêm và ngân sách sự kiện" notify={notify} />;
const Stat = ({ label, value, tone }: { label: string; value: ReactNode; tone?: string }) => <span data-tone={tone}><small>{label}</small><strong>{value}</strong></span>;

// ---------- Tiết kiệm: ngày không chi, thử thách 52 tuần, mua món lớn & danh sách chờ mua ----------
type SavingTab = 'nospend' | 'c52' | 'bigbuy' | 'wish';
// A card elsewhere (Cò gợi ý) can ask this screen to open on one tab.
const opening: { tab: SavingTab | null } = { tab: null };
export const openSavingTab = (tab: SavingTab) => { opening.tab = tab; };
export function SavingWorkspace({ notify }: { notify: (m: string) => void }) {
  const { space, apply, items } = useMoney(notify);
  const today = dayKey(new Date());
  const [tab, setTab] = useState<SavingTab>(() => { const t = opening.tab ?? 'nospend'; opening.tab = null; return t; });
  const [setup, setSetup] = useState<{ base: string; mode: Challenge52['mode']; jarId: string; auto: boolean; error: string } | null>(null);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const ns = noSpendView(items, today), challenges = c52Views(items, today);
  const jars = items.filter(i => i.kind === 'jar').map(i => ({ id: i.id, jar: i.data as unknown as SavingsJar }));
  const [y, m] = [Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1];
  const start = () => {
    if (!setup) return;
    const base = amountOf(setup.base);
    if (!base || base < 1000 || base > 10_000_000) { setSetup({ ...setup, error: 'Số tiền tuần nhỏ nhất từ 1.000 đến 10 triệu.' }); return; }
    if (apply([newC52({ mode: setup.mode, base, jarId: setup.jarId || null, autoRecord: !!setup.jarId && setup.auto, startDate: mondayOf(today), marked: [] })], 'Đã bắt đầu thử thách 52 tuần.')) setSetup(null);
  };
  return <section className="life-records money-more" aria-label="Tiết kiệm">
    <Tabs tabs={[['nospend', 'Ngày không chi'], ['c52', 'Thử thách 52 tuần'], ['bigbuy', 'Mua món lớn'], ['wish', 'Chờ mua']]} value={tab} onChange={setTab} />
    {tab === 'wish' && <WishList items={items} apply={apply} today={today} notify={notify} />}
    {tab === 'nospend' && <>
      <div className="records-card mm-hero"><CalendarCheck size={22} aria-hidden="true" /><div className="money-stats"><Stat label="Chuỗi hiện tại" value={`${ns.streak} ngày`} /><Stat label="Kỷ lục" value={`${ns.best} ngày`} /><Stat label={`Tháng ${m + 1}`} value={`${ns.thisMonth} ngày`} /></div></div>
      <button type="button" className={ns.todayMarked ? 'life-secondary commit-add' : 'life-primary commit-add'} onClick={() => apply([toggleNoSpend(items, today)], ns.todayMarked ? 'Đã bỏ đánh dấu hôm nay.' : 'Tuyệt, thêm một ngày không chi tiêu.')}>{ns.todayMarked ? 'Bỏ đánh dấu hôm nay' : 'Hôm nay không chi tiêu'}</button>
      {ns.spentToday > 0 && !ns.todayMarked && <p className="life-caption">Hôm nay đã ghi {ns.spentToday} khoản chi trong Sổ chi tiêu. Nếu đó chỉ là khoản thiết yếu đã định trước, bạn vẫn có thể đánh dấu.</p>}
      <div className="records-card"><h3>Tháng {m + 1}/{y}</h3>
        <div className="nospend-grid" role="grid" aria-label="Lịch ngày không chi">{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(d => <b key={d}>{d}</b>)}
          {monthGrid(y, m).map((day, i) => day ? <button type="button" key={day} disabled={day > today} aria-pressed={ns.marked.has(day)} data-spent={ns.spentOn(day) > 0 || undefined} data-today={day === today || undefined} onClick={() => apply([toggleNoSpend(items, day)], ns.marked.has(day) ? `Đã bỏ ${shortDate(day)}.` : `Đã đánh dấu ${shortDate(day)}.`)}>{Number(day.slice(8))}</button> : <i key={'x' + i} />)}</div>
        <p className="life-caption">Ô xanh là ngày không chi. Chấm nhỏ là ngày có ghi khoản chi.</p>
      </div>
      <p className="life-caption">Ngày không chi là ngày chỉ dùng đồ đã có, không mua thêm. Bạn tự đánh dấu, app không tự suy từ sổ chi tiêu.</p>
    </>}
    {tab === 'c52' && <>
      {challenges.map(v => <div key={v.id} className="records-card c52-card">
        <header className="c52-head"><span><small>Đã bỏ vào</small><strong>{vnd(v.saved)}</strong></span><span><small>Mục tiêu 52 tuần</small><strong>{vnd(v.target)}</strong></span></header>
        <i className="ledger-bar"><b style={{ width: v.progress + '%' }} /></i>
        <p className="life-caption">{v.done ? 'Đã xong cả 52 tuần!' : `Tuần ${Math.min(52, v.current)}/52 · ${v.behind.length ? `còn ${v.behind.length} tuần trước đó chưa bỏ` : 'đang đúng nhịp'}`}{v.c.jarId ? ` · ${v.c.autoRecord ? 'tự cộng vào hũ' : 'gắn với hũ'} “${jars.find(j => j.id === v.c.jarId)?.jar.name ?? 'đã xoá'}”` : ''}</p>
        <ol className="c52-grid" aria-label="52 tuần">{Array.from({ length: 52 }, (_, i) => i + 1).map(w => <li key={w}><button type="button" aria-pressed={v.c.marked.includes(w)} data-now={w === v.current || undefined} data-late={!v.c.marked.includes(w) && w < v.current || undefined} aria-label={`Tuần ${w}: ${vnd(weekAmount(v.c, w))}`} onClick={() => apply(markWeek(items, v.id, v.c, w), v.c.marked.includes(w) ? `Đã bỏ dấu tuần ${w}.` : `Tuần ${w}: đã bỏ ${vnd(weekAmount(v.c, w))}.`)}><small>{w}</small>{k(weekAmount(v.c, w))}</button></li>)}</ol>
        <button type="button" className="life-text-button" onClick={() => apply([{ id: v.id, deleted: true }], 'Đã xoá thử thách. Tiền trong hũ giữ nguyên.')}>Xoá thử thách này</button>
      </div>)}
      {!challenges.some(v => !v.done) && <div className="records-card"><h3><PiggyBank size={18} aria-hidden="true" />Thử thách 52 tuần</h3>
        <p className="life-caption">Mỗi tuần bỏ một khoản tăng dần: tuần 1 bỏ 10k, tuần 2 bỏ 20k… Sau 52 tuần có khoảng {vnd(c52Target(10000))}.</p>
        <button type="button" className="life-primary commit-add" onClick={() => setSetup({ base: '10000', mode: 'asc', jarId: '', auto: true, error: '' })}><Plus size={17} aria-hidden="true" />Bắt đầu từ tuần này</button></div>}
    </>}
    {tab === 'bigbuy' && <BigBuyPanel items={items} today={today} apply={apply} />}
    <Sync space={space} notify={notify} />
    {setup && <WalletPanel title="Thử thách 52 tuần" note="Mỗi tuần bỏ một khoản, cuối năm nhìn lại." picture="savings" tone="yellow" onClose={() => setSetup(null)} error={setup.error} footer={<PanelActions save="Bắt đầu tuần này" onSave={start} />}>
      <PanelAmount big label="Tuần nhỏ nhất bỏ" value={setup.base} max={10_000_000} steps={[1_000, 5_000, 10_000, 50_000]} onChange={base => setSetup({ ...setup, base, error: '' })} />
      <PanelPick look="segment" label="Thứ tự" value={setup.mode} onChange={mode => setSetup({ ...setup, mode })} options={[{ id: 'asc', label: 'Tăng dần', note: 'dễ lúc đầu' }, { id: 'desc', label: 'Giảm dần', note: 'nhẹ dịp cuối năm' }] as const} />
      {!!amountOf(setup.base) && <PanelFacts rows={[{ label: 'Tuần đầu', value: vnd(weekAmount({ mode: setup.mode, base: amountOf(setup.base)! }, 1)) }, { label: 'Tuần cuối', value: vnd(weekAmount({ mode: setup.mode, base: amountOf(setup.base)! }, 52)) }, { label: 'Sau 52 tuần', value: vnd(c52Target(amountOf(setup.base)!)), tone: 'good' }]} />}
      <PanelSelect label="Gắn với hũ" optional value={setup.jarId} hint={jars.length ? undefined : 'Chưa có hũ nào. Tạo hũ ở Quỹ nhỏ nếu muốn gắn.'} onChange={jarId => setSetup({ ...setup, jarId })}><option value="">Không gắn</option>{jars.map(j => <option key={j.id} value={j.id}>{j.jar.name}</option>)}</PanelSelect>
      {setup.jarId && <PanelSwitch label="Tự cộng tiền vào hũ" note="Đánh dấu tuần nào thì cộng tuần đó vào hũ." checked={setup.auto} onChange={auto => setSetup({ ...setup, auto })} />}
      <PanelNote>Bắt đầu tính từ thứ Hai {shortDate(mondayOf(today))}.</PanelNote>
    </WalletPanel>}
  </section>;
}

// Mua món lớn (ported from big_purchase_plans): giá mục tiêu, mức để dành mỗi tháng, các lần góp.
type BuyForm = { id: string | null; name: string; target: string; monthly: string; startDate: string; note: string; saved: string; error: string };
function BigBuyPanel({ items, today, apply }: { items: readonly LifeItem[]; today: string; apply: (changes: LifeChange[], done: string) => boolean }) {
  const views = purchaseViews(items, today);
  const [form, setForm] = useState<BuyForm | null>(null);
  const [add, setAdd] = useState<{ v: PurchaseView; amount: string; out: boolean; error: string } | null>(null);
  const [buy, setBuy] = useState<PurchaseView | null>(null);
  const plan = form ? (() => { const t = amountOf(form.target), m = amountOf(form.monthly), have = form.saved.trim() ? amountOf(form.saved) ?? 0 : 0; return t && m ? Math.max(0, Math.ceil((t - have) / m)) : null; })() : null;
  const save = () => {
    if (!form) return;
    const name = form.name.trim(), target = amountOf(form.target), monthly = amountOf(form.monthly), have = form.saved.trim() ? amountOf(form.saved) : 0;
    if (!name || !target || !monthly) { setForm({ ...form, error: 'Nhập tên món, giá mục tiêu và số tiền để dành mỗi tháng.' }); return; }
    if (have === null || have > target * 2) { setForm({ ...form, error: 'Số tiền đã có chưa hợp lệ.' }); return; }
    const old = form.id ? views.find(v => v.id === form.id)?.p : null;
    const p = old ? { ...old, name, target, monthly, startDate: form.startDate, note: form.note.trim() } : { name, target, monthly, startDate: form.startDate, note: form.note.trim(), adds: have ? [{ day: today, amount: have }] : [], boughtDay: null };
    if (apply([purchaseChange(form.id, p)], form.id ? 'Đã lưu kế hoạch.' : `Đã lập kế hoạch cho ${name}.`)) setForm(null);
  };
  const saveAdd = () => {
    if (!add) return;
    const amount = amountOf(add.amount);
    const r = addToPurchase(add.v.p, (amount ?? 0) * (add.out ? -1 : 1), today);
    if (!r.ok) { setAdd({ ...add, error: r.reason }); return; }
    if (apply([purchaseChange(add.v.id, r.p)], add.out ? `Đã rút ${vnd(amount!)} khỏi ${add.v.p.name}.` : `Đã góp ${vnd(amount!)} cho ${add.v.p.name}.`)) setAdd(null);
  };
  const markBought = (v: PurchaseView, asExpense: boolean) => {
    const changes: LifeChange[] = [purchaseChange(v.id, { ...v.p, boughtDay: today })];
    if (asExpense) changes.push({ id: 'x' + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join(''), kind: 'expense', day: today, data: { amount: v.p.target, category: 'Mua sắm', note: v.p.name, method: null, emotion: null } });
    if (apply(changes, asExpense ? `Chúc mừng! Đã ghi khoản chi ${vnd(v.p.target)} cho ${v.p.name}.` : `Chúc mừng bạn đã mua ${v.p.name}!`)) setBuy(null);
  };
  const open = views.filter(v => !v.bought), done = views.filter(v => v.bought);
  return <>
    <p className="life-caption">Với món đắt như xe, laptop hay tủ lạnh: đặt giá mục tiêu và số tiền để dành mỗi tháng, app tính khi nào đủ tiền.</p>
    {open.map(v => <div key={v.id} className="records-card bigbuy-card" data-ready={v.ready || undefined}>
      <header className="c52-head"><span><small>{v.p.name}</small><strong>{vnd(v.saved)}</strong></span><span><small>Mục tiêu</small><strong>{vnd(v.p.target)}</strong></span></header>
      <i className="ledger-bar"><b style={{ width: v.pct + '%' }} /></i>
      <p className="life-caption">{v.ready ? 'Đã đủ tiền. Mua khi bạn sẵn sàng, không cần vội.' : `Còn ${vnd(v.left)} · ${vnd(v.p.monthly)} mỗi tháng thì đủ vào ${etaLabel(v.eta)} (khoảng ${v.monthsLeft} tháng).`}{!v.ready && v.behind > 0 ? ` Đang chậm ${vnd(v.behind)} so với nhịp đã đặt.` : !v.ready && v.expected > 0 ? ' Đang đúng nhịp.' : ''}</p>
      <div className="life-actions bigbuy-actions">
        {v.ready ? <button type="button" className="life-primary" onClick={() => setBuy(v)}><ShoppingBag size={16} aria-hidden="true" />Đã mua</button> : <button type="button" className="life-primary" onClick={() => setAdd({ v, amount: String(v.p.monthly), out: false, error: '' })}><Plus size={16} aria-hidden="true" />Góp thêm</button>}
        <button type="button" className="life-secondary" onClick={() => setForm({ id: v.id, name: v.p.name, target: String(v.p.target), monthly: String(v.p.monthly), startDate: v.p.startDate, note: v.p.note, saved: '', error: '' })}>Sửa</button>
        {v.saved > 0 && <button type="button" className="life-text-button" onClick={() => setAdd({ v, amount: '', out: true, error: '' })}>Rút bớt</button>}
      </div>
    </div>)}
    {!open.length && <div className="records-card"><h3><ShoppingBag size={18} aria-hidden="true" />Món lớn đang muốn mua</h3><p className="life-caption">Chưa có kế hoạch nào. Tách tiền cho món lớn ra khỏi chi tiêu hằng ngày để không phải mua trả góp.</p></div>}
    <button type="button" className="life-secondary commit-add" onClick={() => setForm({ id: null, name: '', target: '', monthly: '', startDate: today, note: '', saved: '', error: '' })}><Plus size={17} aria-hidden="true" />Lập kế hoạch mới</button>
    {done.length > 0 && <details className="commit-form-more"><summary>Đã mua ({done.length})</summary><ul className="records-plain">{done.map(v => <li key={v.id}><span>{v.p.name}</span><strong>{vnd(v.p.target)} · {shortDate(v.p.boughtDay!)}</strong></li>)}</ul></details>}

    {form && <WalletPanel title={form.id ? 'Sửa kế hoạch' : 'Kế hoạch mua món lớn'} note="Để dành trước rồi mua, khỏi phải trả góp." picture={wordPicture(form.name) ?? 'shopping'} tone="violet" onClose={() => setForm(null)} error={form.error}
      footer={<PanelActions save="Lưu kế hoạch" onSave={save} deleteLabel="Xoá kế hoạch" onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], 'Đã xoá kế hoạch.')) setForm(null); } : undefined} />}>
      <div className="wp-group"><PanelText label="Món muốn mua" value={form.name} max={80} placeholder="Laptop mới, xe máy, tủ lạnh…" onChange={name => setForm({ ...form, name, error: '' })} />
        {!form.id && <PanelIdeas label="Gợi ý món" ideas={BUY_IDEAS} picked={name => name === form.name} onPick={name => setForm({ ...form, name, error: '' })} />}</div>
      <PanelAmount big label="Giá mục tiêu" value={form.target} steps={[100_000, 500_000, 1_000_000, 5_000_000]} onChange={target => setForm({ ...form, target, error: '' })} />
      <PanelAmount label="Để dành mỗi tháng" value={form.monthly} onChange={monthly => setForm({ ...form, monthly, error: '' })} />
      {!form.id && <PanelAmount label="Đã có sẵn" optional value={form.saved} onChange={saved => setForm({ ...form, saved, error: '' })} />}
      {plan !== null && <PanelNote tone="good">{plan === 0 ? 'Đã đủ tiền ngay từ đầu.' : `Với mức này, khoảng ${plan} tháng nữa là đủ.`}</PanelNote>}
      <PanelDay label="Bắt đầu từ" value={form.startDate} side={form.startDate < today ? 'past' : 'next'} today={today} onChange={startDate => setForm({ ...form, startDate: startDate || today })} />
      <PanelText label="Ghi chú" optional value={form.note} max={300} placeholder="Mẫu, nơi mua, lý do…" onChange={note => setForm({ ...form, note })} />
    </WalletPanel>}
    {add && <WalletPanel title={add.out ? `Rút bớt từ ${add.v.p.name}` : `Góp thêm cho ${add.v.p.name}`} note={add.out ? 'Ghi khi bạn dùng tạm tiền này vào việc khác.' : 'Chỉ ghi trong kế hoạch, không đổi Sổ chi tiêu.'} picture={wordPicture(add.v.p.name) ?? 'shopping'} tone={add.out ? 'peach' : 'mint'} onClose={() => setAdd(null)} error={add.error} footer={<PanelActions save={add.out ? 'Rút khỏi kế hoạch' : 'Góp vào kế hoạch'} disabled={!amountOf(add.amount)} onSave={saveAdd} />}>
      <PanelAmount big label="Số tiền" income={!add.out} value={add.amount} onChange={amount => setAdd({ ...add, amount, error: '' })} />
      <PanelFacts rows={(() => { const now = Math.max(0, add.v.saved + (amountOf(add.amount) ?? 0) * (add.out ? -1 : 1)), left = add.v.p.target - now; return [{ label: 'Đang có', value: vnd(add.v.saved) }, { label: 'Sau lần này', value: `${vnd(now)} (${Math.min(100, Math.floor(now / add.v.p.target * 100))}%)`, tone: add.out ? undefined : 'good' as const }, left > 0 ? { label: 'Còn thiếu', value: vnd(left) } : { label: 'Mục tiêu', value: 'Đã đủ', tone: 'good' as const }]; })()} />
    </WalletPanel>}
    {buy && <WalletPanel title={`Đã mua ${buy.p.name}?`} note="Để dành đủ rồi mới mua, làm tốt lắm." picture={wordPicture(buy.p.name) ?? 'shopping'} ticket={{ lines: ['Đã', 'đủ'], tone: 'done' }} tone="mint" onClose={() => setBuy(null)} footer={<PanelActions save={`Ghi chi ${big(buy.p.target)}`} onSave={() => markBought(buy, true)} second="Chỉ đánh dấu" onSecond={() => markBought(buy, false)} />}>
      <PanelFacts rows={[{ label: 'Giá mục tiêu', value: vnd(buy.p.target) }, { label: 'Đã để dành', value: vnd(buy.saved), tone: 'good' }]} />
      <PanelNote>Ghi chi thì khoản {vnd(buy.p.target)} vào Sổ chi tiêu hôm nay, mục Mua sắm. Nếu giá thật khác, chọn Chỉ đánh dấu rồi tự ghi.</PanelNote>
    </WalletPanel>}
  </>;
}

// ---------- Tài sản ròng, đầu tư, hưu trí ----------
type InvForm = { id: string | null; name: string; kind: Investment['kind']; principal: string; startDate: string; note: string; maturityDate: string; interestRate: string; termMonths: string; error: string };
type RetireForm = { birthYear: string; gender: RetireProfile['gender']; years: string; salary: string; age: string; desired: string; still: boolean; error: string };
type WealthTab = 'networth' | 'invest' | 'compound' | 'retire' | 'runway' | 'cashplan';
const wealthOpening: { tab: WealthTab | null } = { tab: null };
export const openWealthTab = (tab: WealthTab) => { wealthOpening.tab = tab; };
export function WealthWorkspace({ notify }: { notify: (m: string) => void }) {
  const { space, apply, items } = useMoney(notify);
  const today = dayKey(new Date());
  const [tab, setTab] = useState<WealthTab>(() => { const t = wealthOpening.tab ?? 'networth'; wealthOpening.tab = null; return t; });
  const [asset, setAsset] = useState<{ id: string | null; name: string; kind: Asset['kind']; amount: string; note: string; error: string } | null>(null);
  const [inv, setInv] = useState<InvForm | null>(null);
  const [value, setValue] = useState<{ id: string; name: string; value: string; day: string; close: boolean; error: string } | null>(null);
  const [retire, setRetire] = useState<RetireForm | null>(null);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const nw = netWorth(items, today), snaps = snapshots(items), month = today.slice(0, 7);
  const assets = items.filter(i => i.kind === 'asset').map(i => ({ id: i.id, a: i.data as unknown as Asset })).sort((a, b) => b.a.amount - a.a.amount);
  const invs = investViews(items, today), active = invs.filter(v => v.inv.status === 'active');
  const profile = items.find(i => i.id === 'rt-profile')?.data as unknown as RetireProfile | undefined;
  const plan = profile ? retirementPlan(profile, today, active.reduce((s, v) => s + v.value, 0)) : null;
  const top = Math.max(1, ...snaps.slice(-12).map(s => Math.abs(s.net)));

  const addCash = () => { setTab('networth'); setAsset({ id: null, name: '', kind: 'bank', amount: '', note: '', error: '' }); };
  const saveAsset = () => {
    if (!asset) return;
    const amount = asset.amount.trim() ? amountOf(asset.amount) : 0;
    if (!asset.name.trim() || amount === null) { setAsset({ ...asset, error: 'Ghi tên và giá trị ước tính.' }); return; }
    if (apply([assetChange(asset.id, { name: asset.name.trim(), kind: asset.kind, amount, note: asset.note.trim() })], 'Đã lưu tài sản.')) setAsset(null);
  };
  const saveInv = () => {
    if (!inv) return;
    const principal = amountOf(inv.principal), rate = inv.interestRate.trim() ? Number(inv.interestRate.replace(',', '.')) : null, term = inv.termMonths.trim() ? Number(inv.termMonths) : null;
    if (!inv.name.trim() || principal === null || !inv.startDate) { setInv({ ...inv, error: 'Ghi tên, số tiền gốc và ngày bắt đầu.' }); return; }
    const before = inv.id ? invs.find(v => v.id === inv.id)?.inv : undefined;
    const data: Investment = { name: inv.name.trim(), kind: inv.kind, principal, startDate: inv.startDate, note: inv.note.trim(), status: before?.status ?? 'active', closedValue: before?.closedValue ?? null, closedDate: before?.closedDate ?? null, maturityDate: inv.kind === 'savings' ? inv.maturityDate || null : null, interestRate: inv.kind === 'savings' && rate !== null && Number.isFinite(rate) ? rate : null, termMonths: inv.kind === 'savings' && term ? term : null };
    if (apply([investChange(inv.id, data)], inv.id ? 'Đã lưu.' : 'Đã thêm khoản đầu tư.')) setInv(null);
  };
  const saveValue = () => {
    if (!value) return;
    const v = amountOf(value.value);
    if (v === null || !value.day) { setValue({ ...value, error: 'Ghi giá trị hiện tại.' }); return; }
    const row = invs.find(x => x.id === value.id)!;
    const changes = value.close ? [investChange(value.id, { ...row.inv, status: 'closed', closedValue: v, closedDate: value.day })] : [investValueChange(value.id, value.day, v)];
    if (apply(changes, value.close ? 'Đã chốt khoản này.' : 'Đã cập nhật giá trị.')) setValue(null);
  };
  const saveRetire = () => {
    if (!retire) return;
    const birthYear = Number(retire.birthYear), years = Number(retire.years.replace(',', '.')), age = Number(retire.age), salary = amountOf(retire.salary), desired = amountOf(retire.desired);
    if (!(birthYear >= 1940 && birthYear <= 2015) || !(years >= 0 && years <= 50) || !(age >= 40 && age <= 75) || salary === null || desired === null) { setRetire({ ...retire, error: 'Kiểm tra năm sinh, số năm đã đóng, tuổi nghỉ hưu và hai số tiền.' }); return; }
    if (apply([retireChange({ birthYear, gender: retire.gender, yearsContributed: years, avgSalary: salary, retirementAge: age, desiredMonthly: desired, stillContributing: retire.still })], 'Đã lưu hồ sơ hưu trí.')) setRetire(null);
  };

  return <section className="life-records money-more" aria-label="Tài sản">
    <Tabs tabs={[['networth', 'Tài sản ròng'], ['invest', 'Đầu tư'], ['compound', 'Lãi kép'], ['retire', 'Hưu trí'], ['runway', 'Đường băng'], ['cashplan', 'Lịch tiền']]} value={tab} onChange={setTab} />
    {tab === 'compound' && <CompoundPanel />}
    {tab === 'runway' && <RunwayPanel items={items} today={today} apply={apply} onAddCash={addCash} />}
    {tab === 'cashplan' && <CashPlanPanel items={items} today={today} onAddCash={addCash} />}
    {tab === 'networth' && <>
      <div className="records-card mm-hero networth"><Landmark size={22} aria-hidden="true" /><span><small>Tài sản ròng ước tính</small><strong data-negative={nw.net < 0 || undefined}>{vnd(nw.net)}</strong></span></div>
      <ul className="records-plain money-break">
        <li><span>Hũ tiết kiệm (Quỹ nhỏ)</span><b>{vnd(nw.jars)}</b></li>
        <li><span>Đầu tư đang giữ</span><b>{vnd(nw.investments)}</b></li>
        <li><span>Tài sản tự ghi</span><b>{vnd(nw.assets)}</b></li>
        <li data-minus={nw.debts > 0 || undefined}><span>Nợ còn phải trả</span><b>{nw.debts > 0 ? `− ${vnd(nw.debts)}` : vnd(0)}</b></li>
      </ul>
      <FreedomCard items={items} today={today} />
      <h3 className="records-subhead">Tài sản tự ghi</h3>
      <ul className="commit-list">{assets.map(a => <li key={a.id}><button type="button" className="commit-main" onClick={() => setAsset({ id: a.id, name: a.a.name, kind: a.a.kind, amount: String(a.a.amount), note: a.a.note, error: '' })}><span><strong>{a.a.name}</strong><small>{ASSET_LABELS[a.a.kind]}{a.a.note ? ` · ${a.a.note}` : ''}</small></span><span className="jar-pct">{vnd(a.a.amount)}</span></button></li>)}</ul>
      <button type="button" className="life-secondary commit-add" onClick={() => setAsset({ id: null, name: '', kind: 'bank', amount: '', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Thêm tài sản</button>
      <div className="records-card"><h3>Theo tháng</h3>
        {snaps.length ? <ul className="sleep-bars networth-bars">{snaps.slice(-12).map(s => <li key={s.month}><span className="growth-bar"><em>{k(s.net)}</em><i><b data-negative={s.net < 0 || undefined} style={{ height: Math.round(Math.abs(s.net) / top * 100) + '%' }} /></i><small>{Number(s.month.slice(5))}/{s.month.slice(2, 4)}</small></span></li>)}</ul> : <p className="life-caption">Lưu một mốc mỗi tháng để thấy tài sản tăng hay giảm.</p>}
        <button type="button" className="life-secondary commit-add" onClick={() => apply([snapshotChange(month, nw)], `Đã lưu mốc tháng ${Number(month.slice(5))}.`)}><RefreshCw size={16} aria-hidden="true" />{snaps.some(s => s.month === month) ? `Cập nhật mốc tháng ${Number(month.slice(5))}` : `Lưu mốc tháng ${Number(month.slice(5))}`}</button>
      </div>
      <p className="life-caption">Con số chỉ gồm những gì bạn ghi trong Ví. Giá trị tài sản là ước tính của bạn, không phải định giá.</p>
    </>}
    {tab === 'invest' && <>
      {invs.length > 0 && <div className="records-card mm-hero"><TrendingUp size={22} aria-hidden="true" /><div className="money-stats"><Stat label="Tiền gốc" value={big(active.reduce((s, v) => s + v.inv.principal, 0))} /><Stat label="Giá trị hiện tại" value={big(active.reduce((s, v) => s + v.value, 0))} /><Stat label="Lãi/lỗ" tone={active.reduce((s, v) => s + v.gain, 0) < 0 ? 'down' : 'up'} value={big(active.reduce((s, v) => s + v.gain, 0))} /></div></div>}
      <InvestExtras items={items} today={today} />
      <ul className="commit-list">{invs.map(v => <li key={v.id} data-done={v.inv.status === 'closed' || undefined}><button type="button" className="commit-main" onClick={() => setInv({ id: v.id, name: v.inv.name, kind: v.inv.kind, principal: String(v.inv.principal), startDate: v.inv.startDate, note: v.inv.note, maturityDate: v.inv.maturityDate ?? '', interestRate: v.inv.interestRate != null ? String(v.inv.interestRate).replace('.', ',') : '', termMonths: v.inv.termMonths ? String(v.inv.termMonths) : '', error: '' })}>
        <span><strong>{v.inv.name}</strong><small>{INVEST_LABELS[v.inv.kind]} · gốc {vnd(v.inv.principal)}{v.inv.interestRate != null ? ` · ${pct(v.inv.interestRate)}/năm` : ''}{v.inv.status === 'closed' && v.inv.closedDate ? ` · đã chốt ${longDate(v.inv.closedDate)}` : ` · cập nhật ${shortDate(v.updated)}`}</small></span>
        <span className="invest-value"><b>{vnd(v.value)}</b><small data-tone={v.gain < 0 ? 'down' : 'up'}>{v.gain >= 0 ? <TrendingUp size={12} aria-hidden="true" /> : <TrendingDown size={12} aria-hidden="true" />}{v.gainPct !== null ? pct(v.gainPct) : ''}</small></span></button>
        {v.maturityIn !== null && <span className="due-chip" data-tone={v.maturityIn < 0 ? 'late' : v.maturityIn <= 7 ? 'soon' : 'later'}>{v.maturityIn < 0 ? `Đã đáo hạn ${-v.maturityIn} ngày` : v.maturityIn === 0 ? 'Đáo hạn hôm nay' : `Đáo hạn sau ${v.maturityIn} ngày`}</span>}
        {v.inv.status === 'active' && <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => setValue({ id: v.id, name: v.inv.name, value: String(v.value), day: today, close: false, error: '' })}>Cập nhật giá trị</button>{v.maturityIn !== null && v.maturityIn <= 7 && v.inv.termMonths && <button type="button" className="life-text-button" onClick={() => { const c = renewSaving(v.id, v.inv); if (c) apply([c], 'Đã gia hạn thêm một kỳ.'); }}>Gia hạn kỳ mới</button>}<button type="button" className="life-text-button" onClick={() => setValue({ id: v.id, name: v.inv.name, value: String(v.value), day: today, close: true, error: '' })}>Chốt, bán</button></div>}
      </li>)}</ul>
      {!invs.length && <p className="commit-empty">Ghi sổ tiết kiệm, vàng, chứng khoán hay chứng chỉ quỹ: tiền gốc, giá trị hiện tại do bạn cập nhật, ngày đáo hạn.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setInv({ id: null, name: '', kind: 'savings', principal: '', startDate: today, note: '', maturityDate: '', interestRate: '', termMonths: '', error: '' })}><Plus size={17} aria-hidden="true" />Thêm khoản đầu tư</button>
      <p className="life-caption">App không lấy giá thị trường và không gợi ý mua bán. Lãi/lỗ là chênh lệch giữa giá trị bạn ghi và tiền gốc.</p>
    </>}
    {tab === 'retire' && <>
      {plan && profile ? <>
        <div className="records-card mm-hero"><Landmark size={22} aria-hidden="true" /><div className="money-stats"><Stat label="Lương hưu/tháng" value={plan.eligible ? big(plan.pension) : 'Chưa đủ 15 năm'} /><Stat label="Tỉ lệ hưởng" value={plan.eligible ? pct(plan.rate) : '–'} /><Stat label="So với mức chi" value={plan.cover !== null ? `${plan.cover}%` : '–'} /></div></div>
        <ol className="retire-steps">
          <li><strong>Hiện tại · {plan.age} tuổi</strong><small>Đã đóng BHXH {String(profile.yearsContributed).replace('.', ',')} năm. Đầu tư đang giữ: {vnd(plan.saved)}.</small></li>
          <li><strong>Nghỉ hưu năm {plan.retireYear} · {profile.retirementAge} tuổi</strong><small>{plan.reached ? 'Đã tới tuổi nghỉ hưu bạn đặt.' : `Còn ${plan.yearsTo} năm.`} Tổng thời gian đóng dự kiến {String(plan.totalYears).replace('.', ',')} năm.</small></li>
          <li><strong>{plan.gap > 0 ? `Thiếu ${vnd(plan.gap)} mỗi tháng` : 'Lương hưu đủ mức chi mong muốn'}</strong><small>{plan.gap > 0 ? `Để bù trong 20 năm sau hưu cần khoảng ${vnd(plan.gapTotal)}. ${plan.perMonth ? `Còn thiếu ${vnd(plan.remaining)}, tức khoảng ${vnd(plan.perMonth)} mỗi tháng từ giờ.` : ''}` : 'Vẫn nên giữ quỹ dự phòng cho sức khoẻ và việc bất ngờ.'}</small></li>
        </ol>
        {plan.gap > 0 && <><i className="ledger-bar"><b style={{ width: plan.progress + '%' }} /></i><p className="life-caption">Đã có {plan.progress}% phần cần bù (tính từ các khoản đầu tư đang giữ).</p></>}
        <button type="button" className="life-secondary commit-add" onClick={() => setRetire({ birthYear: String(profile.birthYear), gender: profile.gender, years: String(profile.yearsContributed).replace('.', ','), salary: String(profile.avgSalary), age: String(profile.retirementAge), desired: String(profile.desiredMonthly), still: profile.stillContributing, error: '' })}>Sửa hồ sơ</button>
      </> : <div className="records-card"><h3><Landmark size={18} aria-hidden="true" />Ước tính lương hưu</h3><p className="life-caption">Nhập năm sinh, số năm đã đóng BHXH (xem trong ứng dụng VssID), mức lương đóng bảo hiểm và mức chi mong muốn khi nghỉ hưu.</p>
        <button type="button" className="life-primary commit-add" onClick={() => setRetire({ birthYear: '', gender: 'male', years: '', salary: '', age: String(RETIRE_DEFAULT_AGE.male), desired: '', still: true, error: '' })}>Bắt đầu</button></div>}
      <p className="life-caption">Ước tính theo Luật Bảo hiểm xã hội 2024 cho người đóng BHXH bắt buộc: nữ 45% với 15 năm, mỗi năm thêm 2%; nam 40% với 15 năm, thêm 1% mỗi năm đến 20 năm, sau đó thêm 2% mỗi năm; tối đa 75%. Lương hưu thật tính trên mức bình quân tiền lương đóng bảo hiểm cả quá trình, có điều chỉnh trượt giá; con số ở đây chỉ để tham khảo, không phải tư vấn tài chính.</p>
    </>}
    <Sync space={space} notify={notify} />

    {asset && <WalletPanel title={asset.id ? 'Sửa tài sản' : 'Thêm tài sản'} note="Giá trị do bạn ước tính, cập nhật khi thay đổi." picture={ASSET_PICTURES[asset.kind]} tone="aqua" onClose={() => setAsset(null)} error={asset.error}
      footer={<PanelActions save="Lưu tài sản" onSave={saveAsset} deleteLabel="Xoá tài sản" onDelete={asset.id ? () => { if (apply([{ id: asset.id!, deleted: true }], 'Đã xoá.')) setAsset(null); } : undefined} />}>
      <PanelPick look="grid" label="Loại" value={asset.kind} onChange={kind => setAsset({ ...asset, kind })} options={ASSET_KINDS.map(id => ({ id, label: id === 'bank' ? 'Ngân hàng' : ASSET_LABELS[id], picture: ASSET_PICTURES[id], tone: 'aqua' as const }))} />
      <PanelText label="Tên" value={asset.name} max={60} placeholder="Tài khoản ngân hàng, vàng 2 chỉ…" onChange={name => setAsset({ ...asset, name, error: '' })} />
      <PanelAmount big label="Giá trị ước tính" value={asset.amount} steps={[500_000, 1_000_000, 5_000_000, 10_000_000]} onChange={amount => setAsset({ ...asset, amount, error: '' })} />
      <PanelText label="Ghi chú" optional value={asset.note} max={200} placeholder="Cất ở đâu, mua khi nào…" onChange={note => setAsset({ ...asset, note })} />
    </WalletPanel>}
    {inv && <WalletPanel title={inv.id ? 'Sửa khoản đầu tư' : 'Thêm khoản đầu tư'} note="Ghi tiền gốc, rồi tự cập nhật giá trị theo thời gian." picture={INVEST_PICTURES[inv.kind]} ticket={inv.kind === 'savings' && inv.maturityDate ? (mark => ({ lines: mark.ticket, tone: mark.tone }))(dueMark(inv.maturityDate, today)) : null} tone="lime" onClose={() => setInv(null)} error={inv.error}
      footer={<PanelActions save="Lưu khoản đầu tư" onSave={saveInv} deleteLabel="Xoá khoản đầu tư" onDelete={inv.id ? () => { if (apply(deleteInvest(items, inv.id!), 'Đã xoá khoản đầu tư.')) setInv(null); } : undefined} />}>
      <PanelPick look="grid" label="Loại" value={inv.kind} onChange={kind => setInv({ ...inv, kind })} options={INVEST_KINDS.map(id => ({ id, label: INVEST_LABELS[id], picture: INVEST_PICTURES[id], tone: 'lime' as const }))} />
      <PanelText label="Tên" value={inv.name} max={60} placeholder="Sổ tiết kiệm 6 tháng, vàng nhẫn…" onChange={name => setInv({ ...inv, name, error: '' })} />
      <PanelAmount big label="Tiền gốc" value={inv.principal} steps={[500_000, 1_000_000, 5_000_000, 10_000_000]} onChange={principal => setInv({ ...inv, principal, error: '' })} />
      <PanelDay label="Ngày bắt đầu" side={inv.startDate > today ? 'next' : 'past'} value={inv.startDate} today={today} onChange={startDate => setInv({ ...inv, startDate })} />
      {inv.kind === 'savings' && <><div className="wp-two"><PanelText label="Kỳ hạn" value={inv.termMonths} inputMode="numeric" suffix="tháng" placeholder="6" onChange={text => setInv({ ...inv, termMonths: text.replace(/\D/g, '') })} /><PanelText label="Lãi suất" value={inv.interestRate} inputMode="decimal" suffix="%/năm" placeholder="4,7" onChange={interestRate => setInv({ ...inv, interestRate })} /></div>
        <PanelDay label="Ngày đáo hạn" optional value={inv.maturityDate} today={today} cells={[3, 6, 12].map(n => { const day = addMonthsTo(inv.startDate || today, n); return { day, top: `${n} tháng`, text: `${shortDate(day)}/${day.slice(2, 4)}` }; })} onChange={maturityDate => setInv({ ...inv, maturityDate })} /></>}
      <PanelText label="Ghi chú" optional value={inv.note} max={300} placeholder="Ngân hàng, nơi cất sổ…" onChange={note => setInv({ ...inv, note })} />
      <PanelNote>App không lấy giá thị trường và không gợi ý mua bán.</PanelNote>
    </WalletPanel>}
    {value && (() => { const row = invs.find(x => x.id === value.id), now = amountOf(value.value), gain = row && now !== null ? now - row.inv.principal : null; return <WalletPanel title={value.close ? `Chốt ${value.name}` : `Giá trị ${value.name}`} note={value.close ? 'Khoản đã chốt không còn tính vào tài sản ròng.' : 'Nhập giá trị hôm nay để thấy lãi hay lỗ.'} picture={row ? INVEST_PICTURES[row.inv.kind] : 'savings'} tone={value.close ? 'peach' : 'lime'} onClose={() => setValue(null)} error={value.error} footer={<PanelActions save={value.close ? 'Chốt khoản này' : 'Lưu giá trị'} onSave={saveValue} />}>
      <PanelAmount big label={value.close ? 'Số tiền nhận về' : 'Giá trị hiện tại'} value={value.value} steps={[100_000, 500_000, 1_000_000, 5_000_000]} onChange={next => setValue({ ...value, value: next, error: '' })} />
      {row && gain !== null && <PanelFacts rows={[{ label: 'Tiền gốc', value: vnd(row.inv.principal) }, { label: gain < 0 ? 'Đang lỗ' : gain ? 'Đang lãi' : 'Chưa lãi, chưa lỗ', value: `${vnd(Math.abs(gain))}${row.inv.principal ? ` (${pct(Math.round(Math.abs(gain) / row.inv.principal * 1000) / 10)})` : ''}`, tone: gain < 0 ? 'bad' : gain ? 'good' : undefined }]} />}
      <PanelDay label="Ngày" side="past" max={today} value={value.day} today={today} onChange={day => setValue({ ...value, day })} />
      {value.close && <PanelNote>Nếu nhận tiền về tài khoản, ghi thêm một khoản thu trong Sổ chi tiêu.</PanelNote>}
    </WalletPanel>; })()}
    {retire && <WalletPanel title="Hồ sơ hưu trí" note="Số năm đóng xem trong ứng dụng VssID." picture="family" tone="aqua" onClose={() => setRetire(null)} error={retire.error} footer={<PanelActions save="Lưu hồ sơ" onSave={saveRetire} />}>
      <PanelPick look="segment" label="Giới tính" value={retire.gender} onChange={gender => setRetire({ ...retire, gender, age: String(RETIRE_DEFAULT_AGE[gender]) })} options={[{ id: 'male', label: 'Nam' }, { id: 'female', label: 'Nữ' }] as const} />
      <div className="wp-two"><PanelText label="Năm sinh" value={retire.birthYear} inputMode="numeric" placeholder="1999" onChange={text => setRetire({ ...retire, birthYear: text.replace(/\D/g, '').slice(0, 4), error: '' })} /><PanelText label="Nghỉ hưu lúc" value={retire.age} inputMode="numeric" suffix="tuổi" onChange={text => setRetire({ ...retire, age: text.replace(/\D/g, '').slice(0, 2), error: '' })} /></div>
      <PanelText label="Đã đóng BHXH" value={retire.years} inputMode="decimal" suffix="năm" placeholder="4" onChange={years => setRetire({ ...retire, years, error: '' })} />
      <PanelAmount label="Lương đóng bảo hiểm mỗi tháng" value={retire.salary} onChange={salary => setRetire({ ...retire, salary, error: '' })} hint="Mức bình quân, xem trên bảng lương." />
      <PanelAmount label="Muốn chi mỗi tháng khi nghỉ hưu" value={retire.desired} onChange={desired => setRetire({ ...retire, desired, error: '' })} hint="Tính theo giá hôm nay." />
      <PanelSwitch label="Vẫn đóng BHXH đều" note="Tới lúc nghỉ hưu." checked={retire.still} onChange={still => setRetire({ ...retire, still })} />
      <PanelNote>Tuổi nghỉ hưu đang tăng dần theo Bộ luật Lao động 2019: nam 62 tuổi từ năm 2028, nữ 60 tuổi từ năm 2035.</PanelNote>
    </WalletPanel>}
  </section>;
}
