// Ở ghép: người ở cùng, điều đã chốt, việc nhà xoay vòng, khoản góp hằng tháng, khách ghé. Chỉ tính và soạn thay đổi để lưu,
// câu chữ và hình nằm ở lib/shared-home-look.ts. Người và tiền chung lấy từ nhóm chia tiền loại “Ở ghép” của sổ tiền (lib/split-groups.ts),
// nên ghi ở đây hay ở Ví đều là một sổ; phần còn lại nằm trong Sổ nhà.
import { nextDue } from './chores.ts';
import { dayDiff, shiftDay } from './habits.ts';
import { HOUSE_TOPICS, type HouseBill, type HouseDone, type HouseGuest, type HouseRule, type HouseSetup, type HouseTopic, type HouseTurn, type LifeChange, type LifeItem } from './life-spaces.ts';
import { groupChange, groupViews, membersInUse, saveGroup, type GroupView } from './split-groups.ts';

/** Thay đổi của hai sổ: Sổ nhà và sổ tiền. */
export type HouseChanges = { home?: LifeChange[]; money?: LifeChange[] };
type Row<T> = { id: string; day: string | null; data: T };
const rowsOf = <T>(items: readonly LifeItem[], kind: string) => items.filter(item => item.kind === kind) as unknown as Row<T>[];
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(14)), b => (b % 36).toString(36)).join('');
export const nameKey = (name: string) => name.trim().toLocaleLowerCase('vi');
export const sameName = (a: string, b: string) => nameKey(a) === nameKey(b);
const has = (list: readonly string[], name: string) => list.some(other => sameName(other, name));
const change = (id: string, kind: string, data: object, day: string | null = null): LifeChange => ({ id, kind, day, data: data as Record<string, unknown> });

// ---------------------------------------------------------------- Nhà và người ở cùng
export type House = { /** Nhóm chia tiền của nhà; chưa có ai thì null. */ group: GroupView | null; /** Mọi nhóm loại “Ở ghép”, để đổi khi có hơn một nhà. */ houses: GroupView[]; setup: HouseSetup; /** Người đang ở, bạn đứng đầu. */ people: string[]; away: string[]; me: string };
export const ME = 'Mình';
export function houseOf(home: readonly LifeItem[], money: readonly LifeItem[]): House {
  const setup = rowsOf<HouseSetup>(home, 'hsetup')[0]?.data ?? { groupId: null, away: [] }, houses = groupViews(money).filter(view => view.group.kind === 'house');
  // Đã chọn nhà thì theo nhà đó; chưa chọn thì lấy nhà có ghi chép gần nhất.
  const group = houses.find(view => view.id === setup.groupId) ?? [...houses].sort((a, b) => (b.last ?? '').localeCompare(a.last ?? ''))[0] ?? null, me = group?.group.me ?? ME;
  const away = group ? group.group.members.filter(name => !sameName(name, me) && has(setup.away, name)) : [], rest = group ? group.group.members.filter(name => !sameName(name, me) && !has(away, name)) : [];
  return { group, houses, setup, people: group ? [me, ...rest] : [], away, me };
}
/** Số thứ tự của một người trong nhà, để lấy màu và đôi dép riêng; người đã dọn đi vẫn giữ chỗ nên màu của người khác không đổi. */
export const seatOf = (house: House, name: string) => { const seats = house.group?.group.members ?? [house.me], at = seats.findIndex(other => sameName(other, name)); return at < 0 ? null : at; };
export const isMe = (house: House, name: string) => sameName(house.me, name);

const setupChange = (house: House, next: Partial<HouseSetup>) => change('hs-home', 'hsetup', { ...house.setup, ...next });
/** Chuyển sang nhà khác: danh sách đã dọn đi là của nhà cũ nên bỏ. */
export const chooseHouse = (house: House, groupId: string): HouseChanges => ({ home: [setupChange(house, { groupId, away: [] })] });
/** Thêm một người ở cùng: chưa có nhà thì lập nhóm mới, người từng dọn đi thì đón về đúng chỗ cũ. */
export function addPerson(house: House, name: string): HouseChanges {
  const clean = name.trim();
  if (!house.group) return { money: [groupChange(null, { name: 'Nhà mình', kind: 'house', members: [ME, clean], me: ME, note: '' })] };
  if (has(house.away, clean)) return { home: [setupChange(house, { groupId: house.group.id, away: house.setup.away.filter(other => !sameName(other, clean)) })] };
  return { money: [groupChange(house.group.id, { ...house.group.group, members: [...house.group.group.members, clean] })] };
}
/** Một người dọn đi: còn trong khoản chung thì giữ lại trong nhóm và đánh dấu đã dọn đi, chưa dính khoản nào thì bỏ hẳn khỏi nhóm. */
export function removePerson(house: House, name: string): HouseChanges {
  const { group } = house;
  if (!group) return {};
  const left = group.group.members.filter(other => !sameName(other, name));
  return !membersInUse(group).has(nameKey(name)) && left.length > 1 ? { money: [groupChange(group.id, { ...group.group, members: left })] } : { home: [setupChange(house, { groupId: group.id, away: [...house.setup.away.filter(other => !sameName(other, name)), name] })] };
}
/** Đổi tên một người: khoản chung, lượt việc nhà, khoản hằng tháng, khách ghé đều mang tên mới theo. */
export function renamePerson(house: House, home: readonly LifeItem[], from: string, to: string): HouseChanges {
  const { group } = house, clean = to.trim(), swap = (name: string) => sameName(name, from) ? clean : name;
  if (!group) return {};
  const members = [group.group.me, ...group.group.members.filter(name => !sameName(name, group.group.me))].map(swap);
  return {
    money: saveGroup(group, { ...group.group, members, me: swap(group.group.me) }),
    home: [
      ...rowsOf<HouseTurn>(home, 'hturn').filter(row => has(row.data.people, from)).map(row => change(row.id, 'hturn', { ...row.data, people: row.data.people.map(swap) })),
      ...rowsOf<HouseDone>(home, 'hdone').filter(row => sameName(row.data.who, from)).map(row => change(row.id, 'hdone', { ...row.data, who: clean }, row.day)),
      ...rowsOf<HouseBill>(home, 'hbill').filter(row => sameName(row.data.payer, from)).map(row => change(row.id, 'hbill', { ...row.data, payer: clean })),
      ...rowsOf<HouseGuest>(home, 'hguest').filter(row => sameName(row.data.host, from)).map(row => change(row.id, 'hguest', { ...row.data, host: clean }, row.day)),
      ...(has(house.setup.away, from) ? [setupChange(house, { away: house.setup.away.map(swap) })] : []),
    ],
  };
}

// ---------------------------------------------------------------- Quy ước
export type RuleView = HouseRule & { id: string; /** Đánh dấu từ trang cũ, chưa chọn lại cách nào. */ legacy: boolean };
/** Bốn điều của trang cũ: ai đã bấm Ghi nhận thì mang đúng câu của điều ấy sang. */
const LEGACY: Partial<Record<HouseTopic, { value: string; text: string }>> = {
  quiet: { value: '23:00', text: 'Sau 23:00, báo trước nếu có việc' }, kitchen: { value: 'day', text: 'Dọn phần mình dùng trong ngày' },
  bills: { value: '', text: 'Chốt ngày và giữ ảnh hóa đơn' }, guests: { value: '', text: 'Nhắn trước và tôn trọng không gian riêng' },
};
/** Mọi điều theo đúng thứ tự: tám điều có sẵn rồi tới điều tự thêm. `legacy` là danh sách đã ghi nhận ở trang cũ. */
export function ruleViews(home: readonly LifeItem[], legacy: readonly string[] = []): RuleView[] {
  const rows = new Map(rowsOf<HouseRule>(home, 'hrule').map(row => [row.id, row.data]));
  const fixed = HOUSE_TOPICS.map((topic): RuleView => {
    const id = `hr-${topic}`, row = rows.get(id), old = !row && legacy.includes(topic) ? LEGACY[topic] : undefined;
    return { id, ...(row ?? { topic, title: '', value: old?.value ?? '', text: old?.text ?? '', agreed: !!old, agreedOn: null }), legacy: !!old };
  });
  return [...fixed, ...[...rows].filter(([, rule]) => rule.topic === 'custom').map(([id, rule]) => ({ id, ...rule, legacy: false }))];
}
/** Chốt một điều, hoặc lưu lại cách khác; ngày chốt lần đầu được giữ. */
export const agreeRule = (rule: RuleView, value: string, text: string, today: string): HouseChanges => ({ home: [change(rule.id, 'hrule', { topic: rule.topic, title: rule.title, value, text: text.trim(), agreed: true, agreedOn: rule.agreed && rule.agreedOn ? rule.agreedOn : today } satisfies HouseRule)] });
/** Bỏ chốt: điều có sẵn về lại chưa bàn, điều tự thêm thì xoá. */
export const dropRule = (rule: RuleView): HouseChanges => ({ home: [rule.topic === 'custom' ? { id: rule.id, deleted: true } : change(rule.id, 'hrule', { topic: rule.topic, title: '', value: rule.value, text: rule.text, agreed: false, agreedOn: null } satisfies HouseRule)] });
export const ownRule = (title: string, text: string, today: string, id: string | null = null): LifeChange => change(id ?? rid('hr-x'), 'hrule', { topic: 'custom', title: title.trim(), value: '', text: text.trim(), agreed: true, agreedOn: today } satisfies HouseRule);
/** Mã của những điều đã chốt, để Trợ lý, Xem nhanh và Bộ sưu tập cùng đếm đúng. */
export const agreedIds = (rules: readonly RuleView[]) => rules.filter(rule => rule.agreed).map(rule => rule.id.slice(3));

// ---------------------------------------------------------------- Việc nhà xoay vòng
export type TurnView = { id: string; turn: HouseTurn; /** Thứ tự lượt, chỉ gồm người đang ở. */ people: string[]; at: number; who: string; mine: boolean; /** Âm là trễ, 0 là hôm nay. */ daysLeft: number };
const place = <T>(list: readonly T[], at: number) => list[((at % list.length) + list.length) % list.length]!;
/** Người đã dọn đi thì bỏ qua lượt; việc cả nhà cùng làm thì người mới vào đứng cuối vòng. */
function order(turn: HouseTurn, people: readonly string[]) {
  if (!people.length) return { people: turn.people, at: turn.at };
  const kept = turn.people.filter(name => has(people, name)), list = turn.everyone || !kept.length ? [...kept, ...people.filter(name => !has(kept, name))] : kept;
  // Người đang tới lượt đã đi thì tới người kế tiếp còn ở.
  for (let step = 0; step < turn.people.length; step++) { const at = list.findIndex(name => sameName(name, place(turn.people, turn.at + step))); if (at >= 0) return { people: list, at }; }
  return { people: list, at: 0 };
}
/** Việc đang chờ chính bạn đứng đầu, rồi tới việc gần ngày nhất. */
export function turnViews(home: readonly LifeItem[], house: House, today: string): TurnView[] {
  return rowsOf<HouseTurn>(home, 'hturn').map(({ id, data: turn }): TurnView => {
    const { people, at } = order(turn, house.people), who = people[at]!;
    return { id, turn, people, at, who, mine: isMe(house, who), daysLeft: dayDiff(today, turn.due) };
  }).sort((a, b) => Number(waitsForMe(b)) - Number(waitsForMe(a)) || a.turn.due.localeCompare(b.turn.due) || Number(b.mine) - Number(a.mine) || a.turn.title.localeCompare(b.turn.title, 'vi'));
}
/** Tới lượt bạn, hẹn hôm nay hoặc đã trễ. */
export const waitsForMe = (view: TurnView) => view.mine && view.daysLeft <= 0;
export const myTurns = (turns: readonly TurnView[]) => turns.filter(waitsForMe);
/** Ai làm lượt thứ `step` kể từ lượt này, vào ngày nào. */
export function turnAhead(view: TurnView, step: number, today: string) {
  let day = view.turn.due;
  for (let i = 0; i < step; i++) day = nextDue(view.turn.repeat, i === 0 && day < today ? today : day);
  return { who: place(view.people, view.at + step), day };
}
const DONE_KEPT = 4000;
/** Xong một lượt: ghi lại ai làm, hẹn lần sau, chuyển sang người kế. Sổ lượt dài quá thì bỏ bớt những lượt cũ nhất. */
export function finishTurn(view: TurnView, home: readonly LifeItem[], today: string): HouseChanges {
  const next = turnAhead(view, 1, today), done = rowsOf<HouseDone>(home, 'hdone'), old = done.length < DONE_KEPT ? [] : [...done].sort((a, b) => a.day!.localeCompare(b.day!)).slice(0, done.length - DONE_KEPT + 50);
  return { home: [change(view.id, 'hturn', { ...view.turn, people: view.people, at: (view.at + 1) % view.people.length, due: next.day } satisfies HouseTurn), change(rid('hd'), 'hdone', { turnId: view.id, title: view.turn.title, who: view.who } satisfies HouseDone, today), ...old.map(row => ({ id: row.id, deleted: true as const }))] };
}
/** Đổi chỗ người đang tới lượt với người kế. */
export function swapTurn(view: TurnView): HouseChanges {
  const people = [...view.people], next = (view.at + 1) % people.length;
  [people[view.at], people[next]] = [people[next]!, people[view.at]!];
  return { home: [change(view.id, 'hturn', { ...view.turn, people, at: view.at } satisfies HouseTurn)] };
}
/** Lưu một việc: `first` là người làm trước; giữ nguyên vòng đang chạy nếu vẫn chừng ấy người. */
export function saveTurn(view: TurnView | null, house: House, input: Pick<HouseTurn, 'title' | 'art' | 'repeat' | 'due'> & { people: readonly string[]; first: string }): HouseChanges {
  const everyone = house.people.length > 0 && house.people.every(name => has(input.people, name)), before = view?.people.filter(name => has(input.people, name)) ?? [], people = [...before, ...input.people.filter(name => !has(before, name))];
  return { home: [change(view?.id ?? rid('ht'), 'hturn', { title: input.title.trim(), art: input.art, repeat: input.repeat, due: input.due, people, at: Math.max(0, people.findIndex(name => sameName(name, input.first))), everyone } satisfies HouseTurn)] };
}
/** Số lượt mỗi người đã làm trong 30 ngày qua. */
export const turnsDone = (home: readonly LifeItem[], name: string, today: string) => rowsOf<HouseDone>(home, 'hdone').filter(row => sameName(row.data.who, name) && row.day! > shiftDay(today, -30) && row.day! <= today).length;
/** Một lượt trên lịch: đã làm thì lấy từ sổ lượt, sắp tới thì tính theo vòng xoay. Lượt trễ đứng chờ ở hôm nay. */
export type TurnSlot = { day: string; turnId: string; title: string; who: string; done: boolean; late: boolean };
const startOf = (view: TurnView, today: string) => view.turn.due < today ? today : view.turn.due;
const slotAt = (view: TurnView, step: number, day: string): TurnSlot => ({ day, turnId: view.id, title: view.turn.title, who: place(view.people, view.at + step), done: false, late: step === 0 && view.daysLeft < 0 });
function slotsUntil(view: TurnView, until: string, today: string) {
  const slots: TurnSlot[] = [];
  for (let step = 0, day = startOf(view, today); day <= until; step++, day = nextDue(view.turn.repeat, day)) slots.push(slotAt(view, step, day));
  return slots;
}
/** Lượt đầu tiên của một việc sau ngày `after`. */
export function slotAfter(view: TurnView, after: string, today: string): TurnSlot {
  let step = 0, day = startOf(view, today);
  while (day <= after) { day = nextDue(view.turn.repeat, day); step++; }
  return slotAt(view, step, day);
}
/** Mọi lượt từ ngày `from` tới hết ngày `until`, xếp theo ngày; cùng ngày thì lượt đã làm đứng trước. */
export const turnSlots = (home: readonly LifeItem[], turns: readonly TurnView[], from: string, until: string, today: string): TurnSlot[] => [
  ...rowsOf<HouseDone>(home, 'hdone').map(({ day, data }): TurnSlot => ({ day: day!, turnId: data.turnId, title: data.title, who: data.who, done: true, late: false })), ...turns.flatMap(view => slotsUntil(view, until, today)),
].filter(slot => slot.day >= from && slot.day <= until).sort((a, b) => a.day.localeCompare(b.day) || Number(b.done) - Number(a.done));
/** Ngày đầu tiên có ghi một lượt đã làm; chưa ghi lượt nào thì null. */
export const firstTurnDay = (home: readonly LifeItem[]) => rowsOf<HouseDone>(home, 'hdone').reduce<string | null>((first, { day }) => first === null || day! < first ? day! : first, null);

// ---------------------------------------------------------------- Khoản góp hằng tháng
export type BillView = { id: string; bill: HouseBill; due: string; /** Âm là trễ. */ daysLeft: number; /** Chia đều cho người đang ở. */ each: number };
/** Ngày `dueDay` của tháng cách tháng này `step` tháng; tháng thiếu ngày thì lấy ngày cuối tháng. */
function dueIn(today: string, step: number, dueDay: number) {
  const first = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 + step, 1)), last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return `${first.toISOString().slice(0, 7)}-${String(Math.min(dueDay, last)).padStart(2, '0')}`;
}
const LATE_DAYS = 10;
/** Hạn đang chờ đóng. Tháng trước chưa đánh dấu đã đóng thì còn nhắc thêm mười ngày, sau đó coi như xong chuyện cũ. */
export function billDue(bill: Pick<HouseBill, 'dueDay' | 'since' | 'paidOn'>, today: string) {
  const open = (day: string) => day >= bill.since && day > (bill.paidOn ?? ''), before = dueIn(today, -1, bill.dueDay);
  if (open(before) && dayDiff(before, today) <= LATE_DAYS) return before;
  for (let step = 0; step < 14; step++) { const day = dueIn(today, step, bill.dueDay); if (open(day)) return day; }
  return dueIn(today, 0, bill.dueDay);
}
export function billViews(home: readonly LifeItem[], house: House, today: string): BillView[] {
  return rowsOf<HouseBill>(home, 'hbill').map(({ id, data: bill }) => { const due = billDue(bill, today); return { id, bill, due, daysLeft: dayDiff(today, due), each: bill.amount / Math.max(1, house.people.length) }; }).sort((a, b) => a.due.localeCompare(b.due) || a.bill.title.localeCompare(b.bill.title, 'vi'));
}
export const saveBill = (view: BillView | null, input: Pick<HouseBill, 'title' | 'amount' | 'dueDay' | 'payer'>, today: string): LifeChange => change(view?.id ?? rid('hb'), 'hbill', { ...input, title: input.title.trim(), since: view?.bill.since ?? today, paidOn: view?.bill.paidOn ?? null } satisfies HouseBill);
/** Đóng xong tháng này, hẹn lại tháng sau. */
export const payBill = (view: BillView): LifeChange => change(view.id, 'hbill', { ...view.bill, paidOn: view.due } satisfies HouseBill);

// ---------------------------------------------------------------- Khách ghé
export type GuestView = { id: string; day: string; guest: HouseGuest; daysLeft: number; /** Đã tới và còn đang ở. */ here: boolean };
export function guestViews(home: readonly LifeItem[], today: string): GuestView[] {
  return rowsOf<HouseGuest>(home, 'hguest').map(({ id, day, data: guest }) => ({ id, day: day!, guest, daysLeft: dayDiff(today, day!), here: day! <= today && shiftDay(day!, guest.nights) >= today })).filter(view => view.daysLeft >= 0 || view.here).sort((a, b) => a.day.localeCompare(b.day) || a.guest.name.localeCompare(b.guest.name, 'vi'));
}
export const saveGuest = (id: string | null, guest: HouseGuest, day: string): LifeChange => change(id ?? rid('hg'), 'hguest', { ...guest, name: guest.name.trim() }, day);

/** Việc cần làm để trở về như trước, riêng từng sổ. */
export function undoHouse(home: readonly LifeItem[], money: readonly LifeItem[], changes: HouseChanges): HouseChanges {
  const back = (items: readonly LifeItem[], list: readonly LifeChange[] = []) => { const before = new Map(items.map(item => [item.id, item])); return list.map((next): LifeChange => { const old = before.get(next.id); return old ? { id: old.id, kind: old.kind, day: old.day, data: old.data } : { id: next.id, deleted: true }; }); };
  return { home: back(home, changes.home), money: back(money, changes.money) };
}
