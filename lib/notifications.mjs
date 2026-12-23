// Trang Thông báo: mã theo từng lần, mức nội dung, dọn danh sách đã xem/đã gỡ, nhãn đọc màn hình và nhóm trên màn khoá.
// Hàm thuần để kiểm thử; page.tsx chỉ gọi lại.

const DAY_IN_ID = /\d{4}-\d{2}-\d{2}/;
export const NOTICE_KEEP_DAYS = 30;
export const NOTICE_MAX_RECORDS = 300;
const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

/** Mức nội dung hợp lệ: số nguyên dương (ví dụ số việc trong Khay riêng). */
const levelOf = item => Number.isInteger(item?.level) && item.level > 0 ? item.level : 0;

/** Bản ghi lưu khi xem hoặc gỡ một thông báo. Có mức thì ghi kèm "#mức" để khi nội dung tăng thì báo lại. */
export function noticeRecord(item) {
  const level = levelOf(item);
  return level ? `${item.id}#${level}` : item.id;
}

function splitRecord(record) {
  const at = record.lastIndexOf('#');
  if (at < 1) return { id: record, level: 0 };
  const level = Number(record.slice(at + 1));
  return Number.isInteger(level) && level > 0 ? { id: record.slice(0, at), level } : { id: record, level: 0 };
}

/** Thông báo đã được xem (hoặc gỡ) khi có bản ghi cùng mã với mức không thấp hơn mức hiện tại. */
export function noticeMarked(records, item) {
  const level = levelOf(item);
  for (const record of records) {
    if (typeof record !== 'string') continue;
    const saved = splitRecord(record);
    if (saved.id === item.id && saved.level >= level) return true;
  }
  return false;
}

const dayNumber = day => {
  const time = Date.parse(`${day}T00:00:00Z`);
  return Number.isFinite(time) ? Math.floor(time / 86400000) : null;
};

/**
 * Dọn danh sách đã xem/đã gỡ: bỏ trùng; bỏ bản ghi mang ngày cũ hơn 30 ngày (trừ thông báo đang hiện);
 * nếu vẫn quá 300 thì bỏ bớt bản ghi cũ nhất không thuộc thông báo đang hiện. Giữ nguyên thứ tự ghi.
 */
export function pruneNoticeRecords(records, { visible = [], today = '', days = NOTICE_KEEP_DAYS, max = NOTICE_MAX_RECORDS } = {}) {
  if (!Array.isArray(records)) return [];
  const keep = new Set(visible), limit = today ? dayNumber(today) : null;
  const seen = new Set(), latestFirst = [];
  for (let i = records.length - 1; i >= 0; i--) {
    const record = records[i];
    if (typeof record !== 'string' || !record || record.length > 300 || seen.has(record)) continue;
    seen.add(record); latestFirst.push(record);
  }
  const ordered = latestFirst.reverse();
  const fresh = ordered.filter(record => {
    const { id } = splitRecord(record);
    if (keep.has(id)) return true;
    const day = id.match(DAY_IN_ID);
    if (!day || limit === null) return true;
    const value = dayNumber(day[0]);
    return value === null || limit - value <= days;
  });
  if (fresh.length <= max) return fresh;
  const pinned = fresh.filter(record => keep.has(splitRecord(record).id)).length;
  let drop = fresh.length - Math.max(max, pinned);
  return fresh.filter(record => {
    if (drop > 0 && !keep.has(splitRecord(record).id)) { drop--; return false; }
    return true;
  });
}

/** Ghi các thông báo là đã xem (hoặc đã gỡ): thay bản ghi cũ cùng mã bằng bản ghi mới, rồi dọn. */
export function addNoticeRecords(records, items, options = {}) {
  const ids = new Set(items.map(item => item.id));
  const kept = (Array.isArray(records) ? records : []).filter(record => typeof record === 'string' && !ids.has(splitRecord(record).id));
  return pruneNoticeRecords([...kept, ...items.map(noticeRecord)], options);
}

/** Giờ của lời nhắc đến hạn, viết để đọc thành tiếng: "lúc 19:30 Thứ Năm 17/12, trễ 3 ngày" hoặc "lúc 08:00 hôm nay". */
export function reminderSpoken(occurrence, time, today) {
  const day = dayNumber(occurrence), now = dayNumber(today);
  if (day === null || now === null) return `lúc ${time}`;
  const late = Math.max(0, now - day), date = new Date(day * 86400000);
  return late ? `lúc ${time} ${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()}/${date.getUTCMonth() + 1}, trễ ${late} ngày` : `lúc ${time} hôm nay`;
}

/** Tên nút mở một thẻ thông báo cho trình đọc màn hình: tiêu đề, giờ, trễ, đã xem hay chưa. */
export function noticeLabel(item, read, today) {
  const when = item.reminder ? reminderSpoken(item.reminder.occurrence, item.reminder.time, today) : [item.time, item.late ? `trễ ${item.late} ngày` : ''].filter(Boolean).join(', ');
  return `Mở ${item.title}${when ? `, ${when}` : ''}, ${read ? 'đã xem' : 'chưa xem'}`;
}

/** Màn khoá chỉ hiện nguồn và số lượng: mỗi nguồn một dòng, không có tiêu đề hay ghi chú. */
export function lockNoticeGroups(items, isRead, sourceName) {
  const groups = new Map();
  for (const item of items) {
    const key = item.target;
    const group = groups.get(key) ?? { id: `lock-${key}`, source: sourceName(key), count: 0, unread: 0, tone: item.tone, Icon: item.Icon };
    group.count += 1;
    if (!isRead(item)) group.unread += 1;
    groups.set(key, group);
  }
  return [...groups.values()].map(group => ({
    id: group.id, title: group.source, time: '', tone: group.tone, Icon: group.Icon, read: group.unread === 0,
    note: group.unread && group.unread < group.count ? `${group.count} thông báo, ${group.unread} chưa xem` : `${group.count} thông báo`,
  }));
}

// ── Đợt 2: nguồn từ bộ "Cần để ý", quy tắc vào Thông báo, giờ dễ đọc, thứ tự theo độ gấp ──

/** Các loại thông báo lấy từ "Cần để ý". on: bật sẵn. Học tập, Ký ức và nhắc hỏi thăm tắt sẵn. */
export const NOTICE_CATEGORIES = {
  tasks: { label: 'Việc', on: true }, money: { label: 'Ví', on: true }, papers: { label: 'Giấy tờ', on: true, ahead: 7 },
  meal: { label: 'Ăn uống', on: true }, shopping: { label: 'Mua sắm', on: true }, health: { label: 'Sức khoẻ', on: true },
  people: { label: 'Sinh nhật và ngày đáng nhớ', on: true }, checkin: { label: 'Nhắc hỏi thăm', on: false }, pets: { label: 'Thú cưng', on: true },
  transport: { label: 'Đi lại', on: true, ahead: 7 }, home: { label: 'Nhà ở', on: true }, growth: { label: 'Thẻ cần ôn', on: false },
  reflect: { label: 'Ký ức', on: false }, fixes: { label: 'Gỡ rối', on: true },
};
/** Mục sắp tới chỉ vào Thông báo khi còn tối đa 3 ngày (giấy tờ, đi lại: 7 ngày). */
export const NOTICE_AHEAD_DAYS = 3;
/** Từ 3 mục cùng loại thì gộp thành một thẻ. */
export const NOTICE_GROUP_FROM = 3;
const HEADS = { payments: 'money', money: 'money', papers: 'papers', documents: 'papers', pantry: 'meal', shopping: 'shopping', health: 'health', pets: 'pets', garage: 'transport', home: 'home', chores: 'home', growth: 'growth', reflect: 'reflect', fixes: 'fixes' };

/** Loại của một mốc trong "Cần để ý" theo mã (ví dụ "money:…" là Ví, "people:checkin" là nhắc hỏi thăm). */
export function alertCategory(id) {
  if (id === 'people:checkin') return 'checkin';
  const head = String(id).split(':')[0];
  return head === 'people' ? 'people' : HEADS[head] ?? null;
}

const shiftDay = (day, offset) => {
  const value = dayNumber(day);
  return value === null ? day : new Date((value + offset) * 86400000).toISOString().slice(0, 10);
};
const weekdayDate = day => {
  const value = dayNumber(day);
  if (value === null) return day;
  const date = new Date(value * 86400000);
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()}/${date.getUTCMonth() + 1}`;
};

/** Nhãn giờ của một mốc theo số ngày: trễ thì ghi ngày và số ngày trễ riêng; hôm nay, ngày mai, còn N ngày. */
export function dueWhen(days, today) {
  if (days < 0) return { time: weekdayDate(shiftDay(today, days)), late: -days };
  if (days === 0) return { time: 'Hôm nay', late: 0 };
  if (days === 1) return { time: 'Ngày mai', late: 0 };
  return { time: `Còn ${days} ngày · ${weekdayDate(shiftDay(today, days))}`, late: 0 };
}

/** Nhãn giờ của lời nhắc: "Hôm nay · 19:30" hoặc "Thứ Năm 17/12 · 19:30", kèm số ngày trễ. */
export function reminderTime(occurrence, time, today) {
  const day = dayNumber(occurrence), now = dayNumber(today);
  const late = day === null || now === null ? 0 : Math.max(0, now - day);
  return { time: late ? `${weekdayDate(occurrence)} · ${time}` : `Hôm nay · ${time}`, late, days: late ? -late : 0 };
}

const stageOf = days => days < 0 ? 3 : days === 0 ? 2 : 1;
const countOf = title => { const match = /^(\d+)\s/.exec(title); return match ? Math.min(999, Number(match[1])) : 1; };

/**
 * Chuyển mốc tới hạn (Ví, Giấy tờ, Sức khoẻ…) và việc có hạn thành thẻ thông báo.
 * Chỉ mục trễ và hôm nay; mục sắp tới khi còn tối đa 3 ngày (giấy tờ, đi lại: 7 ngày). Từ 3 mục cùng loại thì gộp một thẻ.
 * Mức nội dung = độ gấp × 1000 + số mục: gấp hơn hoặc nhiều hơn thì thẻ thành chưa xem lại.
 */
/**
 * @typedef {{kind:'task',id:string}|{kind:'app',app:string,view?:string}} NoticeLaunch
 * @typedef {{id:string,level:number,category:string,app:string,group:'Bây giờ'|'Nhắc nhẹ',title:string,detail:string,days:number,time:string,late:number,launch:NoticeLaunch}} AlertNotice
 * @param {{alerts?:ReadonlyArray<{id:string,app:string,title:string,detail:string,view?:string,days:number}>,tasks?:ReadonlyArray<{id:string,text:string,dueOn?:string}>,today:string,enabled?:Record<string,boolean>}} input
 * @returns {AlertNotice[]}
 */
export function alertNotices({ alerts = [], tasks = [], today, enabled = {} }) {
  const on = key => (enabled[key] ?? NOTICE_CATEGORIES[key]?.on) === true;
  const ahead = key => NOTICE_CATEGORIES[key]?.ahead ?? NOTICE_AHEAD_DAYS;
  const rows = [];
  for (const task of tasks) {
    if (!task.dueOn || task.dueOn > today) continue;
    const days = (dayNumber(task.dueOn) ?? 0) - (dayNumber(today) ?? 0);
    rows.push({ key: 'task:' + task.id, category: 'tasks', app: 'tasks', title: task.text, detail: '', days, dueDay: task.dueOn, launch: { kind: 'task', id: task.id } });
  }
  for (const alert of alerts) {
    const category = alertCategory(alert.id);
    if (!category || alert.days > ahead(category)) continue;
    rows.push({ key: alert.id, category, app: alert.app, title: alert.title, detail: alert.detail, days: alert.days, dueDay: shiftDay(today, alert.days), launch: { kind: 'app', app: alert.app, view: alert.view } });
  }
  const shown = rows.filter(row => on(row.category));
  const byCategory = new Map();
  for (const row of shown) byCategory.set(row.category, [...(byCategory.get(row.category) ?? []), row]);
  const notices = [];
  for (const [category, list] of byCategory) {
    list.sort((a, b) => a.days - b.days);
    if (list.length >= NOTICE_GROUP_FROM) {
      const first = list[0], total = list.reduce((sum, row) => sum + countOf(row.title), 0);
      notices.push({ id: `notify-alert-group-${category}-${first.dueDay}`, level: stageOf(first.days) * 1000 + Math.min(999, total), category, app: first.app,
        group: first.days > 0 ? 'Nhắc nhẹ' : 'Bây giờ', title: category === 'tasks' ? `${list.length} việc tới hạn` : `${list.length} mục ${NOTICE_CATEGORIES[category].label} cần xem`,
        detail: list.slice(0, 2).map(row => row.title).join(', ') + (list.length > 2 ? '…' : ''), days: first.days, ...dueWhen(first.days, today),
        launch: category === 'tasks' ? { kind: 'app', app: 'tasks' } : { kind: 'app', app: first.app } });
      continue;
    }
    for (const row of list) notices.push({ id: `notify-alert-${row.key}-${row.dueDay}`, level: stageOf(row.days) * 1000 + countOf(row.title), category, app: row.app,
      group: row.days > 0 ? 'Nhắc nhẹ' : 'Bây giờ', title: row.title, detail: row.detail, days: row.days, ...dueWhen(row.days, today), launch: row.launch });
  }
  return notices;
}

/** Trong mỗi nhóm: thẻ gấp hơn lên trước (trễ lâu nhất trước), cùng ngày thì theo giờ, rồi giữ thứ tự gốc. */
/**
 * @template {{days?:number,minute?:number}} T
 * @param {T[]} list
 * @returns {T[]}
 */
export function byUrgency(list) {
  return list.map((item, index) => ({ item, index })).sort((a, b) =>
    (a.item.days ?? 0) - (b.item.days ?? 0) || (a.item.minute ?? 0) - (b.item.minute ?? 0) || a.index - b.index).map(row => row.item);
}

// ── Đợt 2 phần 2: cài đặt thông báo, nhắc lại sau, màn khoá, chấm chuông, báo khi tới giờ ──

export const NOTICE_SETTINGS_KEY = 'ttl-os-notification-settings';
export const NOTICE_SNOOZE_KEY = 'ttl-os-notification-snoozed';
/** Các loại trong màn "Từng loại thông báo", theo thứ tự hiện. play:false là ẩn trên bản Google Play. */
export const NOTICE_TYPES = [
  { key: 'reminders', label: 'Lời nhắc trong Lịch', app: 'calendar' }, { key: 'tasks', label: 'Việc có hạn', app: 'tasks' },
  { key: 'tray', label: 'Khay riêng và gợi ý từ Việc', app: 'tasks' }, { key: 'packing', label: 'Soạn đồ: danh sách đang soạn', app: 'pack' },
  { key: 'money', label: 'Ví: hoá đơn, khoản hẹn trả', app: 'money' }, { key: 'papers', label: 'Giấy tờ và bảo hiểm', app: 'documents' },
  { key: 'meal', label: 'Ăn uống: đồ tới ngày', app: 'meal' }, { key: 'shopping', label: 'Mua sắm cần ngay', app: 'shopping' },
  { key: 'health', label: 'Sức khoẻ: thuốc, lịch khám', app: 'health', play: false }, { key: 'people', label: 'Sinh nhật, ngày đáng nhớ', app: 'people' },
  { key: 'pets', label: 'Thú cưng', app: 'pets' }, { key: 'transport', label: 'Đi lại: xe, bảo hiểm xe', app: 'transport' },
  { key: 'home', label: 'Nhà ở và việc nhà', app: 'homecare' }, { key: 'fixes', label: 'Gỡ rối: việc hẹn làm tiếp', app: 'fixes' },
  { key: 'growth', label: 'Thẻ cần ôn', app: 'growth' }, { key: 'reflect', label: 'Ký ức', app: 'reflect' }, { key: 'checkin', label: 'Nhắc hỏi thăm', app: 'people' },
];
const OFF_IN_BALANCED = new Set(['growth', 'reflect', 'checkin']);
/** Ba mức có sẵn. Vừa phải là mặc định: tắt thẻ cần ôn, Ký ức và nhắc hỏi thăm. */
export const NOTICE_LEVELS = {
  full: { label: 'Đầy đủ', note: 'Mọi loại, gồm thẻ cần ôn, Ký ức và nhắc hỏi thăm', on: () => true },
  balanced: { label: 'Vừa phải', note: 'Lời nhắc, việc có hạn, Ví, Giấy tờ, Sức khoẻ, sinh nhật, Thú cưng, Đi lại, Nhà ở và các mục tới hạn khác', on: key => !OFF_IN_BALANCED.has(key) },
  minimal: { label: 'Tối thiểu', note: 'Chỉ lời nhắc trong Lịch và việc tới hạn', on: key => key === 'reminders' || key === 'tasks' },
};
export const NOTICE_LOCK_MODES = { hidden: 'Ẩn hết', source: 'Chỉ nguồn', full: 'Đầy đủ' };
export const NOTICE_BELL_MODES = { all: 'Mọi thẻ chưa xem', urgent: 'Chỉ thẻ trễ hoặc hôm nay' };
const TYPE_KEYS = NOTICE_TYPES.map(type => type.key);
const levelCategories = level => Object.fromEntries(TYPE_KEYS.map(key => [key, NOTICE_LEVELS[level].on(key)]));

/** Đọc cài đặt đã lưu (chuỗi JSON hoặc đối tượng); thiếu hay sai thì dùng mặc định Vừa phải, Chỉ nguồn, Mọi thẻ. */
export function noticeSettings(raw) {
  let value = raw;
  if (typeof raw === 'string') { try { value = JSON.parse(raw); } catch { value = null; } }
  const object = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const level = ['full', 'balanced', 'minimal', 'custom'].includes(object.level) ? object.level : 'balanced';
  const saved = object.categories && typeof object.categories === 'object' && !Array.isArray(object.categories) ? object.categories : {};
  const categories = level === 'custom'
    ? Object.fromEntries(TYPE_KEYS.map(key => [key, typeof saved[key] === 'boolean' ? saved[key] : NOTICE_LEVELS.balanced.on(key)]))
    : levelCategories(level);
  return { version: 1, level, categories, lock: Object.hasOwn(NOTICE_LOCK_MODES, object.lock) ? object.lock : 'source', bell: Object.hasOwn(NOTICE_BELL_MODES, object.bell) ? object.bell : 'all' };
}
/** Chỉ nhận cài đặt đúng dạng (dùng khi lưu vào tài khoản). */
export function validNoticeSettings(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.version !== 1) return false;
  if (!['full', 'balanced', 'minimal', 'custom'].includes(value.level) || !Object.hasOwn(NOTICE_LOCK_MODES, value.lock) || !Object.hasOwn(NOTICE_BELL_MODES, value.bell)) return false;
  const cats = value.categories;
  return !!cats && typeof cats === 'object' && !Array.isArray(cats) && Object.entries(cats).every(([key, on]) => TYPE_KEYS.includes(key) && typeof on === 'boolean');
}
/** Chọn một mức có sẵn. */
export function noticeWithLevel(settings, level) {
  return Object.hasOwn(NOTICE_LEVELS, level) ? { ...settings, level, categories: levelCategories(level) } : settings;
}
/** Bật hay tắt một loại: trùng mức có sẵn nào thì mang tên mức đó, không thì là Tuỳ chỉnh. */
export function noticeWithType(settings, key, on) {
  if (!TYPE_KEYS.includes(key)) return settings;
  const categories = { ...settings.categories, [key]: on === true };
  const level = Object.keys(NOTICE_LEVELS).find(name => TYPE_KEYS.every(type => categories[type] === NOTICE_LEVELS[name].on(type))) ?? 'custom';
  return { ...settings, level, categories };
}
/** Số loại đang bật (bản Play không tính Sức khoẻ). */
export const noticeTypesOn = (settings, play = false) => NOTICE_TYPES.filter(type => !(play && type.play === false) && settings.categories[type.key]).length;
export const noticeTypesTotal = (play = false) => NOTICE_TYPES.filter(type => !(play && type.play === false)).length;

/** Bản ghi nhắc lại: "mã|thời điểm" (mili giây). */
export const snoozeRecord = (id, until) => `${id}|${Math.round(until)}`;
function splitSnooze(record) {
  const at = typeof record === 'string' ? record.lastIndexOf('|') : -1;
  if (at < 1) return null;
  const until = Number(record.slice(at + 1));
  return Number.isFinite(until) ? { id: record.slice(0, at), until } : null;
}
/** Thời điểm nhắc lại còn hiệu lực của một thông báo (0 nếu không đang hoãn). */
export function snoozedUntil(records, id, now) {
  let best = 0;
  for (const record of records ?? []) { const saved = splitSnooze(record); if (saved && saved.id === id && saved.until > now && saved.until > best) best = saved.until; }
  return best;
}
/** Lúc vừa hết hoãn (trong khoảng within mili giây gần nhất), để báo lại một lần. */
export function snoozeEndedAt(records, id, now, within = 120000) {
  let best = 0;
  for (const record of records ?? []) { const saved = splitSnooze(record); if (saved && saved.id === id && saved.until <= now && now - saved.until <= within && saved.until > best) best = saved.until; }
  return best;
}
/**
 * Bỏ bản ghi đã hết hoãn quá một ngày; tối đa 300 bản ghi; thay bản ghi cũ cùng mã khi thêm.
 * @param {unknown} records @param {number} now @param {{id:string,until:number}|null} [add] @returns {string[]}
 */
export function pruneSnoozes(records, now, add = null) {
  const list = (Array.isArray(records) ? records : []).map(splitSnooze).filter(saved => saved && saved.id.length <= 300 && now - saved.until <= 86400000);
  const kept = add ? list.filter(saved => saved.id !== add.id) : list;
  if (add) kept.push(add);
  return kept.slice(-NOTICE_MAX_RECORDS).map(saved => snoozeRecord(saved.id, saved.until));
}

const VN_OFFSET = 7 * 3600000;
const vnClock = at => { const date = new Date(at + VN_OFFSET); return { day: date.toISOString().slice(0, 10), minute: date.getUTCHours() * 60 + date.getUTCMinutes() }; };
const vnAt = (day, minute) => Date.parse(`${day}T00:00:00Z`) - VN_OFFSET + minute * 60000;
const hhmm = at => { const date = new Date(at + VN_OFFSET); return `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`; };
/** Lựa chọn "Nhắc lại sau" theo giờ Việt Nam: 1 giờ nữa; tối nay 20:00 (khi còn trước 19:00); sáng mai 08:00. */
export function snoozeChoices(now) {
  const { day, minute } = vnClock(now), next = new Date(Date.parse(`${day}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
  const list = [{ key: 'hour', label: '1 giờ nữa', at: now + 3600000 }];
  if (minute < 19 * 60) list.push({ key: 'tonight', label: 'Tối nay', at: vnAt(day, 20 * 60) });
  list.push({ key: 'morning', label: 'Sáng mai', at: vnAt(next, 8 * 60) });
  return list.map(choice => ({ ...choice, time: hhmm(choice.at) }));
}

/**
 * Màn khoá theo cài đặt: Ẩn hết (chỉ số thông báo), Chỉ nguồn (mỗi nguồn một dòng), Đầy đủ (tiêu đề và ghi chú).
 * @template {{id:string,title:string,note:string,time:string,tone:string,Icon:any,target:string}} T
 * @param {T[]} items @param {string} mode @param {(item:T)=>boolean} isRead @param {(target:any)=>string} sourceName @param {any} [BellIcon]
 * @returns {{id:string,title:string,note:string,time:string,tone:string,Icon:any,read:boolean}[]}
 */
export function lockNoticeRows(items, mode, isRead, sourceName, BellIcon) {
  if (mode === 'full') return items.map(item => ({ id: item.id, title: item.title, note: item.note, time: item.time, tone: item.tone, Icon: item.Icon, read: isRead(item) }));
  if (mode === 'hidden') return items.length ? [{ id: 'lock-all', title: 'Thông báo', note: `${items.length} thông báo`, time: '', tone: 'yellow', Icon: BellIcon ?? items[0].Icon, read: items.every(isRead) }] : [];
  return lockNoticeGroups(items, isRead, sourceName);
}
/** Số thẻ làm chuông có chấm: mọi thẻ chưa xem, hoặc chỉ thẻ trễ hay hôm nay (không tính nhóm Nhắc nhẹ). */
export const bellUnread = (items, isRead, mode) => items.filter(item => !isRead(item) && (mode !== 'urgent' || item.group !== 'Nhắc nhẹ')).length;

/** Lúc lời nhắc tới hạn (giờ Việt Nam), tính bằng mili giây. */
export const reminderDueAt = (occurrence, time) => Date.parse(`${occurrence}T${time}:00+07:00`);
/**
 * Thông báo để báo ở Dynamic Island: lời nhắc vừa tới giờ, hoặc thẻ vừa hết hoãn, trong 2 phút gần nhất,
 * chưa xem và chưa đóng. Lấy cái mới nhất.
 */
/**
 * @template {{id:string,quiet?:boolean,reminder?:{occurrence:string,time:string}}} T
 * @param {T[]} items @param {{now:number,isRead:(item:T)=>boolean,closed?:string[],snoozes?:string[],within?:number}} options @returns {T|null}
 */
export function islandNotice(items, { now, isRead, closed = [], snoozes = [], within = 120000 }) {
  let best = null, bestAt = 0;
  for (const item of items) {
    if (item.quiet || isRead(item) || closed.includes(item.id)) continue;
    const due = item.reminder ? reminderDueAt(item.reminder.occurrence, item.reminder.time) : 0;
    const at = Math.max(due <= now && now - due <= within ? due : 0, snoozeEndedAt(snoozes, item.id, now, within));
    if (at && at >= bestAt) { best = item; bestAt = at; }
  }
  return best;
}
/** Bỏ mọi bản ghi đã xem (hoặc đã gỡ) của các mã này, ví dụ khi hoãn thì lúc báo lại thẻ là chưa xem. */
export function removeNoticeRecords(records, ids) {
  const drop = new Set(ids);
  return (Array.isArray(records) ? records : []).filter(record => typeof record === 'string' && !drop.has(splitRecord(record).id));
}
