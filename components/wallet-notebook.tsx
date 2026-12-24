'use client';
// Ví · Trang vở: năm phần dưới thẻ số dư (Dự tính 7 ngày, Sắp đến hạn, Tết, Sổ chi tiêu, Theo ghi chép) viết trên cùng một trang giấy
// ô ly. Tuần tới kẻ thành bảng như thời khoá biểu, số cần nhìn trước tô bút dạ quang. Kiểu dáng ở app/wallet-notebook.css.
// Chỉ trình bày số người dùng đã ghi: khoản chưa có số tiền không tính là 0, mọi số tiền đi qua `amount`, hàm biết nút Ẩn số tiền.
import { useMemo, useState, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { WalletPhoto } from './wallet-genz-art';
import { chipName, compactMoney, dayMonth, dayName, dayPhrase, longDate, weekdayShort, type weekForecast } from '../lib/wallet-widget';
import type { WalletDue } from '../lib/wallet-due';
import { dueSoon } from '../lib/commitments';
import { monthOf, monthSummary } from '../lib/ledger';
import type { LifeItem } from '../lib/life-spaces';
import { weeklyBudget } from '../lib/money-insights';
import { tetInfo } from '../lib/money-long';

type Tool = 'cash' | 'budget' | 'fund' | 'small' | 'ledger' | 'tet';
type Forecast = ReturnType<typeof weekForecast>;
export type NotebookLedger = { month: number; count: number; income: number; spent: number; unknown: number; over: number; weekLeft: number | null };

const Go = () => <ChevronRight className="wn-go" size={18} aria-hidden="true" />;
/** Một số tiền: chữ ₫ nhỏ hơn con số để đọc số trước. */
const Money = ({ children }: { children: string }) => children.endsWith('₫') ? <>{children.slice(0, -1)}<small>₫</small></> : <>{children}</>;
/** Vệt bút dạ quang; `draw` thì vệt tô quét từ trái sang khi vừa đổi ngày. */
const Pen = ({ ink, big, draw, children }: { ink: 'yellow' | 'orange' | 'pink' | 'blue' | 'green'; big?: boolean; draw?: boolean; children: ReactNode }) => <mark className="wn-pen" data-ink={ink} data-big={big || undefined} data-draw={draw || undefined}>{children}</mark>;

/** Một dòng vở: lề trái ghi ngày hoặc hình, bên phải là chữ. Có `onOpen` thì cả dòng là một nút. */
function Line({ side, alert, soft, sum, onOpen, children }: { side?: ReactNode; alert?: boolean; soft?: boolean; sum?: boolean; onOpen?: () => void; children: ReactNode }) {
  const row = { className: 'wn-line', 'data-soft': soft || undefined, 'data-sum': sum || undefined };
  const inside = <><span className="wn-side" data-alert={alert || undefined}>{side}</span><span className="wn-text">{children}</span></>;
  return onOpen ? <button type="button" {...row} onClick={onOpen}>{inside}</button> : <div {...row}>{inside}</div>;
}
/** Đầu mục gạch chân bút đỏ, cách phần trên một dòng trống. */
function Title({ side, first, onOpen, aside, children }: { side?: ReactNode; first?: boolean; onOpen?: () => void; aside?: ReactNode; children: ReactNode }) {
  const beside = aside && <span className="wn-aside">{aside}</span>;
  const inside = <><span className="wn-side" data-alert="">{side}</span><span className="wn-text">{onOpen ? <><span className="wn-name"><u>{children}</u></span>{beside}<Go /></> : <><h3 className="wn-name"><u>{children}</u></h3>{beside}</>}</span></>;
  return onOpen
    ? <h3 className="wn-title" data-first={first || undefined}><button type="button" className="wn-line" onClick={onOpen}>{inside}</button></h3>
    : <div className="wn-title" data-first={first || undefined}><div className="wn-line">{inside}</div></div>;
}

// ---------------------------------------------------------------- Dự tính 7 ngày
// Màu ô khoản: hồng là trễ, lục là tiền vào; các khoản chi khác lần lượt mỗi khoản một màu như môn học trong thời khoá biểu.
const TONES = ['blue', 'yellow', 'violet', 'peach'];
const signed = (n: number) => n < 0 ? '−' : n > 0 ? '+' : '';
const Short = ({ value, plain }: { value: number; plain?: boolean }) => { const [digits, unit] = compactMoney(value); return <>{digits}{!(plain && unit === 'tr') && <small>{unit}</small>}</>; };

// Mỗi cột là một nút: chạm để câu bên trên nói ngày đó còn bao nhiêu và khoản nào làm số dư thay đổi; chạm lại để về cuối tuần.
function Week({ forecast, today, hidden, amount }: { forecast: Forecast; today: string; hidden: boolean; amount: (n: number | null) => string }) {
  const [picked, setPicked] = useState<string | null>(null), [moved, setMoved] = useState(false);
  const chosen = forecast.days.find(d => d.day === picked) ?? null, shown = chosen ?? forecast.days[forecast.days.length - 1]!, first = forecast.days[0]!.day;
  const { watch } = forecast, busy = forecast.moves || forecast.days.some(d => d.lines.length > 0);
  let tone = 0;
  return <>
    <div className="wn-say" aria-live="polite">
      <Line side={dayMonth(shown.day)}><span className="wn-words">{dayPhrase(shown.day, today)} {shown.value < 0 ? 'thiếu' : busy ? 'còn' : 'vẫn còn'} <Pen key={shown.day} ink={shown.value < 0 ? 'pink' : 'yellow'} big draw={moved}><Money>{amount(Math.abs(shown.value))}</Money></Pen></span></Line>
      {!busy ? <Line soft><span className="wn-words">Chưa có khoản thu, chi nào theo lịch</span></Line>
        : chosen ? chosen.lines.length ? chosen.lines.map(l => <Line key={l.id} side={l.day < first ? dayMonth(l.day) : undefined}><span className="wn-name"><span>{l.title || 'Khoản chưa đặt tên'}</span></span><strong>{l.amount === null ? 'Chưa có số tiền' : <>{signed(l.amount)}<Money>{amount(Math.abs(l.amount))}</Money></>}</strong></Line>)
          : <Line soft><span className="wn-words">Không có khoản thu, chi nào</span></Line>
        : watch && watch.day !== shown.day ? <Line side={dayMonth(watch.day)} alert><span className="wn-words">{watch.value === shown.value ? `Bắt đầu thiếu từ ${dayPhrase(watch.day, today)}`
          : <>{watch.value < 0 ? `${dayPhrase(watch.day, today)} thiếu` : 'Thấp nhất còn'} <Pen ink={watch.value < 0 ? 'pink' : 'orange'}><Money>{amount(Math.abs(watch.value))}</Money></Pen></>}</span></Line> : null}
    </div>
    {busy && <div className="wn-week" role="group" aria-label="Chọn một ngày để xem chi tiết">
      {forecast.days.map(d => {
        const known = d.lines.filter(l => l.amount !== null), sum = known.reduce((n, l) => n + l.amount!, 0), low = d.day === watch?.day;
        return <button type="button" key={d.day} aria-pressed={d.day === shown.day} data-low={low || undefined} data-neg={d.value < 0 || undefined} onClick={() => { setMoved(true); setPicked(d.day === picked ? null : d.day); }}
          aria-label={`${dayName(d.day)}: ${hidden ? 'số dư đang ẩn' : `${d.value < 0 ? 'thiếu' : 'còn'} ${amount(Math.abs(d.value))}`}${low && d.value >= 0 ? ', thấp nhất trong tuần' : ''}${d.lines.length ? `. ${d.lines.map(l => l.title || 'Khoản chưa đặt tên').join(', ')}` : ''}`}>
          <span className="wn-day">{weekdayShort(d.day)}<b>{Number(d.day.slice(8))}</b></span>
          <span className="wn-slot">{d.lines.length > 0 && <i data-tone={d.lines.some(l => l.day < today) ? 'pink' : sum > 0 ? 'green' : TONES[tone++ % TONES.length]}><span>{d.lines.length > 1 ? `${d.lines.length} khoản` : chipName(d.lines[0]!.title)}</span><b>{hidden ? '••' : known.length ? <>{signed(sum)}<Short value={sum} /></> : '?'}</b></i>}</span>
          <span className="wn-left">{hidden ? '•••' : <>{d.value < 0 && '−'}<Short value={d.value} plain /></>}{low && <svg viewBox="0 0 50 36" fill="none" aria-hidden="true" focusable="false"><path d="M35 4.6C24 .6 8 3.6 3.8 13.6-.4 25.4 13.4 33.6 27.4 32.6 41.6 31.6 49 23.4 46.4 14.4 44 6.6 32 2.4 20.6 4.4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>}</span>
        </button>;
      })}
    </div>}
    {busy && <Line soft><span className="wn-words">Tiền còn mỗi ngày{forecast.days.some(d => compactMoney(d.value)[1] === 'tr') && ', tính bằng triệu'}</span></Line>}
  </>;
}

// ---------------------------------------------------------------- Cả trang
/** Số liệu trang vở đọc từ cả cuốn sổ, nên chỉ tính lại khi sổ hoặc ngày thay đổi. */
export function useNotebookBook(own: readonly LifeItem[], items: readonly LifeItem[], today: string) {
  return useMemo(() => ({ recurring: dueSoon(own, today, 7), month: monthSummary(items, monthOf(today), today), week: weeklyBudget(items, today)?.total ?? null, tet: tetInfo(today) }), [own, items, today]);
}
const SHOWN = 3;
export function WalletNotebook({ today, hidden, amount, forecast, later, cutoff, outside, due, unknown, tet, ledger, fund, reserved, onOpen, onOpenDue, onEditBalance, onAddDue, onRecord }: {
  today: string; hidden: boolean; amount: (n: number | null) => string;
  forecast: Forecast | null; later: { day: string; amount: number } | null; cutoff: string | null; outside: number;
  due: readonly WalletDue[]; unknown: number;
  tet: { name: string; day: string; days: number; during: boolean } | null;
  ledger: NotebookLedger | null; fund: { title: string; saved: number; progress: number | null }; reserved: number;
  onOpen: (tool: Tool) => void; onOpenDue: (row: WalletDue) => void; onEditBalance: () => void; onAddDue: () => void; onRecord: () => void;
}) {
  const [all, setAll] = useState(false), rows = all ? due : due.slice(0, SHOWN);
  return <section className="wn" aria-label="Trang vở Ví">
    <p className="wn-date">{longDate(today)}</p>

    <Title first onOpen={() => onOpen('cash')}>Dự tính 7 ngày</Title>
    {forecast ? <Week forecast={forecast} today={today} hidden={hidden} amount={amount} />
      : <Line onOpen={onEditBalance}><span className="wn-words wn-link">Nhập số tiền hiện có để xem dự tính</span></Line>}
    {later && <Line side={dayMonth(later.day)} alert onOpen={() => onOpen('cash')}><span className="wn-words">Sau đó thiếu <Pen ink="pink"><Money>{amount(later.amount)}</Money></Pen></span><Go /></Line>}
    {cutoff && <Line soft><span className="wn-words">Chỉ tính tới hết kỳ, ngày {dayMonth(cutoff)}</span></Line>}
    {outside > 0 && <Line soft><span className="wn-words">Chưa tính {outside} khoản hóa đơn, định kỳ, nợ</span></Line>}

    <Title aside={due.length > SHOWN && <button type="button" className="wn-link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Thu gọn' : `Xem cả ${due.length} khoản`}</button>}>Sắp đến hạn</Title>
    {rows.length ? <ul>{rows.map(row => <li key={row.key}><Line side={dayMonth(row.day)} alert={row.late} onOpen={() => onOpenDue(row)}>
      <span className="wn-name"><span>{row.title}</span>{' '}<em data-alert={row.late || undefined}>{row.label}</em></span>
      {row.amount === null ? <span className="wn-link">Nhập số tiền</span> : <strong data-in={row.income || undefined}>{row.late ? <Pen ink="pink">{row.income && '+'}<Money>{amount(row.amount)}</Money></Pen> : <>{row.income && '+'}<Money>{amount(row.amount)}</Money></>}</strong>}
    </Line></li>)}</ul>
      : <Line onOpen={onAddDue}><span className="wn-words">Chưa có khoản nào</span><span className="wn-link">Ghi khoản sắp chi</span></Line>}
    {unknown > 0 && <Line side="?" alert onOpen={() => onOpen('budget')}><span className="wn-words">{unknown} khoản cần dành chưa có số tiền</span><Go /></Line>}

    {tet && <Title side={dayMonth(tet.day)} onOpen={() => onOpen('tet')} aside={tet.during ? <Pen ink="orange">Mùng {1 - tet.days}</Pen> : <>Còn <Pen ink="orange">{tet.days} ngày</Pen></>}>Tết {tet.name}</Title>}

    {ledger && <><Title onOpen={() => onOpen('ledger')}>Sổ chi tiêu tháng {ledger.month}</Title>
      {ledger.count === 0 ? <Line onOpen={onRecord}><span className="wn-words">Chưa ghi khoản nào</span><span className="wn-link">Ghi khoản chi</span></Line> : <>
        {ledger.income > 0 && <Line><span className="wn-words">Đã thu</span><strong><Pen ink="green"><Money>{amount(ledger.income)}</Money></Pen></strong></Line>}
        <Line onOpen={() => onOpen('small')}><span className="wn-name"><span>Đã chi</span>{ledger.unknown > 0 && <>{' '}<em>{ledger.unknown} khoản thiếu số tiền</em></>}</span><strong>{ledger.income > 0 && <span className="wn-minus">−</span>}<Pen ink="blue"><Money>{amount(ledger.spent)}</Money></Pen></strong></Line>
        {ledger.income > 0 && <Line sum><span className="wn-words">Thu trừ chi</span><strong data-alert={ledger.spent > ledger.income || undefined}>{ledger.spent > ledger.income && '−'}<Money>{amount(Math.abs(ledger.income - ledger.spent))}</Money></strong></Line>}
        {ledger.weekLeft !== null && <Line><span className="wn-words">{ledger.weekLeft < 0 ? 'Tuần này đã vượt' : 'Tuần này còn chi được'}</span><strong data-alert={ledger.weekLeft < 0 || undefined}><Money>{amount(Math.abs(ledger.weekLeft))}</Money></strong></Line>}
        {ledger.over > 0 && <Line><span className="wn-words" data-alert="">{ledger.over} danh mục vượt hạn mức</span></Line>}
      </>}</>}

    <Title>Theo ghi chép</Title>
    <Line side={<WalletPhoto id="fund" />} onOpen={() => onOpen('fund')}><span className="wn-name"><span>{fund.title}</span>{fund.progress !== null && <>{' '}<em>đạt {fund.progress}%</em></>}</span><strong><Money>{amount(fund.saved)}</Money></strong><Go /></Line>
    <Line side={<WalletPhoto id="budget" />} onOpen={() => onOpen('budget')}><span className="wn-name"><span>Kỳ này cần dành</span></span><strong><Money>{amount(reserved)}</Money></strong><Go /></Line>
  </section>;
}
