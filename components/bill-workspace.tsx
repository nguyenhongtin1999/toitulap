'use client';
// Ví · Trang Chia tiền: gõ tổng là ra phần mỗi người; ai trả trước thì thấy ngay ai chuyển cho ai; xong thì nhắn cả nhóm và ghi phần của mình vào sổ.
// Chỉ có một hóa đơn đang chia, nằm trong `finance.bill` như trước. Mọi phép đổi ở lib/wallet-pages.ts, phép chia ở lib/everyday-math.mjs; khung dùng chung ở wallet-page-kit.tsx.
import { useState, type ReactNode } from 'react';
import { Check, Copy, Divide, Download, HandCoins, Minus, Pencil, Percent, Plus, ReceiptText, RotateCcw, Send, UtensilsCrossed } from 'lucide-react';
import { useLife } from './life-workspace';
import { newEntry, type LedgerEntry } from './ledger-entry';
import { BillPeoplePanel, BillPersonPanel, CostPanel } from './share-panels';
import { DoneLine, Face, HeroAmount, HeroTag, HideButton, MoneyLine, PageHero, PageTabs, RowInside, Sum, WalletPage, WayRow, sized, type Notify } from './wallet-page-kit';
import { billMessage, billView, changeBill, dropBillPerson, evenWeights, everyone, freshBill, itemPicture, knownTotal, markPaid, payFirst, personName, setBillCount, setBillMethod, setBillPeople, setBillTotal, type Bill, type BillRow } from '../lib/wallet-pages';
import { guessExpenseCategory, vnd } from '../lib/ledger';
import { uid, type CostLine, type Finance } from '../lib/everyday';
import { roundMoney } from '../lib/wallet-widget';
import { upperFirst } from '../lib/wallet-panel';
import { downloadText } from '../lib/text-download.mjs';
import { dayKey } from '../lib/habits';
import { whyNotSaved } from '../lib/money-undo';

const digits = (text: string) => /^\d+$/.test(text) ? Number(text) : 0;
const withBill = (finance: Finance, bill: Bill): Finance => ({ ...finance, bill, updatedAt: Date.now() });
const HOW = { equal: 'chia đều', items: 'chia theo món', weights: 'chia theo tỷ lệ' } as const;

export function BillWorkspace({ notify, hidden, onToggleHidden, onEntry, onOpen, tips }: { notify: Notify; hidden: boolean; onToggleHidden: () => void; onEntry: (entry: LedgerEntry) => void; onOpen: (tool: string) => void; tips?: ReactNode }) {
  const life = useLife(), finance = life.values.finance, bill = finance.bill, view = billView(bill), today = dayKey(new Date());
  const [undo, setUndo] = useState<{ text: string; bill: Bill; turn: number } | null>(null), [cost, setCost] = useState<CostLine | null>(null), [who, setWho] = useState<number | null>(null), [people, setPeople] = useState(false), [each, setEach] = useState(false), [lead, setLead] = useState<number | null>(null);
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n);
  const save = (next: Bill) => life.set('finance', withBill(life.values.finance, next));
  /** Đổi thứ khó làm lại bằng tay thì giữ bản trước để hoàn tác. */
  const put = (next: Bill, text?: string) => { const before = bill; if (!save(next)) { notify(whyNotSaved(withBill(finance, next))); return false; } setUndo(old => text ? { text, bill: before, turn: (old?.turn ?? 0) + 1 } : null); return true; };

  const n = bill.names.length, count = bill.lines.length, items = bill.method === 'items', weights = bill.method === 'weights', ready = !view.error && view.total > 0, extra = digits(bill.discount) > 0 || digits(bill.fee) > 0;
  // Hóa đơn chỉ có một dòng thì gõ thẳng tổng tiền trên thẻ; đã có nhiều món, giảm giá hay phí thì tổng là số cộng lại.
  const typed = !items && count <= 1 && !extra, whole = amount(view.total), mine = view.rows[0]!, percent = bill.weights.reduce((a, w) => a + Math.round(Number(w) * 100), 0) / 100;
  const share = items || weights ? mine.share : Math.max(...view.rows.map(r => r.share)), result = amount(share), sharing = each ? 'each' : view.way ?? 'first';
  const leader = view.rows.find(r => r.state === 'lead')?.i ?? null, used = count > 0 || extra || bill.paid.some(Boolean), text = ready ? billMessage(bill, view, vnd) : '';

  const copy = async () => { try { await navigator.clipboard.writeText(text); notify('Đã chép tin nhắn chia tiền.'); } catch { notify('Chưa chép được. Chạm giữ vào tin nhắn bên dưới để chép.'); } };
  const send = async () => { if (typeof navigator.share !== 'function') { await copy(); return; } try { await navigator.share({ text }); } catch (cause) { if ((cause as Error).name !== 'AbortError') await copy(); } };
  const pay = (i: number) => { setLead(i); setEach(false); put(leader === i ? payFirst(bill, null) : payFirst(bill, i), view.rows.some(r => r.state === 'done') ? 'Đã đặt lại phần ai trả tiền.' : undefined); };
  const mark = (row: BillRow) => { if (view.way === 'first' && leader !== null) setLead(leader); put(markPaid(bill, row.i, row.state !== 'done', lead)); };
  const start = () => { setEach(false); setLead(null); put(freshBill(bill), 'Đã mở hóa đơn mới, giữ nguyên nhóm người.'); };
  const spend = () => { const main = [...bill.lines].sort((a, b) => digits(b.amount) - digits(a.amount))[0], named = main && main.title.trim() && main.title !== 'Hóa đơn' ? main.title.trim() : '', guess = guessExpenseCategory(named); onEntry({ ...newEntry('expense', today), amount: String(mine.share), category: guess === 'Khác' ? 'Ăn uống' : guess, note: named ? named.toLocaleLowerCase('vi').slice(0, 160) + (count > 1 ? ', phần của mình' : '') : 'phần chia hóa đơn' }); };

  const told = (r: BillRow): ReactNode => r.state === 'plain' ? /^Người \d+$/.test(r.name) ? 'Chạm để đặt tên' : undefined : r.state === 'lead' ? <>Trả trước, còn nhận lại {amount(r.back)}</>
    : r.state === 'owes' ? r.to.length ? `Chuyển ${r.to.length > 1 || r.to[0]!.amount !== r.share ? `${amount(r.to[0]!.amount)} ` : ''}cho ${personName(bill, r.to[0]!.i)}${r.to.length > 1 ? ` và ${r.to.length - 1} người nữa` : ''}` : r.paid ? `Mới trả ${amount(r.paid)}` : 'Chưa trả'
    : r.state === 'done' ? view.way === 'each' ? 'Đã trả phần mình' : r.i === lead ? 'Đã nhận đủ' : 'Đã xong phần mình' : undefined;
  const tick = (r: BillRow) => !ready || (!view.way && !each) ? null : r.state === 'lead' ? <span className="wq-check" data-lead=""><HandCoins size={18} strokeWidth={2.3} aria-hidden="true" /></span> : <button type="button" className="wq-check" role="checkbox" aria-checked={r.state === 'done'} aria-label={`${r.name} đã xong phần mình`} onClick={() => mark(r)}><Check size={18} strokeWidth={3.2} aria-hidden="true" /></button>;

  const peopleCard = <section className="wh-card" aria-labelledby="wq-people" key="people">
    <div className="wh-head"><h3 className="wh-title" id="wq-people">Phần từng người</h3><button type="button" className="wh-new" onClick={() => setPeople(true)}><Pencil size={15} aria-hidden="true" />Sửa tên</button></div>
    {ready && n > 1 && <><p className="wq-ask-line"><span>{view.settled ? 'Mọi người đã xong, không ai còn nợ ai.' : sharing === 'each' ? 'Chạm ô tròn khi ai đã trả.' : leader === null ? 'Ai trả trước cả hóa đơn?' : 'Chạm ô tròn khi ai đã chuyển.'}</span>
        {!view.settled && <button type="button" onClick={() => { setEach(sharing !== 'each'); if (bill.paid.some(Boolean)) put(payFirst(bill, null), 'Đã đặt lại phần ai trả tiền.'); }}>{sharing === 'each' ? 'Có người trả trước' : 'Ai trả phần nấy'}</button>}</p>
      {sharing === 'first' && !view.settled && <div className="wq-picks" role="group" aria-label="Ai trả trước cả hóa đơn">{view.rows.map(r => <button type="button" key={r.i} data-face="" aria-pressed={leader === r.i} onClick={() => pay(r.i)}><Face name={r.name} i={r.i} />{r.name}</button>)}</div>}</>}
    <ul className="wq-people">{view.rows.map(r => <li key={r.i} data-state={r.state}>
      <button type="button" className="wq-row" aria-label={`${r.name}, sửa tên và số đã trả`} onClick={() => setWho(r.i)}><Face name={r.name} i={r.i} /><span className="wq-name">{r.name}<small>{told(r)}</small></span>{!weights && <strong><Sum>{amount(r.share)}</Sum></strong>}</button>
      {weights && <><strong className="wq-part"><Sum>{amount(r.share)}</Sum></strong><label className="wq-percent"><input inputMode="decimal" value={bill.weights[r.i] ?? ''} placeholder="0" aria-label={`Phần trăm của ${r.name}`} onChange={e => { const value = e.target.value.replace(',', '.'); if (/^\d{0,3}(?:\.\d{0,2})?$/.test(value)) put(changeBill(bill, { weights: bill.weights.map((w, k) => k === r.i ? value : w) })); }} /><em>%</em></label></>}
      {tick(r)}</li>)}</ul>
    {weights && <p className="wq-note wq-tail" data-bad={percent !== 100 || undefined}><span>{percent === 100 ? 'Vừa đủ 100%.' : percent < 100 ? `Mới được ${String(percent).replace('.', ',')}%, còn ${String(Math.round((100 - percent) * 100) / 100).replace('.', ',')}% chưa chia.` : `Đang quá 100% một khoảng ${String(Math.round((percent - 100) * 100) / 100).replace('.', ',')}%.`}</span><button type="button" onClick={() => put(changeBill(bill, { weights: evenWeights(n) }), 'Đã chia đều phần trăm.')}>Chia đều lại</button></p>}
    {undo && <DoneLine key={undo.turn} text={undo.text} notify={notify} onUndo={() => { if (save(undo.bill)) setUndo(null); }} />}
  </section>;

  const subtotal = view.subtotal, after = Math.max(0, subtotal - digits(bill.discount));
  const itemsCard = <section className="wh-card wq-bill" aria-labelledby="wq-bill" key="items">
    <div className="wh-head"><h3 className="wh-title" id="wq-bill">{items ? 'Các món' : 'Hóa đơn'}{count > 1 && <small>{count} món</small>}</h3><button type="button" className="wh-new" onClick={() => setCost({ id: uid(), title: '', amount: '', people: everyone(bill) })}><Plus size={16} aria-hidden="true" />Món</button></div>
    {count > 0 ? <ul className="wq-rows">{bill.lines.map(l => <li key={l.id}>
      <button type="button" className="wq-row" aria-label={`Sửa ${l.title || 'khoản chưa đặt tên'}`} onClick={() => setCost({ ...l })}><RowInside picture={itemPicture(l.title)} tone="yellow" title={upperFirst(l.title) || 'Khoản chưa đặt tên'} detail={items ? l.people.length ? l.people.length === n ? `Cả ${n} người` : `${l.people.length} người dùng` : 'Chưa chọn ai dùng' : l.title === 'Hóa đơn' && count === 1 ? 'Chạm để đặt tên' : undefined} value={l.amount ? <Sum>{amount(digits(l.amount))}</Sum> : 'Chưa có giá'} soft={!l.amount} /></button>
      {items && <div className="wq-eaters" role="group" aria-label={`Ai dùng ${l.title || 'món này'}`}>{bill.names.map((_, i) => { const on = l.people.includes(String(i)); return <button type="button" key={i} aria-pressed={on} aria-label={personName(bill, i)} onClick={() => put(changeBill(bill, { lines: bill.lines.map(x => x.id !== l.id ? x : { ...x, people: everyone(bill).filter(p => p === String(i) ? !on : x.people.includes(p)) }) }))}><Face name={personName(bill, i)} i={i} off={!on} /></button>; })}</div>}
    </li>)}</ul> : <button type="button" className="wq-blank" onClick={() => setCost({ id: uid(), title: '', amount: '', people: everyone(bill) })}><RowInside picture="meal" tone="yellow" title="Thêm món đầu tiên" detail={items ? 'Rồi chạm chọn ai dùng món ấy' : 'Không cần nếu chỉ chia một tổng tiền'} value={<Plus size={20} aria-hidden="true" />} /></button>}
    <div className="wq-sums"><MoneyLine label="Giảm giá" value={bill.discount} sign="−" hidden={hidden} onChange={discount => put(changeBill(bill, { discount }))} /><MoneyLine label="Phí, thuế" value={bill.fee} sign="+" hidden={hidden} onChange={fee => put(changeBill(bill, { fee }))} />
      {after > 0 && <div className="wq-picks" role="group" aria-label="Tính phí theo phần trăm tiền món">{[5, 8, 10].map(p => { const sum = String(Math.round(after * p / 100)), on = bill.fee === sum; return <button type="button" key={p} aria-pressed={on} onClick={() => put(changeBill(bill, { fee: on ? '' : sum }))}>+{p}%<em>{brief(Number(sum))}</em></button>; })}</div>}
      <p className="wq-grand"><span>Tổng cần chia</span><b><Sum>{whole}</Sum></b></p></div>
    {items && extra && <p className="wq-note">Giảm giá và phí được chia theo tiền món của từng người.</p>}
  </section>;

  return <WalletPage name="bill">
    <PageTabs label="Cách chia hóa đơn" value={bill.method} onPick={method => put(setBillMethod(bill, method))} items={[{ id: 'equal', label: 'Chia đều', Icon: Divide }, { id: 'items', label: 'Theo món', Icon: UtensilsCrossed }, { id: 'weights', label: 'Tỷ lệ', Icon: Percent }]} />
    <PageHero hue="yellow" label="Hóa đơn đang chia" picture="friends" tag={<HeroTag Icon={ReceiptText}>Hóa đơn chung</HeroTag>} lead={<>Tổng tiền{view.total > 0 && <HideButton hidden={hidden} onToggle={onToggleHidden} />}</>}
      value={typed && !hidden ? <HeroAmount label="Tổng tiền hóa đơn" value={bill.lines[0]?.amount ?? ''} onChange={value => put(setBillTotal(bill, value, uid()))} /> : !count && !hidden ? <button type="button" className="wh-enter" onClick={() => setCost({ id: uid(), title: items ? '' : 'Hóa đơn', amount: '', people: everyone(bill) })}>{items ? 'Thêm món' : 'Nhập số tiền'}<Plus aria-hidden="true" /></button> : whole} size={sized(whole)}>
      <div className="wq-result" data-bad={(!!view.error && used) || undefined}><p aria-live="polite">{view.error && used ? <><span>Chưa chia được</span><b data-words="">{view.error}</b></> : <><span>{items || weights ? `Phần của ${personName(bill, 0) === 'Bạn' ? 'bạn' : personName(bill, 0)}` : n > 1 ? 'Mỗi người' : 'Một mình trả'}</span><b data-size={sized(result, 11, 13)}><Sum>{result}</Sum></b></>}</p>
        <div className="wq-count" role="group" aria-label="Số người cùng chia"><button type="button" aria-label="Bớt một người" disabled={n <= 1} onClick={() => put(setBillCount(bill, n - 1), bill.paid[n - 1] || !/^Người \d+$/.test(personName(bill, n - 1)) ? `Đã bớt ${personName(bill, n - 1)}.` : undefined)}><Minus size={19} strokeWidth={2.8} aria-hidden="true" /></button><b aria-live="polite">{n}<small>người</small></b><button type="button" aria-label="Thêm một người" disabled={n >= 30} onClick={() => put(setBillCount(bill, n + 1))}><Plus size={19} strokeWidth={2.8} aria-hidden="true" /></button></div></div>
      {used && <div className="wq-do"><button type="button" data-main="" disabled={!ready} onClick={() => void send()}><Send size={18} strokeWidth={2.3} aria-hidden="true" />Nhắn cho nhóm</button><button type="button" onClick={start}><RotateCcw size={17} strokeWidth={2.4} aria-hidden="true" />Hóa đơn mới</button></div>}
    </PageHero>

    {items ? [itemsCard, peopleCard] : [peopleCard, itemsCard]}

    {ready && <section className="wh-card" aria-labelledby="wq-message">
      <div className="wh-head"><h3 className="wh-title" id="wq-message">Tin nhắn cho nhóm</h3></div>
      <p className="wq-bubble">{hidden ? billMessage(bill, view, () => '••••') : text}</p>
      <div className="wq-do"><button type="button" onClick={() => void copy()}><Copy size={17} strokeWidth={2.3} aria-hidden="true" />Chép</button><button type="button" onClick={() => { try { downloadText('toi-tu-lap-chia-hoa-don.txt', text); notify('Đã tạo tệp chia hóa đơn. Kiểm tra mục Tải xuống của trình duyệt.'); } catch { notify('Chưa tạo được tệp. Hãy dùng Chép.'); } }}><Download size={17} strokeWidth={2.3} aria-hidden="true" />Tải tệp</button></div>
    </section>}

    <section className="wh-card wq-tips" aria-labelledby="wq-after"><div className="wh-head"><h3 className="wh-title" id="wq-after">Làm tiếp</h3></div>
      <ul>{ready && <li><WayRow picture="notes" tone="sky" title="Ghi phần của bạn vào sổ" text={`${amount(mine.share)} vào Thu chi hôm nay`} onClick={spend} /></li>}<li><WayRow picture="home" tone="mint" title="Chia tiền nhóm" text="Ở ghép, đi chơi nhiều ngày: cộng dồn ai nợ ai" onClick={() => onOpen('group')} /></li></ul></section>
    {tips}

    {cost && <CostPanel key={cost.id} type="bill" line={cost} isNew={!bill.lines.some(l => l.id === cost.id)} names={items ? bill.names : null} count={bill.method === 'equal' ? n : 1} onClose={() => setCost(null)}
      onSave={line => put(changeBill(bill, { lines: bill.lines.some(l => l.id === line.id) ? bill.lines.map(l => l.id === line.id ? line : l) : [...bill.lines, line] }), `${bill.lines.some(l => l.id === line.id) ? 'Đã sửa' : 'Đã thêm'} ${line.title}.`)} onDelete={() => { if (put(changeBill(bill, { lines: bill.lines.filter(l => l.id !== cost.id) }), `Đã xoá ${cost.title || 'một khoản'}.`)) setCost(null); }} />}
    {people && <BillPeoplePanel names={bill.names} onClose={() => setPeople(false)} onSave={names => { if (put(setBillPeople(bill, names), names.length < n ? `Đã bớt ${n - names.length} người khỏi hóa đơn.` : 'Đã lưu tên người cùng chia.')) setPeople(false); }} />}
    {who !== null && view.rows[who] && <BillPersonPanel key={who} name={bill.names[who]!} share={view.error ? null : view.rows[who]!.share} total={knownTotal(bill)} paid={bill.paid[who] ?? ''} only={n <= 1} onClose={() => setWho(null)}
      onSave={next => { if (put({ ...bill, names: bill.names.map((x, k) => k === who ? next.name : x), paid: bill.paid.map((x, k) => k === who ? next.paid : x) }, `Đã lưu phần của ${next.name.trim() || personName(bill, who)}.`)) setWho(null); }} onRemove={() => { const name = personName(bill, who); if (put(dropBillPerson(bill, who), `Đã bỏ ${name} khỏi hóa đơn.`)) setWho(null); }} />}
  </WalletPage>;
}
