// Sao lưu và khôi phục các sổ ghi chép (ported from the package's backup/restore points).
// A backup is plain JSON of every book on this device. Restoring checks each row with the same
// rules as saving, shows what would change, and never touches books the person did not pick.
import { LIFE_SPACES, checkLifeChange, lifeKindLimit, type LifeChange, type LifeItem } from './life-spaces.ts';

export const LIFE_BOOK_LABELS: Record<string, string> = {
  habits: 'Thói quen', quit: 'Cai thói quen & màn hình', chores: 'Việc nhà', evening: 'Viết buổi tối', money: 'Ví tự lập',
  health: 'Sổ sức khoẻ', mood: 'Tâm trạng', people: 'Giữ liên lạc, quà & đồ cho mượn', kitchen: 'Món tủ, quán ngon & tiếp khách', coach: 'Thư của Cò & quy tắc tự động', plan: 'Khung giờ trong ngày', petcare: 'Chăm thú cưng',
  garage: 'Sổ xe', home: 'Sổ nhà', papers: 'Giấy tờ & bảo hành', prices: 'Sổ giá & đơn online',
  learning: 'Sách, khoá học & thẻ', goals: 'Mục tiêu & thử thách', reflect: 'Ký ức & bài học', fixes: 'Gỡ rối nhanh', quickview: 'Cách sắp xếp Xem nhanh',
};
export const LIFE_BOOKS = Object.keys(LIFE_SPACES).sort((a, b) => Object.keys(LIFE_BOOK_LABELS).indexOf(a) - Object.keys(LIFE_BOOK_LABELS).indexOf(b));
export const bookLabel = (space: string) => LIFE_BOOK_LABELS[space] ?? space;
export const LIFE_BACKUP_MAX = 25_000_000;

export function buildLifeBackup(spaces: Record<string, readonly LifeItem[]>, exportedAt: string) {
  return { app: 'Tôi Tự Lập', kind: 'life-books', formatVersion: 1, exportedAt, lifeSpaces: spaces };
}

export type ParsedBook = { space: string; label: string; items: LifeItem[]; skipped: number };
export type ParsedLifeBackup = { exportedAt: string; books: ParsedBook[]; ignored: string[] };

// Accepts this backup or the full "Xuất dữ liệu" file, which carries the same lifeSpaces part.
export function parseLifeBackup(text: string): ParsedLifeBackup {
  if (text.length > LIFE_BACKUP_MAX) throw new Error('Tệp quá lớn. Bản sao các sổ tối đa 25 MB.');
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new Error('Tệp chưa phải JSON hợp lệ.'); }
  const r = raw as { app?: unknown; formatVersion?: unknown; exportedAt?: unknown; lifeSpaces?: unknown };
  if (!r || typeof r !== 'object' || r.app !== 'Tôi Tự Lập' || (r.formatVersion !== undefined && r.formatVersion !== 1)) throw new Error('Chưa nhận diện được bản sao Tôi Tự Lập.');
  if (!r.lifeSpaces || typeof r.lifeSpaces !== 'object' || Array.isArray(r.lifeSpaces)) throw new Error('Tệp này không có sổ ghi chép nào. Bản sao cũ chỉ có checklist và cài đặt thì dùng phần Phục hồi có xem trước bên dưới.');
  const books: ParsedBook[] = [], ignored: string[] = [];
  for (const [space, rows] of Object.entries(r.lifeSpaces as Record<string, unknown>)) {
    if (!Object.hasOwn(LIFE_SPACES, space)) { ignored.push(space); continue; }
    if (!Array.isArray(rows)) { ignored.push(space); continue; }
    const byId = new Map<string, LifeItem>();
    let skipped = 0;
    for (const row of rows) {
      const checked = checkLifeChange(space, row);
      if (!checked.ok || 'deleted' in checked.change) { skipped++; continue; }
      byId.set(checked.change.id, checked.change as LifeItem);
    }
    if (byId.size || skipped) books.push({ space, label: bookLabel(space), items: [...byId.values()], skipped });
  }
  books.sort((a, b) => LIFE_BOOKS.indexOf(a.space) - LIFE_BOOKS.indexOf(b.space));
  if (!books.some(b => b.items.length)) throw new Error('Không có mục hợp lệ nào để khôi phục.');
  return { exportedAt: typeof r.exportedAt === 'string' ? r.exportedAt.slice(0, 40) : '', books, ignored };
}

export type RestoreMode = 'skip' | 'merge' | 'replace';
export type RestorePlan = { changes: LifeChange[]; added: number; updated: number; removed: number; unchanged: number; problem: string | null };
const same = (a: LifeItem, b: LifeItem) => a.kind === b.kind && a.day === b.day && JSON.stringify(a.data) === JSON.stringify(b.data);

// merge: add new rows and take the file's version of rows with the same id; keep the rest.
// replace: the book becomes exactly the file's rows.
export function planRestore(space: string, current: readonly LifeItem[], incoming: readonly LifeItem[], mode: RestoreMode, options: { dropPhotos?: boolean } = {}): RestorePlan {
  const plan: RestorePlan = { changes: [], added: 0, updated: 0, removed: 0, unchanged: 0, problem: null };
  if (mode === 'skip') return plan;
  const now = new Map(current.map(item => [item.id, item]));
  const next = new Map(mode === 'replace' ? [] : current.map(item => [item.id, item] as const));
  for (const raw of incoming) {
    // Ảnh ký ức nằm trong tài khoản đã tải lên, nên chỉ giữ khi sổ đang lưu vào tài khoản.
    const item = options.dropPhotos && raw.kind === 'memory' && Array.isArray(raw.data.photos) && raw.data.photos.length ? { ...raw, data: { ...raw.data, photos: [] } } : raw;
    const before = now.get(item.id);
    next.set(item.id, item);
    if (!before) { plan.added++; plan.changes.push(item); }
    else if (same(before, item)) plan.unchanged++;
    else { plan.updated++; plan.changes.push(item); }
  }
  if (mode === 'replace') for (const id of now.keys()) if (!next.has(id)) { plan.removed++; plan.changes.push({ id, deleted: true }); }
  const counts = new Map<string, number>();
  for (const item of next.values()) counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1);
  for (const [kind, n] of counts) if (n > lifeKindLimit(space, kind)) { plan.problem = `Vượt giới hạn ${lifeKindLimit(space, kind).toLocaleString('vi-VN')} mục của sổ này.`; plan.changes = []; break; }
  return plan;
}
