/**
 * Thời gian ước tính và đồ cần chuẩn bị cho từng tình huống Sự Cố.
 * `now`: việc làm được ngay trong hôm nay; `then`: phần phải chờ hoặc theo dõi tiếp.
 * Không ghi thời hạn xử lý của cơ quan, ngân hàng hay cửa hàng: những mốc đó phải hỏi chính nơi nhận.
 */
export type IncidentCasePrep = {estimate: {now: string; then?: string}; need: string[]};

export const INCIDENT_CASE_PREP: Record<string, Record<string, IncidentCasePrep>> = {
  scam: {
    'money-sent': {estimate: {now: '15 phút hôm nay', then: 'theo dõi đến khi tiền về tài khoản'}, need: ['Biên nhận giao dịch: mã, số tiền, giờ', 'Số tài khoản và ngân hàng nhận', 'Số tổng đài ngân hàng của bạn', 'Chỗ ghi mã tra soát và ngày hẹn trả lời']},
    credentials: {estimate: {now: '20 phút hôm nay', then: 'theo dõi đến khi khoản thừa được hoàn'}, need: ['Biên nhận giao dịch', 'Mã đơn hàng và tên nơi bán', 'Lịch sử tài khoản ngày bị trừ', 'Tổng đài ngân hàng hoặc mục hỗ trợ của ví']},
    suspicious: {estimate: {now: '10 phút gọi khóa tài khoản', then: 'trình báo Công an trong ngày'}, need: ['Một máy khác để gọi ngân hàng', 'Ảnh chụp tin nhắn, số gọi đến, đường link', 'Số tài khoản đã nhận tiền và biên nhận', 'Căn cước khi đến Công an']},
  },
  key: {
    inside: {estimate: {now: '30–60 phút'}, need: ['Số điện thoại chủ trọ hoặc quản lý', 'Ảnh hợp đồng thuê hoặc giấy tờ cho thấy bạn ở phòng này', 'Tiền hoặc ví điện tử nếu phải trả thợ', 'Điện thoại còn pin']},
    missing: {estimate: {now: '1–2 giờ', then: 'chìa xe, thẻ từ mới có thể phải chờ thêm'}, need: ['Danh sách chìa, thẻ có trong chùm', 'Số chủ trọ, quản lý tòa nhà', 'Giấy đăng ký xe nếu phải làm chìa xe', 'Tiền làm chìa, thay lõi khóa']},
    locksmith: {estimate: {now: '10–20 phút để chốt giá'}, need: ['Tin nhắn báo giá ban đầu', 'Ảnh ổ khóa trước khi làm', 'Số chủ trọ nếu là phòng thuê', 'Chỗ ghi tổng giá mới']},
  },
  money: {
    bridge: {estimate: {now: '20 phút hôm nay', then: 'tính lại sau 3 ngày nếu tiền chưa về'}, need: ['Số tiền đang có: tiền mặt và tài khoản', 'Các khoản phải chi trong 3 ngày tới', 'Liên hệ người trả lương, tiền công', 'Hợp đồng hoặc tin nhắn ghi ngày trả']},
    food: {estimate: {now: '15 phút'}, need: ['Số tiền cần và cần trước lúc nào', 'Một người tin cậy để nhắn', 'Số phòng công tác sinh viên hoặc phòng nhân sự', 'Chỗ ghi khoản đã nhận']},
    bills: {estimate: {now: '30 phút', then: 'trả theo lịch đã được đồng ý'}, need: ['Danh sách khoản đến hạn: số tiền, hạn, phí trễ', 'Số tiền đang có', 'Liên hệ từng bên thu tiền', 'Hợp đồng hoặc hóa đơn có ghi hạn']},
  },
  overload: {
    'right-now': {estimate: {now: '15 phút'}, need: ['Phần việc đã xong', 'Điều còn thiếu: thông tin hay quyết định nào', 'Người quyết định và cách nhắn họ', 'Hạn hiện tại']},
    'too-many': {estimate: {now: '20–30 phút'}, need: ['Tối đa 3 việc đang trùng hạn', 'Số giờ mỗi việc còn cần', 'Số giờ bạn thật sự có', 'Người có quyền sắp xếp lại']},
    lasting: {estimate: {now: '20 phút', then: 'thử cách mới trong 1 tuần rồi xem lại'}, need: ['Một lần quá tải gần nhất làm ví dụ', 'Người cần cùng bàn: người ở chung, quản lý', 'Lịch để hẹn ngày xem lại', 'Chỗ ghi điều đã thống nhất']},
  },
  power: {
    gas: {estimate: {now: '20 phút hôm nay', then: 'chờ lịch thợ chủ trọ hẹn'}, need: ['Ảnh, video đồ hỏng', 'Hợp đồng hoặc biên bản nhận phòng', 'Số chủ trọ', 'Chỗ giữ phiếu sửa, biên nhận']},
    electric: {estimate: {now: '15 phút', then: 'chờ đến khi có điện lại'}, need: ['Mã khách hàng trên hóa đơn điện hoặc địa chỉ', 'Ứng dụng EVN CSKH hoặc tổng đài 1558', 'Pin dự phòng, đèn pin', 'Số chủ trọ']},
    water: {estimate: {now: '20 phút', then: 'đọc lại đồng hồ sau khi sửa'}, need: ['Điện thoại để chụp chỉ số đồng hồ', 'Hóa đơn nước các kỳ trước', 'Số chủ trọ', 'Đơn giá nước trong hợp đồng']},
  },
  late: {
    'not-left': {estimate: {now: '5–10 phút'}, need: ['Giờ hẹn và mã hẹn', 'Số điện thoại quầy hoặc người hẹn', 'Bản đồ để tính giờ đến', 'Giấy tờ cần mang cho buổi hẹn']},
    'on-way': {estimate: {now: '20–40 phút', then: 'tiền hoàn (nếu có) về theo hẹn của nơi bán'}, need: ['Mã đặt chỗ và loại vé', 'Nơi mua vé: hãng, đại lý hay ứng dụng', 'Tổng đài hãng hoặc nơi bán', 'Giấy tờ tùy thân đi đường']},
    missed: {estimate: {now: '15–30 phút'}, need: ['Phần đã xong, đặt tên tệp rõ ràng', 'Danh sách phần còn thiếu', 'Quy định nộp muộn của nơi nhận, nếu có', 'Giờ bạn chắc gửi được phần còn lại']},
  },
  phone: {
    iphone: {estimate: {now: '30 phút làm ngay', then: 'rồi đến cửa hàng nhà mạng làm lại SIM'}, need: ['Một máy khác hoặc máy tính', 'Apple ID và mật khẩu', 'Tổng đài nhà mạng và các ngân hàng', 'Căn cước để làm lại SIM']},
    android: {estimate: {now: '30 phút làm ngay', then: 'rồi đến cửa hàng nhà mạng làm lại SIM'}, need: ['Một máy khác hoặc máy tính', 'Tài khoản Google và mật khẩu', 'Tổng đài nhà mạng và các ngân hàng', 'Căn cước để làm lại SIM']},
    unavailable: {estimate: {now: '15 phút gọi tổng đài', then: 'rồi đến cửa hàng nhà mạng'}, need: ['Một máy khác để gọi tổng đài', 'Căn cước của người đứng tên SIM', 'Người đứng tên SIM đi cùng, nếu SIM không chính chủ', 'Danh sách dịch vụ đang gửi mã OTP về số này']},
  },
  'lost-documents': {
    identity: {estimate: {now: '15 phút trên VNeID', then: 'chờ nhận thẻ theo cách đã chọn'}, need: ['VNeID mức 2 trên điện thoại', 'Tài khoản hoặc ví để nộp lệ phí', 'Địa chỉ nhận thẻ nếu gửi bưu điện']},
    licence: {estimate: {now: '20–30 phút mỗi hồ sơ', then: 'chờ nhận giấy theo cách đã chọn'}, need: ['VNeID để đăng nhập Cổng dịch vụ công', 'Hạng bằng hoặc biển số xe', 'Tài khoản để nộp lệ phí', 'Địa chỉ nhận giấy']},
    other: {estimate: {now: '20 phút hỏi nơi nhận', then: 'thời gian cấp lại tùy nơi cấp'}, need: ['Tên giấy bị mất và nơi đã cấp', 'Bản sao, ảnh chụp còn giữ', 'Hạn nộp hồ sơ', 'Liên hệ nơi nhận hồ sơ']},
  },
  vehicle: {
    bike: {estimate: {now: '10 phút để chốt giá', then: 'thời gian sửa tùy tiệm'}, need: ['Mô tả lỗi: bị gì, từ khi nào', 'Phiếu sửa lần gần nhất', 'Chỗ ghi giá đã chốt', 'Tiền hoặc ví để trả']},
    car: {estimate: {now: '15–20 phút gọi xe chở'}, need: ['Định vị chỗ xe đang đứng', 'Tên và địa chỉ tiệm muốn đến', 'Chìa xe, giấy đăng ký xe', 'Điện thoại để chụp quanh xe']},
    service: {estimate: {now: '30 phút quay lại tiệm'}, need: ['Phiếu sửa cũ: ngày, việc đã làm, tiền đã trả', 'Video hoặc ghi âm lỗi lặp lại', 'Giấy hoặc tin nhắn bảo hành', 'Số điện thoại tiệm']},
  },
  rent: {
    'before-due': {estimate: {now: '20 phút', then: 'trả nốt vào ngày đã hẹn'}, need: ['Hợp đồng thuê có ghi hạn trả', 'Hóa đơn tháng này: phòng, điện, nước, phí khác', 'Số tiền đang có', 'Ngày bạn chắc có tiền trả nốt']},
    overdue: {estimate: {now: '30 phút', then: 'theo dõi đến khi tiền cọc về'}, need: ['Hợp đồng và biên nhận cọc', 'Ảnh phòng lúc nhận và lúc trả', 'Số tài khoản nhận tiền hoàn', 'Danh sách khoản bị trừ']},
    'bill-error': {estimate: {now: '20–30 phút'}, need: ['Ảnh đồng hồ điện, nước có ngày', 'Hóa đơn chủ trọ gửi: chỉ số, đơn giá', 'Hợp đồng thuê', 'Số người đang ở trong phòng']},
  },
  'fire-flood': {
    fire: {estimate: {now: '10 phút mỗi lần hỏi', then: 'chỉ vào lại khi người phụ trách cho phép'}, need: ['Số chủ nhà, quản lý', 'Danh sách đồ cần nhất: giấy tờ, thuốc, sạc, quần áo', 'Túi đựng đồ mang ra', 'Chỗ ở tạm nếu chưa vào được']},
    flood: {estimate: {now: '1–2 giờ chụp và phân loại'}, need: ['Điện thoại để chụp từng món', 'Hóa đơn mua đồ, nếu còn', 'Số chủ nhà; giấy bảo hiểm, bảo hành nếu có', 'Găng tay, ủng khi dọn']},
    after: {estimate: {now: '30 phút bàn với chủ nhà', then: 'ở tạm đến khi sửa xong'}, need: ['Số chủ nhà', 'Hợp đồng thuê: tiền phòng, ngày trả', 'Chỗ ở tạm dự kiến', 'Chỗ ghi ngày sửa xong và khoản đã thống nhất']},
  },
  'sick-alone': {
    mild: {estimate: {now: '20 phút chuẩn bị', then: 'buổi khám thường mất nửa buổi trở lên'}, need: ['Căn cước gắn chip hoặc VNeID mức 2', 'Đơn thuốc, kết quả khám cũ', 'Ghi chú triệu chứng, thuốc đang dùng, dị ứng', 'Điện thoại sạc đầy, ít tiền mặt']},
    worse: {estimate: {now: '15–30 phút tại quầy'}, need: ['Thẻ căn cước gắn chip', 'VNeID hoặc VssID đã đăng nhập', 'Tổng đài BHXH 1900 9068', 'Chỗ giữ hóa đơn, chứng từ']},
    alone: {estimate: {now: '10 phút ghi lại'}, need: ['Tên xét nghiệm và ngày có kết quả', 'Ngày giờ hẹn khám tiếp', 'Giấy tờ phải mang buổi sau', 'Người đón nếu có thủ thuật gây mê, an thần']},
  },
};
