// Ví · Phần tính cho ba trang Thu chi, Chia tiền và Quỹ. Chỉ đọc số liệu người dùng đã ghi; hàm nào đổi dữ liệu thì trả về bản mới, nơi gọi tự lưu.
// Phép tính gốc vẫn ở chỗ cũ (lib/ledger.ts, lib/money-insights.ts, lib/everyday-math.mjs, lib/wallet-budget.mjs); ở đây chỉ xếp lại để trình bày.
import type { LifeItem } from './life-spaces.ts';
import { shiftMonth, type LedgerRow } from './ledger.ts';
import type { Finance } from './everyday.ts';
import { allocateMoney, calculateBill } from './everyday-math.mjs';
import { SETTLE_EPSILON, transfers } from './split-groups.ts';
import { wordPicture, type PictureId } from './wallet-picture.ts';

export type DaySpent = { day: string; sum: number };
const daysOf = (month: string) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
export const lastDay = (month: string) => `${month}-${String(daysOf(month)).padStart(2, '0')}`;

/** Tiền chi từng ngày trong tháng: đủ mọi ngày, kể cả ngày không chi. */
export function monthDays(items: readonly LifeItem[], month: string): DaySpent[] {
  const sums = new Map<string, number>();
  for (const item of items) if (item.kind === 'expense' && item.day?.startsWith(month)) sums.set(item.day, (sums.get(item.day) ?? 0) + (item.data.amount as number));
  return Array.from({ length: daysOf(month) }, (_, i) => { const day = `${month}-${String(i + 1).padStart(2, '0')}`; return { day, sum: sums.get(day) ?? 0 }; });
}
/** Mức cao nhất của biểu đồ cột. Có một khoản lớn gấp nhiều lần các ngày khác (tiền nhà) thì cột ấy bị cắt ngọn và ghi rõ số tiền, để các ngày thường không lùn thành một vạch. */
export function barScale(sums: readonly number[]): number {
  const list = sums.filter(n => n > 0).sort((a, b) => b - a), top = list[0] ?? 0, next = list[1] ?? 0;
  return list.length > 2 && top > next * 2.4 ? next * 1.45 : top;
}

/** Lọc danh sách khoản trong tháng theo ngày đang xem và theo loại. `only` là tên danh mục, hoặc `income` cho khoản thu. */
export type AgendaGroup = { day: string; rows: LedgerRow[]; spent: number };
export function filterDays(groups: readonly AgendaGroup[], { day, only }: { day?: string | null; only?: string | null }): AgendaGroup[] {
  return groups.filter(g => !day || g.day === day).map(g => {
    const rows = !only ? g.rows : g.rows.filter(r => only === 'income' ? r.kind === 'income' : r.kind === 'expense' && (r.data as { category?: string }).category === only);
    return { day: g.day, rows, spent: rows.reduce((n, r) => r.kind === 'expense' ? n + r.amount : n, 0) };
  }).filter(g => g.rows.length);
}
/** Vài ngày đầu của danh sách, cắt đúng ranh giới ngày: đủ `least` khoản thì dừng. Phần còn lại chỉ đáng gấp khi dài hơn vài khoản. */
export function firstDays<T extends { rows: readonly unknown[] }>(groups: readonly T[], least = 7): T[] {
  let seen = 0; const out: T[] = [];
  for (const g of groups) { if (seen >= least) break; out.push(g); seen += g.rows.length; }
  const all = groups.reduce((n, g) => n + g.rows.length, 0);
  return all - seen <= 2 ? [...groups] : out;
}

/* ================================================================ Chia tiền */
export type Bill = Finance['bill'];
const num = (text: string) => /^\d+$/.test(text) ? Number(text) : 0;
const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
/** Tổng đang biết của hóa đơn: món chưa có giá tính là chưa cộng, để đổi qua lại không làm mất phần đã trả. */
export const knownTotal = (bill: Bill) => Math.max(0, sum(bill.lines.map(l => num(l.amount))) - num(bill.discount) + num(bill.fee));
export const evenWeights = (n: number): string[] => (allocateMoney(10000, Array(n).fill(1)) as number[]).map(w => String(w / 100));
export const everyone = (bill: Bill) => bill.names.map((_, i) => String(i));
export const personName = (bill: Bill, i: number) => bill.names[i]?.trim() || `Người ${i + 1}`;

export type BillRow = { i: number; name: string; share: number; paid: number; /** `lead` đang được nhận lại, `owes` còn phải chuyển hoặc trả, `done` đã xong phần mình, `plain` chưa biết ai trả tiền. */ state: 'lead' | 'owes' | 'done' | 'plain'; to: { i: number; amount: number }[]; /** Số còn được nhận lại. */ back: number };
export type BillView = { error: string | null; total: number; subtotal: number; rows: BillRow[]; /** `first`: có người trả trước cả hóa đơn; `each`: ai trả phần nấy; null là chưa ghi ai trả. */ way: 'first' | 'each' | null; settled: boolean };
/** Phần của từng người và ai chuyển cho ai, suy ra từ phần chia và số đã trả. Lệch dưới 500 đồng coi như đã khớp, giống Chia tiền nhóm. */
export function billView(bill: Bill): BillView {
  const r = calculateBill(bill) as { error?: string; total?: number; subtotal?: number; shares?: number[]; paid?: number[] }, n = bill.names.length;
  if (r.error || !r.shares || !r.paid) {
    // Phần trăm chưa đủ 100% thì vẫn cho thấy từng người đang chịu bao nhiêu, để biết còn thiếu ở đâu.
    const total = knownTotal(bill), part = (i: number) => bill.method === 'weights' ? Math.round(total * (Number(bill.weights[i]) || 0) / 100) : 0;
    return { error: r.error ?? 'Chưa tính được.', total, subtotal: sum(bill.lines.map(l => num(l.amount))), rows: bill.names.map((_, i) => ({ i, name: personName(bill, i), share: part(i), paid: num(bill.paid[i] ?? ''), state: 'plain', to: [], back: 0 })), way: null, settled: false };
  }
  const total = r.total!, shares = r.shares, paid = r.paid, given = sum(paid), way = !given || !total ? null : given >= total - SETTLE_EPSILON ? 'first' : 'each';
  const moves = way === 'first' ? transfers(shares.map((share, i) => ({ name: String(i), balance: paid[i]! - share }))) : [];
  const rows = Array.from({ length: n }, (_, i): BillRow => {
    const share = shares[i]!, got = paid[i]!, to = moves.filter(m => m.from === String(i)).map(m => ({ i: Number(m.to), amount: m.amount })), back = sum(moves.filter(m => m.to === String(i)).map(m => m.amount));
    return { i, name: personName(bill, i), share, paid: got, to, back, state: !way ? 'plain' : back ? 'lead' : to.length || way === 'each' && got < share - SETTLE_EPSILON ? 'owes' : 'done' };
  });
  return { error: null, total, subtotal: r.subtotal!, rows, way, settled: !!way && rows.every(x => x.state === 'done') };
}
/** Người trả trước: người đang bỏ ra nhiều hơn phần mình nhất, chỉ khi số đã trả vừa đúng cả hóa đơn. */
function leadIndex(bill: Bill): number | null {
  const total = knownTotal(bill), paid = bill.paid.map(num);
  if (!total || sum(paid) !== total) return null;
  const shares = (calculateBill(bill) as { shares?: number[] }).shares, ahead = paid.map((p, i) => p - (shares?.[i] ?? 0));
  return ahead.reduce((top, n, i) => n > ahead[top]! ? i : top, 0);
}
/** Đổi hóa đơn mà vẫn giữ đúng chuyện ai đã trả: có người trả trước thì tổng mới vẫn do người ấy trả, trừ phần người khác đã chuyển. `at` cho biết người cũ thứ mấy nay đứng ở đâu. */
export function changeBill(before: Bill, patch: Partial<Bill>, at: (old: number) => number | null = i => i): Bill {
  const after = { ...before, ...patch }, old = leadIndex(before), lead = old === null ? null : at(old);
  if (old === null) return after;
  if (lead === null || lead >= after.names.length) return { ...after, paid: after.names.map(() => '') };
  const rest = sum(after.paid.map((p, i) => i === lead ? 0 : num(p))), left = Math.max(0, knownTotal(after) - rest);
  return { ...after, paid: after.paid.map((p, i) => i === lead ? left ? String(left) : '' : p) };
}
/** Gõ thẳng tổng tiền: hóa đơn chỉ có một dòng. Xoá hết số thì bỏ luôn dòng ấy. */
export function setBillTotal(bill: Bill, amount: string, id: string): Bill {
  const line = bill.lines[0];
  return changeBill(bill, { lines: !amount && (!line || line.title === 'Hóa đơn') ? [] : [line ? { ...line, amount } : { id, title: 'Hóa đơn', amount, people: everyone(bill) }] });
}
/** Đổi cách chia: theo tỷ lệ thì bắt đầu từ chia đều đủ 100%; theo món thì món chưa chọn ai coi như cả nhóm cùng dùng. */
export function setBillMethod(bill: Bill, method: Bill['method']): Bill {
  if (method === bill.method) return bill;
  const full = sum(bill.weights.map(w => Math.round(Number(w) * 100))) === 10000;
  return changeBill(bill, { method, ...(method === 'weights' && !full ? { weights: evenWeights(bill.names.length) } : {}), ...(method === 'items' ? { lines: bill.lines.map(l => l.people.length ? l : { ...l, people: everyone(bill) }) } : {}) });
}
/** Danh sách người mới. Ai còn tên cũ, hoặc chỉ đổi tên ở đúng chỗ cũ, thì giữ nguyên phần trăm, số đã trả và món đã chọn; món cả nhóm cùng dùng thì người mới cũng dùng. */
export function setBillPeople(bill: Bill, names: readonly string[]): Bill {
  const key = (s: string) => s.trim().toLocaleLowerCase('vi'), olds = bill.names.map(key), from: (number | null)[] = names.map(() => null), taken = new Set<number>();
  names.forEach((name, i) => { const j = olds.findIndex((o, k) => o === key(name) && !taken.has(k)); if (j >= 0) { from[i] = j; taken.add(j); } });
  names.forEach((_, i) => { if (from[i] === null && i < olds.length && !taken.has(i)) { from[i] = i; taken.add(i); } });
  const to = (old: number) => { const i = from.indexOf(old); return i < 0 ? null : i; }, n = bill.names.length;
  const pick = (list: readonly string[], i: number) => from[i] === null ? '' : list[from[i]!] ?? '';
  const weights = names.map((_, i) => pick(bill.weights, i));
  return changeBill(bill, {
    names: names.map((name, i) => name.trim() || `Người ${i + 1}`), weights: bill.method === 'weights' ? weights : names.map(() => '1'), paid: names.map((_, i) => pick(bill.paid, i)),
    lines: bill.lines.map(l => ({ ...l, people: l.people.length >= n ? names.map((_, i) => String(i)) : l.people.map(p => to(Number(p))).filter((p): p is number => p !== null).sort((a, b) => a - b).map(String) })),
  }, to);
}
/** Thêm hoặc bớt người ở cuối danh sách. */
export const setBillCount = (bill: Bill, count: number): Bill => {
  const n = Math.max(1, Math.min(30, count)), taken = new Set(bill.names.map(x => x.trim()));
  const fresh = (i: number) => { let k = i + 1; while (taken.has(`Người ${k}`)) k++; taken.add(`Người ${k}`); return `Người ${k}`; };
  return setBillPeople(bill, n <= bill.names.length ? bill.names.slice(0, n) : [...bill.names, ...Array.from({ length: n - bill.names.length }, (_, k) => fresh(bill.names.length + k))]);
};
export const dropBillPerson = (bill: Bill, i: number): Bill => {
  const names = bill.names.filter((_, k) => k !== i), at = (old: number) => old === i ? null : old > i ? old - 1 : old, keep = <T,>(list: readonly T[]) => list.filter((_, k) => k !== i);
  return changeBill(bill, { names, weights: keep(bill.weights), paid: keep(bill.paid), lines: bill.lines.map(l => ({ ...l, people: l.people.map(Number).filter(p => p !== i).map(p => String(at(p)!)) })) }, at);
};
/** Một người trả trước cả hóa đơn; null là xoá phần đã ghi. */
export const payFirst = (bill: Bill, i: number | null): Bill => ({ ...bill, paid: bill.names.map((_, k) => k === i ? String(knownTotal(bill)) : '') });
/** Đánh dấu một người đã xong phần mình, hoặc bỏ dấu. Có người trả trước thì tiền đi từ người này sang người ấy, nên tổng đã trả không đổi. `lead`: người nhận lại khi bỏ dấu. */
export function markPaid(bill: Bill, i: number, on: boolean, lead: number | null): Bill {
  const view = billView(bill), row = view.rows[i]; if (!row || view.error) return bill;
  const paid = view.rows.map(r => r.paid);
  if (view.way !== 'first') return { ...bill, paid: bill.paid.map((p, k) => k === i ? on ? String(row.share) : '' : p) };
  if (on) for (const move of row.to) { paid[i]! += move.amount; paid[move.i]! -= move.amount; }
  else { const to = view.rows.find(r => r.state === 'lead' && r.i !== i)?.i ?? (lead !== null && lead !== i ? lead : view.rows.find(r => r.i !== i)?.i); if (to === undefined) return bill; paid[to]! += paid[i]!; paid[i] = 0; }
  return { ...bill, paid: paid.map(p => p ? String(p) : '') };
}
/** Hóa đơn mới: giữ nhóm người quen, bỏ hết món và số đã trả. */
export const freshBill = (bill: Bill): Bill => ({ names: [...bill.names], method: 'equal', weights: bill.names.map(() => '1'), paid: bill.names.map(() => ''), discount: '', fee: '', lines: [] });

// Trong một hóa đơn ăn uống, “nước ngọt”, “bia” là đồ uống, không phải tiền nước; món không rõ là gì thì coi như đồ ăn.
const DRINKS = /(^|\s)(nước|bia|rượu|soda|coca|pepsi|sinh tố|trà|cà phê|cafe|cocktail|đồ uống)(\s|$)/i;
export const itemPicture = (title: string): PictureId => title === 'Hóa đơn' ? 'bill' : DRINKS.test(title.normalize('NFC')) ? 'market' : wordPicture(title) ?? 'meal';

/** Tin nhắn gửi nhóm. “Bạn” ở đầu danh sách là người đang dùng app, nên trong tin nhắn gọi là “mình”. */
export function billMessage(bill: Bill, view: BillView, money: (n: number) => string): string {
  const called = (i: number, start = false) => i === 0 && /^bạn$/i.test(personName(bill, 0)) ? start ? 'Mình' : 'mình' : personName(bill, i), n = bill.names.length, first = view.rows.find(r => r.state === 'lead');
  const items = bill.lines.filter(l => bill.lines.length > 1 || l.title.trim() && l.title !== 'Hóa đơn').map(l => `${l.title.trim() || 'Khoản khác'} ${money(num(l.amount))}`);
  const extra = [num(bill.discount) ? `giảm ${money(num(bill.discount))}` : '', num(bill.fee) ? `phí ${money(num(bill.fee))}` : ''].filter(Boolean);
  return [
    `Chia tiền ${money(view.total)}, ${n} người${bill.method === 'equal' ? ' chia đều' : bill.method === 'items' ? ' chia theo món' : ' chia theo tỷ lệ'}.`,
    items.length || extra.length ? `Gồm ${[...items, ...extra].join(', ')}.` : '',
    first ? `${called(first.i, true)} trả trước.` : '',
    ...view.rows.map(r => `- ${called(r.i, true)}: ${money(r.share)}${r.state === 'owes' && r.to.length ? `, chuyển ${r.to.map(t => r.to.length > 1 ? `${called(t.i)} ${money(t.amount)}` : `cho ${called(t.i)}${t.amount === r.share ? '' : ` ${money(t.amount)}`}`).join(' và ')}` : r.state === 'done' ? ', đã xong' : r.state === 'lead' ? `, còn nhận ${money(r.back)}` : ''}`),
    'Tính bằng Tôi Tự Lập, mọi người xem lại giúp nhé.',
  ].filter(Boolean).join('\n');
}

/* ================================================================ Quỹ */
/** Trang Quỹ có hai phần. Nơi khác trong app nói về hũ thì mở thẳng phần Hũ mục tiêu: gọi `openFundTab` ngay trước khi mở trang. */
export type FundTab = 'fund' | 'jars';
let nextFundTab: FundTab | null = null;
export const openFundTab = (tab: FundTab) => { nextFundTab = tab; };
export const takeFundTab = (): FundTab => { const tab = nextFundTab ?? 'fund'; nextFundTab = null; return tab; };
type FundEntry = Finance['fund']['entries'][number];
const paidIn = (e: FundEntry) => e.kind === 'use' ? 0 : num(e.amount), takenOut = (e: FundEntry) => e.kind === 'use' ? num(e.amount) : 0;
export type FundMonth = { month: string; in: number; out: number };
/** Mấy tháng gần nhất: mỗi tháng cất vào bao nhiêu, lấy ra bao nhiêu. Tháng cuối là tháng này. */
export const fundMonths = (entries: readonly FundEntry[], today: string, count = 6): FundMonth[] => Array.from({ length: count }, (_, i) => shiftMonth(today.slice(0, 7), i + 1 - count)).map(month => {
  const mine = entries.filter(e => e.day.startsWith(month)); return { month, in: sum(mine.map(paidIn)), out: sum(mine.map(takenOut)) };
});
/** Nhịp để dành: trung bình mỗi tháng của ba tháng gần nhất kể từ lần cất đầu tiên (tháng này chưa ghi gì thì chưa tính), và tháng dự kiến đủ mục tiêu nếu giữ nhịp ấy. */
export function fundPace(entries: readonly FundEntry[], total: number, target: number | null, today: string): { perMonth: number; doneBy: string | null } {
  const now = today.slice(0, 7), first = entries.map(e => e.day.slice(0, 7)).filter(m => m && m <= now).sort()[0];
  const recent = fundMonths(entries, today, 4).filter(m => first && m.month >= first && (m.month < now || m.in || m.out)).slice(-3), perMonth = recent.length ? Math.round(sum(recent.map(m => m.in - m.out)) / recent.length) : 0;
  const left = target === null ? 0 : target - total, months = left > 0 && perMonth > 0 ? Math.ceil(left / perMonth) : null;
  return { perMonth, doneBy: months !== null && months <= 240 ? shiftMonth(now, months) : null };
}
/** Quỹ đủ chi được bao lâu, theo mức chi trung bình của ba tháng trọn gần nhất có ghi chép; chưa có tháng nào thì theo mức mỗi ngày của tháng này. Chưa đủ số liệu thì trả về null. */
export function fundCover(items: readonly LifeItem[], total: number, today: string): { days: number; monthly: number } | null {
  const now = today.slice(0, 7), spent = (month: string) => sum(monthDays(items, month).filter(d => d.day <= today).map(d => d.sum));
  const full = [1, 2, 3].map(i => spent(shiftMonth(now, -i))).filter(n => n > 0), day = Number(today.slice(8)), current = spent(now);
  const monthly = full.length ? Math.round(sum(full) / full.length) : day >= 7 ? Math.round(current / day * 30) : 0;
  return monthly > 0 && total > 0 ? { days: Math.floor(total / monthly * 30.44), monthly } : null;
}
/** “khoảng 25 ngày”, “khoảng 2,5 tháng”. */
export const longText = (days: number) => days < 45 ? `${days} ngày` : `${String(Math.round(days / 30.44 * 10) / 10).replace('.', ',')} tháng`;
