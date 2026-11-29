// Giấy tờ: warranties, insurance policies, membership cards and the digital legacy list.
import type { DigitalAccount, LifeChange, LifeItem, MemberCard, Policy, TrustedPerson, Warranty } from './life-spaces.ts';
import { ACCOUNT_CATEGORIES } from './life-spaces.ts';
import { dueState, type DueState } from './commitments.ts';

export type { DigitalAccount, MemberCard, Policy, TrustedPerson, Warranty } from './life-spaces.ts';
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const of = <T>(items: readonly LifeItem[], kind: string) => items.filter(item => item.kind === kind).map(item => ({ id: item.id, data: item.data as unknown as T }));
const change = (prefix: string, kind: string) => <T>(id: string | null, data: T): LifeChange => ({ id: id ?? rid(prefix), kind, day: null, data: data as unknown as Record<string, unknown> });
export const POLICY_LABELS = { health: 'Sức khoẻ', life: 'Nhân thọ', vehicle: 'Xe cộ', home: 'Nhà ở', travel: 'Du lịch', other: 'Khác' } as const;
export const ACCOUNT_LABELS = { mail: 'Email', social: 'Mạng xã hội', bank: 'Ngân hàng', wallet: 'Ví điện tử', work: 'Công việc', cloud: 'Lưu trữ, ảnh', shopping: 'Mua sắm', other: 'Khác' } as const;
export const WISH_LABELS = { '': 'Chưa dặn', close: 'Đóng tài khoản', keep: 'Giữ làm kỷ niệm', handover: 'Giao cho người tin cậy' } as const;
export const STATUS_LABELS = { active: 'Đang dùng', rare: 'Ít dùng', closed: 'Đã đóng' } as const;

export const warrantyChange = change('w', 'warranty');
export const policyChange = change('b', 'policy');
export const cardChange = change('c', 'card');
export const accountChange = change('a', 'account');
export const trustedChange = change('t', 'trusted');

export function warranties(items: readonly LifeItem[], today: string) {
  return of<Warranty>(items, 'warranty').map(({ id, data }) => ({ id, w: data, due: data.until ? dueState(data.until, today) : null, active: !!data.until && data.until >= today }))
    .sort((a, b) => Number(b.active) - Number(a.active) || (a.w.until ?? '9999').localeCompare(b.w.until ?? '9999'));
}
export function policies(items: readonly LifeItem[], today: string) {
  return of<Policy>(items, 'policy').map(({ id, data }) => ({ id, p: data, due: data.active && data.renewal ? dueState(data.renewal, today) : null }))
    .sort((a, b) => Number(b.p.active) - Number(a.p.active) || (a.p.renewal ?? '9999').localeCompare(b.p.renewal ?? '9999'));
}
export const yearlyInsurance = (items: readonly LifeItem[]) => of<Policy>(items, 'policy').filter(p => p.data.active).reduce((s, p) => s + (p.data.yearlyFee ?? 0), 0);
export function cards(items: readonly LifeItem[], today: string) {
  return of<MemberCard>(items, 'card').map(({ id, data }) => {
    const pts = data.pointsExpiry && data.points ? dueState(data.pointsExpiry, today) : null, exp = data.cardExpiry ? dueState(data.cardExpiry, today) : null;
    return { id, c: data, pointsDue: pts, cardDue: exp };
  }).sort((a, b) => a.c.name.localeCompare(b.c.name, 'vi'));
}
export function accounts(items: readonly LifeItem[]) {
  const rows = of<DigitalAccount>(items, 'account');
  return ACCOUNT_CATEGORIES.map(category => ({ category, rows: rows.filter(r => r.data.category === category).sort((a, b) => a.data.service.localeCompare(b.data.service, 'vi')) })).filter(g => g.rows.length);
}
export const trustedPeople = (items: readonly LifeItem[]) => of<TrustedPerson>(items, 'trusted');
// A plain letter for the trusted person: what exists and what to do with it. No passwords, by design.
export function legacyLetter(items: readonly LifeItem[]) {
  const lines = ['DANH SÁCH TÀI KHOẢN SỐ · không chứa mật khẩu', ''];
  for (const group of accounts(items)) {
    lines.push(`${ACCOUNT_LABELS[group.category]}:`);
    for (const r of group.rows) lines.push(`- ${r.data.service}${r.data.login ? ` (${r.data.login})` : ''}: ${STATUS_LABELS[r.data.status].toLowerCase()}; mong muốn: ${WISH_LABELS[r.data.wish].toLowerCase()}${r.data.note ? `. ${r.data.note}` : ''}`);
    lines.push('');
  }
  const people = trustedPeople(items);
  if (people.length) { lines.push('Người tin cậy:'); for (const p of people) lines.push(`- ${p.data.name}${p.data.phone ? `, ${p.data.phone}` : ''}${p.data.role ? `: ${p.data.role}` : ''}`); }
  return lines.join('\n').trim();
}

export type PaperDue = { key: string; title: string; detail: string; due: DueState };
export function papersDue(items: readonly LifeItem[], today: string): PaperDue[] {
  const out: PaperDue[] = [];
  for (const w of warranties(items, today)) if (w.due && w.due.daysLeft >= 0 && w.due.daysLeft <= 30) out.push({ key: w.id, title: `Hết bảo hành: ${w.w.name}`, detail: 'Kiểm tra máy trước khi hết hạn', due: w.due });
  for (const p of policies(items, today)) if (p.due && p.due.daysLeft <= 14) out.push({ key: p.id, title: `Gia hạn bảo hiểm ${POLICY_LABELS[p.p.kind].toLowerCase()}`, detail: p.p.company, due: p.due });
  for (const c of cards(items, today)) {
    if (c.pointsDue && c.pointsDue.daysLeft >= 0 && c.pointsDue.daysLeft <= 14) out.push({ key: c.id + 'p', title: `Điểm ${c.c.name} sắp hết hạn`, detail: `${c.c.points!.toLocaleString('vi-VN')} điểm`, due: c.pointsDue });
    if (c.cardDue && c.cardDue.daysLeft >= 0 && c.cardDue.daysLeft <= 14) out.push({ key: c.id + 'c', title: `Thẻ ${c.c.name} sắp hết hạn`, detail: '', due: c.cardDue });
  }
  return out;
}
