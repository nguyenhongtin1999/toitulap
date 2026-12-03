// Góc Bình Yên (ported from the package's PeaceSection, calm_sessions, calm_week_goal_minutes, calm_quotes
// and calm_corners): bài thở theo nhịp, thiền dẫn bằng chữ, phiên theo chủ đích, câu chữ chữa lành,
// góc riêng, mục tiêu phút mỗi tuần và xu hướng. Phiên chỉ lưu loại, thời lượng, cảm xúc trước, mức yên sau.
import type { CalmCorner, CalmLog, CalmSettings, LifeChange, LifeItem } from './life-spaces.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[], kind: string): Row<T>[] => items.filter(i => i.kind === kind).map(i => ({ id: i.id, day: i.day, data: i.data as unknown as T }));
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const addDays = (day: string, n: number) => new Date(Date.parse(day + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const mondayOf = (day: string) => addDays(day, -((new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7));

export const MOOD_LEVELS = [{ value: 1, label: 'Rất tệ', face: '😖' }, { value: 2, label: 'Tệ', face: '🙁' }, { value: 3, label: 'Bình thường', face: '😐' }, { value: 4, label: 'Tốt', face: '🙂' }, { value: 5, label: 'Rất tốt', face: '😄' }] as const;
export const PEACE_LABELS = ['', 'Vẫn còn căng', 'Hơi căng', 'Bình thường', 'Khá yên', 'Rất yên'] as const;
export const KIND_LABELS: Record<CalmLog['kind'], string> = { breath: 'Thở', meditation: 'Thiền dẫn', guided: 'Phiên chủ đích', scene: 'Âm thanh' };

// ---------------------------------------------------------------- Hơi thở
export const BREATH_PATTERNS = [
  { key: 'box', label: 'Thở hộp 4-4-4-4', hint: 'Hít 4 · giữ 4 · thở 4 · giữ 4. Đều nhịp, dễ bám theo', phases: [{ label: 'Hít vào', sec: 4, scale: 1.3 }, { label: 'Giữ', sec: 4, scale: 1.3 }, { label: 'Thở ra', sec: 4, scale: 1 }, { label: 'Giữ', sec: 4, scale: 1 }] },
  { key: '478', label: 'Thở 4-7-8', hint: 'Hít 4 · giữ 7 · thở ra dài 8. Hợp trước khi ngủ', phases: [{ label: 'Hít vào', sec: 4, scale: 1.3 }, { label: 'Giữ', sec: 7, scale: 1.3 }, { label: 'Thở ra', sec: 8, scale: 1 }] },
  { key: 'even', label: 'Thở đều 5-5', hint: 'Hít 5 · thở 5. Nhịp tự nhiên, nhẹ nhàng', phases: [{ label: 'Hít vào', sec: 5, scale: 1.3 }, { label: 'Thở ra', sec: 5, scale: 1 }] },
] as const;
export type BreathKey = typeof BREATH_PATTERNS[number]['key'];
export const breathPattern = (key: string) => BREATH_PATTERNS.find(p => p.key === key) ?? BREATH_PATTERNS[2];
export const cycleSeconds = (key: string) => breathPattern(key).phases.reduce((n, p) => n + p.sec, 0);
// Vị trí trong bài thở sau `elapsed` giây: pha hiện tại, số giây còn của pha, độ phồng (nội suy), vòng thứ mấy.
export function breathAt(key: string, elapsed: number) {
  const p = breathPattern(key), cycle = cycleSeconds(key), t = ((elapsed % cycle) + cycle) % cycle;
  let acc = 0, prevScale: number = p.phases[p.phases.length - 1].scale;
  for (const ph of p.phases) {
    if (t < acc + ph.sec) { const f = (t - acc) / ph.sec; return { phase: ph.label, left: Math.ceil(acc + ph.sec - t), scale: prevScale + (ph.scale - prevScale) * f, round: Math.floor(elapsed / cycle) + 1 }; }
    acc += ph.sec; prevScale = ph.scale;
  }
  return { phase: p.phases[0].label, left: p.phases[0].sec, scale: 1, round: 1 };
}

// ---------------------------------------------------------------- Thiền dẫn bằng chữ
export const MEDITATIONS = [
  { key: 'tha-long', label: 'Thả lỏng cơ thể', hint: 'Lần lượt thả lỏng từng vùng, hợp lúc vừa xong việc', paras: [
    { text: 'Tìm một tư thế thoải mái. Ngồi hay nằm đều được. Nhắm mắt lại nếu bạn muốn.', sec: 12 },
    { text: 'Hít vào chậm qua mũi, thở ra nhẹ qua miệng. Không cần cố, chỉ để hơi thở dài ra một chút.', sec: 14 },
    { text: 'Đưa sự chú ý lên khuôn mặt. Thả lỏng trán, hai hàng mày, quai hàm. Để lưỡi nằm yên.', sec: 14 },
    { text: 'Xuống đến cổ và vai. Mỗi lần thở ra, để vai hạ xuống thêm một chút.', sec: 14 },
    { text: 'Xuống đến hai cánh tay, bàn tay. Các ngón tay mềm ra, không cần nắm giữ điều gì.', sec: 14 },
    { text: 'Xuống đến đôi chân. Từ đùi, đầu gối, đến từng ngón chân: tất cả đều được nghỉ ngơi.', sec: 15 },
    { text: 'Cả cơ thể đang được đỡ bởi mặt đất bên dưới. Bạn không cần cố gắng gì thêm. Chỉ thở, và ở yên đây một lúc.', sec: 16 },
  ] },
  { key: 'dem-hoi-tho', label: 'Đếm hơi thở', hint: 'Đếm từng hơi thở để tâm trí neo lại ở hiện tại', paras: [
    { text: 'Ngồi yên và để hơi thở diễn ra tự nhiên. Không cần điều khiển, chỉ quan sát.', sec: 13 },
    { text: 'Khi thở vào, thầm đếm “một”. Khi thở ra, thầm đếm “hai”. Cứ thế, chậm rãi.', sec: 15 },
    { text: 'Đếm đến mười, rồi bắt đầu lại từ một. Nếu lạc mất con số, nhẹ nhàng quay về một. Không sao cả.', sec: 16 },
    { text: 'Mỗi con số là một bước chân nhỏ đưa bạn về với hiện tại.', sec: 12 },
    { text: 'Nếu một ý nghĩ ghé qua, cứ để nó đi ngang như một đám mây. Rồi quay lại với con số tiếp theo.', sec: 15 },
    { text: 'Thêm vài hơi thở nữa… rồi từ từ mở mắt khi bạn sẵn sàng.', sec: 12 },
  ] },
  { key: 'quet-co-the', label: 'Quét cơ thể', hint: 'Đưa sự chú ý đi khắp cơ thể, từ đỉnh đầu đến bàn chân', paras: [
    { text: 'Bắt đầu từ đỉnh đầu. Đưa sự chú ý của bạn đến đó, và thở chậm.', sec: 13 },
    { text: 'Di chuyển xuống khuôn mặt: trán, mắt, má, môi. Nơi nào đang căng, hãy thở vào nơi đó và thả lỏng khi thở ra.', sec: 17 },
    { text: 'Xuống cổ và vai, nơi gánh nhiều nhất trong ngày. Thở ra, và để vai mềm xuống.', sec: 15 },
    { text: 'Đi dọc hai cánh tay xuống tận đầu ngón tay. Cảm nhận hơi ấm đang chảy ở đó.', sec: 15 },
    { text: 'Qua ngực và bụng. Ngực phập phồng theo hơi thở, bụng mềm và yên.', sec: 14 },
    { text: 'Xuống đôi chân, đến tận bàn chân chạm đất. Cảm ơn cơ thể đã đưa bạn đi qua một ngày nữa.', sec: 16 },
  ] },
] as const;
export const meditation = (key: string) => MEDITATIONS.find(m => m.key === key) ?? MEDITATIONS[0];
export const meditationSeconds = (key: string) => meditation(key).paras.reduce((n, p) => n + p.sec, 0);
export function meditationAt(key: string, elapsed: number) {
  const m = meditation(key); let acc = 0;
  for (let i = 0; i < m.paras.length; i++) { if (elapsed < acc + m.paras[i].sec) return { index: i, text: m.paras[i].text, done: false }; acc += m.paras[i].sec; }
  return { index: m.paras.length - 1, text: m.paras[m.paras.length - 1].text, done: true };
}

// ---------------------------------------------------------------- Phiên theo chủ đích
export const CALM_SOUND_LABELS: Record<CalmCorner['sound'], string> = { rain: 'Mưa', ocean: 'Sóng biển', fire: 'Lửa tí tách', soft: 'Nền trầm', fan: 'Quạt nhẹ' };
export type GuidedStep = { type: 'scene'; label: string; sound: CalmCorner['sound']; seconds: number } | { type: 'release'; label: string } | { type: 'breath'; label: string; pattern: BreathKey; cycles: number } | { type: 'sleep'; label: string; sound: CalmCorner['sound']; seconds: number };
export const GUIDED_PRESETS = [
  { key: 'buong-bo', label: 'Buông bỏ', hint: 'Nghe mưa, thả trôi điều nặng lòng, rồi khép lại bằng hơi thở 4-7-8.' },
  { key: 'ngu-ngon', label: 'Ngủ ngon', hint: 'Thở 4-7-8 rồi nghe sóng biển nhỏ dần và tự tắt hẳn, không chuông báo.' },
  { key: 'tinh-tam', label: 'Tĩnh tâm buổi sáng', hint: 'Một phút nền trầm và thở đều 5-5 để bắt đầu ngày mới thật yên.' },
  { key: 'sau-ngay-dai', label: 'Sau ngày dài', hint: 'Lửa tí tách và thở hộp 4-4-4-4, khép lại một ngày dài.' },
] as const;
export type PresetKey = typeof GUIDED_PRESETS[number]['key'];
export function guidedSteps(preset: string, sleepMinutes = 10): GuidedStep[] {
  switch (preset) {
    case 'buong-bo': return [{ type: 'scene', label: 'Nghe mưa', sound: 'rain', seconds: 60 }, { type: 'release', label: 'Thả trôi điều nặng lòng' }, { type: 'breath', label: 'Thở 4-7-8', pattern: '478', cycles: 4 }];
    case 'ngu-ngon': return [{ type: 'breath', label: 'Thở 4-7-8', pattern: '478', cycles: 3 }, { type: 'sleep', label: 'Chìm vào giấc ngủ', sound: 'ocean', seconds: sleepMinutes * 60 }];
    case 'tinh-tam': return [{ type: 'scene', label: 'Một phút yên', sound: 'soft', seconds: 60 }, { type: 'breath', label: 'Thở đều 5-5', pattern: 'even', cycles: 6 }];
    default: return [{ type: 'scene', label: 'Bên lửa ấm', sound: 'fire', seconds: 90 }, { type: 'breath', label: 'Thở hộp 4-4-4-4', pattern: 'box', cycles: 4 }];
  }
}
export const stepSeconds = (s: GuidedStep) => s.type === 'breath' ? cycleSeconds(s.pattern) * s.cycles : s.type === 'release' ? 0 : s.seconds;
// Bước ru ngủ: âm lượng giữ nguyên tới 60% thời gian rồi nhỏ dần về 0.
export const sleepVolume = (base: number, elapsed: number, total: number) => total <= 0 ? 0 : elapsed < total * 0.6 ? base : Math.max(0, base * (1 - (elapsed - total * 0.6) / (total * 0.4)));

// ---------------------------------------------------------------- Câu chữ chữa lành
export const CALM_QUOTES = [
  'Hít vào thật chậm… mình đang ở đây, ngay lúc này.',
  'Thở ra… thả lỏng vai, thả lỏng hàm, thả lỏng lòng mình.',
  'Không cần giải quyết mọi thứ trong tối nay. Nghỉ một chút cũng là đang đi tiếp.',
  'Tâm mình như mặt nước: càng yên, càng soi rõ.',
  'Mọi cơn sóng rồi sẽ qua. Mình chỉ cần ngồi yên và thở.',
  'Hôm nay mình đã cố gắng đủ rồi. Giờ là lúc để yên cho mình.',
  'Buông xuống một điều nặng lòng, lòng sẽ nhẹ đi một chút.',
  'Chậm lại một nhịp, nghe tiếng mưa, nghe chính mình.',
  'Bình yên không ở đâu xa. Nó bắt đầu từ một hơi thở chậm.',
  'Mình không cần mạnh mẽ mọi lúc. Mềm lại cũng là một cách lành.',
  'Như lửa ấm dần trong đêm, lòng mình cũng ấm lại từng chút.',
  'Đêm nay, để mọi lo toan ngủ yên ngoài cửa.',
];
export const customQuotes = (items: readonly LifeItem[]) => of<{ text: string }>(items, 'calmquote').map(r => ({ id: r.id, text: r.data.text }));
export const quoteChange = (text: string): LifeChange => ({ id: rid('cq'), kind: 'calmquote', day: null, data: { text: text.trim().slice(0, 200) } });

// ---------------------------------------------------------------- Góc riêng
export const corners = (items: readonly LifeItem[]) => of<CalmCorner>(items, 'calmcorner').map(r => ({ id: r.id, c: r.data })).sort((a, b) => a.c.name.localeCompare(b.c.name, 'vi'));
export const cornerChange = (id: string | null, c: CalmCorner): LifeChange => ({ id: id ?? rid('cc'), kind: 'calmcorner', day: null, data: c as unknown as Record<string, unknown> });

// ---------------------------------------------------------------- Ghi phiên, tuần, xu hướng
export const calmLogChange = (day: string, log: CalmLog): LifeChange => ({ id: rid('cl'), kind: 'calmlog', day, data: { ...log, seconds: Math.max(10, Math.min(14400, Math.round(log.seconds))) } as unknown as Record<string, unknown> });
export const calmSettings = (items: readonly LifeItem[]): CalmSettings => (items.find(i => i.id === 'cg-settings')?.data as unknown as CalmSettings | undefined) ?? { weekGoal: null };
export const calmSettingsChange = (s: CalmSettings): LifeChange => s.weekGoal === null ? { id: 'cg-settings', deleted: true } : { id: 'cg-settings', kind: 'calmset', day: null, data: s as unknown as Record<string, unknown> };
export const calmLogs = (items: readonly LifeItem[]) => of<CalmLog>(items, 'calmlog').filter(r => r.day).sort((a, b) => b.day!.localeCompare(a.day!) || b.id.localeCompare(a.id));
const minutesBetween = (rows: Row<CalmLog>[], from: string, to: string) => Math.round(rows.filter(r => r.day! >= from && r.day! <= to).reduce((n, r) => n + r.data.seconds, 0) / 60);

export function calmWeek(items: readonly LifeItem[], today: string) {
  const rows = calmLogs(items), monday = mondayOf(today), goal = calmSettings(items).weekGoal;
  const minutes = minutesBetween(rows, monday, addDays(monday, 6)), sessions = rows.filter(r => r.day! >= monday && r.day! <= today).length;
  // Chuỗi tuần đạt mục tiêu: tính từ tuần trước trở về; tuần này đạt thì cộng thêm.
  let streak = 0;
  if (goal) { for (let w = 1; w <= 104; w++) { const m = addDays(monday, -7 * w); if (minutesBetween(rows, m, addDays(m, 6)) >= goal) streak++; else break; } if (minutes >= goal) streak++; }
  return { monday, minutes, sessions, goal, pct: goal ? Math.min(100, Math.round(minutes / goal * 100)) : null, met: goal !== null && minutes >= goal, streak };
}

export function calmTrends(items: readonly LifeItem[], today: string) {
  const rows = calmLogs(items), monday = mondayOf(today);
  const weeks = Array.from({ length: 8 }, (_, i) => { const m = addDays(monday, -7 * (7 - i)); return { monday: m, minutes: minutesBetween(rows, m, addDays(m, 6)) }; });
  const avg = (xs: number[]) => xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length * 10) / 10 : null;
  const byKind = (Object.keys(KIND_LABELS) as CalmLog['kind'][]).map(k => { const list = rows.filter(r => r.data.kind === k); return { kind: k, label: KIND_LABELS[k], count: list.length, minutes: Math.round(list.reduce((n, r) => n + r.data.seconds, 0) / 60), peace: avg(list.map(r => r.data.peaceAfter).filter((x): x is number => x !== null)) }; }).filter(k => k.count);
  const paired = rows.filter(r => r.data.moodBefore !== null && r.data.peaceAfter !== null);
  const details = new Map<string, number>(); for (const r of rows) if (r.data.detail) details.set(r.data.detail, (details.get(r.data.detail) ?? 0) + 1);
  const top = [...details.entries()].sort((a, b) => b[1] - a[1])[0] ?? null;
  return { weeks, total: rows.length, totalMinutes: Math.round(rows.reduce((n, r) => n + r.data.seconds, 0) / 60), byKind, before: avg(paired.map(r => r.data.moodBefore!)), after: avg(paired.map(r => r.data.peaceAfter!)), paired: paired.length, top: top ? { key: top[0], count: top[1] } : null };
}
// Tên hiển thị cho phần chi tiết của phiên (bài thở, bài thiền, phiên chủ đích, âm thanh).
export function detailLabel(log: CalmLog) {
  if (log.kind === 'breath') return breathPattern(log.detail).label;
  if (log.kind === 'meditation') return meditation(log.detail).label;
  if (log.kind === 'guided') return GUIDED_PRESETS.find(p => p.key === log.detail)?.label ?? 'Phiên chủ đích';
  // Một bản trộn ghi "rain-ocean-pad": hai lớp âm và đệm nhạc.
  if (log.detail.includes('-')) return log.detail.split('-').map(k => k === 'pad' ? 'đệm nhạc' : CALM_SOUND_LABELS[k as CalmCorner['sound']] ?? 'âm thanh').join(' + ');
  return CALM_SOUND_LABELS[log.detail as CalmCorner['sound']] ?? 'Âm thanh';
}
export const fmtMinutes = (seconds: number) => seconds < 60 ? `${seconds} giây` : `${Math.round(seconds / 60)} phút`;
export const fmtClock = (seconds: number) => `${Math.floor(Math.max(0, seconds) / 60)}:${String(Math.floor(Math.max(0, seconds) % 60)).padStart(2, '0')}`;
