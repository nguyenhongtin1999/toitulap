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
  const when = item.reminder ? reminderSpoken(item.reminder.occurrence, item.reminder.time, today) : item.time;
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
