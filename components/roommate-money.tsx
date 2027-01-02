'use client';
// Phần Tiền chung của trang Ở ghép: khoản góp hằng tháng nằm trên một đường ngày, rồi tới ai còn phải gửi ai và các khoản đã chi chung.
// Khoản chung và lần trả ghi thẳng vào nhóm chia tiền của nhà trong Ví, sửa ở đâu cũng là một sổ.
// Kiểu dáng ở app/roommate-bento.css (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
import { useState } from 'react';
import { CalendarCheck, Check, MessageCircle, Pencil, Plus } from 'lucide-react';
import { Close, DayPick, Feet, Field, Head, Hero, More, Row, Title, Toggle, order } from './bento-parts';
import { AddMark, Art, ArtTile, Go, Panel, People, Starts, Who, type Desk } from './roommate-parts';
import { isMe, payBill, saveBill, type BillView } from '../lib/shared-home';
import { billForm, billFormOf, readBillForm, readSpendForm, spendForm, spendFormOf, type BillForm, type SpendForm } from '../lib/shared-home-forms';
import { BILL_STARTS, billNote, called, calledLow, dayMonth, leftWords, lower, moneyLook, owedNote, owedSay, personLook, short, shortDay, units, upper, type Owed } from '../lib/shared-home-look';
import { dayWords, onlyDigits } from '../lib/bento-look';
import { amountOf, vnd } from '../lib/ledger';
import { addGroupExpense, editGroupExpense, removeGroupExpense, settleChange, shares } from '../lib/split-groups';

const FIRST_ROWS = 3;
const settle = (desk: Desk, { from, to }: Owed, amount: number) => desk.save({ money: [settleChange(desk.house.group!.id, desk.today, from, to, amount)] }, `Đã ghi: ${calledLow(desk.house, from)} chuyển ${calledLow(desk.house, to)} ${short(amount)}.`);
function Stop({ view, desk, i }: { view: BillView; desk: Desk; i: number }) {
  const { bill, due, daysLeft, each } = view, look = moneyLook(bill.title);
  return <li style={order(i)}><time dateTime={due}><b>{Number(due.slice(8))}</b><small>{shortDay(due)}</small></time><button type="button" data-tone={look.tone} onClick={() => desk.open({ kind: 'bill', id: view.id })}><span><strong>{bill.title}</strong><small>{called(desk.house, bill.payer)} đóng, mỗi người {short(each)}</small><em data-state={daysLeft < 0 ? 'late' : i === 0 ? 'next' : undefined}>{leftWords(daysLeft)}</em></span><Art name={look.art} size={88} /></button></li>;
}
export function MoneyPart({ desk }: { desk: Desk }) {
  const { bills, house } = desk, group = house.group, spends = group?.expenses ?? [], owed = group?.transfers ?? [], [all, setAll] = useState(false), shown = all ? spends : spends.slice(0, FIRST_ROWS), add = () => desk.open({ kind: 'spend-form', id: null });
  const note = owed.length ? units(`${owed.length} khoản chưa gửi nhau`) : spends.length ? 'Cả nhà đã cân bằng' : bills.length ? units(`${bills.length} khoản hằng tháng`) : 'Chưa có khoản nào';
  if (!bills.length && !spends.length) return <>
    <Head note={note} title="Tiền chung" />
    <Hero tone="green" tag="Bắt đầu" title="Ai trả trước cứ ghi" text="App tính ai chuyển ai, ít lần nhất." art={<Art name="bill" size={172} />} action={<button type="button" className="tq-main" onClick={add}><Plus size={19} strokeWidth={2.4} aria-hidden="true" />Ghi một khoản</button>} />
    <Starts title="Khoản hay chia nhau" rows={[...BILL_STARTS.map(([title, day]) => ({ title, note: 'Hằng tháng, ghi một lần', ...moneyLook(title), onClick: () => desk.open({ kind: 'bill-form', id: null, start: { title, dueDay: String(day) } }) })), { title: 'Giấy, nước rửa chén', note: 'Ai mua trước thì ghi', ...moneyLook('nước rửa chén'), onClick: () => desk.open({ kind: 'spend-form', id: null, start: { title: 'Giấy, nước rửa chén' } }) }]} />
  </>;
  return <>
    <Head note={note} title="Tiền chung" />
    <ol className="og-road">{bills.map((view, i) => <Stop key={view.id} view={view} desk={desk} i={i} />)}
      <li style={order(bills.length)}><time aria-hidden="true"><Plus size={20} strokeWidth={2.6} /></time><button type="button" className="og-add-stop" onClick={() => desk.open({ kind: 'bill-form', id: null })}><span><strong>Thêm khoản hằng tháng</strong><small>{bills.length ? 'Ghi một lần, tháng nào cũng hiện' : 'Tiền nhà, điện, nước, mạng'}</small></span></button></li></ol>
    {owed.length > 0 && <section className="tq-card og-owed"><h3>Còn phải gửi nhau</h3><ul>{owed.map(row => <li key={row.from + row.to}><button type="button" className="og-open" onClick={() => desk.open({ kind: 'owed', from: row.from, to: row.to })}><Who house={house} name={row.from} /><span><strong>{owedSay(house, row)}</strong><small>{vnd(Math.round(row.amount))}</small></span></button><button type="button" className="tq-main tq-small" aria-label={`${owedSay(house, row)}: ${isMe(house, row.from) ? 'đã gửi' : 'đã nhận'}`} onClick={() => settle(desk, row, row.amount)}>{isMe(house, row.from) ? 'Đã gửi' : 'Đã nhận'}</button></li>)}</ul></section>}
    <Title side={group && <More onClick={desk.openWallet} label="Mở nhóm của nhà trong Ví">Mở trong Ví</More>}>Đã chi chung</Title>
    <ul className="tq-list">{shown.map((row, i) => { const look = moneyLook(row.data.title); return <Row key={row.id} i={i} picture={<ArtTile name={look.art} tone={look.tone} />} title={upper(row.data.title)} note={`${called(house, row.data.payer)} trả, ${lower(dayWords(row.day!, desk.today))}`} side={<em className="og-sum">{short(row.data.amount)}</em>} onClick={() => desk.open({ kind: 'spend', id: row.id })} />; })}
      {!spends.length && <Row picture={<ArtTile name="bill" tone="green" />} title="Ghi khoản đầu tiên" note="Ai trả trước cứ ghi, app tính ai chuyển ai" side={<AddMark />} onClick={add} />}</ul>
    {!all && spends.length > FIRST_ROWS && <button type="button" className="tq-plain hk-wide" onClick={() => setAll(true)}>Xem thêm {units(`${spends.length - FIRST_ROWS} khoản`)}</button>}
  </>;
}

// ---------------------------------------------------------------- Khoản hằng tháng
export function BillPanel({ id, desk }: { id: string; desk: Desk }) {
  const view = desk.bills.find(row => row.id === id), { house } = desk;
  if (!view) return null;
  const { bill, due, daysLeft, each } = view, look = moneyLook(bill.title), payer = calledLow(house, bill.payer);
  return <Panel title={bill.title} tone={look.tone} cover={{ tag: leftWords(daysLeft), note: `Ngày ${bill.dueDay} mỗi tháng`, art: <Art name={look.art} size={124} /> }} onClose={desk.back}
    footer={<><button type="button" className="tq-soft" onClick={() => desk.open({ kind: 'write', title: 'Nhắc cả nhà', text: billNote(view, house) })}>Nhắc cả nhà</button><button type="button" className="tq-main" onClick={() => desk.swap({ kind: 'spend-form', id: null, start: { title: bill.title, amount: String(bill.amount), payer: bill.payer, billId: id } })}><Check size={19} strokeWidth={2.5} aria-hidden="true" />Đã đóng</button></>}>
    <dl className="og-sums"><div><dt>Cả nhà</dt><dd>{vnd(bill.amount)}</dd></div><div><dt>Mỗi người</dt><dd>{vnd(Math.ceil(each))}</dd></div></dl>
    <div className="og-payer"><Who house={house} name={bill.payer} /><span><strong>{upper(payer)} đứng ra đóng</strong><small>{daysLeft > 0 ? `Mọi người chuyển cho ${payer} trước ngày ${dayMonth(due)}` : `Ai chưa chuyển thì chuyển cho ${payer} trong hôm nay`}</small></span></div>
    <Go Icon={CalendarCheck} title="Chỉ đánh dấu đã đóng" note="Không ghi khoản chung, hẹn lại tháng sau" onClick={() => { if (desk.save({ home: [payBill(view)] }, `Đã đánh dấu ${lower(bill.title)} đóng xong.`)) desk.back(); }} />
    <Go Icon={Pencil} title="Sửa khoản này" note="Số tiền, ngày đóng, ai đứng ra đóng" onClick={() => desk.open({ kind: 'bill-form', id })} />
  </Panel>;
}
export function BillFormPanel({ id, start, desk }: { id: string | null; start?: Partial<BillForm>; desk: Desk }) {
  const { house } = desk, view = id ? desk.bills.find(row => row.id === id) : undefined, [form, setForm] = useState<BillForm>(() => view ? billFormOf(view) : billForm(house, start)), [error, setError] = useState('');
  const set = (part: Partial<BillForm>) => { setForm(now => ({ ...now, ...part })); setError(''); }, amount = amountOf(form.amount), title = view?.bill.title ?? form.title, look = moneyLook(form.title);
  const save = () => { const read = readBillForm(form); if ('error' in read) { setError(read.error); return; } if (desk.save({ home: [saveBill(view ?? null, read, desk.today)] }, id ? 'Đã lưu.' : `Đã thêm ${lower(read.title)}.`)) { desk.show('money'); desk.back(); } };
  return <Panel title={id ? 'Sửa khoản hằng tháng' : 'Khoản hằng tháng'} className="hk-form" error={error} onClose={desk.back} footer={id
    ? <Feet ask={`Xoá ${lower(title)} khỏi khoản hằng tháng? Khoản chung đã ghi vẫn giữ.`} onRemove={() => desk.save({ home: [{ id, deleted: true }] }, `Đã xoá ${lower(title)}.`)}><button type="button" className="tq-main" onClick={save}>Lưu</button></Feet>
    : <><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}><Check size={19} strokeWidth={2.5} aria-hidden="true" />Lưu</button></>}>
    <div className="og-named"><ArtTile name={look.art} tone={look.tone} size={58} /><Field label="Khoản gì" className="tq-field-name"><input maxLength={60} value={form.title} placeholder="Tiền nhà, điện, mạng" onChange={event => set({ title: event.target.value })} /></Field></div>
    <div className="tq-pair"><Field label="Cả nhà đóng"><input inputMode="text" autoComplete="off" maxLength={20} value={form.amount} placeholder="450k" onChange={event => set({ amount: event.target.value })} /></Field><Field label="Ngày mấy"><input inputMode="numeric" autoComplete="off" value={form.dueDay} placeholder="5" onChange={event => set({ dueDay: onlyDigits(event.target.value, 2) })} /></Field></div>
    <p className="tq-note" role="status">{amount ? `Mỗi người ${vnd(Math.ceil(amount / Math.max(1, house.people.length)))}. Tháng nào khác số thì sửa lúc đánh dấu đã đóng.` : 'Ghi số tiền là thấy phần mỗi người.'}</p>
    <People desk={desk} label="Ai đứng ra đóng" value={form.payer} onPick={payer => set({ payer })} />
  </Panel>;
}

// ---------------------------------------------------------------- Khoản chung
export function SpendPanel({ id, desk }: { id: string; desk: Desk }) {
  const { house } = desk, row = house.group?.expenses.find(other => other.id === id);
  if (!row) return null;
  const look = moneyLook(row.data.title), mine = row.data.expenseId ? 'Phần của bạn đã ghi vào Thu chi.' : 'Phần của bạn chưa ghi vào Thu chi.';
  return <Panel title={upper(row.data.title)} tone={look.tone} cover={{ tag: dayWords(row.day!, desk.today), note: `${called(house, row.data.payer)} trả ${vnd(row.data.amount)}`, art: <Art name={look.art} size={124} /> }} onClose={desk.back}
    footer={<><button type="button" className="tq-soft" onClick={() => desk.open({ kind: 'spend-form', id })}><Pencil size={18} strokeWidth={2.3} aria-hidden="true" />Sửa</button><button type="button" className="tq-main" onClick={desk.back}>Đã rõ</button></>}>
    <h4 className="hk-sub">Phần của từng người</h4>
    <ul className="og-rows">{shares(row.data.amount, row.data.participants).map(([name, part]) => <li key={name}><Who house={house} name={name} /><strong>{called(house, name)}</strong><span>{vnd(part)}</span></li>)}</ul>
    <p className="tq-note">{row.data.participants.some(name => isMe(house, name)) ? `${mine} ` : ''}Khoản này nằm trong nhóm {house.group!.group.name} ở Ví, sửa ở đâu cũng khớp nhau.</p>
  </Panel>;
}
export function SpendFormPanel({ id, start, desk }: { id: string | null; start?: Partial<SpendForm>; desk: Desk }) {
  const { house, today, money } = desk, group = house.group, row = id ? group?.expenses.find(other => other.id === id) : undefined, [form, setForm] = useState<SpendForm>(() => row ? spendFormOf(row, money) : spendForm(house, today, start)), [error, setError] = useState('');
  const set = (part: Partial<SpendForm>) => { setForm(now => ({ ...now, ...part })); setError(''); }, amount = amountOf(form.amount), count = form.participants.length, look = moneyLook(form.title), bill = desk.bills.find(view => view.id === form.billId), mine = form.participants.some(name => isMe(house, name));
  if (!group) return null;
  const save = () => {
    const read = readSpendForm(form);
    if ('error' in read) { setError(read.error); return; }
    const spent = row ? editGroupExpense(money, group, row, form.day, read) : addGroupExpense(group, form.day, read);
    if (desk.save({ money: spent, home: bill ? [payBill(bill)] : [] }, id ? 'Đã lưu.' : `Đã ghi ${lower(read.title)}, ${short(read.amount)}.`)) { desk.show('money'); desk.back(); }
  };
  return <Panel title={id ? 'Sửa khoản chung' : bill ? `Đã đóng ${lower(bill.bill.title)}` : 'Ghi khoản chung'} className="hk-form" error={error} onClose={desk.back} footer={row
    ? <Feet ask={`Xoá ${lower(row.data.title)}${row.data.expenseId ? ' và phần đã ghi vào Thu chi' : ''}?`} onRemove={() => desk.save({ money: removeGroupExpense(row) }, `Đã xoá ${lower(row.data.title)}.`)}><button type="button" className="tq-main" onClick={save}>Lưu</button></Feet>
    : <><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}><Check size={19} strokeWidth={2.5} aria-hidden="true" />Lưu</button></>}>
    <div className="og-named"><ArtTile name={look.art} tone={look.tone} size={58} /><Field label="Mua gì, đóng gì" className="tq-field-name"><input maxLength={80} value={form.title} placeholder="Gạo, giấy, tiền điện" onChange={event => set({ title: event.target.value })} /></Field></div>
    <Field label="Bao nhiêu"><input inputMode="text" autoComplete="off" maxLength={20} value={form.amount} placeholder="300k" onChange={event => set({ amount: event.target.value })} /></Field>
    <People desk={desk} label="Ai trả trước" value={form.payer} onPick={payer => set({ payer })} extra={[form.payer]} />
    <People desk={desk} label="Chia cho ai" value={form.participants} onPick={name => set({ participants: form.participants.includes(name) ? form.participants.filter(other => other !== name) : [...form.participants, name] })} extra={row?.data.participants} />
    <p className="tq-note" role="status">{amount && count ? `Chia ${count}, mỗi người ${vnd(Math.ceil(amount / count))}.` : 'Ghi số tiền là thấy phần mỗi người.'}{bill ? ` Lưu xong, ${lower(bill.bill.title)} hẹn lại tháng sau.` : ''}</p>
    <DayPick label="Hôm nào" value={form.day} today={today} onPick={day => set({ day })} />
    {mine && <Toggle on={form.logMine} onPick={logMine => set({ logMine })}>Ghi phần của bạn vào Thu chi</Toggle>}
  </Panel>;
}

// ---------------------------------------------------------------- Ai chuyển ai
export function OwedPanel({ from, to, desk }: { from: string; to: string; desk: Desk }) {
  const { house } = desk, row = house.group?.transfers.find(other => other.from === from && other.to === to), [part, setPart] = useState(false), [text, setText] = useState(''), [error, setError] = useState('');
  if (!row) return null;
  const mine = isMe(house, from), look = personLook(house, from), full = Math.round(row.amount);
  const save = () => { const amount = part ? amountOf(text) : full; if (!amount) { setError('Ghi số tiền đã gửi, ví dụ 50k.'); return; } if (settle(desk, row, amount)) desk.back(); };
  return <Panel title={owedSay(house, row)} tone={look.tone} error={error} cover={{ tag: 'Chưa gửi', note: vnd(full), art: <Art name={look.art} size={124} /> }} onClose={desk.back}
    footer={<><button type="button" className="tq-soft" onClick={() => desk.open({ kind: 'write', title: mine ? `Nhắn ${calledLow(house, to)}` : `Nhắc ${calledLow(house, from)}`, text: owedNote(house, row) })}><MessageCircle size={18} strokeWidth={2.3} aria-hidden="true" />{mine ? 'Nhắn trước' : 'Nhắc khéo'}</button><button type="button" className="tq-main" onClick={save}><Check size={19} strokeWidth={2.5} aria-hidden="true" />{mine ? 'Đã gửi' : 'Đã nhận'}</button></>}>
    <p className="tq-say">Cộng mọi khoản chung rồi trừ phần đã trả, {calledLow(house, from)} chỉ cần chuyển một lần này là xong.{!mine && !isMe(house, to) ? ` Khoản này giữa ${calledLow(house, from)} và ${calledLow(house, to)}, bạn ghi lại khi hai người đã gửi nhau.` : ''}</p>
    {part ? <Field label={mine ? 'Bạn đã gửi bao nhiêu' : `${called(house, from)} đã gửi bao nhiêu`}><input inputMode="text" autoComplete="off" maxLength={20} value={text} placeholder={short(full)} onChange={event => { setText(event.target.value); setError(''); }} /></Field>
      : <button type="button" className="tq-soft tq-full" onClick={() => setPart(true)}>Mới gửi một phần</button>}
  </Panel>;
}
