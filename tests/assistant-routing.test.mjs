import test from 'node:test';
import assert from 'node:assert/strict';
import {routeAssistant} from '../lib/assistant-router.mjs';
const groups={
 urgent:['Nhà đang cháy','Tôi ngửi thấy mùi gas','Có người bị điện giật','Bạn tôi bất tỉnh','Tôi không thở được','Tôi muốn tự tử','Tôi đang nghĩ đến tự hại'],
 specialist:['Xem hợp đồng thuê giúp tôi','Uống thuốc gì khi mệt?','Tôi muốn giảm cân','Có nên vay thêm không?','Ăn thế này có thiếu chất không?','Đánh giá lãi vay giúp mình'],
 bill:['Chia hóa đơn giúp mình','Chia tiền nhóm 3 người','Chia tiền ăn theo món','Tính bill sau buổi ăn','HÓA ĐƠN có giảm giá','hoa don cua 4 nguoi'],
 outing:['Tính trước buổi đi chơi','Tôi muốn rủ bạn đi cà phê','Hẹn cafe với 3 bạn','Đi ăn cùng cả nhóm','di choi het bao nhieu','Lập dự tính đi chơi'],
 money:['Vừa nhận lương nên chia thế nào','Sợ thiếu tiền cuối tháng','Ngân sách tiền phòng','Chi phí chuyển phòng gồm gì','chia tien cho thang nay','Tôi hết tiền ăn rồi'],
 leave:['Soạn lời xin nghỉ','Mình cần nghỉ phép một ngày','Nhắn xin nghỉ học','Xin nghỉ ngày mai vì có việc','NGHI PHEP vào tuần sau','Giúp viết tin xin nghỉ'],
 move:['Tôi muốn báo chuyển phòng','Báo chuyển nhà vào tháng sau','Chuyển phòng nhắn chủ nhà sao','chuyen nha can bao truoc','Soạn lời báo chuyển','Tin báo chuyển phòng trọ'],
 cook:['Rủ bạn nấu chung','Hẹn nấu cùng cuối tuần','Nấu chung với bạn cùng phòng','nau cung toi nay','Soạn tin nấu chung','Chia việc nấu cùng nhau'],
 writing:['Soạn lời góp ý','Tin nhắn cho bạn cùng phòng','Nói sao với chủ trọ','Vấn đề ở ghép','Nhắn chủ nhà kiểm tra vòi nước','soan loi tu choi'],
 packing:['Soạn đồ đi học','Du lịch hai ngày mang gì','Đi công tác ngày mai','Kiểm tra hành lý','Về quê cuối tuần','soan do cho chuyen di'],
 shopping:['Danh sách cần mua','Đi chợ cần ghi lại gì','Mở danh sách mua','can mua trung va rau','Cần mua đồ dùng','Lưu danh sách mua cho tuần này'],
 compare:['Mua áo mới có hợp túi tiền','Đang định chốt đơn','So sánh giá món muốn mua','mua may pha ca phe','Mua hay để sau','Tôi muốn mua giày'],
 meal:['Hôm nay ăn gì','Nấu ăn từ trứng và rau','Trong bếp còn ít đồ','Xem đồ dự trữ','Tủ lạnh có gì','an gi toi nay'],
 home:['Dọn phòng bắt đầu từ đâu','Nhà sắp có khách','Phòng bừa quá','Quần áo để khắp nơi','Dọn bếp một bước','don nha trong vai phut'],
 light:['Tôi thấy cô đơn','Hôm nay rất mệt','Mình đang quá tải','Tự dưng nhớ nhà','Tôi đang buồn','Hôm nay không ổn'],
 reminder:['Nhắc tôi mang chìa khóa','Lịch giặt đồ hàng tuần','Hay quên trả sách','Hẹn lúc 7 giờ','nhac moi thang','Tạo lời nhắc'],
 diary:['Viết nhật ký hôm nay','Nhìn lại tuần vừa qua','Tổng kết tháng này','Đặt mục tiêu tháng','nhat ky mot dong','Mở nhật ký'],
 capture:['Tôi có một ý tưởng','Từ từ mình nghĩ thêm','Tôi đang chạy bộ','Đầu tiên cứ ghi lại','Đơn vị này nghĩa là gì','Ghi lại ý làm video','Xin chào','Một câu cần cất đi']
};
let total=0;
for(const [kind,phrases] of Object.entries(groups))for(const phrase of phrases){total++;test(`assistant routes: ${phrase}`,()=>{const result=routeAssistant(phrase);assert.equal(result.kind,kind);assert.ok(result.text.length);assert.ok(result.action?.appId);assert.doesNotMatch(result.text,/đã gửi|đã đặt lịch|đã chuyển tiền/i);});}
test('routing corpus covers at least one hundred authored situations',()=>assert.ok(total>=100));
