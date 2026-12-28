// Lộ trình 30 ngày tự lập, mùa 1 và mùa 2 (ported from the package's program_30 / program_30_s2).
// Day N opens on start + N − 1. A day is done when the app sees the matching record on that very
// date, or when it is marked by hand; hand marks go to the earliest open day only, so a missed day
// is caught up in order and nothing is done ahead.
import type { LifeChange, LifeItem, Program30Run } from './life-spaces.ts';
export type { Program30Run } from './life-spaces.ts';
import { addDays } from './health-records.ts';

export type P30Signal = 'habit' | 'expense' | 'water' | 'water2' | 'chore' | 'reading' | 'contact' | 'sleep' | 'learned' | 'workout' | 'mood' | 'oneline' | 'gratitude' | 'nospend' | 'screentime' | 'course' | 'investment' | 'vehicle' | 'daynote' | 'plant' | 'cooked';
export type P30Target = { app: string; view?: string };
export type P30Task = { area: string; title: string; desc: string; target: P30Target; signal: P30Signal | null };
export type P30Season = 's1' | 's2';
const t = (area: string, title: string, desc: string, app: string, view: string | undefined, signal: P30Signal | null): P30Task => ({ area, title, desc, target: view ? { app, view } : { app }, signal });

export const P30_TASKS: Record<P30Season, P30Task[]> = {
  s1: [
    t('Thói quen', 'Điểm danh một thói quen', 'Mở Thói quen và điểm danh ít nhất một thói quen hôm nay. Bắt đầu hành trình bằng nhịp sống đều đặn.', 'habits', undefined, 'habit'),
    t('Tiền bạc', 'Ghi lại mọi khoản chi hôm nay', 'Mở Ví tự lập và ghi các khoản chi của hôm nay. Biết tiền đi đâu là bước đầu của tự chủ.', 'money', 'ledger', 'expense'),
    t('Sức khoẻ', 'Uống đủ nước', 'Ghi nước uống trong ngày, hướng tới khoảng 1,5 lít trở lên.', 'meal', 'water', 'water'),
    t('Nhà cửa', 'Hoàn thành một việc nhà', 'Chọn một việc nhà đến hạn và đánh dấu xong. Nhà gọn thì đầu óc cũng gọn.', 'homecare', 'chores', 'chore'),
    t('Học tập', 'Đọc sách một phiên', 'Đọc một cuốn trong Học & mục tiêu và ghi lại phiên đọc. 10 phút cũng tính.', 'growth', 'books', 'reading'),
    t('Giấy tờ & xe', 'Rà soát giấy tờ sắp hết hạn', 'Mở Giấy tờ, xem có giấy tờ hay bảo hành nào sắp hết hạn và ghi chú việc cần làm tiếp.', 'documents', 'warranty', null),
    t('Quan hệ', 'Liên lạc với một người thân', 'Gọi hoặc nhắn cho một người bạn muốn giữ liên lạc, rồi ghi lại trong Giữ liên lạc.', 'people', undefined, 'contact'),
    t('Tiền bạc', 'Bỏ tiền vào một quỹ', 'Bỏ một khoản, dù nhỏ, vào quỹ dự phòng hoặc hũ tiết kiệm trong Ví tự lập.', 'money', 'fund', null),
    t('Sức khoẻ', 'Ghi giấc ngủ đêm qua', 'Ghi giờ ngủ đêm qua trong Sổ sức khoẻ để bắt đầu thấy nhịp nghỉ ngơi của mình.', 'health', 'sleep', 'sleep'),
    t('Kỹ năng sống', 'Học một điều mới', 'Học một điều nhỏ hôm nay rồi ghi vào phần “Hôm nay học được” của Viết buổi tối.', 'today', undefined, 'learned'),
    t('Thói quen', 'Một phiên tập trung sâu', 'Ở trang Việc, chạm Bắt đầu ở việc quan trọng nhất rồi chọn 25 phút.', 'tasks', undefined, null),
    t('Nhà cửa', 'Kiểm tra tủ lạnh', 'Mở Tủ lạnh trong Ăn uống, xem món nào sắp hết hạn và tính dùng trước.', 'meal', 'pantry', null),
    t('Tiền bạc', 'Xem hoá đơn sắp đến hạn', 'Rà các hoá đơn trong tháng để chuẩn bị tiền trước, khỏi bị bất ngờ.', 'money', 'bill', null),
    t('Sức khoẻ', 'Tập luyện một buổi', 'Tập một buổi bất kỳ: chạy bộ, gym, yoga hay đi bộ, rồi ghi vào Sổ tập luyện.', 'health', 'workout', 'workout'),
    t('Tâm hồn', 'Một khoảng thả lỏng', 'Mở Tâm trạng > Thả lỏng, dành vài phút thở chậm cho mình.', 'mood', 'relax', null),
    t('Học tập', 'Ôn thẻ ghi nhớ', 'Mở Thẻ ghi nhớ và ôn một lượt các thẻ đến hạn hôm nay.', 'growth', 'cards', null),
    t('Giấy tờ & xe', 'Chăm sóc xe', 'Ghi một lần bảo dưỡng hoặc đổ xăng trong Sổ xe, hoặc xem kỳ bảo dưỡng tiếp theo.', 'transport', 'garage', 'vehicle'),
    t('Quan hệ', 'Viết 3 điều biết ơn', 'Viết 3 điều tốt của hôm nay trong Viết buổi tối. Nhỏ thôi cũng được, miễn là thật lòng.', 'today', undefined, 'gratitude'),
    t('Tiền bạc', 'Một ngày không chi tiêu linh tinh', 'Hôm nay không mua gì ngoài nhu yếu phẩm, rồi đánh dấu ngày không chi trong Tiết kiệm.', 'money', 'saving', 'nospend'),
    t('Nhà cửa', 'Xếp thực đơn một bữa', 'Mở Thực đơn trong Ăn uống và chọn món cho một bữa trong tuần.', 'meal', 'plan', null),
    t('Sức khoẻ', 'Gọi tên cảm xúc hôm nay', 'Dừng lại một nhịp và ghi cảm xúc hôm nay trong Tâm trạng.', 'mood', 'feelings', 'mood'),
    t('Kỹ năng sống', 'Nhật ký một dòng', 'Tóm tắt hôm nay trong đúng một dòng ở Viết buổi tối. Sau này đọc lại sẽ thấy mình đã đi xa thế nào.', 'today', undefined, 'oneline'),
    t('Học tập', 'Luyện kỹ năng 15 phút', 'Luyện một kỹ năng đang học khoảng 15 phút và ghi buổi luyện trong Khoá học.', 'growth', 'courses', 'course'),
    t('Tiền bạc', 'Cập nhật giá trị đầu tư', 'Mở Tài sản > Đầu tư và cập nhật giá trị hiện tại cho một khoản đang giữ.', 'money', 'wealth', 'investment'),
    t('Thói quen', 'Lên kế hoạch ngày mai', 'Ghi 1–3 việc chính cho ngày mai vào Việc, sáng mai dậy là biết làm gì.', 'tasks', undefined, null),
    t('Nhà cửa', 'Chăm một cây trong nhà', 'Tưới hoặc bón cho một cây và ghi lại trong Sổ nhà.', 'homecare', 'homebook', 'plant'),
    t('Sức khoẻ', 'Ghi giờ dùng điện thoại', 'Xem báo cáo màn hình trên điện thoại và ghi tổng thời gian hôm nay trong Thói quen.', 'habits', 'screen', 'screentime'),
    t('Quan hệ', 'Ghi lại một ký ức đẹp', 'Viết một ký ức đẹp vào Ký ức & bài học để giữ lại khoảnh khắc đáng nhớ.', 'reflect', 'memories', null),
    t('Kỹ năng sống', 'Viết thư cho mình sau 3 tháng', 'Viết một lá thư gửi chính mình trong Ký ức & bài học: đang lo gì, mong gì.', 'reflect', 'letters', null),
    t('Tâm hồn', 'Tổng kết hành trình 30 ngày', 'Viết vài dòng trong Viết buổi tối: điều thay đổi rõ nhất ở bạn sau 30 ngày tự lập.', 'today', undefined, 'daynote'),
  ],
  s2: [
    t('Thói quen', 'Giữ chuỗi thói quen khó nhất', 'Chọn thói quen bạn hay bỏ nhất và điểm danh nó hôm nay. Mùa 2 bắt đầu ở chỗ khó nhất.', 'habits', undefined, 'habit'),
    t('Tiền bạc', 'Đặt hạn mức cho một danh mục', 'Đặt hạn mức tháng cho danh mục bạn hay vượt nhất (ăn uống, mua sắm…) để app canh giúp.', 'money', 'budget', null),
    t('Sức khoẻ', 'Ghi giấc ngủ kèm chất lượng', 'Ghi giấc ngủ đêm qua và chấm chất lượng giấc ngủ trong Sổ sức khoẻ.', 'health', 'sleep', 'sleep'),
    t('Nhà cửa', 'Dọn sâu một phòng', 'Chọn một phòng, lau kỹ và dọn góc khuất, rồi đánh dấu việc nhà khi xong.', 'homecare', 'chores', 'chore'),
    t('Học tập', 'Một phiên đọc dài 30 phút', 'Đọc liền khoảng 30 phút và ghi phiên đọc, sâu hơn nhịp đọc ngắn của mùa 1.', 'growth', 'books', 'reading'),
    t('Giấy tờ & xe', 'Rà bảo hành thiết bị', 'Kiểm tra hạn bảo hành các thiết bị đắt tiền và ghi chú món sắp hết bảo hành.', 'documents', 'warranty', null),
    t('Quan hệ', 'Hẹn gặp trực tiếp một người', 'Hẹn gặp một người bạn hoặc người thân, rồi ghi lại trong Giữ liên lạc.', 'people', undefined, 'contact'),
    t('Tiền bạc', 'Cập nhật mọi khoản đầu tư', 'Cập nhật giá trị hiện tại cho mọi khoản đang giữ để tài sản ròng đúng hơn.', 'money', 'wealth', 'investment'),
    t('Kỹ năng sống', 'Viết thư gửi tương lai', 'Viết một lá thư gửi chính mình sau 3–6 tháng: đang lo gì, mong gì, hứa gì.', 'reflect', 'letters', null),
    t('Thói quen', 'Một phiên tập trung 50 phút', 'Ở trang Việc, chạm Bắt đầu ở việc quan trọng nhất, chọn 25 phút. Hết giờ, chạm Làm tiếp để làm thêm 25 phút.', 'tasks', undefined, null),
    t('Nhà cửa', 'Xử lý món sắp hết hạn', 'Mở Tủ lạnh, chọn một món sắp hết hạn và nấu hoặc xử lý trước.', 'meal', 'pantry', null),
    t('Tiền bạc', 'Rà soát gói đăng ký', 'Gói nào không còn dùng thì huỷ, gói nào sắp gia hạn thì cân nhắc trước khi bị trừ tiền.', 'money', 'recurring', null),
    t('Sức khoẻ', 'Một buổi tập dài hơn thường lệ', 'Tập dài hoặc khó hơn nhịp thường ngày một chút và ghi vào Sổ tập luyện.', 'health', 'workout', 'workout'),
    t('Tâm hồn', 'Thả lỏng 10 phút', 'Mở Tâm trạng > Thả lỏng và ngồi yên lâu hơn mùa 1.', 'mood', 'relax', null),
    t('Học tập', 'Ôn sạch thẻ đến hạn', 'Ôn cho tới khi không còn thẻ nào đến hạn hôm nay.', 'growth', 'cards', null),
    t('Giấy tờ & xe', 'Lên lịch bảo dưỡng xe', 'Xem kỳ bảo dưỡng hoặc đăng kiểm tiếp theo trong Sổ xe và ghi mốc nhắc.', 'transport', 'garage', 'vehicle'),
    t('Quan hệ', 'Cảm ơn một người cụ thể', 'Viết 3 điều biết ơn, trong đó có lời cảm ơn một người cụ thể, và gửi cho họ nếu được.', 'today', undefined, 'gratitude'),
    t('Tiền bạc', 'Một ngày không chi đồng nào', 'Hôm nay dùng đồ sẵn có, không chi gì, rồi đánh dấu ngày không chi.', 'money', 'saving', 'nospend'),
    t('Nhà cửa', 'Nấu một món tủ của bạn', 'Mở Ăn uống > Bếp riêng, nấu một món tủ và bấm “Đã nấu hôm nay”.', 'meal', undefined, 'cooked'),
    t('Sức khoẻ', 'Một ngày ít màn hình', 'Đặt quyết tâm dùng điện thoại ít hơn hôm nay và ghi tổng thời gian để đối chiếu.', 'habits', 'screen', 'screentime'),
    t('Kỹ năng sống', 'Ghi một quyết định', 'Ghi lại một quyết định gần đây kèm lý do, kỳ vọng và ngày hẹn nhìn lại.', 'reflect', 'decisions', null),
    t('Học tập', 'Học trọn một bài', 'Học trọn một bài trong khoá đang theo và ghi buổi luyện.', 'growth', 'courses', 'course'),
    t('Tiền bạc', 'Xem kế hoạch hưu trí', 'Mở Tài sản > Hưu trí, cập nhật số năm đóng bảo hiểm và khoản đã để dành.', 'money', 'wealth', null),
    t('Thói quen', 'Phác thảo tuần tới', 'Ghi việc quan trọng nhất cho từng ngày tuần tới vào Việc.', 'tasks', undefined, null),
    t('Nhà cửa', 'Thêm một dòng vào Sổ nhà', 'Ghi một thông tin vận hành: vị trí van nước, lịch đổ rác, số thợ quen…', 'homecare', 'homebook', null),
    t('Sức khoẻ', 'Uống đủ 2 lít nước', 'Uống đều cả ngày, hướng tới khoảng 2 lít và ghi lại.', 'meal', 'water', 'water2'),
    t('Quan hệ', 'Ghi một ký ức cùng người thân', 'Viết một kỷ niệm có mặt người thân hoặc bạn bè, ghi tên họ vào ký ức.', 'reflect', 'memories', null),
    t('Thói quen', 'Gọi tên cảm xúc và nhìn lại tuần', 'Ghi cảm xúc hôm nay rồi nhìn lại tuần này: ngày nào nặng nhất, vì sao.', 'mood', 'feelings', 'mood'),
    t('Tâm hồn', 'Một khoảng bình yên 15 phút', 'Thả lỏng khoảng 15 phút, thở chậm, không điện thoại.', 'mood', 'relax', null),
    t('Kỹ năng sống', 'Tổng kết mùa 2', 'Viết vài dòng trong Viết buổi tối: mảng nào bạn đi sâu nhất, nếp nào sẽ giữ tiếp.', 'today', undefined, 'daynote'),
  ],
};

export type P30Books = Partial<Record<'habits' | 'money' | 'chores' | 'learning' | 'people' | 'health' | 'evening' | 'mood' | 'quit' | 'garage' | 'home' | 'kitchen', readonly LifeItem[]>> & { water?: readonly { day: string; ml: number }[] };
const days = (items: readonly LifeItem[] | undefined, kind: string, pick: (i: LifeItem) => boolean = () => true) => (items ?? []).filter(i => i.kind === kind && i.day && pick(i)).map(i => i.day!);
const fields = (items: readonly LifeItem[] | undefined, kind: string, ...keys: string[]) => (items ?? []).filter(i => i.kind === kind).flatMap(i => keys.map(k => i.data[k]).filter((v): v is string => typeof v === 'string'));
// Dates on which each signal shows up in the books.
export function p30Signals(b: P30Books): Map<P30Signal, Set<string>> {
  const water = new Map<string, number>();
  for (const w of b.water ?? []) water.set(w.day, (water.get(w.day) ?? 0) + w.ml);
  const evening = (pick: (d: Record<string, unknown>) => boolean) => days(b.evening, 'entry', i => pick(i.data));
  const list: [P30Signal, string[]][] = [
    ['habit', days(b.habits, 'check')],
    ['expense', days(b.money, 'expense')],
    ['water', [...water].filter(([, ml]) => ml >= 1500).map(([d]) => d)],
    ['water2', [...water].filter(([, ml]) => ml >= 2000).map(([d]) => d)],
    ['chore', [...fields(b.chores, 'chore', 'lastDoneDate', 'doneDate'), ...fields(b.chores, 'lastdone', 'lastDoneDate')]],
    ['reading', days(b.learning, 'read')],
    ['contact', days(b.people, 'contact')],
    ['sleep', days(b.health, 'sleep')],
    ['learned', evening(d => typeof d.learned === 'string' && !!d.learned)],
    ['workout', days(b.health, 'wlog')],
    ['mood', days(b.mood, 'entry')],
    ['oneline', evening(d => typeof d.oneLine === 'string' && !!d.oneLine)],
    ['gratitude', evening(d => Array.isArray(d.gratitude) && d.gratitude.length >= 3)],
    ['nospend', days(b.money, 'nospend')],
    ['screentime', days(b.quit, 'screen')],
    ['course', [...days(b.learning, 'practice'), ...fields(b.learning, 'lesson', 'doneOn')]],
    ['investment', days(b.money, 'investvalue')],
    ['vehicle', [...days(b.garage, 'service'), ...days(b.garage, 'fuel')]],
    ['daynote', evening(d => typeof d.note === 'string' && !!d.note)],
    ['plant', fields(b.home, 'plant', 'lastWater', 'lastFert')],
    ['cooked', fields(b.kitchen, 'dish', 'lastCooked')],
  ];
  return new Map(list.map(([k, v]) => [k, new Set(v)]));
}

export const P30_IDS: Record<P30Season, string> = { s1: 'p30-s1', s2: 'p30-s2' };
export const p30RunOf = (items: readonly LifeItem[], season: P30Season) => (items.find(i => i.id === P30_IDS[season])?.data as unknown as Program30Run | undefined) ?? null;
export const p30Change = (season: P30Season, run: Program30Run): LifeChange => ({ id: P30_IDS[season], kind: 'program', day: null, data: run as unknown as Record<string, unknown> });

export type P30Day = P30Task & { dayIndex: number; date: string; status: 'done' | 'open' | 'locked'; doneVia: 'auto' | 'manual' | null; note: string | null };
export function p30View(season: P30Season, run: Program30Run | null, signals: Map<P30Signal, Set<string>>, today: string) {
  const runs = run?.runs ?? 0;
  if (!run || !run.startDate) return { started: false as const, runs };
  const start = run.startDate;
  const days: P30Day[] = P30_TASKS[season].map((task, i) => {
    const dayIndex = i + 1, date = addDays(start, i), mark = run.marks[String(dayIndex)];
    const auto = task.signal !== null && (signals.get(task.signal)?.has(date) ?? false);
    return { ...task, dayIndex, date, status: auto || mark ? 'done' : date <= today ? 'open' : 'locked', doneVia: mark ? 'manual' : auto ? 'auto' : null, note: mark?.note ?? null };
  });
  const doneCount = days.filter(d => d.status === 'done').length;
  const raw = Math.round((Date.parse(today + 'T00:00:00Z') - Date.parse(start + 'T00:00:00Z')) / 86400000) + 1;
  let longest = 0, run2 = 0;
  for (const d of days) { run2 = d.status === 'done' ? run2 + 1 : 0; longest = Math.max(longest, run2); }
  const byArea = new Map<string, number>();
  for (const d of days) if (d.status === 'done') byArea.set(d.area, (byArea.get(d.area) ?? 0) + 1);
  return {
    started: true as const, runs, startDate: start, days, doneCount, currentDay: raw < 1 ? null : Math.min(30, raw),
    next: days.find(d => d.status === 'open') ?? null, allDone: doneCount === 30, finishedAt: run.finishedAt, longest, byArea: [...byArea].map(([area, count]) => ({ area, count })),
  };
}
export const p30Start = (today: string, previous: Program30Run | null): Program30Run => ({ startDate: today, marks: {}, finishedAt: null, runs: previous?.runs ?? 0 });
export const p30Reset = (previous: Program30Run): Program30Run => ({ startDate: null, marks: {}, finishedAt: null, runs: previous.runs });
export function p30Mark(season: P30Season, run: Program30Run, signals: Map<P30Signal, Set<string>>, today: string, dayIndex: number, note: string): { ok: true; run: Program30Run } | { ok: false; reason: string } {
  const view = p30View(season, run, signals, today);
  if (!view.started) return { ok: false, reason: 'Bạn chưa bắt đầu lộ trình này.' };
  if (run.finishedAt) return { ok: false, reason: 'Lượt này đã xong trọn 30 ngày. Bắt đầu lại để đi lượt mới nhé.' };
  const day = view.days[dayIndex - 1];
  if (!day) return { ok: false, reason: 'Ngày không hợp lệ.' };
  if (day.status === 'locked') return { ok: false, reason: 'Ngày này chưa mở. Mỗi ngày lộ trình mở thêm một ngày, mai quay lại nhé.' };
  if (day.status === 'done') return { ok: false, reason: day.doneVia === 'auto' ? 'App đã tự ghi nhận ngày này từ dữ liệu của bạn rồi.' : 'Ngày này đã đánh dấu xong rồi.' };
  if (view.next && view.next.dayIndex !== dayIndex) return { ok: false, reason: `Mình đi theo thứ tự nhé, hãy xong ngày ${view.next.dayIndex} (${view.next.title}) trước.` };
  return { ok: true, run: { ...run, marks: { ...run.marks, [String(dayIndex)]: { note: note.trim().slice(0, 300), markedDate: today } } } };
}
// Closes the run once all 30 days are done (by data or by hand); counts the run once.
export function p30Close(season: P30Season, run: Program30Run, signals: Map<P30Signal, Set<string>>, today: string): Program30Run | null {
  const view = p30View(season, run, signals, today);
  return view.started && view.allDone && !run.finishedAt ? { ...run, finishedAt: today, runs: run.runs + 1 } : null;
}
