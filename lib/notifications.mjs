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
