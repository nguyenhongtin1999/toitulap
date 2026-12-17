/* Đợt 3 (N6): câu trả lời từ dữ liệu bạn đã ghi: tuần này, đồ sắp hết hạn, khoản chưa trả.
 * Chỉ dùng số đếm, tổng tiền và tên ngắn mà lib/assistant-context.mjs đã gom từ nguồn được phép. */

const money = amount => amount.toLocaleString('vi-VN') + ' đ';
const dayMonth = day => day.slice(8, 10) + '/' + day.slice(5, 7);

/** “15/12–21/12” cho tuần đang xem. */
export const assistantWeekRange = week => week?.start && week?.end ? dayMonth(week.start) + '–' + dayMonth(week.end) : '';

/** Các dòng tóm tắt tuần này; bỏ dòng không có số liệu. Ngày không mở app không bị coi là không làm gì. */
export function assistantWeekRows(context) {
 const week = context?.week || {}, upcoming = context?.upcoming || {payments: [], papers: [], food: []}, rows = [];
 // Chưa xong việc nào thì chỉ nói số việc đang giữ, không ghi “đã xong 0”.
 const open = week.tasksOpen ? week.tasksOpen + ' việc đang giữ' + (week.tasksLate ? ' (' + week.tasksLate + ' việc qua ngày dự kiến)' : '') : '';
 if (week.tasksDone) rows.push('Việc: đã xong ' + week.tasksDone + (open ? ', còn ' + open : ''));
 else if (open) rows.push('Việc: còn ' + open);
 if (week.spentCount) rows.push('Ví: đã ghi chi ' + week.spentCount + ' khoản, tổng ' + money(week.spentVnd || 0) + (week.spentUnknown ? ' (' + week.spentUnknown + ' khoản chưa có số tiền)' : ''));
 if (upcoming.payments.length) rows.push('Sắp tới: ' + (week.unpaid || upcoming.payments.length) + ' khoản chưa trả có ngày trong 14 ngày tới');
 if (week.mealsEaten) rows.push('Ăn uống: đã ghi ' + week.mealsEaten + ' bữa');
 if (week.activities) rows.push('Hoạt động: ' + week.activities + ' lượt được ghi nhận');
 if (upcoming.papers.length) rows.push('Giấy tờ: ' + upcoming.papers.length + ' mốc trong 30 ngày tới');
 return rows;
}

/** Đồ ăn tới ngày trong 3 ngày và giấy tờ có mốc trong 30 ngày, theo ngày bạn nhập. */
export function assistantExpiringRows(context) {
 const upcoming = context?.upcoming || {food: [], papers: []};
 return [
  ...upcoming.food.map(item => '“' + item.title + '” · ' + (item.late ? 'đã qua ngày ' : 'ngày ') + dayMonth(item.day) + ' (Ăn uống)'),
  ...upcoming.papers.map(item => '“' + item.title + '” · ' + (item.late ? 'đã qua mốc ' : 'mốc ') + dayMonth(item.day) + ' (Giấy tờ)'),
 ];
}

/** Khoản chưa đánh dấu trả trong Ví, có ngày trong 14 ngày tới hoặc đã qua ngày. */
export function assistantUnpaidRows(context) {
 return (context?.upcoming?.payments || []).map(item => '“' + item.title + '” · ' + (Number.isSafeInteger(item.amount) ? money(item.amount) + ' · ' : '') + (item.late ? 'quá ngày ' : 'tới ngày ') + dayMonth(item.day));
}

/* Tiêu đề trả lời thẳng câu hỏi, để chế độ “Ngắn” (chỉ hiện tiêu đề) vẫn thấy con số chính.
 * Khi nguồn bị tắt hoặc chưa có số liệu, engine giữ tiêu đề chung. */

/** “Tuần này: xong 1 việc, chi 145.000 đ” (hoặc “còn 3 việc đang giữ”); null khi không có việc hay khoản chi nào để nói. */
export function assistantWeekTitle(context) {
 const week = context?.week || {}, parts = [];
 // Không nêu “xong 0 việc”: chưa xong việc nào thì nói số việc đang giữ, không tạo áp lực.
 if (week.tasksDone) parts.push('xong ' + week.tasksDone + ' việc');
 else if (week.tasksOpen) parts.push('còn ' + week.tasksOpen + ' việc đang giữ');
 if (week.spentCount) parts.push('chi ' + money(week.spentVnd || 0));
 return parts.length ? 'Tuần này: ' + parts.join(', ') : null;
}

/** “Sắp tới hạn: 2 món ăn và 1 giấy tờ” hoặc “Chưa thấy gì sắp tới hạn”. */
export function assistantExpiringTitle(context) {
 const upcoming = context?.upcoming || {food: [], papers: []}, parts = [];
 if (upcoming.food.length) parts.push(upcoming.food.length + ' món ăn');
 if (upcoming.papers.length) parts.push(upcoming.papers.length + ' giấy tờ');
 return parts.length ? 'Sắp tới hạn: ' + parts.join(' và ') : 'Chưa thấy gì sắp tới hạn';
}

/** “Còn 2 khoản chưa trả, 3.180.000 đ”; khi có khoản chưa ghi số tiền thì nói “ít nhất”. */
export function assistantUnpaidTitle(context) {
 const list = context?.upcoming?.payments || [], total = context?.week?.unpaid || list.length;
 if (!total) return 'Không có khoản chưa trả sắp tới';
 const known = list.filter(item => Number.isSafeInteger(item.amount)), sum = known.reduce((n, item) => n + item.amount, 0);
 const exact = known.length === total;
 return 'Còn ' + total + ' khoản chưa trả' + (known.length ? ', ' + (exact ? '' : 'ít nhất ') + money(sum) : '');
}
