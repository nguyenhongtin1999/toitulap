'use client';
// Ví · Năm thẻ dưới thẻ số dư, theo mẫu người dùng đã chọn ngày 25/12/2026: Dự tính 7 ngày (thẻ tím nhạt, mỗi ngày một ô hình), Sắp đến hạn
// (mỗi khoản một ô, hình ở trên bên trái, nhãn hạn ở dưới bên phải), Tết (thẻ đỏ), Sổ chi tiêu (thanh màu và các danh mục lớn nhất), Theo ghi chép. Kiểu dáng ở app/wallet-home-cards.css.
// Chỉ trình bày số người dùng đã ghi: khoản chưa có số tiền không tính là 0, mọi số tiền đi qua `amount` hoặc tự che khi `hidden`.
// Ví chưa ghi gì hay mới ghi một hai khoản vẫn giữ nguyên khung ấy: đủ bảy ngày, đủ ba ô khoản, đủ bốn ô danh mục. Ô chưa có số liệu là lời mời nhập, không bao giờ là số giả.
import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowUpRight, ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { compactMoney, dayMonth, dayName, dayPhrase, roundMoney, weekdayName, weekdayShort, type weekForecast } from '../lib/wallet-widget';
import { dayIdeas, dueIdeas, regularPictures, type DueIdea, type DueTone, type WalletDue } from '../lib/wallet-due';
import { CATEGORY_PICTURES, PICTURES, linePicture, pictureFit, type PictureId } from '../lib/wallet-picture';
import { dueSoon, recurSoon } from '../lib/commitments';
import { monthOf, monthSummary, type MonthSummary } from '../lib/ledger';
import type { LifeItem } from '../lib/life-spaces';
import { weeklyBudget } from '../lib/money-insights';
import { tetInfo } from '../lib/money-long';

type Tool = 'cash' | 'budget' | 'fund' | 'small' | 'ledger' | 'tet';
type Forecast = ReturnType<typeof weekForecast>;
type Amount = (n: number | null) => string;
type AddDue = (start?: { title?: string; day?: string }) => void;
type Category = HomeLedger['categories'][number]['category'];
export type HomeLedger = { month: number; count: number; income: number; spent: number; unknown: number; over: number; weekLeft: number | null; categories: MonthSummary['categories'] };
export type HomeTet = { name: string; day: string; days: number; during: boolean };

/** Hình minh hoạ: chỉ để nhận ra nhanh, nên trình đọc màn hình bỏ qua. Hình ở các thẻ dưới tải sau (`later`) nhưng không chờ tới lúc cuộn tới,
    vì Safari chỉ bắt đầu tải hình `lazy` khi nó đã hiện trong khung cuộn, ô sẽ trống một nhịp. */
export function Pic({ id, className, later, style }: { id: PictureId; className?: string; later?: boolean; style?: CSSProperties }) {
  const { src, width, height } = PICTURES[id];
  return <img className={className ? `wh-pic ${className}` : 'wh-pic'} src={src} width={width} height={height} style={style} alt="" aria-hidden="true" draggable={false} decoding="async" fetchPriority={later ? 'low' : undefined} />;
}
/** Hình ở góc trên trái ô Sắp đến hạn: cỡ và chỗ đặt tính sẵn, CSS co theo bề ngang máy. */
const fitStyle = (id: PictureId) => { const { width, left, top } = pictureFit(id); return { '--pw': width, '--px': left, '--py': top } as CSSProperties; };
/** Một số tiền: chữ ₫ nhỏ hơn con số để đọc số trước. */
export const Money = ({ children }: { children: string }) => children.endsWith('₫') ? <>{children.slice(0, -1).trimEnd()}<small>₫</small></> : <>{children}</>;
/** Số dài thì chữ nhỏ lại để vẫn trọn một dòng (187.500.000 ₫ là 13 ký tự). */
const sized = (text: string, m = 13, s = 15) => text.length >= s ? 's' : text.length >= m ? 'm' : undefined;
const signed = (n: number) => n < 0 ? '−' : n > 0 ? '+' : '';
/** Nhãn hạn hình tấm vé, cùng nét cắt với nhãn ở trang Hôm nay và Mặc gì. Mọi nhãn cao bằng nhau; chữ dài hoặc có chữ M thì vé dài thêm
    để chữ không chạm nét cắt hai bên. */
const ticketWidth = (lines: readonly string[]) => Math.max(...lines.map(line => line.length > 7 ? 168 : /m/i.test(line) ? 156 : 144));
export function Ticket({ lines, tone }: { lines: readonly [string, string]; tone: DueTone | 'done' }) {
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
// Chạm ngày có khoản để đầu thẻ nói ngày đó còn bao nhiêu và chân thẻ nêu từng khoản; chạm lại để về cuối tuần. Ngày chưa có khoản không để trống:
// ô có hình một khoản quen thuộc và chữ “Thêm”, nền trong để không lẫn với khoản thật (nền trắng). Chưa nhập số dư (`known` là false) thì chỗ của con số là nút nhập.
function Week({ plan, known, today, hidden, amount, onEditBalance, onAddDue }: { plan: Forecast; known: boolean; today: string; hidden: boolean; amount: Amount; onEditBalance: () => void; onAddDue: AddDue }) {
  const [picked, setPicked] = useState<string | null>(null);
  const { days } = plan, lines = days.flatMap(d => d.lines), watch = known ? plan.watch : null, chosen = days.find(d => d.day === picked && d.lines.length) ?? null, shown = chosen ?? days[days.length - 1]!, left = amount(Math.abs(shown.value)), short = known && shown.value < 0;
  const total = (income: boolean) => lines.reduce((n, l) => l.amount !== null && l.amount > 0 === income ? n + Math.abs(l.amount) : n, 0), brief = (n: number) => hidden ? '••••' : roundMoney(n);
  const watchDay = watch && (watch.day === days[0]!.day ? 'ngày mai' : weekdayName(watch.day));
  const stats: [string, string][] = [[brief(total(true)), 'Sắp thu'], [brief(total(false)), 'Sắp chi'], watch ? [brief(watch.value), `${watch.value < 0 ? 'Thiếu' : 'Ít nhất'}, ${watchDay}`] : [`${lines.length} khoản`, 'Trong 7 ngày']];
  const ideas = dayIdeas(days.filter(d => !d.lines.length).map(d => d.day), new Set(lines.map(linePicture)));
  const spoken = (d: Forecast['days'][number]) => !known ? 'chưa nhập số dư' : hidden ? 'số dư đang ẩn' : `${d.value < 0 ? 'thiếu' : 'còn'} ${amount(Math.abs(d.value))}`;
  return <>
    <div className="wh-say" aria-live="polite"><p>{dayPhrase(shown.day, today)} {short ? 'thiếu' : !known || lines.length ? 'còn' : 'vẫn còn'}</p>
      {known ? <strong data-short={short || undefined} data-size={sized(left)}>{left}</strong> : <button type="button" className="wh-enter" aria-label="Nhập số tiền hiện có để xem còn bao nhiêu" onClick={onEditBalance}>Nhập số tiền<Plus aria-hidden="true" /></button>}</div>
    <div className="wh-strip" role="group" aria-label="Bảy ngày tới">{days.map(d => {
      const head = <span className="wh-day">{weekdayShort(d.day)}<b>{Number(d.day.slice(8))}</b></span>;
      if (!d.lines.length) {
        const idea = ideas.get(d.day)!;
        return <button type="button" key={d.day} aria-label={`${dayName(d.day)}: ${spoken(d)}, chưa có khoản nào. Thêm khoản, ví dụ ${idea.title}`} onClick={() => onAddDue({ day: d.day, title: idea.title })}>{head}<span className="wh-tile" data-tone="idea"><Pic id={idea.picture} /><b>Thêm</b></span></button>;
      }
      const priced = d.lines.filter(l => l.amount !== null), sum = priced.reduce((n, l) => n + l.amount!, 0), late = d.lines.some(l => l.day < today);
      const lead = d.lines.reduce((a, l) => Math.abs(l.amount ?? 0) > Math.abs(a.amount ?? 0) ? l : a);
      return <button type="button" key={d.day} aria-pressed={d.day === picked} onClick={() => setPicked(d.day === picked ? null : d.day)}
        aria-label={`${dayName(d.day)}: ${spoken(d)}. ${d.lines.map(l => l.title || 'Khoản chưa đặt tên').join(', ')}`}>
        {head}
        <span className="wh-tile" data-tone={sum > 0 ? 'in' : late ? 'late' : undefined}><Pic id={linePicture(lead)} />{d.lines.length > 1 && <i>{d.lines.length}</i>}<b>{hidden ? '••' : priced.length ? <>{signed(sum)}<Short value={sum} /></> : '? ₫'}</b></span>
      </button>;
    })}</div>
    {chosen ? <ul className="wh-foot wh-lines">{chosen.lines.map(l => <li key={l.id}><span>{l.title || 'Khoản chưa đặt tên'}{l.day < today && <em> trễ từ {dayMonth(l.day)}</em>}</span><b>{l.amount === null ? 'Chưa có số tiền' : <>{signed(l.amount)}{amount(Math.abs(l.amount))}</>}</b></li>)}</ul>
      : <div className="wh-foot wh-stats">{stats.map(([value, label]) => <p key={label} data-short={label.startsWith('Thiếu') || undefined}><b>{value}</b>{label}</p>)}</div>}
  </>;
}

// ---------------------------------------------------------------- Sắp đến hạn
/** Tên xuống dòng thì “tháng 12” đi liền nhau, không để số lẻ loi ở dòng dưới. */
const tidy = (title: string) => title.replace(/(tháng|kỳ|quý)\s+(?=\d)/giu, '$1\u00a0');
const ROW = 3, DUE_TONES = ['violet', 'yellow', 'sky', 'peach'], IDEA_TONES = ['sky', 'violet', 'yellow', 'peach'];
// Ô hẹp: số từ mười triệu, hoặc có dấu cộng từ một triệu, viết theo triệu để không tràn; chạm vào là thấy số đầy đủ.
const tileMoney = (text: string, value: number, income: boolean, hidden: boolean) => !hidden && text.length + Number(income) > 11 ? roundMoney(value) : text;
const TileMoney = ({ text, income }: { text: string; income: boolean }) => <strong data-size={sized(income ? `+${text}` : text, 11, 12)}>{income && '+'}<Money>{text}</Money></strong>;
function DueTile({ tone, picture, ticket, due = 'soon', name, label, onClick, children }: { tone: string; picture: PictureId; ticket: readonly [string, string]; due?: DueTone; name: string; label: string; onClick: () => void; children: ReactNode }) {
  return <button type="button" data-tone={tone} aria-label={label} onClick={onClick}>
    <span className="wh-art"><Pic id={picture} style={fitStyle(picture)} /><Ticket lines={ticket} tone={due} /></span>
    <span className="wh-info"><span className="wh-name">{tidy(name)}</span>{children}</span>
  </button>;
}
function Due({ due, ideas, unknown, hidden, amount, onOpen, onOpenDue, onAddDue }: { due: readonly WalletDue[]; ideas: readonly DueIdea[]; unknown: number; hidden: boolean; amount: Amount; onOpen: (tool: Tool) => void; onOpenDue: (row: WalletDue) => void; onAddDue: AddDue }) {
  const [all, setAll] = useState(false), rows = all ? due : due.slice(0, ROW), long = due.length > ROW;
  let next = 0;
  const tones = rows.map(row => row.tone === 'late' ? 'late' : row.income ? 'mint' : DUE_TONES[next++ % DUE_TONES.length]!);
  // Hàng cuối luôn đủ ba ô: chỗ chưa có khoản là ô mời thêm, màu khác các ô cùng hàng.
  const last = rows.length % ROW, spare = rows.length && !last ? 0 : ROW - last, free = IDEA_TONES.filter(tone => !tones.slice(rows.length - last).includes(tone));
  return <section className="wh-card wh-due" aria-labelledby="wh-due">
    <div className="wh-head"><h3 className="wh-title" id="wh-due">Sắp đến hạn</h3>
      {long && <button type="button" className="wh-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Thu gọn' : <span>Xem cả {due.length}<i> khoản</i></span>}<ChevronDown size={17} aria-hidden="true" /></button>}
      <button type="button" className="wh-new" data-round={long || undefined} aria-label="Thêm khoản mới" onClick={() => onAddDue()}><Plus size={16} aria-hidden="true" />{!long && 'Thêm mới'}</button></div>
    <ul className="wh-tickets">
      {rows.map((row, i) => <li key={row.key}><DueTile tone={tones[i]!} picture={row.picture} ticket={row.ticket} due={row.tone} name={row.title} onClick={() => onOpenDue(row)}
        label={`${row.title}, ${row.label}, ${row.amount === null ? 'chưa có số tiền' : `${row.income ? 'thu ' : ''}${amount(row.amount)}`}`}>
        {row.amount === null ? <span className="wh-fill">Nhập số tiền</span> : <TileMoney text={tileMoney(amount(row.amount), row.amount, row.income, hidden)} income={row.income} />}</DueTile></li>)}
      {ideas.slice(0, spare).map((idea, i) => <li key={idea.title} data-idea=""><DueTile tone={free[i]!} picture={idea.picture} ticket={['Chọn', 'ngày']} name={idea.title} label={`Thêm ${idea.title}`} onClick={() => onAddDue({ title: idea.title })}><span className="wh-plus"><Plus size={16} aria-hidden="true" />Thêm</span></DueTile></li>)}
    </ul>
    {unknown > 0 && <button type="button" className="wh-note" onClick={() => onOpen('budget')}>{unknown} khoản cần dành chưa có số tiền<ChevronRight size={17} aria-hidden="true" /></button>}
  </section>;
}

// ---------------------------------------------------------------- Sổ chi tiêu
// Màu gắn với danh mục, không theo thứ hạng: tháng nào Ăn uống cũng vàng, Nhà ở cũng xanh trời.
export const CATEGORY_TONES: Record<Category, string> = { 'Ăn uống': 'yellow', 'Đi lại': 'peach', 'Nhà ở': 'sky', 'Mua sắm': 'violet', 'Hóa đơn': 'mint', 'Sức khỏe': 'pink', 'Học tập': 'aqua', 'Giải trí': 'lime', 'Khác': 'gray' };
// Luôn đủ bốn ô: tháng chưa ghi hoặc mới có vài danh mục thì các ô còn lại là lối ghi nhanh đúng danh mục đó.
const TOP = 4, COMMON: readonly Category[] = ['Nhà ở', 'Ăn uống', 'Hóa đơn', 'Mua sắm'];
function Ledger({ ledger, hidden, amount, onOpen, onRecord }: { ledger: HomeLedger; hidden: boolean; amount: Amount; onOpen: (tool: Tool) => void; onRecord: (category: Category) => void }) {
  const paid = ledger.count ? amount(ledger.spent) : 'Chưa ghi', earned = ledger.income > 0 ? amount(ledger.income) : 'Chưa ghi', size = sized(paid.length > earned.length ? paid : earned, 13, 14);
  const spent = ledger.categories.filter(c => c.spent > 0), top = spent.slice(0, TOP), rest = spent.slice(TOP).reduce((n, c) => n + c.spent, 0), idle = COMMON.filter(c => !top.some(t => t.category === c)).slice(0, TOP - top.length);
  return <section className="wh-card wh-ledger" aria-label={`Sổ chi tiêu tháng ${ledger.month}`}>
    <Head onOpen={() => onOpen('ledger')}>Sổ chi tiêu tháng {ledger.month}</Head>
    <div className="wh-sums"><p>Đã chi<b data-size={size}>{paid}</b></p><p>Đã thu<b data-size={size}>{earned}</b></p></div>
    <div className="wh-bar" aria-hidden="true">{top.length ? top.map(c => <i key={c.category} data-tone={CATEGORY_TONES[c.category]} style={{ flexGrow: c.spent }} />) : idle.map(c => <i key={c} data-tone={CATEGORY_TONES[c]} data-idle="" style={{ flexGrow: 1 }} />)}{rest > 0 && <i data-tone="gray" style={{ flexGrow: rest }} />}</div>
    <ul className="wh-cats">
      {top.map(c => <li key={c.category} data-tone={CATEGORY_TONES[c.category]}><span className="wh-cat"><Pic id={CATEGORY_PICTURES[c.category]} later /><span>{c.category}<b><Money>{tileMoney(amount(c.spent), c.spent, false, hidden)}</Money></b>{c.limit !== null && c.spent > c.limit && <em>Vượt mức</em>}</span></span></li>)}
      {idle.map(c => <li key={c} data-tone={CATEGORY_TONES[c]}><button type="button" className="wh-cat" aria-label={`Ghi khoản chi ${c}`} onClick={() => onRecord(c)}><Pic id={CATEGORY_PICTURES[c]} later /><span>{c}<b className="wh-plus"><Plus size={15} aria-hidden="true" />Ghi chi</b></span></button></li>)}
    </ul>
    {(ledger.weekLeft !== null || ledger.over > 0 || ledger.unknown > 0) && <ul className="wh-extra">
      {ledger.weekLeft !== null && <li data-alert={ledger.weekLeft < 0 || undefined}><span>{ledger.weekLeft < 0 ? 'Tuần này đã vượt' : 'Tuần này còn chi được'}</span><b>{amount(Math.abs(ledger.weekLeft))}</b></li>}
      {ledger.over > 0 && <li data-alert=""><span>{ledger.over} danh mục vượt hạn mức</span></li>}
      {ledger.unknown > 0 && <li><span>{ledger.unknown} khoản chi thiếu số tiền</span></li>}
    </ul>}
  </section>;
}

// ---------------------------------------------------------------- Cả năm thẻ
/** Số liệu đọc từ cả cuốn sổ, nên chỉ tính lại khi sổ hoặc ngày thay đổi. */
export function useHomeBook(own: readonly LifeItem[], items: readonly LifeItem[], today: string) {
  return useMemo(() => {
    const info = tetInfo(today);
    return { recurring: [...dueSoon(own, today, 7), ...recurSoon(own, today)].sort((a, b) => a.due.date.localeCompare(b.due.date) || a.title.localeCompare(b.title, 'vi')), regular: regularPictures(own), month: monthSummary(items, monthOf(today), today), week: weeklyBudget(items, today)?.total ?? null,
      tet: info?.season ? { name: `${info.name} ${info.lunarYear}`, day: info.day, days: info.days, during: info.during } satisfies HomeTet : null };
  }, [own, items, today]);
}
export function WalletHomeCards({ today, hidden, amount, plan, known, later, cutoff, outside, due, regular, unknown, tet, ledger, fund, reserved, end, onOpen, onOpenDue, onEditBalance, onAddDue, onRecord }: {
  today: string; hidden: boolean; amount: Amount;
  plan: Forecast; known: boolean; later: { day: string; amount: number } | null; cutoff: string | null; outside: number;
  due: readonly WalletDue[]; regular: readonly PictureId[]; unknown: number; tet: HomeTet | null; ledger: HomeLedger | null;
  fund: { title: string; saved: number; target: number | null; progress: number | null }; reserved: number; end: string | null;
  onOpen: (tool: Tool) => void; onOpenDue: (row: WalletDue) => void; onEditBalance: () => void; onAddDue: AddDue; onRecord: (category: Category) => void;
}) {
  const ideas = dueIdeas(new Set([...due.map(row => row.picture), ...regular]), tet !== null);
  return <div className="wh">
    <section className="wh-card wh-week" aria-label="Dự tính 7 ngày">
      <h3 className="wh-tag"><button type="button" onClick={() => onOpen('cash')}>Dự tính 7 ngày<ArrowUpRight size={16} aria-hidden="true" /></button></h3>
      <Pic id="week" className="wh-scene" />
      <Week plan={plan} known={known} today={today} hidden={hidden} amount={amount} onEditBalance={onEditBalance} onAddDue={onAddDue} />
      {later && <button type="button" className="wh-note" onClick={() => onOpen('cash')}>Sau đó thiếu {amount(later.amount)} vào {dayMonth(later.day)}<ChevronRight size={17} aria-hidden="true" /></button>}
      {cutoff && <p className="wh-small">Chỉ tính tới hết kỳ, ngày {dayMonth(cutoff)}.</p>}
      {outside > 0 && <p className="wh-small">Chưa tính {outside} khoản hóa đơn, định kỳ, nợ.</p>}
    </section>

    <Due due={due} ideas={ideas} unknown={unknown} hidden={hidden} amount={amount} onOpen={onOpen} onOpenDue={onOpenDue} onAddDue={onAddDue} />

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
