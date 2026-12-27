'use client';
// Ví · Trang Tiết kiệm (ngày không chi, thử thách 52 tuần, mua món lớn, danh sách chờ mua) và trang Tài sản (tài sản ròng, đầu tư, lãi kép, hưu trí, đường băng, lịch tiền).
// Phép tính ở lib/money-more.ts, lib/money-plans.ts, lib/money-long.ts, lib/cash-plan.ts; biểu mẫu ở saving-panels.tsx; khung trang ở wallet-page-kit.tsx và wallet-page-parts.tsx.
import { useMemo, useState, type ReactNode } from 'react';
import { CalendarCheck, CalendarRange, ChevronLeft, ChevronRight, Hourglass, Landmark, Pencil, PiggyBank, Plane, Plus, RefreshCw, ShoppingBag, Sparkles, Sunset, Trash2, TrendingUp } from 'lucide-react';
import { openDebtTab, type PageProps } from './commitments-workspace';
import { CashPlanPanel, RunwayPanel } from './cash-plan-panels';
import { LifeSyncCard } from './life-sync-card';
import { CompoundPanel, FreedomCard } from './money-long';
import { ASSET_PICTURES, AssetPanel, BoughtPanel, BuyMovePanel, BuyPlanPanel, C52Panel, INVEST_PICTURES, InvestPanel, InvestValuePanel, RetirePanel, type AssetForm, type BuyForm, type C52Form, type InvForm, type RetireForm, type ValueForm } from './saving-panels';
import { useMoneyBook } from './use-money-book';
import { useMoneyChanges } from './use-money-changes';
import { Pic } from './wallet-home-cards';
import { HeroStats, HeroTag, Meter, NowButton, PageHero, RowInside, Sum, WalletPage, sized, type PageTone } from './wallet-page-kit';
import { Facts, GhostLine, GoalRow, HeroLine, HeroSplit, HeroStairs, IconTabs, IdeaTiles, MonthGrid, WeekDots, type Idea } from './wallet-page-parts';
import { SyncTicket } from './wallet-shared-panels';
import { WishList, useNow } from './wish-list';
import type { Asset, Challenge52, Investment, LifeChange, LifeItem, RetireProfile, SavingsJar } from '../lib/life-spaces';
import { dayKey } from '../lib/habits';
import { amountOf, expenseChange, monthOf, monthSummary, shiftMonth, vnd } from '../lib/ledger';
import { wishStats, wishViews } from '../lib/money-insights';
import { ASSET_LABELS, INVEST_LABELS, RETIRE_DEFAULT_AGE, assetChange, c52Change, c52Target, c52Views, deleteInvest, investChange, investValueChange, investValueId, investViews, markWeek, mondayOf, netWorth, newC52, noSpendView, renewSaving, retireChange, retirementPlan, snapshotChange, snapshots, toggleNoSpend, weekAmount } from '../lib/money-more';
import { addToPurchase, etaLabel, purchaseChange, purchaseViews, type PurchaseView } from '../lib/money-plans';
import { investExtras } from '../lib/money-long';
import { openFundTab, usualSpending } from '../lib/wallet-pages';
import { wordPicture, type PictureId } from '../lib/wallet-picture';
import { addDay, compactMoney, dayMonth, roundMoney, weekdayShort } from '../lib/wallet-widget';

type Apply = (changes: LifeChange[], message: string, undoable?: boolean) => boolean;
type InvestView = ReturnType<typeof investViews>[number];
/** Phần chung của một mục trong trang: số liệu, cách lưu và cách hiện tiền. */
export type TabProps = { items: readonly LifeItem[]; today: string; hidden: boolean; eye: ReactNode; /** Lời báo vừa làm gì, có nút hoàn tác. */ done: ReactNode; apply: Apply };
const short = (n: number) => compactMoney(n).join('');
const Sync = ({ space, notify }: { space: ReturnType<typeof useMoneyBook>; notify: PageProps['notify'] }) => <LifeSyncCard Panel={SyncTicket} space={space} what="sổ tiền" stored="Chi tiêu, khoản thu, hóa đơn, nợ, hũ, ngày không chi, thử thách tiết kiệm, danh sách chờ mua, tài sản, đầu tư, hưu trí, ca làm thêm và ngân sách sự kiện" notify={notify} />;

// ---------- Tiết kiệm ----------
type SavingTab = 'nospend' | 'c52' | 'bigbuy' | 'wish';
// A card elsewhere (Cò gợi ý) can ask this screen to open on one tab.
const opening: { tab: SavingTab | null } = { tab: null };
export const openSavingTab = (tab: SavingTab) => { opening.tab = tab; };
export function SavingWorkspace({ notify, hidden, eye, tips }: PageProps) {
  const space = useMoneyBook(), { apply, done } = useMoneyChanges(notify, space), today = dayKey(new Date()), items = space.items as readonly LifeItem[], now = useNow();
  const [tab, setTab] = useState<SavingTab>(() => { const t = opening.tab ?? 'nospend'; opening.tab = null; return t; });
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const common: TabProps = { items, today, hidden, eye, done, apply };
  return <WalletPage name="saving">
    <IconTabs label="Phần của trang Tiết kiệm" value={tab} onPick={setTab} items={[{ id: 'nospend', label: 'Không chi', Icon: CalendarCheck }, { id: 'c52', label: '52 tuần', Icon: PiggyBank }, { id: 'bigbuy', label: 'Món lớn', Icon: ShoppingBag, badge: purchaseViews(items, today).filter(v => v.ready && !v.bought).length }, { id: 'wish', label: 'Chờ mua', Icon: Hourglass, badge: wishStats(wishViews(items, now)).readyCount }]} />
    {tab === 'nospend' && <NoSpendTab {...common} />}
    {tab === 'c52' && <WeeksTab {...common} />}
    {tab === 'bigbuy' && <BigBuyTab {...common} />}
    {tab === 'wish' && <WishList {...common} now={now} notify={notify} />}
    {tips}
    <Sync space={space} notify={notify} />
  </WalletPage>;
}

/** Ngày không chi: tuần này trên thẻ, cả tháng trên lịch; ngày liền nhau nối thành dải. Người dùng tự đánh dấu, app không tự suy từ sổ. */
function NoSpendTab({ items, today, hidden, eye, done, apply }: TabProps) {
  const [month, setMonth] = useState(monthOf(today)), ns = useMemo(() => noSpendView(items, today), [items, today]), daily = useMemo(() => Math.round((usualSpending(items, today)?.loose ?? 0) / 1000) * 1000, [items, today]);
  const monday = mondayOf(today), inMonth = [...ns.marked].filter(d => d.startsWith(month)).length, current = month === monthOf(today), kept = inMonth * daily, brief = (n: number) => hidden ? '••••' : roundMoney(n);
  const toggle = (day: string) => apply([toggleNoSpend(items, day)], ns.marked.has(day) ? `Đã bỏ dấu ngày ${dayMonth(day)}.` : day === today ? 'Tuyệt, thêm một ngày không chi.' : `Đã đánh dấu ngày ${dayMonth(day)}.`, true);
  const spoken = (day: string) => `Ngày ${dayMonth(day)}: ${ns.marked.has(day) ? 'không chi' : ns.spentOn(day) ? `đã ghi ${ns.spentOn(day)} khoản chi` : 'chưa đánh dấu'}`;
  return <>
    <PageHero hue="green" label="Chuỗi ngày không chi" picture="savings" tag={<HeroTag Icon={CalendarCheck}>Ngày không chi</HeroTag>} lead={<>Chuỗi hiện tại{eye}</>} value={`${ns.streak} ngày`} sub={ns.streak ? ns.todayMarked ? 'Tính cả hôm nay' : 'Đánh dấu hôm nay để nối tiếp chuỗi' : 'Chọn một ngày ở nhà để bắt đầu'}>
      <WeekDots label="Bảy ngày trong tuần này" onPick={toggle} days={Array.from({ length: 7 }, (_, i) => { const day = addDay(monday, i); return { day, top: weekdayShort(day), on: ns.marked.has(day), dot: ns.spentOn(day) > 0, now: day === today, off: day > today, spoken: spoken(day) }; })} />
      <HeroStats items={[[`${ns.thisMonth} ngày`, `Tháng ${Number(today.slice(5, 7))}`], [`${ns.best} ngày`, 'Kỷ lục'], [daily && ns.thisMonth ? brief(ns.thisMonth * daily) : 'Chưa rõ', 'Ước giữ lại']]} />
      <div className="wq-do"><button type="button" data-main={ns.todayMarked ? undefined : ''} aria-pressed={ns.todayMarked} onClick={() => toggle(today)}><CalendarCheck size={18} strokeWidth={2.4} aria-hidden="true" />{ns.todayMarked ? 'Bỏ dấu hôm nay' : 'Hôm nay không chi'}</button></div>
    </PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-nospend"><div className="wh-head"><h3 className="wh-title" id="wq-nospend">Tháng {Number(month.slice(5))}{month.slice(0, 4) !== today.slice(0, 4) && `/${month.slice(0, 4)}`}<small>{inMonth} ngày</small></h3><div className="wq-steps"><button type="button" aria-label="Tháng trước" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={19} strokeWidth={2.6} aria-hidden="true" /></button><button type="button" aria-label="Tháng sau" disabled={current} onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={19} strokeWidth={2.6} aria-hidden="true" /></button></div></div>
      <MonthGrid label={`Lịch ngày không chi tháng ${Number(month.slice(5))}`} month={month} today={today} onPick={toggle} mark={day => ({ on: ns.marked.has(day), dot: ns.spentOn(day) > 0, off: day > today, spoken: spoken(day) })} />
      <p className="wq-note">{current && ns.spentToday > 0 && !ns.todayMarked ? `Hôm nay đã ghi ${ns.spentToday} khoản chi. Nếu chỉ là khoản thiết yếu đã định trước, bạn vẫn đánh dấu được.` : kept ? `Mỗi ngày bạn thường chi khoảng ${brief(daily)}, nên ${inMonth} ngày không chi ước giữ lại ${brief(kept)}.` : 'Ô xanh là ngày không chi, chấm nhỏ là ngày có ghi khoản chi. Chạm vào ngày để đánh dấu.'}</p></section>
  </>;
}

/** Bản đang gõ có khác bản đã lưu không. */
const same = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);

const BASES = [5_000, 10_000, 20_000, 50_000] as const;
/** Thử thách 52 tuần: chưa bắt đầu thì thử mức tiền ngay trên thẻ; đang chạy thì cầu thang tô dần theo tuần đã bỏ. */
function WeeksTab({ items, today, hidden, eye, done, apply }: TabProps) {
  const [setup, setSetup] = useState<C52Form | null>(null), [base, setBase] = useState<number>(10_000), [mode, setMode] = useState<Challenge52['mode']>('asc'), [asking, setAsking] = useState(false);
  const all = c52Views(items, today), run = all.find(v => !v.done) ?? null, past = all.filter(v => v.done), jars = items.filter(i => i.kind === 'jar').map(i => ({ id: i.id, jar: i.data as unknown as SavingsJar })), amount = (n: number) => hidden ? '••••' : vnd(n);
  const start = () => {
    if (!setup) return;
    const sum = amountOf(setup.base);
    if (!sum || sum < 1000 || sum > 10_000_000) { setSetup({ ...setup, error: 'Số tiền tuần nhỏ nhất từ 1.000 đến 10 triệu.' }); return; }
    const fields = { mode: setup.mode, base: sum, jarId: setup.jarId || null, autoRecord: !!setup.jarId && setup.auto };
    if (apply([setup.id && run ? c52Change(run.id, { ...run.c, ...fields }) : newC52({ ...fields, startDate: mondayOf(today), marked: [] })], setup.id ? 'Đã sửa thử thách 52 tuần.' : 'Đã bắt đầu thử thách 52 tuần.', true)) setSetup(null);
  };
  const weeks = Array.from({ length: 52 }, (_, i) => i + 1), mark = (w: number) => run && apply(markWeek(items, run.id, run.c, w), run.c.marked.includes(w) ? `Đã bỏ dấu tuần ${w}.` : `Tuần ${w}: đã bỏ ${vnd(weekAmount(run.c, w))}.`, true);
  const pastCard = past.length > 0 && <section className="wh-card" aria-labelledby="wq-weeksdone"><div className="wh-head"><h3 className="wh-title" id="wq-weeksdone">Đã đi hết 52 tuần</h3></div><ul className="wq-rows">{past.map(v => <li key={v.id} className="wq-acted"><div className="wq-row"><RowInside picture="goals" tone="yellow" title={`Từ ${dayMonth(v.c.startDate)}/${v.c.startDate.slice(0, 4)}`} detail="Đủ cả 52 tuần" value={<Sum>{amount(v.saved)}</Sum>} /></div><button type="button" className="wq-act" aria-label={`Xoá thử thách từ ${dayMonth(v.c.startDate)}/${v.c.startDate.slice(0, 4)}`} onClick={() => apply([{ id: v.id, deleted: true }], 'Đã xoá thử thách. Tiền trong hũ giữ nguyên.', true)}><Trash2 size={17} strokeWidth={2.2} aria-hidden="true" /></button></li>)}</ul></section>;
  if (!run) { const total = amount(c52Target(base)); return <>
    <PageHero hue="green" label="Thử thách 52 tuần" picture="due" tag={<HeroTag Icon={PiggyBank}>Thử thách 52 tuần</HeroTag>} lead={<>Sau 52 tuần có{eye}</>} value={total} size={sized(total)} sub={mode === 'asc' ? <>Tuần đầu bỏ <b>{short(base)}</b>, tuần cuối <b>{short(base * 52)}</b></> : <>Tuần đầu bỏ <b>{short(base * 52)}</b>, tuần cuối <b>{short(base)}</b></>}>
      <HeroStairs label={mode === 'asc' ? 'Mỗi tuần bỏ nhiều hơn tuần trước' : 'Mỗi tuần bỏ ít hơn tuần trước'} bars={weeks.map(w => ({ h: weekAmount({ mode, base }, w) / (base * 52), state: 'done' }))} />
      <div className="wq-do"><button type="button" data-main="" onClick={() => setSetup({ id: null, marked: 0, base: String(base), mode, jarId: '', auto: true, error: '' })}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Bắt đầu tuần này</button></div>
    </PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-try"><div className="wh-head"><h3 className="wh-title" id="wq-try">Thử mức vừa sức</h3></div>
      <div className="wq-picks" role="group" aria-label="Số tiền tuần nhỏ nhất">{BASES.map(b => <button type="button" key={b} aria-pressed={base === b} onClick={() => setBase(b)}>{short(b)}<em>{roundMoney(c52Target(b))}</em></button>)}</div>
      <div className="wq-picks" role="group" aria-label="Cách bỏ tiền">{([['asc', 'Tăng dần'], ['desc', 'Giảm dần']] as const).map(([id, label]) => <button type="button" key={id} aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>)}</div>
      <p className="wq-note">{mode === 'asc' ? 'Tăng dần thì những tuần đầu rất nhẹ, hợp với người mới tập để dành.' : 'Giảm dần thì nặng lúc đầu, nhẹ dịp cuối năm khi hay tốn tiền.'}</p></section>
    {pastCard}
    {setup && <C52Panel form={setup} today={today} jars={jars} onChange={setSetup} onSave={start} onClose={() => setSetup(null)} />}
  </>; }
  const at = Math.min(52, Math.max(1, run.current)), thisWeek = run.c.marked.includes(at), late = run.behind.filter(w => w < at), jar = jars.find(j => j.id === run.c.jarId)?.jar.name, big = amount(run.saved);
  return <>
    <PageHero hue="green" label="Thử thách 52 tuần đang chạy" picture="due" tag={<HeroTag Icon={PiggyBank} label="Sửa thử thách 52 tuần" end={<Pencil size={14} strokeWidth={2.5} aria-hidden="true" />} onClick={() => setSetup({ id: run.id, marked: run.c.marked.length, base: String(run.c.base), mode: run.c.mode, jarId: jars.some(j => j.id === run.c.jarId) ? run.c.jarId! : '', auto: run.c.autoRecord, error: '' })}>Tuần {at} trên 52</HeroTag>} lead={<>Đã bỏ vào{eye}</>} value={big} size={sized(big)} sub={<>trên mục tiêu <b>{amount(run.target)}</b></>}>
      <HeroStairs label={`Đã bỏ ${run.c.marked.length} trên 52 tuần`} bars={weeks.map(w => ({ h: weekAmount(run.c, w) / (run.c.base * 52), state: run.c.marked.includes(w) ? 'done' : w === at ? 'now' : w < at ? 'late' : 'wait' }))} />
      <HeroStats items={[[`${run.c.marked.length} tuần`, 'Đã bỏ'], [`${late.length} tuần`, 'Còn sót', late.length > 0], [`${String(run.progress).replace('.', ',')}%`, 'Đi được']]} />
      <div className="wq-do"><button type="button" data-main={thisWeek ? undefined : ''} aria-pressed={thisWeek} onClick={() => mark(at)}>{thisWeek ? `Bỏ dấu tuần ${at}` : <>Bỏ tuần {at}: {amount(weekAmount(run.c, at))}</>}</button></div>
    </PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-weeks"><div className="wh-head"><h3 className="wh-title" id="wq-weeks">Cả 52 tuần</h3>{late.length > 0 && <span className="wq-chip" data-pace="ahead">Sót {late.length} tuần</span>}</div>
      <ol className="wq-weeks" aria-label="52 tuần">{weeks.map(w => { const on = run.c.marked.includes(w); return <li key={w}><button type="button" aria-pressed={on} data-now={w === at || undefined} data-late={!on && w < at || undefined} aria-label={`Tuần ${w}: ${amount(weekAmount(run.c, w))}`} onClick={() => mark(w)}><small aria-hidden="true">{w}</small>{hidden ? '••' : short(weekAmount(run.c, w))}</button></li>; })}</ol>
      <p className="wq-note">{jar ? `${run.c.autoRecord ? 'Tiền tự cộng vào' : 'Đang gắn với'} hũ ${jar}. ` : ''}Ô viền cam là tuần còn sót, bù dần lúc nào cũng được.</p></section>
    {pastCard}
    <div className="wq-do wq-quiet">{asking ? <><button type="button" data-bad="" onClick={() => { if (apply([{ id: run.id, deleted: true }], 'Đã xoá thử thách. Tiền trong hũ giữ nguyên.', true)) setAsking(false); }}>Xoá thử thách</button><button type="button" onClick={() => setAsking(false)}>Giữ lại</button></> : <button type="button" onClick={() => setAsking(true)}><Trash2 size={16} strokeWidth={2.3} aria-hidden="true" />Xoá thử thách này</button>}</div>
    {setup && <C52Panel form={setup} today={today} start={run.c.startDate} jars={jars} onChange={setSetup} onSave={start} onClose={() => setSetup(null)} onDelete={() => { if (apply([{ id: run.id, deleted: true }], 'Đã xoá thử thách. Tiền trong hũ giữ nguyên.', true)) setSetup(null); }} />}
  </>;
}

const BUY_IDEAS: readonly Idea[] = [{ title: 'Laptop', picture: 'desk', tone: 'sky', text: 'Nhập giá' }, { title: 'Xe máy', picture: 'scooter', tone: 'mint', text: 'Nhập giá' }, { title: 'Điện thoại', picture: 'phone', tone: 'violet', text: 'Nhập giá' }, { title: 'Máy giặt', picture: 'laundry', tone: 'yellow', text: 'Nhập giá' }];
/** Mua món lớn: giá mục tiêu, mức để dành mỗi tháng, vạch trên thanh là nơi đáng ra phải tới. */
function BigBuyTab({ items, today, hidden, eye, done, apply }: TabProps) {
  const views = purchaseViews(items, today), [form, setForm] = useState<BuyForm | null>(null), [add, setAdd] = useState<{ id: string; amount: string; out: boolean; error: string } | null>(null), [buy, setBuy] = useState<PurchaseView | null>(null), moving = add ? views.find(v => v.id === add.id) : undefined;
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), open = views.filter(v => !v.bought), bought = views.filter(v => v.bought), saved = open.reduce((n, v) => n + v.saved, 0), target = open.reduce((n, v) => n + v.p.target, 0), monthly = open.filter(v => !v.ready).reduce((n, v) => n + v.p.monthly, 0), soon = open.filter(v => v.eta && !v.ready).sort((a, b) => a.eta!.localeCompare(b.eta!))[0], big = amount(saved);
  const blank = (name = '') => setForm({ id: null, name, target: '', monthly: '', startDate: today, note: '', saved: '', adds: [], boughtDay: null, error: '' }), edit = (v: PurchaseView) => setForm({ id: v.id, name: v.p.name, target: String(v.p.target), monthly: String(v.p.monthly), startDate: v.p.startDate, note: v.p.note, saved: '', adds: v.p.adds, boughtDay: v.p.boughtDay, error: '' }), pictureOf = (v: PurchaseView) => wordPicture(v.p.name) ?? 'shopping';
  const read = (): PurchaseView['p'] | null => {
    if (!form) return null;
    const name = form.name.trim(), goal = amountOf(form.target), each = amountOf(form.monthly), have = form.saved.trim() ? amountOf(form.saved) : 0;
    if (!name || !goal || !each) { setForm({ ...form, error: 'Nhập tên món, giá mục tiêu và số tiền để dành mỗi tháng.' }); return null; }
    if (have === null || have > goal * 2) { setForm({ ...form, error: 'Số tiền đã có chưa hợp lệ.' }); return null; }
    const old = form.id ? views.find(v => v.id === form.id)?.p : null;
    return old ? { ...old, name, target: goal, monthly: each, startDate: form.startDate, note: form.note.trim(), adds: form.adds, boughtDay: form.boughtDay } : { name, target: goal, monthly: each, startDate: form.startDate, note: form.note.trim(), adds: have ? [{ day: today, amount: have }] : [], boughtDay: null };
  };
  const save = () => { const p = read(); if (form && p && apply([purchaseChange(form.id, p)], form.id ? `Đã lưu ${p.name}.` : `Đã lập kế hoạch cho ${p.name}.`, true)) setForm(null); };
  const reopen = () => { const v = views.find(x => x.id === form?.id); if (v && apply([purchaseChange(v.id, { ...v.p, boughtDay: null })], `Đã đưa ${v.p.name} về danh sách để dành. Khoản chi đã ghi, nếu có, vẫn ở Thu chi.`, true)) setForm(null); };
  // Sang bảng rút bớt thì lưu phần đang sửa trước, để không mất chữ vừa gõ.
  const take = () => { const v = views.find(x => x.id === form?.id), p = read(); if (!v || !p || !same(p, v.p) && !apply([purchaseChange(v.id, p)], 'Đã lưu kế hoạch.')) return; setForm(null); setAdd({ id: v.id, amount: '', out: true, error: '' }); };
  const saveAdd = (value: string, out: boolean) => {
    if (!add || !moving) return;
    const sum = amountOf(value), r = addToPurchase(moving.p, (sum ?? 0) * (out ? -1 : 1), today);
    if (!r.ok) { setAdd({ ...add, error: r.reason }); return; }
    if (apply([purchaseChange(moving.id, r.p)], out ? `Đã rút ${vnd(sum!)} khỏi ${moving.p.name}.` : `Đã góp ${vnd(sum!)} cho ${moving.p.name}.`, true)) setAdd(null);
  };
  const markBought: Parameters<typeof BoughtPanel>[0]['onSave'] = ({ day, expense }) => {
    if (!buy) return;
    const changes: LifeChange[] = [purchaseChange(buy.id, { ...buy.p, boughtDay: day })];
    if (expense) changes.push(expenseChange(null, day, { ...expense, note: buy.p.name, method: null, emotion: null }));
    if (apply(changes, expense ? `Chúc mừng! Đã ghi khoản chi ${vnd(expense.amount)} cho ${buy.p.name}.` : `Chúc mừng bạn đã mua ${buy.p.name}!`, true)) setBuy(null);
  };
  return <>
    <PageHero hue="green" label="Để dành cho món lớn" picture="shopping" tag={<HeroTag Icon={ShoppingBag}>Mua món lớn</HeroTag>} lead={<>Đã để dành{eye}</>} value={big} size={sized(big)} sub={open.length ? <>trên tổng giá <b>{amount(target)}</b></> : 'Tách tiền cho món đắt ra khỏi chi tiêu hằng ngày'}>
      <Meter value={target ? saved / target : 0} label={`Đã được ${target ? Math.round(saved / target * 100) : 0}%`} /><p className="wq-ends"><span>Đã được {target ? Math.round(saved / target * 100) : 0}%</span><span>{open.length ? `Còn ${brief(Math.max(0, target - saved))}` : 'Chưa có kế hoạch'}</span></p>
      <HeroStats items={[[`${open.length} món`, 'Đang để dành'], [brief(monthly), 'Mỗi tháng'], [soon ? `Th ${Number(soon.eta!.slice(5, 7))}/${soon.eta!.slice(0, 4)}` : 'Chưa rõ', 'Đủ sớm nhất']]} />
      <div className="wq-do"><button type="button" data-main="" onClick={() => blank()}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Kế hoạch mới</button></div>
    </PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-buys"><div className="wh-head"><h3 className="wh-title" id="wq-buys">{open.length ? 'Từng món' : 'Bạn đang muốn mua gì?'}</h3></div>
      {open.length > 0 && <ul className="wq-limits">{open.map(v => <GoalRow key={v.id} picture={pictureOf(v)} tone="yellow" title={v.p.name} value={<Sum>{amount(v.saved)}</Sum>} level={v.saved / v.p.target} mark={!v.ready && v.expected > 0 ? Math.min(1, v.expected / v.p.target) : null}
        detail={v.ready ? 'Đủ tiền rồi, mua khi sẵn sàng' : v.behind > 0 ? <span data-late="">Chậm {brief(v.behind)}, đủ {etaLabel(v.eta)}</span> : `Còn ${brief(v.left)}, đủ ${etaLabel(v.eta)}`} onOpen={() => edit(v)}
        now={v.ready ? { text: 'Đã mua', label: `Đã mua ${v.p.name}`, onClick: () => setBuy(v) } : { Icon: Plus, text: 'Góp', label: `Góp thêm cho ${v.p.name}`, soft: true, onClick: () => setAdd({ id: v.id, amount: String(v.p.monthly), out: false, error: '' }) }} />)}</ul>}
      {open.length < 2 && <IdeaTiles label="Món hay để dành" items={BUY_IDEAS.filter(i => !open.some(v => v.p.name.toLocaleLowerCase('vi').startsWith(i.title.toLocaleLowerCase('vi')))).slice(0, open.length ? 2 : 4)} onPick={i => blank(i.title)} />}
      <p className="wq-note">{open.length ? 'Vạch trên thanh là nơi đáng ra phải tới. Muốn rút bớt thì chạm vào món ấy.' : 'Đặt giá và số tiền mỗi tháng, app tính khi nào đủ để khỏi mua trả góp.'}</p></section>
    {bought.length > 0 && <section className="wh-card" aria-labelledby="wq-bought"><div className="wh-head"><h3 className="wh-title" id="wq-bought">Đã mua</h3></div><ul className="wq-rows">{bought.map(v => <li key={v.id}><button type="button" className="wq-row" aria-label={`Sửa ${v.p.name}`} onClick={() => edit(v)}><RowInside picture={pictureOf(v)} tone="mint" title={v.p.name} detail={`Mua ${dayMonth(v.p.boughtDay!)}/${v.p.boughtDay!.slice(0, 4)}`} value={<Sum>{amount(v.p.target)}</Sum>} /></button></li>)}</ul></section>}

    {form && <BuyPlanPanel form={form} today={today} onTake={form.boughtDay ? undefined : take} onReopen={form.boughtDay ? reopen : undefined} onChange={setForm} onSave={save} onClose={() => setForm(null)} onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], `Đã xoá ${form.name}.`, true)) setForm(null); } : undefined} />}
    {add && moving && <BuyMovePanel view={moving} start={add.amount} startOut={add.out} error={add.error} onSave={saveAdd} onClose={() => setAdd(null)} />}
    {buy && <BoughtPanel view={buy} today={today} spentIn={day => monthSummary(items, monthOf(day), today).spent} onSave={markBought} onClose={() => setBuy(null)} />}
  </>;
}

// ---------- Tài sản ----------
type WealthTab = 'networth' | 'invest' | 'compound' | 'retire' | 'runway' | 'cashplan';
const wealthOpening: { tab: WealthTab | null } = { tab: null };
export const openWealthTab = (tab: WealthTab) => { wealthOpening.tab = tab; };
const percent = (n: number) => `${String(Math.round(n * 10) / 10).replace('.', ',')}%`;
const ASSET_IDEAS: readonly (Idea & { kind: Asset['kind'] })[] = [{ title: 'Ngân hàng', fill: 'Tài khoản ngân hàng', picture: 'bank', tone: 'sky', text: 'Số dư', kind: 'bank' }, { title: 'Tiền mặt', picture: 'cash', tone: 'mint', text: 'Số tiền', kind: 'cash' }, { title: 'Vàng', picture: 'wallet', tone: 'yellow', text: 'Giá trị', kind: 'gold' }, { title: 'Xe máy', picture: 'scooter', tone: 'peach', text: 'Giá trị', kind: 'vehicle' }];
const ASSET_TONES: Record<Asset['kind'], PageTone> = { cash: 'mint', bank: 'sky', gold: 'yellow', vehicle: 'peach', property: 'violet', other: 'gray' };
const INVEST_TONES: Record<Investment['kind'], PageTone> = { savings: 'sky', gold: 'yellow', stocks: 'violet', fund: 'mint', other: 'gray' };
const INVEST_IDEAS: readonly (Idea & { kind: Investment['kind'] })[] = [{ title: 'Sổ tiết kiệm', picture: 'bank', tone: 'sky', text: 'Kỳ hạn', kind: 'savings' }, { title: 'Vàng nhẫn', picture: 'wallet', tone: 'yellow', text: 'Giá mua', kind: 'gold' }, { title: 'Quỹ', fill: 'Chứng chỉ quỹ', picture: 'pay', tone: 'mint', text: 'Tiền góp', kind: 'fund' }, { title: 'Cổ phiếu', picture: 'goals', tone: 'violet', text: 'Giá vốn', kind: 'stocks' }];

export function WealthWorkspace({ notify, hidden, eye, tips, onOpen }: PageProps) {
  const space = useMoneyBook(), { apply, done } = useMoneyChanges(notify, space), today = dayKey(new Date()), items = space.items as readonly LifeItem[];
  const [tab, setTab] = useState<WealthTab>(() => { const t = wealthOpening.tab ?? 'networth'; wealthOpening.tab = null; return t; }), [asset, setAsset] = useState<AssetForm | null>(null);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const common: TabProps = { items, today, hidden, eye, done, apply }, blankAsset = (name = '', kind: Asset['kind'] = 'bank') => setAsset({ id: null, name, kind, amount: '', note: '', error: '' }), addCash = () => { setTab('networth'); blankAsset(); };
  const saveAsset = () => {
    if (!asset) return;
    const sum = asset.amount.trim() ? amountOf(asset.amount) : 0;
    if (!asset.name.trim() || sum === null) { setAsset({ ...asset, error: 'Ghi tên và giá trị ước tính.' }); return; }
    if (apply([assetChange(asset.id, { name: asset.name.trim(), kind: asset.kind, amount: sum, note: asset.note.trim() })], `Đã lưu ${asset.name.trim()}.`, true)) setAsset(null);
  };
  return <WalletPage name="wealth">
    <IconTabs label="Phần của trang Tài sản" value={tab} onPick={setTab} items={[{ id: 'networth', label: 'Tài sản', Icon: Landmark }, { id: 'invest', label: 'Đầu tư', Icon: TrendingUp, badge: investViews(items, today).filter(v => v.maturityIn !== null && v.maturityIn <= 7).length }, { id: 'cashplan', label: 'Lịch tiền', Icon: CalendarRange }, { id: 'runway', label: 'Đường băng', Icon: Plane }, { id: 'compound', label: 'Lãi kép', Icon: Sparkles }, { id: 'retire', label: 'Hưu trí', Icon: Sunset }]} />
    {tab === 'networth' && <NetWorthTab {...common} onAsset={setAsset} onBlank={blankAsset} onInvest={() => setTab('invest')} onOpen={onOpen} />}
    {tab === 'invest' && <InvestTab {...common} />}
    {tab === 'cashplan' && <CashPlanPanel {...common} onAddCash={addCash} onOpen={onOpen} />}
    {tab === 'runway' && <RunwayPanel {...common} onAddCash={addCash} />}
    {tab === 'compound' && <CompoundPanel today={today} eye={eye} hidden={hidden} />}
    {tab === 'retire' && <RetireTab {...common} />}
    {tips}
    <Sync space={space} notify={notify} />
    {asset && <AssetPanel form={asset} before={asset.id ? (items.find(i => i.id === asset.id)?.data as unknown as Asset | undefined)?.amount ?? null : null} onChange={setAsset} onSave={saveAsset} onClose={() => setAsset(null)} onDelete={asset.id ? () => { if (apply([{ id: asset.id!, deleted: true }], `Đã xoá ${asset.name}.`, true)) setAsset(null); } : undefined} />}
  </WalletPage>;
}

/** Có gì trừ nợ gì; đường trên thẻ nối các mốc tháng đã lưu tới hôm nay. */
function NetWorthTab({ items, today, hidden, eye, done, apply, onAsset, onBlank, onInvest, onOpen }: TabProps & { onAsset: (form: AssetForm) => void; onBlank: (name?: string, kind?: Asset['kind']) => void; onInvest: () => void; onOpen: PageProps['onOpen'] }) {
  const [picked, setPicked] = useState<string | null>(null), nw = netWorth(items, today), snaps = snapshots(items), month = today.slice(0, 7), before = snaps.filter(s => s.month < month), assets = items.filter(i => i.kind === 'asset').map(i => ({ id: i.id, a: i.data as unknown as Asset })).sort((a, b) => b.a.amount - a.a.amount);
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), signed = (n: number) => `${n < 0 && !hidden ? '−' : ''}${amount(Math.abs(n))}`, own = nw.net + nw.debts, name = (m: string) => `${Number(m.slice(5))}/${m.slice(2, 4)}`;
  const line = [...before.slice(-11).map(s => ({ key: s.month, value: s.net })), { key: month, value: nw.net }], gap = Math.max(1, Math.ceil((line.length - 1) / 5)), points = line.map((p, i) => ({ ...p, tick: i === line.length - 1 ? 'Nay' : i % gap === 0 && i <= line.length - 1 - gap * .7 ? name(p.key) : undefined })), here = picked ? line.find(p => p.key === picked) : undefined, shown = here?.value ?? nw.net, big = signed(shown), at = here ? line.indexOf(here) : line.length - 1, from = at > 0 ? line[at - 1]! : null, diff = from ? shown - from.value : 0;
  const parts: { key: string; title: string; picture: PictureId; tone: PageTone; sum: number; note: string; onOpen: () => void; bad?: boolean }[] = [
    { key: 'assets', title: 'Tài sản tự ghi', picture: 'bank', tone: 'sky', sum: nw.assets, note: assets.length ? `${assets.length} khoản` : 'Tài khoản, tiền mặt, vàng, xe', onOpen: () => assets.length ? document.getElementById('wq-assets')?.scrollIntoView({ block: 'center' }) : onBlank() },
    { key: 'invest', title: 'Đầu tư đang giữ', picture: 'goals', tone: 'violet', sum: nw.investments, note: 'Theo giá bạn cập nhật', onOpen: onInvest },
    { key: 'jars', title: 'Hũ mục tiêu', picture: 'savings', tone: 'mint', sum: nw.jars, note: 'Lấy từ trang Quỹ', onOpen: () => { openFundTab('jars'); onOpen('fund'); } },
    { key: 'debts', title: 'Nợ còn phải trả', picture: 'bill', tone: 'peach', sum: nw.debts, note: nw.debts ? 'Trừ khỏi tài sản' : 'Không nợ ai', bad: nw.debts > 0, onOpen: () => { openDebtTab('owe'); onOpen('debt'); } },
  ];
  return <>
    <PageHero hue="green" label="Tài sản ròng" picture="wallet" bad={shown < 0} tag={<HeroTag Icon={Landmark}>Tài sản ròng</HeroTag>} lead={<>{here && here.key !== month ? `Cuối tháng ${name(here.key)}` : 'Có gì trừ nợ gì'}{eye}</>} value={big} size={sized(big)} sub={from ? diff ? <>{diff > 0 ? 'Tăng' : 'Giảm'} <b>{brief(Math.abs(diff))}</b> từ mốc tháng {name(from.key)}</> : `Bằng mốc tháng ${name(from.key)}` : line.length > 1 ? 'Mốc đầu tiên bạn lưu' : 'Lưu một mốc mỗi tháng để thấy tăng hay giảm'}>
      {line.length > 1 ? <HeroLine label="Tài sản ròng từng tháng" points={points} picked={picked} now={line.length - 1} onPick={setPicked} hidden={hidden} spoken={key => `${key === month ? 'Hôm nay' : `Tháng ${name(key)}`}: ${signed(line.find(p => p.key === key)!.value)}`} /> : <GhostLine ticks={Array.from({ length: 6 }, (_, i) => i === 5 ? 'Nay' : `Th ${Number(shiftMonth(month, i - 5).slice(5))}`)} />}
      <HeroStats items={[[brief(own), 'Đang có'], [brief(nw.debts), 'Đang nợ', nw.debts > own], [`${snaps.length} mốc`, 'Đã lưu']]} />
      <div className="wq-do">{here && here.key !== month ? <button type="button" onClick={() => { if (apply([{ id: `nw-${here.key.replace('-', '')}`, deleted: true }], `Đã xoá mốc tháng ${name(here.key)}.`, true)) setPicked(null); }}><Trash2 size={17} strokeWidth={2.3} aria-hidden="true" />Xoá mốc tháng {name(here.key)}</button> : <button type="button" data-main="" data-once="" onClick={() => apply([snapshotChange(month, nw)], `Đã lưu mốc tháng ${Number(month.slice(5))}.`, true)}>{snaps.some(s => s.month === month) ? 'Cập nhật mốc' : 'Lưu mốc'} tháng {Number(month.slice(5))}</button>}<button type="button" onClick={() => onBlank()}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Tài sản</button></div>
    </PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-parts"><div className="wh-head"><h3 className="wh-title" id="wq-parts">Gồm những gì</h3></div>
      <ul className="wq-limits">{parts.map(p => <GoalRow key={p.key} picture={p.picture} tone={p.tone} title={p.title} value={<>{p.bad && !hidden && '−'}<Sum>{amount(p.sum)}</Sum></>} bad={p.bad} level={p.sum / Math.max(1, own, nw.debts)} detail={p.note} onOpen={p.onOpen} />)}</ul></section>
    <section className="wh-card" aria-labelledby="wq-assets"><div className="wh-head"><h3 className="wh-title" id="wq-assets">Tài sản tự ghi</h3><button type="button" className="wh-new" data-tone="mint" aria-label="Thêm tài sản" onClick={() => onBlank()}><Plus size={16} aria-hidden="true" />Thêm</button></div>
      {assets.length > 0 && <ul className="wq-rows">{assets.map(({ id, a }) => <li key={id}><button type="button" className="wq-row" onClick={() => onAsset({ id, name: a.name, kind: a.kind, amount: String(a.amount), note: a.note, error: '' })}><RowInside picture={ASSET_PICTURES[a.kind]} tone={ASSET_TONES[a.kind]} title={a.name} detail={a.note || ASSET_LABELS[a.kind]} value={<Sum>{amount(a.amount)}</Sum>} /></button></li>)}</ul>}
      {assets.length < 2 && <IdeaTiles label="Tài sản hay có" items={ASSET_IDEAS.filter(i => !assets.some(x => x.a.kind === i.kind))} onPick={i => onBlank(i.fill ?? i.title, ASSET_IDEAS.find(x => x.title === i.title)!.kind)} />}
      <p className="wq-note">Chỉ gồm những gì bạn ghi trong Ví. Giá trị là ước tính của bạn, không phải định giá.</p></section>
    <FreedomCard items={items} today={today} hidden={hidden} />
  </>;
}

/** Tiền gốc, giá trị hiện tại và ngày đáo hạn; giá do người dùng tự cập nhật. */
function InvestTab({ items, today, hidden, eye, done, apply }: TabProps) {
  const [inv, setInv] = useState<InvForm | null>(null), [value, setValue] = useState<ValueForm | null>(null), all = investViews(items, today), active = all.filter(v => v.inv.status === 'active'), closed = all.filter(v => v.inv.status === 'closed'), x = investExtras(items, today), moved = x.month.diff - active.filter(v => v.inv.startDate > x.month.start).reduce((n, v) => n + v.inv.principal, 0);
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), worth = active.reduce((n, v) => n + v.value, 0), base = active.reduce((n, v) => n + v.inv.principal, 0), gain = worth - base, big = amount(worth), sign = (n: number) => hidden ? '••••' : `${n > 0 ? '+' : n < 0 ? '−' : ''}${roundMoney(Math.abs(n))}`, due = active.filter(v => v.maturityIn !== null && v.maturityIn <= 7);
  const blank = (name = '', kind: Investment['kind'] = 'savings') => setInv({ id: null, name, kind, principal: '', startDate: today, note: '', maturityDate: '', interestRate: '', termMonths: '', error: '' }), price = (v: InvestView, close = false) => setValue({ id: v.id, name: v.inv.name, value: String(v.value), day: v.inv.closedDate ?? today, close, error: '' });
  const edit = (v: InvestView) => setInv({ id: v.id, name: v.inv.name, kind: v.inv.kind, principal: String(v.inv.principal), startDate: v.inv.startDate, note: v.inv.note, maturityDate: v.inv.maturityDate ?? '', interestRate: v.inv.interestRate != null ? String(v.inv.interestRate).replace('.', ',') : '', termMonths: v.inv.termMonths ? String(v.inv.termMonths) : '', error: '' });
  const readInv = (): Investment | null => {
    if (!inv) return null;
    const principal = amountOf(inv.principal), rate = inv.interestRate.trim() ? Number(inv.interestRate.replace(',', '.')) : null, term = inv.termMonths.trim() ? Number(inv.termMonths) : null;
    if (!inv.name.trim() || principal === null || !inv.startDate) { setInv({ ...inv, error: 'Ghi tên, số tiền gốc và ngày bắt đầu.' }); return null; }
    const before = inv.id ? all.find(v => v.id === inv.id)?.inv : undefined;
    return { name: inv.name.trim(), kind: inv.kind, principal, startDate: inv.startDate, note: inv.note.trim(), status: before?.status ?? 'active', closedValue: before?.closedValue ?? null, closedDate: before?.closedDate ?? null, maturityDate: inv.kind === 'savings' ? inv.maturityDate || null : null, interestRate: inv.kind === 'savings' && rate !== null && Number.isFinite(rate) ? rate : null, termMonths: inv.kind === 'savings' && term ? term : null };
  };
  const saveInv = () => { const data = readInv(); if (inv && data && apply([investChange(inv.id, data)], inv.id ? `Đã lưu ${data.name}.` : `Đã thêm ${data.name}.`, true)) setInv(null); };
  const reopen = () => { const v = closed.find(x => x.id === inv?.id); if (v && apply([investChange(v.id, { ...v.inv, status: 'active', closedValue: null, closedDate: null })], `Đã mở lại ${v.inv.name}.`, true)) setInv(null); };
  // Rút trước hạn hay bán lúc nào cũng được, mở từ bảng sửa; phần đang sửa dở được lưu trước.
  const shut = () => { const v = all.find(x => x.id === inv?.id), data = readInv(); if (!v || !data || !same(data, v.inv) && !apply([investChange(v.id, data)], 'Đã lưu.')) return; setInv(null); price(v, true); };
  const saveValue = () => {
    if (!value) return;
    const v = amountOf(value.value);
    if (v === null || !value.day) { setValue({ ...value, error: 'Ghi giá trị hiện tại.' }); return; }
    const row = all.find(r => r.id === value.id)!, changes = value.close ? [investChange(value.id, { ...row.inv, status: 'closed', closedValue: v, closedDate: value.day })] : [investValueChange(value.id, value.day, v)];
    if (apply(changes, value.close ? row.inv.status === 'closed' ? `Đã sửa số nhận về từ ${row.inv.name}.` : `Đã chốt ${row.inv.name}.` : `Đã cập nhật giá ${row.inv.name}.`, true)) setValue(null);
  };
  const detail = (v: InvestView) => v.inv.kind === 'savings' ? `${v.inv.interestRate != null ? `${percent(v.inv.interestRate)} mỗi năm` : 'Gửi tiết kiệm'}${v.inv.maturityDate ? `, đáo hạn ${dayMonth(v.inv.maturityDate)}/${v.inv.maturityDate.slice(2, 4)}` : ''}` : v.gain ? <><span data-late={v.gain < 0 ? '' : undefined} data-up={v.gain > 0 ? '' : undefined}>{v.gain > 0 ? 'Lãi' : 'Lỗ'} {percent(Math.abs(v.gainPct ?? 0))}</span>, giá ngày {dayMonth(v.updated)}</> : `Giá ngày ${dayMonth(v.updated)}`;
  return <>
    <PageHero hue="green" label="Các khoản đầu tư đang giữ" picture="goals" tag={<HeroTag Icon={TrendingUp}>Đầu tư</HeroTag>} lead={<>Giá trị hiện tại{eye}</>} value={big} size={sized(big)} sub={active.length ? gain ? <>{gain > 0 ? 'Đang lãi' : 'Đang lỗ'} <b>{amount(Math.abs(gain))}</b>{base > 0 && ` (${percent(Math.abs(gain) / base * 100)})`}</> : 'Bằng tiền gốc đã bỏ ra' : 'Sổ tiết kiệm, vàng, quỹ, chứng khoán'}>
      <HeroSplit label="Phần của từng loại" show={brief} parts={x.allocation.length ? x.allocation.map(a => ({ key: a.kind, label: INVEST_LABELS[a.kind as Investment['kind']], value: a.value, tone: INVEST_TONES[a.kind as Investment['kind']] })) : (['savings', 'gold', 'fund', 'stocks'] as const).map(k => ({ key: k, label: INVEST_LABELS[k], value: 0, tone: INVEST_TONES[k] }))} />
      <HeroStats items={[[brief(base), 'Tiền gốc'], [sign(gain), 'Lãi, lỗ', gain < 0], [sign(moved), 'Từ đầu tháng', moved < 0]]} />
      <div className="wq-do"><button type="button" data-main="" onClick={() => blank()}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Khoản đầu tư</button></div>
    </PageHero>
    {done}
    {x.stale[0] && <button type="button" className="wq-alert" data-tone="violet" onClick={() => { const v = active.find(a => a.id === x.stale[0]!.id); if (v) price(v); }}><Pic id="due" later /><span>{x.stale[0].name} đã {x.stale[0].days} ngày chưa cập nhật giá{x.stale.length > 1 && `, cùng ${x.stale.length - 1} khoản khác`}</span><ChevronRight size={19} aria-hidden="true" /></button>}
    {due.length > 0 && <section className="wh-card" aria-labelledby="wq-mature"><div className="wh-head"><h3 className="wh-title" id="wq-mature">Tới ngày đáo hạn</h3></div><ul className="wq-asks">{due.map(v => <li key={v.id}><div className="wq-row"><RowInside picture={INVEST_PICTURES[v.inv.kind]} tone={INVEST_TONES[v.inv.kind]} title={v.inv.name} detail={<span data-late="">{v.maturityIn! < 0 ? `Đã qua ${-v.maturityIn!} ngày` : v.maturityIn === 0 ? 'Đáo hạn hôm nay' : `Còn ${v.maturityIn} ngày`}</span>} value={<Sum>{amount(v.value)}</Sum>} /></div><div className="wq-do"><button type="button" onClick={() => price(v, true)}>Rút, chốt</button>{v.inv.termMonths && <button type="button" data-main="" onClick={() => { const c = renewSaving(v.id, v.inv); if (c) apply([c], `Đã gia hạn ${v.inv.name} thêm ${v.inv.termMonths} tháng.`, true); }}>Gửi thêm {v.inv.termMonths} tháng</button>}</div></li>)}</ul></section>}
    <section className="wh-card" aria-labelledby="wq-invests"><div className="wh-head"><h3 className="wh-title" id="wq-invests">Từng khoản</h3></div>
      {active.length > 0 && <ul className="wq-rows">{active.map(v => <li key={v.id} data-do={v.inv.kind === 'savings' ? undefined : ''}><button type="button" className="wq-row" onClick={() => edit(v)}><RowInside picture={INVEST_PICTURES[v.inv.kind]} tone={INVEST_TONES[v.inv.kind]} title={v.inv.name} detail={detail(v)} value={<Sum>{amount(v.value)}</Sum>} /></button>{v.inv.kind !== 'savings' && <NowButton Icon={RefreshCw} text="Giá mới" label={`Cập nhật giá ${v.inv.name}`} soft onClick={() => price(v)} />}</li>)}</ul>}
      {active.length < 2 && <IdeaTiles label="Khoản hay có" items={INVEST_IDEAS.filter(i => !active.some(v => v.inv.kind === i.kind)).slice(0, active.length ? 2 : 4)} onPick={i => blank(i.fill ?? i.title, INVEST_IDEAS.find(k => k.title === i.title)!.kind)} />}
      <p className="wq-note">{x.concentrated ? `${INVEST_LABELS[x.concentrated.kind as Investment['kind']]} đang chiếm ${percent(x.concentrated.pct)}, dồn vào một loại thì lên xuống cùng lúc. ` : ''}App không lấy giá thị trường và không gợi ý mua bán.</p></section>
    {closed.length > 0 && <section className="wh-card" aria-labelledby="wq-shut"><div className="wh-head"><h3 className="wh-title" id="wq-shut">Đã chốt</h3></div><ul className="wq-rows">{closed.map(v => <li key={v.id}><button type="button" className="wq-row" onClick={() => edit(v)}><RowInside picture={INVEST_PICTURES[v.inv.kind]} tone="gray" title={v.inv.name} detail={`Chốt ${v.inv.closedDate ? dayMonth(v.inv.closedDate) : ''}, ${v.gain < 0 ? 'lỗ' : 'lãi'} ${brief(Math.abs(v.gain))}`} value={<Sum>{amount(v.value)}</Sum>} soft /></button></li>)}</ul></section>}
    {inv && <InvestPanel form={inv} today={today} worth={all.find(v => v.id === inv.id)?.value} closed={closed.some(v => v.id === inv.id)} prices={all.find(v => v.id === inv.id)?.history} onShut={inv.id ? shut : undefined} onReopen={closed.some(v => v.id === inv.id) ? reopen : undefined} onDropPrice={day => { apply([{ id: investValueId(inv.id!, day), deleted: true }], `Đã xoá giá ghi ngày ${dayMonth(day)}.`, true); }} onChange={setInv} onSave={saveInv} onClose={() => setInv(null)} onDelete={inv.id ? () => { if (apply(deleteInvest(items, inv.id!), `Đã xoá ${inv.name}.`, true)) setInv(null); } : undefined} />}
    {value && (() => { const row = all.find(r => r.id === value.id); return row && <InvestValuePanel form={value} today={today} inv={row.inv} last={{ value: row.value, day: row.updated }} onChange={setValue} onSave={saveValue} onClose={() => setValue(null)} />; })()}
  </>;
}

/** Ước tính lương hưu từ sổ bảo hiểm xã hội và phần cần để dành thêm. */
function RetireTab({ items, today, hidden, eye, done, apply }: TabProps) {
  const [form, setForm] = useState<RetireForm | null>(null), profile = items.find(i => i.id === 'rt-profile')?.data as unknown as RetireProfile | undefined, saved = investViews(items, today).filter(v => v.inv.status === 'active').reduce((n, v) => n + v.value, 0), plan = profile ? retirementPlan(profile, today, saved) : null;
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), years = (n: number) => `${String(n).replace('.', ',')} năm`, start = () => setForm(profile ? { birthYear: String(profile.birthYear), gender: profile.gender, years: String(profile.yearsContributed).replace('.', ','), salary: String(profile.avgSalary), age: String(profile.retirementAge), desired: String(profile.desiredMonthly), still: profile.stillContributing, error: '' } : { birthYear: '', gender: 'male', years: '', salary: '', age: String(RETIRE_DEFAULT_AGE.male), desired: '', still: true, error: '' });
  const save = () => {
    if (!form) return;
    const birthYear = Number(form.birthYear), paid = Number(form.years.replace(',', '.')), age = Number(form.age), salary = amountOf(form.salary), desired = amountOf(form.desired);
    if (!(birthYear >= 1940 && birthYear <= 2015) || !(paid >= 0 && paid <= 50) || !(age >= 40 && age <= 75) || salary === null || desired === null) { setForm({ ...form, error: 'Kiểm tra năm sinh, số năm đã đóng, tuổi nghỉ hưu và hai số tiền.' }); return; }
    if (apply([retireChange({ birthYear, gender: form.gender, yearsContributed: paid, avgSalary: salary, retirementAge: age, desiredMonthly: desired, stillContributing: form.still })], 'Đã lưu hồ sơ hưu trí.')) setForm(null);
  };
  const panel = form && <RetirePanel form={form} today={today} saved={saved} onChange={setForm} onSave={save} onClose={() => setForm(null)} />, law = <p className="wq-note">Theo Luật Bảo hiểm xã hội 2024 cho người đóng bắt buộc: nữ 45% với 15 năm, mỗi năm thêm 2%; nam 40% với 15 năm, thêm 1% mỗi năm tới 20 năm rồi 2% mỗi năm; tối đa 75%. Lương hưu thật tính trên bình quân lương đóng cả quá trình có điều chỉnh trượt giá, nên con số ở đây chỉ để tham khảo.</p>;
  if (!plan || !profile) return <>
    <PageHero hue="green" label="Ước tính lương hưu" picture="home" tag={<HeroTag Icon={Sunset}>Hưu trí</HeroTag>} lead="Mỗi tháng về già có" value={<button type="button" className="wh-enter" onClick={start}>Ước tính thử<Plus aria-hidden="true" /></button>} sub="Tính từ số năm đã đóng bảo hiểm xã hội"><GhostLine ticks={['Nay', '40 tuổi', '50 tuổi', '60 tuổi']} /></PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-need"><div className="wh-head"><h3 className="wh-title" id="wq-need">Cần bốn con số</h3></div><ul className="wq-rows">{([['papers', 'sky', 'Số năm đã đóng', 'Xem trong ứng dụng VssID'], ['pay', 'yellow', 'Mức lương đóng bảo hiểm', 'Xem trên phiếu lương'], ['due', 'peach', 'Năm sinh và tuổi nghỉ', 'Nam 62, nữ 60 theo lộ trình'], ['market', 'mint', 'Mức chi muốn có', 'Mỗi tháng khi đã nghỉ']] as const).map(([picture, tone, title, text]) => <li key={title}><button type="button" className="wq-row" onClick={start}><RowInside picture={picture} tone={tone} title={title} detail={text} value="" /></button></li>)}</ul></section>
    {panel}
  </>;
  const big = plan.eligible ? amount(plan.pension) : 'Chưa đủ 15 năm';
  return <>
    <PageHero hue="green" label="Ước tính lương hưu" picture="home" bad={!plan.eligible} tag={<HeroTag Icon={Sunset} label="Sửa hồ sơ hưu trí" end={<Pencil size={14} strokeWidth={2.5} aria-hidden="true" />} onClick={start}>Nghỉ năm {plan.retireYear}</HeroTag>} lead={<>Lương hưu mỗi tháng{eye}</>} value={big} size={plan.eligible ? sized(big) : 's'} sub={plan.eligible ? <>Bằng <b>{percent(plan.rate)}</b> mức lương đóng bảo hiểm</> : 'Cần tối thiểu 15 năm đóng để có lương hưu hằng tháng'}>
      <Meter value={(plan.cover ?? 0) / 100} label={`Đủ ${plan.cover ?? 0}% mức chi mong muốn`} /><p className="wq-ends"><span>Đủ {plan.cover ?? 0}% mức chi</span><span>Muốn có {brief(profile.desiredMonthly)}</span></p>
      <HeroStats items={[[`${plan.age} tuổi`, 'Hiện tại'], [plan.reached ? 'Đã tới' : `${plan.yearsTo} năm`, 'Tới lúc nghỉ'], [years(plan.totalYears), 'Tổng năm đóng']]} />
    </PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-gap"><div className="wh-head"><h3 className="wh-title" id="wq-gap">{plan.gap > 0 ? 'Phần cần để dành thêm' : 'Lương hưu đủ mức chi'}</h3></div>
      {plan.gap > 0 ? <><p className="wq-figure"><b>{plan.perMonth ? amount(plan.perMonth) : amount(plan.remaining)}</b><span>{plan.perMonth ? 'mỗi tháng từ giờ' : 'còn thiếu'}</span></p><Meter value={plan.progress / 100} label={`Đã có ${plan.progress}% phần cần bù`} />
        <Facts rows={[{ label: 'Thiếu mỗi tháng khi nghỉ', value: amount(plan.gap) }, { label: 'Bù trong 20 năm sau hưu', value: amount(plan.gapTotal) }, { label: 'Đầu tư đang giữ', value: amount(plan.saved), good: plan.saved > 0 }, { label: 'Còn thiếu', value: amount(plan.remaining), total: true }]} /></> : <p className="wq-note">Vẫn nên giữ quỹ dự phòng cho sức khỏe và việc bất ngờ.</p>}{law}</section>
    {panel}
  </>;
}
