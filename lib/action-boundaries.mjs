import {foldText} from './everyday-math.mjs';

// This assistant only routes to authored tools. These responses never execute
// external actions and never turn a draft or a user check into verified reality.
export function actionBoundary(text) {
 const q=foldText(text);
 const asks=/(lam thay|lam ho|lam giup|gium|giup toi|giup minh|ho toi|ho minh|cho toi|cho minh|ban hay|hay |tu dong|da .*chua|xong chua)/.test(q);
 const result=(kind,text,appId,label,variant)=>({kind,text,action:{appId,label,...(variant?{variant}:{})}});
 if(/(chuyen khoan|chuyen tien|thanh toan|tra no|thu hoi tien|doi tien)/.test(q)&&asks)
  return result('boundary-money','Mình có thể giúp tính và ghi khoản tiền; không chuyển tiền, trả nợ hay thu hồi tiền thay bạn. Một khoản đánh dấu trong app chỉ là ghi nhận của bạn, chưa phải xác nhận giao dịch từ ngân hàng.','money','Xem các khoản đã ghi','budget');
 if(/(goi (dien|cap cuu|cuu ho|tho)|dat (tho|lich kham|lich hen|xe)|lien he .*giup)/.test(q)&&asks)
  return result('boundary-service','Mình chưa gọi điện hoặc đặt dịch vụ. Bạn cần liên hệ trực tiếp và chờ bên cung cấp xác nhận; mình có thể giúp ghi điều cần hỏi. Nếu đang nguy hiểm, mở Trung tâm Sự Cố để tìm kênh trợ giúp.','incident','Mở kênh trợ giúp');
 if(/(gui (tin|email|mail|sms|loi)|nhan tin .*ho |nhan tin .*giup)/.test(q)&&asks&&!/(soan|viet|ban nhap)/.test(q))
  return result('boundary-message','Mình có thể giúp soạn bản nháp để bạn sửa và tự gửi. Hiện chưa có tin nhắn nào được gửi từ cuộc trò chuyện này.','message','Soạn bản nháp');
 if(/(nop (ho so|don)|lam lai (giay to|can cuoc)|ky hop dong|xin viec)/.test(q)&&asks)
  return result('boundary-paperwork','Mình có thể giúp bạn chuẩn bị danh sách giấy tờ. Bạn cần tự nộp qua kênh phù hợp và theo dõi phản hồi; danh sách hoàn tất không có nghĩa hồ sơ đã được tiếp nhận hoặc duyệt.','documents','Chuẩn bị giấy tờ');
 if(/(don (phong|nha|bep)|giat (do|quan ao)|xu ly (mui|moc))/.test(q)&&asks)
  return result('boundary-home','Mình có thể chia việc thành các bước để bạn bắt đầu. Việc dọn, giặt và kiểm tra thực tế vẫn cần bạn hoặc người hỗ trợ thực hiện; app chỉ lưu những bước bạn đánh dấu.','homecare','Chọn vùng cần dọn');
 if(/(xep (do|hanh ly)|kiem ke|soan do)/.test(q)&&asks)
  return result('boundary-packing','Mình có thể tạo danh sách và giữ các lựa chọn của bạn. Bạn cần tự kiểm tra và xếp đồ; số dấu tích không bảo đảm mọi món đang ở trong túi.','pack','Mở danh sách soạn đồ');
 if(/(nau (an|com|bua)|di cho|mua (do|thuc pham))/.test(q)&&asks)
  return result('boundary-meal','Mình có thể gợi ý món và lập danh sách mua theo đồ bạn ghi đang có. Bạn vẫn cần kiểm tra nguyên liệu, mua và nấu; chọn món chưa có nghĩa bữa ăn đã được chuẩn bị.','meal','Xem ý tưởng bữa ăn');
 if(/(khoa cua|tat bep|sua dien|sua nuoc|chong trom|kiem tra .*an toan)/.test(q)&&asks)
  return result('boundary-safety','Mình không kết nối thiết bị hoặc kiểm tra được hiện trường. Bạn cần kiểm tra trực tiếp khi an toàn hoặc nhờ người phù hợp; mình có thể mở hướng dẫn và kênh liên hệ.','incident','Mở Trung tâm Sự Cố');
 if(/(het co don|chua lanh|het buon|lam .*hoa thuan|giai quyet mau thuan)/.test(q)&&asks)
  return result('boundary-wellbeing','Mình có thể giúp bạn ghi lại điều đang vướng hoặc chuẩn bị lời trao đổi. Mình không thể thay đổi cảm xúc hay phản ứng của người khác thay bạn; bạn chọn bước nào thấy phù hợp lúc này.','journal','Ghi lại điều đang vướng');
 return null;
}

export function incidentEvidence(ticket) {
 return ticket?.safe ? 'Bạn ghi nhận đang an toàn' : 'Phiếu đang mở';
}

export const TOOL_EVIDENCE = {
 pets:'Nội dung, số cân và dấu tích do bạn ghi nhận, chưa xác nhận sức khỏe của bé. Dự tính không phải số dư trong Ví. Lịch khám và chăm đặc biệt cần thống nhất với thú y.',
 packing:'Trạng thái do bạn đánh dấu. Hãy kiểm tra đồ thực tế trước khi đi.',
 home:'Ghi lại những bước bạn đã làm; các bước chưa làm vẫn được giữ.',
 shopping:'Đã mua là ghi nhận của bạn. Danh sách này không đặt hàng hoặc thanh toán.',
 pantry:'Đồ đang có và bữa đã ăn do bạn ghi nhận; hãy cập nhật khi thực tế thay đổi.',
 finance:'Các số tiền và khoản đã trả do bạn nhập, không lấy từ tài khoản ngân hàng.',
 moving:'Trạng thái bàn giao và khoản đã trả do bạn ghi nhận, chưa phải xác nhận của bên còn lại.',
papers:'Tên, nơi cất, ngày, dấu tích và tiến độ hồ sơ do bạn nhập; không xác minh giấy tờ, hiệu lực pháp lý hoặc kết quả xử lý hồ sơ. Không lưu số định danh hay bản chụp giấy tờ tại đây.',
};
