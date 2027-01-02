// Phần suy nghĩ của trang Hôm nay. Theo Giờ sinh hoạt tính xem người dùng đang ở khoảng nào của ngày, chọn những điều hay phân vân lúc đó,
// xếp gợi ý hợp lên trước, rồi nói lý do bằng giờ thật của chính họ. Thiếu giờ nào thì nói câu trung tính, không đoán.
// Chỉ tính toán: không ghi, không nhắc, không thêm việc.
import { TODAY_PICKS, type PickMoment, type TodayPick } from '../content/today-picks.ts';
import { PICK_LISTS, QUESTION_TEXT, TODAY_PLAN, type PickDay, type PickPhase, type PickSlot, type QuestionId, type QuestionRow } from '../content/today-questions.ts';
import { CITY_PLACES, TODAY_PLACES, type PlaceCity } from '../content/today-places.ts';
import { RHYTHM_PHASES, rhythmContext } from './day-rhythm.mjs';
import { WEATHER_CITIES } from './widget-weather.mjs';
import { lunarToSolar, solarToLunar } from './lunar.ts';
import type { DayRhythm, RhythmContext } from './day-rhythm-types';

export type { PickDay, PickPhase, PickSlot, QuestionId } from '../content/today-questions.ts';
export type { TodayPick } from '../content/today-picks.ts';
export type { PlaceCity } from '../content/today-places.ts';

const PICKS = new Map<string, TodayPick>([...TODAY_PICKS, ...TODAY_PLACES].map(pick => [pick.id, pick]));
export const findPick = (id: string): TodayPick | undefined => PICKS.get(id);
export const pickArt = (pick: TodayPick) => pick.art ?? pick.id;
export const placeCity = (id: string): PlaceCity => Object.hasOwn(CITY_PLACES, id) ? id as PlaceCity : 'can-tho';

/* ---------------------------------------------------------------- giờ giấc */
const toMinute = (time: string) => time ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) : null;
const wrap = (minute: number) => (minute % 1440 + 1440) % 1440;
const span = (from: number, to: number) => wrap(to - from);
export const clockText = (minute: number) => `${Math.floor(wrap(minute) / 60)}:${String(wrap(minute) % 60).padStart(2, '0')}`;
/** Đúng từng phút: “50 phút”, “1 tiếng rưỡi”. */
export const exactly = (minutes: number) => { const h = Math.floor(minutes / 60), m = minutes % 60; return minutes < 60 ? `${minutes} phút` : m === 0 ? `${h} tiếng` : m === 30 ? `${h} tiếng rưỡi` : `${h} tiếng ${m} phút`; };
/** Nói áng chừng: “gần 3 tiếng”, “hơn 2 tiếng”. */
export const roughly = (minutes: number) => { const h = minutes / 60, rest = h % 1; return minutes < 58 ? `${Math.max(5, Math.round(minutes / 5) * 5)} phút` : Math.abs(h - Math.round(h)) < .06 ? `${Math.round(h)} tiếng` : rest > .7 ? `gần ${Math.ceil(h)} tiếng` : rest > .4 ? `khoảng ${Math.floor(h)} tiếng rưỡi` : `hơn ${Math.floor(h)} tiếng`; };
const five = (minutes: number) => Math.round(minutes / 5) * 5;
/** Chữ ngắn cuối câu hỏi đứng liền chữ trước, không rớt một mình xuống dòng. */
export const hold = (text: string) => text.replace(/ (gì|đâu|đây|nào|sao|ai)(?=[ ?,.]|$)/g, '\u00a0$1');

/* ---------------------------------------------------------------- đang ở khoảng nào của ngày */
export type PickClock = {
  /** Ngày và phút theo giờ Việt Nam; `weekday` tính từ Chủ nhật là 0. */
  day: string; weekday: number; minute: number;
  slot: PickSlot; phase: PickPhase; plan: PickDay;
  /** false khi người dùng đang xem thử khung khác: lúc đó chỉ nói giờ cố định, không nói “còn … phút”. */
  live: boolean;
  /** Chưa chọn lịch, hoặc lịch linh hoạt: dùng bảng ngày thường nhưng không nhắc chuyện đi làm, đi học. */
  plain: boolean;
  /** Hôm nay nghỉ theo lịch người dùng chọn, hay chỉ vì là cuối tuần. */
  rest: 'chosen' | 'weekend' | null;
  wake: number | null; start: number | null; end: number | null; sleep: number | null; commute: number;
};
const SLOTS: readonly PickSlot[] = ['overnight', 'early', 'morning', 'noon', 'afternoon', 'homeward', 'evening', 'winddown'];
export const isPickSlot = (value: unknown): value is PickSlot => SLOTS.includes(value as PickSlot);
const weekdayOf = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();
export const shiftDay = (day: string, by: number) => new Date(Date.parse(`${day}T12:00:00Z`) + by * 86400000).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000);

/** Ca đêm: khung giờ tính từ giờ vào ca, hết ca, giờ dậy chứ không theo đồng hồ. */
function nightSlot(minute: number, start: number, end: number, wake: number | null): PickSlot {
  const length = span(start, end), since = span(start, minute);
  if (since < length) return length - since <= 60 ? 'early' : since < Math.min(180, length / 2) ? 'winddown' : 'overnight';
  const after = span(end, minute), rises = wake ?? wrap(end + 480), nap = span(end, rises);
  if (after < Math.min(120, nap)) return 'morning';
  if (after < nap) return 'noon';
  const left = span(minute, start);
  return left <= 180 ? 'evening' : span(rises, minute) < 180 || left > 300 ? 'afternoon' : 'homeward';
}

export function pickClock(at: number, rhythm: DayRhythm, preview: string | null = null): PickClock {
  const context = rhythmContext(at, rhythm, preview) as RhythmContext, s = rhythm.settings, day = context.day, minute = context.minute, weekday = weekdayOf(day);
  const wake = toMinute(s.wakeAt), start = toMinute(s.startAt), end = toMinute(s.endAt), sleep = toMinute(s.sleepAt), commute = s.commuteMinutes;
  const live = !isPickSlot(preview), listed = s.days.length > 0, weekend = weekday === 0 || weekday === 6;
  const times = { wake, start, end, sleep, commute }, base = { day, weekday, minute, live, ...times };
  const onShift = (w: number) => !listed || s.days.includes(w);
  const bySlot = (slot: PickSlot, plan: PickDay, plain: boolean, rest: PickClock['rest']): PickClock => ({ ...base, slot, plan, plain, rest, phase: (TODAY_PLAN[`${plan}.${slot}`] ?? TODAY_PLAN[`work.${slot}`]!).phase });
  if (s.mode === 'night') {
    // Từ nửa đêm tới lúc ngủ dậy vẫn tính là ngày hôm trước.
    const morningAfter = minute < (wake ?? (end === null ? 720 : Math.min(1439, end + 480)));
    if (onShift(morningAfter && (start === null || end === null || start > end) ? (weekday + 6) % 7 : weekday))
      return bySlot(isPickSlot(preview) ? preview : start !== null && end !== null ? nightSlot(minute, start, end, wake) : context.clockPhase as PickSlot, 'night', false, null);
  }
  const slot: PickSlot = isPickSlot(preview) ? preview : isPickSlot(context.phase) ? context.phase : context.clockPhase as PickSlot;
  // Đã trả lời “Đang làm ca” lúc nửa đêm thì gợi ý theo ca đêm cho khoảng đó.
  if (live && context.phase === 'nightshift') return { ...bySlot('overnight', 'night', false, null), start: null, end: null };
  const busy = s.mode === 'student' ? 'school' as const : 'work' as const, hasPlan = s.mode === 'worker' || s.mode === 'student' || s.mode === 'general' && (start !== null || end !== null);
  if (s.mode === 'flexible') return bySlot(slot, 'work', true, null);
  if (!hasPlan && s.mode !== 'night') return weekend ? bySlot(slot, 'off', false, 'weekend') : bySlot(slot, 'work', true, null);
  const works = s.mode !== 'night' && (listed ? s.days.includes(weekday) : !weekend);
  return works ? bySlot(slot, busy, false, null) : bySlot(slot, 'off', false, listed ? 'chosen' : 'weekend');
}

/** Còn bao nhiêu phút nữa phải rời nhà; đã tới giờ hoặc không có lịch thì null. */
export function minutesToLeave(clock: PickClock) {
  if (clock.start === null || clock.plan === 'off' || clock.plan === 'night' || clock.plain || !clock.live) return null;
  const left = clock.start - clock.commute - clock.minute;
  return left > 0 && left <= 240 ? left : null;
}

/* ---------------------------------------------------------------- trời, Tết, mặt trời lặn */
/** Trời hôm nay ở thành phố đang chọn. `wet`: đang mưa hoặc dễ mưa trong ngày. */
export type PickSky = { now: number; max: number; min: number; wet: boolean; raining: boolean; chance: number | null; city: string };
type Reading = { temperature: number; code: number; isDay: boolean; max: number; min: number; forecastDay: string; city?: string; ahead?: readonly { day: string; code: number | null; rain?: number | null }[] };
const rainy = (code: number | null | undefined) => typeof code === 'number' && (code >= 51 && code <= 67 || code >= 80 && code <= 82 || code >= 95);
export function pickSky(reading: Reading | null, day: string): PickSky | null {
  if (!reading || reading.forecastDay !== day || ![reading.temperature, reading.max, reading.min].every(Number.isFinite)) return null;
  const row = reading.ahead?.find(item => item.day === day), chance = typeof row?.rain === 'number' ? row.rain : null, raining = rainy(reading.code);
  return { now: Math.round(reading.temperature), max: Math.round(reading.max), min: Math.round(reading.min), raining, chance, wet: raining || (chance === null ? rainy(row?.code) : chance >= 60), city: reading.city ?? '' };
}
/** Giờ mặt trời lặn, sai số vài phút (công thức NOAA rút gọn), theo giờ Việt Nam. */
export function sunset(day: string, cityId: string) {
  const city = (WEATHER_CITIES as Record<string, { lat: number; lon: number }>)[cityId] ?? WEATHER_CITIES['can-tho'], rad = Math.PI / 180;
  const order = daysBetween(`${day.slice(0, 4)}-01-01`, day), g = 2 * Math.PI / 365 * (order + .25);
  const equation = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
  const tilt = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const angle = Math.acos(Math.cos(90.833 * rad) / (Math.cos(city.lat * rad) * Math.cos(tilt)) - Math.tan(city.lat * rad) * Math.tan(tilt)) / rad;
  return Math.round(720 - 4 * (city.lon - angle) - equation + 420);
}
/** Còn bao nhiêu ngày tới mùng 1; quá xa thì null. */
export function daysToTet(day: string) {
  const first = lunarToSolar(1, 1, solarToLunar(day).year + 1), left = first ? daysBetween(day, first) : 0;
  return left > 0 && left <= 120 ? left : null;
}
const short = (day: string | null) => day ? `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}` : '';
/** Điền giờ mặt trời lặn, năm nay và ngày dương của rằm, 23 tháng Chạp vào câu gợi ý. */
export function fillText(text: string, day: string, cityId: string) {
  if (!text.includes('{')) return text;
  const lunarYear = solarToLunar(day).year;
  return text.replace('{lặn}', () => clockText(five(sunset(day, cityId)))).replace('{năm}', day.slice(0, 4))
    .replace(/\{(\d+) Chạp\}/g, (_, date: string) => short(lunarToSolar(Number(date), 12, lunarYear)));
}

/* ---------------------------------------------------------------- câu hỏi và gợi ý của khung giờ */
export type PickKindView = { label: string; picks: TodayPick[] };
export type PickQuestion = { id: QuestionId; ask: string; label: string; art: string; action: string; done: string; picks: TodayPick[]; /** Bao nhiêu gợi ý đầu hợp đúng buổi này; phần sau hợp buổi khác. */ fit: number; kinds: PickKindView[] };
export type PickSettings = {
  city: PlaceCity; sky: PickSky | null;
  /** Mã gợi ý người dùng bảo đừng nhắc nữa. */ hidden: ReadonlySet<string>;
  /** Đã chọn cách đây mấy ngày (1 là hôm qua), để không mời lại món vừa ăn. */ recent: ReadonlyMap<string, number>;
};
const MOMENTS: Record<PickPhase, PickMoment> = { overnight: 'night', early: 'morning', morning: 'morning', noon: 'noon', afternoon: 'afternoon', homeward: 'homeward', evening: 'evening', winddown: 'night', nightshift: 'night', dayrest: 'night', wakeday: 'afternoon', preshift: 'homeward', preshift2: 'evening' };
const PLACE_POOL: Record<string, 'early' | 'day' | 'evening'> = { 'go-early': 'early', 'go-off': 'day', 'go-afternoon': 'day', 'go-after': 'evening', 'go-evening': 'evening' };
const inSeason = (months: readonly [number, number] | undefined, month: number) => !months || (months[0] <= months[1] ? month >= months[0] && month <= months[1] : month >= months[0] || month <= months[1]);
/** Số ngẫu nhiên nhưng cố định theo ngày và gợi ý, để mỗi ngày mở ra một thứ tự khác mà trong ngày thì đứng yên. */
function daily(seed: string) { let h = 2166136261; for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }

/** Gợi ý dùng được hôm nay: đúng mùa, đúng thứ, đúng người đi làm hay đi học, chưa bị ẩn. */
function usable(pick: TodayPick, clock: PickClock, settings: PickSettings, tet: number | null) {
  const tags = pick.tags ?? [], work = tags.includes('work'), school = tags.includes('school');
  if (settings.hidden.has(pick.id) || !inSeason(pick.months, Number(clock.day.slice(5, 7))) || pick.weekdays && !pick.weekdays.includes(clock.weekday)) return false;
  if (pick.tet !== undefined && (tet === null || tet > pick.tet)) return false;
  if (school && !work && clock.plan !== 'school') return false;
  return true;
}
function score(pick: TodayPick, id: QuestionId, clock: PickClock, settings: PickSettings, index: number, lead: boolean) {
  const tags = pick.tags ?? [], has = (...names: string[]) => names.some(name => (tags as readonly string[]).includes(name)), { slot, plan, phase } = clock, off = plan === 'off', school = plan === 'school', sky = settings.sky;
  let d = index * .35 + daily(`${clock.day}:${id}:${pick.id}`) * 14 - (lead ? 7 : 0);
  if (id === 'eat' && slot === 'morning' && plan !== 'night') { const left = minutesToLeave(clock); if (left !== null && left <= 40 && has('handheld')) d -= 40; if (off) d -= has('weekend') ? 30 : pick.how === 'sit' ? 10 : 0; }
  if (school && pick.price && ['morning', 'noon', 'afternoon', 'homeward'].includes(slot)) d += Math.max(0, pick.price[1] - 50) - (has('cheap') ? 12 : 0);
  if (id === 'eat' && slot === 'homeward') d -= plan === 'work' && has('quick') ? 20 : off && has('slow', 'group') ? 30 : school && pick.how === 'cook' && pick.people !== 2 ? 60 : 0;
  if (id === 'eat' && school && has('veg') && pick.how !== 'cook' && ['noon', 'homeward'].includes(slot)) d += 18;
  if ((id === 'bring' || id === 'wear') && (school && has('school') || plan === 'work' && !clock.plain && has('work'))) d -= 8;
  if (id === 'drink' && has('coffee')) d += plan === 'night' ? slot === 'winddown' ? -20 : slot === 'overnight' ? 30 : 0 : clock.sleep !== null && clock.minute > span(540, clock.sleep) && clock.live ? 60 : 0;
  if (sky) {
    if (sky.wet) d += has('outdoor') ? 45 : has('rain') ? -16 : has('indoor') ? -8 : 0;
    if (pick.id === 'mangmua') d += sky.wet ? -60 : 15;
    if (sky.now >= 33 || sky.max >= 35) d -= has('hot') ? 10 : 0;
    if (sky.now <= 20) d += has('warm') ? -16 : has('hot') ? 14 : 0;
  }
  const ago = settings.recent.get(pick.id); if (ago) d += ago === 1 ? 70 : ago <= 3 ? 30 : 8;
  // Ngày đi làm, đi học thì câu “tan làm ghé đâu” hỏi từ sáng, nên chỗ chơi tối không bị coi là trái buổi.
  const early = id === 'go' && !off && plan !== 'night' && ['morning', 'noon', 'afternoon'].includes(slot);
  if (pick.when && !early && !pick.when.includes(MOMENTS[phase])) d += 500;
  return d;
}

/** Chữ của bảng ngày đi làm khi người dùng chưa chọn lịch: không nhắc chuyện tan làm. */
const PLAIN_ASK: Partial<Record<PickSlot, string>> = { morning: 'Chiều nay ghé đâu?', noon: 'Chiều nay ghé đâu?', afternoon: 'Chiều nay ghé đâu?', homeward: 'Chiều tối đi đâu?' };
const planOf = (clock: PickClock) => TODAY_PLAN[`${clock.plan}.${clock.slot}`] ?? TODAY_PLAN[`work.${clock.slot}`]!;
export const pickTitle = (clock: PickClock) => hold(clock.plain && clock.slot === 'homeward' ? 'Chiều tối chọn gì?' : planOf(clock).title);
/** Những câu có mặt ở khung giờ này, chưa kèm gợi ý. */
export function questionRows(clock: PickClock, tet = daysToTet(clock.day)): readonly QuestionRow[] {
  // Vào làm, vào lớp được một lúc rồi thì thôi hỏi chuyện mặc gì, mang gì.
  const settled = clock.live && clock.slot === 'morning' && clock.start !== null && !clock.plain && (clock.plan === 'work' || clock.plan === 'school') && clock.minute > clock.start + 15;
  return planOf(clock).rows.filter(([id]) => (id !== 'tet' || tet !== null && tet <= 60) && !(clock.plain && id === 'traffic') && !(settled && (id === 'wear' || id === 'bring')))
    .map(row => !clock.plain ? row : row[0] === 'go' ? [row[0], PLAIN_ASK[clock.slot] ?? row[1], row[2], row[3], row[4]] as QuestionRow : row[0] === 'wear' ? [row[0], row[1], 'bo18', 'wear-off', row[4]] as QuestionRow : row);
}
export function pickQuestion(row: QuestionRow, clock: PickClock, settings: PickSettings, tet = daysToTet(clock.day)): PickQuestion {
  const [id, ask, art, listId, label] = row, text = QUESTION_TEXT[id], list = PICK_LISTS[listId]!, pool = CITY_PLACES[settings.city][PLACE_POOL[listId] ?? 'evening'];
  const named = (ids: readonly string[]) => { let next = 0; return [...new Set(ids.map(pick => pick === '@city' ? pool[next++] : pick).filter((pick): pick is string => !!pick))]; };
  const keep = (pick: TodayPick | undefined): pick is TodayPick => !!pick && usable(pick, clock, settings, tet) && !(id === 'bring' && pick.tags?.includes('work') && !pick.tags.includes('school') && (clock.plan === 'school' || clock.plan === 'off' || clock.plain));
  const all = [...named(list.ids), ...(list.ids.includes('@city') ? pool : [])].map(pick => PICKS.get(pick)).filter(keep), lead = new Set(named(planOf(clock).lead.split(' ')));
  const marks = new Map(all.map((pick, index) => [pick.id, score(pick, id, clock, settings, index, lead.has(pick.id))]));
  const picks = [...new Map(all.map(pick => [pick.id, pick])).values()].sort((a, b) => marks.get(a.id)! - marks.get(b.id)!);
  const kinds = list.kinds.flatMap(kind => {
    const cityKind = kind.label === '@city', wanted = new Set(cityKind ? pool : named(kind.ids)), rows = picks.filter(pick => wanted.has(pick.id));
    return rows.length ? [{ label: cityKind ? `Ở ${CITY_PLACES[settings.city].name}` : kind.label, picks: rows }] : [];
  });
  const late = picks.findIndex(pick => marks.get(pick.id)! >= 400);
  return { id, ask: hold(ask), label: label ?? text.label, art, action: text.action, done: text.done, picks, fit: late < 0 ? picks.length : late || picks.length, kinds };
}
/** Các câu của khung giờ kèm gợi ý; câu nào hết gợi ý thì bỏ. */
export function pickQuestions(clock: PickClock, settings: PickSettings): PickQuestion[] {
  const tet = daysToTet(clock.day);
  return questionRows(clock, tet).map(row => pickQuestion(row, clock, settings, tet)).filter(question => question.picks.length > 0);
}

/** Khung giờ kế tiếp, để nhìn trước một chút. */
export function nextSlot(clock: PickClock): { slot: PickSlot; when: string; title: string; rows: readonly QuestionRow[] } {
  const index = SLOTS.indexOf(clock.slot), asleep = clock.plan !== 'night' && (clock.slot === 'winddown' || clock.slot === 'overnight'), slot = asleep ? 'morning' : SLOTS[(index + 1) % 8]!;
  // Hỏi bảng của đúng ngày mai khi khung kế tiếp đã sang ngày khác.
  const next: PickClock = { ...clock, slot, live: false, phase: (TODAY_PLAN[`${clock.plan}.${slot}`] ?? TODAY_PLAN[`work.${slot}`]!).phase }, sample = RHYTHM_PHASES.find(row => row.id === slot)!.sample;
  // Có Giờ sinh hoạt thì nói đúng giờ dậy, giờ tan, giờ nghỉ của người dùng; ca đêm thì mỗi người một giờ nên không nói số.
  const own = slot === 'morning' ? clock.wake : slot === 'winddown' && clock.sleep !== null ? wrap(clock.sleep - 60) : slot === 'homeward' && !clock.plain && clock.plan !== 'off' ? clock.end : null;
  const hour = clock.plan === 'night' ? '' : `, ${clockText(own ?? toMinute(sample)!)}`, when = asleep ? clock.slot === 'overnight' ? 'Sáng nay' : 'Sáng mai' : clock.live ? 'Lát nữa' : 'Tiếp theo';
  return { slot, when: when + hour, title: asleep && clock.slot === 'winddown' ? hold('Sáng mai chọn gì?') : pickTitle(next), rows: questionRows(next).slice(0, 3) };
}

/* ---------------------------------------------------------------- lời giải thích theo giờ thật */
export type PickNote = { lead: string; note: string };
/** Một câu nối khung giờ với Giờ sinh hoạt. Không đủ giờ thì `lead` để trống. */
export function momentNote(clock: PickClock): PickNote {
  const { minute, wake, start, end, sleep, commute, live, plan, phase, slot } = clock, school = plan === 'school', go = school ? 'đi học' : 'đi làm', finish = school ? 'tan học' : 'tan làm', off = plan === 'off';
  if (phase === 'nightshift') return start !== null && live && slot === 'winddown' ? { lead: `Vào ca từ ${clockText(start)}`, note: 'Nghỉ ngắn nhiều lần đỡ mệt hơn.' } : end !== null && live && span(minute, end) < 900 ? { lead: `Ca còn ${roughly(span(minute, end))} nữa`, note: 'Nghỉ ngắn nhiều lần đỡ mệt hơn.' } : { lead: end !== null ? `Hết ca lúc ${clockText(end)}` : 'Đang trong ca', note: 'Nghỉ ngắn nhiều lần đỡ mệt hơn.' };
  if (phase === 'wakeday') return { lead: wake !== null && live && span(wake, minute) < 180 ? `Bạn dậy từ ${clockText(wake)}` : start !== null ? `${clockText(start)} mới vào ca` : '', note: 'Còn cả buổi chiều phía trước.' };
  if (phase === 'preshift') return { lead: start !== null ? `${clockText(start)} mới vào ca` : '', note: 'Ăn sớm, nghỉ thêm rồi hãy đi.' };
  if (phase === 'preshift2') return { lead: start === null ? '' : live ? `Còn ${roughly(span(minute, start))} nữa vào ca` : `Vào ca lúc ${clockText(start)}`, note: 'Nghỉ ngơi là chính.' };
  if (phase === 'dayrest') return slot === 'early' ? { lead: end === null ? '' : live ? `Còn ${exactly(Math.max(1, span(minute, end)))} nữa là hết ca` : `Hết ca lúc ${clockText(end)}`, note: 'Chọn trước, lát ghé mua rồi về ngủ.' }
    : slot === 'morning' ? { lead: end !== null ? `Hết ca lúc ${clockText(end)}` : 'Vừa hết ca', note: 'Ăn nhẹ rồi ngủ cho đủ giấc.' } : { lead: 'Đang giờ ngủ của bạn', note: wake !== null ? `Theo lịch, ${clockText(wake)} mới dậy.` : 'Kéo rèm, nằm thêm một chút.' };
  const resting = clock.rest === 'chosen' ? 'Hôm nay nghỉ' : clock.rest === 'weekend' ? 'Cuối tuần' : '';
  if (slot === 'early') return off ? { lead: clock.rest === 'chosen' ? 'Ngày nghỉ mà dậy sớm' : 'Cuối tuần mà dậy sớm', note: 'Cả buổi sáng là của bạn.' } : { lead: wake !== null && live && minute < wake && wake - minute <= 150 ? `Sớm hơn mọi hôm ${exactly(wake - minute)}` : 'Sáng sớm còn yên', note: 'Thời gian này là của riêng bạn.' };
  if (slot === 'morning') {
    if (off) return { lead: resting, note: 'Cả ngày là của bạn.' };
    const left = minutesToLeave(clock);
    if (left !== null) return { lead: `Còn ${exactly(left)} nữa phải ${go}`, note: left > 40 ? 'Đủ ăn sáng và làm một việc nhỏ.' : 'Ăn sáng, nghe một bài là vừa.' };
    return start !== null && !clock.plain ? { lead: live ? '' : `Bạn cần ra khỏi nhà lúc ${clockText(start - commute)}`, note: live ? 'Chọn nhanh một thứ rồi làm tiếp.' : 'Đủ ăn sáng và làm một việc nhỏ.' } : { lead: '', note: 'Ăn sáng xong làm thêm một việc nhỏ.' };
  }
  const ends = end !== null && !clock.plain && !off ? end : null, untilEnd = ends !== null && live && ends > minute ? ends - minute : null;
  if (slot === 'noon') return off ? { lead: clock.rest === 'chosen' ? 'Ngày nghỉ, không vội' : 'Cuối tuần, không vội', note: 'Ăn xong muốn làm gì cũng được.' } : { lead: untilEnd !== null ? `Còn ${roughly(untilEnd)} nữa mới ${finish}` : ends !== null ? `${school ? 'Tan học' : 'Tan làm'} lúc ${clockText(ends)}` : '', note: 'Ăn xong vẫn còn chút giờ nghỉ.' };
  if (slot === 'afternoon') return off ? { lead: 'Chiều nay rảnh', note: 'Ra ngoài hay ở nhà đều hay.' } : { lead: untilEnd !== null ? `Còn ${roughly(untilEnd)} nữa là ${finish}` : ends !== null ? `${school ? 'Tan học' : 'Tan làm'} lúc ${clockText(ends)}` : '', note: 'Năm phút đổi gió rồi làm tiếp.' };
  if (slot === 'homeward') { const home = arrival(clock); return off ? { lead: 'Chiều tối rảnh', note: 'Còn cả buổi tối phía trước.' } : { lead: home !== null && commute > 0 ? `Về tới nhà khoảng ${clockText(home)}` : '', note: 'Ghé đâu đó hay về thẳng đều được.' }; }
  if (slot === 'evening') return { lead: sleep === null ? '' : live && span(minute, sleep) < 420 ? `Còn ${roughly(span(minute, sleep))} nữa tới giờ ngủ` : `Bạn ngủ lúc ${clockText(sleep)}`, note: 'Đủ cho một bộ phim hay một vòng dạo.' };
  if (slot === 'winddown') { if (wake === null) return { lead: '', note: 'Nhẹ nhàng thôi cho dễ ngủ.' }; const bed = live ? Math.ceil((minute + 15) / 30) * 30 : sleep ?? 1380, hours = span(wrap(bed), wake); return { lead: `Mai dậy ${clockText(wake)}`, note: hours >= 240 && hours <= 660 ? `Ngủ lúc ${clockText(bed)} là được ${exactly(hours)}.` : 'Nhẹ nhàng thôi cho dễ ngủ.' }; }
  return { lead: wake !== null && live && span(minute, wake) < 480 ? `Còn ${roughly(span(minute, wake))} nữa mới tới giờ dậy` : 'Chưa tới giờ dậy đâu', note: 'Nằm nghỉ thêm cũng tốt.' };
}
/** Khoảng mấy giờ về tới nhà; không có giờ tan, hoặc chắc đã về rồi, thì null. */
function arrival(clock: PickClock) {
  const { end, commute, minute, live } = clock;
  if (end === null || clock.plain || clock.plan === 'off' || clock.plan === 'night') return null;
  // Đã qua giờ tan cả quãng đường rồi thì coi như đang ở nhà.
  return live && minute > end + commute + 15 ? null : Math.ceil(((live ? Math.max(minute, end) : end) + commute) / 5) * 5;
}

/* Câu riêng cho từng điều phân vân. Khoá là “câu”, “câu.khoảng” hoặc “câu.khoảng.off”; `*` là câu theo Giờ sinh hoạt ở trên. */
const NOTES: Record<string, readonly [lead: string, note: string]> = {
  text: ['Có sẵn câu để chép', 'Sửa tên rồi gửi, chưa tới hai phút.'], 'text.winddown': ['Giờ này nhiều người đã ngủ', 'Soạn sẵn, sáng mai hãy gửi.'], 'text.overnight': ['Giờ này nhiều người đã ngủ', 'Soạn sẵn, sáng mai hãy gửi.'], 'text.nightshift': ['Giờ này nhiều người đã ngủ', 'Soạn sẵn, hết ca hãy gửi.'],
  tidy: ['*', 'Chọn một chỗ thôi, 5 đến 15 phút.'], 'tidy.noon.off': ['*', 'Dọn hai chỗ là thấy khác liền.'], 'tidy.morning.off': ['*', 'Dọn hai chỗ rồi đi chơi.'],
  care: ['*', 'Chọn một thứ, làm thong thả.'], 'care.morning': ['*', 'Vài phút trong nhà tắm là đủ.'],
  plant: ['Mỗi cây chừng 5 đến 10 phút', 'Tưới lúc sáng sớm hay chiều mát.'], 'plant.morning.off': ['*', 'Trồng trước 9 giờ cho mát.'],
  write: ['Vài dòng là đủ', 'Có sẵn câu mở đầu, viết tiếp vài dòng.'],
  photo: ['Mỗi đề bài có một mẹo', 'Điện thoại là đủ.'], 'photo.early': ['*', 'Nắng sớm êm, bóng dài, dễ đẹp.'], 'photo.morning.off': ['Nắng trước 9 giờ rất êm', 'Ra khỏi nhà là có hình đẹp.'], 'photo.afternoon.off': ['Nắng xế bắt đầu đẹp', 'Mặt trời lặn khoảng {lặn}.'], 'photo.homeward.off': ['Mặt trời lặn khoảng {lặn}', 'Chờ thêm 10 phút nữa mới đẹp nhất.'],
  save: ['Bớt một khoản mà không khổ thân', 'Gợi ý nào cũng tính sẵn ra tiền.'], play: ['*', 'Luật ngắn, không cần điện thoại.'], change: ['Một điều nhỏ khác mọi ngày', 'Phần lớn chưa tới 5 phút.'], kind: ['Nhỏ thôi, làm xong là xong', 'Không cần chụp, không cần kể.'],
  move: ['*', 'Vận động một chút cho nhẹ người.'], 'move.early': ['*', 'Tập xong vẫn kịp ăn sáng.'], 'move.morning': ['*', 'Vài phút trước khi ra cửa là đủ.'], 'move.morning.off': ['*', 'Đi trước 9 giờ cho mát.'], 'move.noon': ['Ngồi từ sáng tới giờ', 'Đứng lên vài phút cho lưng đỡ mỏi.'], 'move.noon.off': ['*', 'Ăn xong nghỉ một lát rồi hãy tập.'], 'move.afternoon': ['*', 'Hai phút tại bàn cũng tính.'], 'move.afternoon.off': ['*', 'Sau 16 giờ nắng đã dịu.'], 'move.homeward': ['*', 'Tập 20 phút rồi ăn tối là vừa.'], 'move.homeward.off': ['Nắng đã dịu', 'Tập trước bữa tối cho nhẹ bụng.'], 'move.winddown': ['*', 'Giãn nhẹ thôi, đừng để ra mồ hôi.'], 'move.nightshift': ['*', 'Mỗi tiếng đứng lên một lần.'], 'move.wakeday': ['*', 'Ra nắng chiều một chút cho tỉnh.'], 'move.preshift': ['*', 'Nhẹ thôi, để dành sức.'], 'move.preshift2': ['*', 'Nhẹ thôi, để dành sức.'],
  listen: ['*', 'Mở vừa đủ nghe.'], 'listen.early': ['*', 'Mở nhỏ thôi, nhà còn ngủ.'], 'listen.morning': ['Nghe lúc soạn đồ, ăn sáng', 'Lái xe máy thì đừng đeo tai nghe.'], 'listen.morning.off': ['*', 'Mở loa, nghe trọn một album.'], 'listen.noon': ['Giờ nghỉ trưa', 'Một tập ngắn hay vài bài là vừa.'], 'listen.afternoon': ['*', 'Nhạc không lời dễ tập trung hơn.'], 'listen.afternoon.off': ['*', 'Mở loa lên cho vui nhà.'], 'listen.homeward': ['*', 'Mở loa lúc nấu cơm, đừng nghe khi lái xe.'], 'listen.homeward.off': ['*', 'Vừa nấu vừa nghe cho vui.'], 'listen.evening': ['*', 'Một album chừng 40 phút.'], 'listen.winddown': ['*', 'Để thật nhỏ, hẹn giờ tắt.'], 'listen.overnight': ['*', 'Để thật nhỏ, hẹn giờ tắt.'], 'listen.dayrest': ['*', 'Để thật nhỏ, hẹn giờ tắt.'], 'listen.nightshift': ['*', 'Để nhỏ, còn nghe người gọi.'], 'listen.wakeday': ['*', 'Bài nhanh cho mau tỉnh.'], 'listen.preshift': ['*', 'Nghe xong vẫn kịp chợp mắt.'], 'listen.preshift2': ['*', 'Nghe xong vẫn kịp chợp mắt.'],
  watch: ['*', 'Chọn tập ngắn cho vừa giờ.'], 'watch.homeward': ['Tối nay còn dài', 'Chọn trước, ăn xong là xem.'], 'watch.noon.off': ['*', 'Kéo rèm, tắt bớt đèn cho giống rạp.'], 'watch.afternoon.off': ['*', 'Kéo rèm, tắt bớt đèn cho giống rạp.'], 'watch.preshift': ['*', 'Chọn phim ngắn, còn chừa giờ nghỉ.'], 'watch.preshift2': ['*', 'Chọn tập ngắn thôi.'],
  read: ['*', 'Vài trang cũng là đọc.'], 'read.noon': ['15 phút được chừng 10 trang', 'Không cần hết chương.'], 'read.morning.off': ['*', 'Để điện thoại ở phòng khác.'], 'read.afternoon.off': ['*', 'Kiếm chỗ có gió mà ngồi đọc.'], 'read.evening': ['*', 'Nửa tiếng là đủ vào truyện.'], 'read.winddown': ['*', 'Sách giấy, đèn vàng nhỏ.'], 'read.overnight': ['*', 'Đèn nhỏ thôi, buồn ngủ thì gấp sách.'], 'read.dayrest': ['*', 'Kéo rèm, chừa đủ sáng để đọc.'],
  learn: ['Mỗi thứ chừng 5 phút', 'Học xong dùng được ngay.'], 'learn.afternoon': ['*', 'Năm phút cho đầu óc đổi gió.'], 'learn.evening': ['*', 'Mỗi thứ chừng 5 đến 20 phút.'], 'learn.nightshift': ['*', 'Đầu óc bận một chút thì đỡ buồn ngủ.'],
  go: ['*', 'Nhắn rủ từ bây giờ là vừa.'], 'go.early': ['*', 'Đi sớm vừa mát vừa vắng.'], 'go.morning.off': ['*', 'Đi sớm cho mát, trưa về nghỉ.'], 'go.noon.off': ['*', 'Sau 15 giờ đỡ nắng hơn.'], 'go.afternoon.off': ['*', 'Giờ này nắng đã bớt gắt.'], 'go.homeward': ['*', 'Ghé một tiếng, về vẫn thong thả.'], 'go.evening': ['*', 'Chọn chỗ gần cho đỡ mất công.'], 'go.wakeday': ['*', 'Đi gần thôi, còn về nghỉ.'],
  stopby: ['*', 'Ghé một chỗ thôi cho nhanh.'], traffic: ['Giờ này đường thường đông', 'Ghé đâu đó trước cũng được.'], ridehome: ['*', 'Buồn ngủ thì đừng tự chạy xe.'], shiftbag: ['*', 'Soạn sẵn, tới giờ cầm đi là xong.'], preshift: ['*', 'Chợp mắt thêm một chút cũng đáng.'],
  dinner: ['*', 'Chốt món từ giờ, lát ghé mua một lượt.'], wake: ['*', 'Nghỉ 5 phút rồi làm tiếp.'], 'wake.nightshift': ['*', 'Nghỉ ngắn nhiều lần đỡ mệt hơn.'], rest: ['Nghỉ một chút đã', 'Rồi hãy vào bếp.'], 'rest.noon': ['Ngủ trưa ngắn thôi', '20 phút là đủ, tối còn dễ ngủ.'],
  sleep: ['*', 'Nhẹ nhàng thôi, buồn ngủ thì thôi luôn.'], 'sleep.dayrest': ['*', 'Phòng tối và mát thì ngủ sâu hơn.'], do: ['*', 'Chọn một thứ thôi, làm thong thả.'], 'do.early': ['*', 'Thời gian này là của riêng bạn.'], 'do.wakeday': ['*', 'Ra ngoài một chút cho tỉnh người.'],
  eat: ['*', 'Ăn vừa bụng là được.'], 'eat.early': ['*', 'Quán còn vắng, đồ còn nóng.'], 'eat.noon': ['*', 'Trưa nay ăn cho chắc bụng.'], 'eat.noon.off': ['*', 'Ăn trễ một chút cũng không sao.'], 'eat.morning': ['*', 'Chọn món quen cho nhanh.'], 'eat.morning.off': ['*', 'Ngồi ăn thong thả được.'], 'eat.afternoon': ['*', 'Ăn nhẹ thôi, tối còn ăn cơm.'], 'eat.afternoon.off': ['*', 'Ra ngoài ăn vặt cũng vui.'], 'eat.homeward': ['*', 'Mệt thì mua về, khoẻ thì nấu.'], 'eat.homeward.off': ['*', 'Nấu món lâu một chút cũng được.'], 'eat.evening': ['*', 'Ăn sớm và vừa thôi cho dễ ngủ.'], 'eat.winddown': ['Ăn một chút là đủ', 'No quá thì khó ngủ ngon.'], 'eat.overnight': ['Ăn một chút là đủ', 'No quá thì khó ngủ lại.'], 'eat.nightshift': ['*', 'Ăn nhẹ, no quá dễ buồn ngủ.'], 'eat.dayrest': ['Ăn nhẹ rồi ngủ', 'Bữa chính để dậy hãy ăn.'], 'eat.wakeday': ['*', 'Ăn một bữa chắc bụng đã.'], 'eat.preshift': ['*', 'Ăn sớm một chút rồi nghỉ thêm.'], 'eat.preshift2': ['*', 'Ăn nhẹ thôi cho dễ chịu.'],
};
/** Câu ở đầu bảng của một điều phân vân. */
export function questionNote(clock: PickClock, id: QuestionId, settings: PickSettings): PickNote {
  const { sky, city } = settings, moment = momentNote(clock), { sleep, wake, minute } = clock, late = ['afternoon', 'homeward', 'evening', 'winddown'].includes(clock.slot);
  if (id === 'tet') { const left = daysToTet(clock.day); return { lead: left ? `Còn ${left} ngày nữa tới mùng 1` : '', note: 'Mỗi ngày một việc nhỏ là kịp.' }; }
  if (id === 'tomorrow') return { lead: wake !== null ? `Mai dậy lúc ${clockText(wake)}` : 'Chọn trước một món', note: 'Sáng ra khỏi phải nghĩ.' };
  if (id === 'wear' || id === 'bring') {
    const wet = sky?.raining ? 'Trời đang mưa, nhớ áo mưa.' : sky?.wet ? 'Hôm nay dễ mưa, nhớ áo mưa.' : null;
    return { lead: sky ? sky.min === sky.max ? `Trời ${sky.max} độ` : `Trời ${sky.min} đến ${sky.max} độ` : '', note: wet ?? (id === 'bring' ? 'Soạn một lượt, khỏi quay lại.' : sky && sky.max >= 33 ? 'Nắng nóng, chọn vải mỏng, sáng màu.' : sky && sky.min <= 19 ? 'Sáng lạnh, khoác thêm một lớp.' : 'Chọn bộ dễ chịu cả ngày.') };
  }
  if (id === 'drink') {
    if (clock.plan === 'night') return clock.phase === 'nightshift' ? clock.slot === 'winddown' ? { lead: 'Mới đầu ca', note: 'Muốn uống cà phê thì uống lúc này là hợp.' } : { lead: moment.lead, note: 'Nửa sau ca nên đổi sang trà gừng, nước lọc.' } : { lead: moment.lead, note: 'Uống một ly bây giờ là vừa.' };
    // Nghiên cứu gộp năm 2023 (Sleep Medicine Reviews): cà phê nên uống trước giờ ngủ gần 9 tiếng.
    if (sleep === null) return { lead: '', note: late ? 'Giờ này chọn món không cà phê cho dễ ngủ.' : 'Cà phê uống trước 2 giờ chiều thì đỡ mất ngủ.' };
    const last = wrap(sleep - 540); return { lead: `Bạn ngủ lúc ${clockText(sleep)}`, note: span(minute, last) < 720 && !late ? `Ly cà phê cuối nên trước ${clockText(last)}.` : 'Giờ này nên chọn món không cà phê.' };
  }
  const off = clock.plan === 'off' ? '.off' : '', finish = clock.end !== null && !off && !clock.plain && clock.plan !== 'night' ? `${clock.plan === 'school' ? 'Tan học' : 'Tan làm'} lúc ${clockText(clock.end)}` : '';
  const row = NOTES[`${id}.${clock.phase}${off}`] ?? NOTES[`${id}.${clock.phase}`] ?? NOTES[id] ?? ['*', moment.note];
  let note = row[1];
  if (id === 'move' && clock.phase === 'evening') note = sleep !== null ? `Bài ra mồ hôi nên xong trước ${clockText(sleep - 90)}.` : 'Tập xong tắm nước ấm cho dễ ngủ.';
  if (id === 'watch' && clock.phase === 'evening') { const room = sleep !== null && clock.live ? Math.floor((span(minute, sleep) - 15) / 30) * 30 : 0; note = room >= 30 && room <= 300 ? `Phim dưới ${exactly(room)} là kịp.` : 'Chọn tập ngắn cho vừa giờ.'; }
  if (id === 'eat' && clock.phase === 'morning' && clock.plan !== 'off') { const left = minutesToLeave(clock); note = left === null ? clock.live && clock.start !== null && !clock.plain ? 'Mua gần chỗ làm, rảnh tay hãy ăn.' : row[1] : left > 40 ? 'Kịp ngồi ăn một tô.' : left > 15 ? 'Mua món cầm tay là vừa.' : 'Mua dọc đường, tới nơi hãy ăn.'; }
  if (id === 'go' && sky?.wet) note = sky.raining ? 'Trời đang mưa, chọn chỗ trong nhà.' : 'Hôm nay dễ mưa, nhớ mang áo mưa.';
  // Hỏi chuyện sau giờ làm từ sáng hay trưa thì nói giờ tan, không nói còn bao lâu phải đi.
  const later = (id === 'go' || id === 'dinner') && !off && clock.plan !== 'night' && ['morning', 'noon', 'afternoon'].includes(clock.slot);
  return { lead: later ? finish : row[0] === '*' ? moment.lead : fillText(row[0], clock.day, city), note: fillText(note, clock.day, city) };
}

const TIMED = new Set<QuestionId>(['do', 'watch', 'go', 'move', 'learn', 'listen', 'play', 'write', 'tidy', 'care', 'tet', 'read']);
/** Vì sao thứ này hợp lúc này: giờ giấc trước, trời sau, rồi mới tới câu chung. */
export function pickReason(clock: PickClock, id: QuestionId, pick: TodayPick, settings: PickSettings): string {
  const general = questionNote(clock, id, settings).note, tags = pick.tags ?? [], sky = settings.sky, { minute, sleep, wake, live, plan, slot } = clock, minutes = pick.minutes ?? 0, off = plan === 'off';
  if (pick.id === 'ngusom') return wake !== null ? `Ngủ từ 22:00 là được ${exactly(span(1320, wake))}.` : 'Ngủ sớm một tối, mai dậy thấy khác liền.';
  if (pick.id === 'mangmua' && sky?.wet) return sky.raining ? 'Trời đang mưa.' : sky.chance !== null ? `Hôm nay ${sky.chance}% có mưa.` : 'Hôm nay dễ mưa.';
  if (pick.weekdays && id === 'go') { const many = pick.weekdays.length < 5; if (many) return 'Hôm nay đúng ngày có.'; }
  if (id === 'go' && sky?.wet && tags.includes('indoor')) return sky.raining ? 'Trời đang mưa, chỗ này ngồi trong nhà.' : 'Hôm nay dễ mưa, chỗ này ngồi trong nhà.';
  if (id === 'eat' && slot === 'morning' && !off && plan !== 'night') {
    const left = minutesToLeave(clock); if (left === null) return general;
    const spare = five(left - minutes - (pick.how === 'sit' ? 10 : pick.how === 'buy' ? 5 : 0));
    return pick.how === 'sit' ? spare >= 10 ? `Ngồi ăn xong vẫn dư ${exactly(spare)}.` : spare >= 0 ? 'Ngồi ăn là vừa kịp.' : 'Ngồi ăn dễ trễ, nên mua mang đi.' : pick.how === 'buy' ? spare >= 5 ? `Mua mang đi, vẫn dư ${exactly(spare)}.` : 'Mua dọc đường, tới nơi hãy ăn.' : spare >= 5 ? `Tự làm ở nhà, vẫn dư ${exactly(spare)}.` : 'Sáng nay làm món này dễ trễ.';
  }
  if (id === 'eat' && slot === 'homeward' && plan !== 'night') {
    if (pick.how === 'buy') return 'Ghé mua mang về, tới nhà là ăn.';
    if (pick.how === 'sit') return off ? 'Ra ngoài ăn, khỏi rửa chén.' : 'Ghé ăn rồi về, khỏi rửa chén.';
    const from = arrival(clock) ?? (live ? five(minute) + 5 : null);
    return from === null || !minutes ? general : arrival(clock) !== null ? `Nấu món này thì ${clockText(from + five(minutes))} có cơm.` : `Bắt đầu nấu bây giờ thì ${clockText(from + five(minutes))} có cơm.`;
  }
  if ((id === 'eat' || id === 'drink') && sky && plan !== 'night') {
    if (sky.raining && tags.includes('rain')) return 'Trời đang mưa, món này hợp lắm.';
    if (sky.now >= 33 && tags.includes('hot')) return `Ngoài trời ${sky.now}°, món này mát người.`;
    if (sky.now <= 20 && tags.includes('warm')) return `Trời ${sky.now}°, món này ấm bụng.`;
  }
  if (slot === 'evening' && plan !== 'night' && live && minutes >= 10 && TIMED.has(id)) {
    const done = five(minute + minutes); if (sleep === null) return `Xong khoảng ${clockText(done)}.`;
    return span(minute, done) <= span(minute, sleep) - 10 ? `Xong khoảng ${clockText(done)}, vẫn kịp ngủ đúng giờ.` : `Xong khoảng ${clockText(done)}, hơi trễ giờ ngủ.`;
  }
  return general;
}

/* ---------------------------------------------------------------- chữ ngắn trên thẻ */
export const priceText = (pick: TodayPick) => pick.price ? pick.price[0] === pick.price[1] ? `${pick.price[0]}k` : `${pick.price[0]}–${pick.price[1]}k` : '';
export const lengthText = (minutes: number) => exactly(minutes < 60 ? minutes : five(minutes));
export const timeText = (pick: TodayPick) => !pick.minutes ? '' : pick.how === 'cook' ? `Nấu ${lengthText(pick.minutes)}` : pick.how === 'sit' ? `Ngồi ${lengthText(pick.minutes)}` : pick.how === 'buy' ? pick.minutes <= 5 ? 'Mua mang đi' : `Chờ ${lengthText(pick.minutes)}` : lengthText(pick.minutes);
/** Những điều mà chuyện tốn tiền hay không đáng nói. */
const COSTED = new Set<QuestionId>(['go', 'move', 'play', 'learn', 'do', 'plant', 'tet', 'photo', 'tidy', 'save', 'kind']);
/** Một dòng về tiền và thời gian: “45–65k, ngồi 20 phút”. */
export function costText(pick: TodayPick, id: QuestionId) {
  const price = priceText(pick), cost = price ? `${price}${pick.people === 2 ? ' cho 2 người' : ''}` : pick.paid || !COSTED.has(id) ? '' : 'Không tốn tiền', time = timeText(pick);
  return cost && time ? `${cost}, ${time.charAt(0).toLocaleLowerCase('vi')}${time.slice(1)}` : cost || time;
}
/** Chữ trên nút chính, đúng với thứ đang xem. */
export const actionText = (question: Pick<PickQuestion, 'id' | 'action'>, pick: TodayPick) => pick.opener ? 'Viết ngay' : pick.messages ? 'Chép câu này'
  : question.id === 'eat' && pick.how === 'cook' && (pick.minutes ?? 0) > 5 ? 'Nấu món này' : question.id === 'move' ? pick.steps ? 'Tập bài này' : 'Chọn cái này'
  : question.id === 'watch' ? pick.find ? 'Xem phim này' : question.action : question.id === 'read' && pick.find !== 'book' ? 'Đọc cái này' : question.id === 'go' && !pick.place && !pick.near ? 'Chọn cái này' : question.action;
/** Câu nhắn hợp lúc này; câu nói chuyện Tết chỉ hiện khi gần Tết. */
export const messagesOf = (pick: TodayPick, day: string) => pick.messages ? [...pick.messages, ...(daysToTet(day) !== null ? pick.tetMessages ?? [] : [])] : [];

/** Việc làm tiếp mở ra ngoài app: chỉ đường, tìm quán, tìm chỗ xem. */
export type PickLink = { label: string; icon: 'map' | 'search'; url: string };
const map = (query: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`, web = (query: string) => `https://www.google.com/search?q=${encodeURIComponent(query)}`;
export function pickLink(pick: TodayPick): PickLink | null {
  if (pick.map) return { label: 'Chỉ đường', icon: 'map', url: map(pick.map) };
  if (pick.near) return { label: 'Tìm gần đây', icon: 'map', url: map(`${pick.near} gần đây`) };
  if (pick.find === 'film') return { label: 'Tìm chỗ xem', icon: 'search', url: web(`phim ${pick.name} xem ở đâu`) };
  if (pick.find === 'book') return { label: 'Tìm sách', icon: 'search', url: web(`sách ${pick.name}`) };
  if (pick.find === 'music') return { label: 'Tìm nhạc', icon: 'search', url: `https://www.youtube.com/results?search_query=${encodeURIComponent(pick.name)}` };
  if (pick.find === 'show') return { label: 'Tìm chỗ nghe', icon: 'search', url: web(`podcast ${pick.name}`) };
  if (pick.price && pick.how !== 'cook') return { label: 'Tìm quán gần đây', icon: 'map', url: map(`${pick.name} gần đây`) };
  return null;
}

/* ---------------------------------------------------------------- màu */
const TONES: readonly TodayPick['tone'][] = ['yellow', 'sky', 'pink', 'green', 'orange', 'violet', 'peach', 'cream'];
/** Giữ màu riêng của từng gợi ý nhưng không để hai ô cạnh nhau trùng màu. `columns`: số ô mỗi hàng. */
export function tonesOf(picks: readonly TodayPick[], columns = 1): TodayPick['tone'][] {
  const out: TodayPick['tone'][] = [];
  picks.forEach((pick, i) => { const near = [out[i - 1], out[i - 2], ...(columns > 1 ? [out[i - columns], out[i - columns + 1]] : [])]; out.push(near.includes(pick.tone) ? TONES.find(tone => !near.includes(tone)) ?? pick.tone : pick.tone); });
  return out;
}

/* ---------------------------------------------------------------- lời nhắc nhanh */
/** Bốn mốc gần nhất hợp để nhắc: các nửa giờ tới, khuya rồi thì chuyển sang sáng mai. */
export function reminderTimes(clock: Pick<PickClock, 'day' | 'minute' | 'wake'>): { day: string; time: string; label: string }[] {
  const two = (n: number) => String(n).padStart(2, '0'), at = (n: number) => `${two(Math.floor(n / 60))}:${two(n % 60)}`, base = Math.ceil((clock.minute + 30) / 30) * 30, rows: { day: string; time: string; label: string }[] = [];
  for (const add of [0, 30, 60, 120]) if (base + add <= 1350) rows.push({ day: clock.day, time: at(base + add), label: at(base + add) });
  const morning = clock.wake !== null && clock.wake >= 240 && clock.wake <= 660 ? Math.ceil(clock.wake / 30) * 30 : 420;
  for (const minute of [morning, morning + 60, 720, 1080]) if (rows.length < 4) rows.push({ day: shiftDay(clock.day, 1), time: at(minute), label: `Mai ${clockText(minute)}` });
  return rows;
}
