// Thẻ tín dụng (ported from credit_cards) và kế hoạch mua món lớn (ported from big_purchase_plans).
// Paying a card lowers its balance; it only becomes an expense when the person asks for that,
// since purchases made with the card are usually logged when they happen.
import type { BigPurchase, CreditCard, LifeChange, LifeItem } from './life-spaces.ts';
import { checkLifeChange } from './life-spaces.ts';
import { dueState, nextMonthDay, type DueState } from './commitments.ts';

type Row<T> = { id: string; data: T };
const of = <T>(items: readonly LifeItem[], kind: string): Row<T>[] => items.filter(i => i.kind === kind).map(i => ({ id: i.id, data: i.data as unknown as T }));
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const vnd = (n: number) => n.toLocaleString('vi-VN') + ' đ';
const days = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
const ymd = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
export { nextMonthDay };

// ---- Thẻ tín dụng ----
export type CardView = { id: string; card: CreditCard; nextDue: string; nextStatement: string; due: DueState | null; usedPct: number; lastPayment: CreditCard['payments'][number] | null };
export function cardViews(items: readonly LifeItem[], today: string): CardView[] {
  return of<CreditCard>(items, 'ccard').map(({ id, data: card }) => {
    const nextDue = nextMonthDay(today, card.dueDay), nextStatement = nextMonthDay(today, card.statementDay);
    return { id, card, nextDue, nextStatement, due: card.debt > 0 ? dueState(nextDue, today) : null, usedPct: Math.round(card.debt / card.limit * 100), lastPayment: card.payments[0] ?? null };
  }).sort((a, b) => (a.due ? 0 : 1) - (b.due ? 0 : 1) || a.nextDue.localeCompare(b.nextDue) || a.card.bank.localeCompare(b.card.bank, 'vi'));
}
export function cardTotals(views: readonly CardView[]) {
  const debt = views.reduce((s, v) => s + v.card.debt, 0), limit = views.reduce((s, v) => s + v.card.limit, 0);
  return { debt, limit, usedPct: limit ? Math.round(debt / limit * 100) : 0 };
}
export const cardChange = (id: string | null, card: CreditCard): LifeChange => ({ id: id ?? rid('cc'), kind: 'ccard', day: null, data: card as unknown as Record<string, unknown> });
export const cardLabel = (card: CreditCard) => `${card.bank} ••${card.last4}`;
// One payment: lowers the balance and, when asked, also logs the payment as an expense.
export function payCard(row: { id: string; card: CreditCard }, amount: number, day: string, asExpense: boolean): { ok: true; changes: LifeChange[]; left: number } | { ok: false; reason: string } {
  if (!Number.isSafeInteger(amount) || amount < 1) return { ok: false, reason: 'Nhập số tiền đã trả.' };
  if (row.card.debt <= 0) return { ok: false, reason: 'Thẻ này đang không có dư nợ.' };
  if (amount > row.card.debt) return { ok: false, reason: `Số tiền lớn hơn dư nợ hiện tại (${vnd(row.card.debt)}). Sửa dư nợ trước nếu sao kê mới cao hơn.` };
  const card = { ...row.card, debt: row.card.debt - amount, payments: [{ day, amount }, ...row.card.payments].slice(0, 120) };
  const changes: LifeChange[] = [cardChange(row.id, card)];
  if (asExpense) changes.push({ id: rid('x'), kind: 'expense', day, data: { amount, category: 'Hóa đơn', note: `Trả thẻ ${cardLabel(row.card)}`, method: 'transfer', emotion: null } });
  for (const c of changes) { const r = checkLifeChange('money', c); if (!r.ok) return { ok: false, reason: r.reason }; }
  return { ok: true, changes, left: card.debt };
}

// ---- Mua món lớn ----
export const purchaseSaved = (p: BigPurchase) => p.adds.reduce((s, a) => s + a.amount, 0);
// Whole months from the start date to today (a month counts once the same day-of-month is reached).
export function monthsSince(start: string, today: string) {
  if (today < start) return 0;
  const m = (Number(today.slice(0, 4)) - Number(start.slice(0, 4))) * 12 + Number(today.slice(5, 7)) - Number(start.slice(5, 7));
  return Number(today.slice(8, 10)) >= Number(start.slice(8, 10)) ? m : m - 1;
}
export type PurchaseView = { id: string; p: BigPurchase; saved: number; left: number; pct: number; monthsLeft: number; eta: string | null; expected: number; behind: number; ready: boolean; bought: boolean };
export function purchaseViews(items: readonly LifeItem[], today: string): PurchaseView[] {
  return of<BigPurchase>(items, 'bigbuy').map(({ id, data: p }) => {
    const saved = purchaseSaved(p), left = Math.max(0, p.target - saved), monthsLeft = left ? Math.ceil(left / p.monthly) : 0;
    const eta = left ? ymd(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 + monthsLeft, 1).slice(0, 7) : null;
    const expected = Math.min(p.target, monthsSince(p.startDate, today) * p.monthly);
    return { id, p, saved, left, pct: Math.min(100, Math.round(saved / p.target * 100)), monthsLeft, eta, expected, behind: Math.max(0, expected - saved), ready: saved >= p.target, bought: !!p.boughtDay };
  }).sort((a, b) => Number(a.bought) - Number(b.bought) || Number(b.ready) - Number(a.ready) || a.monthsLeft - b.monthsLeft || a.p.name.localeCompare(b.p.name, 'vi'));
}
export const purchaseChange = (id: string | null, p: BigPurchase): LifeChange => ({ id: id ?? rid('ml'), kind: 'bigbuy', day: null, data: p as unknown as Record<string, unknown> });
// Adds (or, with a negative amount, takes back) money for one plan.
export function addToPurchase(p: BigPurchase, amount: number, day: string): { ok: true; p: BigPurchase } | { ok: false; reason: string } {
  if (!Number.isSafeInteger(amount) || amount === 0) return { ok: false, reason: 'Nhập số tiền góp thêm.' };
  if (p.adds.length >= 400) return { ok: false, reason: 'Kế hoạch này đã có quá nhiều lần ghi.' };
  if (purchaseSaved(p) + amount < 0) return { ok: false, reason: `Chỉ rút được tối đa ${vnd(purchaseSaved(p))}.` };
  return { ok: true, p: { ...p, adds: [{ day, amount }, ...p.adds] } };
}
export const etaLabel = (eta: string | null) => eta ? `tháng ${Number(eta.slice(5, 7))}/${eta.slice(0, 4)}` : 'đã đủ tiền';
export const daysBetween = days;
