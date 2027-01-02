// Màu, hình 3D và câu chữ ngắn của trang Liên lạc: màu riêng của từng người, vòng nhịp còn đầy bao nhiêu, câu mở lời theo tên và
// quan hệ, hình của món cho mượn, hộp quà, năm mức pin. Chỉ tính từ những gì người dùng đã ghi, không đoán thêm, không tự gửi gì.
// Hình riêng của trang nằm ở public/people-art, mỗi hình hai cỡ: <tên>-v1.webp (560px) và <tên>-s-v1.webp (192px, viền trắng, cho ô nhỏ).
import { dayMonth, fullDay, lower, units, type BentoTone } from './bento-look.ts';
import type { GiftView, LentView } from './circle.ts';
import { daysBetween } from './commitments.ts';
import { addDays } from './health-records.ts';
import type { ContactLog, GiftPlan, ImportantDate, LifeChange, LifeItem, Person, SocialLog } from './life-spaces.ts';
import { CYCLE_OPTIONS, type DateView, type PersonView } from './people.ts';

export { dayMonth, fullDay, lower, units };
export const PEOPLE_ART = ['phone', 'cake', 'rings', 'lotus', 'calendar', 'gift-violet', 'gift-coral', 'gift-blue', 'gift-yellow', 'box', 'drill', 'tent', 'pot', 'umbrella', 'charger', 'parcel', 'cups', 'briefcase', 'bouquet', 'battery-1', 'battery-2', 'battery-3', 'battery-4', 'battery-5'] as const;
/** Hình đã có sẵn ở trang khác thì dùng lại, không chép thêm tệp. */
const SHARED = { house: ['progress-art/house', 640], letter: ['progress-art/letter', 640], book: ['progress-art/book', 640], bag: ['habit-art/shopping', 480], weights: ['habit-art/gym', 480], camera: ['reflect-art/camera', 560] } as const;
export type PeopleArt = typeof PEOPLE_ART[number] | keyof typeof SHARED;
export const SHARED_ART = Object.keys(SHARED) as (keyof typeof SHARED)[];
export function peopleArt(art: PeopleArt): { large: string; small: string; width: number } {
  const [path, width] = SHARED[art as keyof typeof SHARED] ?? [`people-art/${art}`, 560];
  return { large: `/${path}-v1.webp`, small: `/${path}-s-v1.webp`, width };
}

export type Look = { art: PeopleArt; tone: BentoTone };
export const RELATION_LOOK: Record<Person['relation'], Look> = { family: { art: 'house', tone: 'coral' }, friend: { art: 'cups', tone: 'violet' }, work: { art: 'briefcase', tone: 'blue' }, other: { art: 'letter', tone: 'green' } };
export const DATE_LOOK: Record<ImportantDate['kind'], Look> = { birthday: { art: 'cake', tone: 'pink' }, anniversary: { art: 'rings', tone: 'sun' }, memorial: { art: 'lotus', tone: 'green' }, other: { art: 'calendar', tone: 'blue' } };
export const MEET_LOOK: Record<SocialLog['kind'], Look> = { friends: { art: 'cups', tone: 'violet' }, family: { art: 'house', tone: 'coral' }, colleagues: { art: 'briefcase', tone: 'blue' }, date: { art: 'bouquet', tone: 'pink' }, other: { art: 'calendar', tone: 'green' } };
export const CONTACT_PAST: Record<ContactLog['kind'], string> = { call: 'gọi điện', message: 'nhắn tin', meet: 'gặp mặt', other: 'đã liên lạc' };

const PERSON_TONES: readonly BentoTone[] = ['coral', 'violet', 'yellow', 'blue', 'pink', 'green', 'sun', 'mint', 'lilac'];
const GIFT_LOOKS: readonly Look[] = [{ art: 'gift-violet', tone: 'sun' }, { art: 'gift-coral', tone: 'blue' }, { art: 'gift-blue', tone: 'pink' }, { art: 'gift-yellow', tone: 'violet' }];
/** Chia các số từ 0 tới `size - 1` theo mã, số ít người lấy thì được lấy trước để những ô đứng gần nhau khác màu. Thêm người mới không làm đổi màu người đã có. */
export function spread(ids: readonly string[], size: number): Map<string, number> {
  const used: number[] = Array(size).fill(0), out = new Map<string, number>();
  for (const id of ids) {
    let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const least = Math.min(...used); let at = h % size; while (used[at]! > least) at = (at + 1) % size;
    used[at]!++; out.set(id, at);
  }
  return out;
}
const idsOf = (items: readonly LifeItem[], kind: string) => items.filter(item => item.kind === kind).map(item => item.id);
export function personTones(items: readonly LifeItem[]) { const at = spread(idsOf(items, 'person'), PERSON_TONES.length); return (id: string | null): BentoTone | undefined => id ? PERSON_TONES[at.get(id) ?? -1] : undefined; }
export function giftLooks(items: readonly LifeItem[]) { const at = spread(idsOf(items, 'gift'), GIFT_LOOKS.length); return (id: string): Look => GIFT_LOOKS[at.get(id) ?? 0]!; }

// ---------------------------------------------------------------- Nhịp hỏi thăm
/** Vòng còn đầy bao nhiêu (0 tới 1): vừa liên lạc thì đầy, tới hẹn thì cạn. Không đặt nhắc hoặc chưa ghi lần nào thì không có vòng. */
export const rhythmLeft = (v: Pick<PersonView, 'person' | 'daysSince'>) => !v.person.cycleDays || v.daysSince === null ? null : Math.max(0, 1 - v.daysSince / v.person.cycleDays);
const daysToTurn = (v: PersonView) => v.person.cycleDays ? v.person.cycleDays - (v.daysSince ?? 0) : Infinity;
/** Ai trễ lâu nhất đứng đầu, rồi tới người sắp tới lượt, cuối cùng là người không đặt nhắc. */
export const byTurn = (views: readonly PersonView[]) => [...views].sort((a, b) => Number(b.due) - Number(a.due) || (b.due ? b.overdueDays - a.overdueDays : daysToTurn(a) === daysToTurn(b) ? 0 : daysToTurn(a) - daysToTurn(b)) || a.person.name.localeCompare(b.person.name, 'vi'));
export const turnText = (v: PersonView) => v.due ? v.last === null ? 'Chưa hỏi thăm' : v.overdueDays ? units(`Quá ${v.overdueDays} ngày`) : 'Hôm nay' : !v.person.cycleDays ? 'Không nhắc' : daysToTurn(v) === 1 ? 'Ngày mai' : `Còn\u00a0${daysToTurn(v)}\u00a0ngày`;
/** Chỉ bấm dấu đã liên lạc thì không biết bằng cách nào, nên không ghi thêm. */
const byWhat = (kind: ContactLog['kind'] | null) => kind && kind !== 'other' ? `, ${CONTACT_PAST[kind]}` : '';
export const sinceText = (v: PersonView) => v.last === null ? 'Chưa ghi lần nào' : `${v.daysSince === 0 ? 'Hôm nay' : units(`${v.daysSince} ngày trước`)}${byWhat(v.lastKind)}`;
export const lastText = (v: PersonView) => v.last === null ? v.person.cycleDays ? 'Ghi lần đầu để app tính lượt' : 'Chưa ghi lần nào' : `Lần cuối ${dayMonth(v.last)}${byWhat(v.lastKind)}`;
export function rhythmText(days: number) { if (!days) return 'không đặt nhắc'; const label = CYCLE_OPTIONS.find(([d]) => d === days)?.[1]; return `hẹn ${label ? lower(label) : units(`${days} ngày`)} một lần`; }
/** Lần gần nhất có ghi chuyện đã nói, để lần này hỏi tiếp. */
export const lastTalk = (v: PersonView) => v.logs.find(row => row.log.note) ?? null;
export const letterOf = (name: string) => (name.trim().split(/\s+/).at(-1) || '?').charAt(0).toLocaleUpperCase('vi');

// ---------------------------------------------------------------- Ngày
const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
export const upper = (text: string) => text.charAt(0).toLocaleUpperCase('vi') + text.slice(1);
export const weekdayOf = (day: string) => WEEKDAYS[new Date(`${day}T12:00:00Z`).getUTCDay()]!;
/** Ngày viết cho người đọc: gần thì gọi tên, xa quá nửa năm thì ghi đủ ngày tháng năm. */
export function dayWords(day: string, today: string) {
  const away = daysBetween(today, day);
  return away === 0 ? 'Hôm nay' : away === 1 ? 'Ngày mai' : away === -1 ? 'Hôm qua' : Math.abs(away) > 180 ? fullDay(day) : `${weekdayOf(day)} ${dayMonth(day)}`;
}
export const leftWords = (days: number) => days === 0 ? 'Hôm nay' : days === 1 ? 'Ngày mai' : `Còn\u00a0${days}\u00a0ngày`;
export const yearsWords = (v: Pick<DateView, 'years' | 'date'>) => v.years === null || v.years <= 0 ? '' : v.date.kind === 'birthday' ? units(`tròn\u00a0${v.years} tuổi`) : v.date.kind === 'memorial' ? `giỗ\u00a0lần\u00a0${v.years}` : units(`${v.years} năm`);
/** Thứ mấy, ngày dương, ngày âm gốc nếu có, tròn bao nhiêu tuổi: “Thứ Ba 19/1, 12/12 âm lịch, giỗ lần 11”. */
export const dateWords = (v: DateView) => [`${weekdayOf(v.next)} ${dayMonth(v.next)}`, v.date.lunar && `${v.date.dayOfMonth}/${v.date.month} âm lịch`, yearsWords(v)].filter(Boolean).join(', ');
export function byMonth(views: readonly DateView[], today: string) {
  const months: { key: string; title: string; views: DateView[] }[] = [];
  for (const view of views) { const key = view.next.slice(0, 7), last = months.at(-1); if (last?.key === key) last.views.push(view); else months.push({ key, title: `Tháng ${Number(key.slice(5))}${key.slice(0, 4) === today.slice(0, 4) ? '' : `/${key.slice(0, 4)}`}`, views: [view] }); }
  return months;
}

// ---------------------------------------------------------------- Cách gọi và câu viết sẵn
/** Mình gọi người ấy là gì và xưng là gì, suy từ chính cái tên người dùng đã ghi: “Bà ngoại” thì gọi ngoại, xưng con. Nhắc lại lần hai trong câu thì gọi gọn: “Chị Thảo ơi, em cảm ơn chị”. Phần trong ngoặc là ghi thêm cho mình nên bỏ ra. */
const KIN = /^(?:(?:bà|ông|cô|chú|bác|cậu|dì|dượng|thím|mợ|anh|chị|sếp|thầy)(?:\s+|$))+/;
function speechOf(name: string, relation: Person['relation'] = 'friend') {
  const full = name.replace(/\s*[([].*$/, '').trim() || name.trim(), low = full.toLocaleLowerCase('vi'), as = (text: string, me: string) => ({ Name: upper(text), name: lower(text), you: low.match(KIN)?.[0].trim() ?? lower(text), me });
  if (/^(ba|bố|cha|tía) (mẹ|má)$/.test(low)) return as(low, 'con');
  if (/ (ngoại|nội)$/.test(low)) { const call = low.split(/\s+/).at(-1)!; return { ...as(call, 'con'), you: call }; }
  if (/^(mẹ|má|ba|bố|cha|tía)(\s|$)/.test(low)) return as(low.split(/\s+/)[0]!, 'con');
  if (/^(bà|ông|cô|chú|bác|cậu|dì|dượng|thím|mợ)(\s|$)/.test(low)) return as(full, relation === 'work' ? 'em' : 'con');
  if (/^(anh|chị|sếp|thầy)(\s|$)/.test(low)) return as(full, 'em');
  return { Name: full, name: full, you: full, me: 'mình' };
}
/** Chữ “ạ”, “nha”, “không” cuối câu đi liền chữ đứng trước, không rơi xuống dòng một mình. */
const tail = (text: string) => text.replace(/ (ạ[?!.,]|nha[.!]|nè\?|không\?|rồi\?|lắm\.)/g, '\u00a0$1');
/** Cách viết tên giữa câu: “quà cho mẹ”, “quà cho Hân”. */
export const callName = (name: string) => /^(Mẹ|Má|Ba|Bố|Cha|Bà|Ông|Anh|Chị|Cậu|Dì|Cô|Chú|Bác|Thím|Mợ|Dượng)(\s|$)/.test(name) ? lower(name) : name;
/** Ba câu mở lời; sinh nhật còn dưới hai tuần thì câu đầu nói về sinh nhật. */
export function openers({ person, birthday }: Pick<PersonView, 'person' | 'birthday'>): string[] {
  const { Name, name, you, me } = speechOf(person.name, person.relation);
  const near = birthday && birthday.daysLeft <= 14 ? [birthday.daysLeft === 0 ? `Chúc mừng sinh nhật ${name}! Chúc ${you} thật nhiều sức khoẻ.` : `Sắp tới sinh nhật ${name} rồi, ${you} thích gì để ${me} chuẩn bị nè?`] : [];
  const daily = me === 'con' ? [`${Name} ơi, bữa nay ăn cơm chưa ạ?`, `${Name} ơi, ở nhà dạo này trời sao, có mưa không ạ?`, `Con gọi hỏi thăm ${name} thôi, mấy bữa nay ${you} ngủ được không ạ?`]
    : me === 'em' ? person.relation === 'work' ? [`${Name} ơi, dạo này công việc sao rồi ạ?`, `Hôm nào rảnh em mời ${you} ly cà phê nha.`, `Em hỏi thăm ${name} chút, bữa giờ khoẻ không ạ?`] : [`${Name} ơi, dạo này nhà mình sao rồi ạ?`, `${Name} ơi, cuối tuần này rảnh không, em ghé chơi nha.`, `Em hỏi thăm ${name} chút, bữa giờ khoẻ không ạ?`]
    : [`${Name} ơi, dạo này sao rồi?`, `${Name} ơi, tuần này rảnh hôm nào, cà phê không?`, `Tự nhiên nhớ ${name}, bữa giờ ổn không?`];
  return [...near, ...daily].map(tail);
}
/** Lời chúc sinh nhật, câu hỏi lại món đồ cho khéo, câu cảm ơn: mỗi loại hai câu để đổi, gửi hay không là do người dùng. */
export function birthdayWishes(name: string, relation: Person['relation']): string[] {
  const { name: call, you, me } = speechOf(name, relation);
  return (me === 'mình' ? [`Chúc mừng sinh nhật ${call}! Tuổi mới thật vui, thật khoẻ nha.`, `Sinh nhật vui vẻ nha ${call}! Mong năm nay nhiều chuyện tốt tới với ${call}.`]
    : [`${upper(me)} chúc mừng sinh nhật ${call}! Chúc ${you} luôn khoẻ và vui ạ.`, `${upper(me)} chúc ${call} sinh nhật thật vui, ăn ngon, ngủ ngon, khoẻ mạnh ạ.`]).map(tail);
}
export function askBacks(borrower: string, itemName: string): string[] {
  const { Name, name, me } = speechOf(borrower), item = lower(itemName);
  return (me === 'mình' ? [`${Name} ơi, ${item} dùng xong chưa? Hôm nào tiện cho mình lấy lại nha.`, `${Name} ơi, cuối tuần này mình cần dùng ${item}, ${name} gửi lại giúp mình nha.`]
    : [`${Name} ơi, ${item} dùng xong chưa ạ? Hôm nào tiện ${me} ghé lấy nha.`, `${Name} ơi, cuối tuần này ${me} cần dùng ${item}, ${me} ghé lấy lại được không ạ?`]).map(tail);
}
export function thankYous(giver: string, giftName: string): string[] {
  const { Name, name, you, me } = speechOf(giver), gift = lower(giftName);
  return (me === 'mình' ? [`${Name} ơi, cảm ơn ${name} vì ${gift} nha, mình thích lắm.`, `${Name} chọn quà khéo ghê, mình cảm ơn nhiều nha.`]
    : [`${Name} ơi, ${me} cảm ơn ${you} vì ${gift} ạ, ${me} thích lắm.`, `${Name} chọn quà khéo ghê, ${me} cảm ơn ${you} nhiều ạ.`]).map(tail);
}
/** Lời báo sau khi ghi một lần: “gọi cho mẹ”, “gặp Hân”. */
export const didText = (kind: ContactLog['kind'], name: string) => `${{ call: 'gọi cho', message: 'nhắn cho', meet: 'gặp', other: 'liên lạc với' }[kind]} ${callName(name)}`;
/** Tên tự điền cho một ngày khi đã chọn người; kỷ niệm và ngày khác thì mỗi nhà mỗi kiểu nên để người dùng đặt. */
export const dateTitle = (kind: ImportantDate['kind'], name: string) => kind === 'birthday' ? `Sinh nhật ${callName(name)}` : kind === 'memorial' ? `Giỗ ${callName(name)}` : '';
const digits = (phone: string) => phone.replace(/[ .-]/g, '');
export const telLink = (phone: string) => `tel:${digits(phone)}`;
/** Mở tin nhắn với chữ soạn sẵn; iPhone và Android nối phần chữ bằng dấu khác nhau. */
export const smsLink = (phone: string, text: string, apple: boolean) => `sms:${digits(phone)}${text ? `${apple ? '&' : '?'}body=${encodeURIComponent(text)}` : ''}`;

// ---------------------------------------------------------------- Đồ cho mượn
const ITEM_WORDS = ([
  ['drill', 'khoan|búa|kìm|cưa|cờ lê|tua vít|vặn vít|bắn vít|ốc vít|đồ nghề'], ['tent', 'lều|cắm trại|võng|túi ngủ'], ['book', 'sách|truyện|giáo trình|vở|tạp chí|tiểu thuyết'],
  ['pot', 'nồi|chảo|xoong|bếp|lò nướng|lò vi sóng|ấm trà|ấm nước|ấm siêu tốc'], ['umbrella', 'dù|cái ô|ô che|áo mưa'], ['charger', 'sạc|cáp|ổ cắm|pin dự phòng'], ['camera', 'máy ảnh|máy quay|camera|ống kính'],
  ['bag', 'vali|va li|túi|balo|ba lô'], ['weights', 'tạ|vợt|thảm tập|bóng đá|bóng rổ|bóng chuyền|quả bóng|trái bóng'],
] as [PeopleArt, string][]).map(([art, words]) => [art, new RegExp(` (?:${words}) `)] as const);
/** Hình của món đồ theo chữ trong tên, so trọn từ; không có chữ nào quen thì là một gói hàng. */
export function itemArt(name: string): PeopleArt { const words = ` ${name.toLocaleLowerCase('vi').replace(/[^\p{L}\p{N}]+/gu, ' ')} `; return ITEM_WORDS.find(([, pattern]) => pattern.test(words))?.[0] ?? 'parcel'; }
export const lentTone = (v: Pick<LentView, 'overdue' | 'dueSoon'>): BentoTone => v.overdue ? 'coral' : v.dueSoon ? 'sun' : 'blue';
export const lentWords = (v: LentView) => units(v.returned ? `Đã trả sau ${v.daysOut} ngày` : v.overdue ? `Quá hẹn ${-v.daysLeft!} ngày` : v.daysLeft === 0 ? 'Hẹn trả hôm nay' : v.daysLeft !== null ? `Còn ${v.daysLeft} ngày` : `Mượn ${v.daysOut} ngày`);
/** Thanh từ ngày cho mượn tới ngày hẹn: `done` là phần đã qua; trễ hẹn thì thanh kéo tới hôm nay và `due` là chỗ của ngày hẹn. */
export function lentSpan(v: LentView, today: string): { done: number; due: number } | null {
  if (!v.data.dueDate) return null;
  const promised = Math.max(1, daysBetween(v.data.borrowedDate, v.data.dueDate)), passed = Math.max(0, daysBetween(v.data.borrowedDate, today)), whole = Math.max(promised, passed);
  return { done: Math.round(passed / whole * 100), due: Math.round(promised / whole * 100) };
}

// ---------------------------------------------------------------- Quà
export const GIFT_STEPS = ['Ý tưởng', 'Đã mua', 'Đã tặng'] as const;
export const giftStep = (status: GiftPlan['status']) => status === 'given' ? 2 : status === 'bought' ? 1 : 0;
export const giftNext = (status: GiftPlan['status']): 'bought' | 'given' | null => status === 'pending' ? 'bought' : status === 'bought' ? 'given' : null;
export const giftWhen = (v: GiftView) => v.data.status === 'given' ? 'Đã tặng' : v.daysLeft === null ? 'Chưa chọn ngày' : v.daysLeft < 0 ? units(`Qua ${-v.daysLeft} ngày`) : leftWords(v.daysLeft);
/** Tên một món quà trong danh sách: “Hân, tân gia”; tên dịp đã có tên người thì thôi, không nhắc hai lần. */
export const giftTitle = ({ recipient, occasion }: Pick<GiftPlan, 'recipient' | 'occasion'>) => occasion.toLocaleLowerCase('vi').includes(recipient.toLocaleLowerCase('vi')) ? occasion : `${recipient}, ${lower(occasion)}`;
/** Số tiền gọn: 185k, 1,1 tr. */
export const brief = (n: number) => n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}\u00a0tr` : n >= 1000 ? `${Math.round(n / 1000).toLocaleString('vi-VN')}k` : `${n}\u00a0đ`;
/** Món quà cho đúng một dịp: cùng ngày, và cùng tên dịp hay cùng người; món chưa chọn ngày mà còn đang chuẩn bị thì so theo tên dịp. */
export const giftFor = ({ date, next }: DateView, gifts: readonly GiftView[]) => gifts.find(({ data }) => data.occasionDate ? data.occasionDate === next && (data.occasion === date.title || !!date.personId && data.personId === date.personId) : data.occasion === date.title && data.status !== 'given') ?? null;
/** Dịp trong 30 ngày tới mà chưa lên món quà nào; ngày giỗ thì không nhắc quà. */
export const datesWithoutGift = (dates: readonly DateView[], gifts: readonly GiftView[]) => dates.filter(d => d.daysLeft <= 30 && d.date.kind !== 'memorial' && !giftFor(d, gifts)).slice(0, 3);

// ---------------------------------------------------------------- Pin xã hội
/** Hình cục pin: theo từng buổi (-2 tới 2) hoặc theo tổng của cả tuần. */
export const batteryOf = (energy: number) => `battery-${Math.max(1, Math.min(5, Math.round(energy) + 3))}` as PeopleArt;
export const weekBattery = (net: number) => batteryOf(net <= -3 ? -2 : net < 0 ? -1 : net === 0 ? 0 : net < 3 ? 1 : 2);
/** Tách câu nhận xét của tuần thành tên và lời giải thích: “Tuần hao pin rõ”, “Thử chừa một khoảng nghỉ cho riêng mình.” */
export function weekWords(text: string) { const at = text.search(/[:.,]/), rest = at < 0 ? '' : text.slice(at + 1).trim(); return { title: at < 0 ? text : text.slice(0, at), note: rest && upper(rest) }; }

// ---------------------------------------------------------------- Tìm, hoàn tác
const plain = (text: string) => text.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').normalize('NFC');
/** Tìm theo chữ, gõ không dấu cũng ra; gõ có dấu thì những chỗ đúng dấu vẫn nằm trong kết quả. */
export function matcher(query: string) { const words = plain(query).split(/\s+/).filter(Boolean); return (...texts: string[]) => { const hay = plain(texts.join(' ')); return words.length > 0 && words.every(word => hay.includes(word)); }; }
/** Việc cần làm để trở về như trước khi đổi: thứ vừa thêm thì xoá, thứ vừa sửa hay xoá thì đặt lại đúng bản cũ. */
export function undoOf(items: readonly LifeItem[], changes: readonly LifeChange[]): LifeChange[] {
  const before = new Map(items.map(item => [item.id, item]));
  return changes.map(change => { const old = before.get(change.id); return old ? { id: old.id, kind: old.kind, day: old.day, data: old.data } : { id: change.id, deleted: true as const }; });
}
/** Ba ngày gần nhất để chọn nhanh: hôm nay, hôm qua, hôm kia gọi theo thứ. */
export const recentDays = (today: string): [string, string][] => [[today, 'Hôm nay'], [addDays(today, -1), 'Hôm qua'], [addDays(today, -2), weekdayOf(addDays(today, -2))]];
