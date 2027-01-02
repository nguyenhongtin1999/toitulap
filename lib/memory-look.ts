// Màu, cảnh 3D và câu chữ ngắn của trang Ký ức: mỗi chủ đề có màu và cảnh riêng cho ký ức chưa có ảnh, thứ tự các tấm máy ảnh nhả ra,
// bài học gom từ quyết định và tổng kết tuần, các tấm số liệu của một năm. Chỉ tính toán, không đụng vào dữ liệu đã ghi.
// Cảnh và món 3D riêng của trang nằm ở public/reflect-art: scene-<tên>-v1.webp (900 × 1125) và scene-<tên>-s-v1.webp (240 × 300).
import type { ProgressArt } from './progress-art.ts';
import type { LifeItem, Memory, MemoryTag } from './life-spaces.ts';
import { memoryTimeline, splitPeople, stageOf, tagOf, visitMemory } from './memories.ts';
import { memoryWhen, memoryYears, type Decision, type WeekReview } from './reflect.ts';
import type { YearReview, monthlyRitual, yearEndGuide } from './review.ts';
import { onThisDayAll, type OnThisDayEntry } from './wellbeing-more.ts';

export type MemoryTone = 'violet' | 'yellow' | 'blue' | 'coral' | 'mint' | 'pink' | 'sun' | 'green' | 'lilac';
/** Màu nền của từng tông, dùng khi vẽ thẻ ký ức thành ảnh; trên trang thì màu nằm ở app/reflect-bento.css. */
export const TONE_HEX: Record<MemoryTone, string> = { violet: '#A79CF4', yellow: '#EDB84E', blue: '#9DC4F2', coral: '#F6A892', mint: '#D8EE2E', pink: '#F2A6D8', sun: '#FFD54F', green: '#9FE0C8', lilac: '#DCD4FB' };

export const MEMORY_SCENES = ['childhood', 'childhood-2', 'family', 'family-2', 'school', 'school-2', 'friends', 'friends-2', 'love', 'love-2', 'homeland', 'homeland-2', 'milestone', 'milestone-2', 'milestone-3', 'other', 'other-2'] as const;
export type MemoryScene = typeof MEMORY_SCENES[number];
/** Chỗ đáng nhìn nhất của từng cảnh, tính theo phần trăm từ trên xuống: ô hẹp hay ô vuông cắt ảnh vẫn giữ được chỗ này. */
export const SCENE_FOCUS: Record<MemoryScene, number> = { childhood: 26, 'childhood-2': 34, family: 46, 'family-2': 62, school: 50, 'school-2': 56, friends: 62, 'friends-2': 56, love: 34, 'love-2': 62, homeland: 48, 'homeland-2': 42, milestone: 32, 'milestone-2': 54, 'milestone-3': 56, other: 52, 'other-2': 54 };
export const sceneSrc = (scene: MemoryScene, small = false) => `/reflect-art/scene-${scene}${small ? '-s' : ''}-v1.webp`;
export const MEMORY_ART = ['camera', 'mailbox', 'signpost', 'microphone'] as const;
export type MemoryArt = typeof MEMORY_ART[number];
export const memoryArtSrc = (art: MemoryArt, small = false) => `/reflect-art/${art}${small ? '-s' : ''}-v1.webp`;
/** Cuốn sổ của một năm: bìa in số năm; năm chưa có bìa riêng thì dùng bìa chỉ có trái tim. */
export const YEARBOOKS = ['2026', '2027', '2028', '2029', '2030', '2031', '2032'] as const;
export const yearbookSrc = (year: string) => `/reflect-art/yearbook${(YEARBOOKS as readonly string[]).includes(year) ? `-${year}` : ''}-v1.webp`;

/** Tám chủ đề: tên ngắn cho nhãn, màu, và ít nhất hai cảnh 3D để những ký ức đứng cạnh nhau không giống hệt. */
export const TAG_LOOK: Record<MemoryTag, { name: string; tone: MemoryTone; scenes: readonly MemoryScene[] }> = {
  childhood: { name: 'Thơ ấu', tone: 'blue', scenes: ['childhood', 'childhood-2'] }, family: { name: 'Gia đình', tone: 'coral', scenes: ['family', 'family-2'] },
  school: { name: 'Học đường', tone: 'sun', scenes: ['school', 'school-2'] }, friends: { name: 'Bạn bè', tone: 'violet', scenes: ['friends', 'friends-2'] },
  love: { name: 'Tình cảm', tone: 'pink', scenes: ['love', 'love-2'] }, homeland: { name: 'Quê hương', tone: 'green', scenes: ['homeland', 'homeland-2'] },
  milestone: { name: 'Cột mốc', tone: 'yellow', scenes: ['milestone', 'milestone-2', 'milestone-3'] }, other: { name: 'Khác', tone: 'lilac', scenes: ['other', 'other-2'] },
};
/** Chữ trong tên ký ức gợi đúng cảnh nào thì lấy cảnh đó: dọn ra ở riêng có cửa nhà mới, tốt nghiệp có mũ cử nhân. */
const HINTS = ([
  ['childhood-2', 'trung thu|đèn ông sao|lồng đèn|rằm|buổi tối'], ['childhood', 'diều|đồng|buổi chiều|chiều|trò chơi'],
  ['family-2', 'tết|bánh chưng|bánh tét|lì xì|giao thừa|mùng'], ['family', 'cơm|bữa|nấu|canh|giỗ|ăn'],
  ['school-2', 'tốt nghiệp|ra trường|bằng|đậu|đỗ|thi|đại học|phần thưởng'], ['school', 'lớp|đi học|thầy|cô|trường|khai giảng'],
  ['friends', 'cắm trại|lửa|đêm|hát|đàn|năm mới'], ['friends-2', 'chuyến|đi chơi|xe|phượt|du lịch|biển'],
  ['love-2', 'cà phê|hẹn|thư|gặp|quán'], ['homeland-2', 'ruộng|lúa|đồng|núi|tây bắc|mùa gặt|rẫy'], ['homeland', 'sông|xuồng|ghe|miền tây|hiên|biển|dừa|chợ'],
  ['milestone-2', 'nhà|phòng|trọ|dọn|ở riêng|chuyển|chìa khoá'], ['milestone-3', 'sinh nhật|tuổi|tiệc|ăn mừng|cưới'], ['milestone', 'đỉnh|leo|chạy|đầu tiên|xe|việc|lương|giải'],
  ['other-2', 'hè|biển|đảo|nắng|bơi'], ['other', 'ảnh|bài hát|nhạc|phim|đồ cũ|hộp'],
] as [MemoryScene, string][]).map(([scene, words]) => [scene, new RegExp(` (?:${words}) `)] as const);
/** Cảnh của một ký ức chưa có ảnh: theo chữ trong tên trước, không có chữ nào gợi thì chọn đều tay theo mã, lúc nào mở lại cũng vẫn cảnh đó. */
export function sceneOf(tag: MemoryTag, id = '', title = ''): MemoryScene {
  const { scenes } = TAG_LOOK[tag], words = ` ${title.toLocaleLowerCase('vi').replace(/[^\p{L}\p{N}]+/gu, ' ')} `, hint = HINTS.find(([scene, pattern]) => scenes.includes(scene) && pattern.test(words));
  if (hint) return hint[0];
  let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return scenes[h % scenes.length]!;
}
const pick = <T,>(list: readonly T[], i: number) => list[((i % list.length) + list.length) % list.length]!;
const PERSON: readonly MemoryTone[] = ['violet', 'yellow', 'coral', 'blue', 'green', 'pink'], LETTER: readonly MemoryTone[] = ['violet', 'blue', 'yellow', 'pink'];
const YEAR: readonly MemoryTone[] = ['violet', 'yellow', 'blue', 'coral', 'mint', 'pink', 'green'], LESSON: readonly MemoryTone[] = ['mint', 'violet', 'blue', 'yellow', 'pink', 'green', 'coral'];
export const personTone = (i: number) => pick(PERSON, i), letterTone = (i: number) => pick(LETTER, i), yearTone = (i: number) => pick(YEAR, i), lessonTone = (i: number) => pick(LESSON, i);
const STAGE: Record<string, MemoryTone> = { prebirth: 'green', childhood: 'blue', teen: 'coral', youth: 'violet', adult: 'yellow', unknown: 'lilac' };
/** Chặng đời có màu cố định; chia theo thập niên (chưa có năm sinh) thì lấy màu theo thứ tự. */
export const stageTone = (key: string, i: number) => STAGE[key] ?? yearTone(i);
/** Chủ đề của quyết định. */
export const TOPIC_LOOK: Record<string, { art: ProgressArt; tone: MemoryTone }> = {
  money: { art: 'savings', tone: 'yellow' }, work: { art: 'papers', tone: 'blue' }, study: { art: 'book', tone: 'green' }, home: { art: 'house', tone: 'coral' },
  health: { art: 'heart', tone: 'pink' }, relationship: { art: 'call', tone: 'violet' }, other: { art: 'idea', tone: 'sun' },
};
export const topicLook = (topic: string) => TOPIC_LOOK[topic] ?? TOPIC_LOOK.other!;

// ---------------------------------------------------------------- Câu chữ
const UNITS = /(\d[\d.,]*) (ngày|phút|giờ|lần|ký ức|việc|tuần|tháng|năm|tuổi|bước|thư|triệu|trang|buổi|cuốn|quyết định)(?!\p{L})/gu;
/** Số và đơn vị đứng liền nhau, không tách thành hai dòng. */
export const units = (text: string) => text.replace(UNITS, '$1\u00a0$2').replace(/(^|[^\p{L}])(tháng|năm|tuần|ngày) (\d)/giu, '$1$2\u00a0$3');
export const lower = (text: string) => /^\p{Lu}{2}/u.test(text) ? text : text.charAt(0).toLocaleLowerCase('vi') + text.slice(1);
export const dayMonth = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
export const fullDay = (day: string) => `${dayMonth(day)}/${day.slice(0, 4)}`;
/** Thời gian và nơi chốn trên một dòng; `short` chỉ lấy phần đầu của nơi chốn. */
export const whenWhere = (m: Memory, short = false) => [memoryWhen(m), short ? m.place.split(',')[0]!.trim() : m.place].filter(Boolean).join(', ');
export function ageNote(year: number | null, birthYear: number | null) {
  const { age } = stageOf(year, birthYear);
  return age === null ? '' : units(`Năm bạn ${age} tuổi`);
}
/** Lấy trọn câu, không cắt giữa chừng; câu đầu quá dài thì mới cắt ở ranh giới từ. */
export function wholeSentences(text: string, max = 96) {
  const flat = text.replace(/\s+/g, ' ').trim();
  let out = '';
  for (const part of flat.match(/[^.!?…]+[.!?…]*/g) ?? []) { if (out && (out + part).length > max) break; out += part; }
  out = out.trim();
  if (out.length <= max * 1.5) return out;
  const cut = out.slice(0, max), space = cut.lastIndexOf(' ');
  return (space > max * .6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, '') + '…';
}
/** Còn bao lâu nữa thư mới mở: dưới một năm thì đếm ngày, từ một năm thì đếm năm. */
export const timeLeft = (days: number) => days >= 365 ? { value: String(Math.floor(days / 365)), unit: 'năm nữa' } : { value: String(days), unit: 'ngày nữa' };
export const shortMoney = (n: number) => Math.abs(n) >= 1_000_000 ? `${(n / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tr` : `${n.toLocaleString('vi-VN')}\u00a0đ`;
export const hoursText = (minutes: number) => { const m = Math.round(minutes); return m < 60 ? `${m} phút` : `${Math.floor(m / 60)} giờ${m % 60 ? ` ${m % 60}` : ''}`; };

// ---------------------------------------------------------------- Tường ảnh, máy ảnh
export type MemoryRow = { id: string; data: Memory };
/** Mới nhất đứng trước, chưa rõ năm ở cuối. */
export const memoryRows = (items: readonly LifeItem[]): MemoryRow[] => memoryYears(items).flatMap(group => group.list);
export type Shot = { key: string; label: string; memory?: MemoryRow; journal?: OnThisDayEntry };
/** Thứ tự các tấm máy ảnh nhả ra: đúng ngày này các năm trước (năm tròn đứng đầu, cả nhật ký tối), ký ức ghé thăm của hôm nay, rồi xen kẽ các ký ức còn lại. */
export function cameraShots(items: readonly LifeItem[], evening: readonly LifeItem[], today: string, birthYear: number | null): Shot[] {
  const rows = memoryRows(items), byId = new Map(rows.map(row => [row.id, row])), used = new Set<string>(), shots: Shot[] = [];
  const ago = (n: number) => units(`${n} năm trước, đúng hôm nay`);
  const past = [...onThisDayAll(items, evening, today)].sort((a, b) => Number(b.round) - Number(a.round) || Number(b.kind === 'memory') - Number(a.kind === 'memory') || b.year - a.year);
  for (const entry of past) {
    const memory = entry.kind === 'memory' ? byId.get(entry.id) : undefined;
    if (memory) { used.add(memory.id); shots.push({ key: memory.id, label: ago(entry.yearsAgo), memory }); }
    else if (entry.kind === 'journal') shots.push({ key: `journal-${entry.id}`, label: units(`Nhật ký tối, ${entry.yearsAgo} năm trước`), journal: entry });
  }
  const visit = visitMemory(items, today), visiting = visit && !used.has(visit.id) ? byId.get(visit.id) : undefined;
  if (visiting) { used.add(visiting.id); shots.push({ key: visiting.id, label: 'Ký ức ghé thăm hôm nay', memory: visiting }); }
  const rest = rows.filter(row => !used.has(row.id)), mixed = [...rest.filter((_, i) => i % 2), ...rest.filter((_, i) => !(i % 2))];
  for (const memory of shots.length ? mixed : rest) shots.push({ key: memory.id, label: ageNote(memory.data.year, birthYear) || memoryWhen(memory.data), memory });
  return shots;
}
export const searchMemories = (items: readonly LifeItem[], query: string) => {
  const q = query.trim().toLocaleLowerCase('vi');
  return q ? memoryRows(items).filter(({ data }) => [data.title, data.story, data.people, data.place, memoryWhen(data), TAG_LOOK[tagOf(data)].name].join(' ').toLocaleLowerCase('vi').includes(q)) : [];
};

// ---------------------------------------------------------------- Biểu mẫu ký ức
export type MemoryForm = { id: string | null; title: string; story: string; year: string; month: string; day: string; approx: boolean; people: string; place: string; photos: string[]; tag: MemoryTag; draftId: string | null };
export const memoryForm = (start: Partial<MemoryForm> = {}): MemoryForm => ({ id: null, title: '', story: '', year: '', month: '', day: '', approx: false, people: '', place: '', photos: [], tag: 'other', draftId: null, ...start });
const digits = (n: number | null) => n === null ? '' : String(n), count = (raw: string) => raw.trim() ? Number(raw) : null;
export const memoryFormOf = ({ id, data }: MemoryRow): MemoryForm => memoryForm({ id, title: data.title, story: data.story, year: digits(data.year), month: digits(data.month), day: digits(data.dayOfMonth), approx: data.approx, people: data.people, place: data.place, photos: data.photos, tag: tagOf(data) });
/** Kiểm tra rồi đổi biểu mẫu thành ký ức: thiếu tên, thiếu năm tháng hay ngày không có thật thì nói rõ sai ở đâu. */
export function readMemoryForm(f: MemoryForm): { memory: Memory } | { error: string } {
  const title = f.title.trim(), year = count(f.year), month = count(f.month), dayOfMonth = count(f.day);
  if (!title) return { error: 'Đặt tên cho ký ức.' };
  if ((month !== null && year === null) || (dayOfMonth !== null && month === null)) return { error: 'Ghi năm trước, rồi tháng, rồi ngày. Phần chưa nhớ có thể bỏ trống.' };
  if (year !== null && (year < 1900 || year > 2100)) return { error: 'Năm từ 1900 đến 2100.' };
  if (month !== null && (month < 1 || month > 12)) return { error: 'Tháng từ 1 đến 12.' };
  const days = month === null ? 31 : new Date(Date.UTC(year!, month, 0)).getUTCDate();
  if (dayOfMonth !== null && (dayOfMonth < 1 || dayOfMonth > days)) return { error: `Tháng ${month}/${year} chỉ có ${days} ngày.` };
  return { memory: { title, story: f.story.trim(), year, month, dayOfMonth, approx: f.approx, people: f.people.trim(), place: f.place.trim(), photos: f.photos, tag: f.tag } };
}
/** Chạm một tên trong gợi ý thì thêm vào ô “Cùng ai”, chạm lần nữa thì bỏ ra. */
export function togglePerson(people: string, name: string) {
  const list = splitPeople(people), same = (a: string) => a.toLocaleLowerCase('vi') === name.toLocaleLowerCase('vi');
  return (list.some(same) ? list.filter(x => !same(x)) : [...list, name]).join(', ');
}
export const hasPerson = (people: string, name: string) => splitPeople(people).some(x => x.toLocaleLowerCase('vi') === name.toLocaleLowerCase('vi'));

// ---------------------------------------------------------------- Album theo năm, theo chặng đời
export type AlbumBy = 'year' | 'stage';
export type Album = { key: string; label: string; note: string; tone: MemoryTone; year: number | null; rows: MemoryRow[] };
/** Các túi của album: theo năm, mới nhất trước; hoặc theo chặng đời từ nhỏ tới lớn (chưa có năm sinh thì theo thập niên). */
export function albumsOf(items: readonly LifeItem[], by: AlbumBy, birthYear: number | null): Album[] {
  const undated = 'Nhớ ra năm thì sửa lại, ký ức sẽ về đúng chỗ';
  if (by === 'year') return memoryYears(items).map((group, i) => {
    const year = /^\d/.test(group.year) ? Number(group.year) : null;
    return { key: group.year, label: year ? group.year : 'Chưa rõ', note: year ? ageNote(year, birthYear) : undated, tone: year ? yearTone(i) : 'lilac', year, rows: group.list };
  });
  return memoryTimeline(items, birthYear).map((group, i) => {
    const unknown = group.key === 'unknown', decade = /^\d/.test(group.key);
    return { key: group.key, label: unknown ? 'Chưa rõ' : decade ? group.hint : group.label, note: unknown ? undated : decade ? '' : group.hint.replace('–', ' đến '), tone: stageTone(group.key, i), year: null, rows: group.list };
  });
}

// ---------------------------------------------------------------- Bài học
type DecisionRow = { id: string; decidedOn: string; d: Decision; due: boolean };
export type Lesson = { key: string; text: string; from: string; day: string; decision?: string; week?: string };
/** Điều mình rút ra: bài học của quyết định đã nhìn lại và của từng tuần, mới nhất trước. */
export function lessonsOf(rows: readonly DecisionRow[], weeks: readonly { monday: string; review: WeekReview }[]): Lesson[] {
  return [
    ...rows.filter(r => r.d.lesson).map(r => ({ key: r.id, text: r.d.lesson, from: r.d.title, day: r.d.reviewedOn ?? r.decidedOn, decision: r.id })),
    ...weeks.filter(w => w.review.lesson).map(w => ({ key: w.monday, text: w.review.lesson, from: `Tuần ${dayMonth(w.monday)}`, day: w.monday, week: w.monday })),
  ].sort((a, b) => b.day.localeCompare(a.day));
}
/** Mong và thực tế: việc tới hẹn đứng đầu, rồi tới những quyết định đã nhìn lại, cuối cùng là việc còn chờ ngày. */
export const compareOrder = <T extends DecisionRow>(rows: readonly T[]): T[] => [...rows].sort((a, b) => rank(a) - rank(b) || (b.d.reviewedOn ?? b.decidedOn).localeCompare(a.d.reviewedOn ?? a.decidedOn));
const rank = (r: DecisionRow) => r.due ? 0 : r.d.reviewedOn ? 1 : 2;

// ---------------------------------------------------------------- Nhìn lại
type Ritual = ReturnType<typeof monthlyRitual>;
export type MonthStep = { key: 'review' | 'budget' | 'bills' | 'focus'; done: boolean; art: ProgressArt; tone: MemoryTone; title: string; note: string };
export const monthSteps = (r: Ritual): MonthStep[] => [
  { key: 'review', done: r.steps.review, art: 'calendar', tone: 'violet', title: `Nhìn lại tháng ${Number(r.prevMonth.slice(5))}`, note: r.prev.hasData ? `${r.prev.balance >= 0 ? 'Còn lại' : 'Hụt'} ${shortMoney(Math.abs(r.prev.balance))}, ${units(`${r.prev.checkins} lần`)} điểm danh` : 'Tháng trước chưa ghi gì' },
  { key: 'budget', done: r.steps.budget, art: 'savings', tone: 'yellow', title: 'Kiểm tra ngân sách', note: r.budgets.length ? `${r.budgets.length} nhóm chi có hạn mức` : 'Chưa đặt hạn mức nào' },
  { key: 'bills', done: r.steps.bills, art: 'bill', tone: 'coral', title: 'Rà hoá đơn', note: !r.bills.length ? 'Chưa có hoá đơn định kỳ' : r.unpaid ? `${r.unpaid} hoá đơn chưa trả, ${shortMoney(r.billsTotal)}` : 'Đã trả hết' },
  { key: 'focus', done: r.steps.focus, art: 'target', tone: 'pink', title: 'Chọn một trọng tâm', note: r.ritual.focus ? `“${r.ritual.focus}”` : 'Một điều bạn muốn tập trung' },
];
export type YearDetail = 'days' | 'memories' | 'money' | 'books' | 'calm' | 'goals';
export type YearCard = { key: string; value: string; unit: string; label: string; art: ProgressArt; tone: MemoryTone; detail?: YearDetail };
/** Các tấm số liệu của một năm, chỉ giữ tấm có dữ liệu. Tấm có `detail` chạm vào xem được kỹ hơn. */
export function yearCards(r: YearReview): YearCard[] {
  const n = (x: number) => x.toLocaleString('vi-VN'), split = (text: string): [string, string] => { const i = text.search(/[\s\u00a0]/); return i < 0 ? [text, ''] : [text.slice(0, i), text.slice(i + 1)]; };
  const money = (x: number): [string, string] => { const [v, u] = split(shortMoney(Math.abs(x))); return [v, u === 'tr' ? 'triệu' : u]; };
  const cards: (YearCard | false)[] = [
    r.activeDays > 0 && { key: 'days', value: n(r.activeDays), unit: 'ngày', label: 'Chăm cho mình', art: 'calendar', tone: 'violet', detail: 'days' },
    r.bestStreak > 0 && { key: 'streak', value: n(r.bestStreak), unit: 'ngày', label: 'Chuỗi dài nhất', art: 'star', tone: 'blue' },
    r.perfectDays > 0 && { key: 'perfect', value: n(r.perfectDays), unit: 'ngày', label: 'Ngày trọn vẹn', art: 'flag', tone: 'mint' },
    r.memories > 0 && { key: 'memories', value: n(r.memories), unit: 'ký ức', label: 'Đã cất lại', art: 'photos', tone: 'pink', detail: 'memories' },
    (r.totalIncome > 0 || r.totalSpent > 0) && { key: 'money', value: money(r.balance)[0], unit: money(r.balance)[1], label: r.balance >= 0 ? 'Còn lại sau thu chi' : 'Hụt sau thu chi', art: 'savings', tone: 'yellow', detail: 'money' },
    r.booksFinished.length > 0 && { key: 'books', value: n(r.booksFinished.length), unit: 'cuốn', label: 'Sách đọc xong', art: 'book', tone: 'green', detail: 'books' },
    r.readMinutes > 0 && { key: 'read', value: split(hoursText(r.readMinutes))[0], unit: split(hoursText(r.readMinutes))[1], label: 'Ngồi đọc', art: 'journal', tone: 'coral', detail: 'books' },
    r.workouts > 0 && { key: 'workouts', value: n(r.workouts), unit: 'buổi', label: `Đã tập, ${hoursText(r.workoutMinutes)}`, art: 'gym', tone: 'blue' },
    !!r.avgSleep && { key: 'sleep', value: split(hoursText(r.avgSleep))[0], unit: split(hoursText(r.avgSleep))[1], label: 'Ngủ trung bình', art: 'sleep', tone: 'violet' },
    r.waterGoalDays > 0 && { key: 'water', value: n(r.waterGoalDays), unit: 'ngày', label: 'Uống đủ nước', art: 'water', tone: 'blue' },
    !!r.calm && { key: 'calm', value: n(r.calm.minutes), unit: 'phút', label: 'Cho Góc Bình Yên', art: 'calm', tone: 'pink', detail: 'calm' },
    r.goalsDone.length + r.challengesDone.length > 0 && { key: 'goals', value: n(r.goalsDone.length + r.challengesDone.length), unit: 'việc', label: 'Mục tiêu, thử thách xong', art: 'trophy', tone: 'yellow', detail: 'goals' },
  ];
  return cards.filter((card): card is YearCard => !!card);
}
type Guide = ReturnType<typeof yearEndGuide>;
export type YearStep = { key: string; progress: number; art: ProgressArt; tone: MemoryTone; title: string; note: string };
export function yearSteps(g: Guide): YearStep[] {
  const c = g.state.checks, looks: [ProgressArt, MemoryTone, string][] = [
    ['savings', 'yellow', `${c.moneyReport ? 'Đã xem thu chi' : 'Xem thu chi'}, ${c.budgets ? 'đã rà ngân sách' : 'còn rà ngân sách'}`], ['clean', 'blue', units(`${g.cleanedItems} trên 20 việc`)],
    ['shopping', 'pink', `${c.gifts ? 'Đã rà quà' : 'Còn rà quà'}, ${c.dates ? 'đã rà ngày quan trọng' : 'còn rà ngày quan trọng'}`], ['journal', 'violet', c.story ? 'Đã đọc lại' : `Đọc đoạn “Năm ${g.year} của tôi”`],
    ['star', 'mint', `${g.visionItems} trên 3 mục, ${g.hasMotto ? 'đã có' : 'chưa có'} câu cho năm mới`]];
  return g.steps.map((step, i) => ({ key: step.key, progress: step.progress, title: step.title, art: looks[i]![0], tone: looks[i]![1], note: looks[i]![2] }));
}
