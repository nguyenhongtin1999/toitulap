'use client';
// Ví · Hai phần còn lại của trang Thu chi: Ngân sách (còn được chi bao nhiêu, tuần này, hạn mức từng mục, gợi ý tháng sau) và Phân tích (một ngày tốn bao nhiêu, tiền đi đâu,
// so với tháng trước, thứ nào hay tốn, trả bằng gì, cảm xúc lúc chi, chỗ rò tiền, thu nhập cả năm, tải báo cáo). Mọi con số tính từ sổ trên máy (lib/money-insights.ts).
import { useMemo, useState, type ReactNode } from 'react';
import { ChevronRight, CircleHelp, Plus, X } from 'lucide-react';
import { MonthBudgetPanel } from './ledger-panels';
import { METHODS, MOODS } from './ledger-entry';
import { CATEGORY_TONES, Pic } from './wallet-home-cards';
import { HeroStats, Meter, PageHero, RowInside, Slots, Sum, WayRow, sized, type PageTone } from './wallet-page-kit';
import { EXPENSE_CATEGORIES, type LifeChange, type LifeItem } from '../lib/life-spaces';
import { METHOD_LABELS, monthOf, shiftMonth, vnd, type Expense, type MonthSummary } from '../lib/ledger';
import {
  addDays, budgetProposal, dailyLivingView, daysInMonth, emotionReport, envelopes, incomeYear, methodReport, monthBudget, monthBudgetChange, monthBudgetView, monthCsv,
  moneyLeaks, pctText, periodCompare, proposalChanges, shortDay, weekdayOf, weekdaySpending, weeklyBudget, type Pace,
} from '../lib/money-insights';
import { lastDay } from '../lib/wallet-pages';
import { compactMoney, dayName, roundMoney, weekdayShort } from '../lib/wallet-widget';
import { CATEGORY_PICTURES, INCOME_PICTURES, wordPicture } from '../lib/wallet-picture';
import { downloadText } from '../lib/text-download.mjs';

type Category = Expense['category'];
type Apply = (changes: LifeChange[], message: string) => boolean;
type Shared = { items: readonly LifeItem[]; month: string; summary: MonthSummary; today: string; hidden: boolean; /** Nhãn đổi tháng và nút ẩn số tiền, dùng chung với phần Sổ. */ tag: ReactNode; eye: ReactNode };
const toneOf = (category: Category) => CATEGORY_TONES[category] as PageTone;
const monthNo = (month: string) => `tháng ${Number(month.slice(5, 7))}`;
/** Phần rất nhỏ vẫn là có chi, không ghi 0%. */
const part = (share: number) => share > 0 && share < .005 ? 'dưới 1%' : `${Math.round(share * 100)}%`;
const PACES: Record<Pace, string> = { over: 'Vượt phần của tuần', ahead: 'Chi hơi nhanh', onpace: 'Đúng nhịp', behind: 'Còn thong thả' };
/** Ba cách viết một số tiền: đủ, theo triệu, và thật ngắn (671K) cho lời phụ. */
const money = (hidden: boolean) => ({ amount: (n: number) => hidden ? '••••' : vnd(n), brief: (n: number) => hidden ? '••••' : roundMoney(n), tiny: (n: number) => hidden ? '••' : compactMoney(n).join('') || '0đ' });

/* ================================================================ Ngân sách */
export function LedgerBudgetTab({ items, month, summary, today, hidden, tag, eye, apply, onEditLimit }: Shared & { apply: Apply; onEditLimit: (category: Category, limit: number | null) => void }) {
  const current = month === monthOf(today), at = current ? today : lastDay(month), { amount, brief, tiny } = money(hidden);
  const plan = useMemo(() => monthBudgetView(items, at), [items, at]), week = useMemo(() => current ? weeklyBudget(items, today) : null, [current, items, today]), env = useMemo(() => envelopes(items, month), [items, month]);
  const proposal = useMemo(() => budgetProposal(items, today), [items, today]), average = Math.round(proposal.lines.reduce((n, l) => n + l.spent, 0) / 3);
  const [edit, setEdit] = useState<string | null>(null), [skip, setSkip] = useState<ReadonlySet<string>>(new Set());
  // Nút “Đặt” mở sẵn danh mục đang chi nhiều nhất mà chưa có hạn mức.
  const unlimited = summary.categories.find(c => !c.limit)?.category ?? EXPENSE_CATEGORIES.find(c => !summary.categories.some(x => x.category === c)) ?? 'Ăn uống';
  const chosen = proposal.ready.filter(l => !skip.has(l.category)), waiting = proposal.lines.filter(l => l.proposed === null).map(l => l.category);
  const text = plan ? amount(Math.abs(plan.remaining)) : '';

  // Tuần này: đủ bảy ngày từ thứ hai; ngày thuộc tháng khác vẫn hiện nhưng nhạt, vì phần của tuần chỉ tính trong tháng này.
  const monday = addDays(today, -weekdayOf(today)), sums = new Map<string, number>();
  for (const i of items) if (i.kind === 'expense' && i.day && i.day >= monday && i.day <= addDays(monday, 6)) sums.set(i.day, (sums.get(i.day) ?? 0) + (i.data.amount as number));
  const slots = Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map(day => ({ key: day, top: weekdayShort(day), name: String(Number(day.slice(8))), sum: sums.get(day) ?? 0, on: day === today, off: day > today || monthOf(day) !== month, label: `${dayName(day)}: ${sums.get(day) ? `đã chi ${amount(sums.get(day)!)}` : day > today ? 'chưa tới' : 'không chi'}` }));
  // Cả tháng sắp hết ngân sách thì phần của tuần cũng phải nhỏ theo: không nói tuần này còn nhiều hơn mức mỗi ngày của cả tháng cho phép.
  const total = week?.total ?? null, held = plan && week ? plan.perDay * week.daysLeft : 0, tight = !!total && held < total.remaining, weekLeft = total ? tight ? held : total.remaining : 0;
  const spentWeek = week ? week.spent : slots.reduce((n, d) => monthOf(d.key) === month ? n + d.sum : n, 0);
  const limited = summary.categories.filter(c => c.limit !== null).sort((a, b) => b.spent / b.limit! - a.spent / a.limit!), free = summary.categories.filter(c => c.limit === null), weekOf = (category: Category) => week?.categories.find(c => c.category === category);

  return <>
    <PageHero hue="yellow" label="Ngân sách tháng" tag={tag} picture="bill" bad={!!plan && plan.remaining < 0} size={sized(text)}
      lead={<>{!plan ? 'Mỗi tháng chi tối đa' : plan.remaining < 0 ? 'Đã vượt ngân sách' : current ? 'Còn được chi' : 'Cuối tháng còn dư'}{plan && eye}</>}
      value={plan ? text : <button type="button" className="wh-enter" onClick={() => setEdit('')}>Đặt số tiền<Plus aria-hidden="true" /></button>}
      sub={plan ? !current ? <>Ngân sách <b>{amount(plan.limit)}</b></> : plan.remaining > 0 ? <>Còn {plan.daysLeft} ngày, mỗi ngày <b>{amount(plan.perDay)}</b></> : 'Những ngày còn lại ưu tiên khoản thiết yếu' : average > 0 ? <>Ba tháng trước trung bình <b>{brief(average)}</b></> : 'App chia ra từng tuần, báo khi bạn chi nhanh'}>
      {plan ? <>
        <Meter value={plan.spent / plan.limit} mark={current ? Number(today.slice(8)) / daysInMonth(month) : null} label={`Đã dùng ${plan.pct}% ngân sách${current ? `, hôm nay là ngày ${Number(today.slice(8))} trong ${daysInMonth(month)} ngày` : ''}`} />
        <p className="wq-ends"><span>Đã chi <b>{brief(plan.spent)}</b></span><span>{current && 'Vạch: nhịp đều tới hôm nay'}</span><span>{plan.pct}%</span></p>
        <div className="wq-do"><button type="button" onClick={() => setEdit(String(plan.limit))}>Sửa ngân sách {brief(plan.limit)}</button></div>
      </> : <HeroStats items={[[brief(summary.spent), `Đã chi ${monthNo(month)}`], [amount(summary.dailyAverage), 'Mỗi ngày'], [`${env.list.length} mục`, 'Có hạn mức']]} />}
    </PageHero>

    {current && <section className="wh-card" aria-labelledby="wq-week">
      <div className="wh-head"><h3 className="wh-title" id="wq-week">Tuần này<small>{shortDay(monday)} đến {shortDay(addDays(monday, 6))}</small></h3>{total && <span className="wq-chip" data-pace={plan && plan.remaining <= 0 ? 'over' : tight && total.pace !== 'over' ? 'ahead' : total.pace}>{plan && plan.remaining <= 0 ? 'Hết ngân sách' : tight && total.pace !== 'over' ? 'Nên chi chậm lại' : PACES[total.pace]}</span>}</div>
      <p className="wq-figure" data-bad={!!total && weekLeft < 0 || undefined}><b><Sum>{amount(Math.abs(total ? weekLeft : spentWeek))}</Sum></b>{!total ? 'đã chi từ đầu tuần' : weekLeft < 0 ? 'vượt phần của tuần' : 'còn cho tuần này'}</p>
      <Slots label="Tiền chi từng ngày trong tuần" items={slots} hidden={hidden} />
      <p className="wq-note">{total ? tight ? `Tuần này đã chi ${amount(total.spent)}. Cả tháng ${plan!.remaining > 0 ? `chỉ còn ${amount(plan!.remaining)} cho ${plan!.daysLeft} ngày, nên mỗi ngày khoảng ${amount(plan!.perDay)}.` : 'đã hết ngân sách.'}` : `Phần của tuần là ${amount(total.allocation)}, đã chi ${amount(total.spent)}.${total.perDay ? ` Còn ${week!.daysLeft} ngày, khoảng ${amount(total.perDay)} mỗi ngày.` : ''}${week!.weekDays < 7 ? ` Tuần vắt qua hai tháng nên chỉ tính ${week!.weekDays} ngày của ${monthNo(month)}.` : ''}` : 'Đặt ngân sách tháng để biết tuần này còn được chi bao nhiêu.'}</p>
    </section>}

    <section className="wh-card" aria-labelledby="wq-limits">
      <div className="wh-head"><h3 className="wh-title" id="wq-limits">Hạn mức từng mục</h3><button type="button" className="wh-new" aria-label="Đặt hạn mức" onClick={() => onEditLimit(unlimited, null)}><Plus size={16} aria-hidden="true" />Đặt</button></div>
      {env.list.length > 0 && <p className="wq-note">Đã đặt {brief(env.funded)} cho {env.list.length} mục, còn {brief(env.left)}.</p>}
      <ul className="wq-limits">{limited.map(c => { const left = c.limit! - c.spent, w = weekOf(c.category); return <li key={c.category} data-tone={toneOf(c.category)}><button type="button" aria-label={`${c.category}: đã chi ${amount(c.spent)} trên hạn mức ${amount(c.limit!)}. Chạm để sửa`} onClick={() => onEditLimit(c.category, c.limit)}>
        <span className="wq-tile"><Pic id={CATEGORY_PICTURES[c.category]} later /></span><span className="wq-body"><span><b>{c.category}</b><strong data-bad={left < 0 || undefined}>{left < 0 ? 'Vượt ' : 'Còn '}<Sum>{amount(Math.abs(left))}</Sum></strong></span><Meter value={c.spent / c.limit!} low={c.spent >= c.limit! * .8} /><span><em>Đã chi {tiny(c.spent)} trong {tiny(c.limit!)}</em><em>{w && left > 0 && w.remaining < left ? w.remaining < 0 ? `tuần này quá ${tiny(-w.remaining)}` : `tuần này còn ${tiny(w.remaining)}` : `${Math.round(c.spent / c.limit! * 100)}%`}</em></span></span>
      </button></li>; })}
      {free.map(c => <li key={c.category} data-tone={toneOf(c.category)}><button type="button" aria-label={`${c.category}: đã chi ${amount(c.spent)}, chưa có hạn mức. Chạm để đặt`} onClick={() => onEditLimit(c.category, null)}>
        <span className="wq-tile"><Pic id={CATEGORY_PICTURES[c.category]} later /></span><span className="wq-body"><span><b>{c.category}</b><strong><Sum>{amount(c.spent)}</Sum></strong></span><span><em>{part(c.share)} số đã chi</em><em data-link="">Đặt hạn mức</em></span></span>
      </button></li>)}
      {!summary.categories.length && (['Ăn uống', 'Đi lại', 'Mua sắm'] as const).map(c => <li key={c} data-tone={toneOf(c)}><button type="button" onClick={() => onEditLimit(c, null)}><span className="wq-tile"><Pic id={CATEGORY_PICTURES[c]} later /></span><span className="wq-body"><span><b>{c}</b></span><span><em>Chưa có khoản chi</em><em data-link="">Đặt hạn mức</em></span></span></button></li>)}</ul>
      {limited.length > 0 && <p className="wq-note">Sang tháng mới, mỗi hạn mức tự đầy lại; phần dư không cộng dồn.</p>}
    </section>

    {current && <section className="wh-card" aria-labelledby="wq-next">
      <div className="wh-head"><h3 className="wh-title" id="wq-next">Gợi ý cho {monthNo(proposal.target)}</h3></div>
      {proposal.ready.length > 0 ? <>
        <p className="wq-note">Bằng mức chi trung bình {monthNo(proposal.months[0]!)} đến {monthNo(proposal.months[2]!)} của từng mục. Bỏ chọn mục bạn muốn giữ nguyên.</p>
        <ul className="wq-ticks">{proposal.ready.map(l => { const on = !skip.has(l.category); return <li key={l.category}><button type="button" role="checkbox" aria-checked={on} onClick={() => { const next = new Set(skip); if (on) next.add(l.category); else next.delete(l.category); setSkip(next); }}>
          <i aria-hidden="true" /><span className="wq-name">{l.category}<small>{l.current === null ? 'Chưa có hạn mức' : `Đang đặt ${amount(l.current)}`}</small></span><strong><Sum>{amount(l.proposed!)}</Sum>{!!l.diff && <small data-more="" data-up={l.diff > 0 || undefined}>{l.diff > 0 ? 'thêm' : 'bớt'} {brief(l.diff)}</small>}</strong></button></li>; })}</ul>
        <div className="wq-do"><button type="button" data-main="" data-once="" disabled={!chosen.length} onClick={() => { if (apply(proposalChanges(chosen), `Đã đặt hạn mức cho ${chosen.length} mục.`)) setSkip(new Set()); }}>{chosen.length ? `Đặt hạn mức cho ${chosen.length} mục` : 'Chọn ít nhất một mục'}</button></div>
      </> : <p className="wq-note">{proposal.lines.some(l => l.proposed !== null) ? 'Hạn mức đang đặt đã khớp với mức chi trung bình ba tháng trước.' : `Khi có chi tiêu ở ít nhất hai trong ba tháng trước, app gợi ý hạn mức cho từng mục ở đây.`}</p>}
      {proposal.ready.length > 0 && waiting.length > 0 && <p className="wq-note">Chưa đủ số liệu: {waiting.join(', ')}.</p>}
    </section>}

    {edit !== null && <MonthBudgetPanel start={edit} average={Math.ceil(average / 10_000) * 10_000} spent={summary.spent} today={today} onClose={() => setEdit(null)}
      onSave={limit => { if (apply([monthBudgetChange(limit)], `Ngân sách tháng: ${vnd(limit)}.`)) setEdit(null); }} onRemove={monthBudget(items) !== null ? () => { if (apply([monthBudgetChange(null)], 'Đã bỏ ngân sách tháng.')) setEdit(null); } : undefined} />}
  </>;
}

/* ================================================================ Phân tích */
/** Chênh lệch so với trước: tăng chi màu đỏ, giảm chi màu xanh, luôn kèm dấu nên không chỉ dựa vào màu. */
const Shift = ({ n, hidden }: { n: number; hidden: boolean }) => <span className="wq-shift" data-up={n > 0 || undefined}>{n > 0 ? '+' : n < 0 ? '−' : ''}{hidden ? '••••' : vnd(Math.abs(n))}</span>;

export function LedgerReportTab({ items, month, summary, today, hidden, tag, eye, onOpenTool, onCategory, notify }: Shared & { onOpenTool?: (tool: string) => void; /** Mở phần Sổ, chỉ hiện danh mục này. */ onCategory: (category: Category) => void; notify: (m: string) => void }) {
  const current = month === monthOf(today), at = current ? today : lastDay(month), { amount, brief } = money(hidden);
  const living = useMemo(() => dailyLivingView(items, month, today), [items, month, today]), compare = useMemo(() => periodCompare(items, at), [items, at]), weekday = useMemo(() => weekdaySpending(items, today), [items, today]);
  const methods = useMemo(() => methodReport(items, month, today), [items, month, today]), moods = useMemo(() => emotionReport(items, month), [items, month]), leaks = useMemo(() => moneyLeaks(items, today), [items, today]);
  const [year, setYear] = useState(today.slice(0, 4)), income = useMemo(() => incomeYear(items, year, today), [items, year, today]);
  const spent = summary.categories.filter(c => c.spent > 0), prev = shiftMonth(month, -1), text = amount(living?.daily ?? 0), widest = Math.max(1, compare.now, compare.before), range = (m: string, day: number) => `1 đến ${day}/${Number(m.slice(5))}`;
  const download = () => {
    try { downloadText(`toi-tu-lap-bao-cao-${month}.csv`, monthCsv(items, month, today), 'text/csv;charset=utf-8'); notify(`Đã tạo file báo cáo ${monthNo(month)}. Kiểm tra mục Tải xuống của trình duyệt.`); }
    catch { notify('Trình duyệt chưa cho tải file. Thử lại hoặc mở app bằng trình duyệt khác.'); }
  };

  return <>
    <PageHero hue="lilac" label="Một ngày của bạn" tag={tag} picture="shift" lead={<>Mỗi ngày tốn<span className="wq-wide">khoảng</span>{eye}</>} value={text} size={sized(text)}
      sub={!living ? `Ghi vài khoản chi trong ${monthNo(month)} để thấy một ngày của bạn tốn bao nhiêu` : living.prevDiff ? <>{living.prevDiff > 0 ? 'Nhiều hơn' : 'Ít hơn'} {monthNo(prev)} là <b>{amount(Math.abs(living.prevDiff))}</b></> : living.average3 !== null ? <>{living.months3} tháng trước trung bình <b>{amount(living.average3)}</b></> : `Tính từ ${summary.count} khoản đã ghi trong ${monthNo(month)}`}>
      <HeroStats items={[[amount(living?.fixedDaily ?? 0), 'Hóa đơn chia ra'], [amount(living?.flexibleDaily ?? 0), 'Chi khác'], [brief(living?.fixed ?? 0), 'Hóa đơn cả tháng']]} />
    </PageHero>

    <section className="wh-card" aria-labelledby="wq-where">
      <div className="wh-head"><h3 className="wh-title" id="wq-where">Tiền đi đâu</h3>{spent.length > 0 && <span className="wq-side">{brief(summary.spent)}</span>}</div>
      <div className="wh-bar" aria-hidden="true">{spent.length ? spent.map(c => <i key={c.category} data-tone={toneOf(c.category)} style={{ flexGrow: c.spent }} />) : (['Nhà ở', 'Ăn uống', 'Đi lại', 'Mua sắm'] as const).map(c => <i key={c} data-tone={toneOf(c)} data-idle="" style={{ flexGrow: 1 }} />)}</div>
      {spent.length ? <ul className="wq-once">{spent.map(c => <li key={c.category} data-tone={toneOf(c.category)}><button type="button" aria-label={`${c.category}: ${amount(c.spent)}, ${part(c.share)}. Xem các khoản`} onClick={() => onCategory(c.category)}><Pic id={CATEGORY_PICTURES[c.category]} later /><span><em><span>{c.category}</span><span>{part(c.share)}</span></em><b><Sum>{!hidden && c.spent >= 100_000_000 ? roundMoney(c.spent) : amount(c.spent)}</Sum></b></span></button></li>)}</ul>
        : <p className="wq-note">Chưa có khoản chi nào trong {monthNo(month)}.</p>}
      {spent.length > 0 && <p className="wq-note">Chạm một mục để xem từng khoản.</p>}
    </section>

    {(compare.now > 0 || compare.before > 0) && <section className="wh-card" aria-labelledby="wq-compare">
      <div className="wh-head"><h3 className="wh-title" id="wq-compare">So với {monthNo(compare.prev)}</h3>{compare.before > 0 && compare.diff !== 0 && <Shift n={compare.diff} hidden={hidden} />}</div>
      <ul className="wq-pairs"><li data-now=""><span>{range(month, Number(at.slice(8)))}</span><i aria-hidden="true"><u style={{ width: `${Math.max(1, compare.now / widest * 100)}%` }} /></i><b>{brief(compare.now)}</b></li><li><span>{range(compare.prev, compare.cutDay)}</span><i aria-hidden="true"><u style={{ width: `${Math.max(1, compare.before / widest * 100)}%` }} /></i><b>{brief(compare.before)}</b></li></ul>
      {compare.before > 0 && compare.categories.some(c => c.delta) && <ul className="wq-rows">{compare.categories.filter(c => c.delta).map(c => <li key={c.category} className="wq-row"><RowInside picture={CATEGORY_PICTURES[c.category]} tone={toneOf(c.category)} title={c.category} detail={`${amount(c.now)}, trước ${amount(c.prev)}`} value={<Shift n={c.delta} hidden={hidden} />} /></li>)}</ul>}
      {compare.note && !hidden && <p className="wq-note">{compare.note}</p>}
    </section>}

    <section className="wh-card" aria-labelledby="wq-weekday">
      <div className="wh-head"><h3 className="wh-title" id="wq-weekday">Thứ nào hay tốn</h3>{weekday.ready && weekday.top && <span className="wq-side">{weekday.top.label}</span>}</div>
      {weekday.ready ? <><Slots label="Chi trung bình theo thứ" hidden={hidden} items={weekday.days.map(d => ({ key: d.label, top: d.index < 6 ? `T${d.index + 2}` : 'CN', sum: d.average, on: weekday.top?.index === d.index, label: `${d.label}: trung bình ${amount(d.average)}, ${d.count} khoản trong ${d.occurrences} lần` }))} />
        {!hidden && <p className="wq-note">{weekday.note}</p>}<p className="wq-note">Trung bình mỗi lần thứ ấy đi qua, từ {shortDay(weekday.from)} tới hôm nay, không tính hóa đơn định kỳ.</p></>
        : <><Slots label="Bảy ngày trong tuần, chưa đủ số liệu" hidden={hidden} items={weekday.days.map(d => ({ key: d.label, top: d.index < 6 ? `T${d.index + 2}` : 'CN', sum: 0, off: true, label: d.label }))} /><p className="wq-note">Cần ít nhất 5 khoản chi trong ba tháng gần đây để thấy thứ nào hay tốn tiền.</p></>}
    </section>

    <section className="wh-card" aria-labelledby="wq-method">
      <div className="wh-head"><h3 className="wh-title" id="wq-method">Trả bằng gì</h3></div>
      {methods.rows.length ? <><ul className="wq-rows">{methods.rows.map(r => { const m = METHODS.find(x => x.id === r.key); return <li key={r.key} className="wq-row"><RowInside src={m?.picture} Icon={CircleHelp} tone={m?.tone ?? 'gray'} title={r.label} detail={`${r.count} khoản${r.prevTotal ? `, ${methods.samePeriod ? 'cùng kỳ' : monthNo(methods.prevMonth)} ${brief(r.prevTotal)}` : ''}`} value={<><Sum>{amount(r.total)}</Sum><small data-more="">{pctText(r.pct)}</small></>} /></li>; })}</ul>
        {methods.taggedPct < 100 && <p className="wq-note">Chọn “Trả bằng” khi ghi chi để phần này đầy đủ hơn.</p>}</>
        : <><ul className="wq-moods" aria-hidden="true">{METHODS.map(m => <li key={m.id} data-tone={m.tone}><img className="wh-pic" src={m.picture} alt="" decoding="async" />{METHOD_LABELS[m.id]}</li>)}</ul><p className="wq-note">Khi ghi chi, chọn “Trả bằng” để thấy tiền đi qua thẻ, ví điện tử hay tiền mặt.</p></>}
    </section>

    <section className="wh-card" aria-labelledby="wq-mood">
      <div className="wh-head"><h3 className="wh-title" id="wq-mood">Cảm xúc lúc chi</h3>{moods.now.taggedCount > 0 && <span className="wq-side">{moods.now.taggedCount} trên {moods.now.taggedCount + moods.now.untaggedCount} khoản</span>}</div>
      {moods.now.taggedCount ? <><ul className="wq-rows">{moods.now.list.map(e => { const m = MOODS.find(x => x.id === e.emotion)!; return <li key={e.emotion} className="wq-row"><RowInside Icon={m.Icon} tone={m.tone === 'late' ? 'peach' : m.tone} title={e.label} detail={`${e.count} khoản, trung bình ${brief(e.average)}`} value={<><Sum>{amount(e.total)}</Sum><small data-more="">{pctText(e.pct)}</small></>} /></li>; })}</ul>
        {!hidden && moods.notes.map(n => <p className="wq-note" key={n}>{n}</p>)}
        {!hidden && moods.three.negativeTotal > 0 && <p className="wq-note">Ba tháng gần đây, chi lúc tâm trạng xuống {vnd(moods.three.negativeTotal)}, {pctText(moods.three.negativePct)} số đã gắn cảm xúc.</p>}</>
        : <><ul className="wq-moods" aria-hidden="true">{MOODS.filter(m => ['vui', 'binh-thuong', 'buon', 'cang-thang'].includes(m.id)).map(m => <li key={m.id} data-tone={m.tone === 'late' ? 'peach' : m.tone}><m.Icon size={25} strokeWidth={2.2} />{m.label}</li>)}</ul><p className="wq-note">Khi ghi chi, chạm hình mặt cười cạnh ô ghi chú. Vài khoản là đủ thấy mình hay chi lúc nào.</p></>}
    </section>

    <section className="wh-card" aria-labelledby="wq-leak">
      <div className="wh-head"><h3 className="wh-title" id="wq-leak">Chỗ rò tiền</h3>{leaks.length > 0 && <span className="wq-side">{brief(leaks.reduce((n, l) => n + l.monthly, 0))} mỗi tháng</span>}</div>
      {leaks.length ? <ul className="wq-leaks">{leaks.map(l => <li key={l.key}><span className="wq-tile" data-tone={l.kind === 'repeat' ? 'yellow' : l.kind === 'bill' ? 'mint' : 'violet'}><Pic id={wordPicture(l.title) ?? (l.kind === 'repeat' ? 'wallet' : l.kind === 'bill' ? 'bill' : 'phone')} later /></span><div><b>{l.title.replace(/^“\p{Ll}/u, x => x.toLocaleUpperCase('vi'))}</b><p>{hidden ? `Khoảng •••• mỗi tháng.` : l.text}</p>{l.kind !== 'repeat' && onOpenTool && <button type="button" onClick={() => onOpenTool('recurring')}>Mở Hóa đơn & định kỳ<ChevronRight size={16} aria-hidden="true" /></button>}</div></li>)}</ul>
        : <ul className="wq-leaks"><li><span className="wq-tile" data-tone="mint"><Pic id="savings" later /></span><div><b>Chưa thấy chỗ nào</b><p>Không có dịch vụ sắp gia hạn mà lâu không dùng, khoản nhỏ lặp lại nhiều, hay hóa đơn tăng bất thường.</p></div></li></ul>}
    </section>

    <section className="wh-card" aria-labelledby="wq-income">
      <div className="wh-head"><h3 className="wh-title" id="wq-income">Thu nhập năm {year}</h3>{income.deltaPct !== null && <span className="wq-side">{income.deltaPct > 0 ? '+' : ''}{pctText(income.deltaPct)} so {income.running && 'cùng kỳ '}{income.prevYear}</span>}</div>
      {income.years.length > 1 && <div className="wq-picks" role="group" aria-label="Chọn năm">{income.years.map(y => <button type="button" key={y} aria-pressed={y === year} onClick={() => setYear(y)}>{y}</button>)}</div>}
      <p className="wq-figure"><b><Sum>{amount(income.total)}</Sum></b>{!income.total ? 'chưa ghi khoản thu nào' : income.running ? 'đã thu từ đầu năm' : 'đã thu cả năm'}</p>
      <div className="wq-year" role="img" aria-label={`Thu nhập từng tháng năm ${year}: ${income.months.filter(m => m.total).map(m => `tháng ${m.index} ${amount(m.total)}`).join(', ')}`}>{income.months.map(m => <span key={m.month} data-now={m.month === monthOf(today) || undefined}><i>{m.prev > 0 && <u data-prev="" style={{ height: `${Math.max(3, m.prev / income.max * 100)}%` }} />}<u style={{ height: `${m.total ? Math.max(4, m.total / income.max * 100) : 0}%` }} /></i><small>{m.index}</small></span>)}</div>
      {income.months.some(m => m.prev > 0) && <p className="wq-keys" aria-hidden="true"><span><i />{year}</span><span><i data-prev="" />{income.prevYear}</span></p>}
      {income.sources.length > 0 && <ul className="wq-rows">{income.sources.map(s => <li key={s.source} className="wq-row"><RowInside picture={INCOME_PICTURES[s.source]} tone="mint" title={s.source} detail={`${pctText(s.pct)} tổng thu`} value={<Sum>{amount(s.total)}</Sum>} /></li>)}</ul>}
      {/* Tháng đang chạy chưa trọn nên không tính vào trung bình, cao nhất, thấp nhất: nói rõ để khớp với cột của tháng ấy. */}
      {income.average > 0 && <p className="wq-note">{income.running ? 'Các tháng đã qua' : 'Tháng có thu'} trung bình {brief(income.average)}{income.best && income.worst && income.best.index !== income.worst.index && `, cao nhất tháng ${income.best.index} (${brief(income.best.total)}), thấp nhất tháng ${income.worst.index} (${brief(income.worst.total)})`}.{income.running && income.months[income.upto]!.total > 0 && ` Tháng ${income.upto + 1} chưa hết nên chưa tính.`}</p>}
    </section>

    <section className="wh-card wq-tips" aria-label="Tải báo cáo"><ul><li><WayRow picture="files" tone="sky" title={`Tải báo cáo ${monthNo(month)}`} text={summary.count ? `Tệp .csv có ${summary.count} khoản, mở bằng Excel hoặc Google Trang tính` : 'Có khoản đầu tiên là tải được'} onClick={() => summary.count ? download() : notify('Tháng này chưa có khoản nào để tải.')} /></li></ul></section>
  </>;
}

/** Nhắc nhẹ sau khi ghi mới một khoản lớn lúc tâm trạng xuống. */
export function EmotionNudge({ text, onOpenWish, onClose }: { text: string; onOpenWish?: () => void; onClose: () => void }) {
  return <section className="wq-alert" data-tone="violet" role="status"><Pic id="shift" later /><span>{text}{onOpenWish && <button type="button" onClick={onOpenWish}>Mở Danh sách chờ mua</button>}</span><button type="button" className="wq-close" aria-label="Đóng lời nhắc" onClick={onClose}><X size={17} /></button></section>;
}
