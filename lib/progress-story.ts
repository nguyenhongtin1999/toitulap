// Phần chữ của trang Tiến độ: các thẻ của “bản tin tuần” và các câu ngắn quanh con số. Chỉ đọc kết quả đã tính ở
// self-score.ts, records.ts, program30.ts; không tính điểm lại và không thêm số nào không có trong sổ.
import { shortDay } from './habit-bento.ts';
import { dayDiff } from './habits.ts';
import { AREA_LOOK, RECORD_LOOK, plantArt, roadLook, type ProgressArt, type ProgressTone } from './progress-art.ts';
import type { P30Day, P30Season } from './program30.ts';
import type { Milestone, PersonalRecord } from './records.ts';
import { AREAS, LEVELS, type AreaKey, type AreaScore, type Badge, type SelfScore, type WeekScore, type levelOf } from './self-score.ts';

export const weekSpan = (from: string, to: string) => `Tuần ${shortDay(from)} – ${shortDay(to)}`;
/** Giữ số và đơn vị trên cùng một dòng: “còn 23 lần” không bị ngắt giữa chừng. */
export const keepUnits = (text: string) => text.replace(/(\d) (ngày|phút|giờ|ml|lần|điểm|việc|lượt|đồng|đ|tuần|tháng|buổi|nữa|trên)(?!\p{L})/gu, '$1\u00a0$2');
const number = (value: number) => value.toLocaleString('vi-VN');
const lower = (name: string) => name.charAt(0).toLocaleLowerCase('vi') + name.slice(1);

/** So với tuần trước; chưa có tuần trước thì để trống. */
export const deltaText = (delta: number | null) => delta === null ? '' : delta > 0 ? `Hơn tuần trước ${delta} điểm` : delta < 0 ? `Kém tuần trước ${-delta} điểm` : 'Bằng tuần trước';
/** Thứ Hai và thứ Ba điểm thường còn thấp vì chưa ghi gì nhiều, nên chưa nói kém tuần trước. */
export const justStarted = ({ weekEnd, deltaPrev }: Pick<SelfScore, 'weekEnd' | 'deltaPrev'>, today: string) => deltaPrev !== null && deltaPrev < 0 && dayDiff(today, weekEnd) >= 5;
/** Thứ hạng của một tuần trong tám tuần đang xem; cần ít nhất hai tuần có điểm mới so được. */
export function rankText(total: number | null, trend: readonly { total: number | null }[]) {
  const scored = trend.map(week => week.total).filter((value): value is number => value !== null);
  if (total === null || scored.length < 2) return '';
  const above = scored.filter(value => value > total).length;
  return above === 0 ? 'Cao nhất 8 tuần qua' : above === 1 ? 'Cao thứ nhì 8 tuần qua' : `Đứng thứ ${above + 1} trong 8 tuần qua`;
}

/** Một câu ngắn nói vì sao mảng có điểm đó, rút từ câu giải thích đầy đủ (câu đầy đủ vẫn nằm trong bảng của mảng). */
export function areaReason({ key, score, detail }: Pick<AreaScore, 'key' | 'score' | 'detail'>) {
  if (score === null) return 'Chưa tính tuần này';
  const two = (pattern: RegExp) => pattern.exec(detail)?.slice(1) ?? null;
  if (key === 'habits') { const hit = two(/(\d+)\/(\d+) lượt/); return hit ? `Điểm danh ${hit[0]}/${hit[1]} lượt` : detail; }
  if (key === 'money') return /đang trong nhịp/.test(detail) ? 'Chi tiêu trong nhịp tháng' : /nhanh hơn nhịp/.test(detail) ? 'Chi nhanh hơn nhịp tháng' : 'Thu chi trong tháng';
  if (key === 'home') { const hit = two(/xong (\d+) việc nhà, còn (\d+)/); return !hit ? detail : Number(hit[1]) ? `Xong ${hit[0]} việc, còn ${hit[1]} việc đến hạn` : `Xong cả ${hit[0]} việc đến hạn`; }
  if (key === 'health') { const hit = two(/ngủ trung bình (\d+) giờ (\d+)/); return hit ? `Ngủ trung bình ${hit[0]} giờ${Number(hit[1]) ? ' ' + hit[1] : ''}` : 'Nước uống, thuốc và năng lượng'; }
  const hit = two(/học (\d+) phút/);
  return hit ? `${hit[0]}/150 phút tuần này` : detail;
}

// ---- Bản tin tuần
export type StoryCard = {
  id: 'score' | 'week' | 'last' | 'best' | 'care' | 'blank' | 'rise' | 'level' | 'record' | 'road';
  tone: ProgressTone | 'red' | 'sun'; tag: string; title: string; text: string;
  /** Con số lớn và đơn vị: điểm của tuần hay của mảng, số lần điểm danh còn thiếu, phần còn lại của kỷ lục. */
  big?: { text: string; unit: string };
  /** Hình: đồng hồ có kim chỉ điểm tuần, hoặc một hình 3D. */
  art: { gauge: number } | { picture: ProgressArt };
  /** Thẻ có nút mở thẳng ứng dụng của mảng này. */
  open?: AreaKey;
};
type Level = ReturnType<typeof levelOf>;
export const levelTag = (level: Pick<Level, 'index'>) => `Cấp ${level.index + 1} trên ${LEVELS.length}`;
export const levelNext = (level: Pick<Level, 'next' | 'toNext'>) => level.next ? `Còn ${level.toNext} lần điểm danh nữa là thành ${level.next.name}.` : 'Bạn đã ở cấp cao nhất.';
const firstSentence = (text: string) => /^.+?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
const tipOf = (key: AreaKey) => AREAS.find(area => area.key === key)!.tip;

export function storyCards({ score, level, records, road, today }: { score: SelfScore; level: Level; records: readonly PersonalRecord[]; road?: { season: P30Season; day: P30Day } | null; today: string }): StoryCard[] {
  const points = (value: number) => ({ text: String(value), unit: 'điểm' }), art = { picture: plantArt(level.index) };
  const plant: StoryCard = { id: 'level', tone: 'blue', tag: levelTag(level), title: level.level.name, art, ...(level.next ? { big: { text: number(level.toNext), unit: 'lần nữa' }, text: `Điểm danh đủ là thành ${level.next.name}.` } : { text: levelNext(level) }) };
  const cards: StoryCard[] = [], past = score.trend.slice(0, -1).filter(week => week.total !== null);
  const area = (id: 'best' | 'care' | 'blank' | 'rise', tag: string, item: Pick<AreaScore, 'key' | 'score' | 'detail'>, text: string): StoryCard => {
    const look = AREA_LOOK[item.key];
    return { id, tone: look.tone, tag, title: look.name, text, art: { picture: look.art }, ...(item.score === null ? {} : { big: points(item.score) }), ...(id === 'care' || id === 'blank' ? { open: item.key } : {}) };
  };

  if (score.total === null) {
    // Lá thư nền vàng tươi cho phong bì tím nổi rõ. Ghi việc đầu tiên xong thì thẻ này thành đồng hồ điểm nền đỏ.
    cards.push(past.length
      ? { id: 'week', tone: 'sun', tag: 'Tuần mới', title: 'Tuần này chưa có điểm', text: 'Ghi một việc bất kỳ là có điểm ngay.', art: { picture: 'letter' } }
      : { id: 'week', tone: 'sun', tag: 'Bắt đầu', title: 'Bản tin đầu tiên của bạn', text: 'Ghi một việc bất kỳ, thẻ đầu tiên sẽ có điểm.', art: { picture: 'letter' } });
    const last = score.trend.at(-2)?.total ?? null;
    // Điểm tuần trước nền đỏ như đồng hồ điểm, và không trùng màu vàng của lá thư đứng ngay trước nó.
    if (last !== null) cards.push({ id: 'last', tone: 'red', tag: 'Tuần trước', title: rankText(last, past) || 'Tuần trước có điểm', big: points(last), text: 'Tuần này giữ nhịp tiếp nhé.', art: { picture: 'star' } });
    cards.push(plant);
    // Thẻ lộ trình đứng giữa cây (xanh dương) và lá thư (vàng), nên ngày nào trùng một trong hai màu đó thì dùng màu tím.
    if (road) { const look = roadLook(road.season, road.day); cards.push({ id: 'road', tone: look.tone === 'blue' || look.tone === 'yellow' ? 'violet' : look.tone, tag: `Ngày ${road.day.dayIndex} của lộ trình`, title: road.day.title, text: firstSentence(road.day.desc), art: { picture: look.art } }); }
    return cards;
  }

  cards.push({ id: 'score', tone: 'red', tag: 'Điểm tuần', big: points(score.total), art: { gauge: score.total }, ...(justStarted(score, today)
    ? { title: 'Tuần mới vừa bắt đầu', text: `Tuần trước ${score.total - score.deltaPrev!} điểm, còn ${dayDiff(today, score.weekEnd)} ngày để đuổi kịp.` }
    : { title: deltaText(score.deltaPrev) || (past.length ? 'Tuần này có điểm lại' : 'Tuần đầu tiên có điểm'), text: (rankText(score.total, score.trend) || 'Sang tuần sẽ có điểm để so sánh') + '.' }) });
  const scored = score.areas.filter(item => item.score !== null), { strongest, weakest } = score, shown = new Set<AreaKey>();
  if (strongest) { cards.push(area('best', 'Sáng nhất', strongest, areaReason(strongest) + '.')); shown.add(strongest.key); }
  else if (scored[0]) { cards.push(area('best', 'Đang có điểm', scored[0], areaReason(scored[0]) + '.')); shown.add(scored[0].key); }
  if (weakest && !shown.has(weakest.key)) { cards.push(area('care', 'Nên chăm', weakest, tipOf(weakest.key))); shown.add(weakest.key); }
  else if (!weakest) { const blank = score.areas.find(item => item.score === null); if (blank) cards.push(area('blank', 'Chưa có điểm', blank, tipOf(blank.key))); }
  const before = score.weeks.at(-2);
  const rise = score.areas.map(item => ({ item, up: (item.score ?? 0) - (before?.areas.find(other => other.key === item.key)?.score ?? Infinity) })).filter(({ item, up }) => up > 0 && !shown.has(item.key)).sort((a, b) => b.up - a.up)[0];
  if (rise) cards.push(area('rise', 'Lên nhiều nhất', rise.item, `Hơn tuần trước ${rise.up} điểm.`));
  cards.push(plant);
  const near = nearRecord(records);
  if (near) cards.push({ id: 'record', tone: 'pink', tag: 'Sắp phá kỷ lục', title: RECORD_LOOK[near.key]?.brief ?? near.title, big: recordLeft(near), text: 'Thêm chừng đó là phá kỷ\u00a0lục\u00a0cũ.', art: { picture: 'trophy' } });
  return cards;
}

// ---- Kỷ lục, huy hiệu
export const nearRecord = (records: readonly PersonalRecord[]) => records.filter(record => record.near).sort((a, b) => b.current / b.value - a.current / a.value)[0] ?? null;
/** Phần còn lại để phá một kỷ lục, viết gọn cho con số lớn; tiền tính theo nghìn hoặc triệu. */
export function recordLeft({ key, value, current }: Pick<PersonalRecord, 'key' | 'value' | 'current'>) {
  const left = value - current;
  if (key !== 'savings-month') return { text: number(left), unit: `${RECORD_LOOK[key]?.unit ?? ''} nữa`.trim() };
  return left >= 999_500 ? { text: (Math.round(left / 1e5) / 10).toLocaleString('vi-VN'), unit: 'triệu nữa' } : { text: number(Math.max(1, Math.round(left / 1000))), unit: 'nghìn nữa' };
}
/** Con số lớn của một kỷ lục; tiền từ một triệu trở lên viết gọn. */
export const recordValue = ({ key, value }: Pick<PersonalRecord, 'key' | 'value'>) => key === 'savings-month' && value >= 1e6 ? { text: (Math.round(value / 1e5) / 10).toLocaleString('vi-VN'), unit: 'tr' } : { text: number(value), unit: '' };
/** Dòng nhỏ dưới mỗi kỷ lục: còn bao nhiêu nữa là phá, đang ngang, hoặc lập ngày nào. */
export function recordNote(record: PersonalRecord) {
  const unit = RECORD_LOOK[record.key]?.unit ?? '';
  if (!record.value) return record.detail;
  if (record.near) return `Còn ${number(record.value - record.current)} ${unit} nữa là phá`;
  if (record.current >= record.value) return 'Đang ngang kỷ lục, giữ thêm chút nữa';
  return record.date ? `Lập ${record.key === 'savings-month' ? `tháng ${Number(record.date.slice(5, 7))}` : record.key.endsWith('-week') ? `tuần ${shortDay(record.date)}` : `ngày ${shortDay(record.date)}`}` : record.detail;
}
/** Kỷ lục sắp phá đứng trước, rồi tới kỷ lục đã có, cuối cùng là ô còn trống. */
export const sortRecords = (records: readonly PersonalRecord[]) => [...records].sort((a, b) => Number(b.near) - Number(a.near) || Number(b.value > 0) - Number(a.value > 0));
const part = (badge: Badge) => badge.current / badge.target;
/** Huy hiệu đã đi quá nửa đường, gần đạt nhất đứng trước. */
export const nearBadges = (list: readonly Badge[]) => list.filter(badge => !badge.unlocked && part(badge) >= .5).sort((a, b) => part(b) - part(a));

// ---- Thư, mốc đời
/** Dòng xem trước của một lá thư: điểm và mảng sáng nhất, lấy từ chính lá thư. */
export function letterLine({ body, score }: { body: string; score: number | null }) {
  const best = /mảng sáng nhất là ([^(]+) \(\d+ điểm\)/.exec(body)?.[1];
  return score === null ? 'Kỳ này dữ liệu còn thưa, Cò viết vài dòng.' : best ? `${score} điểm, sáng nhất là ${best}.` : `${score} điểm.`;
}
/** Tên mốc bỏ phần mở đầu lặp lại (“Lên cấp”, “Kỷ lục:”), vì dòng nhỏ bên dưới đã nói loại mốc. */
export const milestoneTitle = ({ id, kind, title }: Pick<Milestone, 'id' | 'kind' | 'title'>) => kind === 'level' ? title.replace(/^Lên cấp /, '') : kind === 'record' ? RECORD_LOOK[id.slice(7)]?.name ?? title : title.replace(/^(Hoàn thành mục tiêu|Hoàn thành thử thách|Xong dự án|Đã trải nghiệm): /, '');
export const milestoneKind = ({ id, kind }: Pick<Milestone, 'id' | 'kind'>) => kind === 'level' ? 'Lên cấp' : kind === 'record' ? 'Kỷ lục' : kind === 'journey' ? 'Hành trình' : id.startsWith('bucket-') ? 'Đã trải nghiệm' : id.startsWith('challenge-') ? 'Xong thử thách' : id.startsWith('project-') ? 'Xong dự án' : 'Đạt mục tiêu';

// ---- Tám tuần
/** Chiều cao năm màu trong một cột: cộng lại đúng bằng điểm của tuần, mảng chưa tính thì bỏ qua. */
export function weekStack(week: WeekScore) {
  const scored = week.areas.filter(item => item.score !== null), weight = scored.reduce((sum, item) => sum + item.weight, 0);
  return scored.map(item => ({ key: item.key, tone: AREA_LOOK[item.key].tone, height: item.weight / weight * item.score! })).filter(item => item.height > 0);
}
/** Điểm của một mảng so với tuần trước, viết nối sau con số. */
export function areaDelta(score: number | null, before: number | null) {
  if (score === null) return 'Chưa tính tuần này';
  const change = before === null ? null : score - before;
  return `${score} điểm${change === null ? '' : change > 0 ? `, hơn tuần trước ${change}` : change < 0 ? `, kém tuần trước ${-change}` : ', bằng tuần trước'}`;
}
/** Câu hứa viết gọn cho một dòng: bỏ “Tuần này mình” và dấu chấm cuối. */
export const promiseTitle = (text: string) => { const short = text.trim().replace(/^tuần này (mình|tôi|em|tớ) /iu, '').replace(/[.。]+$/, ''); return (short || text).replace(/^./u, letter => letter.toLocaleUpperCase('vi')); };
export const areaInSentence = (key: AreaKey) => lower(AREA_LOOK[key].name);
export { plantArt };
