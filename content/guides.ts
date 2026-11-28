import {HOME_APP_NAME} from '../lib/app-names.mjs';
export type Guide = {id:string;sourceId:string;version:number;title:string;category:string;duration:string;target:string;variant:string;cta:string;summary:string[];steps:string[];light:string;done:string;caution:string;status:'published';reviewedAt:string;source:{document:string;line:number}};
export const GUIDES:Guide[] = [
  {
    "id": "cnt_home_reset_one_zone_v1",
    "sourceId": "HOME-01",
    "version": 2,
    "title": "Dành 10 phút cho một góc",
    "category": HOME_APP_NAME,
    "duration": "10 phút",
    "target": "homecare",
    "variant": "desk",
    "cta": "Chọn một góc",
    "summary": [
      "Chọn một vùng nhỏ trong tầm tay.",
      "Chia đồ thành giữ ở đây, mang đi và bỏ.",
      "Dừng khi vùng đó dùng được."
    ],
    "steps": [
      "Gom rác trong vùng đã chọn",
      "Đưa đồ sai chỗ vào một giỏ",
      "Lau nhanh vùng cần dùng",
      "Đặt lại những món cần thiết"
    ],
    "light": "Chỉ cất ba món trên mặt bàn.",
    "done": "Có một khoảng trống dùng được; không cần hoàn hảo.",
    "caution": "Không mở rộng thành dọn cả phòng.",
    "status": "published",
    "reviewedAt": "2026-09-29",
    "source": {
      "document": "Bản cập nhật 09",
      "line": 181
    }
  },
  {
    "id": "cnt_home_landing_zone_v1",
    "sourceId": "HOME-02",
    "version": 1,
    "title": "Tạo chỗ cố định cho chìa khóa và giấy tờ",
    "category": HOME_APP_NAME,
    "duration": "7 phút",
    "target": "homecare",
    "variant": "entry",
    "cta": "Tạo điểm đặt đồ",
    "summary": [
      "Chọn chỗ gần lối ra nhưng không lộ từ bên ngoài.",
      "Mỗi nhóm đồ có một vị trí nhỏ.",
      "Không để số hoặc ảnh giấy tờ hiển thị công khai."
    ],
    "steps": [
      "Chọn một mặt phẳng hoặc móc phù hợp",
      "Đặt khay hoặc móc chìa khóa",
      "Tạo túi riêng cho đồ cần mang",
      "Kiểm tra không cản lối đi, không dễ bị lấy từ ngoài"
    ],
    "light": "Chỉ cố định vị trí chìa khóa.",
    "done": "Biết đặt và lấy chìa khóa ở đâu.",
    "caution": "Không gom toàn bộ giấy tờ quan trọng vào một túi mang theo.",
    "status": "published",
    "reviewedAt": "2026-09-28",
    "source": {
      "document": "Bản cập nhật 09",
      "line": 200
    }
  },
  {
    "id": "cnt_food_shop_3days_v1",
    "sourceId": "FOOD-01",
    "version": 1,
    "title": "Lập danh sách mua đồ cho ba ngày",
    "category": "Bữa ăn",
    "duration": "5 phút",
    "target": "list",
    "variant": "shopping",
    "cta": "Soạn danh sách mua",
    "summary": [
      "Chọn số bữa thực sự ăn ở nhà.",
      "Dùng chung nguyên liệu cho vài món đơn giản.",
      "Bắt đầu với lượng dùng trong 1–3 ngày."
    ],
    "steps": [
      "Kiểm tra đồ và dụng cụ đang có",
      "Chọn một món phù hợp với thời gian nấu",
      "Chọn nguyên liệu chính, rau/quả và món dự phòng",
      "Gộp món trùng, ghi lượng cần mua"
    ],
    "light": "Chỉ chuẩn bị cho một ngày.",
    "done": "Một danh sách bạn có thể sửa và mang đi mua.",
    "caution": "Tự kiểm tra dị ứng và nhu cầu ăn uống; app không khẳng định giá thị trường.",
    "status": "published",
    "reviewedAt": "2026-09-28",
    "source": {
      "document": "Bản cập nhật 09",
      "line": 126
    }
  },
  {
    "id": "cnt_food_kitchen_reset_10m_v1",
    "sourceId": "FOOD-02",
    "version": 2,
    "title": "Dành 10 phút cho góc bếp",
    "category": "Bữa ăn",
    "duration": "10 phút",
    "target": "homecare",
    "variant": "kitchen",
    "cta": "Dọn một vùng bếp",
    "summary": [
      "Bỏ rác và cất thức ăn trước.",
      "Gom đồ bẩn về một chỗ.",
      "Chỉ làm sạch vùng cần dùng cho bữa sau."
    ],
    "steps": [
      "Bỏ rác và cất thức ăn phù hợp",
      "Gom đồ cần rửa, để dao sắc riêng",
      "Lau vùng chuẩn bị và mặt bếp đã nguội",
      "Dừng, để việc còn lại cho lần sau"
    ],
    "light": "Bỏ rác và làm trống một vùng.",
    "done": "Bồn rửa và vùng chuẩn bị dùng được.",
    "caution": "Nếu có mùi gas, khói, chập điện hoặc hóa chất đổ, dừng dọn. Không trộn chất tẩy hoặc lau thiết bị còn nóng.",
    "status": "published",
    "reviewedAt": "2026-09-29",
    "source": {
      "document": "Bản cập nhật 09",
      "line": 151
    }
  },
  {
    "id": "cnt_work_report_delay_v1",
    "sourceId": "WORK-01",
    "version": 1,
    "title": "Báo trễ có trách nhiệm",
    "category": "Công việc",
    "duration": "3 phút",
    "target": "message",
    "variant": "work",
    "cta": "Soạn tin báo trễ",
    "summary": [
      "Báo trước khi người khác phải tự hỏi.",
      "Nói rõ phần bị chậm và tác động.",
      "Đưa mốc mới thực tế hoặc xin chốt lại."
    ],
    "steps": [
      "Xác định phần đang chậm",
      "Kiểm tra mốc mới thực tế",
      "Nêu việc mình đang làm để giảm chậm",
      "Đọc lại rồi tự quyết định gửi"
    ],
    "light": "Báo một phần đang chậm và xin chốt lại mốc.",
    "done": "Có bản tin nhắn nói rõ tình trạng và bước tiếp theo.",
    "caution": "Tránh hứa mốc chưa chắc hoặc đổ lỗi; app không tự gửi.",
    "status": "published",
    "reviewedAt": "2026-09-28",
    "source": {
      "document": "Bản cập nhật 09",
      "line": 263
    }
  },
  {
    "id": "cnt_work_notes_to_actions_v1",
    "sourceId": "WORK-02",
    "version": 1,
    "title": "Biến ghi chú họp thành ba hành động",
    "category": "Công việc",
    "duration": "5 phút",
    "target": "tasks",
    "variant": "work",
    "cta": "Xem trước các việc",
    "summary": [
      "Tách quyết định khỏi thông tin tham khảo.",
      "Mỗi việc bắt đầu bằng một động từ.",
      "Chỉ đưa việc của bạn vào Việc sau khi xác nhận."
    ],
    "steps": [
      "Đánh dấu quyết định cần làm",
      "Rút ra tối đa ba hành động của mình",
      "Ghi thế nào là đủ xong",
      "Chỉ chọn hạn khi có thời hạn thực sự"
    ],
    "light": "Chọn một hành động quan trọng nhất.",
    "done": "Có tối đa ba hành động được bạn lựa chọn.",
    "caution": "Không biến mọi dòng ghi chú thành việc; không tự giao việc cho người khác.",
    "status": "published",
    "reviewedAt": "2026-09-28",
    "source": {
      "document": "Bản cập nhật 09",
      "line": 281
    }
  },
  {
    "id": "cnt_communication_shared_space_v1",
    "sourceId": "TALK-01",
    "version": 1,
    "title": "Nhắc bạn cùng phòng dọn khu vực chung",
    "category": "Giao tiếp",
    "duration": "3 phút",
    "target": "message",
    "variant": "roommate",
    "cta": "Soạn câu của tôi",
    "summary": [
      "Nói sự việc cụ thể.",
      "Nêu ảnh hưởng với mình.",
      "Đề nghị một hành động và thời điểm."
    ],
    "steps": [
      "Chọn một việc cần nói",
      "Viết ảnh hưởng cụ thể",
      "Đưa một đề nghị vừa đủ",
      "Đọc lại trước khi tự gửi"
    ],
    "light": "Chỉ nói một chuyện trong lần này.",
    "done": "Có lời nhắc rõ việc, không công kích.",
    "caution": "Nếu có đe dọa, bạo lực hoặc không an toàn, ưu tiên trợ giúp thay vì tiếp tục đối thoại.",
    "status": "published",
    "reviewedAt": "2026-09-28",
    "source": {
      "document": "Bản cập nhật 09",
      "line": 431
    }
  },
  {
    "id": "cnt_learning_pick_10m_skill_v1",
    "sourceId": "LEARN-01",
    "version": 1,
    "title": "Chọn một kỹ năng để học 10 phút mỗi ngày",
    "category": "Kỹ năng",
    "duration": "7 phút",
    "target": "tasks",
    "variant": "learning",
    "cta": "Chuẩn bị bước học đầu tiên",
    "summary": [
      "Chọn kỹ năng tạo ra thứ cụ thể.",
      "Chia thành các lần thực hành nhỏ.",
      "Nhìn vào thứ đã làm, không chỉ thời gian xem."
    ],
    "steps": [
      "Chọn một vấn đề thật muốn giải quyết",
      "Viết đầu ra nhỏ muốn thử trong bảy ngày",
      "Chọn thời điểm khả thi",
      "Chuẩn bị bước đầu tiên dưới 10 phút"
    ],
    "light": "Thử ba buổi trong bảy ngày, có thể thay đổi.",
    "done": "Biết một bước có thể thử ngay.",
    "caution": "Không cần học nhiều kỹ năng cùng lúc hoặc giữ chuỗi ngày hoàn hảo.",
    "status": "published",
    "reviewedAt": "2026-09-28",
    "source": {
      "document": "Bản cập nhật 09",
      "line": 559
    }
  },
  {
    "id": "cnt_money_recurring_review_v1",
    "sourceId": "MONEY-02",
    "version": 1,
    "title": "Kiểm tra các khoản tự gia hạn",
    "category": "Chi tiêu",
    "duration": "7 phút",
    "target": "list",
    "variant": "recurring",
    "cta": "Ghi năm khoản cần kiểm tra",
    "summary": [
      "Bắt đầu từ các dịch vụ bạn nhớ đang dùng.",
      "Tự mở kênh chính thức để xem ngày gia hạn và mức phí.",
      "Bạn chọn giữ, đổi hoặc tự hủy sau khi kiểm tra quyền lợi và dữ liệu."
    ],
    "steps": [
      "Liệt kê tối đa năm dịch vụ, chưa cần ghi chính xác hết.",
      "Đánh dấu khoản dùng thường xuyên, ít dùng hoặc không nhớ.",
      "Tự mở ứng dụng hoặc website chính thức để xem ngày và phí.",
      "Ghi quyết định giữ, đổi hoặc tự hủy cho từng khoản."
    ],
    "light": "Chỉ kiểm tra một khoản lớn nhất hôm nay.",
    "done": "Biết khoản nào cần giữ hoặc tự kiểm tra lại.",
    "caution": "Không nhập mật khẩu, OTP hoặc số thẻ. App không truy cập dịch vụ và không tự hủy đăng ký; dấu tích chỉ ghi nhận bạn đã kiểm tra.",
    "status": "published",
    "reviewedAt": "2026-09-28",
    "source": {
      "document": "Bản cập nhật 09",
      "line": 97
    }
  },
  {
    "id": "cnt_rent_shared_chores_agreement_v1",
    "sourceId": "RENT-02",
    "version": 1,
    "title": "Chốt cách chia việc ở ghép",
    "category": HOME_APP_NAME,
    "duration": "10 phút",
    "target": "tasks",
    "variant": "chores",
    "cta": "Chọn việc muốn theo dõi",
    "summary": [
      "Chia theo khu vực và tần suất, không chấm ai sạch hơn.",
      "Ghi tên việc, người phụ trách và thế nào là đủ xong.",
      "Thử một tuần rồi cùng điều chỉnh."
    ],
    "steps": [
      "Liệt kê bốn nhóm: bếp, nhà vệ sinh, rác và khu chung.",
      "Cùng chọn làm luân phiên hoặc phụ trách cố định.",
      "Thống nhất tiêu chí đủ xong cho từng nhóm.",
      "Chọn mốc cả hai cùng xem lại cách chia."
    ],
    "light": "Chỉ chốt rác và bếp cho tuần đầu.",
    "done": "Có bản nháp phân việc để cùng xem lại.",
    "caution": "Đây là ghi chú riêng, chưa gửi cho người ở cùng. App không giao việc cho người khác và không chấm điểm ai. Nếu cuộc trao đổi không an toàn, dừng lại và tìm người hỗ trợ phù hợp.",
    "status": "published",
    "reviewedAt": "2026-09-28",
    "source": {
      "document": "Bản cập nhật 09",
      "line": 241
    }
  },
  {
    "id": "cnt_mind_ask_one_support_v1",
    "sourceId": "MIND-02",
    "version": 1,
    "title": "Nhờ một người giúp một việc cụ thể",
    "category": "Giao tiếp",
    "duration": "3 phút",
    "target": "message",
    "variant": "support",
    "cta": "Soạn lời nhờ",
    "summary": [
      "Chọn người bạn thấy an toàn và phù hợp để hỏi.",
      "Xin một hành động cụ thể; không cần kể hết mọi chuyện.",
      "Cho người kia quyền từ chối và để mình tìm cách khác."
    ],
    "steps": [
      "Chọn người có thể giúp và cách liên hệ phù hợp.",
      "Gọi tên đúng một việc muốn được hỗ trợ.",
      "Nêu thời điểm và phần bạn cần họ giúp.",
      "Đọc lại lời nhờ rồi tự quyết định có gửi không."
    ],
    "light": "Chỉ viết: bạn có thể giúp mình một việc cụ thể hôm nay không?",
    "done": "Có một lời nhờ ngắn và rõ.",
    "caution": "Không dùng lời nhờ để tiếp tục tương tác với người khiến bạn sợ hoặc bị kiểm soát. App không tự gửi tin nhắn; đây không phải công cụ hỗ trợ khẩn cấp.",
    "status": "published",
    "reviewedAt": "2026-09-28",
    "source": {
      "document": "Bản cập nhật 09",
      "line": 408
    }
  },
  {
    "id": "cnt_communication_decline_lending_v1",
    "sourceId": "TALK-02",
    "version": 1,
    "title": "Từ chối cho mượn tiền hoặc đồ",
    "category": "Giao tiếp",
    "duration": "2 phút",
    "target": "message",
    "variant": "decline",
    "cta": "Soạn câu từ chối",
    "summary": [
      "Nói ngắn và rõ điều bạn không đồng ý.",
      "Không cần tiết lộ số dư hoặc bịa lý do dài.",
      "Bạn có thể giữ nguyên câu trả lời nếu bị hỏi lại."
    ],
    "steps": [
      "Chọn một câu mềm hoặc dứt khoát phù hợp tình huống.",
      "Bỏ thông tin tài chính riêng và lời hứa ngoài ý muốn.",
      "Đọc lại để câu trả lời không bị hiểu là đang thương lượng.",
      "Tự chọn gửi, nói trực tiếp hoặc dừng trao đổi."
    ],
    "light": "“Mình không cho mượn khoản hoặc món đồ này được.”",
    "done": "Có câu từ chối đúng với quyết định của bạn.",
    "caution": "Nếu có đe dọa hay cưỡng ép, ưu tiên rời tình huống an toàn và tìm hỗ trợ. Không đưa OTP, mật khẩu hoặc thông tin tài khoản để giải thích câu trả lời.",
    "status": "published",
    "reviewedAt": "2026-09-28",
    "source": {
      "document": "Bản cập nhật 09",
      "line": 446
    }
  },
  {
    "id": "cnt_mobility_solo_trip_check_v1",
    "sourceId": "MOVE-02",
    "version": 1,
    "title": "Chuẩn bị chuyến đi một mình",
    "category": "Di chuyển",
    "duration": "7 phút",
    "target": "pack",
    "variant": "solo",
    "cta": "Mở Soạn đồ nhanh",
    "summary": [
      "Biết đường đi và cách quay về trước khi xuất phát.",
      "Kiểm tra pin, dữ liệu và một cách liên lạc dự phòng.",
      "Chia sẻ kế hoạch riêng với người tin cậy nếu bạn muốn."
    ],
    "steps": [
      "Lưu điểm đến và phương án quay về ở nơi bạn dùng được.",
      "Kiểm tra pin, sạc và bản đồ dùng được khi mất mạng nếu cần.",
      "Chọn phương án dự phòng nếu đường đi hoặc liên lạc thay đổi.",
      "Tự báo kế hoạch cho người tin cậy nếu muốn và tải bản đọc trước khi đi."
    ],
    "light": "Chỉ kiểm tra đường về, pin và một liên hệ tin cậy.",
    "done": "Có cách đi, cách về và một phương án dự phòng.",
    "caution": "Không đăng công khai vị trí hoặc thời gian vắng nhà. App không theo dõi vị trí, không liên lạc hộ và không thay thế trợ giúp tại chỗ khi có nguy hiểm.",
    "status": "published",
    "reviewedAt": "2026-09-28",
    "source": {
      "document": "Bản cập nhật 09",
      "line": 537
    }
  },
  {
    "id": "cnt_learning_micro_project_7d_v1",
    "sourceId": "LEARN-02",
    "version": 1,
    "title": "Làm một dự án nhỏ trong bảy ngày",
    "category": "Kỹ năng",
    "duration": "10 phút lập kế hoạch",
    "target": "tasks",
    "variant": "project",
    "cta": "Xem trước các bước vào Việc",
    "summary": [
      "Chọn một sản phẩm nhỏ có thể xem lại.",
      "Mỗi ngày làm một phần nhìn thấy được.",
      "Ngày cuối sửa vừa đủ và cất lại sản phẩm."
    ],
    "steps": [
      "Chọn đầu ra nhỏ và thế nào là đủ xong.",
      "Điền bảy bước, mỗi bước vừa khoảng mười phút.",
      "Tích bước đã làm; đổi nhịp nếu một ngày chưa phù hợp.",
      "Ngày cuối lưu bản riêng hoặc tự chọn cách chia sẻ."
    ],
    "light": "Rút còn ba chặng: chọn đầu ra, làm bản thô, sửa một điểm.",
    "done": "Có sản phẩm nhỏ để xem lại, không cần đăng công khai.",
    "caution": "Đây là kế hoạch gợi ý, không có chuỗi ngày bắt buộc. App không tự đặt ngày, gửi lời nhắc hay chia sẻ sản phẩm. Chuyển sang Việc tạo bản sao do bạn xác nhận.",
    "status": "published",
    "reviewedAt": "2026-09-28",
    "source": {
      "document": "Bản cập nhật 09",
      "line": 578
    }
  },
{
  "id": "cnt_daily_quick_note_v1",
  "sourceId": "A12",
  "version": 1,
  "title": "Cất ý này xuống trước đã",
  "category": "Nhớ và chuẩn bị",
  "duration": "2–5 phút",
  "target": "notes",
  "variant": "notes",
  "cta": "Ghi nhanh",
  "summary": [
    "Bạn chưa cần sắp xếp mọi thứ trong đầu.",
    "Ghi lại một câu cũng được.",
    "Chỉ biến nó thành việc khi bạn muốn."
  ],
  "steps": [
    "Viết điều vừa nghĩ tới, không cần đặt tên hay viết cho gọn.",
    "Chọn giữ làm ghi chú hoặc gắn nhãn Ý tưởng nếu thấy hữu ích.",
    "Khi muốn làm, chọn phần cụ thể để chuyển sang Việc; xem lại trước khi lưu."
  ],
  "light": "Viết một từ khóa rồi đóng lại.",
  "done": "Bạn có chỗ tìm lại điều vừa nghĩ tới.",
  "caution": "Không tự tạo lời nhắc từ ghi chú này.",
  "status": "published",
  "reviewedAt": "2026-09-28",
  "source": {
    "document": "doi-song-2026-09-28.md",
    "line": 25
  }
},
{
  "id": "cnt_daily_shopping_v1",
  "sourceId": "A26",
  "version": 1,
  "title": "Món nào cần trước?",
  "category": "Tiền và mua sắm",
  "duration": "2–5 phút",
  "target": "shopping",
  "variant": "all",
  "cta": "Mở danh sách mua",
  "summary": [
    "Danh sách mua không nhất thiết là danh sách phải mua.",
    "Tách việc cần ngay khỏi điều có thể chờ.",
    "Chưa có giá thì cứ để trống."
  ],
  "steps": [
    "Thêm những món đang nghĩ tới.",
    "Đánh dấu Cần ngay, Nên có hoặc Để sau theo hoàn cảnh của bạn.",
    "Nhập giá những món đã biết để xem tổng phần này.",
    "Chọn món sẽ mua đợt này; giữ phần còn lại để xem sau."
  ],
  "light": "Chọn một món cần nhất hôm nay.",
  "done": "Bạn biết mình định mua gì trước và tổng nào còn thiếu giá.",
  "caution": "App không tự đặt mức cần thay bạn.",
  "status": "published",
  "reviewedAt": "2026-09-28",
  "source": {
    "document": "doi-song-2026-09-28.md",
    "line": 53
  }
},
{
  "id": "cnt_daily_income_plan_v1",
  "sourceId": "M02",
  "version": 1,
  "title": "Lương về, chia cho dễ thở",
  "category": "Tiền và mua sắm",
  "duration": "2–5 phút",
  "target": "money",
  "variant": "budget",
  "cta": "Lập phương án tiền",
  "summary": [
    "Bắt đầu từ số tiền thực có.",
    "Giữ các khoản đã cam kết trước.",
    "Phần còn lại phân theo nhu cầu của bạn."
  ],
  "steps": [
    "Nhập tiền đang dành cho kỳ này và ngày muốn tính đến.",
    "Ghi các khoản cần dành riêng; bỏ qua khoản không áp dụng.",
    "Xem phần còn chưa phân hoặc phần đang thiếu.",
    "Sửa phương án rồi lưu khi thấy phản ánh đúng tình hình của mình."
  ],
  "light": "Chỉ ghi số tiền thực có và một khoản sắp đến hạn.",
  "done": "Bạn nhìn được khoản đã dành và khoản còn cần cân nhắc.",
  "caution": "Kết quả theo dữ liệu bạn nhập; không phải giao dịch hoặc lời khuyên vay/đầu tư.",
  "status": "published",
  "reviewedAt": "2026-09-28",
  "source": {
    "document": "doi-song-2026-09-28.md",
    "line": 75
  }
},
{
  "id": "cnt_daily_outing_cost_v1",
  "sourceId": "M04",
  "version": 1,
  "title": "Biết khoảng tiền trước khi rủ",
  "category": "Tiền và mua sắm",
  "duration": "2–5 phút",
  "target": "money",
  "variant": "outing",
  "cta": "Tính buổi đi chơi",
  "summary": [
    "Một buổi đi chơi dễ chốt hơn khi biết khoảng tiền.",
    "Ghi vài khoản chính là đủ để bắt đầu.",
    "Khoản chưa biết cứ để riêng."
  ],
  "steps": [
    "Chọn số người dự kiến đi cùng.",
    "Ghi các khoản ăn uống, vé và di chuyển nếu có.",
    "Kiểm tra tổng và phần mỗi người; chỉnh khoản riêng nếu cần.",
    "Sao chép bản dự tính để tự trao đổi trước khi chốt."
  ],
  "light": "Chỉ tính hai khoản lớn nhất.",
  "done": "Bạn có một dự tính và biết khoản nào chưa tính.",
  "caution": "Đây là ước tính, không phải báo giá của địa điểm.",
  "status": "published",
  "reviewedAt": "2026-09-28",
  "source": {
    "document": "doi-song-2026-09-28.md",
    "line": 89
  }
},
{
  "id": "cnt_daily_split_bill_v1",
  "sourceId": "M06",
  "version": 1,
  "title": "Chia hóa đơn cho rõ",
  "category": "Tiền và mua sắm",
  "duration": "2–5 phút",
  "target": "money",
  "variant": "bill",
  "cta": "Chia hóa đơn",
  "summary": [
    "Chọn cách chia trước, rồi đối chiếu tổng.",
    "Món riêng và món chung có thể khác nhau.",
    "Chỉ chia sẻ bản mọi người đã có thể kiểm tra."
  ],
  "steps": [
    "Nhập hóa đơn và các tên cần có trong bảng tính.",
    "Chọn chia đều, theo món hoặc tỷ lệ; thêm phí/giảm giá nếu có.",
    "Kiểm tra phần từng người và khoản đã thanh toán.",
    "Xem lại bản tổng trước khi sao chép hoặc chia sẻ."
  ],
  "light": "Nhập tổng và chia đều, rồi sửa phần riêng nếu cần.",
  "done": "Tổng phần của mọi người khớp tổng hóa đơn sau điều chỉnh.",
  "caution": "Nhập tên chỉ tạo bảng tính riêng, không gửi yêu cầu thanh toán.",
  "status": "published",
  "reviewedAt": "2026-09-28",
  "source": {
    "document": "doi-song-2026-09-28.md",
    "line": 101
  }
},
{
  "id": "cnt_daily_move_message_v1",
  "sourceId": "R03",
  "version": 1,
  "title": "Báo chuyển phòng rõ ràng",
  "category": HOME_APP_NAME,
  "duration": "2–5 phút",
  "target": "message",
  "variant": "move",
  "cta": "Soạn tin báo chuyển",
  "summary": [
    "Ghi điều cần báo và ngày dự kiến trước.",
    "Phần tiền cọc/điện nước cần đối chiếu theo thỏa thuận.",
    "Bạn sửa lại lời nhắn trước khi gửi."
  ],
  "steps": [
    "Xem lại nội dung báo trước trong thỏa thuận mình có.",
    "Nhập ngày dự kiến và điều muốn trao đổi khi bàn giao.",
    "Chọn giọng phù hợp, đọc và sửa bản gợi ý.",
    "Sao chép rồi tự gửi khi đã sẵn sàng."
  ],
  "light": "Soạn trước một câu thông báo ý định; bổ sung ngày sau.",
  "done": "Lời nhắn đúng thông tin và đúng điều bạn muốn đề nghị.",
  "caution": "Bản mẫu không xác định quyền hoàn cọc hay thời hạn pháp lý.",
  "status": "published",
  "reviewedAt": "2026-09-28",
  "source": {
    "document": "doi-song-2026-09-28.md",
    "line": 195
  }
},
{
  "id": "cnt_daily_guest_reset_v1",
  "sourceId": "H07",
  "version": 1,
  "title": "Có khách, dọn một khoảng thôi",
  "category": HOME_APP_NAME,
  "duration": "2–5 phút",
  "target": "homecare",
  "variant": "guest",
  "cta": "Dọn chỗ đón khách",
  "summary": [
    "Chọn nơi sắp dùng trước.",
    "Không cần làm mọi góc cùng lúc.",
    "Dừng khi khoảng đó đã đủ tiện."
  ],
  "steps": [
    "Chọn chỗ ngồi hoặc bề mặt cần dùng khi khách đến.",
    "Gom những món đang cản chỗ và để vào một vị trí xác định.",
    "Thu rác nhìn thấy và làm gọn lối đi liên quan.",
    "Kiểm tra lại khoảng vừa dọn rồi kết thúc."
  ],
  "light": "Chừa một chỗ ngồi và một lối đi.",
  "done": "Khoảng cần dùng đã dùng được.",
  "caution": "Đây là dọn nhanh, không thay quy trình xử lý hóa chất, mốc hay sự cố.",
  "status": "published",
  "reviewedAt": "2026-09-28",
  "source": {
    "document": "doi-song-2026-09-28.md",
    "line": 173
  }
},
{
  "id": "cnt_daily_gentle_day_v1",
  "sourceId": "B05",
  "version": 1,
  "title": "Hôm nay, nhìn ít việc hơn",
  "category": "Nhịp sống",
  "duration": "2–5 phút",
  "target": "today",
  "variant": "light",
  "cta": "Chọn nhịp nhẹ",
  "summary": [
    "Bạn có thể chọn nhịp nhẹ hơn.",
    "Các việc khác vẫn được giữ lại.",
    "Nghỉ lúc này cũng là một lựa chọn."
  ],
  "steps": [
    "Bật Nhẹ hôm nay nếu bạn thấy phù hợp.",
    "Chọn một việc muốn nhìn trước, hoặc chọn chưa làm lúc này.",
    "Khi muốn, mở Xem tất cả để đổi lựa chọn."
  ],
  "light": "Chỉ cất điều đang vướng vào Ghi nhanh.",
  "done": "Màn hình đang cho bạn thấy lượng việc bạn muốn nhìn.",
  "caution": "Chế độ này không sửa ngày dự kiến hay đánh giá sức khỏe.",
  "status": "published",
  "reviewedAt": "2026-09-28",
  "source": {
    "document": "doi-song-2026-09-28.md",
    "line": 365
  }
},
{
  "id": "cnt_move_cost_plan_v1",
  "sourceId": "R01",
  "version": 1,
  "title": "Tính tiền cần chuẩn bị khi chuyển phòng",
  "category": HOME_APP_NAME,
  "duration": "Theo nhịp của bạn",
  "target": "moving",
  "variant": "plan",
  "cta": "Mở bảng chuyển phòng",
  "summary": [
    "Tách khoản chi, tiền cọc cần có và tiền cọc còn chờ nhận.",
    "Khoản chưa rõ giá cứ để trống, chưa cộng vào tổng.",
    "Chỉ đưa khoản đã chọn sang Ví sau khi xem trước."
  ],
  "steps": [
    "Ghi tiền thuê kỳ đầu và tiền cọc sau khi hỏi rõ",
    "Thêm tiền chở đồ, vệ sinh, đồ cần mua hoặc khoản riêng",
    "Đánh dấu khoản đã thực chi hoặc thực nhận theo tình hình của bạn",
    "Xem lại tổng cần chuẩn bị, rồi chọn phần đưa sang Ví"
  ],
  "light": "Chỉ ghi khoản lớn nhất bạn đã biết.",
  "done": "Bạn thấy phần cần chuẩn bị và phần chưa biết, không trừ trước tiền chưa nhận.",
  "caution": "Các con số là dự tính bạn nhập. Tiền cọc cần chuẩn bị và tiền cọc chờ nhận không đồng nghĩa tiền đã chi mất hoặc tiền đang có.",
  "status": "published",
  "reviewedAt": "2026-09-28",
  "source": {
    "document": "doi-song-2026-09-28.md",
    "line": 183
  }
},
{
  "id": "cnt_room_questions_v1",
  "sourceId": "R04",
  "version": 1,
  "title": "Đi xem phòng: ghi điều đã biết",
  "category": HOME_APP_NAME,
  "duration": "Theo nhịp của bạn",
  "target": "moving",
  "variant": "rooms",
  "cta": "So sánh những phòng đang xem",
  "summary": [
    "Chọn điều quan trọng với bạn trước khi so sánh.",
    "Hỏi riêng tiền thuê, phụ phí, tiền cọc và điều kiện sinh hoạt.",
    "Chưa kiểm tra thì ghi rõ, không tự coi là phù hợp hoặc không có chi phí."
  ],
  "steps": [
    "Ghi một tên ngắn để nhận ra từng phòng",
    "Hỏi và ghi tiền thuê, phụ phí, cọc; để trống phần chưa có thông tin",
    "Tự đối chiếu đường đi, riêng tư, tiếng ồn, tiện ích và giờ giấc",
    "Chọn phòng để lập kế hoạch khi bạn muốn, hoặc tiếp tục kiểm tra"
  ],
  "light": "Chỉ ghi một phòng và một điều cần hỏi tiếp.",
  "done": "Có một bản so sánh riêng nêu rõ điều còn cần kiểm tra.",
  "caution": "Bảng không xác minh người cho thuê, giá thị trường hay tính pháp lý. Không phải đề nghị đặt chỗ hoặc chuyển tiền.",
  "status": "published",
  "reviewedAt": "2026-09-28",
  "source": {
    "document": "doi-song-2026-09-28.md",
    "line": 201
  }
},
{
  "id": "cnt_room_handover_notes_v1",
  "sourceId": "R02",
  "version": 1,
  "title": "Chuẩn bị bàn giao và đối chiếu cọc",
  "category": HOME_APP_NAME,
  "duration": "Theo nhịp của bạn",
  "target": "moving",
  "variant": "handover",
  "cta": "Mở ghi chú bàn giao",
  "summary": [
    "Đọc lại thỏa thuận mình đang có và hỏi điều chưa rõ.",
    "Ghi hiện trạng, đồ bàn giao và những khoản cần đối chiếu.",
    "Giữ bản gốc tài liệu; dấu tích của app chỉ là ghi nhận riêng."
  ],
  "steps": [
    "Chốt ngày, giờ và người cùng bàn giao",
    "Ghi hiện trạng, chìa khóa và vị trí bạn giữ ảnh hoặc tài liệu",
    "Đối chiếu số điện nước, khoản còn lại và phần cọc thực nhận",
    "Ghi điều đã được các bên xác nhận và điều còn chờ"
  ],
  "light": "Ghi một điều cần đối chiếu và thời điểm muốn hỏi.",
  "done": "Bạn có ghi chú để trao đổi tiếp, biết mục nào còn chờ.",
  "caution": "Đây là checklist chuẩn bị, không phải biên bản pháp lý hoặc bảo đảm hoàn cọc. Nội dung tranh chấp cần nguồn và hỗ trợ chuyên môn phù hợp.",
  "status": "published",
  "reviewedAt": "2026-09-28",
  "source": {
    "document": "doi-song-2026-09-28.md",
    "line": 189
  }
}
];
