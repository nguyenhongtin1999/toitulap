'use client';
// Ví · Trang Chi đã ghi: mọi khoản đã chi ở cả Ví gom về một chỗ, ghi ở đâu thì sửa ở đó. Hai phần: Tháng này và Tất cả.
// Chỉ đọc lib/money-book.ts (cùng con số với “Đã chi” ở Thu chi); chạm một khoản sẽ mở đúng nơi đã ghi khoản ấy.
import { useState, type ReactNode } from 'react';
import { CalendarDays, Layers, Plus, X } from 'lucide-react';
import { CATEGORY_TONES } from './wallet-home-cards';
import { Agenda, HeroStats, HeroTag, PageHero, PageTabs, Sum, WalletPage, sized, type AgendaRow, type PageTone } from './wallet-page-kit';
import { GoalRow, HeroCols, HeroSplit, JAR_PICTURES, jarTone } from './wallet-page-parts';
import type { Finance, MoneyLine } from '../lib/everyday';
import { vnd, type Expense } from '../lib/ledger';
import type { LifeItem } from '../lib/life-spaces';
import { spendingBook, walletLineCategory, walletLinePlace, type SpendingRow } from '../lib/money-book';
import { firstDays, recentMonths } from '../lib/wallet-pages';
import { linePicture } from '../lib/wallet-picture';
import { roundMoney } from '../lib/wallet-widget';

const PLACES: readonly { id: string; tone: PageTone }[] = [{ id: 'Thu chi', tone: 'yellow' }, { id: 'Kỳ này', tone: 'violet' }, { id: 'Dòng tiền', tone: 'peach' }, { id: 'Đi chợ', tone: 'mint' }];
const placeOf = (row: SpendingRow) => row.line ? walletLinePlace(row.line) : 'Thu chi';
/** Nhóm của một khoản trong phần Chi theo hũ: hũ của kỳ, khoản chưa gán hũ, hoặc khoản ghi ở Thu chi. */
const groupOf = (row: SpendingRow) => !row.line ? 'ledger' : row.line.budget?.envelopeId ? `${row.line.budget.cycleId}:${row.line.budget.envelopeId}` : 'unassigned';

export function SpentWorkspace({ finance: f, items, today, hidden, eye, tips, done, onOpenLine, onOpenEntry, onRecord }: { finance: Finance; items: readonly LifeItem[]; today: string; hidden: boolean; eye: ReactNode; tips?: ReactNode; /** Lời báo vừa sửa một khoản, có nút hoàn tác. */ done?: ReactNode; onOpenLine: (line: MoneyLine) => void; onOpenEntry: (id: string) => void; onRecord?: () => void }) {
  const [scope, setScope] = useState<'month' | 'all'>('month'), [only, setOnly] = useState<string | null>(null), [picked, setPicked] = useState<string | null>(null), [all, setAll] = useState(false);
  const book = spendingBook(f, items, today, scope), amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), month = `Tháng ${Number(today.slice(5, 7))}`, pick = (next: 'month' | 'all') => { setScope(next); setOnly(null); setPicked(null); setAll(false); };
  const categoryOf = new Map(items.map(i => [i.id, (i.data as Partial<Expense>).category])), sumOf = (rows: readonly SpendingRow[]) => rows.reduce((n, r) => n + (r.amount ?? 0), 0);
  const places = PLACES.map(p => ({ ...p, rows: book.rows.filter(r => placeOf(r) === p.id) })), used = places.filter(p => p.rows.length), months = recentMonths(book.rows, today, 6);
  const inMonth = picked ? book.rows.filter(r => r.day.startsWith(picked)) : book.rows, jars = book.groups as { id: string; name: string; tone: string; total: number; count: number; unknown: number; cycleTitle: string }[], jar = jars.find(g => g.id === only) ?? null, wanted = !only ? inMonth : inMonth.filter(r => (jar ? groupOf(r) : placeOf(r)) === only), shownTotal = picked ? sumOf(inMonth) : book.total, big = amount(shownTotal), known = inMonth.filter(r => r.amount !== null), top = known.reduce<SpendingRow | null>((a, r) => !a || r.amount! > a.amount! ? r : a, null);
  const groups = new Map<string, SpendingRow[]>(); for (const r of wanted) groups.set(r.day, [...(groups.get(r.day) ?? []), r]);
  const days = [...groups].map(([day, rows]) => ({ day, rows })), some = all ? days : firstDays(days, 8), more = wanted.length - some.reduce((n, g) => n + g.rows.length, 0);
  const rowOf = (r: SpendingRow): AgendaRow => {
    const category = r.line ? walletLineCategory(f, r.line) : categoryOf.get(r.id) ?? 'Khác', place = placeOf(r);
    return { id: r.id, picture: linePicture({ title: r.title, income: false, category }), tone: CATEGORY_TONES[category] as PageTone, title: r.title, detail: <>{used.length > 1 || place !== 'Thu chi' ? `Ghi ở ${place}` : r.detail || 'Ghi ở Thu chi'}{r.refunded > 0 && `, đã hoàn ${amount(r.refunded)}`}</>, value: r.amount === null ? 'Chưa có tiền' : <Sum>{amount(r.amount)}</Sum>, soft: r.amount === null, onOpen: () => r.line ? onOpenLine(r.line) : onOpenEntry(r.id) };
  };
  const most = Math.max(1, ...jars.map(g => g.total)), keyOf = new Map<string, string>(f.budget?.cycles.flatMap(c => c.envelopes.map(e => [`${c.id}:${e.id}`, e.key] as const)) ?? []), look = (id: string) => id === 'ledger' ? 'notes' as const : id === 'unassigned' ? 'boxes' as const : JAR_PICTURES[keyOf.get(id) ?? ''] ?? 'savings';

  return <WalletPage name="small">
    <PageTabs label="Phạm vi khoản chi" value={scope} onPick={pick} items={[{ id: 'month', label: 'Tháng này', Icon: CalendarDays }, { id: 'all', label: 'Tất cả', Icon: Layers }]} />
    <PageHero hue="blue" label="Tổng đã chi trong Ví" picture="cash" tag={<HeroTag Icon={scope === 'month' ? CalendarDays : Layers}>{scope === 'month' ? month : 'Từ trước tới nay'}</HeroTag>} lead={<>{picked ? `Tháng ${Number(picked.slice(5))} đã chi` : 'Đã chi cả Ví'}{eye}</>} value={big} size={sized(big)}
      sub={!book.count ? 'Mọi khoản chi ghi trong Ví sẽ gom về đây' : used.length > 1 && !picked ? <>Gom từ <b>{used.length} nơi</b> trong Ví</> : book.refunded > 0 && !picked ? <>Đã trừ <b>{amount(book.refunded)}</b> được hoàn</> : 'Cùng con số với Đã chi ở Thu chi'}>
      {scope === 'month' ? <HeroSplit label="Tiền chi theo nơi đã ghi" show={brief} parts={places.map(p => ({ key: p.id, label: p.id, value: sumOf(p.rows), tone: p.tone }))} />
        : <HeroCols label="Tiền chi sáu tháng gần đây" items={months.map(m => ({ key: m.month, label: `Th ${Number(m.month.slice(5))}`, sum: m.sum, spoken: `Tháng ${Number(m.month.slice(5))}: ${m.sum ? `đã chi ${amount(m.sum)}` : 'chưa ghi khoản nào'}` }))} picked={picked} onPick={key => { setPicked(key); setAll(false); }} hidden={hidden} />}
      <HeroStats items={[[`${inMonth.length} khoản`, 'Đã ghi'], [brief(top?.amount ?? 0), 'Lớn nhất'], [brief(Math.round(sumOf(known) / Math.max(1, known.length))), 'Mỗi khoản']]} />
    </PageHero>

    {scope === 'month' && jars.length > 0 && <section className="wh-card" aria-labelledby="wq-jars">
      <div className="wh-head"><h3 className="wh-title" id="wq-jars">Chi theo hũ</h3></div>
      <ul className="wq-limits">{jars.map(g => <GoalRow key={g.id} picture={look(g.id)} tone={g.id === 'ledger' ? 'yellow' : g.id === 'unassigned' ? 'gray' : jarTone(g.tone)} title={g.id === 'ledger' ? 'Ghi ở Thu chi' : g.name} value={<Sum>{amount(g.total)}</Sum>} level={g.total / most} detail={`${g.count} lần ghi${g.unknown ? `, ${g.unknown} lần chưa có tiền` : ''}`} label={`${g.name}: đã chi ${amount(g.total)}. Chạm để chỉ xem hũ này`} onOpen={() => { setOnly(only === g.id ? null : g.id); setAll(true); document.getElementById('wq-all')?.scrollIntoView({ block: 'center' }); }} />)}</ul>
    </section>}

    <section className="wh-card" aria-labelledby="wq-all">
      <div className="wh-head"><h3 className="wh-title" id="wq-all">{picked ? `Tháng ${Number(picked.slice(5))}` : jar ? jar.id === 'ledger' ? 'Ghi ở Thu chi' : jar.name : 'Từng khoản'}{wanted.length > 0 && <small>{wanted.length} khoản</small>}</h3>{picked || jar ? <button type="button" className="wh-new" data-plain="" onClick={() => { setPicked(null); setOnly(null); setAll(false); }}>Bỏ chọn<X size={15} aria-hidden="true" /></button> : onRecord && <button type="button" className="wh-new" data-tone="sky" onClick={onRecord}><Plus size={16} aria-hidden="true" />Ghi chi</button>}</div>
      {done}
      {used.length > 1 && !jar && <div className="wq-picks" role="group" aria-label="Lọc theo nơi ghi"><button type="button" aria-pressed={!only} onClick={() => setOnly(null)}>Tất cả</button>{used.map(p => <button type="button" key={p.id} aria-pressed={only === p.id} onClick={() => setOnly(only === p.id ? null : p.id)}>{p.id}<em>{p.rows.length}</em></button>)}</div>}
      <Agenda label="Các khoản đã chi" today={today} withMonth={scope === 'all'} days={wanted.length ? some.map(g => ({ day: g.day, rows: g.rows.map(rowOf), total: g.rows.length > 1 && g.day ? <>Cả ngày chi <b>{amount(sumOf(g.rows))}</b></> : undefined })) : [{ day: picked ? '' : today, rows: [], ask: <><span>{only || picked ? 'Không có khoản nào ở đây' : 'Chưa ghi khoản chi nào'}</span>{onRecord && !only && !picked && <button type="button" onClick={onRecord}>Ghi chi</button>}</> }]} />
      {more > 0 && <button type="button" className="wq-more" onClick={() => setAll(true)}>Xem cả {wanted.length} khoản</button>}
      {scope === 'month' && book.undated > 0 && <p className="wq-note wq-tail"><span>{book.undated} khoản chưa có ngày nên chưa tính vào tháng.</span><button type="button" onClick={() => pick('all')}>Xem</button></p>}
      {book.unknown > 0 && <p className="wq-note">{book.unknown} khoản chưa có số tiền nên chưa cộng vào tổng.</p>}
    </section>
    {tips}
  </WalletPage>;
}
