'use client';
// Ví · Phần trình bày của trang Kỳ này, ba phần: Các hũ (còn giữ bao nhiêu trong từng hũ), Cần trả (khoản dành theo ngày hạn) và Nhìn lại (đã dùng, ghi chú, tài liệu, kết thúc kỳ).
// Số liệu và mọi lệnh lưu nằm ở wallet-budget-workspace.tsx; ở đây chỉ đọc budgetCycleSummary và gọi lại `go`.
import { useState, type ReactNode } from 'react';
import { ArrowLeftRight, CalendarRange, History, Pencil, PiggyBank, Plus, ReceiptText, RefreshCw } from 'lucide-react';
import { CATEGORY_TONES, Pic } from './wallet-home-cards';
import { Agenda, HeroStats, HeroTag, Meter, PageHero, PageTabs, RowInside, Sum, WalletPage, WayRow, sized, type AgendaRow, type PageTone } from './wallet-page-kit';
import { GoalRow, HeroSplit, JAR_PICTURES, TextCopy, jarTone } from './wallet-page-parts';
import { JarLevel } from './wallet-ticket-parts';
import { WalletPeriodFiles } from './wallet-budget-extras';
import { BUDGET_ENVELOPES, billRemaining, budgetText } from '../lib/wallet-budget.mjs';
import { readAmount } from '../lib/everyday-math.mjs';
import { guessExpenseCategory, vnd } from '../lib/ledger';
import type { Finance, MoneyLine } from '../lib/everyday';
import type { BudgetCycleSummary, BudgetEnvelopeSummary, BudgetTone } from '../lib/wallet-budget-types';
import { linePicture } from '../lib/wallet-picture';
import { upperFirst } from '../lib/wallet-panel';
import { addDay, dayMonth, daysUntil, roundMoney } from '../lib/wallet-widget';

export type BudgetActions = { /** Mở bảng lập kế hoạch; `editing` là sửa kỳ đang chạy. */ plan: (editing?: boolean) => void; example: () => void; reconcile: () => void; jar: (id: string) => void; move: () => void; add: () => void; line: (line: MoneyLine, jar: string | null) => void; pay: (line: MoneyLine, jar: string | null) => void; legacy: (line: MoneyLine) => void; newLegacy: () => void; from: () => void; work: () => void; close: () => void; history: () => void; carry: () => void; keep: () => void; document: (id: string) => void };
type Props = { finance: Finance; summary: BudgetCycleSummary | null; today: string; hidden: boolean; eye: ReactNode; tips?: ReactNode; /** Lời báo lỗi hoặc hoàn tác của lần vừa lưu. */ note?: ReactNode; go: BudgetActions; notify: (text: string) => void };
const span = (from: string, to: string) => to ? `${dayMonth(from)} – ${dayMonth(to)}` : `Từ ${dayMonth(from)}`;
/** Sáu hũ mẫu, dùng khi chưa có kỳ nào. */
const JARS = BUDGET_ENVELOPES as readonly { key: string; name: string; tone: BudgetTone }[];
const HINTS: Record<string, string> = { emergency: 'Phòng khi có việc', required: 'Nhà, điện, nước', groceries: 'Đi chợ, nấu ăn', essentials: 'Đồ dùng hằng ngày', learning: 'Sách, khóa học', leisure: 'Đi chơi, cà phê' };

export function BudgetPages({ finance: f, summary: s, today, hidden, eye, tips, note, go, notify }: Props) {
  const [tab, setTab] = useState<'jars' | 'due' | 'review'>('jars'), amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n);
  if (!s) return <BudgetStart finance={f} today={today} amount={amount} eye={eye} tips={tips} note={note} go={go} />;
  const c = s.cycle, short = s.remaining !== null && s.remaining < 0, past = daysUntil(c.startDate, today), left = c.endDate ? daysUntil(today, c.endDate) : null;
  const when = `${span(c.startDate, c.endDate)}${left === null ? '' : left < 0 ? `, đã qua ${-left} ngày` : left === 0 ? ', hôm nay là ngày cuối' : `, còn ${left} ngày`}`;

  // Khoản cần trả của cả kỳ: khoản trong từng hũ và khoản chưa gán hũ.
  const rows = [...s.envelopes.flatMap(e => e.items.map(line => ({ line, jar: e as BudgetEnvelopeSummary | null }))), ...f.lines.filter(l => l.kind === 'reserve' && (!l.budget && !l.paid || l.budget?.cycleId === c.id && l.budget.envelopeId === null)).map(line => ({ line, jar: null }))];
  const open = rows.filter(r => !r.line.paid).sort((a, b) => (a.line.day || '9999').localeCompare(b.line.day || '9999')), paid = rows.filter(r => r.line.paid).sort((a, b) => b.line.day.localeCompare(a.line.day)), owed = (l: MoneyLine): number | null => l.kind === 'reserve' ? billRemaining(f, l) : readAmount(l.amount);
  const late = open.filter(r => r.line.day && r.line.day < today).length, soon = open.filter(r => r.line.day >= today && r.line.day <= addDay(today, 7)), blank = open.filter(r => !r.line.day).length, total = open.reduce((n, r) => n + (owed(r.line) ?? 0), 0), unknown = open.filter(r => owed(r.line) === null).length;
  const rowOf = ({ line, jar }: (typeof rows)[number]): AgendaRow => {
    const gap = line.day ? daysUntil(today, line.day) : null, n = line.paid ? readAmount(line.amount) : owed(line), part = !line.paid && line.kind === 'reserve' && n !== null && readAmount(line.amount) !== null && n < readAmount(line.amount)!;
    return { id: line.id, picture: linePicture({ title: line.title, income: false }), tone: jar ? jarTone(jar.tone) : CATEGORY_TONES[guessExpenseCategory(line.title)] as PageTone, title: upperFirst(line.title) || 'Khoản chưa đặt tên', soft: n === null, value: n === null ? 'Chưa có tiền' : <Sum>{amount(n)}</Sum>, onOpen: () => go.line(line, jar?.id ?? null),
      detail: line.paid ? `Đã trả, hũ ${jar?.name ?? 'chưa gán'}` : gap !== null && gap < 0 ? <span data-late="">Quá hạn {-gap} ngày</span> : part ? 'Còn lại sau khi trả bớt' : gap === 0 ? 'Hạn hôm nay' : jar ? `Hũ ${jar.name}` : 'Chưa gán hũ',
      now: !line.paid && line.kind === 'reserve' && gap !== null && gap <= 0 ? { text: 'Ghi trả', label: `Ghi đã trả ${line.title}`, onClick: () => go.pay(line, jar?.id ?? null) } : undefined };
  };
  const days = (list: typeof rows) => { const map = new Map<string, typeof rows>(); for (const r of list) map.set(r.line.day, [...(map.get(r.line.day) ?? []), r]); return [...map].map(([day, items]) => ({ day, late: !!day && day < today && !items[0]!.line.paid, rows: items.map(rowOf) })); };

  const big = amount(tab === 'due' ? total : tab === 'review' ? s.used : Math.abs(s.remaining ?? s.balance ?? 0)), tag = <HeroTag Icon={CalendarRange} label={`${c.title}. Sửa kế hoạch`} end={<Pencil size={14} strokeWidth={2.5} aria-hidden="true" />} onClick={() => go.plan(true)}>{c.title}</HeroTag>;
  const why = s.needsReview ? 'Có hũ cần xem lại phần đã dùng' : s.unknown ? `${s.unknown} phần chưa có số tiền` : 'Tiền đã thay đổi, đối chiếu để tính lại', spent = s.planned ? s.used / s.planned : 0, pace = s.days ? Math.max(0, Math.min(1, (past + 1) / s.days)) : null;
  const stateOf = (e: BudgetEnvelopeSummary): [text: string, bad?: boolean] => e.needsReview ? ['Cần xem lại', true] : e.overspent || e.overcommitted ? [`Vượt ${brief(e.floor - (e.plannedVnd ?? 0))}`, true] : e.plannedVnd === null ? ['Chưa đặt mức'] : e.unknownItems ? [`${e.unknownItems} khoản thiếu tiền`] : [`trên ${brief(e.plannedVnd)}`];

  return <WalletPage name="budget">
    <PageTabs label="Phần của trang Kỳ này" value={tab} onPick={setTab} items={[{ id: 'jars', label: 'Các hũ', Icon: PiggyBank }, { id: 'due', label: 'Cần trả', Icon: ReceiptText, badge: late }, { id: 'review', label: 'Nhìn lại', Icon: History }]} />
    {tab === 'jars' && <>
      <PageHero hue="yellow" label="Tiền của kỳ này" picture="planner" tag={tag} bad={short} size={sized(big)} lead={<>{s.remaining === null ? 'Tiền đang có' : short ? 'Còn thiếu' : 'Còn chưa phân'}{eye}</>} value={s.balance === null ? <button type="button" className="wh-enter" onClick={go.reconcile}>Nhập số dư<Plus aria-hidden="true" /></button> : big} sub={s.remaining === null ? why : when}>
        <HeroSplit label="Phần dành cho từng hũ" legend={false} show={brief} parts={s.envelopes.map(e => ({ key: e.id, label: e.name, value: e.plannedVnd ?? 0, tone: jarTone(e.tone) }))} />
        <HeroStats items={s.remaining === null ? [[brief(s.planned), 'Dành cả kỳ'], [brief(s.keep), 'Cần giữ tiếp'], [brief(s.used), 'Đã dùng']] : [[brief(s.balance ?? 0), 'Đang có'], [brief(s.keep), 'Cần giữ tiếp'], [brief(s.used), 'Đã dùng']]} />
        <div className="wq-do"><button type="button" data-main="" onClick={go.reconcile}><RefreshCw size={17} strokeWidth={2.5} aria-hidden="true" />Đối chiếu tiền</button><button type="button" onClick={go.add}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Khoản cần trả</button></div>
      </PageHero>
      {note}
      {f.budget?.draft && <button type="button" className="wq-alert" data-tone="violet" onClick={() => go.plan(true)}><Pic id="notes" later /><span>Còn bản đang chỉnh dở, tiếp tục từ bước {f.budget.draft.step + 1}</span></button>}
      <section className="wh-card" aria-labelledby="wq-shelf">
        <div className="wh-head"><h3 className="wh-title" id="wq-shelf">Còn trong từng hũ</h3><button type="button" className="wh-new" onClick={go.move}><ArrowLeftRight size={15} strokeWidth={2.4} aria-hidden="true" />Chuyển</button></div>
        <ul className="wq-shelf">{s.envelopes.map(e => { const [text, bad] = stateOf(e); return <li key={e.id} data-tone={jarTone(e.tone)}><button type="button" aria-label={`Hũ ${e.name}: ${e.keep === null ? 'chưa đặt mức' : `còn giữ ${amount(e.keep)}`}`} onClick={() => go.jar(e.id)}><JarLevel item={e} level={e.plannedVnd ? (e.keep ?? 0) / e.plannedVnd : 0} /><b>{e.name}</b><strong data-words={e.keep === null ? '' : undefined}>{e.keep === null ? 'Đặt mức' : brief(e.keep)}</strong><small data-bad={bad || undefined}>{text}</small></button></li>; })}</ul>
        <p className="wq-note">Chạm vào hũ để xem các khoản bên trong, ghi phần đã dùng hoặc đổi mức.</p>
      </section>
      <section className="wh-card wq-tips" aria-labelledby="wq-next"><div className="wh-head"><h3 className="wh-title" id="wq-next">Làm tiếp</h3></div><ul>
        <li><WayRow picture="boxes" tone="peach" title="Lấy khoản có sẵn trong app" text="Tiền nhà, đi chợ, món định mua" onClick={go.from} /></li>
        <li><WayRow picture="week" tone="sky" title="Đặt lịch đối chiếu" text="Tạo việc nhắc xem lại tiền của kỳ" onClick={go.work} /></li></ul></section>
    </>}

    {tab === 'due' && <>
      <PageHero hue="yellow" label="Khoản cần trả trong kỳ" picture="bill" tag={tag} size={sized(big)} lead={<>Còn phải trả{eye}</>} value={big} sub={!open.length ? 'Không còn khoản nào chờ trả' : soon.length ? <span className="wq-one">Gần nhất: {upperFirst(soon[0]!.line.title)}, {soon[0]!.line.day === today ? 'hôm nay' : dayMonth(soon[0]!.line.day)}</span> : unknown ? `Chưa cộng ${unknown} khoản thiếu số tiền` : when}>
        <HeroStats items={[[`${open.length} khoản`, 'Đang chờ'], [`${late} khoản`, 'Quá hạn', late > 0], [`${soon.length} khoản`, 'Bảy ngày tới']]} />
        <div className="wq-do"><button type="button" data-main="" onClick={go.add}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Khoản cần trả</button><button type="button" onClick={go.from}>Lấy có sẵn</button></div>
      </PageHero>
      {note}
      <section className="wh-card" aria-labelledby="wq-open"><div className="wh-head"><h3 className="wh-title" id="wq-open">Theo ngày hạn{open.length > 0 && <small>{open.length} khoản</small>}</h3></div>
        <Agenda label="Khoản cần trả" today={today} withMonth days={open.length ? days(open) : [{ day: today, rows: [], ask: <><span>Chưa có khoản nào chờ trả</span><button type="button" onClick={go.add}>Thêm khoản</button></> }]} />
        {blank > 0 && <p className="wq-note">{blank} khoản chưa có hạn. Chạm vào khoản để chọn ngày.</p>}</section>
      {paid.length > 0 && <section className="wh-card" aria-labelledby="wq-paid"><div className="wh-head"><h3 className="wh-title" id="wq-paid">Đã trả<small>{paid.length} khoản</small></h3></div><Agenda label="Khoản đã trả" today={today} withMonth days={days(paid)} /></section>}
    </>}

    {tab === 'review' && <>
      <PageHero hue="lilac" label="Nhìn lại kỳ này" picture="notes" tag={tag} size={sized(big)} lead={<>Đã dùng trong kỳ{eye}</>} value={big} sub={s.planned ? <>trên kế hoạch <b>{amount(s.planned)}</b></> : 'Kế hoạch chưa có số tiền'}>
        <Meter value={spent} mark={pace} label={`Đã dùng ${Math.round(spent * 100)}% kế hoạch`} />
        <p className="wq-ends"><span>Đã dùng {Math.round(spent * 100)}%</span><span>{s.days ? `Ngày ${Math.max(1, Math.min(s.days, past + 1))} trên ${s.days}` : 'Chưa chọn ngày cuối'}</span></p>
        <HeroStats items={[[brief(s.keep), 'Cần giữ tiếp'], [brief(Math.round(s.used / Math.max(1, past + 1))), 'Mỗi ngày đã dùng'], [`${c.transfers.length} lần`, 'Chuyển hũ']]} />
      </PageHero>
      {note}
      <section className="wh-card" aria-labelledby="wq-used"><div className="wh-head"><h3 className="wh-title" id="wq-used">Dùng theo hũ</h3></div>
        <ul className="wq-limits">{s.envelopes.map(e => { const level = e.plannedVnd ? e.used / e.plannedVnd : e.used ? 1.01 : 0; return <GoalRow key={e.id} picture={JAR_PICTURES[e.key] ?? 'savings'} tone={jarTone(e.tone)} title={e.name} value={<Sum>{amount(e.used)}</Sum>} level={level} detail={e.plannedVnd === null ? 'Chưa đặt mức' : `trên ${amount(e.plannedVnd)}`} end={e.plannedVnd ? `${Math.round(level * 100)}%` : undefined} bad={e.overspent} onOpen={() => go.jar(e.id)} />; })}</ul></section>
      {c.transfers.length > 0 && <section className="wh-card" aria-labelledby="wq-moves"><div className="wh-head"><h3 className="wh-title" id="wq-moves">Đã chuyển giữa các hũ</h3></div>
        <ul className="wq-rows">{[...c.transfers].reverse().slice(0, 6).map(t => { const to = c.envelopes.find(e => e.id === t.destinationId); return <li key={t.id}><div className="wq-row"><RowInside picture={JAR_PICTURES[to?.key ?? ''] ?? 'savings'} tone={jarTone(to?.tone ?? '')} title={`Sang ${to?.name ?? 'hũ đã gỡ'}`} detail={`Từ ${t.sources.map(x => c.envelopes.find(e => e.id === x.id)?.name ?? 'hũ khác').join(', ')}`} value={<Sum>{amount(t.sources.reduce((n, x) => n + x.amountVnd, 0))}</Sum>} /></div></li>; })}</ul></section>}
      <WalletPeriodFiles key={c.id} cycle={c} notify={notify} onDocument={go.document} />
      <section className="wh-card" aria-labelledby="wq-copy"><div className="wh-head"><h3 className="wh-title" id="wq-copy">Bản kế hoạch dạng chữ</h3></div><TextCopy file={`ke-hoach-${c.id}`} text={budgetText(f, c)} notify={notify} /></section>
      <section className="wh-card wq-tips" aria-labelledby="wq-end"><div className="wh-head"><h3 className="wh-title" id="wq-end">Khép kỳ</h3></div><ul>
        <li><WayRow picture="goals" tone="violet" title="Kết thúc kỳ" text="Giữ lại số liệu rồi lập kỳ mới" onClick={go.close} /></li>
        {f.budget?.cycles.some(x => x.status === 'closed') && <li><WayRow picture="bill" tone="peach" title="Mang khoản chưa trả sang" text="Lấy từ các kỳ đã kết thúc" onClick={go.carry} /></li>}
        <li><WayRow picture="files" tone="sky" title="Các kỳ đã lưu" text="Xem lại kế hoạch và ghi chú cũ" onClick={go.history} /></li>
        <li><WayRow picture="album" tone="mint" title="Giữ kỳ này vào bộ sưu tập" text="Mở lại nhanh từ thư mục Thẻ" onClick={go.keep} /></li></ul></section>
    </>}
    {tab !== 'review' && tips}
  </WalletPage>;
}

/** Chưa có kỳ nào: cho thấy sáu hũ sẽ trông ra sao, khoản đang cần dành, và một nút để bắt đầu. */
function BudgetStart({ finance: f, today, amount, eye, tips, note, go }: Pick<Props, 'finance' | 'today' | 'eye' | 'tips' | 'note' | 'go'> & { amount: (n: number) => string }) {
  const lines = f.lines.filter(l => l.kind === 'reserve' && !l.paid && !l.budget).sort((a, b) => (a.day || '9999').localeCompare(b.day || '9999')), balance = readAmount(f.balance), held = lines.reduce((n, l) => n + (readAmount(l.amount) ?? 0), 0), free = balance === null ? null : balance - held, big = amount(Math.abs(free ?? 0)), saved = f.budget?.cycles.length ?? 0;
  const map = new Map<string, MoneyLine[]>(); for (const l of lines) map.set(l.day, [...(map.get(l.day) ?? []), l]);
  const rowOf = (l: MoneyLine): AgendaRow => { const n = readAmount(l.amount), gap = l.day ? daysUntil(today, l.day) : null; return { id: l.id, picture: linePicture({ title: l.title, income: false }), tone: CATEGORY_TONES[guessExpenseCategory(l.title)] as PageTone, title: upperFirst(l.title) || 'Khoản chưa đặt tên', detail: gap !== null && gap < 0 ? <span data-late="">Quá hạn {-gap} ngày</span> : 'Để dành, chưa vào hũ nào', value: n === null ? 'Chưa có tiền' : <Sum>{amount(n)}</Sum>, soft: n === null, onOpen: () => go.legacy(l) }; };
  return <WalletPage name="budget">
    <PageHero hue="yellow" label="Lập kế hoạch cho kỳ này" picture="planner" tag={<HeroTag Icon={PiggyBank}>Sáu hũ của kỳ</HeroTag>} lead={<>{free === null ? 'Tiền đang có' : free < 0 ? 'Còn thiếu' : held ? 'Sau phần để dành còn' : 'Tiền đang có'}{free !== null && eye}</>} bad={free !== null && free < 0} size={sized(big)}
      value={free === null ? <button type="button" className="wh-enter" onClick={() => go.plan()}>Nhập số tiền<Plus aria-hidden="true" /></button> : big} sub="Chia vào sáu hũ để biết phần nào được tiêu">
      <HeroSplit label="Sáu hũ gợi ý" legend={false} show={amount} parts={JARS.map(e => ({ key: e.key, label: e.name, value: 0, tone: jarTone(e.tone) }))} />
      <div className="wq-do"><button type="button" data-main="" onClick={() => go.plan()}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />{f.budget?.draft ? 'Tiếp tục bản nháp' : 'Lập kế hoạch'}</button><button type="button" onClick={go.example}>Xem ví dụ</button></div>
    </PageHero>
    {note}
    <section className="wh-card" aria-labelledby="wq-shelf"><div className="wh-head"><h3 className="wh-title" id="wq-shelf">Sáu hũ gợi ý</h3></div>
      <ul className="wq-shelf">{JARS.map((e, i) => <li key={e.key} data-tone={jarTone(e.tone)}><button type="button" aria-label={`Hũ ${e.name}: ${HINTS[e.key]}. Lập kế hoạch`} onClick={() => go.plan()}><JarLevel item={e} level={[.72, .86, .6, .5, .42, .55][i]!} /><b>{e.name}</b><small data-wrap="">{HINTS[e.key]}</small></button></li>)}</ul>
      <p className="wq-note">Tên hũ và mức tiền đều do bạn đặt, bỏ trống hũ nào cũng được.</p></section>
    <section className="wh-card" aria-labelledby="wq-held"><div className="wh-head"><h3 className="wh-title" id="wq-held">Khoản đang để dành{lines.length > 0 && <small>{lines.length} khoản</small>}</h3><button type="button" className="wh-new" onClick={go.newLegacy}><Plus size={16} aria-hidden="true" />Thêm</button></div>
      <Agenda label="Khoản đang để dành" today={today} withMonth days={lines.length ? [...map].map(([day, items]) => ({ day, late: !!day && day < today, rows: items.map(rowOf) })) : [{ day: today, rows: [], ask: <><span>Tiền nhà, học phí, khám sức khỏe…</span><button type="button" onClick={go.newLegacy}>Để dành</button></> }]} /></section>
    {saved > 0 && <section className="wh-card wq-tips"><ul><li><WayRow picture="files" tone="sky" title="Các kỳ đã lưu" text={`${saved} kỳ, xem lại kế hoạch và ghi chú`} onClick={go.history} /></li></ul></section>}
    {tips}
  </WalletPage>;
}
