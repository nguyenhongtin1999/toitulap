'use client';
// Giai đoạn 10.1 · Hai phần mới của Sổ chi tiêu: "Ngân sách" (tháng, tuần, hạn mức/phong bì, đề xuất
// tháng sau) và "Phân tích" (một ngày sống, so cùng kỳ, theo thứ, theo cách trả, theo cảm xúc,
// rò rỉ tiền, thu nhập cả năm, xuất CSV). Mọi con số tính từ Sổ chi tiêu trên máy.
import { useMemo, useState } from 'react';
import { CalendarRange, ChartColumn, Download, Hourglass, Leaf, ReceiptText, Smile, Sparkles, Target, TrendingDown, TrendingUp, Wallet, X } from 'lucide-react';
import { PanelActions, PanelAmount, PanelFacts, PanelNote, PanelPick, WalletPanel } from './wallet-panel';
import { EXPENSE_CATEGORIES, type LifeChange, type LifeItem } from '../lib/life-spaces';
import { amountOf, monthOf, monthSummary, shiftMonth, vnd, type Expense, type MonthSummary } from '../lib/ledger';
import {
  PACE_LABELS, budgetProposal, dailyLivingView, emotionReport, envelopes, incomeYear, methodReport, monthBudget, monthBudgetChange, monthBudgetView, monthCsv,
  monthName, moneyLeaks, pctText, periodCompare, proposalChanges, shortDay, weekdaySpending, weeklyBudget, type Pace,
} from '../lib/money-insights';
import { downloadText } from '../lib/text-download.mjs';

type Apply = (changes: LifeChange[], message: string) => boolean;
const Stat = ({ label, value, tone }: { label: string; value: string; tone?: 'up' | 'down' }) => <span data-tone={tone}><small>{label}</small><strong>{value}</strong></span>;
const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${vnd(Math.abs(n))}`;
const PACE_SHORT: Record<Pace, string> = { over: 'Vượt', ahead: 'Nhanh', onpace: 'Đúng nhịp', behind: 'Chậm' };
const TONE_LABEL = { ok: 'Ổn', low: 'Sắp hết', over: 'Âm' } as const;
function Change({ diff, pct, flat = 'Ngang tháng trước', label = '' }: { diff: number; pct: number | null; flat?: string; label?: string }) {
  if (!diff) return <em className="mi-chip" data-flat>{flat}</em>;
  return <em className="mi-chip" data-up={diff > 0 || undefined}>{label}{diff > 0 ? '▲' : '▼'} {vnd(Math.abs(diff))}{pct !== null ? ` · ${pctText(Math.abs(pct))}` : ''}</em>;
}

// ===================== Ngân sách =====================
export function LedgerBudgetTab({ items, month, summary, today, apply, onEditLimit }: { items: readonly LifeItem[]; month: string; summary: MonthSummary; today: string; apply: Apply; onEditLimit: (category: Expense['category'], limit: number | null) => void }) {
  const current = month === monthOf(today);
  // Nút “Đặt hạn mức” mở sẵn danh mục đang chi nhiều nhất mà chưa có hạn mức.
  const unlimited = summary.categories.find(c => !c.limit)?.category ?? EXPENSE_CATEGORIES.find(c => !summary.categories.some(x => x.category === c)) ?? 'Ăn uống';
  const mb = useMemo(() => monthBudgetView(items, today), [items, today]);
  const week = useMemo(() => weeklyBudget(items, today), [items, today]);
  const env = useMemo(() => envelopes(items, month), [items, month]);
  const proposal = useMemo(() => budgetProposal(items, today), [items, today]);
  const [mode, setMode] = useState<'limit' | 'envelope'>('limit');
  const [edit, setEdit] = useState<string | null>(null);
  const [openProposal, setOpenProposal] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const average3 = Math.round(proposal.lines.reduce((s, l) => s + l.spent, 0) / 3);
  const saveMonth = () => {
    const limit = amountOf(edit ?? '');
    if (!limit) return;
    if (apply([monthBudgetChange(limit)], `Ngân sách tháng: ${vnd(limit)}.`)) setEdit(null);
  };
  const applyLines = (lines: typeof proposal.lines, label: string) => { if (lines.length && apply(proposalChanges(lines), label)) setPicked(new Set()); };

  return <div className="mi-tab">
    {current && <section className="records-card mi-month" aria-labelledby="mi-month-title">
      <h3 id="mi-month-title"><Wallet size={18} aria-hidden="true" />Ngân sách cả tháng</h3>
      {mb ? <>
        <div className="money-stats"><Stat label="Đã chi" value={vnd(mb.spent)} /><Stat label="Ngân sách" value={vnd(mb.limit)} /><Stat label={mb.remaining >= 0 ? 'Còn lại' : 'Đã vượt'} value={vnd(Math.abs(mb.remaining))} tone={mb.remaining < 0 ? 'down' : 'up'} /></div>
        <i className="ledger-bar mi-bar" data-limit data-over={mb.tone === 'over' || undefined} data-low={mb.tone === 'low' || undefined}><b style={{ width: Math.min(100, mb.pct) + '%' }} /></i>
        <p className="life-caption">{mb.remaining > 0 ? `Còn ${mb.daysLeft} ngày · mỗi ngày khoảng ${vnd(mb.perDay)} là vừa.` : `Đã dùng ${mb.pct}% ngân sách. Những ngày còn lại ưu tiên khoản thiết yếu.`}</p>
        <button type="button" className="life-text-button" onClick={() => setEdit(String(mb.limit))}>Sửa ngân sách tháng</button>
      </> : <>
        <p className="life-caption">Đặt một con số cho cả tháng để app chia ra phần của từng tuần và báo khi bạn chi nhanh hơn nhịp.</p>
        <button type="button" className="life-secondary" onClick={() => setEdit('')}><Target size={16} aria-hidden="true" />Đặt ngân sách tháng</button>
      </>}
    </section>}

    {current && week && <section className="records-card mi-week" aria-labelledby="mi-week-title">
      <h3 id="mi-week-title"><CalendarRange size={18} aria-hidden="true" />Tuần này · {shortDay(week.from)}–{shortDay(week.to)}</h3>
      {week.total ? <>
        <div className="mi-week-hero"><small>{week.total.remaining >= 0 ? 'Còn an toàn cho tuần này' : 'Đã vượt phần của tuần'}</small><strong data-negative={week.total.remaining < 0 || undefined}>{vnd(Math.abs(week.total.remaining))}</strong><em className="mi-pace" data-pace={week.total.pace}>{PACE_LABELS[week.total.pace]}</em></div>
        <i className="ledger-bar mi-bar mi-pace-bar" data-limit data-over={week.total.pace === 'over' || undefined} role="img" aria-label={`Đã chi ${vnd(week.total.spent)} trên ${vnd(week.total.allocation)}; nhịp đều tới hôm nay là ${vnd(week.total.expected)}`}>
          <b style={{ width: Math.min(100, Math.round(week.total.spent / Math.max(1, week.total.allocation) * 100)) + '%' }} />
          <u style={{ left: Math.round(week.total.expected / Math.max(1, week.total.allocation) * 100) + '%' }} aria-hidden="true" />
        </i>
        <p className="life-caption">Đã chi {vnd(week.total.spent)} / {vnd(week.total.allocation)}. Vạch nhỏ là nhịp đều tới hôm nay. {week.total.perDay ? `Còn ${week.daysLeft} ngày, khoảng ${vnd(week.total.perDay)} mỗi ngày.` : ''}</p>
      </> : <p className="life-caption">Chưa đặt ngân sách cả tháng, nên dưới đây chỉ có phần của tuần theo từng hạn mức danh mục.</p>}
      {week.categories.length > 0 && <ul className="mi-rows">{week.categories.map(c => <li key={c.category}><span><strong>{c.category}</strong><small>{vnd(c.spent)} / {vnd(c.allocation)}</small></span><em className="mi-pace" data-pace={c.pace}>{PACE_SHORT[c.pace]}</em></li>)}</ul>}
      {week.weekDays < 7 && <p className="life-caption">Tuần này vắt qua hai tháng nên chỉ tính {week.weekDays} ngày thuộc {monthName(today.slice(0, 7))}.</p>}
    </section>}

    <section className="ledger-categories" aria-labelledby="ledger-cat-title">
      <header><h3 id="ledger-cat-title">Theo danh mục</h3><button type="button" className="life-text-button" onClick={() => onEditLimit(unlimited, summary.categories.find(c => c.category === unlimited)?.limit ?? null)}><Target size={15} aria-hidden="true" />Đặt hạn mức</button></header>
      <div className="commit-tabs records-tabs mi-mode" role="tablist" aria-label="Cách xem">{([['limit', 'Hạn mức'], ['envelope', 'Phong bì']] as const).map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={mode === id} onClick={() => setMode(id)}>{label}</button>)}</div>
      {mode === 'limit'
        ? summary.categories.length ? <ul>{summary.categories.map(row => {
          const pct = row.limit ? Math.min(100, Math.round(row.spent / row.limit * 100)) : Math.round(row.share * 100), over = row.limit !== null && row.spent > row.limit;
          return <li key={row.category}><button type="button" onClick={() => onEditLimit(row.category, row.limit)}>
            <span><strong>{row.category}</strong><small>{vnd(row.spent)}{row.limit ? ` / ${vnd(row.limit)}` : ` · ${Math.round(row.share * 100)}%`}</small></span>
            <i className="ledger-bar" data-over={over || undefined} data-limit={row.limit ? true : undefined}><b style={{ width: pct + '%' }} /></i>
            {over && <em>Vượt {vnd(row.spent - row.limit!)}</em>}
          </button></li>;
        })}</ul> : <p className="life-caption">Chưa có khoản chi trong tháng này.</p>
        : env.list.length ? <>
          {env.over > 0 && <p className="mi-alert" role="status">{env.over} phong bì đã âm. Chi tiếp ở những mục này là đang lấy sang tiền của mục khác.</p>}
          <p className="mi-env-total">Đã nạp {vnd(env.funded)} · còn {vnd(env.left)}</p>
          <ul className="mi-envelopes">{env.list.map(e => <li key={e.category}><button type="button" onClick={() => onEditLimit(e.category, e.amount)}>
            <span><strong>{e.category}</strong><em className="mi-tone" data-tone={e.tone}>{TONE_LABEL[e.tone]}</em></span>
            <span className="mi-env-left"><b data-negative={e.balance < 0 || undefined}>{e.balance < 0 ? `Âm ${vnd(-e.balance)}` : `Còn ${vnd(e.balance)}`}</b><small>trong {vnd(e.amount)}</small></span>
            <i className="ledger-bar" data-limit data-over={e.tone === 'over' || undefined} data-low={e.tone === 'low' || undefined}><b style={{ width: Math.max(0, 100 - e.pctUsed) + '%' }} /></i>
          </button></li>)}</ul>
          <p className="life-caption">Mỗi phong bì là hạn mức của danh mục, nhìn như tiền nạp đầu tháng. Sang tháng mới phong bì tự đầy lại, phần dư không cộng dồn.</p>
        </> : <p className="life-caption">Phong bì dùng chính hạn mức của từng danh mục. Đặt hạn mức cho một danh mục để có phong bì đầu tiên.</p>}
    </section>

    <section className="records-card mi-proposal" aria-labelledby="mi-proposal-title">
      <h3 id="mi-proposal-title"><Sparkles size={18} aria-hidden="true" />Đề xuất ngân sách {monthName(proposal.target)}</h3>
      <p className="life-caption">Từ chi tiêu {monthName(proposal.months[0]!)}–{monthName(proposal.months[2]!)}: trung bình 3 tháng của từng danh mục, làm tròn lên 10.000 đ. Chỉ đề xuất khi danh mục có chi ở ít nhất 2 tháng.</p>
      {!openProposal ? <button type="button" className="life-secondary" disabled={!proposal.lines.length} onClick={() => setOpenProposal(true)}>{proposal.lines.length ? 'Xem đề xuất' : 'Chưa có dữ liệu 3 tháng trước'}</button> : <>
        <ul className="mi-rows mi-proposal-rows">{proposal.lines.map(l => {
          const can = l.proposed !== null && l.proposed !== l.current;
          return <li key={l.category}>
            {can ? <input type="checkbox" aria-label={`Chọn ${l.category}`} checked={picked.has(l.category)} onChange={e => { const next = new Set(picked); if (e.target.checked) next.add(l.category); else next.delete(l.category); setPicked(next); }} /> : <span className="mi-check-gap" aria-hidden="true" />}
            <span><strong>{l.category}</strong><small>{l.withData ? `TB ${vnd(l.average)}/tháng · ${l.withData}/3 tháng có chi` : 'Chưa có chi'}{l.current !== null ? ` · đang đặt ${vnd(l.current)}` : ''}</small>{l.proposed === null && <small className="mi-reason">{l.reason}</small>}</span>
            {l.proposed !== null && <span className="mi-prop"><b>{vnd(l.proposed)}</b>{l.diff !== null && l.diff !== 0 && <small>{signed(l.diff)}</small>}{l.diff === 0 && <small>Giữ nguyên</small>}</span>}
            {can && <button type="button" className="life-text-button" onClick={() => applyLines([l], `Đã đặt hạn mức ${l.category}: ${vnd(l.proposed!)}.`)}>Áp dụng</button>}
          </li>;
        })}</ul>
        <div className="life-actions"><button type="button" className="life-secondary" disabled={!picked.size} onClick={() => applyLines(proposal.ready.filter(l => picked.has(l.category)), `Đã áp dụng ${picked.size} đề xuất.`)}>Áp dụng mục đã chọn</button><button type="button" className="life-primary" disabled={!proposal.ready.length} onClick={() => applyLines(proposal.ready, `Đã áp dụng ${proposal.ready.length} đề xuất.`)}>Áp dụng tất cả</button></div>
      </>}
    </section>

    {edit !== null && <WalletPanel title="Ngân sách cả tháng" note="Ví chia đều theo ngày để ra phần từng tuần." picture="goals" tone="yellow" onClose={() => setEdit(null)}
      footer={<PanelActions save="Lưu ngân sách" disabled={!amountOf(edit)} onSave={saveMonth} deleteLabel="Bỏ ngân sách tháng" onDelete={monthBudget(items) !== null ? () => { if (apply([monthBudgetChange(null)], 'Đã bỏ ngân sách tháng.')) setEdit(null); } : undefined} />}>
      <PanelAmount big label="Tổng chi tối đa mỗi tháng" value={edit} steps={[100_000, 500_000, 1_000_000, 5_000_000]} onChange={setEdit} />
      {average3 > 0 && <PanelPick hide label="Điền nhanh" value={edit} onChange={setEdit} options={[{ id: String(Math.ceil(average3 / 10_000) * 10_000), label: `Bằng trung bình 3 tháng, ${vnd(Math.ceil(average3 / 10_000) * 10_000)}` }]} />}
      <PanelFacts rows={[...(average3 > 0 ? [{ label: 'Ba tháng trước, trung bình', value: vnd(average3) }] : []), ...(amountOf(edit) ? [{ label: 'Mỗi ngày khoảng', value: vnd(Math.round(amountOf(edit)! / 30)) }, { label: 'Mỗi tuần khoảng', value: vnd(Math.round(amountOf(edit)! / 30 * 7)), tone: 'good' as const }] : [])]} />
      <PanelNote>Ngân sách chỉ để bạn tự theo dõi, không chặn khoản chi nào.</PanelNote>
    </WalletPanel>}
  </div>;
}

// ===================== Phân tích =====================
function Bars({ rows, max, label }: { rows: { key: string; label: string; value: number; note?: string; top?: boolean }[]; max: number; label: string }) {
  return <ul className="mi-bars" aria-label={label}>{rows.map(r => <li key={r.key} data-top={r.top || undefined} title={`${r.label}: ${vnd(r.value)}${r.note ? ' · ' + r.note : ''}`}>
    <span>{r.label}{r.top && <em>nhiều nhất</em>}</span><i className="ledger-bar"><b style={{ width: Math.round(r.value / Math.max(1, max) * 100) + '%' }} /></i><small>{vnd(r.value)}</small>
  </li>)}</ul>;
}

export function LedgerReportTab({ items, month, today, onOpenTool, notify }: { items: readonly LifeItem[]; month: string; today: string; onOpenTool?: (tool: string) => void; notify: (m: string) => void }) {
  const current = month === monthOf(today);
  const living = useMemo(() => dailyLivingView(items, month, today), [items, month, today]);
  const compare = useMemo(() => current ? periodCompare(items, today) : null, [items, today, current]);
  const weekday = useMemo(() => weekdaySpending(items, today), [items, today]);
  const methods = useMemo(() => methodReport(items, month, today), [items, month, today]);
  const emotions = useMemo(() => emotionReport(items, month), [items, month]);
  const leaks = useMemo(() => moneyLeaks(items, today), [items, today]);
  const [year, setYear] = useState(today.slice(0, 4));
  const income = useMemo(() => incomeYear(items, year, today), [items, year, today]);
  const summary = useMemo(() => monthSummary(items, month, today), [items, month, today]);
  const download = () => {
    try { downloadText(`toi-tu-lap-bao-cao-${month}.csv`, monthCsv(items, month, today), 'text/csv;charset=utf-8'); notify(`Đã tạo file báo cáo ${monthName(month)}. Kiểm tra mục Tải xuống của trình duyệt.`); }
    catch { notify('Trình duyệt chưa cho tải file. Thử lại hoặc mở app bằng trình duyệt khác.'); }
  };

  return <div className="mi-tab">
    {living ? <section className="records-card mi-living" aria-labelledby="mi-living-title">
      <span className="mi-kicker" id="mi-living-title">CHI PHÍ MỘT NGÀY SỐNG · {monthName(month).toUpperCase()}</span>
      <p className="mi-living-hero">Mỗi ngày bạn tốn khoảng <strong>{vnd(living.daily)}</strong> để sống.</p>
      <div className="money-stats"><Stat label="Cố định / ngày" value={vnd(living.fixedDaily)} /><Stat label="Linh hoạt / ngày" value={vnd(living.flexibleDaily)} /><Stat label="Hoá đơn tháng" value={vnd(living.fixed)} /></div>
      <div className="mi-chips">{living.prevDiff !== null && <Change diff={living.prevDiff} pct={living.prevPct} label={`So ${monthName(shiftMonth(month, -1))}: `} />}{living.average3 !== null && <em className="mi-chip" data-flat>TB {living.months3} tháng trước: {vnd(living.average3)}/ngày</em>}</div>
      <p className="life-caption">Cố định là hoá đơn định kỳ chia đều cho cả tháng. Linh hoạt là các khoản chi khác{living.partial ? ` chia cho ${Number(today.slice(8, 10))} ngày đã qua` : ''}; khoản tự ghi khi trả hoá đơn không bị tính hai lần.</p>
    </section> : <p className="life-caption mi-empty">Ghi vài khoản chi trong {monthName(month)} để thấy chi phí một ngày sống.</p>}

    {compare && (compare.now > 0 || compare.before > 0) && <section className="records-card" aria-labelledby="mi-compare-title">
      <h3 id="mi-compare-title">{compare.diff > 0 ? <TrendingUp size={18} aria-hidden="true" /> : <TrendingDown size={18} aria-hidden="true" />}So với cùng kỳ</h3>
      <div className="money-stats mi-two"><Stat label={`1–${Number(today.slice(8, 10))}/${Number(today.slice(5, 7))}`} value={vnd(compare.now)} /><Stat label={`1–${compare.cutDay}/${Number(compare.prev.slice(5, 7))}`} value={vnd(compare.before)} /></div>
      {compare.before > 0 && <div className="mi-chips"><Change diff={compare.diff} pct={compare.diffPct} flat="Bằng cùng kỳ" /></div>}
      {compare.note && <p className="mi-note">{compare.note}</p>}
      {compare.categories.length > 0 && <ul className="mi-rows">{compare.categories.map(c => <li key={c.category}><span><strong>{c.category}</strong><small>{vnd(c.now)} · cùng kỳ {vnd(c.prev)}</small></span><em className="mi-delta" data-up={c.delta > 0 || undefined}>{signed(c.delta)}</em></li>)}</ul>}
    </section>}

    <section className="records-card" aria-labelledby="mi-weekday-title">
      <h3 id="mi-weekday-title"><ChartColumn size={18} aria-hidden="true" />Chi theo thứ trong tuần</h3>
      {weekday.ready ? <>
        <p className="life-caption">Trung bình mỗi lần thứ đó đi qua, từ {shortDay(weekday.from)} tới hôm nay. Không tính hoá đơn định kỳ.</p>
        <Bars label="Chi trung bình theo thứ" max={weekday.max} rows={weekday.days.map(d => ({ key: d.label, label: d.label, value: d.average, note: `${d.count} khoản trong ${d.occurrences} lần`, top: weekday.top?.index === d.index && d.average > 0 }))} />
        <p className="mi-note">{weekday.note}</p>
      </> : <p className="life-caption">Cần ít nhất 5 khoản chi trong khoảng 3 tháng gần đây để thấy thứ nào hay tốn tiền.</p>}
    </section>

    <section className="records-card" aria-labelledby="mi-method-title">
      <h3 id="mi-method-title"><ReceiptText size={18} aria-hidden="true" />Theo cách trả · {monthName(month)}</h3>
      {methods.rows.length ? <>
        <ul className="mi-methods">{methods.rows.map(r => <li key={r.key}>
          <span><strong>{r.label}</strong><b>{vnd(r.total)}</b></span>
          <i className="ledger-bar"><b style={{ width: Math.round(r.pct) + '%' }} /></i>
          <small>{pctText(r.pct)} · {r.count} khoản · {r.prevTotal ? `${methods.samePeriod ? `1–${methods.cutDay}/${Number(methods.prevMonth.slice(5))}` : monthName(methods.prevMonth)}: ${vnd(r.prevTotal)} · ${r.prevCount} khoản` : `${methods.samePeriod ? 'cùng kỳ' : monthName(methods.prevMonth)} chưa có`}</small>
          {r.prevTotal > 0 && <Change diff={r.diff} pct={r.diffPct} />}
        </li>)}</ul>
        <p className="life-caption">{methods.total ? `${pctText(methods.taggedPct)} số tiền chi tháng này đã ghi cách trả.` : ''} Chọn “Cách trả” khi ghi chi để báo cáo đầy đủ hơn.</p>
      </> : <p className="life-caption">Chưa có khoản chi để chia theo cách trả.</p>}
    </section>

    <section className="records-card" aria-labelledby="mi-emotion-title">
      <h3 id="mi-emotion-title"><Smile size={18} aria-hidden="true" />Chi theo cảm xúc · {monthName(month)}</h3>
      {emotions.now.taggedCount ? <>
        <Bars label="Chi theo cảm xúc" max={emotions.now.list[0]?.total ?? 1} rows={emotions.now.list.map(e => ({ key: e.emotion, label: e.label, value: e.total, note: `${e.count} khoản · ${pctText(e.pct)}` }))} />
        {emotions.now.untaggedCount > 0 && <p className="life-caption">Chưa gắn cảm xúc: {vnd(emotions.now.untaggedTotal)} · {emotions.now.untaggedCount} khoản.</p>}
        {emotions.notes.map(n => <p className="mi-note" key={n}>{n}</p>)}
        <p className="life-caption">3 tháng ({monthName(emotions.from)}–{monthName(month)}): chi lúc tâm trạng xuống {vnd(emotions.three.negativeTotal)}{emotions.three.taggedTotal ? `, ${pctText(emotions.three.negativePct)} số đã gắn cảm xúc` : ''}.</p>
      </> : <p className="life-caption">Khi ghi chi, chọn “Lúc chi, mình đang…” để thấy mình hay chi lúc vui, lúc buồn hay lúc căng thẳng. Không bắt buộc, chỉ cần vài khoản là đủ thấy nhịp.</p>}
    </section>

    <section className="records-card" aria-labelledby="mi-leak-title">
      <h3 id="mi-leak-title"><Leaf size={18} aria-hidden="true" />Rò rỉ tiền</h3>
      {leaks.length ? <ul className="mi-leaks">{leaks.map(l => <li key={l.key}>
        <strong>{l.title}</strong><p>{l.text}</p><small>Khoảng {vnd(l.monthly)}/tháng · {vnd(l.yearly)}/năm</small>
        {l.kind !== 'repeat' && onOpenTool && <button type="button" className="life-text-button" onClick={() => onOpenTool('recurring')}>Mở Hóa đơn & định kỳ</button>}
      </li>)}</ul> : <p className="life-caption">Chưa thấy dấu hiệu rò rỉ: không có dịch vụ sắp gia hạn mà lâu không dùng, khoản nhỏ lặp lại nhiều, hay hoá đơn tăng bất thường.</p>}
    </section>

    <section className="records-card mi-income" aria-labelledby="mi-income-title">
      <h3 id="mi-income-title"><ChartColumn size={18} aria-hidden="true" />Thu nhập năm {year}</h3>
      {income.years.length > 1 && <div className="life-chips" role="group" aria-label="Chọn năm">{income.years.map(y => <button type="button" key={y} aria-pressed={y === year} className={y === year ? 'selected' : ''} onClick={() => setYear(y)}>{y}</button>)}</div>}
      {income.total ? <>
        <div className="money-stats"><Stat label="Tổng thu" value={vnd(income.total)} /><Stat label={income.running ? 'TB tháng đã qua' : 'TB tháng có thu'} value={vnd(income.average)} /><Stat label={income.upto < 12 ? `So tháng 1–${income.upto}/${income.prevYear}` : `So năm ${income.prevYear}`} value={income.deltaPct === null ? 'Chưa có' : `${income.deltaPct > 0 ? '+' : ''}${pctText(income.deltaPct)}`} tone={income.deltaPct === null ? undefined : income.deltaPct >= 0 ? 'up' : 'down'} /></div>
        <div className="mi-legend" aria-hidden="true"><span data-series="now">{year}</span><span data-series="prev">{income.prevYear}</span></div>
        <div className="mi-columns" role="img" aria-label={`Thu nhập từng tháng năm ${year} so với ${income.prevYear}`}>{income.months.map(m => <div key={m.month} title={`Tháng ${m.index}: ${vnd(m.total)} · năm trước ${vnd(m.prev)}`}>
          <span><b data-series="now" style={{ height: Math.round(m.total / income.max * 100) + '%' }} /><b data-series="prev" style={{ height: Math.round(m.prev / income.max * 100) + '%' }} /></span><small>{m.index}</small>
        </div>)}</div>
        <ul className="mi-rows">{income.sources.map(s => <li key={s.source}><span><strong>{s.source}</strong><small>{pctText(s.pct)}</small></span><em className="mi-delta">{vnd(s.total)}</em></li>)}</ul>
        {income.best && <p className="life-caption">Tháng thu cao nhất: tháng {income.best.index} ({vnd(income.best.total)}){income.worst ? `, thấp nhất: tháng ${income.worst.index} (${vnd(income.worst.total)})` : ''}.</p>}
        <details className="life-details mi-table"><summary>Xem dạng bảng</summary><table><thead><tr><th>Tháng</th><th>{year}</th><th>{income.prevYear}</th></tr></thead><tbody>{income.months.filter(m => m.total || m.prev).map(m => <tr key={m.month}><td>{m.index}</td><td>{vnd(m.total)}</td><td>{vnd(m.prev)}</td></tr>)}</tbody></table></details>
      </> : <p className="life-caption">Chưa ghi khoản thu nào trong năm {year}.</p>}
    </section>

    <section className="records-card mi-csv" aria-labelledby="mi-csv-title">
      <h3 id="mi-csv-title"><Download size={18} aria-hidden="true" />Báo cáo {monthName(month)}</h3>
      <p className="life-caption">Một file gồm tổng thu chi, từng khoản thu, từng khoản chi (kèm cách trả và cảm xúc), hoá đơn định kỳ, số dư các hũ và các khoản nợ còn mở. File tạo ngay trên máy, không gửi đi đâu; mở bằng Excel hoặc Google Sheets.</p>
      <button type="button" className="life-secondary" disabled={!summary.count} onClick={download}><Download size={16} aria-hidden="true" />Tải file .csv</button>
    </section>
  </div>;
}

// Nhắc nhẹ sau khi ghi mới một khoản lớn lúc tâm trạng xuống.
export function EmotionNudge({ text, onOpenWish, onClose }: { text: string; onOpenWish?: () => void; onClose: () => void }) {
  return <section className="mi-nudge" role="status"><Hourglass size={20} aria-hidden="true" /><div><p>{text}</p>{onOpenWish && <button type="button" className="life-text-button" onClick={onOpenWish}>Mở Danh sách chờ mua</button>}</div><button type="button" className="mi-nudge-close" aria-label="Đóng lời nhắc" onClick={onClose}><X size={16} /></button></section>;
}
