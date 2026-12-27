'use client';
// Ví · Trang Dòng tiền: tới cuối kỳ còn bao nhiêu, ngày nào thấp nhất, từng khoản sắp thu, sắp chi theo ngày; khoản nào tới ngày thì có nút đánh dấu xong ngay tại hàng.
// Chỉ đọc `finance.lines` và số dư người dùng nhập; sửa, thêm và lưu do finance-workspace.tsx làm. Phép tính ở lib/wallet-pages.ts (cashPlan) và lib/everyday-math.mjs.
import { useState, type ReactNode } from 'react';
import { ArrowDownLeft, ArrowUpRight, CalendarDays, Pencil, Plus } from 'lucide-react';
import { CATEGORY_TONES } from './wallet-home-cards';
import { Agenda, HeroStats, HeroTag, PageHero, Sum, WalletPage, sized, type AgendaRow, type PageTone } from './wallet-page-kit';
import { GhostLine, HeroLine, IdeaTiles, type Idea } from './wallet-page-parts';
import type { Finance, MoneyLine } from '../lib/everyday';
import { cashProjection, readAmount } from '../lib/everyday-math.mjs';
import { guessExpenseCategory, vnd } from '../lib/ledger';
import { billRemaining, forecastLines, isBudgetBill } from '../lib/wallet-budget.mjs';
import { cashPlan, firstDays, settleLine } from '../lib/wallet-pages';
import { linePicture } from '../lib/wallet-picture';
import { upperFirst } from '../lib/wallet-panel';
import { addDay, dayMonth, dayName, daysUntil, roundMoney, weekdayShort } from '../lib/wallet-widget';

const DONE = { income: 'Đã thu', refund: 'Đã được hoàn', reserve: 'Đã trả', expense: 'Đã chi' } as const;
/** Khoản hay có mỗi tháng, để chạm thử khi lịch còn trống. */
const IDEAS: readonly (Idea & { kind: 'income' | 'expense' })[] = [{ title: 'Lương', picture: 'pay', tone: 'mint', kind: 'income' }, { title: 'Tiền nhà', picture: 'rent', tone: 'sky', kind: 'expense' }, { title: 'Tiền mạng', picture: 'wifi', tone: 'violet', kind: 'expense' }, { title: 'Học phí', picture: 'study', tone: 'yellow', kind: 'expense' }];
export function CashWorkspace({ finance: f, today, hidden, eye, done, tips, onBalance, onNew, onOpen, onSettle }: { finance: Finance; today: string; hidden: boolean; /** Lời báo vừa làm gì, có nút hoàn tác. */ done?: ReactNode; tips?: ReactNode; eye: ReactNode; onBalance: () => void; onNew: (kind: 'income' | 'expense', title?: string) => void; onOpen: (line: MoneyLine) => void; onSettle: (line: MoneyLine) => void }) {
  const [picked, setPicked] = useState<string | null>(null), [all, setAll] = useState(false);
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n);
  const balance = readAmount(f.balance), moves: { id: string; day: string; title: string; amount: number; balance: number }[] = cashProjection(f), plan = balance === null ? null : cashPlan(balance, moves, today, f.end);
  const day = picked && plan ? plan.days.find(d => d.day === picked) ?? null : null, value = day ? day.value : plan?.last ?? 0, text = amount(Math.abs(value)), incoming = moves.reduce((n, m) => n + Math.max(0, m.amount), 0), outgoing = moves.reduce((n, m) => n - Math.min(0, m.amount), 0);
  // Khoản thiếu ngày hoặc số tiền vẫn nằm trong danh sách, chỉ chưa được tính vào số dư dự tính.
  const sum = (l: MoneyLine): number | null => l.kind === 'reserve' ? billRemaining(f, l) : readAmount(l.amount), last = (l: MoneyLine) => l.day || '9999', open: MoneyLine[] = [...forecastLines(f)].sort((a, b) => last(a).localeCompare(last(b)) || a.id.localeCompare(b.id)), missing = open.filter(l => !l.day || sum(l) === null).length, counted = new Set(moves.map(m => m.id));
  const closed = f.lines.filter(l => l.paid && (l.kind !== 'reserve' || isBudgetBill(f, l))).sort((a, b) => b.day.localeCompare(a.day)), group = (lines: readonly MoneyLine[]) => { const days = new Map<string, MoneyLine[]>(); for (const l of lines) days.set(l.day, [...(days.get(l.day) ?? []), l]); return [...days].map(([d, rows]) => ({ day: d, rows })); };
  const past = group(closed), some = all ? past : firstDays(past, 4), more = closed.length - some.reduce((n, g) => n + g.rows.length, 0), late = open.filter(l => l.day && l.day < today).length;
  const rowOf = (l: MoneyLine): AgendaRow => {
    const income = l.kind === 'income' || l.kind === 'refund', left = l.day ? daysUntil(today, l.day) : null, n = l.paid ? readAmount(l.amount) : sum(l), ready = settleLine(l, today);
    return { id: l.id, picture: linePicture({ title: l.title, income: l.kind === 'income' }), tone: income ? 'mint' : CATEGORY_TONES[guessExpenseCategory(l.title)] as PageTone, title: upperFirst(l.title) || 'Khoản chưa đặt tên', income: income && n !== null, soft: n === null,
      detail: l.paid ? DONE[l.kind] : left === null ? 'Chưa có ngày' : left < 0 ? <span data-late="">{income ? 'Trễ' : 'Quá hạn'} {-left} ngày</span> : f.end && l.day > f.end ? 'Sau ngày tính đến' : left === 0 ? income ? 'Về hôm nay' : 'Hạn hôm nay' : left === 1 ? 'Ngày mai' : `Còn ${left} ngày`,
      value: n === null ? 'Chưa có tiền' : <Sum>{`${hidden ? '' : income ? '+' : '−'}${amount(n)}`}</Sum>, onOpen: () => onOpen(l), now: ready && left !== null && left <= 0 ? { text: income ? 'Đã nhận' : 'Đã chi', label: `${income ? 'Đã nhận' : 'Đã chi'} ${l.title || 'khoản này'}`, onClick: () => onSettle(ready) } : undefined };
  };
  const ends = new Map(plan?.days.map(d => [d.day, d.value]) ?? []), names = (d: string) => moves.filter(m => m.day === d || d === today && m.day < d).map(m => upperFirst(m.title) || 'Khoản chưa đặt tên'), said = (d: string) => { const list = names(d); return list.length ? list.slice(0, 2).join(', ') + (list.length > 2 ? ` và ${list.length - 2} khoản nữa` : '') : 'Không có khoản nào'; };
  // Chữ dưới chân đường: đầu, cuối và vài mốc cách đều.
  const days = plan?.days ?? [], step = Math.max(1, Math.ceil((days.length - 1) / 5)), points = days.map((d, i) => ({ key: d.day, value: d.value, tick: days.length <= 8 ? weekdayShort(d.day) : i === days.length - 1 || i % step === 0 && i <= days.length - 1 - step * .7 ? dayMonth(d.day) : undefined }));

  return <WalletPage name="cash">
    <PageHero hue="blue" label="Tiền còn theo lịch" picture="week" bad={value < 0} size={sized(text)} tag={<HeroTag Icon={CalendarDays} label="Sửa số dư và ngày tính đến" end={<Pencil size={14} strokeWidth={2.5} aria-hidden="true" />} onClick={onBalance}>{f.end ? `Tính đến ${dayMonth(f.end)}` : 'Chọn ngày cuối'}</HeroTag>}
      lead={!plan ? 'Đang có trong tay' : <>{day ? dayName(day.day) : f.end || !moves.length ? 'Dự tính' : 'Sau mọi khoản'} {value < 0 ? 'thiếu' : 'còn'}{eye}</>} value={plan ? text : <button type="button" className="wh-enter" onClick={onBalance}>Nhập số dư<Plus aria-hidden="true" /></button>}
      sub={!plan ? 'Có số dư mới biết từng ngày còn bao nhiêu' : day ? <span className="wq-one">{said(day.day)}</span> : plan.short ? <>Thiếu tiền từ <b>{dayName(plan.short.day)}</b></> : plan.low ? <>Thấp nhất <b>{brief(plan.low.value)}</b> vào {dayName(plan.low.day)}</> : plan.drop ? <>Giảm <b>{brief(plan.drop)}</b> so với số đang có</> : moves.length ? 'Không ngày nào xuống dưới số đang có' : 'Ghi khoản sắp thu, sắp chi để xem trước'}>
      {!plan && <GhostLine ticks={Array.from({ length: 7 }, (_, i) => i ? weekdayShort(addDay(today, i)) : 'Nay')} />}
      {plan && <HeroLine label="Số dư dự tính từng ngày" points={points} picked={picked} now={plan.low ? days.findIndex(d => d.day === plan.low!.day) : days.length - 1} onPick={setPicked} hidden={hidden} steps spoken={d => `${dayName(d)}: ${(ends.get(d) ?? 0) < 0 ? 'thiếu' : 'còn'} ${amount(Math.abs(ends.get(d) ?? 0))}. ${said(d)}`} />}
      <HeroStats items={[[balance === null ? 'Chưa nhập' : brief(balance), 'Đang có'], [brief(incoming), 'Sắp thu'], [brief(outgoing), 'Sắp chi']]} />
      <div className="wq-do"><button type="button" data-main="" onClick={() => onNew('expense')}><ArrowUpRight size={18} strokeWidth={2.6} aria-hidden="true" />Khoản sắp chi</button><button type="button" onClick={() => onNew('income')}><ArrowDownLeft size={18} strokeWidth={2.6} aria-hidden="true" />Khoản sắp thu</button></div>
    </PageHero>

    <section className="wh-card" aria-labelledby="wq-plan">
      <div className="wh-head"><h3 className="wh-title" id="wq-plan">Lịch thu và chi{open.length > 0 && <small>{open.length} khoản</small>}</h3>{late > 0 && <span className="wq-chip" data-pace="over">{late} khoản trễ</span>}</div>
      {done}
      <Agenda label="Các khoản sắp thu, sắp chi" today={today} withMonth days={open.length ? group(open).map(g => ({ day: g.day, late: !!g.day && g.day < today, rows: g.rows.map(rowOf), total: g.day >= today && ends.has(g.day) && g.rows.some(l => counted.has(l.id)) ? <>Cuối ngày {ends.get(g.day)! < 0 ? 'thiếu' : 'còn'} <b data-bad={ends.get(g.day)! < 0 || undefined}>{amount(Math.abs(ends.get(g.day)!))}</b></> : undefined }))
        : [{ day: today, rows: [], ask: <><span>Chưa có khoản nào sắp tới</span><button type="button" onClick={() => onNew('expense')}>Thêm khoản</button></> }]} />
      {open.length < 2 && <IdeaTiles label="Khoản hay có mỗi tháng" items={IDEAS.filter(i => !open.some(l => l.title.toLocaleLowerCase('vi').startsWith(i.title.toLocaleLowerCase('vi'))))} onPick={i => onNew(i.title === 'Lương' ? 'income' : 'expense', i.title)} />}
      {missing > 0 && <p className="wq-note">{missing} khoản thiếu ngày hoặc số tiền nên chưa tính vào số dư. Chạm vào khoản để thêm.</p>}
      {open.length > 0 && missing === 0 && <p className="wq-note">Chạm vào khoản để sửa hoặc đánh dấu đã xong. Khoản đã xong tự vào Thu chi.</p>}
    </section>

    {closed.length > 0 && <section className="wh-card" aria-labelledby="wq-closed">
      <div className="wh-head"><h3 className="wh-title" id="wq-closed">Đã xong<small>{closed.length} khoản</small></h3></div>
      <Agenda label="Các khoản đã thu, đã chi" today={today} withMonth days={some.map(g => ({ day: g.day, rows: g.rows.map(rowOf) }))} />
      {more > 0 && <button type="button" className="wq-more" onClick={() => setAll(true)}>Xem cả {closed.length} khoản</button>}
    </section>}
    {tips}
  </WalletPage>;
}
