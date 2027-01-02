// Hình 3D, màu và câu chữ của trang Ở ghép: tám điều nên chốt kèm vài cách chọn sẵn, mười hai loại việc nhà, khoản hằng tháng, năm chuyện khó nói.
// Chỉ viết từ những gì người dùng đã ghi; câu nhắn là gợi ý để sửa, app không tự gửi gì cho ai. Cách tính ở lib/shared-home.ts.
// Hình riêng của trang nằm ở public/shared-home-art, mỗi hình hai cỡ: <tên>-v1.webp (560px) và <tên>-s-v1.webp (192px, viền trắng, cho ô nhỏ).
import { callName, dayMonth, dayWords, letterOf, lower, units, upper, weekdayOf, type BentoTone } from './bento-look.ts';
import { dayDiff, shiftDay } from './habits.ts';
import type { HouseTopic, HouseTurn } from './life-spaces.ts';
import { isMe, seatOf, turnAhead, type BillView, type GuestView, type House, type RuleView, type TurnSlot, type TurnView } from './shared-home.ts';

export { callName, dayMonth, letterOf, lower, units, upper };
export const HOME_ART = ['basket', 'bin', 'broom', 'bucket', 'chat', 'dishes', 'door', 'guest', 'jug', 'lock', 'router', 'shower', 'slippers-1', 'slippers-2', 'slippers-3', 'slippers-4', 'slippers-5', 'slippers-6', 'speaker', 'suitcase'] as const;
/** Hình đã có sẵn ở trang khác thì dùng lại, không chép thêm tệp. */
const SHARED = {
  sleep: ['habit-art/sleep', 480], spray: ['habit-art/clean', 480], plant: ['habit-art/plant', 480], cook: ['habit-art/cook', 480], bag: ['habit-art/shopping', 480], pot: ['people-art/pot', 560],
  bill: ['progress-art/bill', 640], bulb: ['progress-art/idea', 640], fridge: ['progress-art/fridge', 640], house: ['progress-art/house', 640], savings: ['progress-art/savings', 640], promise: ['progress-art/promise', 640],
} as const;
export type HomeArt = typeof HOME_ART[number] | keyof typeof SHARED;
export const SHARED_HOME_ART = Object.keys(SHARED) as (keyof typeof SHARED)[];
export function homeArt(art: HomeArt): { large: string; small: string; width: number } {
  const [path, width] = SHARED[art as keyof typeof SHARED] ?? [`shared-home-art/${art}`, 560];
  return { large: `/${path}-v1.webp`, small: `/${path}-s-v1.webp`, width };
}
/** Hàng dép trước cửa, dùng lúc nhà chưa có ai. */
export const SLIPPERS_ROW = { src: '/shared-home-art/slippers-row-v1.webp', width: 960, height: 408 } as const;
export type Look = { art: HomeArt; tone: BentoTone };

// ---------------------------------------------------------------- Người ở cùng
const SEATS: readonly Look[] = [{ art: 'slippers-1', tone: 'violet' }, { art: 'slippers-2', tone: 'coral' }, { art: 'slippers-3', tone: 'blue' }, { art: 'slippers-4', tone: 'sun' }, { art: 'slippers-5', tone: 'green' }, { art: 'slippers-6', tone: 'pink' }];
/** Mỗi người một đôi dép, một màu, theo thứ tự vào nhà. */
export const seatLook = (seat: number): Look => SEATS[seat % SEATS.length]!;
export const personLook = (house: House, name: string): Look => seatLook(seatOf(house, name) ?? 0);
/** Gọi tên ở đầu câu và ở giữa câu; chính mình thì gọi là bạn. */
export const called = (house: House, name: string) => isMe(house, name) ? 'Bạn' : name;
export const calledLow = (house: House, name: string) => isMe(house, name) ? 'bạn' : callName(name);

// ---------------------------------------------------------------- Ngày giờ
const tied = (text: string) => text.replace(/(Thứ|Chủ) (\p{L}+)/u, '$1\u00a0$2');
/** Hẹn còn bao lâu: trễ thì nói trễ, hôm nay mà đã sang chiều tối thì gọi là tối nay. */
export const whenWords = (daysLeft: number, day: string, hour: number) => daysLeft < 0 ? units(`Trễ ${-daysLeft} ngày`) : daysLeft === 0 ? hour >= 17 ? 'Tối nay' : 'Hôm nay' : daysLeft === 1 ? 'Ngày mai' : daysLeft < 7 ? tied(weekdayOf(day)) : `${tied(weekdayOf(day))} ${dayMonth(day)}`;
export const leftWords = (daysLeft: number) => daysLeft < 0 ? units(`Trễ ${-daysLeft} ngày`) : daysLeft === 0 ? 'Hôm nay' : daysLeft === 1 ? 'Ngày mai' : `Còn\u00a0${daysLeft}\u00a0ngày`;
export const shortDay = (day: string) => { const at = new Date(`${day}T12:00:00Z`).getUTCDay(); return at ? `T${at + 1}` : 'CN'; };
export const spanWords = (minutes: number) => [Math.floor(minutes / 60) && `${Math.floor(minutes / 60)}\u00a0giờ`, minutes % 60 && `${minutes % 60}\u00a0phút`].filter(Boolean).join(' ') || 'vài\u00a0giây';
const QUIET_END = 6 * 60;
/** Giờ yên lặng kéo tới 6 giờ sáng: đang trong giờ thì còn bao lâu nữa hết, chưa tới thì còn bao lâu nữa bắt đầu. */
export function quietNow(value: string, minutes: number): { inside: boolean; left: number } | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const from = (Number(match[1]) * 60 + Number(match[2])) % 1440, inside = from > QUIET_END ? minutes >= from || minutes < QUIET_END : minutes >= from && minutes < QUIET_END;
  return { inside, left: ((inside ? QUIET_END : from) - minutes + 1440) % 1440 };
}

// ---------------------------------------------------------------- Quy ước
type Topic = Look & { title: string; /** Câu hỏi để cả nhà bàn. */ ask: string; options: readonly (readonly [string, string])[]; /** Câu ngắn trên thẻ. */ say: (value: string) => string; /** Câu đầy đủ để gửi cả nhà. */ line: (value: string) => string; talk?: TalkId };
const one = (words: Record<string, string>) => (value: string) => words[value] ?? '';
export const TOPICS: Record<HouseTopic, Topic> = {
  quiet: { title: 'Giờ yên lặng', art: 'sleep', tone: 'violet', ask: 'Mấy giờ thì nhỏ tiếng?', options: [['22:00', '22:00'], ['22:30', '22:30'], ['23:00', '23:00'], ['24:00', '24:00']], say: v => `Sau ${v}, nói\u00a0nhỏ`, line: v => `Sau ${v}, nói nhỏ và đeo tai nghe`, talk: 'noise' },
  kitchen: { title: 'Bếp chung', art: 'pot', tone: 'sun', ask: 'Ăn xong thì rửa lúc nào?', options: [['now', 'Rửa ngay'], ['day', 'Trong ngày'], ['morning', 'Sáng hôm sau']], say: one({ now: 'Ăn xong, rửa\u00a0ngay', day: 'Ăn xong, rửa trong\u00a0ngày', morning: 'Ăn xong, rửa trước\u00a0sáng' }), line: one({ now: 'Nấu xong, rửa và lau bếp ngay', day: 'Nấu xong, rửa và lau bếp trong ngày', morning: 'Nấu xong, rửa và lau bếp trước sáng hôm sau' }), talk: 'dishes' },
  bills: { title: 'Tiền chung', art: 'bill', tone: 'green', ask: 'Góp tiền nhà trước ngày mấy?', options: [['1', 'Ngày 1'], ['3', 'Ngày 3'], ['5', 'Ngày 5'], ['10', 'Ngày 10']], say: v => `Tiền nhà góp trước ngày\u00a0${v}`, line: v => `Góp tiền nhà trước ngày ${v} mỗi tháng`, talk: 'power' },
  guests: { title: 'Khách ghé', art: 'door', tone: 'pink', ask: 'Có khách thì báo trước bao lâu?', options: [['hour', 'Một tiếng'], ['day', 'Một ngày'], ['three', 'Ba ngày']], say: one({ hour: 'Có khách, báo trước một\u00a0tiếng', day: 'Có khách, báo trước một\u00a0ngày', three: 'Có khách, báo trước ba\u00a0ngày' }), line: one({ hour: 'Có khách thì báo trước một tiếng, ngủ lại tối đa 3 đêm một tháng', day: 'Có khách thì báo trước một ngày, ngủ lại tối đa 3 đêm một tháng', three: 'Có khách thì báo trước ba ngày, ngủ lại tối đa 3 đêm một tháng' }), talk: 'guests' },
  bath: { title: 'Phòng tắm buổi sáng', art: 'shower', tone: 'blue', ask: 'Sáng mỗi người dùng bao lâu?', options: [['15', '15 phút'], ['20', '20 phút'], ['30', '30 phút']], say: v => `Sáng, mỗi người ${v}\u00a0phút trong phòng\u00a0tắm`, line: v => `Sáng đi làm, mỗi người dùng phòng tắm ${v} phút` },
  shared: { title: 'Đồ dùng chung', art: 'basket', tone: 'coral', ask: 'Giấy, nước rửa chén mua sao?', options: [['fund', 'Góp quỹ 100k'], ['turn', 'Mua xoay vòng'], ['own', 'Ai dùng nấy mua']], say: one({ fund: 'Đồ chung, mỗi tháng góp\u00a0100k', turn: 'Đồ chung, mỗi tháng một\u00a0người\u00a0mua', own: 'Đồ chung, ai dùng nấy\u00a0mua' }), line: one({ fund: 'Đồ dùng chung: mỗi người góp 100k một tháng', turn: 'Đồ dùng chung: mỗi tháng một người mua', own: 'Đồ dùng chung: ai dùng nấy mua' }) },
  own: { title: 'Đồ riêng', art: 'lock', tone: 'lilac', ask: 'Muốn dùng đồ của nhau thì sao?', options: [['ask', 'Hỏi trước'], ['label', 'Dán tên từng kệ'], ['never', 'Không dùng']], say: one({ ask: 'Đồ của ai, hỏi trước khi\u00a0dùng', label: 'Kệ của ai, dán tên người\u00a0đó', never: 'Không dùng đồ của\u00a0nhau' }), line: one({ ask: 'Đồ của ai thì hỏi người đó trước khi dùng', label: 'Kệ của ai dán tên người đó', never: 'Không dùng đồ cá nhân của nhau' }), talk: 'things' },
  leave: { title: 'Khi muốn dọn đi', art: 'suitcase', tone: 'yellow', ask: 'Muốn dọn đi thì báo trước bao lâu?', options: [['30', '30 ngày'], ['45', '45 ngày'], ['60', '60 ngày']], say: v => `Muốn dọn đi, báo trước ${v}\u00a0ngày`, line: v => `Muốn dọn đi thì báo trước ${v} ngày` },
};
const topicOf = (rule: RuleView) => rule.topic === 'custom' ? null : TOPICS[rule.topic];
const dotted = (text: string) => `${text.replace(/[\s.]+$/, '')}.`;
export const ruleLook = (rule: RuleView): Look => topicOf(rule) ?? { art: 'promise', tone: 'mint' };
export const ruleTitle = (rule: RuleView) => topicOf(rule)?.title ?? rule.title;
/** Câu ngắn, chữ lớn trên thẻ; tự viết thì dùng đúng câu đã viết. */
export const ruleSay = (rule: RuleView) => dotted(units(rule.text || topicOf(rule)?.say(rule.value) || ruleTitle(rule)));
/** Câu đầy đủ, dùng trong bảng và trong tấm gửi cả nhà. */
export const ruleLine = (rule: Pick<RuleView, 'topic' | 'value' | 'text' | 'title'>) => rule.text || (rule.topic === 'custom' ? rule.title : TOPICS[rule.topic].line(rule.value));
/** Chữ để chép vào nhóm chat. */
export const houseText = (rules: readonly RuleView[]) => ['Nhà mình chốt:', ...rules.filter(rule => rule.agreed).map(rule => `- ${ruleLine(rule)}`)].join('\n');

// ---------------------------------------------------------------- Việc nhà
type Chore = Look & { /** Tên ô chọn hình. */ name: string; /** Dòng nhỏ trên thẻ việc. */ place: string; words: string };
export const CHORES: Record<HouseTurn['art'], Chore> = {
  bin: { art: 'bin', tone: 'green', name: 'Rác', place: 'Ngoài cửa', words: 'rác' },
  basket: { art: 'basket', tone: 'violet', name: 'Đồ chung', place: 'Đồ dùng chung', words: 'đồ dùng chung|đồ chung|giấy vệ sinh|nước rửa|nước lau|xà phòng|bột giặt' },
  dishes: { art: 'dishes', tone: 'pink', name: 'Chén', place: 'Bồn rửa', words: 'chén|bát|đĩa|dĩa|bồn rửa' },
  bucket: { art: 'bucket', tone: 'blue', name: 'Nhà tắm', place: 'Nhà tắm', words: 'nhà tắm|phòng tắm|nhà vệ sinh|toilet|bồn cầu' },
  fridge: { art: 'fridge', tone: 'yellow', name: 'Tủ lạnh', place: 'Tủ lạnh', words: 'tủ lạnh' },
  spray: { art: 'spray', tone: 'sun', name: 'Bếp', place: 'Bếp', words: 'lau bếp|dọn bếp|bếp|bàn ăn|kính|cửa sổ' },
  jug: { art: 'jug', tone: 'lilac', name: 'Nước uống', place: 'Nước uống', words: 'bình nước|nước uống|đổi nước|thay nước' },
  plant: { art: 'plant', tone: 'coral', name: 'Cây', place: 'Cây xanh', words: 'cây|tưới|hoa' },
  broom: { art: 'broom', tone: 'coral', name: 'Sàn', place: 'Phòng khách', words: 'quét|lau nhà|lau sàn|sàn|hút bụi|cầu thang|ban công|phòng khách' },
  cook: { art: 'cook', tone: 'sun', name: 'Nấu ăn', place: 'Nấu ăn', words: 'nấu|cơm' },
  bag: { art: 'bag', tone: 'blue', name: 'Đi chợ', place: 'Đi chợ', words: 'chợ|siêu thị|mua' },
  house: { art: 'house', tone: 'violet', name: 'Việc khác', place: 'Cả nhà', words: '' },
};
/** Thứ tự các ô chọn hình trong biểu mẫu. */
export const CHORE_ORDER = ['bin', 'dishes', 'spray', 'bucket', 'broom', 'basket', 'jug', 'fridge', 'plant', 'cook', 'bag', 'house'] as const satisfies readonly HouseTurn['art'][];
const wordy = (text: string) => ` ${text.toLocaleLowerCase('vi').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `, said = (text: string, words: string) => words !== '' && new RegExp(` (?:${words}) `).test(wordy(text));
/** Đoán hình theo tên việc, so trọn từ; không có chữ nào quen thì là việc chung của cả nhà. */
export const choreArt = (title: string) => (Object.keys(CHORES) as HouseTurn['art'][]).find(art => said(title, CHORES[art].words)) ?? 'house';
export const REPEATS = [['daily', 'Mỗi ngày'], ['weekly', 'Mỗi tuần'], ['monthly', 'Mỗi tháng']] as const satisfies readonly (readonly [HouseTurn['repeat'], string])[];
export const repeatName = (repeat: HouseTurn['repeat']) => REPEATS.find(([key]) => key === repeat)![1];
export const turnWhen = (view: TurnView, hour: number) => whenWords(view.daysLeft, view.turn.due, hour);
/** “Tối nay bạn đổ rác”, “Trễ 2 ngày, Khoa cọ nhà tắm”. */
export const turnSay = (view: TurnView, house: House, hour: number) => `${turnWhen(view, hour)}${view.daysLeft < 0 ? ',' : ''} ${calledLow(house, view.who)} ${lower(view.turn.title)}`;
export const nextSay = (view: TurnView, house: House, today: string) => `${view.turn.repeat === 'daily' ? 'Mai' : 'Lượt sau'} ${view.people.length > 1 ? '' : 'lại '}tới ${calledLow(house, turnAhead(view, 1, today).who)}`;
// Bảng phân công: chữ cho chỗ hẹp và câu cho từng ngày.
const SHORT_CHORES: Record<string, string> = { 'cọ nhà tắm': 'Nhà tắm', 'quét và lau nhà': 'Quét nhà', 'mua đồ dùng chung': 'Mua đồ' };
/** Tên đặt dưới hình: việc có sẵn thì gọi ngắn, việc tự đặt tên thì giữ nguyên. */
export const shortChore = (title: string) => SHORT_CHORES[title.trim().toLocaleLowerCase('vi')] ?? title;
/** Tên dài thì gọi bằng chữ cuối, cũng là chữ cho ra chữ cái đại diện. */
export const shortName = (name: string) => name.length > 10 ? upper(name.trim().split(/\s+/).at(-1)!) : name;
/** Việc ngắn như “đổ rác” thì không để rớt dòng giữa chừng. */
const whole = (text: string) => text.length < 15 ? text.replace(/ /g, '\u00a0') : text;
const joined = (slots: readonly TurnSlot[]) => { const words = slots.map(slot => whole(lower(slot.title))); return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} và ${words.at(-1)}`; };
export const weekWords = (shift: number) => shift === 0 ? 'Tuần này' : shift === -1 ? 'Tuần trước' : shift === 1 ? 'Tuần sau' : shift < 0 ? units(`${-shift} tuần trước`) : units(`${shift} tuần nữa`);
/** Một chấm trong bảng, đọc thành câu: “Thứ Tư 30/12, Khoa quét và lau nhà, đã làm”. */
export const slotSay = (house: House, { day, who, title, done, late }: TurnSlot, today: string) => `${dayWords(day, today)}, ${calledLow(house, who)} ${lower(title)}${done ? ', đã làm' : late ? ', đang trễ' : ''}`;
/** Một ngày của một người: “Hân đã đổ rác và cọ nhà tắm”, “Tới lượt Hân lau bếp”. */
export function daySay(house: House, name: string, slots: readonly TurnSlot[]) {
  const did = slots.filter(slot => slot.done), ahead = slots.filter(slot => !slot.done);
  if (!slots.length) return `${called(house, name)} không có việc`;
  return did.length ? `${called(house, name)} đã ${joined(did)}${ahead.length ? `, còn ${joined(ahead)}` : ''}` : `Tới lượt ${calledLow(house, name)} ${joined(ahead)}`;
}
/** “Thứ Ba đổ rác”, “Tối nay đổ rác và lau bếp”. */
export const aheadSay = (slots: readonly TurnSlot[], today: string, hour: number) => `${whenWords(dayDiff(today, slots[0]!.day), slots[0]!.day, hour)} ${joined(slots)}`;
/** Việc nhà nào cũng có, chạm là điền sẵn. */
export const CHORE_STARTS = [['Đổ rác', 'bin', 'daily'], ['Rửa chén', 'dishes', 'daily'], ['Lau bếp', 'spray', 'weekly'], ['Cọ nhà tắm', 'bucket', 'weekly'], ['Quét và lau nhà', 'broom', 'weekly']] as const satisfies readonly (readonly [string, HouseTurn['art'], HouseTurn['repeat']])[];

// ---------------------------------------------------------------- Tiền chung
const MONEY: readonly (readonly [string, Look])[] = [
  ['tiền nhà|tiền phòng|tiền trọ|thuê nhà|thuê phòng', { art: 'house', tone: 'violet' }], ['điện', { art: 'bulb', tone: 'sun' }], ['internet|mạng|wifi|wi fi', { art: 'router', tone: 'blue' }],
  ['giấy|xà phòng|nước rửa|nước lau|rửa chén|bột giặt|đồ dùng|đồ lau|lau bếp|bao rác|túi rác', { art: 'basket', tone: 'coral' }], ['rác', { art: 'bin', tone: 'green' }], ['nước', { art: 'jug', tone: 'green' }], ['gas|nồi|chảo|bếp', { art: 'pot', tone: 'sun' }],
  ['chợ|siêu thị|gạo|rau|thịt|trứng|ăn|nấu|dầu', { art: 'bag', tone: 'pink' }], ['quỹ|góp', { art: 'savings', tone: 'green' }], ['dọn|vệ sinh', { art: 'spray', tone: 'sun' }],
];
/** Hình của một khoản theo chữ trong tên. */
export const moneyLook = (title: string): Look => MONEY.find(([words]) => said(title, words))?.[1] ?? { art: 'bill', tone: 'coral' };
/** Khoản hằng tháng hay gặp, ngày gợi ý để sửa. */
export const BILL_STARTS = [['Tiền nhà', 5], ['Tiền điện', 10], ['Tiền nước', 15], ['Internet', 12]] as const;
/** Số tiền gọn: 160k, 1,52 tr. */
export const short = (n: number) => n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}\u00a0tr` : n >= 1000 ? `${Math.round(n / 1000).toLocaleString('vi-VN')}k` : `${Math.round(n)}\u00a0đ`;
export type Owed = { from: string; to: string; amount: number };
export const owedSay = (house: House, { from, to }: Pick<Owed, 'from' | 'to'>) => `${called(house, from)} chuyển ${calledLow(house, to)}`;

// ---------------------------------------------------------------- Câu nhắn soạn sẵn
const tail = (text: string) => units(text).replace(/ (nha|nhé|giúp với|ạ)([.!?])/g, '\u00a0$1$2');
/** Người viết luôn là mình, nên tên mình trong câu nhắn đổi thành “mình”. */
const mine = (house: House, name: string) => isMe(house, name) ? 'mình' : callName(name);
export const turnNote = (view: TurnView, hour: number) => tail(`${view.who} ơi, ${view.daysLeft < -1 ? 'mấy bữa nay' : view.daysLeft < 0 ? 'từ hôm qua' : lower(turnWhen(view, hour))} tới lượt ${callName(view.who)} ${lower(view.turn.title)} nha. Bận thì nhắn mình đổi lượt.`);
export const owedNote = (house: House, { from, to, amount }: Owed) => tail(isMe(house, from) ? `${to} ơi, cộng mấy khoản chung thì mình còn gửi ${callName(to)} ${short(amount)}, tối nay mình chuyển nha.` : `${from} ơi, cộng mấy khoản chung thì ${callName(from)} chuyển ${mine(house, to)} ${short(amount)} là đủ nha. Khoản nào chưa rõ thì mình gửi lại danh sách.`);
/** Nhắn trước lượt kế của một người; cùng ngày có mấy việc thì nói hết trong một câu. */
export const aheadNote = (slots: readonly TurnSlot[], today: string, hour: number) => { const { who, day, late } = slots[0]!; return tail(`${who} ơi, ${late ? 'mấy bữa nay' : lower(whenWords(dayDiff(today, day), day, hour))} tới lượt ${callName(who)} ${joined(slots)} nha. Bận thì nhắn mình đổi lượt.`); };
/** Hạn của một khoản, nói cho đúng ngày; sát hạn hay trễ thì nhờ chuyển ngay trong hôm nay. */
const dueSay = ({ due, daysLeft }: Pick<BillView, 'due' | 'daysLeft'>) => daysLeft < 0 ? `trễ hạn ${-daysLeft} ngày rồi` : daysLeft === 0 ? 'hôm nay tới hạn' : daysLeft === 1 ? 'mai tới hạn' : `hạn ngày ${dayMonth(due)}`;
export const billNote = (view: BillView, house: House) => tail(`Nhắc nhẹ nè, ${lower(view.bill.title)} ${dueSay(view)}, mỗi người ${short(view.each)}. Cả nhà chuyển cho ${mine(house, view.bill.payer)} ${view.daysLeft > 1 ? 'trước hạn một ngày' : 'trong hôm nay'} nha.`);
/** Khách ở tới bao giờ: tên ngày khách về, hoặc hôm nay. Chỉ dùng khi khách đã tới. */
const leaves = ({ day, guest, daysLeft }: Pick<GuestView, 'day' | 'guest' | 'daysLeft'>) => daysLeft + guest.nights <= 0 ? null : dayMonth(shiftDay(day, guest.nights));
/** Báo khách sắp ghé, hoặc khách đang ở lại. Tên khách đã có tên chủ nhà (“Mẹ Vy”) thì khỏi nhắc lại là của ai. */
export function guestNote(view: Pick<GuestView, 'day' | 'guest' | 'daysLeft'>, house: House, hour: number) {
  const { day, guest, daysLeft } = view, out = leaves(view), who = `${callName(guest.name)}${isMe(house, guest.host) || wordy(guest.name).includes(wordy(guest.host)) ? '' : ` của ${callName(guest.host)}`}`;
  if (daysLeft < 0) return tail(`${upper(who)} đang ở nhà mình, ${out ? `tới ${out} thì về` : 'hôm nay về'} nha. Ai thấy bất tiện gì thì nhắn mình liền.`);
  return tail(`${whenWords(daysLeft, day, hour)} ${who} ghé nhà mình${guest.nights ? `, ở lại ${guest.nights} đêm` : ', về trong ngày'} nha. Ai bận gì${daysLeft ? ' hôm đó' : ''} thì nhắn lại giúp mình.`);
}
export const guestStay = (view: Pick<GuestView, 'day' | 'guest' | 'daysLeft'>) => view.daysLeft < 0 ? leaves(view) ? `Ở tới ${leaves(view)}` : 'Hôm nay về' : view.guest.nights ? units(`Ở lại ${view.guest.nights} đêm`) : 'Về trong ngày';

export type TalkId = 'dishes' | 'noise' | 'power' | 'guests' | 'things';
export type Talk = Look & { id: TalkId; title: string; lines: readonly [string, string, string] };
export const TALK_STEPS = ['Lần đầu', 'Vài ngày sau, chưa đổi', 'Lần thứ ba, hẹn ngồi lại'] as const;
export const TALK_TONES: readonly BentoTone[] = ['green', 'sun', 'coral'];
/** Năm chuyện hay vướng, mỗi chuyện ba mức, cùng lời với bài “Nhắc bạn cùng phòng mà không căng” trong Khám phá. Đã ghi tiền điện hằng tháng thì điền đúng số của nhà. */
export function talks(bills: readonly BillView[], house: House): Talk[] {
  const power = bills.find(view => said(view.bill.title, 'điện')), payer = power ? mine(house, power.bill.payer) : 'mình', each = power ? short(power.each) : '';
  return ([
    { id: 'dishes', title: 'Chén dơ', art: 'dishes', tone: 'blue', lines: ['Bồn rửa đang hơi ngộp nè. Tối nay ai ăn sau rửa giúp một lượt nha, mai tới lượt mình.', 'Chén để qua đêm là sáng mình không nấu được. Từ giờ ai ăn xong rửa luôn trong tối đó nhé.', 'Chuyện chén dơ mình nhắc vài lần mà chưa đổi. Tối nay 8 giờ cả nhà ngồi 10 phút chốt lại lịch rửa nha.'] },
    { id: 'noise', title: 'Ồn ban đêm', art: 'speaker', tone: 'violet', lines: ['Mai mình dậy 6 giờ, sau 11 giờ bạn đeo tai nghe giúp mình nha. Cảm ơn nhiều!', 'Sau 11 giờ mình cần ngủ. Bạn đeo tai nghe hoặc ra ngoài gọi điện giúp mình nhé.', 'Tuần này mình mất ngủ ba đêm vì tiếng ồn. Mình muốn chốt giờ yên lặng từ 11 giờ tới 6 giờ, bạn thấy được không?'] },
    { id: 'power', title: 'Trễ tiền điện', art: 'bulb', tone: 'sun', lines: power
      ? [`Điện tháng này ${short(power.bill.amount)}, mỗi người ${each} nha. ${upper(dueSay(power))}, bạn chuyển ${payer} ${power.daysLeft > 1 ? 'trước một ngày' : 'trong hôm nay'} giúp với.`, `${power.daysLeft < 0 ? 'Tiền điện trễ hạn rồi' : 'Sắp tới hạn đóng điện'}, ${payer} còn thiếu phần của bạn ${each}. Bạn chuyển ${payer === 'mình' ? '' : `${payer} `}trong tối nay nhé.`, `Ba tháng liền ${payer} ứng trước tiền điện. Từ tháng sau mình lập quỹ chung, mỗi người góp 300k đầu tháng, dư thì chuyển qua tháng kế nha.`]
      : ['Có hoá đơn điện tháng này rồi, mình gửi ảnh vào nhóm nha. Bạn chuyển mình trước hạn một ngày giúp với.', 'Sắp tới hạn đóng điện, mình còn thiếu phần của bạn. Bạn chuyển trong tối nay nhé.', 'Ba tháng liền mình ứng trước tiền điện. Từ tháng sau mình lập quỹ chung, mỗi người góp 300k đầu tháng, dư thì chuyển qua tháng kế nha.'] },
    { id: 'guests', title: 'Dẫn bạn về', art: 'guest', tone: 'pink', lines: ['Có ai ghé chơi thì bạn nhắn mình trước một tiếng nha, để mình còn dọn góc của mình.', 'Có người ngủ lại thì mình cần biết trước một ngày. Bạn nhắn vào nhóm giúp mình nhé.', 'Tháng này có người ngủ lại bảy đêm, mình thấy không thoải mái. Mình chốt tối đa mấy đêm một tháng đi, bạn thấy sao?'] },
    { id: 'things', title: 'Dùng đồ của mình', art: 'lock', tone: 'lilac', lines: ['Chai dầu gội của mình dạo này hết nhanh ghê. Hay mình mua chung một chai lớn?', 'Đồ trên kệ của mình, bạn hỏi trước khi dùng giúp mình nhé.', 'Mình nhắc chuyện dùng đồ rồi mà vẫn vậy. Từ nay mình dán tên từng kệ, đồ dùng chung để riêng một giỏ nha.'] },
  ] satisfies Talk[]).map(talk => ({ ...talk, lines: talk.lines.map(tail) as unknown as Talk['lines'] }));
}
