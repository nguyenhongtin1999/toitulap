// Công cụ đi kèm bài Gỡ rối nhanh (GĐ11.2–11.4), chép lại từ gói v26.19 (config.js, đặc tả N) thành hàm thuần.
// Chỉ tính trên số người dùng nhập, không gửi đi đâu và không lưu; tiền điện dùng bảng giá EVN đã kiểm chứng của app.
import { EVN_SOURCE, electricCost, vatFor } from './home-more.ts';

export type ToolField = { key: string; label: string; type: 'number' | 'text' | 'textarea'; hint: string; unit?: string; optional?: boolean };
export type ToolResult = { headline: string; rows?: [string, string][]; body?: string; details: string; tone?: 'ok' | 'warn' };
export type ToolContext = { month: string };
export type FixTool =
  | { kind: 'calc'; ref: string; fields: ToolField[]; compute: (v: Record<string, string>, ctx: ToolContext) => ToolResult; note: string }
  | { kind: 'select'; ref: string; question: string; options: string[]; outcomes: string[]; note: string };

// "2.500.000", "2 500 000" và "1,8" đều đọc được; ô trống là 0.
export function toolNumber(value: unknown) {
  let s = String(value ?? '').trim().replace(/\s+/g, '');
  if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const v = Number(s.replace(',', '.'));
  return Number.isFinite(v) ? v : 0;
}
const n = toolNumber;
const positive = (v: unknown, min = 0) => Math.max(min, n(v));
export const toolMoney = (v: number) => Math.round(v).toLocaleString('vi-VN') + ' ₫';
export const toolFixed = (v: number, d = 1) => Number.isFinite(v) ? v.toLocaleString('vi-VN', { maximumFractionDigits: d }) : '—';
const money = toolMoney, fix = toolFixed;
const text = (v: unknown, fallback = '—') => String(v ?? '').trim() || fallback;
const blank = (v: unknown) => String(v ?? '').trim() === '';
const F = (key: string, label: string, hint: string, unit?: string, type: ToolField['type'] = 'number', optional = false): ToolField => ({ key, label, type, hint, ...(unit ? { unit } : {}), ...(optional ? { optional } : {}) });
const CALC = 'Kết quả là ước tính theo số liệu bạn nhập.';
const FORM = 'Đây là khung gợi ý theo điều bạn nhập; bạn tự chọn và sửa.';
const PICK = 'Hãy kiểm tra điều kiện thực tế trước khi làm theo.';
const calc = (ref: string, fields: ToolField[], compute: (v: Record<string, string>, ctx: ToolContext) => ToolResult, note = CALC): FixTool => ({ kind: 'calc', ref, fields, compute, note });
const select = (ref: string, question: string, options: string[], outcomes: string[], note = PICK): FixTool => ({ kind: 'select', ref, question, options, outcomes, note });

export const FIX_TOOLS: FixTool[] = [
  calc('R01-01', [F('cash', 'Số tiền còn có', '2.500.000', '₫'), F('days', 'Số ngày tới kỳ nhận tiền tiếp theo', '20', 'ngày'), F('rent', 'Khoản bắt buộc đến hạn', '900.000', '₫')], v => {
    const remain = n(v.cash) - n(v.rent), days = positive(v.days, 1);
    return { headline: money(Math.max(0, remain) / days) + ' / ngày', rows: [['Tiền sau khoản bắt buộc', money(remain)], ['Thời gian còn lại', fix(days, 0) + ' ngày']], tone: remain < 0 ? 'warn' : undefined,
      details: remain < 0 ? 'Bạn chưa đủ cho các khoản bắt buộc. Hãy ưu tiên điều chỉnh hoặc tìm hỗ trợ an toàn.' : 'Đây là giới hạn tham khảo cho phần chi còn lại, chưa thay thế ngân sách chi tiết.' };
  }),
  calc('R04-02', [F('repair', 'Chi phí sửa dự kiến', '350.000', '₫'), F('fresh', 'Chi phí mua mới', '1.000.000', '₫'), F('life', 'Số tháng dự kiến dùng thêm sau sửa', '8', 'tháng')], v => {
    const repair = n(v.repair), fresh = n(v.fresh);
    return { headline: money(repair) + ' để sửa', rows: [['Chi phí sửa / tháng dùng thêm', money(repair / positive(v.life, 1))], ['Giá mua mới', money(fresh)], ...(fresh > 0 ? [['Tiền sửa so với giá mới', fix(repair / fresh * 100, 0) + '%'] as [string, string]] : [])],
      details: 'Cân nhắc độ an toàn, bảo hành, tuổi thọ còn lại và rủi ro sửa không thành công.' };
  }),
  calc('R07-02', [F('plan', 'Giá gói mỗi tháng', '120.000', '₫'), F('data', 'Dung lượng bạn thường dùng mỗi tháng', '12', 'GB'), F('quota', 'Dung lượng gói cung cấp', '30', 'GB')], v => ({
    headline: 'Dùng ' + fix(positive(v.data) / positive(v.quota, 1) * 100, 0) + '% dung lượng gói', rows: [['Giá mỗi GB thực dùng', money(n(v.plan) / positive(v.data, 1))], ['Dung lượng còn dư theo nhu cầu', fix(n(v.quota) - n(v.data)) + ' GB']],
    details: 'Kiểm tra tốc độ sau khi hết ưu đãi, vùng phủ và gói đi kèm.' })),
  calc('R08-02', [F('roomw', 'Chiều ngang còn trống', '145', 'cm'), F('roomd', 'Chiều sâu còn trống', '80', 'cm'), F('itemw', 'Ngang món đồ', '120', 'cm'), F('itemd', 'Sâu món đồ', '60', 'cm')], v => {
    const fits = n(v.roomw) >= n(v.itemw) && n(v.roomd) >= n(v.itemd);
    return { headline: fits ? 'Có thể vừa theo 2 chiều' : 'Chưa vừa theo số đo', tone: fits ? 'ok' : 'warn', rows: [['Chừa ngang', fix(n(v.roomw) - n(v.itemw)) + ' cm'], ['Chừa sâu', fix(n(v.roomd) - n(v.itemd)) + ' cm']],
      details: 'Cần kiểm tra cửa mở, lối đi và đường đưa đồ vào. Kết quả chỉ so sánh mặt bằng.' };
  }),
  calc('R16-03', [F('px', 'Chiều rộng ảnh', '3024', 'pixel'), F('py', 'Chiều cao ảnh', '4032', 'pixel'), F('w', 'Chiều rộng muốn in', '30', 'cm'), F('h', 'Chiều cao muốn in', '40', 'cm')], v => {
    const dpi = Math.min(n(v.px) / positive(v.w, 0.1) * 2.54, n(v.py) / positive(v.h, 0.1) * 2.54);
    return { headline: fix(dpi, 0) + ' DPI ước tính', rows: [['Độ phân giải ảnh', fix(n(v.px), 0) + ' × ' + fix(n(v.py), 0) + ' px'], ['Kích thước in', fix(n(v.w)) + ' × ' + fix(n(v.h)) + ' cm']],
      details: 'Chất lượng thực tế còn tùy độ nét gốc, nén ảnh, khoảng cách xem và thiết bị in.' };
  }),
  calc('R16-05', [F('watts', 'Công suất thiết bị', '850', 'W'), F('hours', 'Giờ dùng mỗi ngày', '2', 'giờ'), F('days', 'Số ngày dùng mỗi tháng', '25', 'ngày'), F('base', 'Nhà bạn đang dùng khoảng', '150', 'kWh/tháng'), F('rate', 'Đơn giá riêng nếu chủ trọ thu (để trống nếu theo giá bậc)', '3.500', '₫/kWh', 'number', true)], (v, ctx) => {
    const add = positive(v.watts) * positive(v.hours) * positive(v.days) / 1000, rate = positive(v.rate);
    if (rate > 0) {
      const cost = add * rate;
      return { headline: money(cost) + ' / tháng', rows: [['Điện năng dùng thêm', fix(add, 1) + ' kWh'], ['Đơn giá bạn nhập', money(rate) + '/kWh'], ['Ước tính 12 tháng', money(cost * 12)]],
        details: 'Tính theo đơn giá riêng bạn nhập. Công suất thực tế thay đổi theo chế độ chạy.' };
    }
    const base = positive(v.base), before = electricCost(base).total, after = electricCost(base + add).total, diff = after - before, vat = vatFor(ctx.month), withVat = diff * (1 + vat);
    return { headline: '≈ ' + money(withVat) + ' / tháng', rows: [['Điện năng dùng thêm', fix(add, 1) + ' kWh'], ['Chưa thuế', money(diff)], [`Thuế GTGT ${fix(vat * 100, 0)}%`, money(withVat - diff)], ['Ước tính 12 tháng', money(withVat * 12)]],
      details: EVN_SOURCE + '. Phần dùng thêm được tính theo các bậc cao nhất trong tháng của nhà bạn; công suất thực tế thay đổi theo chế độ chạy.' };
  }),
  calc('R17-04', [F('boxw', 'Bề ngang kiện hàng', '90', 'cm'), F('boxh', 'Chiều cao kiện hàng', '190', 'cm'), F('doorw', 'Bề rộng thông thủy cửa', '85', 'cm'), F('doorh', 'Chiều cao thông thủy cửa', '200', 'cm')], v => {
    const fits = n(v.boxw) <= n(v.doorw) && n(v.boxh) <= n(v.doorh);
    return { headline: fits ? 'Kích thước có vẻ lọt cửa thẳng' : 'Có nguy cơ không lọt cửa', tone: fits ? 'ok' : 'warn', rows: [['Chênh lệch bề ngang', fix(n(v.doorw) - n(v.boxw)) + ' cm'], ['Chênh lệch chiều cao', fix(n(v.doorh) - n(v.boxh)) + ' cm']],
      details: 'Chưa xét quay đồ, độ dày bì, tay nắm, góc cầu thang hoặc chỗ xoay; phải đo thực tế trước khi đặt mua.' };
  }),
  calc('R18-02', [F('w', 'Chiều ngang tường', '4', 'm'), F('h', 'Chiều cao tường', '3', 'm'), F('exclude', 'Diện tích cửa, ô trống không sơn', '2', 'm²'), F('layers', 'Số lớp sơn', '2', 'lớp'), F('coverage', 'Định mức phủ ghi trên lon', '10', 'm²/lít/lớp'), F('reserve', 'Dự phòng', '10', '%')], v => {
    const area = Math.max(0, positive(v.w) * positive(v.h) - positive(v.exclude)), liters = area * positive(v.layers) / positive(v.coverage, 0.1) * (1 + positive(v.reserve) / 100);
    return { headline: fix(liters, 2) + ' lít sơn', rows: [['Diện tích cần sơn', fix(area, 2) + ' m²'], ['Lượng sơn sau dự phòng', fix(liters, 2) + ' lít']],
      details: 'Định mức thay đổi theo loại sơn và nền tường. Làm tròn theo quy cách lon có bán.' };
  }),
  calc('R20-02', [F('w', 'Rộng ô cửa', '150', 'cm'), F('h', 'Cao ô cửa', '180', 'cm'), F('side', 'Phần chừa mỗi bên', '15', 'cm'), F('drop', 'Phần chừa phía dưới', '20', 'cm'), F('full', 'Độ nhún vải', '1,8', 'lần')], v => {
    const rod = positive(v.w) + 2 * positive(v.side);
    return { headline: fix(rod * positive(v.full), 0) + ' cm vải ngang', rows: [['Rộng thanh treo gợi ý', fix(rod, 0) + ' cm'], ['Chiều dài rèm tham khảo', fix(positive(v.h) + positive(v.drop), 0) + ' cm']],
      details: 'Cách đo thực tế còn phụ thuộc kiểu rèm, vị trí treo và quy cách nhà bán; cần đối chiếu trước khi mua.' };
  }),
  calc('R16-02', [F('dish1', 'Món thứ nhất', 'Canh rau', undefined, 'text'), F('min1', 'Phút dùng bếp món 1', '12', 'phút'), F('dish2', 'Món thứ hai', 'Trứng chiên', undefined, 'text'), F('min2', 'Phút dùng bếp món 2', '8', 'phút'), F('dish3', 'Món thứ ba', 'Rau xào', undefined, 'text'), F('min3', 'Phút dùng bếp món 3', '10', 'phút')], v => {
    const dishes = [1, 2, 3].map(i => ({ name: text(v['dish' + i], 'Món ' + i), min: positive(v['min' + i]) })).sort((a, b) => b.min - a.min);
    return { headline: fix(dishes.reduce((s, d) => s + d.min, 0), 0) + ' phút dùng bếp',
      body: 'THỨ TỰ THAM KHẢO KHI CHỈ CÓ MỘT BẾP\n' + dishes.map((d, i) => `${i + 1}. ${d.name}: ${fix(d.min, 0)} phút`).join('\n') + '\n\nBắt đầu món lâu nhất; sơ chế món sau trong lúc món trước đang nấu, miễn là vẫn trông được bếp.',
      details: 'Tổng thời gian bếp không gồm sơ chế, rửa hoặc thời gian chờ; không rời bếp đang đun để làm việc khác.' };
  }),
  calc('R16-04', [F('who', 'Người được tặng', 'người thân', undefined, 'text'), F('interests', 'Sở thích hoặc nhu cầu thực tế', 'thích đọc sách, uống trà', undefined, 'textarea'), F('budget', 'Ngân sách tối đa', '300.000', '₫')], v => ({
    headline: 'Bộ lọc chọn quà',
    body: `Người nhận: ${text(v.who)}\nSở thích: ${text(v.interests)}\nNgân sách: ${money(n(v.budget))}\n\n1. Món dùng được thường xuyên, đúng sở thích.\n2. Trải nghiệm cùng nhau trong ngân sách.\n3. Món tự chuẩn bị có lời nhắn riêng.\n\nKiểm tra xem họ đã có món tương tự chưa trước khi mua.`,
    details: 'Bạn tự chọn món thực tế; công cụ không gợi ý sản phẩm hay giá bán.' }), FORM),
  calc('R02-02', [F('main', 'Nguyên liệu chính đang có', 'trứng, cà chua, rau cải', undefined, 'text'), F('rice', 'Món tinh bột có sẵn', 'cơm', undefined, 'text'), F('meal', 'Bạn muốn ưu tiên điều gì?', 'ít rửa bát', undefined, 'text')], v => ({
    headline: 'Kế hoạch 2 bữa từ nguyên liệu hiện có',
    body: `NGUYÊN LIỆU CHÍNH\n${text(v.main)}\n\nTINH BỘT\n${text(v.rice)}\n\nBỮA 1\nChọn một món dùng nguyên liệu dễ hỏng trước. Chuẩn bị phần ăn vừa đủ, nấu chín và kiểm tra khẩu vị.\n\nBỮA 2\nDùng phần nguyên liệu chưa chế biến còn lại để tạo món khác. Không để thực phẩm chín ngoài nhiệt độ phòng quá lâu.\n\nƯU TIÊN\n${text(v.meal)}`,
    details: 'Đây là khung lên kế hoạch, không phải công thức chính xác cho những nguyên liệu chưa xác minh. Bảo quản riêng thực phẩm sống và chín.' }), FORM),
  calc('R19-04', [F('device', 'Tài liệu đang in từ', 'Điện thoại / Máy tính', undefined, 'text'), F('paper', 'Khổ giấy', 'A4', undefined, 'text'), F('issue', 'Phần bị mất hoặc tràn trang', 'Chữ gần mép phải bị cắt', undefined, 'textarea'), F('settings', 'Cài đặt hiện tại', 'Tỷ lệ 100%; dọc', undefined, 'textarea')], v => ({
    headline: 'Checklist kiểm tra trước khi in lại',
    body: `THIẾT BỊ: ${text(v.device)}\nKHỔ GIẤY: ${text(v.paper)}\nLỖI: ${text(v.issue)}\nTHIẾT LẬP: ${text(v.settings)}\n\nCẦN KIỂM TRA\n□ Khổ giấy trong tệp và máy in\n□ Tỷ lệ "Vừa trang" (Fit to page) hay "Kích thước thật" (Actual size)\n□ Vùng lề không in được\n□ Chiều dọc hoặc ngang\n□ Bản xem trước một trang trước khi in cả bộ`,
    details: 'Công cụ chỉ lập danh sách kiểm tra; không sửa tệp hay điều khiển máy in.' }), FORM),
  select('R01-02', 'Trong bếp bạn đang có gì?', ['Có trứng và rau', 'Có cơm nguội và ít đồ ăn kèm', 'Có mì hoặc bún và một loại đạm'], [
    'Thử trứng xào rau hoặc trứng hấp. Kiểm tra nguyên liệu còn dùng được, sau đó chọn một món nấu trong khoảng 15 phút.',
    'Thử cơm rang rau/trứng nếu đủ nguyên liệu. Cơm đã nấu phải được bảo quản đúng cách; không dùng nếu có dấu hiệu hỏng hoặc không rõ điều kiện bảo quản.',
    'Thử mì/bún trộn hoặc món nước đơn giản với phần đạm đã được nấu chín an toàn. Nêm từ ít đến nhiều.'], 'Gợi ý dựa trên nhóm nguyên liệu bạn chọn, chưa kiểm tra thực phẩm cụ thể.'),
  select('R01-04', 'Hôm nay bạn còn bao nhiêu năng lượng?', ['Chỉ đủ làm 2 phút', 'Có thể dành khoảng 10 phút', 'Muốn dọn gọn một khu vực'], [
    'Chọn đúng một chỗ: gom rác nhìn thấy được và bỏ đúng nơi. Xong là đủ cho hôm nay.',
    'Đặt hẹn 10 phút: 3 phút gom rác, 4 phút đưa đồ về chỗ, 3 phút lau một mặt phẳng. Dừng khi hết thời gian.',
    'Chọn bàn hoặc góc giường. Di chuyển đồ không thuộc khu vực đó, lau sạch bề mặt và để lại chỉ đồ thường dùng.']),
  select('R02-05', 'Bạn đang né một việc vì lý do nào?', ['Không biết làm bước đầu', 'Việc có quá nhiều bước', 'Sợ làm không tốt'], [
    'Viết ra một động tác đầu tiên không mất quá 2 phút: mở tài liệu, lấy đồ cần thiết hoặc ghi tên việc. Chỉ cần bắt đầu động tác này.',
    'Chia việc thành 3 phần: chuẩn bị, làm phần nhỏ, kiểm tra. Chọn phần làm trong 5 phút đầu và tạm bỏ qua phần còn lại.',
    'Đặt mục tiêu tạo bản nháp chưa hoàn hảo. Dành 5 phút làm thử, rồi quyết định có tiếp tục hoặc nghỉ.']),
  select('R06-02', 'Mạng đang gặp hiện tượng nào?', ['Một thiết bị không kết nối được', 'Tất cả thiết bị đều mất mạng', 'Có mạng nhưng tải rất chậm'], [
    'Kiểm tra Wi-Fi trên thiết bị, chế độ máy bay và kết nối tới đúng mạng. Thử kết nối một thiết bị khác trước khi đổi cấu hình router.',
    'Quan sát đèn thiết bị mạng và thông báo của nhà cung cấp; kiểm tra dây cáp nếu có thể làm an toàn. Nếu đang có dấu hiệu điện bất thường, không thao tác thiết bị.',
    'Thử đứng gần router, tạm ngừng các lượt tải nặng, so sánh một thiết bị khác và một vị trí khác để phân biệt vùng phủ với đường truyền.'], 'Không đặt lại router về cài đặt gốc khi chưa lưu cấu hình và thông tin kết nối.'),
  select('R10-05', 'Bạn đang chuẩn bị mua món đồ cũ nào?', ['Điện thoại hoặc laptop', 'Đồ điện gia dụng', 'Bàn, ghế hoặc đồ nội thất'], [
    'Kiểm tra ngoại hình, tình trạng pin, màn hình, cổng, nguồn gốc và quyền sở hữu. Thử các chức năng có thể kiểm tra tại chỗ và yêu cầu thoát tài khoản cá nhân trước khi nhận.',
    'Đọc nhãn thông số, kiểm tra ngoại hình, dây/cáp, thời gian đã sử dụng, tình trạng vận hành và chính sách đổi trả. Không tự thử máy có dấu hiệu điện hoặc cơ cấu nguy hiểm.',
    'Đo kích thước và đường vận chuyển; thử độ vững, tình trạng mối nối, bản lề, mốc và hư hỏng. Chụp điểm lỗi trước khi chốt giá.']),
  select('R13-05', 'Món ăn đang gặp tình trạng nào?', ['Quá mặn', 'Quá cay', 'Quá khô'], [
    'Thêm từng ít nước dùng hoặc nguyên liệu chưa nêm (nếu phù hợp), đun lại và nếm khi an toàn. Không cố pha loãng món đã hỏng.',
    'Có thể tăng lượng nguyên liệu nền không cay hoặc ăn kèm thực phẩm phù hợp. Không thêm tùy tiện nhiều đường vào mọi món.',
    'Kiểm tra món có cháy hay không. Thử bổ sung một ít nước/sốt phù hợp và làm ẩm bằng nhiệt thấp, tránh đun thêm quá lâu.']),
  select('R18-05', 'Giày của bạn làm bằng gì?', ['Vải / lưới', 'Da thật / da tổng hợp', 'Không rõ chất liệu'], [
    'Thấm bằng khăn khô, tháo lót nếu nhà sản xuất cho phép, nhét giấy sạch hút ẩm rồi hong thông thoáng.',
    'Lau thấm nhẹ, tránh ngâm và nguồn nhiệt cao; tham khảo nhãn chăm sóc.',
    'Ưu tiên thấm khô và thông gió, tránh máy sấy nóng cho đến khi xác định chất liệu.']),
  select('R21-05', 'Nước đang chảy ở vị trí nào?', ['Chảy liên tục trong lòng bồn', 'Rò ra sàn nhà', 'Không nhìn thấy nhưng vẫn nghe nước'], [
    'Nếu có thể thao tác an toàn, thử quan sát phao và nút xả; không tự tháo khi chưa hiểu cấu tạo.',
    'Tránh để nước tiếp cận thiết bị điện, khóa van cấp nếu an toàn và liên hệ thợ.',
    'Ghi lại thời điểm và âm thanh, tìm nơi nước đang chảy; nhờ thợ khi chưa xác định.']),
  // GĐ11.3 · công cụ của bài rủi ro cao, câu chữ theo nguồn đã kiểm ngày 4/12/2026.
  calc('R17-02', [F('p1', 'Công suất thiết bị 1', '800', 'W'), F('p2', 'Công suất thiết bị 2', '1500', 'W'), F('p3', 'Công suất thiết bị 3', '0', 'W', 'number', true), F('rated', 'Định mức ghi trên ổ cắm / ổ nối', '2200', 'W')], v => {
    const sum = positive(v.p1) + positive(v.p2) + positive(v.p3), rated = positive(v.rated), over = rated > 0 && sum > rated;
    return { headline: fix(sum, 0) + ' W dùng cùng lúc', tone: over ? 'warn' : undefined, rows: [['Định mức bạn nhập', fix(rated, 0) + ' W'], ['So với định mức', over ? 'VƯỢT ' + fix(sum - rated, 0) + ' W' : 'Chưa vượt định mức ghi trên ổ']],
      details: over ? 'Không dùng các thiết bị này cùng lúc qua ổ này; chuyển thiết bị công suất lớn sang ổ khác.' : 'Chưa vượt định mức không có nghĩa là an toàn: Cảnh sát PCCC khuyến cáo không cắm nhiều thiết bị công suất lớn vào cùng một ổ. Ổ nóng, có mùi khét thì ngừng dùng.' };
  }, 'Đây chỉ là phép cộng công suất, không phải kiểm tra an toàn điện.'),
  select('R17-03', 'Xe đang có biểu hiện nào?', ['Bấm đề không quay, đèn yếu hoặc không sáng', 'Đề quay nhưng máy không nổ', 'Có khói, mùi khét hoặc mùi xăng'], [
    'Kiểm tra khoá điện ở On, chân chống bên đã gạt lên và đã bóp phanh khi đề. Vẫn không quay thì có thể do cầu chì hoặc bình điện (lỏng cực, yếu); nhờ cửa hàng ủy nhiệm kiểm tra.',
    'Kiểm tra còn xăng và làm lại đúng các bước khởi động; nếu đèn báo lỗi động cơ sáng thì đưa xe tới cửa hàng ủy nhiệm sớm.',
    'Dừng thử khởi động, tránh xa xe và nguồn lửa; có cháy thì gọi 114.'], 'Theo sách hướng dẫn Honda Vision; dòng xe khác hãy xem sách hướng dẫn của xe bạn.'),
  select('R18-03', 'Tủ lạnh đã mất điện bao lâu?', ['Dưới 4 giờ, cửa giữ đóng', 'Hơn 4 giờ hoặc không rõ', 'Đồ trong ngăn đá đã mềm'], [
    'Giữ cửa đóng; đồ ở ngăn mát thường vẫn an toàn. Có nhiệt kế thì kiểm tra lại khi có điện: dưới 4°C là ổn.',
    'Bỏ đồ dễ hỏng như thịt, cá, trứng, sữa, đồ ăn thừa. Không nếm để thử. Còn phân vân thì bỏ.',
    'Đồ còn tinh thể đá hoặc còn lạnh dưới 4°C thì có thể cấp đông lại hoặc nấu ngay; đồ đã ấm thì bỏ. Ngăn đá đầy giữ lạnh khoảng 48 giờ, đầy nửa khoảng 24 giờ nếu cửa đóng.'], 'Theo hướng dẫn của CDC và FoodSafety.gov.'),
  select('R19-01', 'Máy lạnh đang chảy nước ở đâu?', ['Nước nhỏ từ dàn lạnh xuống sàn', 'Nước gần ổ cắm hoặc dây điện', 'Có mùi khét, tia lửa hoặc âm thanh bất thường'], [
    'Tắt máy, hứng nước và ghi vị trí nước nhỏ để báo thợ. Thường do ống thoát nước tắc hoặc dàn lạnh bẩn; không tự tháo mặt nạ hay chạm bộ phận điện.',
    'Không chạm vùng nước hay ổ điện. Chỉ ngắt điện khi đứng ở chỗ hoàn toàn khô, rồi gọi người có chuyên môn.',
    'Tránh xa máy, không chạy tiếp hay tự sửa; có cháy thì gọi 114.'], 'Nguyên nhân thường gặp theo Panasonic và Midea Việt Nam.'),
  select('R20-05', 'Tình trạng nước hiện tại?', ['Nước mới gần cửa, còn lối ra an toàn', 'Nước đã chạm ổ điện hoặc thiết bị', 'Nước dâng nhanh hoặc lối ra không an toàn'], [
    'Ngắt cầu dao tổng khi còn đứng ở chỗ khô, rút phích và kê đồ điện lên cao, chuẩn bị đưa người lên chỗ cao.',
    'Không chạm thiết bị, ổ cắm và không lội vào để ngắt cầu dao. Ra khỏi vùng nước rồi báo điện lực hoặc gọi 114.',
    'Ưu tiên tính mạng: lên chỗ cao nhất có thể, không lội qua dòng chảy, gọi 112 hoặc 114 và báo số người, vị trí.'], 'Theo khuyến cáo của ngành điện; 112 là số tìm kiếm cứu nạn, 114 là cứu nạn cứu hộ.'),
  select('R21-02', 'Máy giặt rung lắc đến mức nào?', ['Rung hơn thường ngày', 'Rung mạnh, máy xê dịch hoặc đập vào tường', 'Có mùi khét, rò nước hoặc dấu hiệu điện bất thường'], [
    'Thường do đồ dồn một phía. Chờ máy dừng hẳn, dàn đều đồ rồi vắt lại.',
    'Dừng chương trình, chờ lồng dừng hẳn. Máy mới lắp: kiểm tra đã tháo ốc giữ lồng giặt chưa; bỏ chân đế lỏng hoặc vật kê, chỉnh chân máy cho cân bằng. Vẫn rung thì gọi bảo hành.',
    'Ngừng dùng, tránh chạm nước và dây điện; ngắt điện từ chỗ khô rồi gọi thợ hoặc bảo hành.'], 'Theo hướng dẫn của Samsung Việt Nam.'),
  select('R22-01', 'Tình trạng điện thoại của bạn?', ['Pin hao nhanh nhưng máy bình thường', 'Máy hay tắt đột ngột dù còn pin', 'Pin phồng, máy nóng bất thường hoặc có mùi lạ'], [
    'Xem mục Pin trong Cài đặt: ứng dụng tốn pin, độ sáng, kết nối; cập nhật phần mềm rồi theo dõi vài ngày.',
    'Kiểm tra tình trạng pin (máy Samsung: Samsung Members › Hỗ trợ › Trạng thái pin) và mang tới trung tâm bảo hành kiểm tra.',
    'Ngừng sạc, ngừng dùng, để máy xa vật dễ cháy; không tự tháo pin. Mang tới trung tâm bảo hành.'], 'Pin phồng hoặc nóng bất thường luôn ưu tiên an toàn.'),
  select('R22-05', 'Bạn đang ở tình huống nào?', ['Thang dừng, vẫn liên lạc được', 'Có người bị thương hoặc khó thở', 'Thấy cửa hé hoặc muốn tự mở'], [
    'Bấm nút khẩn cấp hoặc dùng điện thoại trong cabin; gọi số cứu hộ dán trong thang hoặc 114, báo toà nhà, vị trí thang và số người.',
    'Gọi 114 và nói rõ có người bị thương hoặc khó thở; cần cấp cứu thì gọi thêm 115.',
    'Không cạy cửa, không trèo qua cửa hé hay nóc cabin. Đứng tránh cửa và chờ cứu hộ.'], 'Theo khuyến cáo của Cảnh sát PCCC và CNCH.'),
  // GĐ11.4 · công cụ N (gói P9). Ô tuỳ chọn để trống là "chưa rõ", không tính là 0; không bao giờ kết luận "đủ tiền" hay "an toàn".
  calc('N003', [F('cash', 'Số tiền còn dùng được', '700.000', '₫'), F('days', 'Số ngày tới kỳ có tiền tiếp theo', '5', 'ngày'), F('must', 'Tổng khoản bắt buộc (trọ, đi lại, ăn cơ bản)', '250.000', '₫'), F('keep', 'Khoản dự phòng muốn giữ (để trống nếu chưa rõ)', '100.000', '₫', 'number', true)], v => {
    const days = n(v.days), keepKnown = blank(v.keep) === false, flex = n(v.cash) - n(v.must) - (keepKnown ? positive(v.keep) : 0);
    const keepRow: [string, string] = ['Dự phòng', keepKnown ? money(positive(v.keep)) : 'chưa rõ'];
    if (days < 1 || days > 62) return { headline: 'Kiểm tra lại số ngày', tone: 'warn', rows: [keepRow], details: 'Số ngày nên từ 1 đến 62. Nếu chưa chắc ngày có tiền, hãy lấy mốc muộn nhất.' };
    if (flex < 0) return { headline: 'Đang thiếu ' + money(-flex), tone: 'warn', rows: [['Tiền còn dùng được', money(n(v.cash))], ['Khoản bắt buộc', money(n(v.must))], keepRow],
      details: 'Đánh dấu khoản có thể xin dời hay chia nhỏ (ví dụ hỏi chủ trọ) hoặc tìm hỗ trợ an toàn từ người thân. Không vay nóng, vay lãi cao, không cắt tiền ăn hay thuốc.' };
    return { headline: money(flex / days) + ' / ngày (tham khảo)', rows: [['Phần linh hoạt', money(flex)], keepRow, ['Số ngày', fix(days, 0) + ' ngày']],
      details: (keepKnown ? '' : 'Bạn chưa nhập khoản dự phòng nên đây là tạm tính. ') + 'Đây là mức tham khảo cho phần chi linh hoạt, chưa phải kết luận bạn đủ tiền.' };
  }),
  calc('N005', [F('income', 'Thu nhập thực nhận kỳ này (không đều thì lấy mức thấp)', '8.000.000', '₫'), F('must', 'Chi phí thiết yếu và khoản đến hạn', '5.600.000', '₫'), F('keep', 'Khoản dự phòng muốn giữ (để trống nếu chưa rõ)', '600.000', '₫', 'number', true), F('send', 'Mức muốn gửi về nhà', '1.500.000', '₫')], v => {
    const keepKnown = blank(v.keep) === false, room = n(v.income) - n(v.must) - (keepKnown ? positive(v.keep) : 0), send = positive(v.send), after = room - send;
    const rows: [string, string][] = [['Phần còn lại tạm tính', money(room)], ['Dự phòng', keepKnown ? money(positive(v.keep)) : 'chưa rõ'], ['Mức muốn gửi', money(send)]];
    const note = keepKnown ? '' : 'Bạn chưa nhập khoản dự phòng nên đây là tạm tính. ';
    if (room <= 0) return { headline: 'Chưa còn phần dư sau chi thiết yếu', tone: 'warn', rows, details: note + 'Kỳ này nên nói trước với gia đình rằng chưa gửi được hoặc gửi ít hơn. Không vay hay cắt tiền ăn, thuốc, tiền nhà để gửi.' };
    if (after < 0) return { headline: 'Vượt ' + money(-after) + ' so với phần còn lại', tone: 'warn', rows, details: note + 'Thử giảm mức gửi hoặc đổi nhịp gửi và bàn trước với gia đình. Không vay hay cắt tiền ăn, thuốc, tiền nhà để gửi.',
      body: 'Kỳ này con chưa gửi được như dự định vì còn phải giữ tiền cho các khoản thiết yếu. Con tính lại xong sẽ báo nhà mình mức gửi nhé.' };
    return { headline: 'Còn ' + money(after) + ' sau khi gửi', rows, details: note + 'Đây là phương án để bạn tự cân nhắc, chưa phải mức gửi an toàn. Công cụ không chuyển tiền.',
      body: `Kỳ này con dự định gửi về ${money(send)}. Nếu thu nhập thay đổi, con sẽ báo lại sớm để nhà mình cùng tính.` };
  }, 'Tạm tính theo số bạn nhập; sửa lời nhắn cho đúng cách xưng hô trong nhà.'),
  calc('N015', [F('start', 'Chỉ số đầu kỳ', '1.240', 'kWh/m³'), F('end', 'Chỉ số cuối kỳ', '1.325', 'kWh/m³'), F('bill', 'Tổng tiền trên hoá đơn', '480.000', '₫'), F('people', 'Số người chia đều', '3', 'người')], v => {
    const start = n(v.start), end = n(v.end), bill = Math.round(positive(v.bill)), people = Math.min(20, Math.round(positive(v.people, 1)));
    if (end < start) return { headline: 'Cần đối chiếu', tone: 'warn', rows: [['Chỉ số đầu', fix(start, 2)], ['Chỉ số cuối', fix(end, 2)]],
      details: 'Số cuối nhỏ hơn số đầu: có thể đã thay công tơ hoặc ghi nhầm. Chưa chốt tiền; xem lại ảnh công tơ cùng chủ trọ và cả phòng.' };
    const each = Math.floor(bill / people), rest = bill - each * people;
    return { headline: money(each) + ' / người', rows: [['Lượng dùng', fix(end - start, 2) + ' (đơn vị công tơ)'], ['Tổng hoá đơn', money(bill)], ['Số người', fix(people, 0) + ' người'], ...(rest > 0 ? [['Phần lẻ', money(rest) + ', cả phòng chọn một người trả'] as [string, string]] : [])],
      details: 'Chia theo tổng hoá đơn bạn nhập, không tự áp giá điện nước. Chỉ chia đều khi cả phòng đã đồng ý; chia theo tỷ lệ thì dùng Ví · Chia tiền ở ghép.' };
  }),
  calc('N012', [F('people', 'Số người ở cùng phòng', '3', 'người'), F('notice', 'Khách ghé ngắn: báo trước bao lâu', 'trước 2 tiếng, nhắn trong nhóm', undefined, 'text', true), F('overnight', 'Khách ở qua đêm', 'báo trước 1 ngày, tối đa 2 đêm', undefined, 'text', true), F('private', 'Khu vực riêng, không dẫn khách vào', 'giường và tủ của từng người', undefined, 'textarea', true)], v => {
    const people = Math.min(8, Math.max(2, Math.round(n(v.people)))), open = 'chưa thống nhất';
    return { headline: 'Bản nháp cho ' + people + ' người', rows: [['Trạng thái', 'Đề xuất, chưa phải quy ước']],
      body: `BẢN NHÁP QUY ƯỚC KHÁCH ĐẾN CHƠI\n\n1. Khách ghé ngắn: ${text(v.notice, open)}.\n2. Khách ở qua đêm: ${text(v.overnight, open)}.\n3. Khu vực riêng: ${text(v.private, open)}.\n4. Đông người: hỏi ý cả phòng trước.\n5. Giữ yên tĩnh và vệ sinh khu chung sau khi khách về.\n\nPHẢN HỒI\n` + Array.from({ length: people }, (_, i) => `Người ${i + 1}: □ Đồng ý  □ Cần sửa  □ Chưa hỏi`).join('\n'),
      details: 'Chỉ coi là quy ước khi mọi người đã đồng ý; đối chiếu nội quy nhà trọ hoặc hợp đồng thuê. Không cần lưu tên hay số điện thoại của khách.' };
  }, FORM),
  select('N013', 'Nói chuyện trực tiếp với bạn cùng phòng có ổn không?', ['Ổn, chỉ hơi ngại mở lời', 'Chưa chắc ai đã dùng', 'Lo bị đe doạ hoặc căng thẳng'], [
    'Nói điều đã thấy và điều mong muốn, không đoán ý: “Mình thấy [món đồ] được dùng khi chưa hỏi mình. Lần sau bạn hỏi trước giúp mình nhé.” Bạn có thể soạn sẵn trong Soạn lời.',
    'Hỏi để làm rõ, không kết tội: “Bạn có dùng [món đồ] của mình không? Nếu cần thì cứ hỏi mình trước nhé.”',
    'Không cần đối thoại trực tiếp lúc này. Cất riêng đồ quan trọng, nhờ chủ nhà hoặc người thân hỗ trợ; có nguy hiểm thì gọi 113.'], 'Lời nhắn chỉ là bản nháp; việc trao đổi xong khi đã nói chuyện ngoài đời.'),
  calc('N021', [F('hours', 'Giờ làm', '8:30 – 17:30', undefined, 'text', true), F('contact', 'Người có thể hỏi (tên hoặc vai trò)', 'chị trưởng nhóm', undefined, 'text', true), F('first', 'Việc đầu tiên cần làm (mỗi dòng một việc, tối đa ba)', 'Nhận máy và tài khoản', undefined, 'textarea'), F('questions', 'Điều chưa rõ, ghi thành câu hỏi', 'Nghỉ trưa lúc mấy giờ?', undefined, 'textarea', true)], v => {
    const list = (s: string) => String(s ?? '').split('\n').map(x => x.trim()).filter(Boolean);
    const first = list(v.first), questions = list(v.questions);
    return { headline: 'Sổ tay ngày đầu đi làm', rows: [['Giờ làm', text(v.hours, 'chưa rõ')], ['Người có thể hỏi', text(v.contact, 'chưa rõ')]],
      body: `VIỆC ĐẦU TIÊN\n${first.length ? first.slice(0, 3).map((x, i) => `${i + 1}. ${x}`).join('\n') : '(chưa ghi)'}${first.length > 3 ? '\n(Ba việc là đủ cho hôm nay; việc khác để sau.)' : ''}\n\nCÂU HỎI CẦN HỎI LẠI\n${questions.length ? questions.map(x => '□ ' + x).join('\n') : '(chưa có)'}\n\nCUỐI NGÀY\nMột điều đã làm được:\nMột điều cần hỏi ngày mai:`,
      details: 'Không ghi mật khẩu, mã đăng nhập, dữ liệu khách hàng hay tài liệu nội bộ. Sổ tay không thay buổi hướng dẫn an toàn lao động.' };
  }, FORM),
  select('N041', 'Bạn nghĩ vì sao mình hay bấm hoãn?', ['Ngủ chưa đủ', 'Ngủ đủ nhưng khó tỉnh', 'Thói quen, chưa rõ lý do'], [
    'Thử đi ngủ sớm hơn một chút thay vì đặt thêm chuông. Đừng cắt bớt giờ ngủ để dậy sớm hơn.',
    'Để báo thức xa giường để phải đứng dậy mới tắt được, rồi mở rèm hoặc bật đèn ngay.',
    'Chuẩn bị từ tối một việc đầu tiên cho buổi sáng (cốc nước, quần áo) và ghi vài sáng xem còn bấm hoãn không; quên ghi một ngày cũng không sao.'], 'Mỗi lần chỉ thử một thay đổi. Mệt kéo dài hoặc buồn ngủ khi lái xe thì nên đi khám.'),
  select('N042', 'Điều gì hay khiến bạn lướt tiếp?', ['Nội dung này nối sang nội dung khác', 'Tin nhắn và thông báo', 'Buồn chán hoặc khó ngủ'], [
    'Đặt điểm dừng là “hết nội dung này” hoặc một giờ cụ thể, rồi úp điện thoại xuống và làm việc thay thế 2 phút.',
    'Bật chế độ ngủ hoặc tập trung, vẫn cho cuộc gọi của người thân lọt qua; sạc máy xa giường.',
    'Chọn một việc nhẹ như đọc vài trang sách hay chuẩn bị đồ cho mai. Khó ngủ kéo dài thì nên hỏi bác sĩ.'], 'Thử một tối rồi ghi cảm nhận; không cần chuỗi ngày liên tiếp.'),
  calc('N045', [F('skill', 'Kỹ năng muốn thử', 'nấu cơm bằng nồi thường', undefined, 'text'), F('goal', 'Thấy được gì sau 10 phút', 'viết ra 3 bước và thử bước đầu', undefined, 'text'), F('stuck', 'Trở ngại lần trước, nếu có', 'không nhớ tỉ lệ nước', undefined, 'text', true)], v => ({
    headline: 'Buổi 10 phút: ' + text(v.skill, 'kỹ năng mới'),
    body: `ĐẦU RA SAU BUỔI\n${text(v.goal, '(viết một điều nhìn thấy được)')}${blank(v.stuck) ? '' : `\nLần này để ý: ${text(v.stuck)}`}\n\n2 phút · Chuẩn bị tài liệu, dụng cụ\n6 phút · Làm thử\n2 phút · Đối chiếu với đầu ra, sửa một lỗi\n\nSAU BUỔI\n□ Đã thử  □ Còn vướng  □ Cần làm nhẹ hơn\nMệt thì chỉ làm 2 phút chuẩn bị là đủ.`,
    details: 'Đã thử khác với thành thạo. Kỹ năng có rủi ro như điện, gas hay sơ cứu cần học theo hướng dẫn an toàn.' }), FORM),
];

export const toolFor = (ref: string) => FIX_TOOLS.find(t => t.ref === ref.toUpperCase()) ?? null;
// Kết quả chỉ hiện khi đã nhập đủ các ô số bắt buộc (ô chữ để trống thì dùng "—").
export function toolReady(tool: Extract<FixTool, { kind: 'calc' }>, values: Record<string, string>) {
  return tool.fields.filter(f => !f.optional && f.type === 'number').every(f => String(values[f.key] ?? '').trim() !== '')
    && (tool.fields.some(f => f.type === 'number' && !f.optional) || tool.fields.some(f => String(values[f.key] ?? '').trim()));
}
export function runTool(tool: Extract<FixTool, { kind: 'calc' }>, values: Record<string, string>, month: string): ToolResult | null {
  return toolReady(tool, values) ? tool.compute(values, { month }) : null;
}
// Chữ của kết quả để chép vào phiếu hay gửi đi.
export function toolResultText(result: ToolResult) {
  return [result.headline, ...(result.rows ?? []).map(([k, v]) => `${k}: ${v}`), ...(result.body ? ['', result.body] : []), '', result.details].join('\n').trim();
}
