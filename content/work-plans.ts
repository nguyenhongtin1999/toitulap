import {TASK_TEMPLATES,TASK_TEMPLATE_BROWSE,type TaskTemplate} from './task-templates.ts';

// Two distinct outcomes from the former Checklist catalogue. The other action
// chains point to the existing 30 plans rather than creating duplicate copies.
const continued:TaskTemplate[]=[
 {id:'week-reset-plan',category:'home',title:'Dọn phần đang vướng trong phòng',benefit:'Chỗ cần dùng được dọn trước; phần khác để khi thuận tiện.',when:'Đồ đang chắn một chỗ sinh hoạt hoặc vài món thiết yếu sắp hết.',outcome:'Chỗ đang vướng đã dùng được và đồ thiết yếu đã được kiểm.',tag:'Dọn đúng chỗ cần',photo:'/house-assets/living.webp',steps:[
  {title:'Chọn chỗ đang gây bất tiện nhất',notes:'Chọn lối đi, chỗ nấu, chỗ phơi hoặc một vùng bạn cần dùng. Không cần dọn cả phòng trong một lượt.'},
  {title:'Dọn phần đó và trả đồ về chỗ dễ lấy',notes:'Mang rác và đồ bẩn đi, gom món chưa biết cất đâu riêng. Giữ lối đi và cửa ra vào thông thoáng.'},
  {title:'Kiểm đồ thiết yếu đang thiếu',notes:'Rà món bạn thật sự dùng ở chỗ vừa dọn. Ghi phần cần bổ sung, không mua hộp hay đồ decor chỉ để hoàn thành kế hoạch.'},
 ]},
 {id:'week-choice-plan',category:'work',title:'Chọn việc cho tuần sắp tới',benefit:'Thấy mốc đã hẹn và phần nên giữ, dời hoặc bỏ.',when:'Có nhiều việc đang dở và muốn sắp lại trước tuần mới.',outcome:'Những việc muốn giữ có bước tiếp theo và mốc thực tế nếu cần.',tag:'Giữ phần đáng làm',photo:'/checklist-art/focus-v1.webp',steps:[
  {title:'Đối chiếu các mốc đã hẹn',notes:'Dùng lịch học, ca làm, cuộc hẹn và hạn thật. Mốc chưa rõ thì hỏi lại; không tự đoán ngày phải xong.'},
  {title:'Chọn phần quan trọng, dời hoặc bỏ phần không còn cần',notes:'Xem việc nào ảnh hưởng người khác hoặc giải quyết vấn đề đang vướng. Giữ khối lượng phù hợp lịch của mình và một khoảng cho phát sinh.'},
  {title:'Ghi bước tiếp theo cho phần đã chọn',notes:'Viết một kết quả cụ thể và chọn ngày khi có lý do thực tế. Các việc khác có thể tạm cất; không cần lấp đầy từng ngày.'},
 ]},
];
export const WORK_PLAN_TEMPLATES:TaskTemplate[]=[...TASK_TEMPLATES,...continued];
export const WORK_PLAN_BROWSE:TaskTemplate[]=[...TASK_TEMPLATE_BROWSE,...continued];
