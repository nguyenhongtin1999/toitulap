// Sổ chi tiêu and Ghi nhanh. Parsing and guesses follow the package's quickLogText,
// parseMoneyToken, guessExpenseCategory, guessIncomeSource and guessExpenseEmotion.
import { CATEGORY_SLUGS, EXPENSE_CATEGORIES, type CategoryBudget, type Expense, type ExpenseTemplate, type Income, type LifeChange, type LifeItem } from './life-spaces.ts';
export type { CategoryBudget, Expense, ExpenseTemplate, Income } from './life-spaces.ts';

export const METHOD_LABELS = { cash: 'Tiền mặt', transfer: 'Chuyển khoản', card: 'Thẻ', ewallet: 'Ví điện tử' } as const;
export const EMOTION_LABELS = { vui: 'Vui vẻ', 'binh-thuong': 'Bình thường', buon: 'Buồn', 'cang-thang': 'Căng thẳng', 'buon-chan': 'Buồn chán', 'tu-thuong': 'Tự thưởng', 'ap-luc-xa-hoi': 'Áp lực bạn bè/xã hội' } as const;
export const QUICK_EXAMPLES = ['chi 35k cơm trưa', 'chi 1tr2 tiền điện', 'thu 500k làm thêm', 'điểm danh đọc sách', 'ký ức: bữa cơm cả nhà'] as const;

export const stripVi = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
export const vnd = (n: number) => n.toLocaleString('vi-VN') + '\u00a0₫';

/** Chữ số trong câu thành con số. Dấu chấm, dấu phẩy sau mỗi ba chữ số là ngăn hàng nghìn; một, hai chữ số sau dấu cuối là phần lẻ.
    App ngân hàng và bảng tính hay viết “1,250,000.00” hoặc “1250000,00”: phần xu ấy bỏ đi, không đọc thành số lớn gấp trăm lần. */
function numberFromToken(raw: string) {
  const text = raw.replace(/[.,]+$/, ''), whole = /^(\d{1,3}(?:([.,])\d{3})(?:\2\d{3})*|\d{4,})(?:[.,]\d{1,2})?$/.exec(text);
  if (whole) return Number(whole[1]!.replace(/[.,]/g, ''));
  return Number(text.replace(',', '.'));
}
const MILLION = 1_000_000, BILLION = 1_000_000_000, MOST = 2_000_000_000;
const unitOf = (unit: string) => { const u = unit.toLowerCase(); return u.startsWith('t') ? /^t[ỷỉy]/.test(u) ? BILLION : MILLION : u.startsWith('c') ? MILLION : 1_000; };
const PLACES = { 'trăm': 100, 'tram': 100, 'chục': 10, 'chuc': 10 } as const;
/** Chữ “củ” đứng sau số thường là triệu, trừ khi đang nói tới củ khoai, củ hành… */
const ROOTS = /^\s*(khoai|sắn|san|mì|hành|hanh|tỏi|toi|gừng|gung|nghệ|nghe|riềng|rieng|cà|ca|cải|cai|su|dền|den|đậu|dau|kiệu|kieu|sen|từ|tu|năng|nang|ấu|au|lạc|lac|sâm|sam)(?![\p{L}])/iu;
const sum = (amount: number, matched: string) => amount > 0 && amount <= MOST ? { amount, matched } : null;
// First amount in the sentence: k/nghìn ×1.000, tr/triệu ×1.000.000, tỷ ×1.000.000.000; "1tr2" = 1.200.000, "2 triệu rưỡi" = 2.500.000.
export function parseMoneyToken(text: string): { amount: number; matched: string } | null {
  const short = text.match(/(\d+)\s*(tr|triệu|trieu|tỷ|tỉ|ty)\s*(\d{1,3})(?![\d.,])/i);
  if (short) { const one = unitOf(short[2]!); return sum(Number(short[1]) * one + Number(short[3]) * one / 10 ** short[3]!.length, short[0]); }
  const units = [...text.matchAll(/(\d[\d.,]*)\s*(?:(trăm|tram|chục|chuc)\s*)?(triệu|trieu|tr|tỷ|tỉ|ty|nghìn|nghin|ngàn|ngan|k|củ)(?![\p{L}\d])(\s*(?:rưỡi|ruoi)(?![\p{L}]))?/giu)].filter(m => !/^c/i.test(m[3]!) || !ROOTS.test(text.slice(m.index! + m[0].length)));
  const unit = units.find(m => !/^c/i.test(m[3]!)) ?? units[0];
  if (unit) {
    const value = numberFromToken(unit[1]!), one = unitOf(unit[3]!) * (unit[2] ? PLACES[unit[2].toLowerCase() as keyof typeof PLACES] : 1);
    return Number.isFinite(value) ? sum(Math.round(value * one) + (unit[4] ? one / 2 : 0), unit[0]) : null;
  }
  // Không có chữ k, triệu đi kèm: lấy số có dấu ngăn hàng nghìn trước, rồi tới số lớn nhất, nên “2 ly trà sữa 50000” là 50.000. “1 250 000” là một số viết cách.
  const plain = [...text.matchAll(/\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?![\d.,]*\d)|\d[\d.,]*/g)].map(m => ({ text: m[0].replace(/[.,]+$/, ''), value: numberFromToken(m[0].replace(/[ \u00a0\u202f]/g, '')) })).filter(p => p.value > 0);
  const best = plain.find(p => /^\d{1,3}[ .,\u00a0\u202f]\d{3}(?!\d)/.test(p.text)) ?? plain.reduce<(typeof plain)[number] | undefined>((a, p) => !a || p.value > a.value ? p : a, undefined);
  return best ? sum(Math.round(best.value), best.text) : null;
}

const EXPENSE_KEYWORDS: [Expense['category'], string[]][] = [
  ['Hóa đơn', ['tien dien', 'tien nuoc', 'internet', 'wifi', 'dien thoai', 'nap the', 'tien mang', 'cuoc phi']],
  ['Nhà ở', ['tien nha', 'tien tro', 'thue nha', 'phong tro', 'chung cu']],
  ['Đi lại', ['xang', 'gui xe', 'grab', 'grabbike', 'grabcar', 'taxi', 've xe', 'xe om', 'xe buyt', 'di lai', 'do xang']],
  ['Sức khỏe', ['thuoc', 'kham', 'benh vien', 'nha khoa', 'vitamin', 'gym', 'the duc']],
  ['Học tập', ['khoa hoc', 'hoc phi', 'mua sach', 'lop hoc', 'udemy', 'tieng anh']],
  ['Giải trí', ['xem phim', 'choi game', 'du lich', 'karaoke', 'nhac', 've concert']],
  ['Ăn uống', ['com', 'an trua', 'an toi', 'an sang', 'bua', 'pho', 'bun', 'banh', 'tra sua', 'ca phe', 'cafe', 'di cho', 'sieu thi', 'thit', 'rau', 'trai cay', 'do an', 'thuc pham', 'xoi', 'chao', 'lau', 'an vat', 'uong', 'grabfood', 'shopeefood']],
  ['Mua sắm', ['mua', 'ao', 'quan', 'giay', 'dep', 'my pham', 'do dung', 'thiet bi']],
];
// Amount typed in a form: plain digits, or the same words Ghi nhanh understands (35k, 1tr2…).
export const amountOf = (raw: string) => { const t = raw.trim(); if (!t) return null; if (/^\d+$/.test(t)) return Number(t) || null; return parseMoneyToken(t)?.amount ?? null; };

export function guessExpenseCategory(note: string): Expense['category'] {
  // So nguyên từ: “vé xem phim” không thành “vé xe”, “phòng” không thành “phở”.
  const padded = ` ${stripVi(note).replace(/[^a-z0-9]+/g, ' ')} `;
  for (const [category, keys] of EXPENSE_KEYWORDS) if (keys.some(key => padded.includes(` ${key} `))) return category;
  return 'Khác';
}
export function guessIncomeSource(note: string): Income['source'] {
  const t = stripVi(note);
  if (t.includes('luong')) return 'Lương';
  if (t.includes('thuong')) return 'Thưởng';
  if (t.includes('lam them') || t.includes('freelance')) return 'Làm thêm';
  if (t.includes('kinh doanh') || t.includes('ban hang')) return 'Kinh doanh';
  if (t.includes('tang')) return 'Được tặng';
  return 'Khác';
}
export function guessExpenseEmotion(text: string): Expense['emotion'] {
  const t = ` ${stripVi(text)} `;
  if (/\b(buon chan|chan qua|chan nan|chan doi)\b/.test(t)) return 'buon-chan';
  if (/\b(ban be ru|dong nghiep ru|the dien|si dien|ca ne|ai cung mua|moi nguoi deu)\b/.test(t)) return 'ap-luc-xa-hoi';
  if (/\b(tu thuong|thuong cho minh|thuong ban than|xung dang)\b/.test(t)) return 'tu-thuong';
  if (/\b(cang thang|stress|ap luc|met moi|deadline|qua tai|burnout)\b/.test(t)) return 'cang-thang';
  if (/\b(buon|that tinh|co don|tam trang xau|tui than)\b/.test(t)) return 'buon';
  if (/\b(vui|an mung|lien hoan|gap ban be)\b/.test(t)) return 'vui';
  return null;
}
// Category learned from the person's own notes: a word seen at least twice with one category.
export function learnedCategory(note: string, history: readonly Expense[]): Expense['category'] | null {
  const words = [...new Set(stripVi(note).split(/\s+/).filter(word => word.length >= 2))];
  let best: { category: Expense['category']; count: number } | null = null;
  for (const word of words) {
    const counts = new Map<Expense['category'], number>();
    for (const row of history) if (` ${stripVi(row.note)} `.includes(` ${word} `)) counts.set(row.category, (counts.get(row.category) ?? 0) + 1);
    for (const [category, count] of counts) if (count >= 2 && (!best || count > best.count)) best = { category, count };
  }
  return best?.category ?? null;
}

export type QuickHabit = { id: string; name: string };
export type QuickResult =
  | { kind: 'expense'; expense: Expense; summary: string }
  | { kind: 'income'; income: Income; summary: string }
  | { kind: 'habit'; habitId: string; name: string; summary: string }
  | { kind: 'memory'; title: string; story: string; summary: string }
  | { kind: 'unknown'; summary: string };

/** Phần chữ còn lại của câu sau khi bỏ số tiền, làm ghi chú của khoản. */
const noteWithout = (text: string, matched: string) => text.replace(matched, ' ').replace(/\s+/g, ' ').replace(/^[\s.,;:–-]+/, '').trim().slice(0, 200);
const expenseOf = (raw: string, amount: number, note: string, history: readonly Expense[]): QuickResult => {
  const category = learnedCategory(note, history) ?? guessExpenseCategory(note);
  return { kind: 'expense', expense: { amount, category, note, method: null, emotion: guessExpenseEmotion(raw) }, summary: `Chi ${vnd(amount)} · ${category}${note ? ` · ${note}` : ''}` };
};
// Understand one short sentence. Nothing is saved here: the screen shows the result first.
export function parseQuickLog(input: string, habits: readonly QuickHabit[] = [], history: readonly Expense[] = []): QuickResult {
  const raw = input.trim().slice(0, 300), t = stripVi(raw);
  const starts = (word: string) => t === word || t.startsWith(word + ' ');
  if (starts('chi') || starts('thu')) {
    const money = parseMoneyToken(raw);
    if (!money) return { kind: 'unknown', summary: /\d/.test(raw) ? 'Chưa đọc được số tiền. Mỗi khoản ghi được tới 2 tỷ.' : `Chưa thấy số tiền. Ví dụ: “${starts('chi') ? 'chi 35k cơm trưa' : 'thu 500k làm thêm'}”.` };
    const note = noteWithout(raw.replace(/^\s*\S+/, ' '), money.matched);
    // “chi 35 cơm trưa” là 35 nghìn: không ai ghi khoản 35 đồng, và màn hình hiện rõ số đã hiểu trước khi lưu.
    if (money.amount < 1000 && /^[\d.,]+$/.test(money.matched)) money.amount = Math.round(numberFromToken(money.matched) * 1000);
    if (starts('thu')) { const source = guessIncomeSource(note); return { kind: 'income', income: { amount: money.amount, source, note }, summary: `Thu ${vnd(money.amount)} · ${source}${note ? ` · ${note}` : ''}` }; }
    return expenseOf(raw, money.amount, note, history);
  }
  // “Ký ức: bữa cơm cả nhà ở quê” cất một ký ức mang ngày hôm nay vào Ký ức & bài học.
  if (/^ky uc(\s*[:\-–]|\s|$)/.test(t)) {
    const rest = raw.replace(/^\S+\s*\S+?(?:\s*[:\-–]\s*|\s+|$)/, '').replace(/\s+/g, ' ').trim();
    if (!rest) return { kind: 'unknown', summary: 'Ghi điều muốn nhớ sau “Ký ức:”, ví dụ “Ký ức: bữa cơm cả nhà ở quê”.' };
    const cap = rest.charAt(0).toLocaleUpperCase('vi') + rest.slice(1), cut = cap.length > 100 ? cap.slice(0, 90).replace(/\s+\S*$/, '') + '…' : cap;
    return { kind: 'memory', title: cut, story: cap.length > 100 ? cap.slice(0, 4000) : '', summary: `Cất ký ức “${cut}” · hôm nay` };
  }
  const prefix = ['diem danh', 'da xong', 'hoan thanh', 'xong thoi quen', 'xong'].find(starts);
  if (prefix) {
    const rest = t.slice(prefix.length).trim().replace(/^thoi quen\s+/, '');
    if (!habits.length) return { kind: 'unknown', summary: 'Bạn chưa có thói quen nào để điểm danh. Thêm ở mục Thói quen trước nhé.' };
    const named = habits.map(habit => ({ habit, key: stripVi(habit.name) }));
    let found = rest ? named.filter(({ key }) => rest.includes(key) || key.includes(rest)).sort((a, b) => b.key.length - a.key.length)[0]?.habit : undefined;
    if (!found && rest) {
      const tokens = new Set(rest.split(/\s+/));
      let best = 0;
      for (const { habit, key } of named) { const score = key.split(/\s+/).filter(word => tokens.has(word)).length; if (score > best) { best = score; found = habit; } }
    }
    if (!found && !rest && habits.length === 1) found = habits[0];
    return found ? { kind: 'habit', habitId: found.id, name: found.name, summary: `Điểm danh “${found.name}” hôm nay` } : { kind: 'unknown', summary: `Chưa tìm thấy thói quen “${rest}”. Gõ đúng tên, ví dụ “điểm danh ${habits[0]!.name.toLowerCase()}”.` };
  }
  // “cơm trưa 35k”: có số tiền mà không nói chi hay thu thì hiểu là khoản chi, người dùng vẫn thấy trước khi ghi.
  const money = parseMoneyToken(raw);
  if (money && money.amount >= 1000) return expenseOf(raw, money.amount, noteWithout(raw, money.matched), history);
  return { kind: 'unknown', summary: 'Mình chưa hiểu câu này. Bắt đầu bằng “chi”, “thu”, “điểm danh” hoặc “ký ức:”.' };
}

export type MonthSummary = {
  month: string; spent: number; income: number; count: number; days: number; dailyAverage: number;
  categories: { category: Expense['category']; spent: number; limit: number | null; share: number }[];
  overBudget: number; lastMonthSpent: number;
};
export const monthOf = (day: string) => day.slice(0, 7);
export function shiftMonth(month: string, step: number) {
  const [y = 1970, m = 1] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + step, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
export function monthSummary(items: readonly LifeItem[], month: string, today: string): MonthSummary {
  const expenses = items.filter(item => item.kind === 'expense' && item.day?.startsWith(month)).map(item => item.data as unknown as Expense);
  const incomes = items.filter(item => item.kind === 'income' && item.day?.startsWith(month)).map(item => item.data as unknown as Income);
  const last = shiftMonth(month, -1), lastMonthSpent = items.filter(item => item.kind === 'expense' && item.day?.startsWith(last)).reduce((sum, item) => sum + (item.data.amount as number), 0);
  const limits = new Map(items.filter(item => item.kind === 'budget').map(item => [(item.data as unknown as CategoryBudget).category, (item.data as unknown as CategoryBudget).limit]));
  const spent = expenses.reduce((sum, row) => sum + row.amount, 0);
  const [y = 1970, m = 1] = month.split('-').map(Number);
  const days = month === monthOf(today) ? Number(today.slice(8, 10)) : month < monthOf(today) ? new Date(y, m, 0).getDate() : 0;
  const categories = EXPENSE_CATEGORIES.map(category => ({ category, spent: expenses.filter(row => row.category === category).reduce((sum, row) => sum + row.amount, 0), limit: limits.get(category) ?? null, share: 0 }))
    .filter(row => row.spent > 0 || row.limit !== null)
    .map(row => ({ ...row, share: spent ? row.spent / spent : 0 }))
    .sort((a, b) => b.spent - a.spent || (b.limit ?? 0) - (a.limit ?? 0));
  return { month, spent, income: incomes.reduce((sum, row) => sum + row.amount, 0), count: expenses.length + incomes.length, days, dailyAverage: days ? Math.round(spent / days) : 0, categories, overBudget: categories.filter(row => row.limit !== null && row.spent > row.limit).length, lastMonthSpent };
}

export type LedgerRow = { id: string; day: string; kind: 'expense' | 'income'; amount: number; title: string; detail: string; data: Expense | Income };
export function monthRows(items: readonly LifeItem[], month: string): { day: string; rows: LedgerRow[]; spent: number }[] {
  const rows: LedgerRow[] = items.filter(item => (item.kind === 'expense' || item.kind === 'income') && item.day?.startsWith(month)).map(item => {
    if (item.kind === 'expense') { const e = item.data as unknown as Expense; return { id: item.id, day: item.day!, kind: 'expense', amount: e.amount, title: e.note || e.category, detail: e.note ? e.category : '', data: e }; }
    const i = item.data as unknown as Income; return { id: item.id, day: item.day!, kind: 'income', amount: i.amount, title: i.note || i.source, detail: i.note ? i.source : '', data: i };
  });
  // Newest first inside each day: the store keeps items in the order they were written.
  const byDay = new Map<string, LedgerRow[]>();
  for (const row of rows) { if (!byDay.has(row.day)) byDay.set(row.day, []); byDay.get(row.day)!.push(row); }
  return [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([day, list]) => ({ day, rows: list.reverse(), spent: list.filter(r => r.kind === 'expense').reduce((sum, r) => sum + r.amount, 0) }));
}

const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
export const expenseChange = (id: string | null, day: string, expense: Expense): LifeChange => ({ id: id ?? rid('x'), kind: 'expense', day, data: expense as unknown as Record<string, unknown> });
export const incomeChange = (id: string | null, day: string, income: Income): LifeChange => ({ id: id ?? rid('i'), kind: 'income', day, data: income as unknown as Record<string, unknown> });
export const budgetChange = (category: Expense['category'], limit: number | null): LifeChange => limit === null ? { id: `bud-${CATEGORY_SLUGS[category]}`, deleted: true } : { id: `bud-${CATEGORY_SLUGS[category]}`, kind: 'budget', day: null, data: { category, limit } };
export const templateChange = (id: string | null, template: ExpenseTemplate): LifeChange => ({ id: id ?? rid('t'), kind: 'template', day: null, data: template as unknown as Record<string, unknown> });
export const templatesOf = (items: readonly LifeItem[]) => items.filter(item => item.kind === 'template').map(item => ({ id: item.id, template: item.data as unknown as ExpenseTemplate })).sort((a, b) => b.template.uses - a.template.uses || a.template.name.localeCompare(b.template.name, 'vi'));
export const expenseHistory = (items: readonly LifeItem[]) => items.filter(item => item.kind === 'expense').map(item => item.data as unknown as Expense);
