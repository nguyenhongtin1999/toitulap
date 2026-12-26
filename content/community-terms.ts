import {PRIVACY_PUBLICATION} from './privacy-catalog.ts';

/** Đồng bộ với COMMUNITY_TERMS_VERSION ở server/community-safety.ts. */
export const TERMS_VERSION='2026-12-26';
export const TERMS_UPDATED_AT='26/12/2026';
/** Tuổi tối thiểu để đăng bài, bình luận và tham gia nhóm (đồng bộ với server). */
export const COMMUNITY_MIN_AGE=16;
export const TERMS_REVIEW_HOURS=24;

export const TERMS_SUMMARY=[
 'Phần cộng đồng dành cho người từ 16 tuổi trở lên.',
 'Tôn trọng mọi người: không quấy rối, đe doạ, bắt nạt, kỳ thị hay xúc phạm.',
 'Không đăng nội dung khiêu dâm, bạo lực, lừa đảo, rác hoặc khuyến khích tự làm hại.',
 'Tuyệt đối không có nội dung xâm hại hoặc bóc lột trẻ em; tài khoản vi phạm bị xoá và có thể được báo cơ quan chức năng.',
 'Không đăng thông tin riêng của người khác khi chưa được đồng ý.',
 `Báo cáo và chặn luôn có sẵn; báo cáo được xem xét trong vòng ${TERMS_REVIEW_HOURS} giờ.`,
];

export const TERMS_SECTIONS:{id:string;title:string;body:string[];/** Văn bản của nơi khác được nhắc trong mục. */links?:{label:string;href:string}[]}[]=[
 {id:'scope',title:'1. Phạm vi',body:[
  'Điều khoản này áp dụng khi bạn dùng Tôi Tự Lập trên web, Android và iOS, đặc biệt các phần cộng đồng: trang cá nhân, khoảnh khắc, bài viết, ảnh, bình luận, nhóm và kết nối bạn bè.',
  `Ứng dụng do ${PRIVACY_PUBLICATION.operatorName} phát triển và vận hành. Cách dữ liệu được lưu và xử lý được nêu ở trang Quyền riêng tư.`,
 ]},
 {id:'account',title:'2. Tài khoản và độ tuổi',body:[
  'Phần cộng đồng (đăng bài, bình luận, kết bạn, nhóm) dành cho người từ 16 tuổi trở lên. Người chưa đủ 16 tuổi vẫn dùng được các công cụ khác của Tôi Tự Lập, nhưng không dùng phần cộng đồng.',
  'Nếu thấy một tài khoản có vẻ của người chưa đủ 16 tuổi, hãy báo cáo bằng lý do “Người dùng dưới 16 tuổi”. Khi xác định đúng, chức năng chia sẻ của tài khoản đó bị khoá.',
  'Bạn chịu trách nhiệm về nội dung mình đăng và giữ an toàn cho thiết bị, tài khoản đăng nhập của mình. Không giả mạo người hoặc tổ chức khác.',
 ]},
 {id:'rules',title:'3. Quy tắc cộng đồng: nội dung không được phép',body:[
  'Xâm hại, bóc lột hoặc tình dục hoá trẻ em dưới mọi hình thức. Đây là nội dung bị cấm tuyệt đối: nội dung bị gỡ ngay, tài khoản bị xoá và có thể được báo cho cơ quan chức năng.',
  'Nội dung khiêu dâm hoặc gợi dục; hình ảnh riêng tư của người khác khi chưa được đồng ý.',
  'Quấy rối, đe doạ, bắt nạt, xúc phạm, kỳ thị hoặc kích động thù ghét vì giới tính, dân tộc, tôn giáo, khuyết tật, xu hướng tính dục hay bất kỳ đặc điểm nào.',
  'Bạo lực cực đoan, khuyến khích tự làm hại hoặc tự tử, hướng dẫn hành vi nguy hiểm.',
  'Lừa đảo, rác, quảng cáo hoặc bán hàng không được phép, đường dẫn độc hại.',
  'Thông tin cá nhân của người khác (số điện thoại, địa chỉ, giấy tờ…) khi chưa được họ đồng ý.',
  'Nội dung vi phạm bản quyền, vi phạm pháp luật Việt Nam hoặc quy định của cửa hàng ứng dụng.',
  'Ứng dụng tự động chặn một số từ ngữ thô tục trước khi đăng. Việc này không thay thế báo cáo của bạn.',
 ]},
 {id:'report',title:'4. Báo cáo, chặn và xử lý vi phạm',body:[
  'Bạn có thể báo cáo một bài viết, bình luận hoặc tài khoản bằng nút “…” bên cạnh nội dung đó, và chặn một người bất cứ lúc nào. Người bị chặn không được thông báo.',
  'Khi bạn chặn ai đó, hai người không còn thấy bài, bình luận và trang cá nhân của nhau, không gửi được lời mời kết bạn, và kết nối bạn bè (nếu có) bị gỡ. Bạn bỏ chặn trong Cài đặt › Bảo mật và quyền riêng tư › Người đã chặn.',
  `Báo cáo được xem xét trong vòng ${TERMS_REVIEW_HOURS} giờ. Tuỳ mức độ, nội dung vi phạm bị gỡ, tính năng chia sẻ của tài khoản bị tạm khoá hoặc tài khoản bị xoá.`,
 ]},
 {id:'content',title:'5. Nội dung của bạn',body:[
  'Bạn giữ quyền với nội dung mình tạo. Khi đăng, bạn cho phép ứng dụng lưu trữ và hiển thị nội dung đó cho đúng những người bạn đã chọn (chỉ mình bạn, bạn bè, nhóm hoặc cộng đồng).',
  'Bạn có thể sửa hoặc xoá bài viết, bình luận của mình bất cứ lúc nào. Người khác có thể đã xem hoặc lưu lại nội dung trước khi bạn xoá.',
 ]},
 // Câu đồng ý tuân theo Điều khoản của YouTube và đường dẫn tới Điều khoản đó là yêu cầu của YouTube
 // (YouTube API Services Developer Policies, III.A.1). Còn dùng khung phát YouTube thì giữ nguyên.
 {id:'media',title:'6. Video YouTube và podcast Spotify',body:[
  'Video và podcast trong Khám phá phát bằng trình phát chính thức của YouTube và Spotify. Tôi Tự Lập không tải về, không sửa và không giữ bản sao. Quyền với mỗi nội dung thuộc về tác giả hoặc chủ sở hữu.',
  'Ứng dụng dùng dịch vụ API của YouTube để phát video. Khi dùng ứng dụng, bạn đồng ý tuân theo Điều khoản dịch vụ của YouTube đối với các video này. Với podcast, bạn tuân theo Điều khoản sử dụng của Spotify.',
  'Tôi Tự Lập không thuộc YouTube, Spotify hay các kênh được giới thiệu, và không được họ bảo trợ.',
  'Một video hoặc podcast có thể ngừng phát khi tác giả, YouTube hoặc Spotify gỡ xuống. Tác giả hoặc chủ sở hữu muốn gỡ nội dung của mình khỏi Khám phá có thể viết tới email ở mục Liên hệ.',
 ],links:[
  {label:'Điều khoản dịch vụ của YouTube',href:'https://www.youtube.com/t/terms'},
  {label:'Điều khoản sử dụng của Spotify',href:'https://www.spotify.com/legal/end-user-agreement/'},
 ]},
 {id:'info',title:'7. Thông tin tham khảo',body:[
  'Nội dung về sức khoẻ, tâm trạng, tiền bạc, giấy tờ trong ứng dụng chỉ để tham khảo và tự chuẩn bị, không thay thế tư vấn của bác sĩ, chuyên gia hay cơ quan có thẩm quyền.',
 ]},
 {id:'changes',title:'8. Thay đổi điều khoản',body:[
  'Khi điều khoản thay đổi đáng kể, ứng dụng sẽ hiển thị bản mới và đề nghị bạn đồng ý lại trước khi tiếp tục chia sẻ.',
 ]},
 {id:'contact',title:'9. Liên hệ',body:[
  `Câu hỏi về điều khoản, khiếu nại về nội dung hoặc yêu cầu gỡ nội dung: ${PRIVACY_PUBLICATION.supportEmail}.`,
 ]},
];
