'use client';
// Ví · Trang Chia tiền nhóm: nhóm ở ghép, đi chơi, liên hoan được lưu lại; ghi khoản chi chung, xem ai còn nợ ai, cách trả ít lần nhất, rồi đánh dấu khi đã trả.
// Khác với Chia tiền (một hóa đơn rồi thôi). Phép tính ở lib/split-groups.ts, bảng tạo nhóm và ghi khoản ở share-panels.tsx.
import { useState } from 'react';
import { CircleCheck, Pencil, Plus, Send, Trash2, Users } from 'lucide-react';
import type { PageProps } from './commitments-workspace';
import { LifeSyncCard } from './life-sync-card';
import { GroupPanel, GroupSettlePanel, GroupSpendPanel, type GroupForm, type GroupSpendForm, type SettleForm } from './share-panels';
import { useMoneyChanges } from './use-money-changes';
import { Agenda, Face, HeroStats, HeroTag, NowButton, PageHero, RowInside, Sum, WalletPage, sized, type AgendaRow } from './wallet-page-kit';
import { BalanceBeams, IdeaTiles, Rooms, faceOf, type Idea } from './wallet-page-parts';
import { SyncTicket } from './wallet-shared-panels';
import { dayKey } from '../lib/habits';
import { amountOf, guessExpenseCategory as guessCategory, vnd } from '../lib/ledger';
import type { Expense } from '../lib/life-spaces';
import { SETTLE_EPSILON, SPLIT_KIND_LABELS, addGroupExpense, canSaveMembers, deleteGroup, editGroupExpense, groupMessage, groupViews, parseMembers, removeGroupExpense, renamedMembers, saveGroup as groupChanges, settleChange, type GroupView } from '../lib/split-groups';
import { linePicture, type PictureId } from '../lib/wallet-picture';
import { upperFirst } from '../lib/wallet-panel';
import { firstDays } from '../lib/wallet-pages';
import { roundMoney } from '../lib/wallet-widget';

type Kind = GroupForm['kind'];
const KIND_LOOKS: Record<Kind, readonly [PictureId, Idea['tone']]> = { house: ['home', 'peach'], trip: ['trip', 'sky'], party: ['meal', 'yellow'], custom: ['friends', 'mint'] };
const KIND_IDEAS: readonly (Idea & { kind: Kind })[] = [{ title: 'Ở ghép', picture: 'home', tone: 'peach', text: 'Điện, nước', kind: 'house' }, { title: 'Chuyến đi', picture: 'trip', tone: 'sky', text: 'Xe, phòng', kind: 'trip' }, { title: 'Liên hoan', picture: 'meal', tone: 'yellow', text: 'Đồ ăn', kind: 'party' }, { title: 'Góp quà', picture: 'gift', tone: 'pink', text: 'Cùng mua', kind: 'custom' }];
const even = (n: number) => Math.abs(n) < SETTLE_EPSILON;

export function SplitGroupWorkspace({ notify, hidden, eye, tips }: PageProps) {
  const { money: space, apply, done } = useMoneyChanges(notify), today = dayKey(new Date());
  const [openId, setOpenId] = useState<string | null>(null), [form, setForm] = useState<GroupForm | null>(null), [spend, setSpend] = useState<GroupSpendForm | null>(null), [settle, setSettle] = useState<SettleForm | null>(null), [all, setAll] = useState(false), [asking, setAsking] = useState(false);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const groups = groupViews(space.items), open = groups.find(g => g.id === openId) ?? groups[0] ?? null, amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n);
  const blank = (kind: Kind = 'house', name = ''): void => setForm({ id: null, name, kind, me: 'Mình', others: '', note: '', error: '' }), pick = (id: string) => { setOpenId(id); setAll(false); setAsking(false); };
  const saveGroup = () => {
    if (!form) return;
    const me = form.me.trim() || 'Mình', members = parseMembers(form.others, me);
    if (!form.name.trim()) { setForm({ ...form, error: 'Đặt tên cho nhóm.' }); return; }
    if (members.length < 2) { setForm({ ...form, error: 'Thêm ít nhất một người nữa.' }); return; }
    if (members.length > 12) { setForm({ ...form, error: 'Một nhóm tối đa 12 người.' }); return; }
    const before = form.id ? groups.find(g => g.id === form.id) ?? null : null, block = canSaveMembers(before, members);
    if (block) { setForm({ ...form, error: block }); return; }
    const changes = groupChanges(before, { name: form.name.trim(), kind: form.kind, members, me: members[0]!, note: form.note.trim() });
    if (apply(changes, form.id ? `Đã lưu nhóm ${form.name.trim()}.` : 'Đã tạo nhóm. Ghi khoản chi chung đầu tiên nhé.', !!form.id)) { setForm(null); pick(changes[0]!.id); }
  };
  const saveSpend = () => {
    if (!spend || !open) return;
    const sum = amountOf(spend.amount);
    if (!spend.title.trim() || !sum || !spend.day) { setSpend({ ...spend, error: 'Ghi nội dung, số tiền và ngày.' }); return; }
    if (!spend.participants.length) { setSpend({ ...spend, error: 'Chọn ít nhất một người chia phần.' }); return; }
    const input = { title: spend.title, amount: sum, payer: spend.payer, participants: spend.participants, logMine: spend.logMine, category: spend.category }, row = open.expenses.find(e => e.id === spend.id), name = upperFirst(spend.title.trim());
    if (apply(row ? editGroupExpense(space.items, open, row, spend.day, input) : addGroupExpense(open, spend.day, input), row ? `Đã sửa ${name}.` : `Đã ghi ${name}, ${vnd(sum)}.`, true)) setSpend(null);
  };
  const editSpend = (e: GroupView['expenses'][number]): void => { const mine = space.items.find(i => i.id === e.data.expenseId)?.data as unknown as Expense | undefined; setSpend({ id: e.id, title: e.data.title, amount: String(e.data.amount), day: e.day!, payer: e.data.payer, participants: [...e.data.participants], logMine: !!mine, category: mine?.category ?? guessCategory(e.data.title), error: '' }); };
  const removeSpend = (e: GroupView['expenses'][number]) => apply(removeGroupExpense(e), e.data.expenseId ? `Đã xoá ${e.data.title} và phần đã ghi vào Thu chi.` : `Đã xoá ${e.data.title}.`, true);
  const removeSettle = (id: string) => apply([{ id, deleted: true }], 'Đã xoá lần trả này.', true);
  const newSpend = (v: GroupView, title = ''): void => setSpend({ id: null, title, amount: '', day: today, payer: v.group.me, participants: [...v.group.members], logMine: true, category: v.group.kind === 'house' ? 'Nhà ở' : 'Ăn uống', error: '' });
  const edit = (v: GroupView) => setForm({ id: v.id, name: v.group.name, kind: v.group.kind, me: v.group.me, others: v.group.members.filter(m => m !== v.group.me).join(', '), note: v.group.note, error: '' });
  const send = async (v: GroupView) => { const text = groupMessage(v, vnd), copy = async () => { try { await navigator.clipboard.writeText(text); notify('Đã chép tin nhắn cho nhóm.'); } catch { notify('Chưa chép được. Thử lại sau.'); } }; if (typeof navigator.share !== 'function') { await copy(); return; } try { await navigator.share({ text }); } catch (cause) { if ((cause as Error).name !== 'AbortError') await copy(); } };
  const statusOf = (g: GroupView): string => g.settled ? 'Đã cân bằng' : !g.expenses.length ? 'Chưa có khoản' : even(g.myBalance) ? 'Phần bạn đã xong' : `${g.myBalance > 0 ? 'Nhận lại' : 'Cần trả'} ${brief(Math.abs(g.myBalance))}`;
  const renaming = form?.id ? groups.find(g => g.id === form.id) : undefined, renamed = renaming && form ? [...renamedMembers(renaming, parseMembers(form.others, form.me.trim() || 'Mình'))].map(([was, now]) => [renaming.group.members.find(m => m.toLocaleLowerCase('vi') === was) ?? was, now] as const) : [];
  const forms = <>{form && <GroupPanel form={form} renamed={renamed} onChange={setForm} onSave={saveGroup} onClose={() => setForm(null)} />}{spend && open && <GroupSpendPanel form={spend} group={open.group} today={today} onChange={setSpend} onSave={saveSpend} onDelete={spend.id ? () => { const row = open.expenses.find(e => e.id === spend.id); if (row && removeSpend(row)) setSpend(null); } : undefined} onClose={() => setSpend(null)} />}
    {settle && open && <GroupSettlePanel key={settle.id ?? settle.from + settle.to} form={settle} today={today} onClose={() => setSettle(null)} onSave={(sum, day) => { if (apply([settleChange(open.id, day, settle.from, settle.to, sum, settle.id)], settle.id ? 'Đã sửa lần trả.' : `Đã ghi ${settle.from} trả ${settle.to} ${vnd(sum)}.`, true)) setSettle(null); }} onDelete={settle.id ? () => { if (removeSettle(settle.id!)) setSettle(null); } : undefined} />}</>;
  const sync = <LifeSyncCard Panel={SyncTicket} space={space} what="sổ tiền" stored="Nhóm chia tiền, khoản chi chung và các lần trả, cùng sổ tiền trong Ví." notify={notify} />;

  if (!open) return <WalletPage name="group">
    <PageHero hue="yellow" label="Tạo nhóm chia tiền" picture="friends" tag={<HeroTag Icon={Users}>Chia tiền nhóm</HeroTag>} lead="Ghi chung một chỗ" value={<button type="button" className="wh-enter" onClick={() => blank()}>Tạo nhóm<Plus aria-hidden="true" /></button>} sub="Ai trả gì cứ ghi, cuối cùng app tính ai chuyển ai">
      <div className="wq-crowd" aria-hidden="true">{['Mình', 'Lan', 'Minh', 'Tú'].map(m => <Face key={m} name={m} i={faceOf(m)} />)}<span>Chia đều hoặc chỉ những người cùng dùng</span></div>
    </PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-kinds"><div className="wh-head"><h3 className="wh-title" id="wq-kinds">Nhóm này để làm gì?</h3></div><IdeaTiles label="Loại nhóm" items={KIND_IDEAS} onPick={i => { const kind = KIND_IDEAS.find(x => x.title === i.title)!.kind; blank(kind, kind === 'house' ? 'Phòng ở ghép' : ''); }} /><p className="wq-note">Chỉ chia một hóa đơn rồi thôi thì dùng trang Chia tiền. Nhóm được giữ lại tới khi mọi người trả xong.</p></section>
    {tips}{sync}{forms}
  </WalletPage>;

  const me = open.myBalance, clear = even(me), big = open.expenses.length ? clear ? amount(0) : amount(Math.abs(me)) : amount(0), days = new Map<string, GroupView['expenses']>(); for (const e of open.expenses) days.set(e.day!, [...(days.get(e.day!) ?? []), e]);
  const listed = [...days].map(([day, rows]) => ({ day, rows })), shown = all ? listed : firstDays(listed, 6), more = open.expenses.length - shown.reduce((n, g) => n + g.rows.length, 0), ahead = open.expenses.filter(e => e.data.payer === open.group.me).reduce((n, e) => n + e.data.amount, 0), whole = open.group.members.length;
  const spendRow = (e: GroupView['expenses'][number]): AgendaRow => ({ id: e.id, picture: linePicture({ title: e.data.title, income: false }), tone: KIND_LOOKS[open.group.kind][1], title: upperFirst(e.data.title), detail: `${e.data.payer} trả, chia ${e.data.participants.length === whole ? whole : e.data.participants.join(', ')}`, value: <Sum>{amount(e.data.amount)}</Sum>, onOpen: () => editSpend(e), act: { Icon: Trash2, label: `Xoá ${e.data.title}`, onClick: () => { removeSpend(e); } } });

  return <WalletPage name="group">
    <Rooms label="Các nhóm" value={open.id} onPick={pick} add="Nhóm mới" onAdd={() => blank()} items={groups.map(g => ({ id: g.id, title: g.group.name, text: statusOf(g), picture: KIND_LOOKS[g.group.kind][0], tone: KIND_LOOKS[g.group.kind][1], bad: !g.settled && g.myBalance < -SETTLE_EPSILON }))} />
    <PageHero hue="yellow" label={`Nhóm ${open.group.name}`} picture={KIND_LOOKS[open.group.kind][0]} tag={<HeroTag Icon={Users} label={`Sửa nhóm ${open.group.name}`} end={<Pencil size={14} strokeWidth={2.5} aria-hidden="true" />} onClick={() => edit(open)}>{open.group.name}</HeroTag>}
      lead={<>{!open.expenses.length ? 'Đã chi chung' : clear ? 'Phần bạn đã xong' : me > 0 ? 'Bạn được nhận lại' : 'Bạn cần trả'}{eye}</>} value={big} size={sized(big)} bad={me < -SETTLE_EPSILON} sub={open.expenses.length ? <>Phần bạn chịu <b>{amount(open.myShare)}</b></> : `${SPLIT_KIND_LABELS[open.group.kind]}, ${whole} người, chưa ghi khoản nào`}>
      <div className="wq-crowd" aria-hidden="true">{open.group.members.slice(0, 7).map(m => <Face key={m} name={m} i={faceOf(m)} />)}<span>{whole > 7 ? `và ${whole - 7} người nữa` : `${whole} người cùng chia`}</span></div>
      <HeroStats items={[[brief(open.total), 'Chi chung'], [brief(ahead), 'Bạn đã trả'], [`${open.transfers.length} lần`, 'Cần chuyển']]} />
      <div className="wq-do"><button type="button" data-main="" onClick={() => newSpend(open)}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Khoản chi chung</button>{open.expenses.length > 0 && <button type="button" onClick={() => void send(open)}><Send size={17} strokeWidth={2.3} aria-hidden="true" />Nhắn nhóm</button>}</div>
    </PageHero>
    {done}

    {open.expenses.length > 0 && <section className="wh-card" aria-labelledby="wq-moves"><div className="wh-head"><h3 className="wh-title" id="wq-moves">Ai chuyển cho ai</h3></div>
      {open.transfers.length ? <><ul className="wq-moves">{open.transfers.map(t => <li key={t.from + t.to} data-do=""><button type="button" className="wq-row" aria-label={`${t.from} chuyển cho ${t.to}, ghi trả một phần`} onClick={() => setSettle({ id: null, from: t.from, to: t.to, amount: String(t.amount), day: today, owed: t.amount })}><span className="wq-duo" aria-hidden="true"><Face name={t.from} i={faceOf(t.from)} /><Face name={t.to} i={faceOf(t.to)} /></span><span className="wq-name"><span>{t.from}</span><small>chuyển cho {t.to}</small></span><strong><Sum>{amount(t.amount)}</Sum></strong></button><NowButton text="Đã trả" label={`${t.from} đã trả ${t.to}`} soft={t.from !== open.group.me} onClick={() => apply([settleChange(open.id, today, t.from, t.to, t.amount)], `Đã ghi ${t.from} trả ${t.to} ${vnd(t.amount)}.`, true)} /></li>)}</ul><p className="wq-note">Đây là cách trả ít lần nhất để cả nhóm hết nợ nhau. Mới trả một phần thì chạm vào hàng để nhập số.</p></>
        : <p className="wq-allset"><CircleCheck size={22} strokeWidth={2.3} aria-hidden="true" /><span>Cả nhóm đã cân bằng, không ai nợ ai.</span></p>}</section>}
    {open.expenses.length > 0 && <section className="wh-card" aria-labelledby="wq-balances"><div className="wh-head"><h3 className="wh-title" id="wq-balances">Số dư từng người</h3></div><BalanceBeams show={amount} rows={open.balances.map(b => ({ name: b.name, note: b.name === open.group.me && b.name !== 'Mình' ? 'bạn' : undefined, balance: b.balance }))} /></section>}
    <section className="wh-card" aria-labelledby="wq-spends"><div className="wh-head"><h3 className="wh-title" id="wq-spends">Khoản chi chung{open.expenses.length > 0 && <small>{open.expenses.length} khoản</small>}</h3></div>
      {open.expenses.length ? <Agenda label="Khoản chi chung" today={today} withMonth days={shown.map(g => ({ day: g.day, rows: g.rows.map(spendRow) }))} /> : <IdeaTiles label="Khoản hay chia" items={open.group.kind === 'house' ? [{ title: 'Tiền điện', picture: 'power', tone: 'yellow' }, { title: 'Đi chợ', picture: 'market', tone: 'mint' }, { title: 'Tiền nước', picture: 'water', tone: 'sky' }, { title: 'Tiền mạng', picture: 'wifi', tone: 'violet' }] : [{ title: 'Xăng xe', picture: 'fuel', tone: 'peach' }, { title: 'Ăn tối', picture: 'meal', tone: 'yellow' }, { title: 'Phòng ở', picture: 'key', tone: 'violet' }, { title: 'Vé vào cửa', picture: 'fun', tone: 'pink' }]} onPick={i => newSpend(open, i.title)} />}
      {more > 0 && <button type="button" className="wq-more" onClick={() => setAll(true)}>Xem cả {open.expenses.length} khoản</button>}</section>
    {open.settles.length > 0 && <section className="wh-card" aria-labelledby="wq-settles"><div className="wh-head"><h3 className="wh-title" id="wq-settles">Các lần đã trả<small>{open.settles.length} lần</small></h3></div>
      <ul className="wq-rows">{open.settles.map(s => <li key={s.id} className="wq-acted"><button type="button" className="wq-row" aria-label={`Sửa lần ${s.data.from} trả ${s.data.to}`} onClick={() => setSettle({ id: s.id, from: s.data.from, to: s.data.to, amount: String(s.data.amount), day: s.day!, owed: s.data.amount + (open.transfers.find(t => t.from === s.data.from && t.to === s.data.to)?.amount ?? 0) })}><RowInside picture="cash" tone="mint" title={`${s.data.from} trả ${s.data.to}`} detail={`Ngày ${Number(s.day!.slice(8))}/${Number(s.day!.slice(5, 7))}`} value={<Sum>{amount(s.data.amount)}</Sum>} /></button><button type="button" className="wq-act" aria-label={`Bỏ lần ${s.data.from} trả ${s.data.to}`} onClick={() => { removeSettle(s.id); }}><Trash2 size={17} strokeWidth={2.2} aria-hidden="true" /></button></li>)}</ul></section>}
    <div className="wq-do wq-quiet">{asking ? <><button type="button" data-bad="" onClick={() => { if (apply(deleteGroup(open), `Đã xoá nhóm ${open.group.name}. Khoản đã ghi vào Thu chi vẫn giữ.`, true)) { setAsking(false); setOpenId(null); } }}>Xoá cả nhóm</button><button type="button" onClick={() => setAsking(false)}>Giữ lại</button></> : <button type="button" onClick={() => setAsking(true)}><Trash2 size={16} strokeWidth={2.3} aria-hidden="true" />Xoá nhóm này</button>}</div>
    {tips}{sync}{forms}
  </WalletPage>;
}
