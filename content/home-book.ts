// Fixed lists for Sổ nhà (from the package's SAFETY_DEFS, EMERGENCY_KIT_DEFS, RENTAL_CHECKOUT_ITEMS, HANDBOOK_GROUPS).
import type { CHECKOUT_KEYS, HOME_INFO_GROUPS, KIT_KEYS, SAFETY_KEYS } from '../lib/life-spaces';
export const SAFETY_ITEMS: Record<typeof SAFETY_KEYS[number], { label: string; hint: string }> = {
  'fire-extinguisher': { label: 'Bình chữa cháy', hint: 'Còn hạn dùng, kim áp suất ở vùng xanh, chốt và vòi không hư, để ở chỗ dễ lấy.' },
  'smoke-detector': { label: 'Thiết bị báo khói', hint: 'Bấm nút thử còn kêu, pin chưa yếu, mắt cảm biến không bị bụi che.' },
  electrical: { label: 'Điện & aptomat', hint: 'Aptomat bấm thử còn nhảy, ổ cắm không lỏng hay cháy xém, dây không nứt hở, không cắm quá tải một ổ.' },
  'gas-valve': { label: 'Khoá gas & ống gas', hint: 'Khoá van sau khi nấu, ống không nứt hay gỉ, không có mùi gas lạ quanh bếp.' },
  'door-lock': { label: 'Khoá cửa & cửa sổ', hint: 'Khoá chính, chốt phụ, bản lề còn chắc; cửa sổ thấp và ban công khoá được; chìa dự phòng để đúng chỗ.' },
  'medical-kit': { label: 'Hộp sơ cứu', hint: 'Băng gạc, sát trùng, hạ sốt còn hạn; bổ sung món đã dùng; mọi người trong nhà biết chỗ để.' },
  flashlight: { label: 'Đèn pin khẩn cấp', hint: 'Đèn còn sáng, pin hoặc sạc đầy, để một chỗ cố định dễ tìm khi mất điện.' },
};
export const KIT_ITEMS: Record<typeof KIT_KEYS[number], { name: string; unit: string; recommended: number; hint: string }> = {
  water: { name: 'Nước uống dự trữ', unit: 'lít', recommended: 6, hint: 'Khoảng 2 lít mỗi người mỗi ngày, đủ 3 ngày.' },
  'dry-food': { name: 'Thực phẩm khô', unit: 'gói, hộp', recommended: 6, hint: 'Mì, lương khô, đồ hộp đủ khoảng 3 ngày; xem hạn dùng.' },
  meds: { name: 'Thuốc cơ bản', unit: 'loại', recommended: 4, hint: 'Hạ sốt, giảm đau, tiêu hoá, băng gạc và thuốc riêng đang dùng.' },
  flashlight: { name: 'Đèn pin', unit: 'cái', recommended: 1, hint: 'Còn sáng tốt, để chỗ cố định.' },
  power: { name: 'Pin & sạc dự phòng', unit: 'cái', recommended: 1, hint: 'Ít nhất một sạc dự phòng đã sạc đầy.' },
  cash: { name: 'Tiền mặt dự phòng', unit: 'đồng', recommended: 500000, hint: 'Mệnh giá nhỏ, phòng khi mất điện hoặc không chuyển khoản được.' },
  documents: { name: 'Bản sao giấy tờ', unit: 'bộ', recommended: 1, hint: 'Căn cước, bảo hiểm, giấy tờ xe… trong túi chống nước.' },
};
export const CHECKOUT_ITEMS: Record<typeof CHECKOUT_KEYS[number], string> = {
  'kiem-tra-hu-hong': 'Kiểm tra hư hỏng, phân biệt cái có sẵn và cái phát sinh',
  'chot-dien-nuoc': 'Chụp công tơ điện, nước ngày bàn giao, chốt số cuối',
  'don-ve-sinh': 'Dọn vệ sinh tổng thể',
  'tra-chia-khoa': 'Trả đủ chìa khoá, thẻ từ, remote',
  'thanh-toan-du': 'Thanh toán đủ kỳ cuối và các phí còn thiếu',
  'nhan-lai-coc': 'Thống nhất khoản trừ (nếu có) bằng tin nhắn, nhận lại cọc',
  'chup-anh-ban-giao': 'Chụp ảnh, quay video hiện trạng lúc bàn giao',
  'cap-nhat-dia-chi': 'Cập nhật địa chỉ mới, tạm trú',
};
export const INFO_GROUPS: Record<typeof HOME_INFO_GROUPS[number], { label: string; hint: string; labelPh: string; valuePh: string }> = {
  power: { label: 'Điện & nước', hint: 'Cầu dao, công tơ, van khoá nước: thứ cần tìm ngay khi có sự cố.', labelPh: 'Cầu dao tổng', valuePh: 'Sau cửa chính, hộp xám' },
  network: { label: 'Mạng & wifi', hint: 'Tên wifi cho khách, chỗ đặt modem, số tổng đài nhà mạng.', labelPh: 'Wifi cho khách', valuePh: 'NhaKhach_5G' },
  schedule: { label: 'Lịch khu nhà', hint: 'Giờ đổ rác, giờ đóng cổng, giờ yên tĩnh.', labelPh: 'Đổ rác', valuePh: '19h–21h, xe rác qua đầu ngõ' },
  devices: { label: 'Thiết bị', hint: 'Model, chỗ đặt, điều cần nhớ khi dùng hoặc gọi thợ.', labelPh: 'Máy lạnh phòng ngủ', valuePh: 'Daikin 1HP, mua 2024' },
};
