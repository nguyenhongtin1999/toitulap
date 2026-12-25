'use client';
// Ví · Năm thẻ dưới thẻ số dư, theo mẫu người dùng đã chọn ngày 25/12/2026: Dự tính 7 ngày (thẻ xanh, mỗi ngày một ô hình), Sắp đến hạn
// (mỗi khoản một ô, hình ở trên bên trái, nhãn hạn ở dưới bên phải), Tết (thẻ đỏ), Sổ chi tiêu (thanh màu và các danh mục lớn nhất), Theo ghi chép. Kiểu dáng ở app/wallet-home-cards.css.
// Chỉ trình bày số người dùng đã ghi: khoản chưa có số tiền không tính là 0, mọi số tiền đi qua `amount` hoặc tự che khi `hidden`.
import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowUpRight, ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { compactMoney, dayMonth, dayName, dayPhrase, roundMoney, weekdayName, weekdayShort, type weekForecast } from '../lib/wallet-widget';
import type { DueTone, WalletDue } from '../lib/wallet-due';
import { CATEGORY_PICTURES, PICTURES, linePicture, pictureFit, type PictureId } from '../lib/wallet-picture';
import { dueSoon } from '../lib/commitments';
import { monthOf, monthSummary, type MonthSummary } from '../lib/ledger';
import type { LifeItem } from '../lib/life-spaces';
import { weeklyBudget } from '../lib/money-insights';
import { tetInfo } from '../lib/money-long';

type Tool = 'cash' | 'budget' | 'fund' | 'small' | 'ledger' | 'tet';
type Forecast = ReturnType<typeof weekForecast>;
type Amount = (n: number | null) => string;
export type HomeLedger = { month: number; count: number; income: number; spent: number; unknown: number; over: number; weekLeft: number | null; categories: MonthSummary['categories'] };
export type HomeTet = { name: string; day: string; days: number; during: boolean };

/** Hình minh hoạ: chỉ để nhận ra nhanh, nên trình đọc màn hình bỏ qua. Hình ở các thẻ dưới tải sau (`later`) nhưng không chờ tới lúc cuộn tới,
    vì Safari chỉ bắt đầu tải hình `lazy` khi nó đã hiện trong khung cuộn, ô sẽ trống một nhịp. */
function Pic({ id, className, later, style }: { id: PictureId; className?: string; later?: boolean; style?: CSSProperties }) {
  const { src, width, height } = PICTURES[id];
  return <img className={className ? `wh-pic ${className}` : 'wh-pic'} src={src} width={width} height={height} style={style} alt="" aria-hidden="true" draggable={false} decoding="async" fetchPriority={later ? 'low' : undefined} />;
}
/** Hình ở góc trên trái ô Sắp đến hạn: cỡ và chỗ đặt tính sẵn, CSS co theo bề ngang máy. */
const fitStyle = (id: PictureId) => { const { width, left, top } = pictureFit(id); return { '--pw': width, '--px': left, '--py': top } as CSSProperties; };
/** Một số tiền: chữ ₫ nhỏ hơn con số để đọc số trước. */
const Money = ({ children }: { children: string }) => children.endsWith('₫') ? <>{children.slice(0, -1).trimEnd()}<small>₫</small></> : <>{children}</>;
/** Số dài thì chữ nhỏ lại để vẫn trọn một dòng (187.500.000 ₫ là 13 ký tự). */
const sized = (text: string, m = 13, s = 15) => text.length >= s ? 's' : text.length >= m ? 'm' : undefined;
const signed = (n: number) => n < 0 ? '−' : n > 0 ? '+' : '';
/** Nhãn hạn hình tấm vé, cùng nét cắt với nhãn ở trang Hôm nay và Mặc gì. Mọi nhãn cao bằng nhau; chữ dài hoặc có chữ M thì vé dài thêm
    để chữ không chạm nét cắt hai bên. */
const ticketWidth = (lines: readonly string[]) => Math.max(...lines.map(line => line.length > 7 ? 168 : /m/i.test(line) ? 156 : 144));
function Ticket({ lines, tone }: { lines: readonly [string, string]; tone: DueTone }) {
  const w = ticketWidth(lines), path = `M19 18H${w - 19}Q${w - 11} 18 ${w - 11} 26V43C${w - 30} 43 ${w - 30} 69 ${w - 11} 69V86Q${w - 11} 94 ${w - 19} 94H19Q11 94 11 86V69C30 69 30 43 11 43V26Q11 18 19 18Z`;
  return <span className="wh-ticket" data-tone={tone} style={{ aspectRatio: `${w} / 112` }}>
    <svg viewBox={`0 0 ${w} 112`} fill="none" aria-hidden="true" focusable="false"><path d={path} fill="currentColor" stroke="#fff" strokeWidth="7" strokeLinejoin="round" /><path d={path} stroke="#202227" strokeOpacity=".35" strokeWidth="1.2" /></svg>
    <span><b>{lines[0]}</b> <b>{lines[1]}</b></span>
  </span>;
}
/** Đầu thẻ: cả thẻ là vùng chạm của nút tên thẻ (xem .wh-cover trong CSS). */
const Head = ({ onOpen, children }: { onOpen: () => void; children: ReactNode }) => <h3 className="wh-title"><button type="button" className="wh-cover" onClick={onOpen}>{children}<ChevronRight size={19} aria-hidden="true" /></button></h3>;

// ---------------------------------------------------------------- Dự tính 7 ngày
const Short = ({ value }: { value: number }) => { const [digits, unit] = compactMoney(value); return <>{digits}{unit}</>; };
// Chạm một ngày để đầu thẻ nói ngày đó còn bao nhiêu và chân thẻ nêu từng khoản; chạm lại để về cuối tuần.
function Week({ forecast, today, hidden, amount, onAddDue }: { forecast: Forecast; today: string; hidden: boolean; amount: Amount; onAddDue: () => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const { days, watch } = forecast, chosen = days.find(d => d.day === picked) ?? null, shown = chosen ?? days[days.length - 1]!, lines = days.flatMap(d => d.lines), busy = lines.length > 0, left = amount(Math.abs(shown.value));
  const total = (income: boolean) => lines.reduce((n, l) => l.amount !== null && l.amount > 0 === income ? n + Math.abs(l.amount) : n, 0), brief = (n: number) => hidden ? '••••' : roundMoney(n);
  const watchDay = watch && (watch.day === days[0]!.day ? 'ngày mai' : weekdayName(watch.day));
  const stats: [string, string][] = [[brief(total(true)), 'Sắp thu'], [brief(total(false)), 'Sắp chi'], watch ? [brief(watch.value), `${watch.value < 0 ? 'Thiếu' : 'Ít nhất'}, ${watchDay}`] : [`${lines.length} khoản`, 'Trong 7 ngày']];
  return <>
    <div className="wh-say" aria-live="polite"><p>{dayPhrase(shown.day, today)} {shown.value < 0 ? 'thiếu' : busy ? 'còn' : 'vẫn còn'}</p><strong data-short={shown.value < 0 || undefined} data-size={sized(left)}>{left}</strong></div>
    {busy ? <>
      <div className="wh-strip" role="group" aria-label="Chọn một ngày để xem chi tiết">{days.map(d => {
        const known = d.lines.filter(l => l.amount !== null), sum = known.reduce((n, l) => n + l.amount!, 0), late = d.lines.some(l => l.day < today);
        const lead = d.lines.reduce<(typeof d.lines)[number] | null>((a, l) => !a || Math.abs(l.amount ?? 0) > Math.abs(a.amount ?? 0) ? l : a, null);
        return <button type="button" key={d.day} aria-pressed={d.day === picked} onClick={() => setPicked(d.day === picked ? null : d.day)}
          aria-label={`${dayName(d.day)}: ${hidden ? 'số dư đang ẩn' : `${d.value < 0 ? 'thiếu' : 'còn'} ${amount(Math.abs(d.value))}`}${d.lines.length ? `. ${d.lines.map(l => l.title || 'Khoản chưa đặt tên').join(', ')}` : ''}`}>
          <span className="wh-day">{weekdayShort(d.day)}<b>{Number(d.day.slice(8))}</b></span>
          <span className="wh-tile" data-tone={!lead ? 'none' : sum > 0 ? 'in' : late ? 'late' : undefined}>{lead && <><Pic id={linePicture(lead)} />{d.lines.length > 1 && <i>{d.lines.length}</i>}<b>{hidden ? '••' : known.length ? <>{signed(sum)}<Short value={sum} /></> : '? ₫'}</b></>}</span>
        </button>;
      })}</div>
      {chosen ? <ul className="wh-foot wh-lines">{chosen.lines.length ? chosen.lines.map(l => <li key={l.id}><span>{l.title || 'Khoản chưa đặt tên'}{l.day < today && <em> trễ từ {dayMonth(l.day)}</em>}</span><b>{l.amount === null ? 'Chưa có số tiền' : <>{signed(l.amount)}{amount(Math.abs(l.amount))}</>}</b></li>) : <li><span>Không có khoản thu, chi nào</span></li>}</ul>
        : <div className="wh-foot wh-stats">{stats.map(([value, label]) => <p key={label} data-short={label.startsWith('Thiếu') || undefined}><b>{value}</b>{label}</p>)}</div>}
    </> : <div className="wh-foot wh-ask"><p>Chưa có khoản thu, chi nào trong 7 ngày tới.</p><button type="button" className="wh-cta" onClick={onAddDue}><Plus size={17} aria-hidden="true" />Thêm khoản sắp chi</button></div>}
  </>;
}

// ---------------------------------------------------------------- Sắp đến hạn
/** Tên xuống dòng thì “tháng 12” đi liền nhau, không để số lẻ loi ở dòng dưới. */
const tidy = (title: string) => title.replace(/(tháng|kỳ|quý)\s+(?=\d)/giu, '$1\u00a0');
const SHOWN = 3, DUE_TONES = ['violet', 'yellow', 'sky', 'peach'];
// Ô hẹp: số từ mười triệu, hoặc có dấu cộng từ một triệu, viết theo triệu để không tràn; chạm vào là thấy số đầy đủ.
const tileMoney = (text: string, value: number, income: boolean, hidden: boolean) => !hidden && text.length + Number(income) > 11 ? roundMoney(value) : text;
const TileMoney = ({ text, income }: { text: string; income: boolean }) => <strong data-size={sized(income ? `+${text}` : text, 11, 12)}>{income && '+'}<Money>{text}</Money></strong>;
function Due({ due, unknown, hidden, amount, onOpen, onOpenDue, onAddDue }: { due: readonly WalletDue[]; unknown: number; hidden: boolean; amount: Amount; onOpen: (tool: Tool) => void; onOpenDue: (row: WalletDue) => void; onAddDue: () => void }) {
  const [all, setAll] = useState(false), rows = all ? due : due.slice(0, SHOWN);
  let tone = 0;
  return <section className="wh-card wh-due" aria-labelledby="wh-due">
    <div className="wh-head"><h3 className="wh-title" id="wh-due">Sắp đến hạn</h3>{due.length > SHOWN && <button type="button" className="wh-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Thu gọn' : `Xem cả ${due.length} khoản`}<ChevronDown size={17} aria-hidden="true" /></button>}</div>
    {rows.length ? <ul className="wh-tickets">{rows.map(row => <li key={row.key}><button type="button" data-tone={row.tone === 'late' ? 'late' : row.income ? 'mint' : DUE_TONES[tone++ % DUE_TONES.length]} onClick={() => onOpenDue(row)}
        aria-label={`${row.title}, ${row.label}, ${row.amount === null ? 'chưa có số tiền' : `${row.income ? 'thu ' : ''}${amount(row.amount)}`}`}>
        <span className="wh-art"><Pic id={row.picture} style={fitStyle(row.picture)} /><Ticket lines={row.ticket} tone={row.tone} /></span>
        <span className="wh-info"><span className="wh-name">{tidy(row.title)}</span>{row.amount === null ? <span className="wh-fill">Nhập số tiền</span> : <TileMoney text={tileMoney(amount(row.amount), row.amount, row.income, hidden)} income={row.income} />}</span>
      </button></li>)}</ul>
      : <div className="wh-empty"><Pic id="due" /><span><p>Chưa có khoản nào sắp đến hạn.</p><button type="button" className="wh-cta" onClick={onAddDue}><Plus size={17} aria-hidden="true" />Thêm khoản sắp chi</button></span></div>}
    {unknown > 0 && <button type="button" className="wh-note" onClick={() => onOpen('budget')}>{unknown} khoản cần dành chưa có số tiền<ChevronRight size={17} aria-hidden="true" /></button>}
  </section>;
}

// ---------------------------------------------------------------- Sổ chi tiêu
// Màu gắn với danh mục, không theo thứ hạng: tháng nào Ăn uống cũng vàng, Nhà ở cũng xanh trời.
const CATEGORY_TONES: Record<HomeLedger['categories'][number]['category'], string> = { 'Ăn uống': 'yellow', 'Đi lại': 'peach', 'Nhà ở': 'sky', 'Mua sắm': 'violet', 'Hóa đơn': 'mint', 'Sức khỏe': 'pink', 'Học tập': 'aqua', 'Giải trí': 'lime', 'Khác': 'gray' };
const TOP = 4;
function Ledger({ ledger, hidden, amount, onOpen, onRecord }: { ledger: HomeLedger; hidden: boolean; amount: Amount; onOpen: (tool: Tool) => void; onRecord: () => void }) {
  const paid = amount(ledger.spent), earned = ledger.income > 0 ? amount(ledger.income) : 'Chưa ghi', size = sized(paid.length > earned.length ? paid : earned, 13, 14);
  const spent = ledger.categories.filter(c => c.spent > 0), top = spent.slice(0, TOP), rest = spent.slice(TOP).reduce((n, c) => n + c.spent, 0);
  return <section className="wh-card wh-ledger" aria-label={`Sổ chi tiêu tháng ${ledger.month}`}>
    <Head onOpen={() => onOpen('ledger')}>Sổ chi tiêu tháng {ledger.month}</Head>
    {ledger.count === 0 ? <div className="wh-empty"><Pic id="notes" later /><span><p>Tháng này chưa ghi khoản nào.</p><button type="button" className="wh-cta" onClick={onRecord}><Plus size={17} aria-hidden="true" />Ghi khoản chi</button></span></div> : <>
      <div className="wh-sums"><p>Đã chi<b data-size={size}>{paid}</b></p><p>Đã thu<b data-size={size}>{earned}</b></p></div>
      {top.length > 0 && <>
        <div className="wh-bar" aria-hidden="true">{top.map(c => <i key={c.category} data-tone={CATEGORY_TONES[c.category]} style={{ flexGrow: c.spent }} />)}{rest > 0 && <i data-tone="gray" style={{ flexGrow: rest }} />}</div>
        <ul className="wh-cats">{top.map(c => <li key={c.category} data-tone={CATEGORY_TONES[c.category]}><Pic id={CATEGORY_PICTURES[c.category]} later /><span>{c.category}<b><Money>{tileMoney(amount(c.spent), c.spent, false, hidden)}</Money></b>{c.limit !== null && c.spent > c.limit && <em>Vượt mức</em>}</span></li>)}</ul>
      </>}
      {(ledger.weekLeft !== null || ledger.over > 0 || ledger.unknown > 0) && <ul className="wh-extra">
        {ledger.weekLeft !== null && <li data-alert={ledger.weekLeft < 0 || undefined}><span>{ledger.weekLeft < 0 ? 'Tuần này đã vượt' : 'Tuần này còn chi được'}</span><b>{amount(Math.abs(ledger.weekLeft))}</b></li>}
        {ledger.over > 0 && <li data-alert=""><span>{ledger.over} danh mục vượt hạn mức</span></li>}
        {ledger.unknown > 0 && <li><span>{ledger.unknown} khoản chi thiếu số tiền</span></li>}
      </ul>}
    </>}
  </section>;
}

// ---------------------------------------------------------------- Cả năm thẻ
/** Số liệu đọc từ cả cuốn sổ, nên chỉ tính lại khi sổ hoặc ngày thay đổi. */
export function useHomeBook(own: readonly LifeItem[], items: readonly LifeItem[], today: string) {
  return useMemo(() => {
    const info = tetInfo(today);
    return { recurring: dueSoon(own, today, 7), month: monthSummary(items, monthOf(today), today), week: weeklyBudget(items, today)?.total ?? null,
      tet: info?.season ? { name: `${info.name} ${info.lunarYear}`, day: info.day, days: info.days, during: info.during } satisfies HomeTet : null };
  }, [own, items, today]);
}
export function WalletHomeCards({ today, hidden, amount, forecast, later, cutoff, outside, due, unknown, tet, ledger, fund, reserved, end, onOpen, onOpenDue, onEditBalance, onAddDue, onRecord }: {
  today: string; hidden: boolean; amount: Amount;
  forecast: Forecast | null; later: { day: string; amount: number } | null; cutoff: string | null; outside: number;
  due: readonly WalletDue[]; unknown: number; tet: HomeTet | null; ledger: HomeLedger | null;
  fund: { title: string; saved: number; target: number | null; progress: number | null }; reserved: number; end: string | null;
  onOpen: (tool: Tool) => void; onOpenDue: (row: WalletDue) => void; onEditBalance: () => void; onAddDue: () => void; onRecord: () => void;
}) {
  return <div className="wh">
    <section className="wh-card wh-week" aria-label="Dự tính 7 ngày">
      <h3 className="wh-tag"><button type="button" onClick={() => onOpen('cash')}>Dự tính 7 ngày<ArrowUpRight size={16} aria-hidden="true" /></button></h3>
      <Pic id="week" className="wh-scene" />
      {forecast ? <Week forecast={forecast} today={today} hidden={hidden} amount={amount} onAddDue={onAddDue} />
        : <div className="wh-ask wh-start"><p>Nhập số tiền hiện có để xem 7 ngày tới còn bao nhiêu.</p><button type="button" className="wh-cta" onClick={onEditBalance}><Plus size={17} aria-hidden="true" />Nhập số tiền</button></div>}
      {later && <button type="button" className="wh-note" onClick={() => onOpen('cash')}>Sau đó thiếu {amount(later.amount)} vào {dayMonth(later.day)}<ChevronRight size={17} aria-hidden="true" /></button>}
      {cutoff && <p className="wh-small">Chỉ tính tới hết kỳ, ngày {dayMonth(cutoff)}.</p>}
      {outside > 0 && <p className="wh-small">Chưa tính {outside} khoản hóa đơn, định kỳ, nợ.</p>}
    </section>

    <Due due={due} unknown={unknown} hidden={hidden} amount={amount} onOpen={onOpen} onOpenDue={onOpenDue} onAddDue={onAddDue} />

    {tet && <section className="wh-card wh-tet" aria-label={`Tết ${tet.name}`}>
      <h3 className="wh-title"><button type="button" className="wh-cover" onClick={() => onOpen('tet')}>Tết {tet.name}</button></h3>
      <strong>{tet.during ? `Mùng ${1 - tet.days}` : `${tet.days} ngày nữa`}</strong>
      <p>{tet.during ? 'Chúc mừng năm mới' : `Mùng 1 là ${weekdayName(tet.day)}, ${dayMonth(tet.day)}`}</p>
      <Pic id="tet" className="wh-gift" later />
    </section>}

    {ledger && <Ledger ledger={ledger} hidden={hidden} amount={amount} onOpen={onOpen} onRecord={onRecord} />}

    <section className="wh-card wh-notes" aria-labelledby="wh-notes">
      <h3 className="wh-title" id="wh-notes">Theo ghi chép</h3>
      <ul>
        <li data-tone="mint"><button type="button" onClick={() => onOpen('fund')}><span className="wh-frame"><Pic id="savings" later /></span><span className="wh-name">{fund.title}<em>{fund.progress === null ? 'Chưa đặt mục tiêu' : hidden || fund.target === null ? `Đạt ${fund.progress}% mục tiêu` : `${fund.progress}% của ${roundMoney(fund.target)}`}</em></span><strong><Money>{amount(fund.saved)}</Money></strong></button></li>
        <li data-tone="violet"><button type="button" onClick={() => onOpen('budget')}><span className="wh-frame"><Pic id="wallet" later /></span><span className="wh-name">Kỳ này cần dành<em>{end ? `Tính đến ${dayMonth(end)}` : 'Chưa chọn ngày cuối kỳ'}</em></span><strong><Money>{amount(reserved)}</Money></strong></button></li>
      </ul>
    </section>
  </div>;
}
