// Màu và hình 3D của trang Tiến độ: mỗi mảng, nhóm huy hiệu, kỷ lục, mốc và mỗi ngày của Lộ trình 30 ngày có một màu, một hình.
// Hình riêng của trang nằm ở public/progress-art, mỗi hình hai cỡ: <tên>-v1.webp (640px) và <tên>-s-v1.webp (192px, cho ô nhỏ).
// Hình đã có sẵn ở trang Thói quen (public/habit-art) thì dùng lại, không chép thêm tệp.
import type { HabitArt, QuitArt, SceneArt } from './habit-art.ts';
import type { P30Season } from './program30.ts';
import type { Milestone } from './records.ts';
import { LEVELS, type AreaKey, type BadgeGroup } from './self-score.ts';

export type ProgressTone = 'violet' | 'yellow' | 'blue' | 'coral' | 'mint' | 'pink';
export type MedalTone = ProgressTone | 'locked';

export const PROGRESS_ART = ['calendar', 'savings', 'house', 'heart', 'book', 'trophy', 'letter', 'letter-open', 'photos', 'chart', 'idea', 'promise', 'flag', 'target', 'papers', 'bill', 'helmet', 'star', 'cards', 'weather', 'fridge',
  'plant-1', 'plant-2', 'plant-3', 'plant-4', 'plant-5', 'plant-6'] as const;
type OwnArt = typeof PROGRESS_ART[number];
type SharedArt = Extract<HabitArt | QuitArt | SceneArt, 'water' | 'clean' | 'call' | 'sleep' | 'clock' | 'gym' | 'run' | 'calm' | 'shopping' | 'cook' | 'study' | 'screen-time' | 'phone-off' | 'calendar-empty' | 'plant' | 'journal' | 'shield' | 'loop'>;
export type ProgressArt = OwnArt | SharedArt;

const own = new Set<string>(PROGRESS_ART);
export const progressArtSrc = (art: ProgressArt, small = false) => `/${own.has(art) ? 'progress-art' : 'habit-art'}/${art}${small ? '-s' : ''}-v1.webp`;
/** Lớp hình rời: mặt và kim của đồng hồ điểm, cây đứng cùng một khung cho sáu cấp, huy chương, cột của bậc thang. */
export const progressLayer = (name: 'gauge' | 'gauge-needle' | `level-${number}` | `medal-${MedalTone}` | 'step' | 'step-now') => `/progress-art/${name}-v1.webp`;
export const plantArt = (level: number) => `plant-${Math.min(LEVELS.length, Math.max(1, level + 1))}` as ProgressArt;

type Look = { tone: ProgressTone; art: ProgressArt };
/** Năm mảng của Điểm Tự Lập: tên gọi gọn trên trang này, nút mở đúng ứng dụng. */
export const AREA_LOOK: Record<AreaKey, Look & { name: string; short: string; open: string }> = {
  habits: { tone: 'violet', art: 'calendar', name: 'Thói quen', short: 'Thói quen', open: 'Mở Thói quen' },
  money: { tone: 'yellow', art: 'savings', name: 'Tiền bạc', short: 'Tiền bạc', open: 'Mở Ví' },
  home: { tone: 'blue', art: 'house', name: 'Nhà cửa', short: 'Nhà cửa', open: 'Mở Việc nhà' },
  health: { tone: 'coral', art: 'heart', name: 'Sức khoẻ', short: 'Sức khoẻ', open: 'Mở Sức khoẻ' },
  learning: { tone: 'mint', art: 'book', name: 'Học & đọc', short: 'Học', open: 'Mở Học tập' },
};
export const GROUP_LOOK: Record<BadgeGroup, Look> = {
  habits: { tone: 'violet', art: 'calendar' }, money: { tone: 'yellow', art: 'savings' }, home: { tone: 'blue', art: 'house' }, health: { tone: 'coral', art: 'heart' },
  learning: { tone: 'mint', art: 'book' }, goals: { tone: 'pink', art: 'target' }, life: { tone: 'blue', art: 'photos' }, score: { tone: 'yellow', art: 'star' },
};
/** Kỷ lục: tên ngắn hơn tên trong sổ để vừa một ô nhỏ, tên gọn nhất cho thẻ của bản tin tuần, kèm đơn vị. */
export const RECORD_LOOK: Record<string, Look & { name: string; brief: string; unit: string }> = {
  'habit-streak': { tone: 'violet', art: 'calendar', name: 'Chuỗi thói quen dài nhất', brief: 'Chuỗi thói quen', unit: 'ngày' },
  'perfect-days': { tone: 'yellow', art: 'star', name: 'Chuỗi ngày trọn vẹn', brief: 'Ngày trọn vẹn', unit: 'ngày' },
  'savings-month': { tone: 'yellow', art: 'savings', name: 'Tháng để dành nhiều nhất', brief: 'Để dành tháng này', unit: 'đồng' },
  'nospend-streak': { tone: 'pink', art: 'shopping', name: 'Chuỗi ngày không chi', brief: 'Ngày không chi', unit: 'ngày' },
  'quit-streak': { tone: 'blue', art: 'shield', name: 'Chuỗi ngày không trượt', brief: 'Ngày không trượt', unit: 'ngày' },
  'water-day': { tone: 'blue', art: 'water', name: 'Ngày uống nhiều nước nhất', brief: 'Uống nước', unit: 'ml' },
  'workout-week': { tone: 'coral', art: 'run', name: 'Tuần tập nhiều nhất', brief: 'Tập luyện', unit: 'phút' },
  'reading-week': { tone: 'mint', art: 'book', name: 'Tuần đọc nhiều nhất', brief: 'Đọc sách', unit: 'phút' },
};

// Lộ trình 30 ngày: hình theo đúng việc của từng ngày, màu theo mảng của ngày đó.
const ROAD: Record<P30Season, readonly ProgressArt[]> = {
  s1: ['calendar', 'journal', 'water', 'clean', 'book', 'papers', 'call', 'savings', 'sleep', 'idea', 'clock', 'fridge', 'bill', 'gym', 'calm', 'cards', 'helmet', 'journal', 'shopping', 'cook', 'weather', 'journal', 'study', 'chart', 'calendar-empty', 'plant', 'screen-time', 'photos', 'letter', 'flag'],
  s2: ['loop', 'target', 'sleep', 'clean', 'book', 'shield', 'call', 'chart', 'letter', 'clock', 'fridge', 'bill', 'run', 'calm', 'cards', 'helmet', 'letter-open', 'shopping', 'cook', 'phone-off', 'promise', 'study', 'savings', 'calendar-empty', 'house', 'water', 'photos', 'weather', 'calm', 'trophy'],
};
const ROAD_TONE: Record<string, ProgressTone> = { 'Thói quen': 'violet', 'Tiền bạc': 'yellow', 'Sức khoẻ': 'coral', 'Nhà cửa': 'blue', 'Học tập': 'mint', 'Giấy tờ & xe': 'blue', 'Quan hệ': 'pink', 'Kỹ năng sống': 'yellow', 'Tâm hồn': 'pink' };
export const roadLook = (season: P30Season, day: { dayIndex: number; area: string }): Look => ({ tone: ROAD_TONE[day.area] ?? 'violet', art: ROAD[season][day.dayIndex - 1] ?? 'flag' });

/** Mốc đời: lên cấp có cây của cấp đó, kỷ lục lấy hình của kỷ lục, mục tiêu là bia bắn, điều đã trải nghiệm là tấm ảnh. */
export function milestoneLook({ id, kind }: Pick<Milestone, 'id' | 'kind'>): Look {
  if (kind === 'level') return { tone: 'mint', art: plantArt(Number(id.slice(6)) || 0) };
  if (kind === 'record') { const look = RECORD_LOOK[id.slice(7)]; return look ? { tone: look.tone, art: look.art } : { tone: 'yellow', art: 'trophy' }; }
  if (kind === 'journey') return { tone: 'blue', art: 'flag' };
  return id.startsWith('bucket-') ? { tone: 'pink', art: 'photos' } : { tone: 'coral', art: 'target' };
}
