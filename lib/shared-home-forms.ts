// Biểu mẫu của trang Ở ghép: điền sẵn từ mục đang có, rồi đọc lại thành dữ liệu để lưu hoặc trả về một câu báo lỗi dễ hiểu.
import { amountOf, guessExpenseCategory } from './ledger.ts';
import type { Expense, HouseGuest, HouseTurn, LifeItem, SplitExpense } from './life-spaces.ts';
import { sameName, type BillView, type GuestView, type House, type RuleView, type TurnView } from './shared-home.ts';
import { choreArt, moneyLook } from './shared-home-look.ts';

// ---------------------------------------------------------------- Quy ước tự thêm
export type RuleForm = { id: string | null; title: string; text: string };
export const ruleForm = (rule?: RuleView): RuleForm => ({ id: rule?.id ?? null, title: rule?.title ?? '', text: rule?.text ?? '' });
export const readRuleForm = (form: RuleForm): { title: string; text: string } | { error: string } => !form.title.trim() || !form.text.trim() ? { error: 'Ghi chuyện gì và cả nhà thống nhất thế nào.' } : { title: form.title.trim(), text: form.text.trim() };

// ---------------------------------------------------------------- Việc nhà
/** `art` để null thì hình tự đổi theo tên việc. */
export type TurnForm = { id: string | null; title: string; art: HouseTurn['art'] | null; repeat: HouseTurn['repeat']; due: string; people: string[]; first: string };
export const turnForm = (house: House, today: string, start: Partial<TurnForm> = {}): TurnForm => ({ id: null, title: '', art: null, repeat: 'daily', due: today, people: [...house.people], first: house.me, ...start });
export const turnFormOf = (house: House, view: TurnView): TurnForm => ({ id: view.id, title: view.turn.title, art: view.turn.art === choreArt(view.turn.title) ? null : view.turn.art, repeat: view.turn.repeat, due: view.turn.due, people: [...view.people], first: view.who });
export const artOf = (form: TurnForm) => form.art ?? choreArt(form.title);
export function readTurnForm(form: TurnForm): { title: string; art: HouseTurn['art']; repeat: HouseTurn['repeat']; due: string; people: string[]; first: string } | { error: string } {
  const title = form.title.trim();
  if (!title) return { error: 'Ghi tên việc, ví dụ rửa chén.' };
  if (!form.people.length) return { error: 'Chọn ít nhất một người làm việc này.' };
  return { title, art: artOf(form), repeat: form.repeat, due: form.due, people: form.people, first: form.people.some(name => sameName(name, form.first)) ? form.first : form.people[0]! };
}

// ---------------------------------------------------------------- Khoản hằng tháng
export type BillForm = { id: string | null; title: string; amount: string; dueDay: string; payer: string };
export const billForm = (house: House, start: Partial<BillForm> = {}): BillForm => ({ id: null, title: '', amount: '', dueDay: '', payer: house.me, ...start });
export const billFormOf = ({ id, bill }: BillView): BillForm => ({ id, title: bill.title, amount: String(bill.amount), dueDay: String(bill.dueDay), payer: bill.payer });
export function readBillForm(form: BillForm): { title: string; amount: number; dueDay: number; payer: string } | { error: string } {
  const title = form.title.trim(), amount = amountOf(form.amount), dueDay = Number(form.dueDay);
  if (!title || !amount) return { error: 'Ghi tên khoản và số tiền cả nhà, ví dụ 450k.' };
  if (!form.dueDay.trim() || dueDay < 1 || dueDay > 31) return { error: 'Ngày đóng từ 1 đến 31.' };
  return { title, amount, dueDay, payer: form.payer };
}

// ---------------------------------------------------------------- Khoản chung
/** `billId` có khi khoản này được ghi lúc đánh dấu một khoản hằng tháng đã đóng. */
export type SpendForm = { id: string | null; title: string; amount: string; day: string; payer: string; participants: string[]; logMine: boolean; category: Expense['category'] | null; billId: string | null };
export const spendForm = (house: House, today: string, start: Partial<SpendForm> = {}): SpendForm => ({ id: null, title: '', amount: '', day: today, payer: house.me, participants: [...house.people], logMine: true, category: null, billId: null, ...start });
export function spendFormOf(row: { id: string; day: string | null; data: SplitExpense }, money: readonly LifeItem[]): SpendForm {
  const mine = money.find(item => item.id === row.data.expenseId)?.data as unknown as Expense | undefined;
  return { id: row.id, title: row.data.title, amount: String(row.data.amount), day: row.day!, payer: row.data.payer, participants: [...row.data.participants], logMine: !!mine, category: mine?.category ?? null, billId: null };
}
export function readSpendForm(form: SpendForm): { title: string; amount: number; payer: string; participants: string[]; logMine: boolean; category: Expense['category'] } | { error: string } {
  const title = form.title.trim(), amount = amountOf(form.amount), guess = guessExpenseCategory(title);
  if (!title || !amount) return { error: 'Ghi nội dung và số tiền, ví dụ 300k.' };
  if (!form.participants.length) return { error: 'Chọn ít nhất một người chia phần.' };
  // Khoản của nhà mà đoán không ra mục: đồ chợ thì vào Ăn uống, còn lại vào Nhà ở như nhóm Ở ghép trong Ví.
  return { title, amount, payer: form.payer, participants: form.participants, logMine: form.logMine, category: form.category ?? (guess !== 'Khác' ? guess : moneyLook(title).art === 'bag' ? 'Ăn uống' : 'Nhà ở') };
}

// ---------------------------------------------------------------- Khách ghé, người ở cùng
export type GuestForm = { id: string | null; name: string; host: string; day: string; nights: number };
export const guestForm = (house: House, day: string): GuestForm => ({ id: null, name: '', host: house.me, day, nights: 0 });
export const guestFormOf = ({ id, day, guest }: GuestView): GuestForm => ({ id, day, ...guest });
export const readGuestForm = (form: GuestForm): { guest: HouseGuest } | { error: string } => form.name.trim() ? { guest: { name: form.name.trim(), host: form.host, nights: form.nights } } : { error: 'Ghi tên khách.' };
/** Tên mới của một người; `old` có khi đang sửa. */
export function readPersonName(house: House, raw: string, old: string | null = null): { name: string } | { error: string } {
  const name = raw.trim(), taken = house.people.some(other => sameName(other, name) && !(old && sameName(other, old)));
  if (!name) return { error: 'Ghi tên người ở cùng.' };
  if (taken || (old && house.away.some(other => sameName(other, name)))) return { error: 'Trong nhà đã có người tên này.' };
  if (!old && (house.group?.group.members.length ?? 1) >= 12 && !house.away.some(other => sameName(other, name))) return { error: 'Một nhà tối đa 12 người.' };
  return { name };
}
