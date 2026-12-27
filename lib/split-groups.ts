// Giai đoạn 10.2 · Chia tiền nhóm: nhóm ở ghép, đi chơi, liên hoan… lưu lại các khoản chi chung, ai đã
// trả, ai còn nợ ai, và cách trả ít lần nhất để cả nhóm cân bằng. Ported from the package's
// splitBalances / splitSuggestedTransfers (greedy, bỏ qua lệch dưới 500 đ).
import { SPLIT_KINDS, type Expense, type LifeChange, type LifeItem, type SplitExpense, type SplitGroup, type SplitSettle } from './life-spaces.ts';
import { expenseChange } from './ledger.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[], kind: string): Row<T>[] => items.filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(14)), b => (b % 36).toString(36)).join('');
export const SPLIT_KIND_LABELS: Record<typeof SPLIT_KINDS[number], string> = { house: 'Ở ghép', trip: 'Đi chơi', party: 'Liên hoan', custom: 'Khác' };
export const SETTLE_EPSILON = 500;
const key = (name: string) => name.trim().toLocaleLowerCase('vi');

// Chia đều; phần lẻ vài đồng dồn cho những người đầu danh sách để tổng luôn khớp.
export function shares(amount: number, participants: readonly string[]) {
  const n = participants.length, base = Math.floor(amount / n), extra = amount - base * n;
  return participants.map((p, i) => [p, base + (i < extra ? 1 : 0)] as const);
}
export function balances(members: readonly string[], expenses: readonly SplitExpense[], settles: readonly SplitSettle[]) {
  const bal = new Map<string, number>(), name = new Map<string, string>();
  const touch = (n: string) => { const k = key(n); if (!bal.has(k)) { bal.set(k, 0); name.set(k, n); } return k; };
  members.forEach(touch);
  for (const e of expenses) {
    bal.set(touch(e.payer), bal.get(key(e.payer))! + e.amount);
    for (const [p, part] of shares(e.amount, e.participants)) bal.set(touch(p), bal.get(key(p))! - part);
  }
  // A trả B một khoản: A bớt nợ (số dư tăng), B đã nhận lại (số dư giảm).
  for (const s of settles) { bal.set(touch(s.from), bal.get(key(s.from))! + s.amount); bal.set(touch(s.to), bal.get(key(s.to))! - s.amount); }
  return [...bal.entries()].map(([k, v]) => ({ name: name.get(k)!, balance: v }));
}
// Gợi ý ít lần chuyển: người nợ nhiều nhất trả cho người được nhận nhiều nhất, lặp tới khi hết.
export function transfers(list: readonly { name: string; balance: number }[]) {
  const debtors = list.filter(b => b.balance < -SETTLE_EPSILON).map(b => ({ ...b, left: -b.balance })).sort((a, b) => b.left - a.left);
  const creditors = list.filter(b => b.balance > SETTLE_EPSILON).map(b => ({ ...b, left: b.balance })).sort((a, b) => b.left - a.left);
  const out: { from: string; to: string; amount: number }[] = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i]!.left, creditors[j]!.left);
    if (amount >= SETTLE_EPSILON) out.push({ from: debtors[i]!.name, to: creditors[j]!.name, amount });
    debtors[i]!.left -= amount; creditors[j]!.left -= amount;
    if (debtors[i]!.left < SETTLE_EPSILON) i++;
    if (creditors[j]!.left < SETTLE_EPSILON) j++;
  }
  return out;
}
export function groupViews(items: readonly LifeItem[]) {
  const exps = of<SplitExpense>(items, 'sexp'), sets = of<SplitSettle>(items, 'ssettle');
  return of<SplitGroup>(items, 'sgroup').map(({ id, data }) => {
    const mine = exps.filter(e => e.data.groupId === id).sort((a, b) => b.day!.localeCompare(a.day!));
    const paid = sets.filter(s => s.data.groupId === id).sort((a, b) => b.day!.localeCompare(a.day!));
    const list = balances(data.members, mine.map(e => e.data), paid.map(s => s.data));
    const me = list.find(b => key(b.name) === key(data.me))?.balance ?? 0;
    const total = mine.reduce((s, e) => s + e.data.amount, 0);
    const myShare = mine.reduce((s, e) => s + (shares(e.data.amount, e.data.participants).find(([p]) => key(p) === key(data.me))?.[1] ?? 0), 0);
    const last = [mine[0]?.day, paid[0]?.day].filter((d): d is string => !!d).sort().at(-1) ?? null;
    return { id, group: data, expenses: mine, settles: paid, balances: list, transfers: transfers(list), total, myShare, myBalance: me, settled: mine.length > 0 && list.every(b => Math.abs(b.balance) < SETTLE_EPSILON), last };
  }).sort((a, b) => Number(a.settled) - Number(b.settled) || (b.last ?? '').localeCompare(a.last ?? ''));
}
export type GroupView = ReturnType<typeof groupViews>[number];

export const groupChange = (id: string | null, group: SplitGroup): LifeChange => ({ id: id ?? rid('kg'), kind: 'sgroup', day: null, data: group as unknown as Record<string, unknown> });
export function parseMembers(text: string, me: string) {
  const list: string[] = [], seen = new Set<string>();
  for (const raw of [me, ...text.split(/[\n,;]/)]) { const n = raw.trim().slice(0, 30); if (n && !seen.has(key(n))) { seen.add(key(n)); list.push(n); } }
  return list;
}
/** Ai được đổi tên khi sửa danh sách: tên cũ đứng ở đâu thì tên mới ở đúng chỗ ấy (thêm người vào cuối không ảnh hưởng). Trả về tên cũ (chữ thường) và tên mới. */
export function renamedMembers(view: GroupView, members: readonly string[]): Map<string, string> {
  const { me } = view.group, old = [me, ...view.group.members.filter(m => key(m) !== key(me))], had = new Set(old.map(key)), now = new Map(members.map(m => [key(m), m])), map = new Map<string, string>();
  old.forEach((name, i) => { const same = now.get(key(name)), next = members[i]; if (same !== undefined) { if (same !== name) map.set(key(name), same); } else if (next && !had.has(key(next))) map.set(key(name), next); });
  return map;
}
/** Lưu nhóm; ai đổi tên thì mọi khoản chi chung và lần trả đã ghi mang tên mới theo. */
export function saveGroup(view: GroupView | null, group: SplitGroup): LifeChange[] {
  const change = groupChange(view?.id ?? null, group), map = view ? renamedMembers(view, group.members) : new Map<string, string>(), to = (name: string) => map.get(key(name)) ?? name;
  if (!view || !map.size) return [change];
  return [change,
    ...view.expenses.filter(e => [e.data.payer, ...e.data.participants].some(n => to(n) !== n)).map(e => ({ id: e.id, kind: 'sexp', day: e.day, data: { ...e.data, payer: to(e.data.payer), participants: e.data.participants.map(to) } })),
    ...view.settles.filter(s => to(s.data.from) !== s.data.from || to(s.data.to) !== s.data.to).map(s => ({ id: s.id, kind: 'ssettle', day: s.day, data: { ...s.data, from: to(s.data.from), to: to(s.data.to) } }))];
}
// Bớt thành viên chỉ được khi người đó không còn trong khoản chi hay lần trả nào; đổi tên thì được.
export function membersInUse(view: GroupView) {
  const used = new Set<string>();
  for (const e of view.expenses) { used.add(key(e.data.payer)); e.data.participants.forEach(p => used.add(key(p))); }
  for (const s of view.settles) { used.add(key(s.data.from)); used.add(key(s.data.to)); }
  return used;
}
export function canSaveMembers(view: GroupView | null, members: readonly string[]) {
  if (!view) return null;
  const now = new Set(members.map(key)), renamed = renamedMembers(view, members), missing = [...membersInUse(view)].filter(k => !now.has(k) && !renamed.has(k));
  return missing.length ? `Không bớt được ${view.balances.find(b => key(b.name) === missing[0])?.name ?? missing[0]} vì người này còn trong khoản chi hoặc lần trả.` : null;
}
// Thêm một khoản chi chung. Tuỳ chọn: ghi phần của chính mình vào Sổ chi tiêu (phần mình chịu, không
// phải số mình trả hộ), để chi tiêu cá nhân không bị tính hai lần.
export function addGroupExpense(view: GroupView, day: string, input: { title: string; amount: number; payer: string; participants: string[]; logMine: boolean; category?: Parameters<typeof expenseChange>[2]['category'] }): LifeChange[] {
  const mine = shares(input.amount, input.participants).find(([p]) => key(p) === key(view.group.me))?.[1] ?? 0;
  const expenseId = input.logMine && mine > 0 ? rid('x') : null;
  const changes: LifeChange[] = [{ id: rid('kx'), kind: 'sexp', day, data: { groupId: view.id, title: input.title.trim().slice(0, 80), amount: input.amount, payer: input.payer, participants: input.participants, expenseId } }];
  if (expenseId) changes.push(expenseChange(expenseId, day, { amount: mine, category: input.category ?? 'Ăn uống', note: myNote(input.title, view), method: null, emotion: null }));
  return changes;
}
const myNote = (title: string, view: GroupView) => `${title.trim()} · phần của mình (${view.group.name})`.slice(0, 200);
/** Sửa một khoản chi chung đã ghi. Phần của mình đang nằm trong Thu chi thì đổi theo (giữ ghi chú và cách trả nếu người dùng đã tự sửa ở đó); tắt “Ghi phần mình” thì khoản ấy được bỏ khỏi sổ. */
export function editGroupExpense(items: readonly LifeItem[], view: GroupView, row: Row<SplitExpense>, day: string, input: Parameters<typeof addGroupExpense>[2]): LifeChange[] {
  const mine = shares(input.amount, input.participants).find(([p]) => key(p) === key(view.group.me))?.[1] ?? 0;
  const old = row.data.expenseId ? items.find(i => i.id === row.data.expenseId && i.kind === 'expense') : undefined, was = old?.data as unknown as Expense | undefined, expenseId = input.logMine && mine > 0 ? old?.id ?? rid('x') : null;
  return [{ id: row.id, kind: 'sexp', day, data: { groupId: view.id, title: input.title.trim().slice(0, 80), amount: input.amount, payer: input.payer, participants: input.participants, expenseId } },
    ...(expenseId ? [expenseChange(expenseId, day, { method: null, emotion: null, ...was, amount: mine, category: input.category ?? was?.category ?? 'Ăn uống', note: !was || was.note === myNote(row.data.title, view) ? myNote(input.title, view) : was.note })] : old ? [{ id: old.id, deleted: true as const }] : [])];
}
export const removeGroupExpense = (row: Row<SplitExpense>): LifeChange[] => [{ id: row.id, deleted: true }, ...(row.data.expenseId ? [{ id: row.data.expenseId, deleted: true as const }] : [])];
/** Một lần trả; có `id` là sửa lại lần đã ghi. */
export const settleChange = (groupId: string, day: string, from: string, to: string, amount: number, id: string | null = null): LifeChange => ({ id: id ?? rid('ks'), kind: 'ssettle', day, data: { groupId, from, to, amount } });
/** Tin nhắn gửi cả nhóm: đã chi chung bao nhiêu, ai chuyển cho ai. */
export function groupMessage(view: GroupView, money: (n: number) => string): string {
  const called = (name: string) => key(name) === key(view.group.me) && key(name) === 'mình' ? 'mình' : name, up = (text: string) => text.charAt(0).toLocaleUpperCase('vi') + text.slice(1);
  return [`${view.group.name}: đã chi chung ${money(view.total)}, ${view.group.members.length} người.`, ...(view.transfers.length ? view.transfers.map(t => `- ${up(called(t.from))} chuyển ${called(t.to)} ${money(t.amount)}`) : ['Cả nhóm đã cân bằng, không ai nợ ai.']), view.transfers.length ? 'Tính bằng Tôi Tự Lập, mọi người xem lại giúp nhé.' : ''].filter(Boolean).join('\n');
}
// Xoá nhóm xoá luôn khoản chi chung và các lần trả; khoản đã ghi vào Sổ chi tiêu vẫn giữ.
export const deleteGroup = (view: GroupView): LifeChange[] => [{ id: view.id, deleted: true }, ...view.expenses.map(e => ({ id: e.id, deleted: true as const })), ...view.settles.map(s => ({ id: s.id, deleted: true as const }))];
export const splitBadgeCounts = (items: readonly LifeItem[]) => { const v = groupViews(items); return { groups: v.length, balanced: v.filter(g => g.settled).length }; };
