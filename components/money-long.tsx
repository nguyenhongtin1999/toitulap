'use client';
// Ví · Tiền dài hạn và Tết: tự do tài chính và lãi kép (hai phần của trang Tài sản), trang Thuế TNCN và Trung tâm Tết.
// Phép tính ở lib/money-long.ts; khung trang ở wallet-page-kit.tsx và wallet-page-parts.tsx.
import { useMemo, useState, type ReactNode } from 'react';
import { Check, Minus, PartyPopper, Pencil, Plus, Receipt, Sparkles } from 'lucide-react';
import type { PageProps } from './commitments-workspace';
import { BonusApplyPanel, BonusReceivePanel } from './ledger-panels';
import { LifeSyncCard } from './life-sync-card';
import { openEvent } from './sidejob-event';
import { useLifeSpace } from './use-life-space';
import { useMoneyChanges } from './use-money-changes';
import { Pic } from './wallet-home-cards';
import { Agenda, HeroAmount, HeroStats, HeroTag, Meter, MoneyLine, NowButton, PageHero, RowInside, Sum, WalletPage, sized, type AgendaRow, type PageTone } from './wallet-page-kit';
import { Facts, HeroDays, HeroLine, HeroSplit, IdeaTiles, SlideRow, Stepper, Ticks, type Idea } from './wallet-page-parts';
import { SyncTicket } from './wallet-shared-panels';
import { BONUS_KEYS, type EventBudget, type LifeItem, type SavingsJar } from '../lib/life-spaces';
import { debtViews } from '../lib/commitments';
import { dayKey } from '../lib/habits';
import { amountOf, vnd } from '../lib/ledger';
import { solarToLunar } from '../lib/lunar';
import { addDays, dayDiff, weekdayOf } from '../lib/money-insights';
import { EVENT_IDEAS, eventChange, eventItemChange, eventViews } from '../lib/money-more';
import {
  DEPENDENT_DEDUCTION, INSURANCE_CAP, SELF_DEDUCTION, TAX_PAPERS, TET_PREP, WEEKDAY_NAMES, applyBonusPart, bonusChange, bonusView, checklistOf, compound, currentSettlement,
  financialFreedom, incomeTax, insuranceOf, isoDate, monthsFromNow, receiveBonus, taxCheckId, tetEvent, tetGiftRows, tetInfo, tetPrepId, toggleCheck, unapplyBonusPart, unreceiveBonus,
} from '../lib/money-long';
import { usualSpending } from '../lib/wallet-pages';
import type { PictureId } from '../lib/wallet-picture';
import { dayMonth, roundMoney } from '../lib/wallet-widget';

const pct = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',') + '%';
/** Số đang tính thử ở Lãi kép và Thuế: không lưu vào máy, nhưng còn mở app thì sang trang khác rồi quay lại vẫn thấy đúng số vừa gõ. */
const trying = { compound: { principal: '10000000', monthly: '2000000', rate: 6, years: 10, goal: '' }, tax: { salary: '', people: 0, slip: '' } };
const keepTrying = (next: Partial<typeof trying>) => { Object.assign(trying, next); };

// ===================== Tài sản → Tài sản ròng: tự do tài chính =====================
export function FreedomCard({ items, today, hidden }: { items: readonly LifeItem[]; today: string; hidden: boolean }) {
  const fi = useMemo(() => usualSpending(items, today) && financialFreedom(items, today), [items, today]), brief = (n: number) => hidden ? '••••' : roundMoney(n);
  return <section className="wh-card" aria-labelledby="wq-freedom"><div className="wh-head"><h3 className="wh-title" id="wq-freedom">Mốc tự do tài chính</h3>{fi && <span className="wq-chip">{pct(fi.pct)}</span>}</div>
    {fi ? <><p className="wq-figure"><b>{brief(fi.target)}</b><span>bằng 25 năm chi phí sống</span></p><Meter value={Math.max(.01, fi.pct / 100)} label={`Đã đạt ${pct(fi.pct)}`} />
      <Facts rows={[{ label: 'Chi phí sống một ngày', value: hidden ? '••••' : vnd(fi.daily) }, { label: 'Tài sản ròng hiện có', value: brief(fi.net), bad: fi.net < 0 }, { label: 'Còn thiếu', value: brief(fi.remaining), total: true }]} />
      <p className="wq-note">{fi.reached ? 'Tài sản ròng đã vượt mốc này.' : fi.years !== null ? `Với mức để dành trung bình ${brief(fi.monthlySaving!)} mỗi tháng, cần khoảng ${String(fi.years).replace('.', ',')} năm, chưa tính lãi và lạm phát.` : 'Khi thu nhiều hơn chi đều đặn, app sẽ ước tính còn bao nhiêu năm.'} Tính từ chi tiêu {fi.basis}, chỉ để tham khảo.</p></>
      : <p className="wq-note">Ghi chi tiêu ở Thu chi vài tuần, app sẽ tính chi phí sống thật mỗi ngày và số tiền cần để sống được bằng tài sản.</p>}
  </section>;
}

// ===================== Tài sản → Lãi kép =====================
/** Kéo vài thanh để thấy tiền lớn lên theo từng năm; chỉ tính thử, không lưu. */
export function CompoundPanel({ today, hidden, eye }: { today: string; hidden: boolean; eye: ReactNode }) {
  const [typed, setTyped] = useState(trying.compound), { principal, monthly, rate, years, goal } = typed, set = (patch: Partial<typeof typed>) => { const next = { ...typed, ...patch }; keepTrying({ compound: next }); setTyped(next); }, [picked, setPicked] = useState<string | null>(null), [all, setAll] = useState(false);
  const first = amountOf(principal) ?? 0, each = amountOf(monthly) ?? 0, target = goal ? amountOf(goal) : null, c = useMemo(() => compound({ principal: first, monthly: each, ratePct: rate, years, goal: target }), [first, each, rate, years, target]);
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), at = picked ? c.rows.find(r => String(r.year) === picked) ?? null : c.rows.at(-1)!, now = at ?? { year: 0, balance: first, contributed: first, interest: 0 }, big = amount(now.balance), gap = Math.max(1, Math.ceil(years / 5));
  const points = [{ key: '0', value: first, tick: 'Nay' }, ...c.rows.map(r => ({ key: String(r.year), value: r.balance, tick: r.year === years ? `${years} năm` : r.year % gap === 0 && r.year <= years - gap * .7 ? String(r.year) : undefined }))], table = all ? c.rows : c.rows.slice(0, 5);
  return <>
    <PageHero hue="green" label="Mô phỏng lãi kép" picture="savings" tag={<HeroTag Icon={Sparkles}>Tính thử lãi kép</HeroTag>} lead={<>{now.year ? `Sau ${now.year} năm có` : 'Bắt đầu với'}{eye}</>} value={big} size={sized(big)} sub={first || each ? <>Trong đó tiền lãi <b>{brief(Math.max(0, now.interest))}</b></> : 'Nhập số tiền bên dưới để xem'}>
      <HeroLine label="Số tiền theo từng năm" points={points} picked={picked} now={points.length - 1} onPick={setPicked} hidden={hidden} spoken={key => { const r = c.rows.find(x => String(x.year) === key); return r ? `Sau ${r.year} năm: ${amount(r.balance)}, tiền lãi ${amount(r.interest)}` : `Hiện tại: ${amount(first)}`; }} />
      <HeroStats items={[[brief(now.contributed), 'Tiền góp'], [brief(Math.max(0, now.interest)), 'Tiền lãi'], [now.contributed ? `${String(Math.round(now.balance / now.contributed * 10) / 10).replace('.', ',')} lần` : '1 lần', 'So với góp']]} />
    </PageHero>
    <section className="wh-card" aria-labelledby="wq-setup"><div className="wh-head"><h3 className="wh-title" id="wq-setup">Đổi thử con số</h3></div>
      <MoneyLine label="Tiền ban đầu" value={principal} hidden={hidden} onChange={next => set({ principal: next })} /><MoneyLine label="Góp mỗi tháng" value={monthly} hidden={hidden} onChange={next => set({ monthly: next })} />
      <SlideRow label="Lãi suất mỗi năm" value={rate} min={0} max={20} step={.1} show={pct(rate)} onChange={next => set({ rate: next })} /><SlideRow label="Thời gian" value={years} min={1} max={40} step={1} show={`${years} năm`} onChange={n => { set({ years: n }); setPicked(null); }} />
      <MoneyLine label="Mốc muốn chạm" value={goal} hidden={hidden} onChange={next => set({ goal: next })} />
      <p className="wq-note">{target ? c.goalMonth === 0 ? 'Số tiền ban đầu đã đạt mốc.' : c.goalMonth !== null ? `Chạm mốc ${brief(target)} sau ${Math.floor(c.goalMonth / 12) ? `${Math.floor(c.goalMonth / 12)} năm ` : ''}${c.goalMonth % 12 ? `${c.goalMonth % 12} tháng` : ''}, khoảng tháng ${monthsFromNow(today, c.goalMonth)}.` : `Chưa chạm mốc ${brief(target)} trong ${years} năm. Thử góp thêm, kéo dài thời gian hoặc hạ mốc.` : 'Lãi nhập gốc hằng tháng, giả định lãi suất không đổi. Chỉ là phép tính minh hoạ, không lưu lại.'}</p></section>
    <section className="wh-card" aria-labelledby="wq-years"><div className="wh-head"><h3 className="wh-title" id="wq-years">Từng năm</h3></div>
      <table className="wq-table"><thead><tr><th scope="col">Năm</th><th scope="col">Đã góp</th><th scope="col">Tiền lãi</th><th scope="col">Có được</th></tr></thead><tbody>{table.map(r => <tr key={r.year} data-on={picked === String(r.year) || undefined}><th scope="row">{r.year}</th><td>{brief(r.contributed)}</td><td>{brief(Math.max(0, r.interest))}</td><td>{brief(r.balance)}</td></tr>)}</tbody></table>
      {c.rows.length > 5 && <button type="button" className="wq-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Thu gọn' : `Xem cả ${c.rows.length} năm`}</button>}</section>
  </>;
}

// ===================== Ví → Thuế TNCN =====================
const TIER_TONES: readonly PageTone[] = ['mint', 'lime', 'yellow', 'peach', 'pink'];
export function TaxWorkspace({ notify, hidden, eye, tips }: PageProps) {
  const { money: space, quiet } = useMoneyChanges(notify), today = dayKey(new Date()), items = space.items as readonly LifeItem[];
  const [typed, setTyped] = useState(trying.tax), { salary, people, slip } = typed, set = (patch: Partial<typeof typed>) => { const next = { ...typed, ...patch }; keepTrying({ tax: next }); setTyped(next); };
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), gross = amountOf(salary) ?? 0, t = incomeTax({ gross, dependents: people, insurance: slip ? amountOf(slip) ?? 0 : insuranceOf(gross) }), net = amount(Math.max(0, t.net)), capped = !hidden && !slip && gross > INSURANCE_CAP;
  const s = currentSettlement(today), checkId = taxCheckId(s.taxYear), papers = checklistOf(items, checkId), ready = TAX_PAPERS.filter(([k]) => papers.includes(k)).length, left = (n: number) => n < 0 ? 'Đã qua' : n === 0 ? 'Hôm nay' : `Còn ${n} ngày`;
  const deadline = (d: typeof s.self, days: number, title: string, picture: PictureId, tone: PageTone): AgendaRow => ({ id: title, picture, tone, title, detail: d.moved ? `Hạn gốc ${dayMonth(d.legal)} trùng ngày nghỉ` : 'Hạn nộp hồ sơ', value: left(days), soft: days < 0 });
  return <WalletPage name="tax">
    <PageHero hue="lilac" label="Ước tính thuế từ lương" picture="papers" tag={<HeroTag Icon={Receipt}>Thuế thu nhập</HeroTag>} lead={<>Lương trước thuế{gross > 0 && eye}</>} value={hidden && gross ? amount(gross) : <HeroAmount label="Lương trước thuế mỗi tháng" value={salary} onChange={next => set({ salary: next })} hint="Nhập lương" />}>
      <div className="wq-result"><p aria-live="polite"><span>Thực nhận mỗi tháng</span><b data-size={sized(net, 11, 13)}><Sum>{net}</Sum></b></p>
        <div className="wq-count" role="group" aria-label="Số người phụ thuộc"><button type="button" aria-label="Bớt một người phụ thuộc" disabled={people <= 0} onClick={() => set({ people: people - 1 })}><Minus size={19} strokeWidth={2.8} aria-hidden="true" /></button><b aria-live="polite">{people}<small>phụ thuộc</small></b><button type="button" aria-label="Thêm một người phụ thuộc" disabled={people >= 9} onClick={() => set({ people: people + 1 })}><Plus size={19} strokeWidth={2.8} aria-hidden="true" /></button></div></div>
      <HeroSplit label="Lương chia thành" show={brief} parts={[{ key: 'net', label: 'Thực nhận', value: Math.max(0, t.net), tone: 'mint' }, { key: 'ins', label: 'Bảo hiểm', value: t.insurance, tone: 'sky' }, { key: 'tax', label: 'Thuế', value: t.tax, tone: 'pink' }]} />
    </PageHero>
    <section className="wh-card" aria-labelledby="wq-how"><div className="wh-head"><h3 className="wh-title" id="wq-how">Tính thế nào</h3>{gross > 0 && <span className="wq-side">Thuế {brief(t.tax)}</span>}</div>
      <Facts rows={[{ label: 'Lương trước thuế', value: amount(gross) }, { label: slip ? 'Bảo hiểm theo phiếu lương' : capped ? 'Bảo hiểm, đã tới mức trần' : 'Bảo hiểm bắt buộc 10,5%', value: `${t.insurance ? '−' : ''}${amount(t.insurance)}` }, { label: 'Giảm trừ bản thân', value: `−${vnd(SELF_DEDUCTION)}` }, ...(people ? [{ label: `Giảm trừ ${people} người phụ thuộc`, value: `−${vnd(people * DEPENDENT_DEDUCTION)}` }] : []), { label: 'Phần phải tính thuế', value: brief(t.taxable), total: true }]} />
      <MoneyLine label="Bảo hiểm trên phiếu lương" value={slip} hidden={hidden} onChange={next => set({ slip: next })} />
      <p className="wq-note">{gross > 0 && !t.tax ? 'Với mức này bạn chưa phải nộp thuế. ' : gross > 0 ? `Cả năm nộp khoảng ${brief(t.taxYear)}, thực nhận ${brief(t.netYear)}, chưa gồm thưởng. ` : ''}{capped ? `Bảo hiểm xã hội và y tế chỉ tính trên ${roundMoney(INSURANCE_CAP)} đầu của lương. ` : ''}Để trống dòng bảo hiểm thì app tự tính. Số trên phiếu lương khác thì nhập vào.</p></section>
    <section className="wh-card" aria-labelledby="wq-tiers"><div className="wh-head"><h3 className="wh-title" id="wq-tiers">Thuế từng bậc</h3>{t.tax > 0 && !hidden && <span className="wq-side">Bằng {pct(t.effective)} lương</span>}</div>
      <ul className="wq-tiers">{t.rows.map((r, i) => <li key={r.step} data-tone={TIER_TONES[i]} data-off={!r.part || undefined}><b>{r.rate}%</b><span className="wq-body"><span><em>{r.to === Infinity ? `Phần trên ${roundMoney(r.from)}` : r.from ? `Từ ${roundMoney(r.from)} đến ${roundMoney(r.to)}` : `Đến ${roundMoney(r.to)}`}</em><strong>{amount(r.amount)}</strong></span><Meter value={r.part ? Math.max(.03, r.to === Infinity ? 1 : r.part / (r.to - r.from)) : 0} /></span></li>)}</ul></section>
    <section className="wh-card" aria-labelledby="wq-settle"><div className="wh-head"><h3 className="wh-title" id="wq-settle">Quyết toán năm {s.taxYear}</h3></div>
      <Agenda label="Hạn quyết toán thuế" today={today} withMonth days={[{ day: s.company.actual, rows: [deadline(s.company, s.companyDays, 'Công ty nộp thay', 'work', 'violet')] }, { day: s.self.actual, rows: [deadline(s.self, s.selfDays, 'Tự quyết toán', 'papers', 'sky')] }]} />
      <p className="wq-note">Chỉ nhận lương một nơi thì thường uỷ quyền cho nơi đó. Có thu nhập nhiều nơi hoặc muốn xin hoàn thuế thì tự quyết toán qua eTax Mobile hay Cổng dịch vụ công. Chưa chắc thì hỏi phòng nhân sự.</p></section>
    <section className="wh-card" aria-labelledby="wq-papers"><div className="wh-head"><h3 className="wh-title" id="wq-papers">Giấy tờ cần có</h3><span className="wq-side">{ready} trên {TAX_PAPERS.length}</span></div>
      <Ticks label="Giấy tờ quyết toán" items={TAX_PAPERS} done={papers} onToggle={key => quiet([toggleCheck(items, checkId, 'taxcheck', key)])} /></section>
    <p className="wq-note wq-foot">Theo Luật Thuế thu nhập cá nhân số 109/2025/QH15, Nghị quyết 110/2025/UBTVQH15 áp dụng từ kỳ tính thuế 2026 và Nghị định 252/2026/NĐ-CP. Đây là ước tính để tham khảo, hãy đối chiếu với cơ quan thuế trước khi nộp.</p>
    {tips}
    <LifeSyncCard Panel={SyncTicket} space={space} what="sổ tiền" stored="Danh sách giấy tờ quyết toán đã chuẩn bị cùng sổ tiền trong Ví. Số liệu ước tính thuế không được lưu." notify={notify} />
  </WalletPage>;
}

// ===================== Ví → Trung tâm Tết =====================
type BonusDialog = { kind: 'receive'; amount: string; day: string; error: string } | { kind: 'apply'; key: 'savings' | 'debt'; target: string; error: string };
type BonusKey = typeof BONUS_KEYS[number];
const PART_LOOKS: Record<BonusKey, readonly [PictureId, PageTone]> = { savings: ['savings', 'mint'], gifts: ['tet', 'pink'], debt: ['bank', 'sky'], spending: ['shopping', 'yellow'] };
const TET_LINES: readonly Idea[] = [{ title: 'Quà biếu', picture: 'gift', tone: 'pink', text: 'Đặt mức' }, { title: 'Lì xì', picture: 'tet', tone: 'peach', text: 'Đặt mức' }, { title: 'Đồ ăn Tết', picture: 'meal', tone: 'yellow', text: 'Đặt mức' }, { title: 'Về quê', picture: 'bus', tone: 'sky', text: 'Đặt mức' }];
const GIFT_STATES = { pending: 'Chưa mua', bought: 'Đã mua', given: 'Đã tặng' } as const;
const DAY_TOPS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
export function TetWorkspace({ notify, hidden, eye, tips, onOpen }: PageProps) {
  const { money: space, apply, quiet, done } = useMoneyChanges(notify), people = useLifeSpace('people'), today = dayKey(new Date()), items = space.items as readonly LifeItem[], tet = tetInfo(today)!;
  const [dialog, setDialog] = useState<BonusDialog | null>(null), [tune, setTune] = useState(false);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), b = bonusView(items, today, tet.lunarYear), { plan } = b, got = plan.received !== null, title = `Tết ${tet.name} ${tet.lunarYear}`;
  const prepId = tetPrepId(tet.lunarYear), prep = checklistOf(items, prepId), ready = TET_PREP.filter(([k]) => prep.includes(k)).length, ev = tetEvent(items, tet.lunarYear), budget = ev ? eventViews(items, today).find(e => e.id === ev.id) ?? null : null;
  const gifts = people.ready ? tetGiftRows(people.items, tet.lunarYear) : [], sent = gifts.filter(g => g.status !== 'pending').length, spentOn = gifts.reduce((n, g) => n + (g.actual ?? 0), 0), meant = gifts.reduce((n, g) => n + g.budget, 0);
  const jars = items.filter(i => i.kind === 'jar').map(i => ({ id: i.id, jar: i.data as unknown as SavingsJar })), debts = debtViews(items, today).filter(d => d.debt.kind === 'owe' && !d.done), applied = Object.keys(plan.applied).length;
  const setPlan = (patch: Partial<typeof plan>) => quiet([bonusChange(tet.lunarYear, { ...plan, ...patch })]), step = (key: BonusKey, d: number) => setPlan({ shares: { ...plan.shares, [key]: Math.max(0, Math.min(100, plan.shares[key] + d)) } });
  const createBudget = () => {
    const lines = EVENT_IDEAS.find(([n]) => n === 'Tết')?.[1] ?? [], e = eventChange(null, { name: `Tết ${tet.name}`, eventDate: tet.day, note: '', closed: false } as EventBudget);
    apply([e, ...lines.map((name, i) => eventItemChange(e.id, null, { name, planned: 0, sort: i })), ...(prep.includes('ngan-sach') ? [] : [toggleCheck(items, prepId, 'tetprep', 'ngan-sach')])], 'Đã tạo ngân sách Tết. Đặt số dự kiến cho từng mục nhé.', true);
  };
  const runApply = (key: BonusKey, target: string | null) => {
    const r = applyBonusPart(items, today, tet.lunarYear, key, target);
    if (!r.ok) { if (dialog) setDialog({ ...(dialog as Extract<BonusDialog, { kind: 'apply' }>), error: r.reason }); else notify(r.reason); return; }
    if (apply(r.changes, key === 'savings' ? `Đã cộng ${vnd(r.amount)} vào hũ.` : key === 'debt' ? `Đã ghi trả nợ ${vnd(r.amount)}.` : `Đã để riêng ${vnd(r.amount)}.`, true)) setDialog(null);
  };
  const unapply = (key: BonusKey) => { const label = b.parts.find(p => p.key === key)!.label, sum = plan.applied[key]?.amount ?? 0, r = unapplyBonusPart(items, today, tet.lunarYear, key); apply(r.changes, r.from ? `Đã bỏ phần ${label}, lấy lại ${vnd(sum)} khỏi ${r.from}.` : `Đã bỏ dấu phần ${label}.`, true); };
  const saveReceive = () => {
    if (dialog?.kind !== 'receive') return;
    const sum = amountOf(dialog.amount);
    if (!sum || !dialog.day) { setDialog({ ...dialog, error: 'Ghi số thưởng thật đã nhận và ngày nhận.' }); return; }
    const c = receiveBonus(tet.lunarYear, plan, sum, dialog.day);
    if (typeof c === 'string') { setDialog({ ...dialog, error: c }); return; }
    if (apply([c], `Đã chốt thưởng ${vnd(sum)}.`)) { setDialog(null); setTune(false); }
  };
  const undoReceive = () => { const c = unreceiveBonus(tet.lunarYear, plan); if (typeof c === 'string') notify(c); else apply([c], 'Đã bỏ chốt thưởng.'); };
  const start = (key: BonusKey) => { if (key !== 'savings' && key !== 'debt') { runApply(key, null); return; } const list = key === 'savings' ? jars : debts; setDialog({ kind: 'apply', key, target: list.length === 1 ? list[0]!.id : '', error: '' }); };
  /* Lịch nghỉ: có lịch chính thức thì theo lịch, chưa có thì từ giao thừa tới mùng 4. */
  const first = tet.official?.from ?? tet.eve, last = tet.official?.to ?? addDays(tet.day, 3), off = Array.from({ length: dayDiff(first, last) + 1 }, (_, i) => addDays(first, i));
  const lunar = (day: string) => { const n = dayDiff(tet.day, day); return n < 0 ? `${solarToLunar(day).day} Tết` : `Mùng ${n + 1}`; }, tuning = !got || tune, over = b.shareTotal > 100;
  return <WalletPage name="tet">
    <PageHero hue="red" label={title} picture="tet" tag={<HeroTag Icon={PartyPopper}>{title}</HeroTag>} lead={<>{tet.during ? 'Đang trong Tết' : 'Còn'}{eye}</>} value={tet.during ? `Mùng ${1 - tet.days}` : `${tet.days} ngày`} sub={<>Mùng 1 là <b>{WEEKDAY_NAMES[tet.weekday]}, {dayMonth(tet.day)}/{tet.day.slice(0, 4)}</b></>}>
      <HeroDays label={tet.official ? 'Lịch nghỉ Tết' : 'Những ngày Tết'} days={off.map(day => ({ day, top: DAY_TOPS[weekdayOf(day)]!, foot: lunar(day), on: day === tet.day, now: day === today, spoken: `${WEEKDAY_NAMES[weekdayOf(day)]} ${dayMonth(day)}, ${lunar(day)}` }))} />
      <p className="wq-ends"><span>{tet.official ? `Nghỉ ${off.length} ngày liền` : 'Chưa có lịch nghỉ chính thức'}</span><span>{dayMonth(first)} đến {dayMonth(last)}</span></p>
      <HeroStats items={[[`${ready} trên ${TET_PREP.length}`, 'Việc đã xong'], [brief(budget?.spent ?? 0), 'Đã chi Tết'], [gifts.length ? `${sent} trên ${gifts.length}` : '0 món', 'Quà đã lo']]} />
    </PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-prep"><div className="wh-head"><h3 className="wh-title" id="wq-prep">Việc chuẩn bị</h3><span className="wq-side">{ready} trên {TET_PREP.length}</span></div>
      <Ticks label="Việc chuẩn bị Tết" items={TET_PREP} done={prep} onToggle={key => quiet([toggleCheck(items, prepId, 'tetprep', key)])} /></section>

    <section className="wh-card" aria-labelledby="wq-tetbudget"><div className="wh-head"><h3 className="wh-title" id="wq-tetbudget">Ngân sách Tết</h3>{budget && <button type="button" className="wh-new" onClick={() => { openEvent(budget.id); onOpen('event'); }}><Pencil size={15} aria-hidden="true" />Mở</button>}</div>
      {budget ? <><p className="wq-figure" data-bad={budget.planned > 0 && budget.left < 0 || undefined}><b>{amount(budget.planned ? Math.abs(budget.left) : budget.spent)}</b><span>{!budget.planned ? 'đã chi, chưa đặt mức' : budget.left < 0 ? `vượt mức ${brief(budget.planned)}` : `còn được chi trên ${brief(budget.planned)}`}</span></p>
        <Meter value={budget.planned ? budget.spent / budget.planned : 0} label={`Đã chi ${budget.planned ? Math.round(budget.spent / budget.planned * 100) : 0}% ngân sách Tết`} />
        <Facts rows={budget.rows.slice(0, 6).map(r => ({ label: r.item.name, value: r.item.planned ? <>{brief(r.spent)} <small>trên {brief(r.item.planned)}</small></> : brief(r.spent), bad: r.over }))} />
        {budget.loose > 0 && <p className="wq-note">Còn {amount(budget.loose)} chưa xếp vào mục nào.</p>}</>
        : <><IdeaTiles label="Mục hay có trong ngân sách Tết" items={TET_LINES} onPick={createBudget} /><p className="wq-note">Tạo một lần là có đủ các mục, bạn đặt mức cho từng mục rồi gắn khoản chi vào.</p><div className="wq-do"><button type="button" data-main="" onClick={createBudget}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Tạo ngân sách Tết</button></div></>}</section>

    <section className="wh-card" aria-labelledby="wq-bonus"><div className="wh-head"><h3 className="wh-title" id="wq-bonus">Thưởng Tết, lương tháng 13</h3>{got && applied < BONUS_KEYS.length && <button type="button" className="wh-new" aria-pressed={tune} onClick={() => setTune(!tune)}>{tune ? 'Xong' : 'Đổi tỷ lệ'}</button>}</div>
      <p className="wq-figure"><b>{amount(b.effective)}</b><span>{got ? `đã nhận ngày ${dayMonth(plan.receivedOn!)}` : 'dự kiến'}</span></p>
      {!got && <div className="wq-nudge"><span>Bằng <b>{String(plan.months).replace('.', ',')} tháng</b> lương</span><Stepper label="Số tháng lương thưởng" value={String(plan.months).replace('.', ',')} unit="tháng" less="Bớt 0,25 tháng" more="Thêm 0,25 tháng" onLess={plan.months > 0 ? () => setPlan({ months: Math.max(0, plan.months - .25) }) : null} onMore={plan.months < 5 ? () => setPlan({ months: Math.min(5, plan.months + .25) }) : null} /></div>}
      <div className="wq-light"><HeroSplit label="Thưởng chia thành" show={brief} legend={false} parts={b.parts.map(p => ({ key: p.key, label: p.label, value: p.share, tone: PART_LOOKS[p.key][1] }))} /></div>
      <ul className="wq-shares">{b.parts.map(p => <li key={p.key}><span className="wq-tile" data-tone={PART_LOOKS[p.key][1]}><Pic id={PART_LOOKS[p.key][0]} later /></span>
        <span className="wq-name">{p.label}<small>{amount(p.applied?.amount ?? p.amount)}{p.applied && (p.key === 'savings' ? ` vào ${p.applied.target}` : p.key === 'debt' ? ` trả ${p.applied.target}` : ' đã để riêng')}</small></span>
        {p.applied ? <button type="button" className="wq-tick" aria-label={`Đã xong ${p.label}, chạm để làm lại`} onClick={() => unapply(p.key)}><Check size={17} strokeWidth={3.2} aria-hidden="true" /></button> : tuning ? <Stepper small label={p.label} value={`${p.share}%`} less={`Bớt 5% ${p.label}`} more={`Thêm 5% ${p.label}`} onLess={p.share > 0 ? () => step(p.key, -5) : null} onMore={p.share < 100 ? () => step(p.key, 5) : null} />
          : p.amount > 0 && <NowButton text={p.key === 'savings' ? 'Vào hũ' : p.key === 'debt' ? 'Trả nợ' : 'Để riêng'} label={`${p.key === 'savings' ? 'Cộng vào hũ' : p.key === 'debt' ? 'Ghi trả nợ' : 'Đánh dấu đã để riêng'}: ${p.label}`} onClick={() => start(p.key)} />}</li>)}</ul>
      <p className="wq-note" data-bad={over || undefined}><span>{over ? `Đang chia ${b.shareTotal}%, quá 100%. Bớt một phần nhé.` : b.shareTotal < 100 ? `Còn ${b.unallocated}% chưa chia.` : got ? applied ? 'Mỗi phần làm một lần. Chọn nhầm thì chạm dấu tích để làm lại.' : 'Mỗi phần làm một lần, xong thì có dấu tích.' : b.salary ? `Theo lương trung bình ${amount(b.salary.average)} của ${b.salary.months} tháng gần nhất.` : 'Ghi một khoản thu nguồn “Lương” trong Thu chi để app ước tính, hoặc chốt số thật khi nhận.'}</span></p>
      {!got ? <div className="wq-do"><button type="button" data-main="" onClick={() => setDialog({ kind: 'receive', amount: b.expected ? String(b.expected) : '', day: today, error: '' })}><Check size={18} strokeWidth={3} aria-hidden="true" />Đã nhận thưởng</button></div> : !applied && <button type="button" className="wq-peek" onClick={undoReceive}>Bỏ chốt số đã nhận</button>}</section>

    <section className="wh-card" aria-labelledby="wq-gifts"><div className="wh-head"><h3 className="wh-title" id="wq-gifts">Quà Tết</h3>{gifts.length > 0 && <span className="wq-side">{sent} trên {gifts.length} món</span>}</div>
      {gifts.length ? <><ul className="wq-rows">{gifts.slice(0, 8).map(g => <li key={g.id}><div className="wq-row"><RowInside picture="gift" tone={g.status === 'pending' ? 'gray' : 'mint'} title={g.recipient} detail={g.idea || g.occasion} value={<><Sum>{amount(g.actual ?? g.budget)}</Sum><small data-more="">{GIFT_STATES[g.status]}</small></>} soft={g.status === 'pending'} /></div></li>)}</ul>
        <p className="wq-note">{spentOn ? `Đã chi ${brief(spentOn)}${meant ? ` trên dự kiến ${brief(meant)}` : ''}. ` : ''}{gifts.length > 8 ? `Còn ${gifts.length - 8} món nữa trong Sổ quà. ` : ''}Thêm và sửa quà ở Sổ quà, mục Mọi người.</p></>
        : <><div className="wq-blank"><RowInside picture="gift" tone="pink" title="Chưa có món quà nào" detail="Ghi ở Sổ quà, trong mục Mọi người" value="" /></div><p className="wq-note">Quà có dịp ghi chữ “Tết”, hoặc ngày tặng từ 1/12 tới 28/2, sẽ tự hiện ở đây kèm tiến độ.</p></>}</section>
    <p className="wq-note wq-foot">{tet.official ? `Cán bộ, công chức, viên chức nghỉ từ ${isoDate(tet.official.from)} đến ${isoDate(tet.official.to)}, theo ${tet.official.source}. Doanh nghiệp được chọn phương án riêng, hỏi công ty bạn.` : 'Lịch nghỉ Tết chính thức năm này chưa có trong app. Năm ngày trên thẻ là giao thừa và mùng 1 tới mùng 4.'}</p>
    {tips}
    <LifeSyncCard Panel={SyncTicket} space={space} what="sổ tiền" stored="Kế hoạch thưởng Tết và việc chuẩn bị Tết, cùng sổ tiền trong Ví." notify={notify} />
    {dialog?.kind === 'receive' && <BonusReceivePanel amount={dialog.amount} day={dialog.day} error={dialog.error} today={today} bonus={b} onClose={() => setDialog(null)} onChange={next => setDialog({ ...dialog, ...next, error: '' })} onSave={saveReceive} />}
    {dialog?.kind === 'apply' && <BonusApplyPanel part={b.parts.find(p => p.key === dialog.key)!} target={dialog.target} error={dialog.error} jars={jars} debts={debts} onClose={() => setDialog(null)} onPick={target => setDialog({ ...dialog, target, error: '' })} onSave={() => runApply(dialog.key, dialog.target)} />}
  </WalletPage>;
}
