'use client';
// Ví · Trang Thu chi, ba phần: Sổ (tháng này đã chi bao nhiêu, ghi nhanh, các khoản xếp theo ngày), Ngân sách và Phân tích (ledger-insights.tsx).
// Khung và kiểu dáng dùng chung với Chia tiền và Quỹ ở wallet-page-kit.tsx. Biểu mẫu ghi khoản nằm ở Ví (ledger-entry.tsx): onEntry mở nó, onOpenRecord mở khoản ghi ở phần khác của Ví.
import { useMemo, useState, type ReactNode } from 'react';
import { BookHeart, ChartPie, ChevronRight, CircleCheck, CornerDownLeft, NotebookPen, Plus, Target, X } from 'lucide-react';
import { LimitPanel, TemplatePanel, type TemplateForm } from './ledger-panels';
import { LifeSyncCard } from './life-sync-card';
import { SyncTicket } from './wallet-shared-panels';
import { useQuickLog } from './use-quick-log';
import { useMoneyBook } from './use-money-book';
import { entryOf, newEntry, type LedgerEntry } from './ledger-entry';
import { CATEGORY_TONES, Pic } from './wallet-home-cards';
import { Agenda, DoneLine, HeroStats, HideButton, MonthBars, MonthTag, PageHero, PageTabs, Sum, WalletPage, sized, type AgendaRow, type Notify, type PageTone } from './wallet-page-kit';
import { inverseOf } from './use-money-changes';
import { amountOf, budgetChange, expenseChange, METHOD_LABELS, monthOf, monthRows, monthSummary, shiftMonth, templateChange, templatesOf, vnd, type Expense, type Income, type LedgerRow } from '../lib/ledger';
import { isWalletRecord, walletRecordLine } from '../lib/money-book';
import { periodCompare } from '../lib/money-insights';
import { filterDays, firstDays, lastDay, monthDays } from '../lib/wallet-pages';
import { frequentExpenses, upperFirst, type Frequent } from '../lib/wallet-panel';
import { compactMoney, dayName, roundMoney } from '../lib/wallet-widget';
import { CATEGORY_PICTURES, INCOME_PICTURES, linePicture, type PictureId } from '../lib/wallet-picture';
import { EXPENSE_CATEGORIES } from '../lib/life-spaces';
import { dayKey } from '../lib/habits';
import { EmotionNudge, LedgerBudgetTab, LedgerReportTab } from './ledger-insights';

type LedgerTab = 'book' | 'budget' | 'report';
// Cò or another screen can ask the ledger to open on one tab (same pattern as openSavingTab).
const opening: { tab: LedgerTab | null } = { tab: null };
export const openLedgerTab = (tab: LedgerTab) => { opening.tab = tab; };

// Khoản đọc từ phần khác của Ví nói rõ nơi đã ghi; chạm vào sẽ mở đúng khoản ở đó.
const placeOf = (row: LedgerRow) => isWalletRecord(row.id) ? `Ghi ở ${(row.data as { place?: string }).place}` : '';
/** Chưa có mẫu, chưa có khoản nào lặp lại: vài việc quen thuộc để chạm thử. Chỉ có tên, số tiền do người dùng nhập. */
const IDEAS: readonly { title: string; picture: PictureId; category: Expense['category'] }[] = [{ title: 'Cơm trưa', picture: 'meal', category: 'Ăn uống' }, { title: 'Đổ xăng', picture: 'fuel', category: 'Đi lại' }, { title: 'Đi chợ', picture: 'market', category: 'Ăn uống' }];

export function LedgerWorkspace({ notify, hidden, onToggleHidden, onEntry, onOpenRecord, nudge, onNudgeClose, onOpenWish, onOpenTool, tips }: { notify: Notify; hidden: boolean; onToggleHidden: () => void; onEntry: (entry: LedgerEntry) => void; onOpenRecord: (lineId: string) => void; nudge?: string | null; onNudgeClose?: () => void; onOpenWish?: () => void; onOpenTool?: (tool: string) => void; tips?: ReactNode }) {
  const money = useMoneyBook(), today = dayKey(new Date()), quick = useQuickLog(today);
  const [month, setMonth] = useState(monthOf(today)), [tab, setTab] = useState<LedgerTab>(() => { const t = opening.tab ?? 'book'; opening.tab = null; return t; });
  const [picked, setPicked] = useState<string | null>(null), [only, setOnly] = useState<string | null>(null), [all, setAll] = useState(false), [allOnce, setAllOnce] = useState(false);
  const [limitFor, setLimitFor] = useState<{ category: Expense['category']; value: string } | null>(null), [templateForm, setTemplateForm] = useState<TemplateForm | null>(null);
  const summary = useMemo(() => monthSummary(money.items, month, today), [money.items, month, today]), days = useMemo(() => monthRows(money.items, month), [money.items, month]), series = useMemo(() => monthDays(money.items, month), [money.items, month]);
  const templates = useMemo(() => templatesOf(money.items), [money.items]), often = useMemo(() => frequentExpenses(money.own, today, 40), [money.own, today]);
  const current = month === monthOf(today), compare = useMemo(() => current ? periodCompare(money.items, today) : null, [current, money.items, today]);
  const apply = (changes: Parameters<typeof money.apply>[0], message: string) => {
    const inverse = inverseOf(money.own, changes), r = money.apply(changes);
    if (r.ok) notify(message, () => { const back = money.apply(inverse); notify(back.ok ? 'Đã hoàn tác.' : back.reason); }); else notify(r.reason);
    return r.ok;
  };
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n);
  const go = (step: 1 | -1) => { setMonth(shiftMonth(month, step)); setPicked(null); setOnly(null); setAll(false); };
  const show = (next: LedgerTab) => { setTab(next); setPicked(null); };

  const edit = (row: LedgerRow) => { if (isWalletRecord(row.id)) onOpenRecord(walletRecordLine(row.id)); else onEntry(entryOf(row)); };
  // Xem lại tháng cũ thì khoản ghi thêm mặc định vào ngày cuối của tháng ấy, không rơi vào hôm nay.
  const add = (kind: LedgerEntry['kind']) => { if (!current) onEntry(newEntry(kind, lastDay(month))); else if (kind === 'expense') onEntry(newEntry('expense', today)); else onEntry(newEntry('income', today)); };
  /** Một chạm là ghi: mẫu tự tạo thì tăng số lần dùng; hoàn tác trả lại đúng như trước. */
  const tap = (f: Frequent) => {
    const mine = f.template ? templates.find(t => t.id === f.template) : undefined, change = expenseChange(null, today, { amount: f.amount, category: f.category, note: mine?.template.note || f.title, method: f.method, emotion: null });
    const result = money.apply(mine ? [change, templateChange(mine.id, { ...mine.template, uses: mine.template.uses + 1 })] : [change]);
    quick.setDone(result.ok ? { summary: `Đã ghi ${upperFirst(f.title)}, ${vnd(f.amount)}.`, undo: { space: 'money', changes: [{ id: change.id, deleted: true }, ...(mine ? [templateChange(mine.id, mine.template)] : [])] } } : { summary: result.reason, undo: null, error: true });
  };

  if (!money.ready || !quick.ready) return <p role="status">Đang mở sổ chi tiêu…</p>;

  const tabs = <PageTabs label="Phần của trang Thu chi" value={tab} onPick={show} items={[{ id: 'book', label: 'Sổ', Icon: NotebookPen }, { id: 'budget', label: 'Ngân sách', Icon: Target, badge: summary.overBudget }, { id: 'report', label: 'Phân tích', Icon: ChartPie }]} />;
  const tag = <MonthTag month={month} today={today} onMonth={go} />, eye = <HideButton hidden={hidden} onToggle={onToggleHidden} />;

  /* ---- Sổ */
  const before = compare ? compare.before : summary.lastMonthSpent, diff = compare ? compare.diff : summary.spent - summary.lastMonthSpent, past = `tháng ${Number(shiftMonth(month, -1).slice(5))}`;
  const chosen = picked ? days.find(g => g.day === picked) : undefined, chosenSpent = chosen?.spent ?? 0, chosenOut = chosen?.rows.filter(r => r.kind === 'expense') ?? [];
  const big = amount(picked ? chosenSpent : summary.spent), left = summary.income - summary.spent;
  const spoken = (day: string) => { const sum = series.find(d => d.day === day)?.sum ?? 0; return `${dayName(day)}: ${sum ? `đã chi ${amount(sum)}` : 'không chi khoản nào'}`; };
  const about = picked ? (chosenOut.length ? chosenOut.slice(0, 2).map(r => upperFirst(r.title)).join(', ') + (chosenOut.length > 2 ? ` và ${chosenOut.length - 2} khoản nữa` : '') : picked === today ? 'Hôm nay chưa ghi khoản chi nào' : 'Không ghi khoản chi nào')
    : before ? diff ? <>{diff < 0 ? 'Ít hơn' : 'Nhiều hơn'} {compare ? 'cùng kỳ ' : ''}{past} là <b>{hidden ? '••••' : Math.abs(diff) >= 1_000_000 ? roundMoney(diff) : vnd(Math.abs(diff))}</b></> : `Bằng đúng ${compare ? 'cùng kỳ ' : ''}${past}`
    : summary.count ? `${summary.count} khoản đã ghi trong ${summary.days} ngày` : current ? 'Ghi khoản đầu tiên để thấy tiền đi đâu' : 'Tháng này chưa ghi khoản nào';
  const over = summary.categories.filter(c => c.limit !== null && c.spent > c.limit).sort((a, b) => b.spent - b.limit! - (a.spent - a.limit!));

  // Lưới hai cột luôn kín: đủ cặp thì lối tạo mẫu nằm ở dòng dưới, lẻ một ô thì nó là ô cuối.
  const once: readonly Frequent[] = allOnce || often.length <= 5 ? often : often.slice(0, 5), known = new Set(often.map(f => f.title.toLocaleLowerCase('vi'))), ideas = IDEAS.filter(i => !known.has(i.title.toLocaleLowerCase('vi'))).slice(0, Math.max(0, 3 - once.length)), even = (once.length + ideas.length) % 2 === 0, manage = () => setTemplateForm({ name: '', amount: '', category: 'Đi lại', error: '' });
  const { shown } = quick, reading = shown && shown.kind !== 'unknown' ? shown : null, sure = reading?.kind === 'expense' ? reading.expense : null, gain = reading?.kind === 'income' ? reading.income : null;
  const readTone: PageTone | undefined = sure ? CATEGORY_TONES[sure.category] as PageTone : gain ? 'mint' : reading ? 'violet' : undefined;

  const rowOf = (row: LedgerRow): AgendaRow => {
    const income = row.kind === 'income', e = row.data as Expense, how = income ? '' : e.method ? METHOD_LABELS[e.method] : '';
    return { id: row.id, picture: income ? row.detail ? linePicture({ title: row.title, income: true }) : INCOME_PICTURES[(row.data as Income).source] : linePicture({ title: row.title, income: false, category: e.category }), tone: income ? 'mint' : CATEGORY_TONES[e.category] as PageTone,
      title: upperFirst(row.title), detail: [row.detail, how, placeOf(row)].filter(Boolean).map((t, i) => i ? t.toLocaleLowerCase('vi') : t).join(', '), value: <Sum>{`${hidden ? '' : income ? '+' : '−'}${amount(row.amount)}`}</Sum>, income, onOpen: () => edit(row) };
  };
  const total = days.reduce((n, g) => n + g.rows.length, 0), kinds = [...summary.categories.filter(c => c.spent > 0).map(c => c.category as string), ...(summary.income ? ['income'] : [])], count = (kind: string) => filterDays(days, { only: kind }).reduce((n, g) => n + g.rows.length, 0);
  const wanted = filterDays(days, picked ? { day: picked } : { only }), some = all || picked ? wanted : firstDays(wanted), held = wanted.reduce((n, g) => n + g.rows.length, 0), more = held - some.reduce((n, g) => n + g.rows.length, 0);
  const askToday = current && !only && (!picked || picked === today) && !days.some(g => g.day === today), askPicked = !!picked && !wanted.length && !askToday;
  const ask = (day: string) => ({ day, rows: [], ask: <><span>{day === today ? 'Hôm nay chưa ghi khoản nào' : 'Không có khoản nào'}</span><button type="button" onClick={() => day === today ? add('expense') : onEntry(newEntry('expense', day))}>Ghi chi</button></> });
  const agenda = [...(askToday ? [ask(today)] : []), ...(askPicked ? [ask(picked)] : []), ...some.map(g => ({ day: g.day, rows: g.rows.map(rowOf), total: g.rows.filter(r => r.kind === 'expense').length > 1 ? <>Cả ngày chi <b>{amount(g.spent)}</b></> : undefined }))];

  return <WalletPage name="ledger">
    {tabs}
    {tab === 'budget' && <LedgerBudgetTab items={money.items} month={month} summary={summary} today={today} hidden={hidden} tag={tag} eye={eye} apply={apply} onEditLimit={(category, limit) => setLimitFor({ category, value: limit ? String(limit) : '' })} />}
    {tab === 'report' && <LedgerReportTab items={money.items} month={month} summary={summary} today={today} hidden={hidden} tag={tag} eye={eye} notify={notify} onOpenTool={onOpenTool} onCategory={category => { setOnly(category); setAll(true); setTab('book'); }} />}
    {tab === 'book' && <>
      <PageHero hue="blue" label={`Tổng tháng ${Number(month.slice(5))}`} tag={tag} picture="notes" lead={<>{picked ? `${dayName(picked)} đã chi` : 'Đã chi'}{eye}</>} value={big} size={sized(big)} sub={picked ? <span className="wq-one">{about}</span> : about}>
        <MonthBars days={series} today={today} picked={picked} onPick={setPicked} hidden={hidden} spoken={spoken} />
        <HeroStats items={[[brief(summary.income), 'Đã thu'], summary.income ? [brief(Math.abs(left)), left < 0 ? 'Chi quá thu' : 'Thu trừ chi', left < 0] : [`${total} khoản`, 'Đã ghi'], [amount(summary.dailyAverage), 'Mỗi ngày']]} />
      </PageHero>

      {over.length > 0 && <button type="button" className="wq-alert" onClick={() => show('budget')}><Pic id={CATEGORY_PICTURES[over[0]!.category]} later /><span>{over[0]!.category} đã vượt hạn mức {amount(over[0]!.spent - over[0]!.limit!)}{over.length > 1 && `, cùng ${over.length - 1} mục khác`}</span><ChevronRight size={19} aria-hidden="true" /></button>}
      {nudge && <EmotionNudge text={nudge} onClose={() => onNudgeClose?.()} onOpenWish={onOpenWish ? () => { onNudgeClose?.(); onOpenWish(); } : undefined} />}

      <section className="wh-card" aria-labelledby="wq-quick">
        <div className="wh-head"><h3 className="wh-title" id="wq-quick">{current ? 'Ghi nhanh' : `Ghi thêm cho tháng ${Number(month.slice(5))}`}</h3><button type="button" className="wh-new" data-tone="sky" aria-label="Ghi khoản chi" onClick={() => add('expense')}><Plus size={16} aria-hidden="true" />Chi</button><button type="button" className="wh-new" data-tone="mint" aria-label="Ghi khoản thu" onClick={() => add('income')}><Plus size={16} aria-hidden="true" />Thu</button></div>
        {current && <>
          <form className="wq-type" onSubmit={event => { event.preventDefault(); quick.submit(); }}><input value={quick.text} maxLength={300} enterKeyHint="done" autoComplete="off" placeholder="chi 35k cơm trưa" aria-label="Ghi nhanh bằng một câu" onChange={event => quick.write(event.target.value)} /><button type="submit" disabled={!quick.text.trim()} aria-label="Ghi"><CornerDownLeft size={19} strokeWidth={2.4} aria-hidden="true" /></button></form>
          {shown && <div className="wq-read" data-tone={readTone} role="status">{reading ? <>
            <div className="wq-row"><span className="wq-tile">{sure ? <Pic id={linePicture({ title: sure.note, income: false, category: sure.category })} /> : gain ? <Pic id={linePicture({ title: gain.note, income: true })} /> : reading.kind === 'habit' ? <CircleCheck size={23} aria-hidden="true" /> : <BookHeart size={23} aria-hidden="true" />}</span>
              <span className="wq-name">{sure ? upperFirst(sure.note || sure.category) : gain ? upperFirst(gain.note || gain.source) : reading.kind === 'habit' ? reading.name : reading.kind === 'memory' ? reading.title : ''}<small>{sure ? `Vào ${sure.category}, hôm nay` : gain ? `Khoản thu, ${gain.source}` : reading.kind === 'habit' ? 'Điểm danh thói quen hôm nay' : 'Cất vào Ký ức & bài học'}</small></span>
              {(sure || gain) && <strong>{gain ? '+' : '−'}<Sum>{vnd((sure ?? gain)!.amount)}</Sum></strong>}</div>
            {sure && <div className="wq-picks" role="group" aria-label="Đổi danh mục">{[...EXPENSE_CATEGORIES].sort((a, b) => Number(b === quick.guess) - Number(a === quick.guess)).map(c => <button type="button" key={c} aria-pressed={sure.category === c} onClick={() => quick.setCategory(c)}>{c}</button>)}</div>}
          </> : <p>{shown.summary}</p>}</div>}
          {!shown && <ul className="wq-once" aria-label="Chạm là ghi ngay cho hôm nay">
            {once.map(f => <li key={f.key} data-tone={CATEGORY_TONES[f.category]}><button type="button" data-once="" aria-label={`Ghi ngay ${f.title}, ${vnd(f.amount)}`} onClick={() => tap(f)}><Pic id={linePicture({ title: f.title, income: false, category: f.category })} later /><span><em><span>{upperFirst(f.title)}</span></em><b><Sum>{hidden ? '••••' : f.amount >= 10_000_000 ? compactMoney(f.amount).join('') : vnd(f.amount)}</Sum></b></span></button></li>)}
            {ideas.map(i => <li key={i.title} data-tone={CATEGORY_TONES[i.category]}><button type="button" aria-label={`Ghi khoản chi ${i.title}`} onClick={() => onEntry({ ...newEntry('expense', today), category: i.category, note: i.title.toLocaleLowerCase('vi') })}><Pic id={i.picture} later /><span><em><span>{i.title}</span></em><b>Nhập tiền</b></span></button></li>)}
            {!even && <li data-tone="gray"><button type="button" onClick={manage}><Plus size={18} strokeWidth={2.6} aria-hidden="true" /><span><em><span>Mẫu riêng</span></em><b>{templates.length ? 'Thêm, sửa' : 'Tạo mẫu'}</b></span></button></li>}
          </ul>}
          {!shown && often.length > 5 && <button type="button" className="wq-more" aria-expanded={allOnce} onClick={() => setAllOnce(!allOnce)}>{allOnce ? 'Thu gọn' : `Xem cả ${often.length} khoản hay ghi`}</button>}
          {quick.done && <DoneLine key={quick.done.undo?.changes[0]?.id ?? quick.done.summary} text={quick.done.summary} bad={quick.done.error} notify={notify} onUndo={quick.done.undo ? quick.undo : undefined} />}
          {!shown && !quick.done && once.length > 0 && <p className="wq-note wq-tail"><span>Chạm một ô là ghi ngay cho hôm nay.</span>{even && <button type="button" onClick={manage}>Mẫu riêng</button>}</p>}
        </>}
      </section>

      <section className="wh-card" aria-labelledby="wq-days">
        <div className="wh-head"><h3 className="wh-title" id="wq-days">{picked ? dayName(picked) : 'Đã ghi'}{!picked && total > 0 && <small>{total} khoản</small>}</h3>{picked && <button type="button" className="wh-new" data-plain="" onClick={() => setPicked(null)}>Cả tháng<X size={15} aria-hidden="true" /></button>}</div>
        {!picked && total > 5 && kinds.length > 1 && <div className="wq-picks" role="group" aria-label="Lọc theo loại"><button type="button" aria-pressed={!only} onClick={() => setOnly(null)}>Tất cả</button>{kinds.map(k => <button type="button" key={k} aria-pressed={only === k} onClick={() => setOnly(only === k ? null : k)}>{k === 'income' ? 'Khoản thu' : k}<em>{count(k)}</em></button>)}</div>}
        {agenda.length > 0 && <Agenda label="Các khoản trong tháng" today={today} days={agenda} />}
        {!agenda.length && <p className="wq-note">{total ? 'Không có khoản nào thuộc loại này.' : `Tháng ${Number(month.slice(5))} chưa ghi khoản nào.`}</p>}
        {more > 0 && <button type="button" className="wq-more" onClick={() => setAll(true)}>Xem cả {held} khoản</button>}
      </section>
    </>}

    {tab === 'book' && tips}
    <LifeSyncCard Panel={SyncTicket} space={money} what="sổ chi tiêu" stored="Thu chi, hạn mức, ngân sách tháng, mẫu chi, hóa đơn, đăng ký, trả góp, nợ, hũ tiết kiệm và danh sách chờ mua" notify={notify} />

    {limitFor && (() => { const { category, value } = limitFor, row = summary.categories.find(c => c.category === category), limitOf = (c: Expense['category']) => summary.categories.find(x => x.category === c)?.limit;
      return <LimitPanel category={category} value={value} month={month} spent={row?.spent ?? 0} limitOf={limitOf} onClose={() => setLimitFor(null)} onChange={next => setLimitFor({ category, value: next })}
        onPick={next => { const has = limitOf(next); setLimitFor({ category: next, value: has ? String(has) : value === String(row?.limit) ? '' : value }); }}
        onSave={limit => { if (apply([budgetChange(category, limit)], `Hạn mức ${category}: ${vnd(limit)}/tháng.`)) setLimitFor(null); }}
        onRemove={row?.limit ? () => { if (apply([budgetChange(category, null)], `Đã bỏ hạn mức ${category}.`)) setLimitFor(null); } : undefined} />; })()}

    {templateForm && <TemplatePanel form={templateForm} templates={templates} onChange={setTemplateForm} onClose={() => setTemplateForm(null)} onRemove={id => { if (apply([{ id, deleted: true }], `Đã xoá mẫu “${templates.find(t => t.id === id)?.template.name ?? ''}”.`)) setTemplateForm(null); }}
      onSave={() => { const sum = amountOf(templateForm.amount), name = templateForm.name.trim(); if (!name || !sum) { setTemplateForm({ ...templateForm, error: 'Nhập tên và số tiền.' }); return; } const old = templates.find(t => t.id === templateForm.id)?.template; if (apply([templateChange(templateForm.id ?? null, { note: '', uses: 0, ...old, name, amount: sum, category: templateForm.category })], old ? `Đã lưu mẫu “${name}”.` : `Đã thêm mẫu “${name}”.`)) setTemplateForm(null); }} />}
  </WalletPage>;
}
