export type PapersTool='forms'|'vault'|'dossiers'|'expiry'|'warranty'|'digital'|'copies'|'study'|'work'|'housing'|'learn';
export const PAPERS_APPS:{id:PapersTool;title:string;note:string;tone:string}[]=[
 {id:'forms',title:'Mẫu điền',note:'Điền, lưu nháp, xem trước và in',tone:'blue'},
 {id:'vault',title:'Tủ giấy tờ',note:'Nhớ loại giấy và nơi cất',tone:'blue'},
 {id:'dossiers',title:'Hồ sơ',note:'Chuẩn bị theo thủ tục',tone:'teal'},
 {id:'expiry',title:'Lịch hạn',note:'Ngày bạn ghi, việc cần xem',tone:'red'},
 {id:'warranty',title:'Bảo hành & thẻ',note:'Bảo hành, bảo hiểm, thẻ thành viên',tone:'teal'},
 {id:'digital',title:'Di sản số',note:'Tài khoản và người tin cậy',tone:'violet'},
 {id:'copies',title:'Bản sao',note:'Photo, chứng thực, bản điện tử',tone:'violet'},
 {id:'study',title:'Đi học',note:'Nhập học và hồ sơ học tập',tone:'orange'},
 {id:'work',title:'Đi làm',note:'Phỏng vấn, nhận việc, hợp đồng',tone:'slate'},
 {id:'housing',title:'Ở riêng',note:'Thuê nhà và cư trú',tone:'green'},
 {id:'learn',title:'Cẩm nang',note:'Chia sẻ ít hơn, tra cứu đúng',tone:'pink'}
];
export const PAPER_CATEGORIES_LABELS={identity:'Nhân thân',travel:'Di chuyển',health:'Y tế · bảo hiểm',education:'Học tập',work:'Công việc',housing:'Nhà ở',civil:'Hộ tịch',other:'Khác'};
export const PAPER_TYPES=[
 {title:'Thẻ căn cước / CCCD',category:'identity'}, {title:'Hộ chiếu',category:'travel'}, {title:'Giấy phép lái xe',category:'travel'},
 {title:'Thông tin / thẻ BHYT',category:'health'}, {title:'Hồ sơ khám bệnh',category:'health'}, {title:'Giấy khai sinh',category:'civil'},
 {title:'Trích lục hộ tịch',category:'civil'}, {title:'Bằng cấp / chứng chỉ',category:'education'}, {title:'Học bạ / bảng điểm',category:'education'},
 {title:'Hợp đồng lao động',category:'work'}, {title:'Hồ sơ BHXH',category:'work'}, {title:'Hợp đồng thuê nhà',category:'housing'},
 {title:'Giấy tờ cư trú',category:'housing'}, {title:'Biên nhận / giấy hẹn',category:'other'}
] as const;
export type PaperSource={label:string;url:string};
export const PAPERS_SOURCES={
 identity:{label:'Cổng Dịch vụ công · Bộ Công an: căn cước từ đủ 14 tuổi',url:'https://dichvucong.bocongan.gov.vn/bocongan/bothutuc/tthc?matt=26052'},
 residence:{label:'Chính phủ · hướng dẫn đăng ký tạm trú, 26/10/2026',url:'https://xaydungchinhsach.chinhphu.vn/huong-dan-thu-tuc-dang-ky-tam-tru-tai-cong-an-cap-xa-119261025112628378.htm'},
 passport:{label:'Cổng Dịch vụ công Quốc gia: hộ chiếu trong nước, cấp tỉnh',url:'https://dichvucong.gov.vn/p/home/dvc-chi-tiet-thu-tuc-hanh-chinh.html?ma_thu_tuc=1.001456'},
 copies:{label:'Cổng Dịch vụ công Quốc gia: chứng thực bản sao',url:'https://vpcp.dichvucong.gov.vn/p/home/dvc-cap-ban-sao-tu-ban-chinh.html?ma_thu_tuc=2.000815'},
 portal:{label:'Tra cứu thủ tục · Cổng Dịch vụ công Quốc gia',url:'https://dichvucong.gov.vn/'},
 ct01:{label:'Bộ Công an · mẫu CT01 theo Thông tư 116/2026',url:'https://vanban.bocongan.gov.vn/co-so-du-lieu-van-ban/thong-tu-quy-dinh-chi-tiet-mot-so-dieu-va-bien-phap-thi-hanh-luat-cu-tru-1784261073'},
 civil:{label:'Cổng giải quyết thủ tục · cấp bản sao trích lục hộ tịch',url:'https://gqtthc.vinhlong.gov.vn/ha-noi-trang-chu/tra-cuu/chi-tiet-thu-tuc?ma-thu-tuc=41711'},
 diploma:{label:'Bộ GDĐT · Quy chế văn bằng theo Thông tư 10/2026',url:'https://vqa.moet.gov.vn/vi/news/tin-tuc-su-kien/mot-so-diem-moi-cua-thong-tu-so-10-2026-tt-bgddt-ngay-26-2-2026-ban-hanh-quy-che-van-bang-chung-chi-cua-he-thong-giao-duc-quoc-dan-246.html'}
} satisfies Record<string,PaperSource>;
export type PaperTemplate={id:string;title:string;note:string;group:'Thủ tục'|'Học tập'|'Công việc'|'Nhà ở';scope:string;authority:string;caution:string;sources:PaperSource[];readAt?:string;formId?:string;items:{id:string;title:string;note:string;when?:string}[]};
// Editorial preparation aids, not reproduced government forms or legal sufficiency checks.
export const PAPER_TEMPLATES:PaperTemplate[]=[
 {id:'identity',title:'Cấp thẻ căn cước',note:'Từ đủ 14 tuổi · cấp tỉnh',group:'Thủ tục',scope:'Cấp mới cho công dân Việt Nam từ đủ 14 tuổi. Cấp đổi, cấp lại và dưới 14 tuổi có thủ tục riêng.',authority:'Cơ quan quản lý căn cước Công an cấp tỉnh; xem điểm tiếp nhận hiện hành.',caution:'Sinh trắc học được thu tại cơ quan tiếp nhận; app không thu ảnh, vân tay hoặc kết nối VNeID.',sources:[PAPERS_SOURCES.identity],items:[
  {id:'info',title:'Kiểm tra thông tin dân cư',note:'Đối chiếu tại kênh chính thức; thông tin thiếu hoặc đổi cần được hướng dẫn cập nhật.'},
  {id:'dc02',title:'Phiếu đề nghị DC02 điện tử',note:'Kê khai trên kênh chính thức.',when:'Bạn chọn nộp trực tuyến'},
  {id:'evidence',title:'Giấy tờ pháp lý về nhân thân',note:'Theo hướng dẫn của cán bộ tiếp nhận.',when:'Chưa có thông tin trong cơ sở dữ liệu dân cư'},
  {id:'appointment',title:'Xem điểm và lịch tiếp nhận',note:'Đọc hướng dẫn hiện hành trước khi đến.'},
  {id:'confirm',title:'Kiểm tra phiếu được in để ký',note:'Phiếu thu nhận được tạo trong quá trình tiếp nhận; không tự coi bản nháp trong app là biểu mẫu.'}
 ]},
 {id:'residence',title:'Đăng ký tạm trú',note:'Hồ sơ cá nhân · nơi ở mới',group:'Thủ tục',scope:'Gợi ý chuẩn bị cho đăng ký tạm trú cá nhân tại chỗ ở hợp pháp. Đăng ký theo danh sách hoặc tại đơn vị có hồ sơ riêng.',authority:'Công an cấp xã; xem kênh tiếp nhận trên cổng chính thức.',caution:'Đối chiếu CT01 theo Thông tư 116/2026 và hướng dẫn tiếp nhận; không mặc định mọi hợp đồng thuê nhà đều đủ để chứng minh chỗ ở.',sources:[PAPERS_SOURCES.residence,PAPERS_SOURCES.ct01],readAt:'29/10/2026',formId:'ct01',items:[
  {id:'ct01',title:'Tờ khai thay đổi thông tin cư trú',note:'Mẫu CT01 theo Thông tư 116/2026; mở mẫu gốc và hướng dẫn điền.'},
  {id:'home',title:'Tài liệu chứng minh chỗ ở hợp pháp',note:'Đối chiếu loại tài liệu của bạn với yêu cầu của nơi tiếp nhận.'},
  {id:'guardian',title:'Ý kiến cha, mẹ hoặc người giám hộ',note:'Ghi trong tờ khai hoặc văn bản theo hướng dẫn.',when:'Người đăng ký chưa thành niên'},
  {id:'receipt',title:'Giữ phiếu tiếp nhận / hướng dẫn bổ sung',note:'Sau khi nộp, theo dõi ngày hẹn và phản hồi thực tế.'}
 ]},
 {id:'passport',title:'Hộ chiếu phổ thông',note:'Trong nước · từ đủ 14 tuổi',group:'Thủ tục',scope:'Chuẩn bị cấp hộ chiếu trong nước tại cấp tỉnh cho người từ đủ 14 tuổi. Người dưới 14 tuổi hoặc cần đại diện hợp pháp phải xem thủ tục tương ứng.',authority:'Cơ quan Quản lý xuất nhập cảnh Công an cấp tỉnh; xác nhận kênh nộp phù hợp.',caution:'Thời hạn, lệ phí, ảnh và yêu cầu bổ sung cần đối chiếu lại trên cổng trước khi gửi. Không thanh toán trong app.',sources:[PAPERS_SOURCES.passport],items:[
  {id:'tk01',title:'Tờ khai TK01',note:'Dùng biểu mẫu hiện hành trên cổng chính thức.'},
  {id:'portrait',title:'Ảnh chân dung theo hướng dẫn',note:'Kiểm tra quy cách và cách nộp ảnh tại kênh đã chọn.'},
  {id:'old',title:'Hộ chiếu lần gần nhất còn giá trị',note:'Theo hướng dẫn của nơi tiếp nhận.',when:'Đã được cấp và còn giữ hộ chiếu còn giá trị'},
  {id:'lost',title:'Đơn báo mất / thông báo tiếp nhận',note:'Thực hiện ở cơ quan có thẩm quyền.',when:'Hộ chiếu còn giá trị bị mất'},
  {id:'appointment',title:'Giữ giấy hẹn, biên lai và cách nhận',note:'Chỉ ghi nhận sau khi cơ quan đã tiếp nhận thực tế.'}
 ]},
 {id:'certified-copy',title:'Chứng thực bản sao',note:'Bản chính · bản sao cần chứng thực',group:'Thủ tục',scope:'Chuẩn bị bản sao giấy tờ. Xác định đúng thủ tục, loại tài liệu và nơi tiếp nhận; giấy tờ nước ngoài có yêu cầu riêng.',authority:'Tra cứu cơ quan có thẩm quyền và địa điểm tiếp nhận ở nguồn chính thức.',caution:'Photo hoặc ảnh chụp không tự trở thành bản sao có chứng thực. Hỏi nơi nhận hồ sơ loại bản sao cần dùng.',sources:[PAPERS_SOURCES.copies],items:[
  {id:'original',title:'Bản chính để đối chiếu',note:'Kiểm tra giấy tờ rõ nội dung, không tự tẩy xóa.'},
  {id:'copies',title:'Bản sao cần chứng thực',note:'Đủ trang và phần cần đối chiếu; hỏi trước số bản thực sự cần.'},
  {id:'receiver',title:'Xác nhận nơi thực hiện phù hợp',note:'Giấy tờ nước ngoài và tài liệu đặc thù: hỏi thêm trước khi đi.'},
  {id:'check',title:'Kiểm tra bản trả lại',note:'Đối chiếu đủ trang, dấu / chữ ký và nội dung sau khi nhận.'}
 ]},
 {id:'enrolment',title:'Chuẩn bị nhập học',note:'Theo thông báo của trường',group:'Học tập',scope:'Checklist tổ chức cá nhân, không phải bộ hồ sơ bắt buộc chung cho mọi trường.',authority:'Phòng tuyển sinh / đào tạo của trường bạn.',caution:'Không mặc định cần chứng thực, khám sức khỏe hoặc nộp bản gốc: chỉ chuẩn bị khi thông báo chính thức yêu cầu.',sources:[],items:[
  {id:'notice',title:'Lưu thông báo nhập học chính thức',note:'Đúng khóa, ngành, hạn và kênh nộp.'},
  {id:'records',title:'Bằng / học bạ / bảng điểm',note:'Chọn đúng giấy và loại bản mà trường yêu cầu.',when:'Có trong thông báo của trường'},
  {id:'identity',title:'Giấy tờ nhân thân',note:'Đúng loại và số lượng trong hướng dẫn.',when:'Trường yêu cầu'},
  {id:'priority',title:'Giấy tờ diện ưu tiên / hỗ trợ',note:'Chỉ mục phù hợp với trường hợp của bạn.',when:'Bạn thuộc diện áp dụng'},
  {id:'receipt',title:'Lưu xác nhận đã gửi / biên nhận',note:'Kiểm tra cổng trường hoặc phản hồi của bộ phận tiếp nhận.'}
 ]},
 {id:'interview',title:'Đi phỏng vấn',note:'CV và thông tin buổi hẹn',group:'Công việc',scope:'Gợi ý chuẩn bị cá nhân; yêu cầu tuyển dụng phụ thuộc từng vị trí.',authority:'Đơn vị tuyển dụng đã được bạn kiểm tra.',caution:'Chưa gửi giấy tờ nhạy cảm cho tài khoản lạ. Hỏi lý do và kênh nhận trước khi cung cấp.',sources:[],items:[
  {id:'meeting',title:'Xác nhận giờ, địa điểm, người liên hệ',note:'Đối chiếu với thư mời và kênh của đơn vị.'},
  {id:'cv',title:'CV / portfolio đã kiểm tra',note:'Bản phù hợp vị trí; rà tên file và thông tin liên hệ.'},
  {id:'samples',title:'Tài liệu minh chứng năng lực',note:'Không kèm nội dung bí mật của nơi làm cũ.',when:'Vị trí hoặc người tuyển dụng đề nghị'},
  {id:'questions',title:'Câu hỏi về công việc và điều kiện',note:'Ghi điều bạn cần làm rõ; chưa coi buổi hẹn là xác nhận nhận việc.'}
 ]},
 {id:'onboarding',title:'Nhận việc mới',note:'Theo hướng dẫn nhân sự',group:'Công việc',scope:'Danh sách tổ chức hồ sơ cá nhân; không xác định tính hợp pháp của hợp đồng hoặc yêu cầu tuyển dụng.',authority:'Bộ phận nhân sự / đơn vị sử dụng lao động.',caution:'Đọc kỹ trước khi ký. Với điều khoản chưa rõ hoặc tranh chấp, tìm người tư vấn phù hợp; app không ký thay.',sources:[],items:[
  {id:'hr',title:'Xin danh sách hồ sơ và hạn nộp',note:'Hỏi rõ bản gốc, bản sao, mục đích và cách trả tài liệu.'},
  {id:'contract',title:'Đọc bản dự thảo hợp đồng',note:'Ghi câu hỏi về vị trí, thu nhập, giờ làm, thử việc và điều khoản còn vướng.'},
  {id:'records',title:'Chuẩn bị giấy tờ được yêu cầu',note:'Chỉ những giấy tờ phù hợp; hỏi lại nếu có yêu cầu không rõ.',when:'Đã nhận hướng dẫn nhân sự'},
  {id:'copy',title:'Giữ bản hợp đồng / xác nhận của mình',note:'Sắp xếp nơi cất sau khi có bản thực tế.'}
 ]},
 {id:'rental',readAt:'29/10/2026',title:'Hồ sơ thuê nhà',note:'Hợp đồng · cọc · bàn giao',group:'Nhà ở',scope:'Gợi ý lưu dấu vết và đọc hồ sơ; không thay tư vấn pháp lý về hợp đồng thuê.',authority:'Bên cho thuê và bên thuê; cư trú theo thủ tục riêng.',caution:'App không xác minh chủ nhà, quyền cho thuê hoặc hiệu lực hợp đồng. Làm rõ trước khi ký hay chuyển tiền.',sources:[PAPERS_SOURCES.residence],items:[
  {id:'parties',title:'Làm rõ bên cho thuê và quyền cho thuê',note:'Hỏi thông tin và giấy tờ phù hợp; không đăng công khai giấy tờ của người khác.'},
  {id:'contract',title:'Đọc hợp đồng và các phụ lục',note:'Tiền thuê, cọc, phí, thời hạn, sửa chữa và cách chấm dứt.'},
  {id:'deposit',title:'Giữ chứng từ cọc / thanh toán',note:'Số tiền, ngày, người nhận và nội dung thực tế.'},
  {id:'handover',title:'Giữ biên bản / ảnh bàn giao',note:'Tình trạng phòng, đồ dùng và chỉ số điện nước nếu có.'},
  {id:'residence',title:'Xem hồ sơ cư trú phù hợp',note:'Mở checklist đăng ký tạm trú; xác nhận trường hợp của bạn với nơi tiếp nhận.'}
 ]},
 {id:'civil-copy',title:'Bản sao trích lục hộ tịch',note:'Sự kiện đã đăng ký · cá nhân',group:'Thủ tục',readAt:'02/10/2026',formId:'civil-copy',scope:'Chuẩn bị yêu cầu cấp bản sao về sự kiện hộ tịch đã đăng ký; không phải đăng ký lại hay cấp mới một sự kiện.',authority:'Cơ quan có thẩm quyền theo thủ tục và kênh tiếp nhận bạn chọn.',caution:'Nộp trực tiếp và trực tuyến dùng cách kê khai khác nhau. Đối chiếu hồ sơ, thẩm quyền, phí và yêu cầu ủy quyền tại cổng trước khi gửi.',sources:[PAPERS_SOURCES.civil],items:[
  {id:'event',title:'Xác định đúng sự kiện hộ tịch',note:'Tên người, loại sự kiện, nơi và thông tin đăng ký đã biết.'},
  {id:'form',title:'Chuẩn bị tờ khai / kê khai trực tuyến',note:'Mở mẫu tại cổng; bản điền trong app chỉ hỗ trợ bạn chuẩn bị.'},
  {id:'identity',title:'Giấy tờ để chứng minh nhân thân',note:'Theo hướng dẫn nộp / xuất trình và việc khai thác dữ liệu của cơ quan tiếp nhận.'},
  {id:'authorization',title:'Văn bản ủy quyền phù hợp',note:'Kiểm tra trường hợp cần chứng thực và quan hệ được áp dụng ngoại lệ.',when:'Bạn thực hiện theo ủy quyền'},
  {id:'receive',title:'Xác nhận cách nhận và giữ phản hồi',note:'Chỉ ghi đã nhận khi có kết quả thực tế.'}
 ]},
 {id:'diploma-copy',title:'Xin bản sao văn bằng',note:'Đối chiếu quy chế và nơi lưu sổ',group:'Học tập',readAt:'02/10/2026',formId:'diploma-copy',scope:'Checklist cá nhân trước khi hỏi cơ quan có thẩm quyền cấp bản sao văn bằng / chứng chỉ từ sổ gốc.',authority:'Liên hệ cơ quan cấp / lưu sổ, xác nhận đúng thẩm quyền hiện hành.',caution:'Quy chế đã thay đổi năm 2026. Không nhầm bản sao từ sổ gốc với bản photo có chứng thực; xác nhận điều kiện của chính văn bằng bạn cần.',sources:[PAPERS_SOURCES.diploma],items:[
  {id:'issuer',title:'Xác nhận cơ quan và thủ tục phù hợp',note:'Tên văn bằng, năm, đơn vị cấp; hỏi nơi có thẩm quyền hiện hành.'},
  {id:'template',title:'Lấy mẫu và yêu cầu của nơi nhận',note:'Có thể điền bản đề nghị tham khảo để chuẩn bị thông tin.'},
  {id:'record',title:'Chuẩn bị thông tin tra cứu',note:'Tên trên văn bằng, ngày sinh, khóa, năm và số đã biết; không công khai số.'},
  {id:'delivery',title:'Hỏi loại bản, số lượng và cách nhận',note:'Phí và thời gian cần xem hướng dẫn tiếp nhận thực tế.'}
 ]},
 {id:'leave',title:'Chuẩn bị đề nghị nghỉ phép',note:'Lịch nghỉ · phương án bàn giao',group:'Công việc',readAt:'02/10/2026',formId:'leave',scope:'Checklist cho người lao động; không áp dụng tự động cho công chức, viên chức hoặc mọi loại nghỉ.',authority:'Người có thẩm quyền duyệt theo quy trình của đơn vị.',caution:'Gửi đơn chưa có nghĩa đã được duyệt. Kiểm tra lịch nghỉ, quy chế và thỏa thuận thực tế.',sources:[],items:[
  {id:'rule',title:'Xác nhận loại nghỉ và quy trình',note:'Lấy mẫu đơn của đơn vị nếu có.'},
  {id:'days',title:'Đối chiếu ngày và số ngày làm việc',note:'Không lấy chênh lệch ngày lịch làm số ngày phép.'},
  {id:'handover',title:'Ghi phương án bàn giao',note:'Người nhận, việc đang xử lý và mốc cần tiếp tục.'},
  {id:'reply',title:'Giữ phản hồi của người có thẩm quyền',note:'Chỉ ghi đã được duyệt khi thực tế có xác nhận phù hợp.'}
 ]},
 {id:'file-handover',title:'Giao nhận hồ sơ rõ ràng',note:'Loại bản · số lượng · bên giữ',group:'Công việc',readAt:'02/10/2026',formId:'file-handover',scope:'Danh sách tổ chức cá nhân cho việc giao tài liệu; không thay phiếu tiếp nhận hành chính.',authority:'Người / bộ phận giao và nhận thực tế.',caution:'Không để bên nhận ký trước khi đối chiếu; phiếu tự soạn không phải xác nhận của cơ quan nhà nước.',sources:[],items:[
  {id:'list',title:'Liệt kê tên, loại bản và số lượng',note:'Tách giấy để xuất trình khỏi giấy phải giao.'},
  {id:'purpose',title:'Làm rõ mục đích và bên nhận',note:'Đúng người / bộ phận, đúng kênh.'},
  {id:'return',title:'Ghi phần còn thiếu và cách trả lại',note:'Nhất là khi có bản chính.'},
  {id:'copy',title:'Mỗi bên giữ bản đã xác nhận',note:'Bản nháp chưa ký chưa chứng minh đã giao nhận.'}
 ]}
];
export type PaperGuide={id:string;title:string;note:string;tag:string;steps:string[]};
export const PAPER_GUIDES:PaperGuide[]=[
 {id:'minimal',title:'Lưu vừa đủ, chia sẻ đúng nơi',note:'Giấy tờ cá nhân không phải nội dung công khai.',tag:'Riêng tư',steps:['Tủ giấy tờ chỉ ghi tên, nơi cất và ngày. Mẫu điền có mục riêng tư dùng trong lần mở và bản tải; số định danh không nằm trong bản lưu nháp.','Bản nháp mẫu điền ở riêng trên thiết bị, không gửi lên tài khoản. Xóa dữ liệu trình duyệt có thể làm mất bản; tải bản điền khi bạn cần giữ.','Trước khi gửi bản chụp hoặc bản điền, kiểm tra người nhận, mục đích, kênh gửi và phần thực sự cần.','Không gửi OTP hoặc mật khẩu cùng giấy tờ; không mặc định che số hay thêm watermark luôn được nơi tiếp nhận chấp nhận.']},
 {id:'copy-types',title:'Bốn kiểu bản cần phân biệt',note:'Hỏi nơi tiếp nhận trước khi photo nhiều bản.',tag:'Bản sao',steps:['Bản chính, bản photo, bản sao có chứng thực và bản điện tử là các loại khác nhau.','Ảnh chụp / file PDF tự tạo không có nghĩa đã được chứng thực điện tử.','Xác nhận loại bản, số trang, số lượng và cách đối chiếu ở từng thủ tục; không tự áp một hạn dùng chung cho mọi bản sao.']},
 {id:'before',title:'Trước buổi nộp hồ sơ',note:'Một lượt kiểm tra giúp tránh đi lại.',tag:'Chuẩn bị',steps:['Đọc đúng thủ tục, đối tượng, địa phương và ngày cập nhật của nguồn.','Tách giấy tờ để xuất trình khỏi giấy tờ phải nộp; hỏi lại khi hướng dẫn chưa rõ.','Kiểm tra lịch tiếp nhận, cách nộp, cách thanh toán chính thức và nơi nhận kết quả.','Chừa một mục cho yêu cầu bổ sung; không đánh dấu đã nộp khi mới xếp xong hồ sơ.']},
 {id:'after',title:'Sau khi gửi hồ sơ',note:'Theo dõi phản hồi thật từ nơi nhận.',tag:'Theo dõi',steps:['Giữ biên nhận và giấy hẹn ở nơi bạn kiểm soát.','Tra cứu ở cổng chính thức hoặc kênh của nơi tiếp nhận; app không tự tra cứu mã hồ sơ.','Khi được yêu cầu bổ sung, ghi đúng nội dung và hạn mới; nếu cần, hỏi rõ căn cứ hoặc cách xử lý.']},
 {id:'expiry',title:'Ghi ngày từ giấy tờ thực tế',note:'Không đoán hạn từ tên loại giấy.',tag:'Lịch hạn',steps:['Chép đúng ngày cần xem lại hoặc ngày in trên giấy tờ; mục không có ngày thì để trống.','Lịch này tính từ ngày bạn nhập, không xác minh hiệu lực pháp lý và không tự báo khi app đóng.','Đặt nhắc ở lịch riêng nếu cần; kiểm tra hướng dẫn gia hạn / cấp đổi của cơ quan liên quan.']},
 {id:'lost',title:'Khi không tìm thấy giấy tờ',note:'Bình tĩnh, xử lý từng loại.',tag:'Thất lạc',steps:['Ghi loại giấy bị thất lạc, tìm ở nơi cất cuối cùng và hỏi người liên quan.','Liên hệ cơ quan cấp / kênh chính thức để biết thủ tục báo mất hoặc cấp lại của chính loại giấy đó.','Không đăng ảnh hai mặt hoặc đầy đủ số giấy tờ lên mạng; nếu nghi bị lạm dụng, tìm cơ quan có thẩm quyền hỗ trợ.']},
 {id:'school',title:'Một bộ hồ sơ học tập dễ tìm',note:'Gom theo năm, khóa và mục đích.',tag:'Đi học',steps:['Tách bằng, học bạ, bảng điểm, chứng chỉ và thông báo của trường.','Tên file gợi ý: loại giấy – năm – phiên bản; không đưa số định danh vào tên file.','Hỏi trường hạn nộp bổ sung và loại bản nếu chưa có đủ giấy tờ.']},
 {id:'work',title:'Giữ hồ sơ công việc của mình',note:'Từ thư mời đến bản hợp đồng.',tag:'Đi làm',steps:['Lưu thư mời, hướng dẫn nhân sự và bản hợp đồng bạn được nhận.','Ghi nơi cất giấy tờ; không dùng app này để lưu dữ liệu bí mật của công ty.','Yêu cầu chưa rõ: hỏi mục đích, loại bản và người phụ trách trước khi gửi.']},
 {id:'rent',title:'Thư mục nhà ở gọn và rõ',note:'Hợp đồng, chứng từ và bàn giao.',tag:'Ở riêng',steps:['Gom hợp đồng / phụ lục, chứng từ thanh toán và biên bản bàn giao.','Giữ bản đầy đủ ở nơi riêng; chỉ chia sẻ phần cần thiết cho đúng người.','Tách việc thuê nhà khỏi thủ tục cư trú; mỗi việc cần được kiểm tra theo trường hợp thực tế.']},
 {id:'digital',title:'Tra cứu đúng cổng chính thức',note:'Đi từ nguồn, không từ đường link lạ.',tag:'An toàn',steps:['Kiểm tra tên miền và cơ quan chủ quản; dùng liên kết nguồn trong từng checklist để bắt đầu.','App không liên kết VNeID, không đăng nhập dịch vụ công và không thu tiền làm thủ tục.','Không cài ứng dụng lạ hoặc chuyển tiền qua tài khoản cá nhân theo lời tự xưng là người hỗ trợ.']},
 {id:'fillable',title:'Chọn đúng mẫu trước khi điền',note:'Theo mẫu gốc và mẫu tự soạn có phạm vi khác nhau.',tag:'Biểu mẫu',steps:['Mẫu theo nguồn: mở mẫu gốc, kiểm tra phiên bản và đối tượng. App hỗ trợ điền các mục để bạn xem lại.','Mẫu tự soạn: dùng mẫu riêng của đơn vị nếu có; sửa người nhận và nội dung theo việc thực tế.','Dấu * là mục chính để xem lại, không phải dấu xác nhận đủ hồ sơ. Bản in giữ khoảng trống cho những mục chưa điền.']},
 {id:'ct01-address',title:'Địa chỉ trên tờ khai cư trú',note:'Chuẩn bị thông tin trước khi điền CT01.',tag:'Cư trú',steps:['Đối chiếu mẫu CT01 theo Thông tư 116/2026 từ Bộ Công an; không tự dùng mẫu cũ chỉ vì đã tải từ trước.','Ghi nội dung đề nghị cụ thể. Nếu địa giới đã thay đổi, dùng địa chỉ mới và ghi chú địa chỉ trên tài liệu chứng minh chỗ ở theo hướng dẫn mẫu.','Ý kiến đồng ý phụ thuộc trường hợp, cách nộp và người kê khai. Đọc đầy đủ chú thích (4)–(8) trong mẫu gốc.']},
 {id:'civil-record',title:'Trích lục: đi từ sự kiện đã đăng ký',note:'Đừng nhầm yêu cầu bản sao với đăng ký lại.',tag:'Hộ tịch',steps:['Ghi đúng loại việc hộ tịch, tên người và nơi đã đăng ký mà bạn biết.','Tách thông tin người yêu cầu khỏi thông tin người được trích lục; kiểm tra việc ủy quyền nếu có.','Chọn số bản thực sự cần. Trường hợp chưa có thông tin hoặc cần xác minh, hỏi cơ quan tiếp nhận thay vì tự suy đoán.']},
 {id:'signature',title:'Chừa đúng phần ký và xác nhận',note:'Bản tải là bản đã điền, chưa phải bản được duyệt.',tag:'Biểu mẫu',steps:['App không tạo chữ ký, con dấu hoặc nội dung xác nhận của người khác.','Chỉ ký cam đoan, biên nhận hoặc bàn giao sau khi kiểm tra thông tin và sự kiện thực tế.','Ký / xác nhận điện tử phải qua quy trình và kênh được nơi nhận hướng dẫn; ảnh chữ ký không tự trở thành chữ ký số.']},
 {id:'export',title:'Giữ bản điền trước khi dùng',note:'Xem A4, kiểm tra rồi in hoặc tải.',tag:'Biểu mẫu',steps:['Mở bản xem trước để kiểm tra dấu tiếng Việt, ngày, số tiền và những mục còn trống.','In / lưu PDF dùng hộp thoại của trình duyệt. Nếu thiết bị không hỗ trợ, tải HTML, mở bằng trình duyệt và chọn In.','Bản tải và nội dung sao chép chứa cả thông tin riêng tư bạn vừa điền; bản nháp trên thiết bị không giữ số định danh.']},
 {id:'diploma-rules',title:'Bản sao văn bằng không phải bản photo',note:'Hỏi đúng nơi, đúng loại bản cần dùng.',tag:'Đi học',steps:['Đối chiếu Quy chế văn bằng theo Thông tư 10/2026 và hướng dẫn của cơ quan cấp / lưu sổ.','Bản sao từ sổ gốc, bản photo có chứng thực và bản điện tử là các loại khác nhau; không tự dùng thay nhau trong mọi hồ sơ.','Mẫu đề nghị trong app là bản tự soạn để chuẩn bị; đơn vị tiếp nhận có thể yêu cầu mẫu riêng hoặc thông tin bổ sung.']}
];
