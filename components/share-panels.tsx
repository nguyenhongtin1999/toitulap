'use client';
// Ví · Bảng tấm vé của Chia tiền nhóm, món trong hóa đơn chung và danh sách chờ mua (mẫu 269, 272). Bảng chỉ gom phần người dùng nhập; kiểm tra và lưu vẫn ở nơi mở bảng.
import { useState } from 'react';
import { Calculator, CalendarDays, HandCoins, Hourglass, Layers, MessageSquareText, NotebookPen, ReceiptText, Tag, UserRound, Users } from 'lucide-react';
import { TicketPeople, TicketSums } from './wallet-ticket-parts';
import { TicketForm, categoryField, dayField, ideas, noteField } from './wallet-ticket-form';
import { SPLIT_KINDS, WISH_WAITS, type Expense, type SplitGroup, type Wish } from '../lib/life-spaces';
import { SPLIT_KIND_LABELS, parseMembers, shares } from '../lib/split-groups';
import type { CostLine } from '../lib/everyday';
import { readAmount } from '../lib/everyday-math.mjs';
import { amountOf, vnd } from '../lib/ledger';
import { settleAmount } from '../lib/wallet-panel';
import { dayMonth, weekdayShort } from '../lib/wallet-widget';
import { linePicture, wordPicture, type PictureId } from '../lib/wallet-picture';

const listed = (names: readonly string[], everyone: number) => names.length === everyone ? `cả ${everyone} người` : `${names.length} người`;

/* ---- Nhóm chia tiền */
export type GroupForm = { id: string | null; name: string; kind: SplitGroup['kind']; me: string; others: string; note: string; error: string };
const KIND_PICTURES: Record<SplitGroup['kind'], PictureId> = { house: 'home', trip: 'trip', party: 'meal', custom: 'friends' };
/** Nhóm mới hoặc sửa nhóm (mẫu 272): gõ tên tới đâu, từng người hiện ra tới đó. */
export function GroupPanel({ form, renamed, onChange, onSave, onClose }: { form: GroupForm; /** Người vừa được đổi tên, để nói trước là các khoản đã ghi sẽ đổi theo. */ renamed: readonly (readonly [string, string])[]; onChange: (form: GroupForm) => void; onSave: () => void; onClose: () => void }) {
  const patch = (next: Partial<GroupForm>) => onChange({ ...form, error: '', ...next }), name = form.name.trim(), members = parseMembers(form.others, form.me.trim() || 'Mình'), people = members.map((m, i) => ({ id: m, name: m, note: i ? 'cùng chia' : 'là bạn' }));
  return <TicketForm title={form.id ? 'Sửa nhóm' : 'Nhóm chia tiền mới'} tag="Nhóm chia tiền" Icon={Users} tone="yellow" className="wt-ask" picture={KIND_PICTURES[form.kind]} onClose={onClose} error={form.error}
    big={name || 'Chia tiền với ai?'} sub={members.length > 1 ? `${members.length} người cùng chia` : 'Thêm ít nhất một người nữa'}
    before={members.length > 1 ? <TicketPeople label="Người trong nhóm" people={people} value={members} /> : undefined}
    rows={[
      { kind: 'text', name: 'name', tone: 'yellow', Icon: Tag, label: 'Tên nhóm', value: form.name, max: 60, placeholder: 'phòng 302, đi Đà Lạt…', onChange: next => patch({ name: next }) },
      { kind: 'text', name: 'others', tone: 'sky', Icon: Users, label: 'Người khác', value: form.others, max: 400, placeholder: 'Lan, Minh, Tuấn', onChange: others => patch({ others }) },
      { kind: 'pick', name: 'kind', tone: 'mint', Icon: Layers, label: 'Nhóm này để', items: SPLIT_KINDS.map(id => ({ id, label: SPLIT_KIND_LABELS[id], picture: KIND_PICTURES[id] })), value: form.kind, onChange: (kind: GroupForm['kind']) => patch({ kind }) },
      { kind: 'text', name: 'me', tone: 'violet', Icon: UserRound, label: 'Tên của bạn', value: form.me, max: 30, placeholder: 'Mình', onChange: me => patch({ me }) },
      noteField(form.note, note => patch({ note }), 'cách chia, ngày chốt…'),
    ]}
    notes={[renamed.length ? `${renamed.map(([a, b]) => `${a} đổi thành ${b}`).join(', ')}: các khoản đã ghi mang tên mới theo.` : 'Các tên cách nhau bằng dấu phẩy, chỉ nằm trong sổ của bạn.']}
    checks={[{ bad: !name, text: 'Đặt tên cho nhóm.', at: 'name' }, { bad: members.length < 2, text: 'Thêm ít nhất một người nữa.', at: 'others' }, { bad: members.length > 12, text: 'Một nhóm tối đa 12 người.', at: 'others' }]} save="Lưu nhóm" onSave={onSave} />;
}
export type GroupSpendForm = { /** Có khi đang sửa khoản đã ghi. */ id: string | null; title: string; amount: string; day: string; payer: string; participants: string[]; logMine: boolean; category: Expense['category']; error: string };
const SHARED_IDEAS = ideas([['Tiền điện', 'power'], ['Tiền nhà', 'rent'], ['Tiền nước', 'water'], ['Đi chợ', 'market'], ['Ăn tối', 'meal'], ['Xăng xe', 'fuel'], ['Tiền mạng', 'wifi']]);
/** Khoản chi chung (mẫu 272): chạm từng người để thêm hoặc bớt, phần mỗi người tính lại ngay. */
export function GroupSpendPanel({ form, group, today, onChange, onSave, onDelete, onClose }: { form: GroupSpendForm; group: SplitGroup; today: string; onChange: (form: GroupSpendForm) => void; onSave: () => void; onDelete?: () => void; onClose: () => void }) {
  const patch = (next: Partial<GroupSpendForm>) => onChange({ ...form, error: '', ...next }), { me, members } = group, title = form.title.trim(), amount = amountOf(form.amount) ?? 0, parts = new Map(shares(amount, form.participants)), n = form.participants.length, mine = form.participants.includes(me), called = (m: string) => m === me && m !== 'Mình' ? `${m} (bạn)` : m;
  return <TicketForm title={form.id ? 'Sửa khoản chi chung' : 'Khoản chi chung'} tag={`Chi chung ${group.name}`} Icon={Users} tone="blue" picture={linePicture({ title: form.title, income: false, category: form.category })} onClose={onClose} error={form.error}
    lead={title || 'Chi chung việc gì?'} amount={{ label: 'Số tiền cả nhóm', value: form.amount, onChange: next => patch({ amount: next }) }} sub={!n ? 'Chưa chọn ai để chia' : amount ? `Chia ${n}, mỗi người ${vnd(Math.ceil(amount / n))}` : `Chia đều cho ${listed(form.participants, members.length)}`} bad={!n}
    before={<TicketPeople label="Chia đều cho" value={form.participants} onToggle={id => patch({ participants: members.filter(m => (m === id) !== form.participants.includes(m)) })} people={members.map(m => ({ id: m, name: m, note: !form.participants.includes(m) ? 'không chia' : amount ? vnd(parts.get(m) ?? 0) : '0 ₫', badge: m === form.payer ? 'Trả trước' : undefined }))} />}
    rows={[
      { kind: 'text', name: 'title', tone: 'mint', Icon: Tag, label: 'Chi cho', value: form.title, max: 80, placeholder: 'tiền điện, ăn tối…', ideas: form.id ? undefined : SHARED_IDEAS, onChange: next => patch({ title: next }) },
      { kind: 'pick', name: 'payer', tone: 'yellow', Icon: HandCoins, label: 'Ai trả trước', items: members.map(m => ({ id: m, label: called(m) })), value: form.payer, onChange: payer => patch({ payer }) },
      dayField('Ngày chi', form.day, day => patch({ day }), today, { side: 'past', max: today }),
      mine && { kind: 'switch', name: 'mine', tone: 'sky', Icon: NotebookPen, label: 'Ghi phần mình vào sổ', hint: 'chỉ phần bạn chịu, không gồm phần trả hộ người khác', checked: form.logMine, onChange: logMine => patch({ logMine }) },
      mine && form.logMine && categoryField(form.category, category => patch({ category }), amount ? `Ghi ${vnd(parts.get(me) ?? 0)} vào` : 'Ghi vào mục'),
    ]}
    checks={[{ bad: !title, text: 'Ghi chi cho việc gì.', at: 'title' }, { bad: !amount, text: 'Nhập số tiền cả nhóm.', at: 'amount' }, { bad: !n, text: 'Chọn ít nhất một người chia phần.' }, { bad: !form.day, text: 'Chọn ngày chi.', at: 'day' }]} save={form.id ? 'Lưu thay đổi' : 'Lưu khoản chung'} onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá khoản chung này.', run: onDelete }} />;
}
/** Một lần trả giữa hai người (mẫu 266): ghi trả một phần, hoặc sửa số tiền và ngày của lần đã ghi. `owed`: số cần chuyển lúc này để hai người hết nợ. */
export type SettleForm = { id: string | null; from: string; to: string; amount: string; day: string; owed: number };
export function GroupSettlePanel({ form, today, onSave, onDelete, onClose }: { form: SettleForm; today: string; onSave: (amount: number, day: string) => void; onDelete?: () => void; onClose: () => void }) {
  const [value, setValue] = useState(form.amount), [day, setDay] = useState(form.day), amount = amountOf(value) ?? 0, { from, to, owed } = form;
  return <TicketForm title={form.id ? 'Sửa lần trả' : 'Ghi lần trả'} tag="Trả nhau" Icon={HandCoins} tone="green" picture="cash" onClose={onClose}
    lead={`${from} trả ${to}`} amount={{ label: 'Số tiền đã trả', value, onChange: setValue }} sub={!owed ? 'Hai người đã hết nợ nhau' : amount > owed ? `Nhiều hơn số cần chuyển ${vnd(amount - owed)}` : amount && amount < owed ? `Sẽ còn thiếu ${vnd(owed - amount)}` : `Cần chuyển ${vnd(owed)}`}
    before={owed > 0 ? <TicketSums value={value} onPick={setValue} items={[{ label: 'Trả hết', sum: owed }, ...(owed >= 2000 ? [{ label: 'Một nửa', sum: Math.ceil(owed / 2000) * 1000 }] : [])]} /> : undefined}
    rows={[dayField('Ngày trả', day, next => setDay(next || today), today, { side: 'past', max: today })]}
    checks={[{ bad: !amount, text: 'Nhập số tiền đã trả.', at: 'amount' }]} save={form.id ? 'Lưu thay đổi' : 'Ghi đã trả'} onSave={() => onSave(amount, day)} remove={onDelete && { ask: 'Chạm vào đây để xoá lần trả này.', run: onDelete }} />;
}

/* ---- Một món trong hóa đơn đang chia, hoặc một chi phí của buổi đi chơi */
const COST_IDEAS = { bill: ideas([['Đồ ăn', 'meal'], ['Đồ uống', 'market'], ['Phòng', 'home'], ['Đi lại', 'travel'], ['Quà', 'gift']]), outing: ideas([['Vé vào cửa', 'fun'], ['Ăn uống', 'meal'], ['Đi lại', 'scooter'], ['Cà phê', 'friends'], ['Quà', 'gift']]) };
/** `names`: có danh sách tên khi hóa đơn chia theo từng món (mẫu 272). */
export function CostPanel({ type, line, isNew, names, count, onSave, onDelete, onClose }: { type: 'outing' | 'bill'; line: CostLine; isNew: boolean; names: readonly string[] | null; count: number; onSave: (line: CostLine) => boolean; onDelete: () => void; onClose: () => void }) {
  const [draft, setDraft] = useState(line), bill = type === 'bill', title = draft.title.trim(), settled = settleAmount(draft.amount), amount = readAmount(settled), sharing = names ? draft.people.length : count, each = amount && sharing ? Math.ceil(amount / sharing) : 0;
  const toggle = (id: string) => setDraft({ ...draft, people: draft.people.includes(id) ? draft.people.filter(p => p !== id) : [...draft.people, id] });
  return <TicketForm title={isNew ? (bill ? 'Thêm món, khoản chi' : 'Thêm chi phí') : 'Sửa món, khoản chi'} tag={bill ? 'Món trong hóa đơn' : 'Dự tính đi chơi'} Icon={bill ? ReceiptText : Calculator} tone={bill ? 'blue' : 'yellow'} picture={title ? linePicture({ title, income: false }) : bill ? 'bill' : 'friends'} onClose={onClose}
    lead={title || (bill ? 'Món gì trong hóa đơn?' : 'Chi phí gì?')} amount={{ label: 'Số tiền', value: draft.amount, digits: 11, max: 99_999_999_999, onChange: next => setDraft({ ...draft, amount: next }) }} sub={each && sharing > 1 ? `Chia ${sharing}, mỗi người ${vnd(each)}` : names && !sharing ? 'Chưa chọn ai dùng món này' : 'Chưa biết giá thì để trống'} bad={!!names && !sharing}
    before={names ? <TicketPeople label="Ai dùng món này" value={draft.people} onToggle={toggle} people={names.map((name, i) => ({ id: String(i), name: name || `Người ${i + 1}`, note: !draft.people.includes(String(i)) ? 'không dùng' : each ? vnd(each) : '0 ₫' }))} /> : undefined}
    rows={[
      { kind: 'text', name: 'title', tone: 'yellow', Icon: Tag, label: 'Tên khoản', value: draft.title, max: 120, placeholder: bill ? 'lẩu, đồ uống…' : 'vé xem phim…', ideas: isNew || !line.title ? COST_IDEAS[type] : undefined, onChange: next => setDraft({ ...draft, title: next }) },
      { kind: 'fact', name: 'people', tone: 'sky', Icon: Users, label: names ? 'Người dùng món này' : 'Chia đều cho', value: `${sharing} người` },
      { kind: 'fact', name: 'each', tone: 'mint', Icon: HandCoins, label: 'Mỗi người khoảng', value: vnd(each), soft: !each },
    ]}
    notes={[bill ? 'Ghi đúng giá trên hóa đơn để chia cho đủ.' : 'Dự tính trước cho buổi hẹn, chưa phải hóa đơn.']}
    checks={[{ bad: !title, text: 'Đặt tên khoản trước khi lưu.', at: 'title' }, { bad: draft.amount !== '' && amount === null, text: 'Chưa đọc được số tiền.', at: 'amount' }]}
    save="Lưu khoản" onSave={() => { if (onSave({ ...draft, title, amount: settled })) onClose(); }} remove={!isNew && { ask: 'Chạm vào đây để xoá khoản này.', run: onDelete }} />;
}

/** Người cùng chia hóa đơn (mẫu 272): gõ một lượt tên cả nhóm, ai cũ thì giữ nguyên phần đã ghi. */
export function BillPeoplePanel({ names, onSave, onClose }: { names: readonly string[]; onSave: (names: string[]) => void; onClose: () => void }) {
  const [me, setMe] = useState(names[0] ?? ''), [others, setOthers] = useState(() => names.slice(1).every((n, i) => n === `Người ${i + 2}`) ? '' : names.slice(1).join(', ')), blank = !others.trim() && names.length > 1;
  const typed = parseMembers(others, me.trim() || 'Bạn'), list = blank ? [typed[0]!, ...names.slice(1)] : typed;
  return <TicketForm title="Người cùng chia hóa đơn" tag="Người cùng chia" Icon={Users} tone="yellow" className="wt-ask" picture="friends" onClose={onClose}
    big="Chia với ai?" sub={list.length > 1 ? `${list.length} người, kể cả bạn` : 'Chỉ có mình bạn'}
    before={<TicketPeople label="Người cùng chia" people={list.map((n, i) => ({ id: `${i}`, name: n, note: i ? 'cùng chia' : 'là bạn' }))} value={list.map((_, i) => `${i}`)} />}
    rows={[
      { kind: 'text', name: 'others', tone: 'sky', Icon: Users, label: 'Người khác', value: others, max: 600, placeholder: 'Lan, Minh, Tuấn', onChange: setOthers },
      { kind: 'text', name: 'me', tone: 'violet', Icon: UserRound, label: 'Tên của bạn', value: me, max: 30, placeholder: 'Bạn', onChange: setMe },
    ]}
    notes={['Các tên cách nhau bằng dấu phẩy. Ai còn trong danh sách thì giữ nguyên món đã chọn và số đã trả.']}
    checks={[{ bad: list.length > 30, text: 'Một hóa đơn tối đa 30 người.', at: 'others' }]} save="Lưu danh sách" onSave={() => onSave(list)} />;
}
/** Một người trong hóa đơn (mẫu 266): tên, và số tiền người ấy đã bỏ ra khi mỗi người trả một ít. */
export function BillPersonPanel({ name, share, total, paid, only, onSave, onRemove, onClose }: { name: string; /** Phần phải chịu; null khi hóa đơn chưa chia được. */ share: number | null; total: number; paid: string; /** Còn đúng một người thì không bỏ được nữa. */ only: boolean; onSave: (next: { name: string; paid: string }) => void; onRemove: () => void; onClose: () => void }) {
  const [draft, setDraft] = useState(name), [value, setValue] = useState(paid), settled = settleAmount(value), given = readAmount(settled) ?? 0, left = share === null ? null : share - given;
  return <TicketForm title="Phần của một người" tag="Phần của một người" Icon={UserRound} tone="yellow" picture="wallet" onClose={onClose}
    lead={`${draft.trim() || 'Người này'} đã trả`} amount={{ label: 'Số tiền đã trả', value, digits: 11, max: 99_999_999_999, onChange: setValue }} sub={share === null ? 'Hóa đơn chưa chia được' : `Phần phải chịu ${vnd(share)}`}
    before={<TicketSums value={value} onPick={setValue} items={[...(share ? [{ label: 'Đúng phần mình', sum: share }] : []), ...(total && total !== share ? [{ label: 'Cả hóa đơn', sum: total }] : [])]} />}
    rows={[
      { kind: 'text', name: 'name', tone: 'sky', Icon: UserRound, label: 'Tên', value: draft, max: 60, placeholder: 'Lan, Minh…', onChange: setDraft },
      left !== null && { kind: 'fact', name: 'left', tone: left > 0 ? 'late' : 'mint', Icon: HandCoins, label: left > 0 ? 'Còn phải trả' : left < 0 ? 'Được nhận lại' : 'Còn lại', value: left ? vnd(Math.abs(left)) : 'Vừa đủ', good: left <= 0 },
    ]}
    notes={['Số đã trả do bạn ghi để đối chiếu, app không xem được giao dịch ngân hàng.']}
    checks={[{ bad: value !== '' && readAmount(settled) === null, text: 'Chưa đọc được số tiền.', at: 'amount' }]}
    save="Lưu" onSave={() => onSave({ name: draft.trim(), paid: given ? String(given) : '' })} remove={!only && { ask: `Chạm vào đây để bỏ ${draft.trim() || 'người này'} khỏi hóa đơn.`, run: onRemove }} />;
}

/* ---- Chờ mua */
export type WishForm = { /** Món đang chờ muốn sửa lại; giờ chờ vẫn tính từ lúc đã thêm. */ id: string | null; addedAt: number | null; name: string; price: string; reason: string; category: Expense['category']; waitHours: Wish['waitHours']; error: string };
const WISH_IDEAS = ideas([['Tai nghe', 'fun'], ['Giày chạy', 'sport'], ['Áo khoác', 'clothes'], ['Mỹ phẩm', 'shopping'], ['Sách', 'study']]);
/** Món muốn mua (mẫu 269): chờ một hai ngày, còn thích thì mua. */
export function WishPanel({ form, onChange, onSave, onDelete, onClose }: { form: WishForm; onChange: (form: WishForm) => void; onSave: () => void; onDelete?: () => void; onClose: () => void }) {
  const patch = (next: Partial<WishForm>) => onChange({ ...form, error: '', ...next }), name = form.name.trim(), [opened] = useState(() => Date.now()), end = new Date((form.addedAt ?? opened) + form.waitHours * 3_600_000), ready = end.getTime() <= opened, day = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;
  return <TicketForm title={form.id ? 'Sửa món đang chờ' : 'Món muốn mua'} tag="Chờ mua" Icon={Hourglass} tone="yellow" picture={wordPicture(form.name) ?? 'shopping'} onClose={onClose} error={form.error}
    lead={name || 'Đang muốn mua gì?'} amount={{ label: 'Giá', value: form.price, onChange: price => patch({ price }) }} sub={ready ? 'Đã đợi đủ, giờ quyết được rồi' : `Quyết sau ${end.getHours()}:${String(end.getMinutes()).padStart(2, '0')} ${weekdayShort(day)} ${dayMonth(day)}`}
    rows={[
      { kind: 'text', name: 'name', tone: 'yellow', Icon: Tag, label: 'Tên món', value: form.name, max: 80, placeholder: 'tai nghe, giày chạy…', ideas: form.id ? undefined : WISH_IDEAS, onChange: next => patch({ name: next }) },
      { kind: 'pick', name: 'wait', tone: 'late', Icon: CalendarDays, label: 'Chờ bao lâu', fold: true, items: WISH_WAITS.map(h => ({ id: String(h), label: `${h} giờ` })), value: String(form.waitHours), onChange: id => patch({ waitHours: Number(id) as Wish['waitHours'] }) },
      { kind: 'text', name: 'reason', tone: 'violet', Icon: MessageSquareText, label: 'Vì sao', value: form.reason, max: 200, placeholder: 'đôi cũ đã mòn đế…', onChange: reason => patch({ reason }) },
      categoryField(form.category, category => patch({ category }), 'Nếu mua, ghi vào'),
    ]}
    checks={[{ bad: !name, text: 'Ghi tên món muốn mua.', at: 'name' }, { bad: !amountOf(form.price), text: 'Nhập giá, ví dụ 890.000.', at: 'amount' }]} save={form.id ? 'Lưu thay đổi' : 'Bắt đầu chờ'} saveIcon={form.id ? undefined : Hourglass} onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá món này.', run: onDelete }} />;
}
