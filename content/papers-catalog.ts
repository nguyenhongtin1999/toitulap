export type PapersTool='forms'|'vault'|'dossiers'|'expiry'|'warranty'|'digital'|'copies'|'study'|'work'|'housing'|'learn';
export const PAPERS_APPS:{id:PapersTool;title:string;note:string;tone:string}[]=[
 {id:'forms',title:'Mẫu điền',note:'Điền, lưu nháp, xem trước và in',tone:'blue'},
 {id:'vault',title:'Tủ giấy tờ',note:'Nhớ loại giấy và nơi cất',tone:'blue'},
 {id:'dossiers',title:'Hồ sơ',note:'Lệ phí, thời gian, cần mang gì',tone:'teal'},
 {id:'expiry',title:'Lịch hạn',note:'Ngày hết hạn bạn đã ghi',tone:'red'},
 {id:'warranty',title:'Bảo hành & thẻ',note:'Bảo hành, bảo hiểm, thẻ thành viên',tone:'teal'},
 {id:'digital',title:'Di sản số',note:'Tài khoản và người tin cậy',tone:'violet'},
 {id:'copies',title:'Bản sao',note:'Photo, chứng thực, trích lục',tone:'violet'},
 {id:'study',title:'Đi học',note:'Nhập học, bản sao văn bằng',tone:'orange'},
 {id:'work',title:'Đi làm',note:'Phỏng vấn, nhận việc, nghỉ phép',tone:'slate'},
 {id:'housing',title:'Ở riêng',note:'Thuê nhà và tạm trú',tone:'green'},
 {id:'learn',title:'Cẩm nang',note:'Hạn giấy tờ, mất giấy, tránh lừa đảo',tone:'pink'}
];
export const PAPER_CATEGORIES_LABELS={identity:'Nhân thân',travel:'Di chuyển',health:'Y tế · bảo hiểm',education:'Học tập',work:'Công việc',housing:'Nhà ở',civil:'Hộ tịch',other:'Khác'};
export const PAPER_TYPES=[
 {title:'Thẻ căn cước / CCCD',category:'identity'}, {title:'Hộ chiếu',category:'travel'}, {title:'Giấy phép lái xe',category:'travel'},
 {title:'Thông tin / thẻ BHYT',category:'health'}, {title:'Hồ sơ khám bệnh',category:'health'}, {title:'Giấy khai sinh',category:'civil'},
 {title:'Trích lục hộ tịch',category:'civil'}, {title:'Bằng cấp / chứng chỉ',category:'education'}, {title:'Học bạ / bảng điểm',category:'education'},
 {title:'Hợp đồng lao động',category:'work'}, {title:'Hồ sơ BHXH',category:'work'}, {title:'Hợp đồng thuê nhà',category:'housing'},
 {title:'Giấy tờ cư trú',category:'housing'}, {title:'Biên nhận / giấy hẹn',category:'other'}
] as const;

/** read: ngày mở nguồn để lấy số liệu, hiện cạnh từng link. */
export type PaperSource={label:string;url:string;read:string};
const READ='23/12/2026';
export const PAPERS_SOURCES={
 identity:{label:'Công an TP Cần Thơ · cấp, đổi, cấp lại thẻ căn cước',url:'https://congan.cantho.gov.vn/thu-tuc-hanh-chinh/thutuc/cap-cap-doi-cap-lai-the-can-cuoc-6.html',read:READ},
 identityFees:{label:'Báo Hànộimới · lệ phí căn cước và diện được miễn từ 1/1/2027',url:'https://hanoimoi.vn/tu-ngay-1-1-2027-het-thoi-han-giam-50-le-phi-cap-doi-cap-lai-the-can-cuoc-1770621.html',read:READ},
 free:{label:'Sở Công Thương Nghệ An · lệ phí được miễn khi làm online bằng VNeID',url:'https://congthuong.nghean.gov.vn/ban-tin-trung-tam/su-dung-vneid-nguoi-dan-duoc-mien-giam-hang-loat-le-phi-tu-ngay-15-8-2026-1033484',read:READ},
 residence:{label:'Chính phủ · hướng dẫn đăng ký tạm trú, 26/10/2026',url:'https://xaydungchinhsach.chinhphu.vn/huong-dan-thu-tuc-dang-ky-tam-tru-tai-cong-an-cap-xa-119261025112628378.htm',read:READ},
 residenceFine:{label:'Báo Hải Phòng · mức phạt không đăng ký tạm trú từ 15/12/2025',url:'https://baohaiphong.vn/loi-nao-bi-phat-tien-neu-khong-dang-ky-tam-tru-theo-quy-dinh-moi-530255.html',read:READ},
 ct01:{label:'Bộ Công an · mẫu CT01 theo Thông tư 116/2026',url:'https://vanban.bocongan.gov.vn/co-so-du-lieu-van-ban/thong-tu-quy-dinh-chi-tiet-mot-so-dieu-va-bien-phap-thi-hanh-luat-cu-tru-1784261073',read:'29/10/2026'},
 passport:{label:'Công an TP Cần Thơ · cấp hộ chiếu phổ thông trong nước',url:'https://congan.cantho.gov.vn/thu-tuc-hanh-chinh/thutuc/thu-tuc-cap-ho-chieu-pho-thong-o-trong-nuoc-3.html',read:READ},
 licence:{label:'Công an TP Cần Thơ · đổi, cấp lại giấy phép lái xe (Thông tư 108/2026)',url:'https://congan.cantho.gov.vn/thu-tuc-hanh-chinh/thutuc/doi-cap-lai-giay-phep-lai-xe-12.html',read:READ},
 record:{label:'Công an Tuyên Quang · Luật Lý lịch tư pháp mới từ 1/7/2026',url:'https://congan.tuyenquang.gov.vn/vi/tin-bai/tu-ngay-0172026-luat-ly-lich-tu-phap-sua-doi-chinh-thuc-co-hieu-luc?id=240327&type=NEWS',read:READ},
 copies:{label:'Cổng dịch vụ công Nghệ An · chứng thực bản sao từ bản chính',url:'https://dichvucong.nghean.gov.vn/dichvucong/bothutuc/chiTietThuTuc?maThuTuc=29651',read:READ},
 copyRules:{label:'Báo Lâm Đồng · Nghị định 280/2025: khi nào không được đòi bản chứng thực',url:'https://baolamdong.vn/print/399962.html',read:READ},
 civil:{label:'Phường Thành Nam, Ninh Bình · bản sao trích lục hộ tịch, giấy khai sinh',url:'https://thanhnam.ninhbinh.gov.vn/en/thu-tuc-hanh-chinh/cap-ban-sao-trich-luc-ho-tich-ban-sao-giay-khai-sinh',read:READ},
 civilLaw:{label:'Sở Tư pháp Hà Tĩnh · điểm mới của Luật Hộ tịch 2026',url:'https://tuphap.hatinh.gov.vn/chi-tiet-tin-tuc/nhung-diem-moi-noi-bat-cua-luat-ho-tich-nam-2026',read:READ},
 diploma:{label:'Cổng Dịch vụ công quốc gia · cấp bản sao văn bằng từ sổ gốc',url:'https://vpcp.dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=395697',read:READ},
 diplomaRules:{label:'Bộ GDĐT · quy chế văn bằng theo Thông tư 10/2026',url:'https://vqa.moet.gov.vn/vi/news/tin-tuc-su-kien/mot-so-diem-moi-cua-thong-tu-so-10-2026-tt-bgddt-ngay-26-2-2026-ban-hanh-quy-che-van-bang-chung-chi-cua-he-thong-giao-duc-quoc-dan-246.html',read:'02/10/2026'},
 enrolment:{label:'Đại học Cần Thơ · hồ sơ nhập học 2026 (ví dụ của một trường)',url:'https://tansinhvien.ctu.edu.vn/ho-so-nhap-hoc/109-xac-nhan-nhap-hoc-va-nop-ho-so-nhap-hoc-2',read:READ},
 studentHealth:{label:'Đại học Ngoại ngữ Huế · nhập học 2026, mức BHYT sinh viên',url:'https://tuyensinh.huflis.edu.vn/tin-tuc/nhap-hoc-dot-1-nam-2026-khoa-23',read:READ},
 probation:{label:'Báo Luật sư Việt Nam · thử việc, giữ giấy tờ gốc (Nghị định 283/2026)',url:'https://lsvn.vn/doanh-nghiep-giu-giay-to-cua-nguoi-lao-dong-bi-phat-den-25-trieu-dong-a176772.html',read:READ},
 labour:{label:'Cổng Chính phủ · Bộ luật Lao động 2019',url:'https://vanban.chinhphu.vn/?pageid=27160&docid=198540',read:READ},
 housing:{label:'Công báo · Luật Nhà ở, văn bản hợp nhất 79/VBHN-VPQH',url:'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-79-vbhn-vpqh-469209/63824.htm',read:'29/10/2026'},
 deposit:{label:'Cổng Chính phủ · Bộ luật Dân sự 2015, Điều 328 về đặt cọc',url:'https://vanban.chinhphu.vn/?docid=183188&pageid=27160',read:'02/10/2026'},
 tenantPower:{label:'Báo Văn hóa · tiền điện của người thuê trọ từ 1/11/2026',url:'https://baovanhoa.vn/gia-dien-giam-nguoi-thue-tro-co-duoc-giam-tien-dien.html',read:READ},
 portal:{label:'Tra thủ tục · Cổng Dịch vụ công quốc gia',url:'https://dichvucong.gov.vn/',read:'02/10/2026'}
} satisfies Record<string,PaperSource>;

/** Dòng có from/until tự hiện và tự ẩn theo ngày, nên hết đợt giảm phí không phải sửa tay. */
export type PaperFact={label:string;value:string;from?:string;until?:string};
export type PaperBrief={value:string;from?:string;until?:string};
/** sale là giá đang giảm, chỉ áp dụng đến hết ngày saleUntil. */
export type PaperFee={what:string;price:string;sale?:string;saleUntil?:string};
export type PaperFree={text:string;until:string;guide:string};
export type PaperTemplate={
 id:string;title:string;note:string;keywords?:string;
 group:'Thủ tục'|'Học tập'|'Công việc'|'Nhà ở';
 brief:PaperBrief[];scope:string;facts:PaperFact[];fees?:PaperFee[];free?:PaperFree;
 /** Đổi chữ thì được, đổi mã mục thì mất dấu tích đã lưu của người dùng. */
 items:{id:string;title:string;note:string;when?:string}[];
 stuckTitle?:string;stuck:string[];caution:string;
 sources:PaperSource[];formId?:string
};
const HALF_PRICE_UNTIL='2026-12-31',FREE_UNTIL='2027-02-28';
const freeOnline=(text:string):PaperFree=>({text,until:FREE_UNTIL,guide:'vneid-free'});

export const PAPER_TEMPLATES:PaperTemplate[]=[
 {id:'identity',title:'Thẻ căn cước',note:'Làm lần đầu · đổi · làm lại',group:'Thủ tục',
  keywords:'cccd cmnd căn cước công dân chứng minh nhân dân đến tuổi đổi thẻ mất thẻ',
  brief:[{value:'Lần đầu 0đ · tối đa 7 ngày làm việc'}],
  scope:'Làm thẻ lần đầu, đổi thẻ khi đến tuổi hoặc sai thông tin, làm lại khi mất hay hỏng.',
  facts:[
   {label:'Nơi làm',value:'Công an xã, phường, không cần đúng nơi thường trú. Thứ Hai đến thứ Sáu.'},
   {label:'Online',value:'Mất, hỏng: làm trọn trên VNeID. Lần đầu, đổi thẻ: khai trước trên VNeID, rồi đến chụp ảnh, lấy vân tay.'},
   {label:'Thời gian',value:'Tối đa 7 ngày làm việc; làm lại online 5 ngày.'},
   {label:'Đổi thẻ',value:'Khi đủ 14, 25, 40, 60 tuổi. Thẻ làm trong 2 năm trước mốc nào thì dùng đến mốc sau.'}
  ],
  fees:[
   {what:'Làm lần đầu',price:'0đ'},
   {what:'Đổi khi đủ 14, 25, 40, 60 tuổi',price:'0đ'},
   {what:'Đổi CCCD sang thẻ căn cước',price:'30.000đ',sale:'15.000đ',saleUntil:HALF_PRICE_UNTIL},
   {what:'Đổi vì lý do khác',price:'50.000đ',sale:'25.000đ',saleUntil:HALF_PRICE_UNTIL},
   {what:'Làm lại do mất, hỏng',price:'70.000đ',sale:'35.000đ',saleUntil:HALF_PRICE_UNTIL}
  ],
  free:freeOnline('Đổi, làm lại online được miễn nếu VNeID đã có đủ 5 thông tin.'),
  items:[
   {id:'info',title:'Xem thông tin của mình trên VNeID',note:'Họ tên, ngày sinh, nơi cư trú phải đúng vì thẻ in theo dữ liệu này. Sai thì nhờ Công an xã, phường sửa trước.'},
   {id:'dc02',title:'Tạo yêu cầu trên VNeID',note:'VNeID → Thủ tục hành chính, tìm “căn cước”, chọn cấp mới, đổi hoặc cấp lại. Chưa dùng được VNeID thì gọi Công an xã, phường hỏi lịch rồi đến.'},
   {id:'appointment',title:'Chọn nơi, chọn ngày đến chụp ảnh',note:'Chọn Công an xã, phường tiện nhất trong danh sách. Làm lại thẻ mất, hỏng trên VNeID thì bỏ qua bước này.'},
   {id:'confirm',title:'Đọc kỹ phiếu trước khi ký',note:'Cán bộ in phiếu thu nhận thông tin. Soát họ tên, ngày sinh, địa chỉ rồi ký, giữ giấy hẹn.'},
   {id:'receive',title:'Nhận thẻ, cập nhật nơi cần dùng',note:'Nhận tại nơi nộp hoặc qua bưu điện, phí gửi tự trả. Có thẻ mới thì cập nhật ở ngân hàng.'},
   {id:'old-card',title:'Mang thẻ cũ',note:'Nơi làm thu lại thẻ cũ khi làm thẻ mới.',when:'Đổi thẻ, hoặc thẻ bị hỏng'},
   {id:'evidence',title:'Giấy chứng minh thông tin đúng',note:'Ví dụ giấy khai sinh, quyết định đổi tên.',when:'Thông tin của bạn trên hệ thống thiếu hoặc sai'}
  ],
  stuck:[
   'Đang chờ thẻ mà cần chứng minh nhân thân: xuất trình căn cước điện tử trên VNeID mức 2.',
   'Xã, tỉnh sáp nhập: không bắt buộc đổi thẻ. Muốn đổi cho đúng địa chỉ mới thì được miễn lệ phí, không phải lấy lại vân tay.',
   'CCCD gắn chip còn hạn vẫn dùng đến hết ngày in trên thẻ.'
  ],
  caution:'Không thuê người “làm nhanh”, không gửi ảnh hai mặt thẻ cho người lạ.',
  sources:[PAPERS_SOURCES.identity,PAPERS_SOURCES.identityFees]},

 {id:'residence',title:'Đăng ký tạm trú',note:'Ở trọ, ở nhờ từ 30 ngày',group:'Thủ tục',formId:'ct01',
  keywords:'ct01 cư trú thuê trọ chủ trọ gia hạn tạm vắng ký túc xá',
  brief:[{value:'Miễn phí trên VNeID · 3 ngày làm việc',until:HALF_PRICE_UNTIL},{value:'7.000đ online · 3 ngày làm việc',from:'2027-01-01'}],
  scope:'Khi bạn chuyển đến ở ngoài xã, phường thường trú từ 30 ngày trở lên.',
  facts:[
   {label:'Nơi làm',value:'Công an xã, phường nơi bạn thuê. Thứ Hai đến sáng thứ Bảy.'},
   {label:'Online',value:'VNeID → Thủ tục hành chính → Đăng ký tạm trú, hoặc Cổng Dịch vụ công quốc gia.'},
   {label:'Thời gian',value:'3 ngày làm việc từ khi đủ hồ sơ.'},
   {label:'Có hạn',value:'Tối đa 2 năm, gia hạn được nhiều lần.'},
   {label:'Mức phạt',value:'Không đăng ký: cảnh cáo hoặc phạt 500.000–1.000.000đ, cả người thuê lẫn chủ trọ.'}
  ],
  fees:[
   {what:'Nộp bằng ứng dụng VNeID',price:'7.000đ',sale:'0đ',saleUntil:HALF_PRICE_UNTIL},
   {what:'Nộp trên Cổng Dịch vụ công',price:'7.000đ'},
   {what:'Nộp trực tiếp',price:'15.000đ'}
  ],
  free:freeOnline('Nộp online được miễn nếu VNeID đã có đủ 5 thông tin.'),
  items:[
   {id:'owner',title:'Nhờ chủ nhà đồng ý',note:'Chủ nhà xác nhận trên VNeID, ký vào tờ khai CT01 hoặc viết giấy đồng ý. Không cần công chứng.'},
   {id:'home',title:'Chụp hợp đồng thuê',note:'Đủ các trang, đọc rõ. Hợp đồng thuê, giấy cho mượn, cho ở nhờ đều không cần công chứng.'},
   {id:'ct01',title:'Điền tờ khai CT01',note:'Nộp trên VNeID thì khai ngay trong ứng dụng. Nộp giấy thì dùng mẫu từ 1/7/2026, mở bằng nút Điền mẫu đi kèm.'},
   {id:'receipt',title:'Theo dõi, sửa nếu bị trả lại',note:'Kết quả báo qua VNeID hoặc tin nhắn. Bị trả lại thì đọc lý do và bổ sung đúng mục đó.'},
   {id:'renew',title:'Ghi ngày hết hạn vào Lịch hạn',note:'Gia hạn trong 15 ngày trước khi hết. Chuyển chỗ thì đăng ký lại ở nơi mới.'},
   {id:'guardian',title:'Cha, mẹ hoặc người giám hộ đồng ý',note:'Ghi ý kiến ngay trong tờ khai.',when:'Bạn chưa đủ 18 tuổi'}
  ],
  stuck:[
   'Chủ trọ không chịu xác nhận: mang hợp đồng đến Công an xã, phường hỏi cách làm.',
   'Ở ký túc xá, nhà trọ lớn: hỏi ban quản lý trước, nhiều nơi đăng ký chung theo danh sách.',
   'Xã, phường đã sáp nhập: ghi địa chỉ mới, kèm địa chỉ cũ in trên hợp đồng.'
  ],
  caution:'Ký hợp đồng thuê chưa phải là đã đăng ký tạm trú.',
  sources:[PAPERS_SOURCES.residence,PAPERS_SOURCES.ct01,PAPERS_SOURCES.residenceFine]},

 {id:'passport',title:'Hộ chiếu',note:'Làm lần đầu · làm quyển mới',group:'Thủ tục',
  keywords:'passport đi nước ngoài du lịch xuất nhập cảnh tk01 hộ chiếu phổ thông',
  brief:[{value:'100.000đ · tối đa 8 ngày làm việc',until:HALF_PRICE_UNTIL},{value:'200.000đ · tối đa 8 ngày làm việc',from:'2027-01-01'}],
  scope:'Làm hộ chiếu lần đầu, làm quyển mới khi hết hạn, mất hoặc hỏng.',
  facts:[
   {label:'Nơi làm',value:'Phòng Quản lý xuất nhập cảnh, Công an tỉnh, thành phố. Có căn cước thì nộp ở tỉnh nào cũng được.'},
   {label:'Online',value:'VNeID hoặc Cổng Dịch vụ công quốc gia, tài khoản mức 2.'},
   {label:'Thời gian',value:'Tối đa 8 ngày làm việc, tính từ lúc đủ hồ sơ và đã đóng lệ phí.'},
   {label:'Có hạn',value:'10 năm, hết hạn thì làm quyển mới. Dưới 14 tuổi: 5 năm.'}
  ],
  fees:[
   {what:'Làm mới',price:'200.000đ',sale:'100.000đ',saleUntil:HALF_PRICE_UNTIL},
   {what:'Làm lại do mất, hỏng',price:'400.000đ',sale:'200.000đ',saleUntil:HALF_PRICE_UNTIL}
  ],
  free:freeOnline('Nộp online được miễn nếu VNeID đã có hộ chiếu và đủ 5 thông tin.'),
  items:[
   {id:'portrait',title:'Ảnh 4×6 cm, nền trắng',note:'Chụp trong 6 tháng gần đây, nhìn thẳng, không mũ, không kính. Nộp online thì dùng tệp ảnh rõ nét.'},
   {id:'tk01',title:'Khai tờ khai TK01',note:'Khai trên VNeID hoặc Cổng Dịch vụ công. Họ tên, ngày sinh đúng từng chữ như căn cước.'},
   {id:'chip',title:'Chọn loại có chip hay không chip',note:'Từ 14 tuổi được chọn. Loại có chip phải đến lấy vân tay.'},
   {id:'pay',title:'Đóng lệ phí khi được nhắn',note:'Hồ sơ online chỉ được làm sau khi đóng tiền. Để quá hạn thanh toán thì hồ sơ bị huỷ, phải nộp lại.'},
   {id:'appointment',title:'Nhận hộ chiếu',note:'Mang giấy hẹn và căn cước, hoặc nhận qua bưu điện (tự trả phí gửi). Soát tên, ngày sinh trước khi về.'},
   {id:'old',title:'Quyển hộ chiếu cũ',note:'Nộp kèm khi làm quyển mới.',when:'Bạn đang có hộ chiếu còn hạn'},
   {id:'lost',title:'Đơn báo mất hộ chiếu',note:'Báo mất trước, rồi mới làm quyển mới.',when:'Hộ chiếu còn hạn bị mất'}
  ],
  stuck:[
   'Chưa cầm hộ chiếu thì khoan mua vé quốc tế: tên trên vé phải khớp từng chữ.',
   'Nhiều nước đòi hộ chiếu còn hạn ít nhất 6 tháng. Xem ngày hết hạn trước khi lên kế hoạch.'
  ],
  caution:'Chỉ đóng lệ phí trong VNeID, trên Cổng Dịch vụ công hoặc tại quầy; không chuyển khoản cho cá nhân.',
  sources:[PAPERS_SOURCES.passport,PAPERS_SOURCES.free]},

 {id:'certified-copy',title:'Chứng thực bản sao',note:'Sao y từ bản chính',group:'Thủ tục',
  keywords:'công chứng sao y photo đóng dấu bản sao',
  brief:[{value:'2.000đ/trang · lấy trong ngày'}],
  scope:'Khi nơi nhận cần bản sao có dấu xác nhận đúng với bản chính. Nhiều người quen gọi là “công chứng”.',
  facts:[
   {label:'Nơi làm',value:'UBND xã, phường hoặc văn phòng công chứng, ở đâu cũng được.'},
   {label:'Mang theo',value:'Bản chính. Nơi làm thường photo giúp.'},
   {label:'Thời gian',value:'Trong ngày nếu nộp trước 15 giờ; sau 15 giờ thì ngày làm việc hôm sau. Nhiều bản có thể thêm 2 ngày làm việc.'}
  ],
  fees:[
   {what:'Trang 1 và trang 2',price:'2.000đ/trang'},
   {what:'Từ trang 3',price:'1.000đ/trang'},
   {what:'Tối đa mỗi bản',price:'200.000đ'}
  ],
  items:[
   {id:'receiver',title:'Hỏi nơi nhận cần loại bản nào',note:'Nhiều nơi chỉ cần bản photo kèm bản chính để đối chiếu, khi đó khỏi chứng thực.'},
   {id:'original',title:'Mang bản chính còn rõ',note:'Không tẩy xoá, không rách mất chữ, còn đủ dấu và chữ ký.'},
   {id:'copies',title:'Đếm số bản cần dùng',note:'Sắp nộp nhiều nơi thì làm dư 1–2 bản để khỏi đi lại.'},
   {id:'check',title:'Soát trước khi về',note:'Đủ số bản, đủ trang, có chữ ký, dấu và ngày chứng thực.'},
   {id:'foreign',title:'Hợp pháp hoá lãnh sự trước',note:'Trừ giấy được miễn. Cần bản tiếng Việt thì dịch và chứng thực chữ ký người dịch.',when:'Giấy do nước ngoài cấp'}
  ],
  stuck:[
   'Quy định chỉ cần bản sao thì cơ quan nhận hồ sơ không được bắt nộp bản chứng thực; họ được xem bản chính để đối chiếu.',
   'Bản sao chứng thực không ghi ngày hết hạn, nhưng nhiều nơi chỉ nhận bản mới làm. Hỏi trước khi dùng bản cũ.',
   'Nộp hồ sơ online: hỏi có cần bản sao điện tử có chứng thực không. Ảnh tự chụp không thay được.'
  ],
  caution:'Không đưa bản chính cho người lạ đi làm hộ.',
  sources:[PAPERS_SOURCES.copies,PAPERS_SOURCES.copyRules]},

 {id:'licence',title:'Bằng lái xe',note:'Đổi · làm lại khi mất, hỏng',group:'Thủ tục',
  keywords:'gplx giấy phép lái xe bằng a1 bằng b mất bằng phạt nguội',
  brief:[{value:'115.000đ · bản điện tử sau 1 ngày làm việc'}],
  scope:'Đổi bằng sắp hết hạn hoặc sai thông tin, làm lại bằng bị mất hay hỏng.',
  facts:[
   {label:'Online',value:'VNeID hoặc Cổng Dịch vụ công quốc gia.'},
   {label:'Nơi làm',value:'Chưa có VNeID mức 2, hoặc bằng chưa có trên hệ thống: đến Phòng Cảnh sát giao thông hay điểm nhận ở Công an xã, phường.'},
   {label:'Thời gian',value:'Bản điện tử trên VNeID: 1 ngày làm việc. Cần thẻ cứng: 2,5 ngày làm việc.'},
   {label:'Có hạn',value:'A1, A, B1: không thời hạn. Ô tô hạng B, C1: 10 năm.'}
  ],
  fees:[{what:'Đổi hoặc làm lại, online hay trực tiếp',price:'115.000đ'}],
  free:freeOnline('Nộp online được miễn nếu VNeID đã có bằng lái và đủ 5 thông tin.'),
  items:[
   {id:'vneid',title:'Xem bằng đã có trên VNeID chưa',note:'VNeID → Ví giấy tờ. Có rồi thì đưa bản điện tử khi bị kiểm tra, không cần chờ thẻ cứng.'},
   {id:'fines',title:'Giải quyết xong lỗi giao thông',note:'Còn vi phạm chưa xử lý thì hồ sơ bị từ chối. Tra phạt nguội trên trang của Cục Cảnh sát giao thông trước khi nộp.'},
   {id:'submit',title:'Nộp hồ sơ, chọn có in thẻ không',note:'Thiếu giấy thì được báo trong 2 ngày làm việc. Không cần thẻ cứng thì dùng luôn bản trên VNeID.'},
   {id:'receive',title:'Soát bằng mới',note:'Họ tên, ngày sinh, hạng bằng, ngày hết hạn.'},
   {id:'health',title:'Giấy khám sức khoẻ lái xe',note:'Nhờ nơi khám gửi bản điện tử lên hệ thống. Bản giấy chỉ dùng khi hệ thống lỗi.',when:'Bằng ô tô, hoặc nơi nhận yêu cầu'},
   {id:'match',title:'Giấy chứng minh thông tin đúng',note:'Bằng mới in theo căn cước.',when:'Tên, ngày sinh trên bằng khác căn cước'}
  ],
  stuck:[
   'Bằng ô tô: đổi trước ngày hết hạn in trên thẻ. Để quá hạn có thể phải thi lại.',
   'Bằng giấy còn hạn vẫn dùng được, không bắt buộc đổi.',
   'Hệ thống không có dữ liệu mà cũng không còn bằng cũ thì không được cấp lại.'
  ],
  caution:'Ảnh chụp bằng lái không thay được bằng khi bị kiểm tra.',
  sources:[PAPERS_SOURCES.licence,PAPERS_SOURCES.free]},

 {id:'civil-copy',title:'Trích lục khai sinh, kết hôn',note:'Bản sao dùng thay bản chính',group:'Thủ tục',formId:'civil-copy',
  keywords:'giấy khai sinh bản sao hộ tịch khai tử đăng ký kết hôn trích lục',
  brief:[{value:'8.000đ/bản · lấy trong ngày'}],
  scope:'Xin bản sao giấy khai sinh, kết hôn, khai tử đã đăng ký trước đây.',
  facts:[
   {label:'Nơi làm',value:'UBND xã, phường, không phụ thuộc nơi bạn ở. Giấy đã lâu, chưa có trên hệ thống thì hỏi nơi đã đăng ký.'},
   {label:'Online',value:'Cổng Dịch vụ công quốc gia, tìm “Cấp bản sao Trích lục hộ tịch, bản sao Giấy khai sinh”.'},
   {label:'Thời gian',value:'Trong ngày; nộp sau 15 giờ thì ngày làm việc hôm sau.'},
   {label:'Sắp đổi',value:'Từ 1/3/2027 áp dụng Luật Hộ tịch mới: đăng ký ở xã, phường nào cũng được, bản điện tử có giá trị như bản giấy.',until:'2027-02-28'}
  ],
  fees:[
   {what:'Mỗi bản sao',price:'8.000đ'},
   {what:'Gia đình có công, hộ nghèo, người khuyết tật',price:'0đ'}
  ],
  free:freeOnline('Nộp online được miễn nếu VNeID đã có đủ 5 thông tin.'),
  items:[
   {id:'event',title:'Ghi đúng việc cần trích lục',note:'Khai sinh, kết hôn hay khai tử; tên người, năm và nơi đã đăng ký. Có bản cũ thì chép số và quyển.'},
   {id:'form',title:'Điền tờ khai',note:'Online thì khai trên cổng. Nộp giấy thì mở nút Điền mẫu đi kèm để chuẩn bị trước.'},
   {id:'identity',title:'Mang căn cước hoặc VNeID',note:'Để nơi làm đối chiếu người xin.'},
   {id:'receive',title:'Xin đủ số bản một lần',note:'Soát tên, ngày sinh, quê quán trước khi về. Sắp nộp hồ sơ online thì xin thêm bản điện tử.'},
   {id:'authorization',title:'Giấy uỷ quyền',note:'Ông bà, cha mẹ, con, vợ chồng, anh chị em ruột: không cần chứng thực, nhưng mang giấy chứng minh quan hệ. Người khác: phải chứng thực.',when:'Bạn xin hộ người khác'}
  ],
  stuck:[
   'Mất bản chính giấy khai sinh: xin bản sao là đủ dùng. Đăng ký lại chỉ khi sổ gốc cũng không còn.',
   'Tên hay ngày sinh khác căn cước: làm cải chính hộ tịch trước, rồi mới xin bản sao.'
  ],
  caution:'Giấy khai sinh có thông tin cả nhà; chỉ nộp cho nơi thật sự cần.',
  sources:[PAPERS_SOURCES.civil,PAPERS_SOURCES.civilLaw]},

 {id:'criminal-record',title:'Phiếu lý lịch tư pháp',note:'Xin việc · du học · thủ tục cần giấy này',group:'Thủ tục',
  keywords:'lltp án tích tiền án phiếu số 1 phiếu số 2 lý lịch',
  brief:[{value:'200.000đ · 5 ngày làm việc'}],
  scope:'Giấy xác nhận bạn có án tích hay không.',
  facts:[
   {label:'Ai được đòi',value:'Phiếu số 1: chỉ khi luật của ngành đó quy định. Phiếu số 2: không nơi nào được đòi.'},
   {label:'Online',value:'VNeID hoặc Cổng Dịch vụ công quốc gia.'},
   {label:'Nơi làm',value:'Công an tỉnh, thành phố, nếu nộp trực tiếp hoặc qua bưu điện.'},
   {label:'Thời gian',value:'5 ngày làm việc. Cần xác minh thì tối đa 15 ngày.'}
  ],
  fees:[
   {what:'Mỗi lần xin',price:'200.000đ'},
   {what:'Sinh viên, người có công, thân nhân liệt sĩ',price:'100.000đ'}
  ],
  free:freeOnline('Nộp online được miễn nếu VNeID đã có thông tin lý lịch tư pháp và đủ 5 thông tin.'),
  items:[
   {id:'need',title:'Hỏi nơi cần: phiếu nào, theo quy định nào',note:'Từ 1/7/2026, không có quy định của ngành thì họ không được bắt bạn nộp.'},
   {id:'vneid',title:'Xem mục Lý lịch tư pháp trên VNeID',note:'Thông tin ở đó có giá trị như phiếu giấy. Đưa bản này trước; nơi nhận đồng ý thì khỏi xin phiếu.'},
   {id:'submit',title:'Nộp yêu cầu',note:'Khai đúng nơi ở, chọn bản điện tử hay bản giấy, đóng phí trong ứng dụng.'},
   {id:'receive',title:'Nhận phiếu, gửi đúng người',note:'Bản điện tử có giá trị như bản giấy. Đừng gửi vào nhóm chat.'},
   {id:'discount',title:'Giấy để được giảm phí',note:'Ví dụ thẻ sinh viên hoặc giấy xác nhận đang học.',when:'Bạn là sinh viên, người có công hoặc thân nhân liệt sĩ'}
  ],
  stuck:[
   'Nơi nhận thường chỉ lấy phiếu mới làm gần đây. Hỏi hạn trước khi xin để khỏi trả phí hai lần.',
   'Thông tin cá nhân trên hệ thống bị sai: nhờ Công an xã, phường sửa trước rồi hãy nộp.'
  ],
  caution:'Không nhờ “dịch vụ làm nhanh”; giấy tờ của bạn có thể bị dùng vào việc khác.',
  sources:[PAPERS_SOURCES.record,PAPERS_SOURCES.free]},

 {id:'enrolment',title:'Nhập học',note:'Đại học, cao đẳng, trung cấp',group:'Học tập',
  keywords:'tân sinh viên giấy báo học bạ nghĩa vụ quân sự bhyt sinh viên hồ sơ nhập học',
  brief:[{value:'Giấy báo, học bạ, khai sinh, căn cước'}],
  scope:'Những giấy trường hay yêu cầu nhất. Số bản và hạn nộp theo giấy báo của trường bạn.',
  facts:[
   {label:'Xem ở đâu',value:'Giấy báo nhập học và trang tuyển sinh của trường.'},
   {label:'BHYT',value:'Sinh viên bắt buộc đóng, 56.925đ/tháng, trường thu theo đợt.',until:'2027-06-30'},
   {label:'Ở xa nhà',value:'Ở trọ hoặc ký túc xá từ 30 ngày thì đăng ký tạm trú.'}
  ],
  items:[
   {id:'notice',title:'Đọc giấy báo nhập học',note:'Gạch chân hạn nộp, nơi nộp, khoản phải đóng. Chỉ chuyển tiền vào tài khoản ghi trên trang của trường.'},
   {id:'records',title:'Học bạ và giấy tốt nghiệp',note:'Tốt nghiệp năm nay: giấy chứng nhận tốt nghiệp tạm thời hoặc kết quả thi. Năm trước: bằng THPT. Mang bản chính kèm bản sao chứng thực.'},
   {id:'identity',title:'Căn cước và bản sao khai sinh',note:'Bản sao khai sinh xin trong ngày, 8.000đ/bản.'},
   {id:'photos',title:'Ảnh thẻ, lý lịch, giấy khám sức khoẻ',note:'Không phải trường nào cũng cần. Xem giấy báo trước khi đi làm.'},
   {id:'receipt',title:'Giữ biên nhận',note:'Ghi rõ trường đang giữ bản chính nào, khi nào trả. Giữ cả biên lai học phí.'},
   {id:'military',title:'Giấy đăng ký nghĩa vụ quân sự',note:'Xin ở Ban Chỉ huy Quân sự xã, phường trước khi đi: giấy chứng nhận đăng ký và giấy đăng ký vắng mặt.',when:'Bạn là nam trong tuổi nghĩa vụ quân sự'},
   {id:'priority',title:'Giấy chứng minh diện ưu tiên',note:'Ví dụ giấy hộ nghèo, con thương binh.',when:'Bạn có diện ưu tiên hoặc được miễn, giảm học phí'}
  ],
  stuck:[
   'Chưa đủ giấy: hỏi trường hạn bổ sung và nhờ họ ghi lại.',
   'Nhập học xong, xin giấy xác nhận sinh viên ở phòng công tác sinh viên: dùng để tạm hoãn nghĩa vụ quân sự, vay vốn, làm vé tháng.'
  ],
  caution:'Không gửi ảnh giấy tờ vào nhóm tân sinh viên; nhiều nhóm do người lạ lập.',
  sources:[PAPERS_SOURCES.enrolment,PAPERS_SOURCES.studentHealth]},

 {id:'interview',title:'Đi phỏng vấn',note:'Câu cần hỏi · dấu hiệu lừa đảo',group:'Công việc',
  keywords:'cv xin việc ứng tuyển tuyển dụng lừa đảo việc làm',
  brief:[{value:'Người tìm việc không phải trả tiền'}],
  scope:'Từ lúc nhận lời mời đến khi ra về.',
  facts:[
   {label:'Chi phí',value:'Người tìm việc không phải trả khoản nào để được tuyển.'},
   {label:'Mang theo',value:'CV, căn cước, bản sao bằng cấp. Để bản chính ở nhà.'},
   {label:'Có mặt',value:'Sớm 10–15 phút, có sẵn số người liên hệ.'}
  ],
  items:[
   {id:'meeting',title:'Kiểm tra công ty có thật',note:'Tra tên hoặc mã số thuế trên dangkykinhdoanh.gov.vn, rồi gọi số trên trang công ty để xác nhận giờ và địa chỉ.'},
   {id:'cv',title:'CV in 2 bản và một tệp PDF',note:'Tên tệp có họ tên và vị trí. Không ghi số căn cước, số tài khoản.'},
   {id:'questions',title:'Viết sẵn câu cần hỏi',note:'Việc hằng ngày, giờ làm, lương thử việc, thử việc bao lâu, đóng bảo hiểm từ khi nào, bao giờ có kết quả.'},
   {id:'notes',title:'Ghi lại ngay khi ra về',note:'Mức lương họ nói, ngày trả lời, giấy cần gửi thêm.'},
   {id:'samples',title:'Vài sản phẩm tốt nhất',note:'Không đưa tài liệu nội bộ của nơi làm cũ.',when:'Vị trí cần xem bài đã làm'}
  ],
  stuckTitle:'Thấy một dấu hiệu này thì dừng',
  stuck:[
   'Bắt đặt cọc, mua đồng phục, đóng phí đào tạo hay “phí giữ chỗ”.',
   'Đòi giữ bản chính căn cước, bằng cấp.',
   'Hẹn ở nhà riêng, bắt cài ứng dụng lạ, hoặc chuyển tiền làm “nhiệm vụ”.'
  ],
  caution:'Lời hứa miệng chưa phải nhận việc. Chờ thư mời ghi rõ lương và ngày bắt đầu.',
  sources:[PAPERS_SOURCES.labour]},

 {id:'onboarding',title:'Nhận việc mới',note:'Thử việc · hợp đồng · bảo hiểm',group:'Công việc',
  keywords:'thử việc hợp đồng lao động bhxh bảo hiểm xã hội giữ bằng gốc đặt cọc người phụ thuộc',
  brief:[{value:'Lương thử việc ít nhất 85%'}],
  scope:'Từ lúc được nhận đến hết tháng làm đầu tiên.',
  facts:[
   {label:'Thử việc',value:'Tối đa 60 ngày với việc cần bằng cao đẳng trở lên; 30 ngày với trung cấp, nhân viên nghiệp vụ; 6 ngày làm việc với việc khác.'},
   {label:'Lương',value:'Thử việc được ít nhất 85% lương chính thức của công việc đó.'},
   {label:'Hợp đồng',value:'Làm từ 1 tháng trở lên phải có hợp đồng giấy hoặc điện tử, mỗi bên giữ một bản.'}
  ],
  items:[
   {id:'hr',title:'Xin danh sách giấy cần nộp',note:'Hỏi rõ nộp bản sao hay mang bản chính để đối chiếu, nộp cho ai, hạn nào.'},
   {id:'records',title:'Gom giấy hay được hỏi',note:'Bản sao căn cước, bằng cấp, ảnh thẻ, số tài khoản nhận lương, giấy khám sức khoẻ nếu có yêu cầu.'},
   {id:'contract',title:'Đọc hợp đồng trước khi ký',note:'Chức danh, nơi làm, lương và ngày trả, giờ làm, thử việc, bảo hiểm, cách chấm dứt. Chưa rõ thì hỏi, đừng ký ngay.'},
   {id:'copy',title:'Giữ một bản hợp đồng đã ký',note:'Cất cùng phụ lục và thư mời, ghi nơi cất vào Tủ giấy tờ.'},
   {id:'insurance',title:'Sau tháng đầu, kiểm tra bảo hiểm',note:'Mở VssID hoặc VNeID xem tháng đó công ty đã đóng chưa.'},
   {id:'dependants',title:'Đăng ký người phụ thuộc',note:'Hỏi kế toán để được giảm trừ khi tính thuế thu nhập.',when:'Bạn đang nuôi con nhỏ hoặc cha mẹ'}
  ],
  stuck:[
   'Đòi giữ bằng gốc, căn cước hay tiền cọc, kể cả lúc thử việc: luật cấm. Mức phạt 20–25 triệu đồng, công ty bị gấp đôi.',
   'Thử việc thấy không hợp: được nghỉ, không phải báo trước, không phải đền.',
   'Hợp đồng dưới 1 tháng thì không có thử việc.'
  ],
  caution:'Không ký giấy còn để trống số tiền, ngày hoặc thời hạn.',
  sources:[PAPERS_SOURCES.probation,PAPERS_SOURCES.labour]},

 {id:'rental',title:'Thuê nhà, thuê phòng',note:'Cọc · hợp đồng · nhận phòng',group:'Nhà ở',
  keywords:'trọ tiền cọc đặt cọc hợp đồng thuê chủ nhà bàn giao điện nước hồ sơ thuê nhà',
  brief:[{value:'Biết rõ chủ nhà rồi mới chuyển tiền'}],
  scope:'Từ lúc chọn được phòng đến ngày dọn vào.',
  facts:[
   {label:'Hợp đồng',value:'Phải bằng văn bản, không bắt buộc công chứng.'},
   {label:'Tiền cọc',value:'Chủ đổi ý: trả lại cọc và đền thêm bằng số cọc. Bạn đổi ý: mất cọc. Trừ khi hai bên thoả thuận khác.'},
   {label:'Dọn đi sớm',value:'Xem hợp đồng cho phép khi nào. Luật đòi báo trước ít nhất 30 ngày, trừ khi hợp đồng ghi khác.'},
   {label:'Tiền điện',value:'Chủ trọ chỉ được thu đúng số tiền trên hoá đơn điện lực; cứ 4 người thuê tính là một hộ.'}
  ],
  items:[
   {id:'parties',title:'Biết chắc ai là chủ',note:'Xem căn cước và giấy nhà đất, hoặc giấy uỷ quyền. Người đang thuê chỉ được cho thuê lại khi chủ nhà đồng ý.'},
   {id:'contract',title:'Đọc hết hợp đồng',note:'Tiền thuê và ngày trả, giá điện nước, phí khác, thời hạn, ai sửa gì, báo trước bao lâu, khi nào được tăng giá.'},
   {id:'deposit',title:'Lấy giấy nhận cọc',note:'Số tiền, ngày, địa chỉ phòng, tên hai bên, khi nào trả lại. Chuyển khoản thì ghi “đặt cọc phòng…”.'},
   {id:'handover',title:'Chụp ảnh lúc nhận phòng',note:'Tường, sàn, thiết bị, số công tơ điện nước. Gửi ngay cho chủ nhà để có ngày giờ.'},
   {id:'residence',title:'Hỏi về đăng ký tạm trú',note:'Cần chủ nhà xác nhận đồng ý; hỏi trước khi ký.'}
  ],
  stuck:[
   'Giục cọc giữ chỗ khi chưa được xem phòng, giá rẻ bất thường: dừng lại.',
   'Chủ trọ thu tiền điện cao hơn quy định: bị phạt 20–30 triệu đồng và phải trả lại phần thu thừa. Báo điện lực hoặc UBND xã, phường.'
  ],
  caution:'Chưa rõ chủ nhà là ai thì chưa chuyển tiền.',
  sources:[PAPERS_SOURCES.housing,PAPERS_SOURCES.deposit,PAPERS_SOURCES.tenantPower]},

 {id:'diploma-copy',title:'Bản sao văn bằng, chứng chỉ',note:'Xin từ sổ gốc khi mất bản chính',group:'Học tập',formId:'diploma-copy',
  keywords:'bằng tốt nghiệp thpt bằng đại học mất bằng sổ gốc',
  brief:[{value:'Lấy trong ngày · nộp online được'}],
  scope:'Khi bạn mất bằng, hoặc nơi nhận cần bản sao do chính nơi cấp in ra.',
  facts:[
   {label:'Nơi làm',value:'Nơi giữ sổ gốc: thường là Sở Giáo dục và Đào tạo với bằng THPT, trường đã cấp với bằng cao đẳng, đại học.'},
   {label:'Online',value:'Cổng Dịch vụ công quốc gia, tìm “Cấp bản sao văn bằng, chứng chỉ từ sổ gốc”. Gửi bưu điện cũng được.'},
   {label:'Thời gian',value:'Trong ngày; nộp sau 15 giờ thì ngày làm việc hôm sau. Nhiều bản có thể thêm 2 ngày làm việc.'},
   {label:'Lệ phí',value:'Mỗi tỉnh, thành phố tự quy định, có nơi không thu.'}
  ],
  free:freeOnline('Nộp online được miễn nếu VNeID đã có văn bằng và đủ 5 thông tin.'),
  items:[
   {id:'digital',title:'Xem bằng đã có trên VNeID chưa',note:'Thông tin hiện trên VNeID dùng thay được bản sao từ sổ gốc.'},
   {id:'issuer',title:'Gọi hỏi đúng nơi giữ sổ gốc',note:'Trường đổi tên hay sáp nhập thì sổ có thể đã chuyển.'},
   {id:'record',title:'Chép thông tin trên bằng',note:'Họ tên, ngày sinh, năm tốt nghiệp, số hiệu, số vào sổ. Nhớ được mục nào ghi mục đó.'},
   {id:'template',title:'Điền phiếu đề nghị',note:'Mẫu theo Thông tư 10/2026. Mở nút Điền mẫu đi kèm để chuẩn bị nội dung.'},
   {id:'delivery',title:'Chọn số bản và cách nhận',note:'Đến nhận thì mang căn cước. Nhận qua bưu điện thì tự trả phí gửi.'},
   {id:'authorization',title:'Giấy uỷ quyền hoặc giấy chứng minh quan hệ',note:'Người làm hộ mang theo cùng căn cước của họ.',when:'Bạn nhờ người khác làm hộ'}
  ],
  stuck:[
   'Bằng tốt nghiệp chỉ cấp một lần. Mất bản chính thì dùng bản sao từ sổ gốc.',
   'Còn bản chính: chứng thực ở UBND xã, phường nhanh hơn, 2.000đ/trang.'
  ],
  caution:'Không mua “bằng gốc làm lại” trên mạng: đó là bằng giả.',
  sources:[PAPERS_SOURCES.diploma,PAPERS_SOURCES.diplomaRules]},

 {id:'leave',title:'Xin nghỉ phép',note:'Phép năm · việc riêng · không lương',group:'Công việc',formId:'leave',
  keywords:'nghỉ phép năm nghỉ việc riêng kết hôn tang nghỉ không lương đơn xin nghỉ',
  brief:[{value:'12 ngày phép mỗi năm'}],
  scope:'Dành cho người làm việc theo hợp đồng lao động.',
  facts:[
   {label:'Phép năm',value:'Làm đủ 12 tháng: 12 ngày, cứ đủ 5 năm thêm 1 ngày. Chưa đủ 12 tháng thì tính theo số tháng đã làm.'},
   {label:'Có lương',value:'Bạn kết hôn: 3 ngày. Con kết hôn: 1 ngày. Cha mẹ hai bên, vợ chồng, con mất: 3 ngày.'},
   {label:'Không lương',value:'1 ngày khi ông bà, anh chị em ruột mất, hoặc cha mẹ, anh chị em ruột kết hôn. Cần thêm thì thoả thuận với công ty.'}
  ],
  items:[
   {id:'rule',title:'Xem nội quy: báo trước mấy ngày',note:'Mỗi công ty quy định khác nhau. Có mẫu đơn riêng thì dùng mẫu đó.'},
   {id:'days',title:'Đếm ngày phép còn lại',note:'Chỉ tính ngày làm việc. Ngày lễ, ngày nghỉ hằng tuần nằm giữa kỳ nghỉ không trừ vào phép.'},
   {id:'handover',title:'Bàn giao việc đang dở',note:'Ghi việc, người nhận, hạn và chỗ để tài liệu.'},
   {id:'reply',title:'Chờ đồng ý rồi mới đặt vé',note:'Lưu email hoặc tin nhắn trả lời. Gửi đơn chưa phải là được nghỉ.'}
  ],
  stuck:[
   'Nghỉ việc mà còn phép: công ty phải trả tiền cho những ngày chưa nghỉ.',
   'Bị ốm thì không cần dùng phép năm: xin giấy nghỉ việc hưởng BHXH ở nơi khám.',
   'Muốn chia nhỏ hoặc dồn phép: thoả thuận được, gộp tối đa 3 năm một lần.'
  ],
  caution:'Công chức, viên chức và người làm việc nặng nhọc có số ngày khác.',
  sources:[PAPERS_SOURCES.labour]},

 {id:'file-handover',title:'Giao nhận hồ sơ',note:'Khi đưa giấy tờ cho người khác giữ',group:'Công việc',formId:'file-handover',
  keywords:'biên bản bàn giao giấy tờ phiếu nhận bản chính',
  brief:[{value:'Tên giấy, số bản, ai đang giữ'}],
  scope:'Khi bạn nộp hoặc nhận giấy tờ quan trọng ở công ty, trường, trung tâm, chủ nhà.',
  facts:[],
  items:[
   {id:'list',title:'Liệt kê từng tờ',note:'Tên giấy, bản chính hay bản sao, số bản.'},
   {id:'purpose',title:'Ghi lý do và người nhận',note:'Họ tên, bộ phận, số điện thoại làm việc.'},
   {id:'return',title:'Hẹn ngày trả',note:'Nhất là với bản chính. Còn thiếu giấy gì thì ghi luôn.'},
   {id:'copy',title:'Hai bên cùng ký, mỗi bên một bản',note:'Chụp lại phiếu đã ký.'}
  ],
  stuck:[
   'Nơi nhận không viết phiếu: nhắn tin hoặc email liệt kê giấy đã giao và nhờ họ trả lời xác nhận.',
   'Nộp cho cơ quan nhà nước: lấy giấy tiếp nhận và hẹn trả của họ, phiếu tự viết không thay được.'
  ],
  caution:'Chỉ đưa bản chính khi bắt buộc. Riêng công ty thì không được giữ bản chính căn cước, bằng cấp của bạn.',
  sources:[PAPERS_SOURCES.probation]}
];
export const paperTemplate=(id:string)=>PAPER_TEMPLATES.find(t=>t.id===id)!;

export type PaperGuide={id:string;title:string;note:string;tag:string;steps:string[];until?:string;sources?:PaperSource[]};
export const PAPER_GUIDES:PaperGuide[]=[
 {id:'vneid-free',title:'Làm online để được miễn lệ phí',note:'Đến hết 28/2/2027, khi VNeID có đủ 5 thông tin.',tag:'Lệ phí',until:FREE_UNTIL,steps:[
  'Cần tài khoản VNeID mức 2 và nộp hồ sơ online. Nộp tại quầy thì vẫn đóng lệ phí.',
  '5 thông tin cần có: giấy khai sinh; tài khoản ngân hàng hoặc ví điện tử; tài khoản an sinh xã hội; số điện thoại; sổ sức khoẻ điện tử.',
  'Mở VNeID → Ví giấy tờ → Tích hợp thông tin, thêm mục còn thiếu rồi mới nộp hồ sơ.',
  'Đủ 5 thông tin là được miễn: đổi, làm lại căn cước; đăng ký tạm trú; bản sao trích lục khai sinh, kết hôn.',
  'Bằng lái, hộ chiếu, lý lịch tư pháp, bản sao văn bằng: chính giấy đó cũng phải có sẵn trên VNeID mới được miễn.',
  'Không miễn tiền gửi bưu điện.'],
  sources:[PAPERS_SOURCES.identityFees,PAPERS_SOURCES.free]},
 {id:'expiry',title:'Hạn của những giấy hay dùng',note:'Căn cước, bằng lái, hộ chiếu, tạm trú.',tag:'Lịch hạn',steps:[
  'Căn cước: đổi khi đủ 14, 25, 40 và 60 tuổi. Thẻ làm trong 2 năm trước mốc nào thì dùng đến mốc sau.',
  'Bằng lái: A1, A, B1 không thời hạn; ô tô hạng B, C1 có hạn 10 năm.',
  'Hộ chiếu: 10 năm. Nhiều nước đòi còn hạn ít nhất 6 tháng.',
  'Tạm trú: tối đa 2 năm, gia hạn trong 15 ngày trước khi hết.',
  'Ghi đúng ngày in trên giấy vào Lịch hạn, bắt đầu làm trước đó 30 ngày. Lịch này không tự nhắc khi app đóng, nên đặt thêm lời nhắc trong Lịch nhỏ.'],
  sources:[PAPERS_SOURCES.identityFees,PAPERS_SOURCES.residence]},
 {id:'lost',title:'Mất giấy tờ: làm gì trước',note:'Khoá thẻ và SIM trước, giấy tờ sau.',tag:'Thất lạc',steps:[
  'Mất cả ví: gọi ngân hàng khoá thẻ, nhà mạng khoá SIM trước. Giấy tờ làm lại sau.',
  'Căn cước: làm lại trọn trên VNeID, tối đa 5 ngày làm việc. Trong lúc chờ, dùng căn cước điện tử.',
  'Bằng lái: nộp online, bản điện tử có sau 1 ngày làm việc.',
  'Hộ chiếu: báo mất ngay, rồi mới làm quyển mới.',
  'Giấy khai sinh, bằng tốt nghiệp: xin bản sao từ sổ gốc.',
  'Không đăng ảnh giấy tờ lên mạng nhờ tìm. Mở Sự Cố → Mất giấy tờ để làm từng bước.'],
  sources:[PAPERS_SOURCES.identity,PAPERS_SOURCES.licence]},
 {id:'copy-types',title:'Photo, chứng thực, trích lục khác gì nhau',note:'Mang đúng loại bản để khỏi đi lại.',tag:'Bản sao',steps:[
  'Bản photo: chụp lại, chưa ai xác nhận. Thường phải đưa kèm bản chính để đối chiếu.',
  'Bản sao chứng thực: UBND xã, phường hoặc văn phòng công chứng đóng dấu xác nhận đúng bản chính. 2.000đ/trang, lấy trong ngày.',
  'Bản sao từ sổ gốc (trích lục khai sinh, bản sao bằng tốt nghiệp): nơi đã cấp in ra từ sổ của họ. Mất bản chính vẫn xin được.',
  'Bản điện tử trên VNeID: xuất trình ngay trong ứng dụng. Ảnh chụp màn hình không thay được.',
  'Hỏi nơi nhận cần loại nào, mấy bản, và có nhận bản làm từ vài tháng trước không.'],
  sources:[PAPERS_SOURCES.copies]},
 {id:'minimal',title:'Giữ giấy tờ khỏi lộ',note:'Gửi ảnh căn cước thế nào cho an toàn.',tag:'Riêng tư',steps:[
  'Trong app chỉ ghi tên giấy, nơi cất và ngày hết hạn. Không ghi số căn cước, số hộ chiếu.',
  'Phải gửi ảnh căn cước: hỏi rõ ai nhận, để làm gì, rồi viết lên ảnh “Chỉ dùng cho…, ngày…”. Nơi nhận không lấy ảnh có chữ thì mang thẻ đến đối chiếu.',
  'Gửi xong thì xoá ảnh trong máy, cả trong thùng rác.',
  'Cơ quan nhà nước, ngân hàng không hỏi mã OTP hay mật khẩu VNeID. Có người hỏi là lừa đảo.',
  'Bản nháp Mẫu điền chỉ nằm trên máy này và không lưu số định danh. Xoá dữ liệu trình duyệt là mất bản nháp.']},
 {id:'before',title:'Năm phút trước khi đi nộp hồ sơ',note:'Đỡ một chuyến về lấy thêm giấy.',tag:'Chuẩn bị',steps:[
  'Gõ tên thủ tục trên dichvucong.gov.vn, đọc ba mục: thành phần hồ sơ, lệ phí, nơi nộp.',
  'Xem có nộp online được không: đỡ đi lại, có loại còn rẻ hơn nộp trực tiếp.',
  'Mang bản chính kèm một bản photo của từng giấy, cả căn cước.',
  'Đến trước 15 giờ: bản sao chứng thực, trích lục lấy được ngay trong ngày.',
  'Đóng tiền thì lấy biên lai.'],
  sources:[PAPERS_SOURCES.portal]},
 {id:'after',title:'Nộp xong: theo dõi ở đâu, trễ thì làm gì',note:'Mã hồ sơ là thứ cần giữ nhất.',tag:'Theo dõi',steps:[
  'Chụp lại giấy tiếp nhận có mã hồ sơ và ngày hẹn.',
  'Tra mã trên dichvucong.gov.vn, hoặc xem thông báo trong VNeID.',
  'Bị yêu cầu bổ sung: hỏi rõ thiếu giấy gì, nộp ở đâu, hạn nào, và nhờ họ ghi ra một lần cho đủ.',
  'Quá ngày hẹn: gọi nơi nộp, đọc mã hồ sơ. Vẫn không rõ thì gửi phản ánh trên Cổng Dịch vụ công quốc gia.',
  'Ghi ngày hẹn vào Phiếu theo dõi của giấy đó trong mục Hồ sơ.'],
  sources:[PAPERS_SOURCES.portal]},
 {id:'digital',title:'Vào đúng trang, tránh trang giả',note:'Tự gõ địa chỉ, không bấm link lạ.',tag:'An toàn',steps:[
  'Cổng Dịch vụ công quốc gia: dichvucong.gov.vn. Công an: dichvucong.bocongan.gov.vn.',
  'VNeID, VssID: chỉ cài từ App Store hoặc Google Play, không cài tệp người khác gửi.',
  'Không bấm link trong tin nhắn “hồ sơ lỗi”, “tài khoản sắp bị khoá”.',
  'Lệ phí chỉ đóng trong cổng hoặc tại quầy và có biên lai. Không chuyển khoản cho cá nhân.',
  'App này không nộp hồ sơ, không kết nối VNeID và không thu lệ phí.']},
 {id:'school',title:'Cất hồ sơ học tập cho dễ tìm',note:'Bằng, học bạ, bảng điểm, chứng chỉ.',tag:'Đi học',steps:[
  'Một bìa cho bằng, học bạ, chứng chỉ; một bìa cho giấy của trường đang học.',
  'Scan mỗi giấy một tệp PDF, tên kiểu “Bang-THPT-2024”. Không để số căn cước trong tên tệp.',
  'Trước mùa nhập học, xin việc: làm sẵn 2 bản sao chứng thực của bằng và học bạ.',
  'Cần bảng điểm: xin ở phòng đào tạo; app có mẫu đề nghị để điền.']},
 {id:'diploma-rules',title:'Mất bằng tốt nghiệp thì làm gì',note:'Dùng bản sao từ sổ gốc, lấy trong ngày.',tag:'Đi học',steps:[
  'Bằng tốt nghiệp chỉ cấp một lần, không có bản chính thứ hai.',
  'Xin bản sao từ sổ gốc ở nơi đã cấp bằng, trực tiếp, qua bưu điện hoặc online.',
  'Thông tin bằng hiện trên VNeID dùng thay được bản sao từ sổ gốc.',
  'Bằng in sai do lỗi nơi cấp: xin cấp lại, họ phải trả lời trong 3 ngày làm việc.'],
  sources:[PAPERS_SOURCES.diploma,PAPERS_SOURCES.diplomaRules]},
 {id:'work',title:'Giấy tờ đi làm cần giữ',note:'Từ thư mời đến lúc nghỉ việc.',tag:'Đi làm',steps:[
  'Giữ thư mời, hợp đồng, phụ lục, phiếu lương từng tháng. Đây là bằng chứng khi lương hoặc bảo hiểm sai.',
  'Không để công ty giữ bản chính căn cước, bằng cấp: luật cấm.',
  'Vài tháng một lần, mở VssID xem công ty có đóng bảo hiểm đủ không.',
  'Khi nghỉ việc, lấy quyết định nghỉ việc. Công ty phải trả đủ tiền trong 14 ngày làm việc và xác nhận thời gian đóng BHXH.'],
  sources:[PAPERS_SOURCES.probation,PAPERS_SOURCES.labour]},
 {id:'rent',title:'Giấy tờ phòng trọ cần giữ',note:'Giữ đến khi nhận lại đủ tiền cọc.',tag:'Ở riêng',steps:[
  'Hợp đồng và phụ lục, giấy nhận cọc, biên lai tiền phòng từng tháng.',
  'Ảnh lúc nhận phòng và số công tơ điện nước đầu kỳ.',
  'Tin nhắn thoả thuận tăng giá, sửa chữa, báo trả phòng: chụp lại, đừng xoá.',
  'Trả phòng xong, giữ cả bộ đến khi nhận đủ tiền cọc.']},
 {id:'ct01-address',title:'Điền tờ khai tạm trú CT01',note:'Địa chỉ mới, nội dung đề nghị, chủ nhà ký.',tag:'Cư trú',steps:[
  'Xã, phường, tỉnh đã sáp nhập: ghi địa chỉ mới, rồi ghi thêm địa chỉ cũ in trên hợp đồng.',
  'Mục “Nội dung đề nghị” viết rõ việc cần làm, ví dụ “Đăng ký tạm trú tại số nhà…, phường…, đến ngày…”.',
  'Chủ nhà đồng ý bằng một trong ba cách: ký vào tờ khai, xác nhận trên VNeID, hoặc viết giấy riêng.',
  'Dùng mẫu theo Thông tư 116/2026, áp dụng từ 1/7/2026. Mẫu tải từ trước có thể đã cũ.'],
  sources:[PAPERS_SOURCES.residence,PAPERS_SOURCES.ct01]},
 {id:'civil-record',title:'Xin trích lục hay đăng ký lại?',note:'Mất giấy khai sinh thường chỉ cần xin bản sao.',tag:'Hộ tịch',steps:[
  'Mất giấy khai sinh nhưng đã từng đăng ký: chỉ cần xin bản sao trích lục.',
  'Đăng ký lại chỉ khi cả bản chính và sổ gốc đều không còn.',
  'Không nhớ nơi đăng ký: hỏi người nhà gia đình ở đâu lúc bạn sinh; giấy tờ cũ thường ghi tên xã, phường.',
  'Xin một lần 2–3 bản để dùng cho nhập học, xin việc.'],
  sources:[PAPERS_SOURCES.civil]},
 {id:'fillable',title:'Chọn đúng mẫu để điền',note:'Mẫu nhà nước và mẫu tự soạn khác nhau.',tag:'Biểu mẫu',steps:[
  '“Theo mẫu gốc”: các mục giống biểu mẫu nhà nước, gồm tờ khai cư trú CT01 và trích lục hộ tịch.',
  '“Mẫu tự soạn”: đơn nghỉ phép, biên bản bàn giao, giấy nhận tiền… Nơi nhận có mẫu riêng thì dùng mẫu của họ.',
  'Dấu * là mục nên điền. Mục để trống vẫn in được, có chỗ viết tay.',
  'Số căn cước và mục riêng tư phải nhập lại mỗi lần mở.']},
 {id:'signature',title:'Ký khi nào, không ký khi nào',note:'Đọc hết, điền đủ rồi mới ký.',tag:'Biểu mẫu',steps:[
  'Ký sau khi đã đọc hết và điền đủ. Gạch chéo ô trống trước khi ký.',
  'Giấy nhận tiền: chỉ ký khi đã cầm tiền hoặc tiền đã vào tài khoản.',
  'Không ký thay chủ nhà, cha mẹ hay người khác.',
  'Ảnh chụp chữ ký không phải chữ ký số. Hồ sơ online xác nhận bằng VNeID hoặc chữ ký số.']},
 {id:'export',title:'In hoặc lưu bản đã điền',note:'Xem bản A4, rồi in hoặc lưu PDF.',tag:'Biểu mẫu',steps:[
  'Bấm “Xem bản A4”, soát tên, ngày, số tiền và mục còn trống.',
  'Bấm “In / lưu PDF”, chọn máy in hoặc lưu thành tệp PDF.',
  'Máy không mở được bảng In: bấm “Tải bản HTML”, mở bằng trình duyệt rồi in.',
  'Bản tải có cả số căn cước bạn vừa nhập. Dùng xong thì xoá.']}
];
