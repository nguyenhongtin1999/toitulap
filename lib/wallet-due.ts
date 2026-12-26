// Ví · Sắp đến hạn: một danh sách cho mọi khoản có ngày, gồm khoản ghi ở Dòng tiền và khoản ở Hóa đơn & định kỳ, Nợ & cho vay.
// Chỉ đọc và xếp theo ngày; mỗi khoản vẫn mở đúng nơi đã ghi.
import { dueState, type DueItem } from './commitments.ts';
import type { Expense, LifeItem } from './life-spaces.ts';
import { linePicture, type PictureId } from './wallet-picture.ts';
import { dayMonth, weekdayName } from './wallet-widget.ts';

export type ScheduledLine = { id: string; title: string; day: string; kind: string; amount: number | null };
export type DueTone = 'late' | 'today' | 'soon';
export type WalletDue = { key: string; title: string; day: string; income: boolean; amount: number | null; tone: DueTone; label: string; ticket: readonly [string, string]; picture: PictureId; line: string | null; item: DueItem | null };

const when = (daysLeft: number) => daysLeft < 0 ? `trễ ${-daysLeft} ngày` : daysLeft === 0 ? 'hôm nay' : daysLeft === 1 ? 'ngày mai' : `còn ${daysLeft} ngày`;
/** Hai dòng trên nhãn: trong tuần thì nói thứ và ngày, xa hơn thì nói còn bao nhiêu ngày. */
const ticketOf = (day: string, daysLeft: number): readonly [string, string] => daysLeft < 0 ? ['Trễ', `${-daysLeft} ngày`] : daysLeft === 0 ? ['Hôm nay', dayMonth(day)] : daysLeft === 1 ? ['Ngày mai', dayMonth(day)]
  : daysLeft <= 7 ? [weekdayName(day), dayMonth(day)] : ['Còn', `${daysLeft} ngày`];
/** Hạn của một ngày: màu, lời và hai dòng trên nhãn vé. Ô Sắp đến hạn và đầu bảng nhập khoản dùng chung nên luôn nói giống nhau. */
export const dueMark = (day: string, today: string, daysLeft = dueState(day, today).daysLeft): { tone: DueTone; label: string; ticket: readonly [string, string] } => ({ tone: daysLeft < 0 ? 'late' : daysLeft === 0 ? 'today' : 'soon', label: when(daysLeft), ticket: ticketOf(day, daysLeft) });

export function walletDueList(lines: readonly ScheduledLine[], items: readonly DueItem[], today: string): WalletDue[] {
  return [
    ...lines.map((line): WalletDue => { const income = line.kind === 'income'; return { key: line.id, title: line.title || 'Khoản chưa đặt tên', day: line.day, income, amount: line.amount, ...dueMark(line.day, today), picture: linePicture({ title: line.title, income }), line: line.id, item: null }; }),
    ...items.map((item): WalletDue => { const income = item.kind === 'lent'; return { key: item.key + item.kind, title: item.title, day: item.due.date, income, amount: item.amount, ...dueMark(item.due.date, today, item.due.daysLeft), picture: linePicture({ title: item.title, income: false, category: item.category, kind: item.kind }), line: null, item }; }),
  ].sort((a, b) => a.day.localeCompare(b.day) || a.title.localeCompare(b.title, 'vi'));
}

/** Ô mời thêm: khi một hàng chưa đủ ba khoản, chỗ còn lại gợi ý khoản người ở riêng hay phải trả. Chỉ có tên và hình; ngày, số tiền để người
    dùng nhập, nên không bao giờ trông như một khoản đã ghi. Khoản nào đã có trong Ví (nhận ra theo hình) thì xếp sau cùng. */
export type DueIdea = { title: string; picture: PictureId };
const IDEAS: readonly DueIdea[] = [{ title: 'Tiền nước', picture: 'water' }, { title: 'Tiền mạng', picture: 'wifi' }, { title: 'Vé xe về quê', picture: 'bus' }, { title: 'Tiền nhà', picture: 'rent' }, { title: 'Tiền điện', picture: 'power' }, { title: 'Tiền điện thoại', picture: 'phone' }, { title: 'Quà sinh nhật', picture: 'gift' }, { title: 'Học phí', picture: 'study' }, { title: 'Tiền tập gym', picture: 'sport' }];
/** Gợi ý tên cho khoản sắp thu và khoản cần dành ở bảng nhập, cùng luật: chỉ tên và hình, không số tiền. */
export const INCOME_IDEAS: readonly DueIdea[] = [{ title: 'Lương', picture: 'pay' }, { title: 'Làm thêm', picture: 'desk' }, { title: 'Thưởng', picture: 'tet' }, { title: 'Bố mẹ gửi', picture: 'pay' }, { title: 'Tiền mừng', picture: 'gift' }];
export const RESERVE_IDEAS: readonly DueIdea[] = [{ title: 'Tiền nhà', picture: 'rent' }, { title: 'Học phí', picture: 'study' }, { title: 'Dự phòng', picture: 'savings' }, { title: 'Khám sức khoẻ', picture: 'health' }, { title: 'Vé xe về quê', picture: 'bus' }, { title: 'Quà cưới', picture: 'gift' }];
export function dueIdeas(taken: ReadonlySet<PictureId>, tetSeason: boolean): DueIdea[] {
  const pool = tetSeason ? IDEAS : IDEAS.filter(idea => idea.picture !== 'bus'), had = (idea: DueIdea) => Number(taken.has(idea.picture));
  return pool.slice().sort((a, b) => had(a) - had(b));
}
/** Ngày chưa có khoản nào trong Dự tính 7 ngày: mỗi thứ một gợi ý quen thuộc (từ Chủ nhật tới Thứ bảy), gắn cố định với thứ để hình không đổi mỗi
    lần mở. Hình nào đã thuộc về một khoản thật trong tuần thì đổi sang gợi ý dự phòng, để không có hai hình giống nhau. */
const DAY_IDEAS: readonly DueIdea[] = [{ title: 'Xem phim', picture: 'fun' }, { title: 'Đổ xăng', picture: 'fuel' }, { title: 'Đi chợ', picture: 'market' }, { title: 'Giặt đồ', picture: 'laundry' }, { title: 'Mua quà', picture: 'gift' }, { title: 'Đi ăn', picture: 'meal' }, { title: 'Mua sắm', picture: 'shopping' }];
const SPARE_IDEAS: readonly DueIdea[] = [{ title: 'Gửi xe', picture: 'scooter' }, { title: 'Mua quần áo', picture: 'clothes' }, { title: 'Mua thuốc', picture: 'health' }];
export function dayIdeas(emptyDays: readonly string[], used: ReadonlySet<PictureId>): Map<string, DueIdea> {
  const spare = SPARE_IDEAS.filter(idea => !used.has(idea.picture));
  return new Map(emptyDays.map(day => { const idea = DAY_IDEAS[new Date(day + 'T00:00:00Z').getUTCDay()]!; return [day, used.has(idea.picture) ? spare.shift() ?? idea : idea]; }));
}
/** Hình của các khoản định kỳ đã khai, kể cả khoản chưa tới hạn trong tuần, để không gợi ý lại đúng khoản ấy. */
export const regularPictures = (items: readonly LifeItem[]): PictureId[] => items.filter(item => item.kind === 'bill' || item.kind === 'sub' || item.kind === 'installment' || item.kind === 'recur' && item.data.kind === 'expense')
  .map(item => { const { name, title, category } = item.data as unknown as { name?: string; title?: string; category: Expense['category'] }; return linePicture({ title: name ?? title ?? '', income: false, category, kind: item.kind }); });
