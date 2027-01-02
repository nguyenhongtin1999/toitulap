'use client';
// Phần Nhà mình của trang Ở ghép: mỗi chuyện một ô màu, việc của bạn là ô lớn nhất; cùng các bảng của người ở cùng, khách ghé và bảng thêm.
// Kiểu dáng ở app/roommate-bento.css (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
import { useState } from 'react';
import { Check, MessageCircle, Pencil, Share2, UserPlus } from 'lucide-react';
import { Chips, Close, Feet, Field, Head, More, Options, Row, Title, order } from './bento-parts';
import { Art, ArtTile, Panel, People, finish, type Desk, type Sheet } from './roommate-parts';
import { addPerson, chooseHouse, isMe, myTurns, removePerson, renamePerson, sameName, saveGuest, turnsDone, type GuestView } from '../lib/shared-home';
import { guestForm, guestFormOf, readGuestForm, readPersonName, type GuestForm } from '../lib/shared-home-forms';
import { SLIPPERS_ROW, called, calledLow, guestNote, guestStay, lower, moneyLook, nextSay, personLook, quietNow, ruleLine, ruleLook, ruleTitle, seatLook, short, spanWords, TOPICS, turnSay, turnWhen, units, whenWords, type Look } from '../lib/shared-home-look';
import { dayDiff, shiftDay } from '../lib/habits';
import { vnd } from '../lib/ledger';

export const ShareRules = ({ desk }: { desk: Desk }) => desk.rules.some(rule => rule.agreed) ? <button type="button" className="hk-round" aria-label="Gửi quy ước cho cả nhà" onClick={() => desk.open({ kind: 'card' })}><Share2 size={21} strokeWidth={2.3} aria-hidden="true" /></button> : undefined;
export const OwnBook = () => <p className="tq-note">Đây là sổ riêng của bạn, app không gửi gì cho ai. Muốn cả nhà cùng biết thì bấm gửi.</p>;

// ---------------------------------------------------------------- Các ô của Nhà mình
type Tile = { key: string; look: Look; label: string; big?: string; unit?: string; words?: string; note: string; onClick: () => void };
function TurnTile({ desk }: { desk: Desk }) {
  const { house, turns, hour, today } = desk, mine = myTurns(turns), view = mine[0];
  if (view) { const { length } = view.turn.title, size = length > 30 ? 's' : length > 11 ? 'm' : undefined; return <section className="og-tile og-mine" data-tone="mint" data-size={size}><button type="button" className="og-open" onClick={() => desk.open({ kind: 'turn', id: view.id })}><small>{turnWhen(view, hour)}, {mine.length > 1 ? units(`bạn có ${mine.length} việc`) : 'tới lượt bạn'}</small><strong>{view.turn.title}</strong><em>{nextSay(view, house, today)}.</em></button><Art name={view.turn.art} size={148} /><button type="button" className="og-tick" aria-label={`Đánh dấu xong: ${view.turn.title}`} onClick={() => finish(desk, view)}><Check size={23} strokeWidth={2.8} aria-hidden="true" /></button></section>; }
  const next = turns[0];
  return <section className="og-tile og-mine" data-tone="green" data-size={next ? undefined : 'm'}><button type="button" className="og-open" onClick={() => desk.open(next ? { kind: 'turn', id: next.id } : { kind: 'turn-form', id: null })}><small>Hôm nay</small><strong>{next ? 'Bạn rảnh tay' : 'Chưa chia việc nhà'}</strong><em>{next ? `${turnSay(next, house, hour)}.` : 'Chạm để thêm việc đầu tiên.'}</em></button><Art name={next ? 'spray' : 'broom'} size={158} /></section>;
}
/** Các ô nhỏ: giờ yên lặng, khoản sắp tới hạn, tiền chung, khách ghé. Chưa có gì thì ô ấy mời ghi cái đầu tiên. */
function tilesOf(desk: Desk): Tile[] {
  const { rules, bills, guests, house, minutes, hour } = desk, quiet = rules.find(rule => rule.topic === 'quiet')!, now = quiet.agreed ? quietNow(quiet.value, minutes) : null, bill = bills[0], group = house.group, due = group?.myBalance ?? 0, toMoney = () => desk.show('money');
  const mate = group?.transfers.find(row => isMe(house, due > 0 ? row.to : row.from)), list: Tile[] = [
    { key: 'quiet', look: TOPICS.quiet, label: now?.inside ? 'Đang giờ yên lặng' : 'Yên lặng từ', ...(now ? { big: quiet.value } : { words: 'Chưa chốt' }), note: now ? `Còn ${spanWords(now.left)}${now.inside ? ' nữa hết' : ''}` : 'Chạm để chốt giờ', onClick: () => desk.open({ kind: 'rule', id: quiet.id }) },
    bill ? { key: 'bill', look: { art: moneyLook(bill.bill.title).art, tone: 'sun' }, label: bill.bill.title, ...(bill.daysLeft > 0 ? { big: String(bill.daysLeft), unit: 'ngày' } : bill.daysLeft === 0 ? { big: 'Nay' } : { big: String(-bill.daysLeft), unit: 'ngày trễ' }), note: `Mỗi người ${short(bill.each)}`, onClick: () => desk.open({ kind: 'bill', id: bill.id }) }
      : { key: 'bill', look: { art: 'bill', tone: 'sun' }, label: 'Khoản hằng tháng', words: 'Chưa ghi', note: 'Tiền nhà, điện, mạng', onClick: () => desk.open({ kind: 'bill-form', id: null, start: { title: 'Tiền nhà', dueDay: '5' } }) },
    group?.expenses.length ? { key: 'money', look: { art: 'savings', tone: 'green' }, label: due > 500 ? 'Bạn được nhận' : due < -500 ? 'Bạn cần gửi' : 'Tiền chung', big: Math.abs(due) > 500 ? short(Math.abs(due)) : 'Đủ', note: mate ? due > 0 ? `${mate.from} chưa gửi` : `Gửi cho ${calledLow(house, mate.to)}` : group.transfers.length ? 'Phần bạn đã xong' : 'Không ai nợ ai', onClick: toMoney }
      : { key: 'money', look: { art: 'savings', tone: 'green' }, label: 'Tiền chung', words: 'Chưa có khoản', note: 'Ai trả trước thì ghi', onClick: toMoney },
  ];
  const near = guests.filter(view => view.here || view.daysLeft <= 14).slice(0, 2);
  return [...list, ...(near.length ? near.map((view): Tile => ({ key: view.id, look: { art: 'guest', tone: 'pink' }, label: view.here && view.daysLeft < 0 ? 'Đang ở nhà' : whenWords(view.daysLeft, view.day, hour), words: view.here && view.daysLeft < 0 ? view.guest.name : `${view.guest.name} ghé`, note: guestStay(view), onClick: () => desk.open({ kind: 'guest', id: view.id }) })) : [{ key: 'guest', look: { art: 'guest', tone: 'pink' } as Look, label: 'Khách ghé', words: 'Báo cả nhà', note: 'Có sẵn câu nhắn', onClick: () => desk.open({ kind: 'guest-form', id: null }) }])];
}

export function HomePart({ desk }: { desk: Desk }) {
  const { house, turns, rules } = desk, agreed = rules.filter(rule => rule.agreed), share = <ShareRules desk={desk} />;
  if (house.people.length < 2) return <>
    <Head note="Chưa có ai trong nhà" title="Nhà mình" />
    <section className="hk-hero og-start" data-tone="blue"><div><span className="tq-tag">Bắt đầu</span><h3>Nhà mình có mấy người?</h3><p>Thêm từng người ở cùng. Mỗi người một đôi dép, một màu.</p><button type="button" className="tq-main" onClick={() => desk.open({ kind: 'person-form', name: null })}><UserPlus size={19} strokeWidth={2.4} aria-hidden="true" />Thêm người ở cùng</button></div><img src={SLIPPERS_ROW.src} width={SLIPPERS_ROW.width} height={SLIPPERS_ROW.height} alt="" draggable={false} decoding="async" /></section>
    <Title>{agreed.length ? units(`Đã chốt ${agreed.length} điều, bàn tiếp nha`) : 'Rồi chốt vài điều'}</Title>
    <ul className="tq-list">{rules.filter(rule => !rule.agreed && rule.topic !== 'custom').slice(0, 3).map((rule, i) => <Row key={rule.id} i={i} picture={<ArtTile name={ruleLook(rule).art} tone={ruleLook(rule).tone} />} title={ruleTitle(rule)} note={rule.topic === 'custom' ? '' : TOPICS[rule.topic].ask} onClick={() => desk.open({ kind: 'rule', id: rule.id })} />)}</ul>
    <OwnBook />
  </>;
  const tiles = tilesOf(desk);
  return <>
    <Head note={units(`${house.people.length} người, ${myTurns(turns).length ? 'hôm nay tới lượt bạn' : 'hôm nay bạn rảnh tay'}`)} title="Nhà mình" side={share} />
    <div className="og-tiles">
      <TurnTile desk={desk} />
      {tiles.map((tile, i) => <button type="button" key={tile.key} className="og-tile og-small" data-tone={tile.look.tone} data-wide={(tiles.length % 2 === 1 && i === tiles.length - 1) || undefined} style={order(i + 1)} onClick={tile.onClick}><small>{tile.label}</small>{tile.big ? <strong data-long={tile.big.length > 6 || undefined}>{tile.big}{tile.unit && <u>{tile.unit}</u>}</strong> : <b>{tile.words}</b>}<em>{tile.note}</em><Art name={tile.look.art} size={88} /></button>)}
      <button type="button" className="og-tile og-count" onClick={() => desk.show('rules')}><small>Quy ước đã chốt</small><strong>{agreed.length}<u>/{rules.length}</u></strong><span aria-hidden="true">{rules.slice(0, 12).map(rule => <i key={rule.id} data-tone={rule.agreed ? ruleLook(rule).tone : undefined} />)}</span></button>
    </div>
    <div className="og-people" role="group" aria-label="Người trong nhà">{house.people.map((name, i) => <button type="button" key={name} style={order(i)} onClick={() => desk.open({ kind: 'person', name })}><Art name={personLook(house, name).art} size={68} /><strong>{called(house, name)}</strong></button>)}</div>
    {house.houses.length > 1 && <div className="og-house"><span>Đang xem: {house.group!.group.name}</span><More onClick={() => desk.open({ kind: 'houses' })}>Đổi nhà</More></div>}
    <OwnBook />
  </>;
}

// ---------------------------------------------------------------- Bảng thêm
export function AddPanel({ desk }: { desk: Desk }) {
  const options: [string, string, Look, Sheet][] = [['Việc nhà', 'Xoay vòng cho từng người', { art: 'broom', tone: 'coral' }, { kind: 'turn-form', id: null }], ['Khoản chung', 'Ai trả trước, chia cho ai', { art: 'bill', tone: 'green' }, { kind: 'spend-form', id: null }], ['Khách ghé', 'Soạn sẵn câu báo cả nhà', { art: 'guest', tone: 'pink' }, { kind: 'guest-form', id: null }], ['Người ở cùng', 'Thêm một đôi dép trước cửa', seatLook(3), { kind: 'person-form', name: null }]];
  return <Panel title="Thêm vào nhà mình" className="hk-form" onClose={desk.back}><ul className="og-adds">{options.map(([title, note, look, sheet], i) => <li key={title}><button type="button" data-tone={look.tone} style={order(i)} onClick={() => desk.swap(sheet)}><Art name={look.art} size={84} /><strong>{title}</strong><small>{note}</small></button></li>)}</ul></Panel>;
}
/** Có hơn một nhóm Ở ghép trong Ví thì chọn nhà đang ở. */
export const HousesPanel = ({ desk }: { desk: Desk }) => <Panel title="Đổi nhà đang xem" className="hk-form" onClose={desk.back}><ul className="tq-list">{desk.house.houses.map((view, i) => <Row key={view.id} i={i} picture={<ArtTile name="house" tone="violet" />} title={view.group.name} note={view.group.members.join(', ')} side={view.id === desk.house.group?.id ? <Check size={21} strokeWidth={2.6} aria-label="Đang xem" /> : undefined} onClick={() => { if (view.id === desk.house.group?.id || desk.save(chooseHouse(desk.house, view.id), `Đang xem nhà ${view.group.name}.`)) desk.back(); }} />)}</ul><p className="tq-note">Mỗi nhà là một nhóm chia tiền loại Ở ghép trong Ví. Quy ước và việc nhà dùng chung cho nhà đang xem.</p></Panel>;

// ---------------------------------------------------------------- Người ở cùng
export function PersonPanel({ name, desk }: { name: string; desk: Desk }) {
  const { house, turns, home, today, hour } = desk, me = isMe(house, name), look = personLook(house, name), due = house.group?.balances.find(row => sameName(row.name, name))?.balance ?? 0, row = house.group?.transfers.find(t => sameName(t.from, name) || sameName(t.to, name)), list = turns.filter(view => sameName(view.who, name));
  return <Panel title={called(house, name)} tone={look.tone} cover={{ tag: me ? 'Là bạn' : 'Ở cùng nhà', note: units(`${turnsDone(home, name, today)} lượt việc nhà trong 30 ngày qua`), art: <Art name={look.art} size={130} /> }} onClose={desk.back}
    footer={<><button type="button" className="tq-soft" onClick={() => desk.open({ kind: 'person-form', name })}><Pencil size={18} strokeWidth={2.3} aria-hidden="true" />Sửa</button>{row ? <button type="button" className="tq-main" onClick={() => desk.open({ kind: 'owed', from: row.from, to: row.to })}>Xem khoản chưa gửi</button> : <button type="button" className="tq-main" onClick={desk.back}>Đã rõ</button>}</>}>
    <h4 className="hk-sub">Sắp tới lượt</h4>
    {list.length ? <ul className="og-rows">{list.map(view => <li key={view.id}><button type="button" onClick={() => desk.open({ kind: 'turn', id: view.id })}><ArtTile name={view.turn.art} tone={look.tone} size={42} /><strong>{view.turn.title}</strong><span>{turnWhen(view, hour)}</span></button></li>)}</ul> : <p className="tq-note">Chưa tới lượt việc nào.</p>}
    <dl className="og-sums" data-count="1"><div><dt>{due > 500 ? 'Được nhận lại' : due < -500 ? 'Cần gửi' : 'Tiền chung'}</dt><dd>{Math.abs(due) > 500 ? vnd(Math.round(Math.abs(due))) : 'Đã đủ phần'}</dd></div></dl>
  </Panel>;
}
export function PersonFormPanel({ name, then, desk }: { name: string | null; then?: Sheet; desk: Desk }) {
  const { house } = desk, old = name, me = old !== null && isMe(house, old), [value, setValue] = useState(old ?? ''), [error, setError] = useState('');
  const look = old ? personLook(house, old) : seatLook(house.group?.group.members.length ?? 1);
  const save = () => {
    const read = readPersonName(house, value, old);
    if ('error' in read) { setError(read.error); return; }
    if (old) { if (read.name === old || desk.save(renamePerson(house, desk.home, old, read.name), `Đã đổi tên thành ${read.name}.`)) desk.back(); return; }
    if (desk.save(addPerson(house, read.name), `Đã thêm ${read.name}.`)) { if (then) desk.swap(then, true); else desk.back(); }
  };
  return <Panel title={old ? me ? 'Tên của bạn trong nhà' : 'Sửa người ở cùng' : 'Người ở cùng'} className="hk-form" focus="field" error={error} onClose={desk.back} footer={old && !me
    ? <Feet ask={`${old} đã dọn đi? Lượt việc nhà của ${calledLow(house, old)} chuyển cho người kế. Khoản chung đã ghi vẫn giữ.`} label="Dọn đi" confirm="Đã dọn đi" onRemove={() => { if (desk.save(removePerson(house, old), `${old} đã dọn đi.`)) desk.back(); }}><button type="button" className="tq-main" onClick={save}>Lưu</button></Feet>
    : <><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}>Lưu</button></>}>
    {then && <p className="tq-say">{then.kind === 'guest-form' ? 'Báo khách' : then.kind === 'turn-form' ? 'Chia việc' : 'Chia tiền'} thì cần biết nhà có ai. Thêm một người trước nha.</p>}
    <figure className="og-mat" data-tone={look.tone} aria-hidden="true"><Art name={look.art} size={118} /></figure>
    <Field label={me ? 'Cả nhà gọi bạn là gì' : 'Tên'} className="tq-field-name"><input maxLength={30} value={value} placeholder={me ? 'Mình' : 'Hân, Khoa'} onChange={event => { setValue(event.target.value); setError(''); }} /></Field>
    <p className="tq-note">{old ? 'Khoản chung, lượt việc nhà đã ghi mang tên mới theo.' : 'Người này vào luôn lịch xoay vòng việc nhà và nhóm chia tiền trong Ví. Tên chỉ nằm trong sổ của bạn.'}</p>
  </Panel>;
}

// ---------------------------------------------------------------- Khách ghé
export const writeGuest = (desk: Desk, view: Pick<GuestView, 'day' | 'guest' | 'daysLeft'>): Sheet => ({ kind: 'write', title: 'Báo cả nhà', text: guestNote(view, desk.house, desk.hour) });
export function GuestPanel({ id, desk }: { id: string; desk: Desk }) {
  const view = desk.guests.find(row => row.id === id), { house, hour } = desk;
  if (!view) return null;
  const rule = desk.rules.find(row => row.topic === 'guests' && row.agreed), others = desk.guests.filter(row => row.id !== id);
  return <Panel title={`${view.guest.name} ghé`} tone="pink" cover={{ tag: view.here && view.daysLeft < 0 ? 'Đang ở nhà' : whenWords(view.daysLeft, view.day, hour), note: `Khách của ${calledLow(house, view.guest.host)}, ${lower(guestStay(view))}`, art: <Art name="guest" size={126} /> }} onClose={desk.back}
    footer={<><button type="button" className="tq-soft" onClick={() => desk.open({ kind: 'guest-form', id })}><Pencil size={18} strokeWidth={2.3} aria-hidden="true" />Sửa</button><button type="button" className="tq-main" onClick={() => desk.open(writeGuest(desk, view))}><MessageCircle size={19} strokeWidth={2.3} aria-hidden="true" />Báo cả nhà</button></>}>
    {rule && <section className="tq-box"><h4>Nhà mình đã chốt</h4><p>{units(ruleLine(rule))}.</p></section>}
    {view.guest.nights > 0 && <p className="tq-say">Khách ngủ lại có thể phải báo lưu trú. Hỏi chủ trọ cách làm cho đúng.</p>}
    {others.length > 0 && <><h4 className="hk-sub">Cũng sắp ghé</h4><ul className="og-rows">{others.map(row => <li key={row.id}><button type="button" onClick={() => desk.swap({ kind: 'guest', id: row.id })}><ArtTile name="guest" tone="pink" size={42} /><strong>{row.guest.name}</strong><span>{whenWords(row.daysLeft, row.day, hour)}</span></button></li>)}</ul></>}
  </Panel>;
}
export function GuestFormPanel({ id, desk }: { id: string | null; desk: Desk }) {
  const { today } = desk, view = id ? desk.guests.find(row => row.id === id) : undefined, [form, setForm] = useState<GuestForm>(() => view ? guestFormOf(view) : guestForm(desk.house, shiftDay(today, 1))), [error, setError] = useState('');
  const set = (part: Partial<GuestForm>) => { setForm(now => ({ ...now, ...part })); setError(''); }, days = [0, 1, 2, 3].map(step => shiftDay(today, step)), [free, setFree] = useState(() => !days.includes(form.day)), name = view?.guest.name ?? form.name;
  const save = () => {
    const read = readGuestForm(form);
    if ('error' in read) { setError(read.error); return; }
    if (!desk.save({ home: [saveGuest(id, read.guest, form.day)] }, id ? 'Đã lưu.' : `Đã ghi ${read.guest.name} ghé.`)) return;
    // Ghi xong thì mở luôn câu báo cả nhà, vì điều cần làm tiếp là nhắn.
    if (id) desk.back(); else desk.swap(writeGuest(desk, { day: form.day, guest: read.guest, daysLeft: dayDiff(today, form.day) }));
  };
  return <Panel title={id ? 'Sửa khách ghé' : 'Khách ghé'} className="hk-form" error={error} onClose={desk.back} footer={id
    ? <Feet ask={`Xoá ${name} khỏi danh sách khách ghé?`} onRemove={() => desk.save({ home: [{ id, deleted: true }] }, `Đã xoá ${name}.`)}><button type="button" className="tq-main" onClick={save}>Lưu</button></Feet>
    : <><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}><Check size={19} strokeWidth={2.5} aria-hidden="true" />Lưu và báo</button></>}>
    <Field label="Ai ghé" className="tq-field-name"><input maxLength={40} value={form.name} placeholder="Mẹ, Linh" onChange={event => set({ name: event.target.value })} /></Field>
    <People desk={desk} label="Khách của ai" value={form.host} onPick={host => set({ host })} extra={[form.host]} />
    <div className="hk-fill"><p className="hk-label">Hôm nào</p><Chips label="Hôm nào">{days.map((day, step) => <button type="button" key={day} aria-pressed={!free && form.day === day} onClick={() => { setFree(false); set({ day }); }}>{whenWords(step, day, 0)}</button>)}<button type="button" aria-pressed={free} onClick={() => setFree(true)}>Ngày khác</button></Chips>{free && <Field label="Chọn ngày"><input type="date" value={form.day} onChange={event => set({ day: event.target.value || today })} /></Field>}</div>
    <Options label="Ở lại mấy đêm" options={[0, 1, 2, 3, 5, 7].map(n => [n, n ? units(`${n} đêm`) : 'Không ở lại'] as const)} value={form.nights} onPick={nights => set({ nights })} />
  </Panel>;
}
