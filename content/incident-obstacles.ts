import type {IncidentObstacle} from '../lib/incident-playbook-types';

// Options to ask for a concrete answer when the current step is stuck.
const stuck=(id:string,stage:0|1|2,title:string,actions:[string,string],ask:string,expect:string):IncidentObstacle=>({id,stage,title,actions,next:actions.join(' '),ask,expect});
export const INCIDENT_OBSTACLES:Record<string,Record<string,[IncidentObstacle,IncidentObstacle]>>={
 "scam":{
  "money-sent":[
   stuck("no-reference",1,"Đã gọi mà chưa có mã tra soát?",["Hỏi thẳng: “Ngân hàng đã tạo yêu cầu tra soát cho tôi chưa, mã là gì?”", "Nếu chưa, hỏi còn thiếu giấy gì và nộp ở ứng dụng hay ở quầy."],"Tôi đã gọi lúc [giờ] về khoản chuyển nhầm [mã giao dịch]. Ngân hàng đã tạo yêu cầu tra soát chưa, mã là gì? Nếu chưa, tôi cần bổ sung gì?","Mã tra soát, hoặc danh sách giấy cần bổ sung."),
   stuck("recall-not-refund",2,"Quá ngày hẹn mà tiền chưa về?",["Gọi lại kèm mã tra soát, hỏi người nhận đã được liên hệ chưa và trả lời ra sao.", "Người nhận từ chối hoặc không liên lạc được: xin ngân hàng xác nhận bằng văn bản để trình báo Công an."],"Yêu cầu tra soát [mã] đến nay chưa có kết quả. Người nhận đã được liên hệ chưa, trả lời ra sao? Nếu họ không hoàn trả, xin ngân hàng xác nhận bằng văn bản giúp tôi.","Kết quả liên hệ người nhận, hoặc văn bản xác nhận để trình báo."),
  ],
  "credentials":[
   stuck("pay-again",1,"Nơi bán đòi thanh toán lại ngay?",["Gửi biên nhận cho bộ phận hỗ trợ của nơi bán, nhờ kiểm tra tiền nhận của đúng đơn này.", "Nếu vẫn phải trả lại, xin nhắn xác nhận cách hoàn khoản đầu rồi mới trả."],"Tôi đã thanh toán đơn [mã đơn] lúc [giờ], mã giao dịch [mã]. Xin kiểm tra lại. Nếu tôi trả lại, khoản đầu sẽ được hoàn thế nào và khi nào?","Kết quả kiểm tra, hoặc cam kết hoàn khoản đầu."),
   stuck("two-sides",2,"Ngân hàng và nơi bán đẩy qua lại?",["Gửi cho mỗi bên mã giao dịch, mã đơn và câu trả lời của bên kia.", "Hỏi mỗi bên còn thiếu dữ liệu gì và khi nào trả lời; giữ nguyên một mã yêu cầu."],"[Bên kia] trả lời rằng [nội dung]. Với giao dịch [mã] và đơn [mã đơn], bên anh/chị cần thêm thông tin gì và khi nào có kết quả?","Bên chịu kiểm tra và ngày trả lời."),
  ],
  "suspicious":[
   stuck("blocked-scope",0,"Đã khóa thẻ, chưa chắc khóa đủ?",["Hỏi lại ngân hàng: thẻ, tài khoản và ứng dụng ngân hàng số đã cùng bị khóa chưa?", "Đổi mật khẩu email và ứng dụng ngân hàng từ một máy an toàn khác."],"Tôi đã khóa [thẻ/ứng dụng]. Ngân hàng xác nhận giúp thẻ, tài khoản và ngân hàng số đã cùng bị khóa chưa, và tôi cần làm gì thêm?","Xác nhận từng dịch vụ đã khóa."),
   stuck("separate-files",2,"Ngân hàng và Công an cần giấy khác nhau?",["Ghi riêng mã yêu cầu của ngân hàng và mã tiếp nhận của Công an.", "Hỏi mỗi nơi còn thiếu giấy gì; chỉ nộp qua quầy hoặc ứng dụng chính thức."],"Hồ sơ [mã] của tôi còn thiếu giấy gì, nộp ở đâu và khi nào có kết quả?","Danh sách giấy còn thiếu và nơi nộp."),
  ],
 },
 "key":{
  "inside":[
   stuck("manager-unavailable",0,"Chủ trọ chưa trả lời, thợ đã tới?",["Gọi người quản lý thay, hoặc số liên hệ trong hợp đồng, nội quy.", "Báo thợ chờ và hỏi phí chờ; chưa cho phá hay tháo khóa."],"Tôi đang kẹt ngoài phòng [số], thợ đã tới. Anh/chị cho phép mở bằng cách nào và ai trả phí?","Người có quyền đồng ý cách mở và phí."),
   stuck("proof-inside",1,"Giấy tờ chứng minh đều ở trong phòng?",["Nhờ chủ trọ hoặc quản lý xác nhận trực tiếp với thợ.", "Có thể dùng căn cước điện tử trên VNeID hoặc ảnh hợp đồng; không đưa mật khẩu tài khoản."],"Giấy tờ của tôi đang ở trong phòng. Anh/chị xác nhận giúp tôi là người thuê phòng [số] với thợ được không?","Chủ trọ xác nhận với thợ."),
  ],
  "missing":[
   stuck("shared-key",0,"Chùm có chìa cổng chung?",["Báo rõ có chìa, thẻ cổng chung để quản lý xử lý cho cả khu.", "Hỏi cách ra vào tạm; không tự thay khóa chung."],"Chùm chìa tôi mất có chìa/thẻ cổng chung. Quản lý xử lý thế nào và tôi ra vào tạm ra sao?","Cách ra vào tạm và ngày thay khóa chung."),
   stuck("new-card-old-access",2,"Có thẻ mới, chưa chắc thẻ cũ đã khóa?",["Hỏi quản lý thẻ cũ đã bị vô hiệu chưa.", "Với ổ khóa cơ, hỏi ổ nào đã thay, ổ nào còn giữ."],"Thẻ cũ của tôi đã bị khóa chưa? Ổ khóa nào đã thay, ổ nào chưa?","Xác nhận thẻ cũ đã khóa."),
  ],
  "locksmith":[
   stuck("drilling-extra",1,"Thợ nói phải khoan, thay cả ổ?",["Yêu cầu dừng để hỏi lý do, và giá tách riêng: công mở, khóa mới, công thay.", "Báo chủ trọ đồng ý phần phá, thay trước khi cho làm."],"Vì sao cần khoan/thay ổ? Tổng giá gồm những gì? Còn cách nào không phải phá khóa?","Lý do và tổng giá mới bằng tin nhắn."),
   stuck("bill-different",2,"Lúc thu tiền khác báo giá?",["Đặt tin nhắn báo giá cạnh phiếu thu, hỏi từng khoản lệch.", "Trả phần đã thống nhất; phần lệch ghi lại và hỏi cơ sở của thợ."],"Báo giá lúc đầu là [số], phiếu thu là [số]. Khoản chênh [số] là gì và tôi đồng ý lúc nào?","Giải thích từng khoản lệch."),
  ],
 },
 "money":{
  "bridge":[
   stuck("pay-date-unknown",0,"Bên trả tiền chỉ nói “sắp có”?",["Hỏi: đã duyệt chưa, ai chuyển, ngày nào.", "Chưa có ngày thì xin ngày cập nhật; chưa hứa trả ai dựa trên câu đó."],"Khoản [lương/tiền công] tháng [x] của tôi đã duyệt chưa và ngày nào chuyển? Nếu chưa chốt, khi nào có thông tin?","Ngày chuyển, hoặc ngày cập nhật."),
   stuck("delay-extends",2,"Qua 3 ngày vẫn chưa có tiền?",["Tính lại với số tiền thật còn lại.", "Báo người đang chờ tiền của bạn số trả được, xin dời phần còn lại."],"Tiền của tôi về chậm. Tôi trả trước [số] vào [ngày], phần còn lại [số] xin trả vào [ngày] được không?","Đồng ý trả một phần, hoặc hạn mới."),
  ],
  "food":[
   stuck("partial-help",1,"Người quen chỉ giúp được một phần?",["Nhận phần đó, cảm ơn và ghi lại.", "Hỏi người tiếp theo đúng phần còn thiếu."],"Mình đang thiếu [số] cho [việc] đến [ngày]. Bạn giúp được một phần, ví dụ [số], không?","Số tiền hoặc thứ người đó giúp được."),
   stuck("repay-unsure",2,"Bị hỏi ngày trả mà chưa chắc?",["Nói thật là chưa chắc ngày có tiền; hẹn ngày báo lại.", "Họ cần ngày trả chắc chắn mà bạn không đáp ứng được thì đừng nhận khoản đó."],"Mình chưa chắc ngày nhận tiền nên chưa hứa được ngày trả. Mình báo lại vào [ngày] được không?","Người kia đồng ý chờ, hoặc từ chối."),
  ],
  "bills":[
   stuck("partial-not-extension",1,"Đã trả một phần, chưa được dời hạn?",["Gửi mã chuyển khoản, hỏi tiền được trừ vào khoản nào, còn lại bao nhiêu.", "Xin xác nhận riêng: có đồng ý chia đợt không, hạn mới là ngày nào."],"Tôi đã trả [số] lúc [giờ], mã [mã]. Khoản này trừ vào đâu, còn lại bao nhiêu, và phần còn lại trả trước ngày nào?","Số còn lại và hạn được đồng ý."),
   stuck("every-bill-urgent",2,"Bên nào cũng đòi trả trước?",["Hỏi mỗi bên cụ thể: trễ thì phí bao nhiêu, có cắt dịch vụ không.", "So với tiền ăn, đi lại cần giữ rồi mới chọn khoản trả trước."],"Nếu tôi trả chậm [số ngày], phí là bao nhiêu và dịch vụ có bị ngừng không? Có chia đợt được không?","Phí trễ và khả năng chia đợt."),
  ],
 },
 "overload":{
  "right-now":[
   stuck("unclear-output",0,"Yêu cầu chỉ là “làm cho ổn hơn”?",["Gửi một bản nháp ngắn, hỏi kết quả dùng để làm gì.", "Xin một ví dụ thế nào là đạt trước khi sửa toàn bộ."],"Anh/chị dùng kết quả này để làm gì? Cho em một ví dụ thế nào là đạt để em sửa đúng hướng.","Mục đích và ví dụ thế nào là đạt."),
   stuck("decision-missing",2,"Chưa ai chọn phương án mà sắp đến hạn?",["Báo: chưa có lựa chọn nên phần nào đang chờ, hạn nào có thể trễ.", "Làm tiếp phần dùng được cho cả hai cách; im lặng không phải là đồng ý."],"Em chưa nhận được lựa chọn A/B. Nếu đến [giờ] chưa chốt, phần [x] sẽ trễ. Ai có thể quyết thay ạ?","Lựa chọn, hoặc người quyết thay."),
  ],
  "too-many":[
   stuck("different-managers",1,"Mỗi người giao việc muốn ưu tiên khác?",["Gửi cùng một danh sách việc, giờ cần và hạn trùng cho người quản lý chung.", "Xin một thứ tự duy nhất; đừng hứa riêng mỗi người một kiểu."],"Em có [việc A] và [việc B] cùng hạn [ngày], cần [x] giờ nhưng chỉ có [y] giờ. Anh/chị chọn giúp việc nào làm trước?","Thứ tự ưu tiên và hạn mới."),
   stuck("priority-without-change",2,"Đổi ưu tiên mà vẫn giữ nguyên mọi hạn?",["Nói rõ giờ cho việc ưu tiên lấy từ việc nào.", "Đề nghị bớt hoặc dời việc bị lấy giờ, xin chọn rõ."],"Để làm [việc ưu tiên], em phải lấy [x] giờ của [việc khác]. Việc đó bớt phần nào hoặc dời đến ngày nào ạ?","Phần được bớt, hoặc hạn mới."),
  ],
  "lasting":[
   stuck("vague-agreement",1,"Ai cũng đồng ý nhưng không rõ ai làm?",["Viết tên người, việc, giờ làm và thế nào là xong.", "Xin mọi người xác nhận; tránh ghi chung chung “cùng cố gắng”."],"Mình chốt nhé: [tên] làm [việc] vào [giờ], xong là khi [tiêu chí]. Mọi người xác nhận giúp mình.","Từng người xác nhận phần của mình."),
   stuck("trial-not-followed",2,"Hết tuần thử mà chưa đổi gì?",["Lấy một lần trong tuần để xem việc không được làm, hay làm rồi vẫn quá tải.", "Sửa đúng một điều (đổi người hoặc bớt việc) và hẹn thử lại."],"Tuần qua [việc] vẫn chưa làm như đã hẹn ([ví dụ]). Mình đổi [điều cần đổi] và thử thêm một tuần nhé?","Đồng ý cách sửa và ngày xem lại."),
  ],
 },
 "power":{
  "gas":[
   stuck("pay-first-unclear",1,"Chủ trọ bảo tự sửa rồi tính sau?",["Hỏi giá tối đa được duyệt, ai trả và trả bằng cách nào.", "Chỉ cho thợ làm sau khi có tin nhắn đồng ý của chủ trọ."],"Em gọi thợ sửa [thiết bị] được không ạ? Giá tối đa anh/chị duyệt là bao nhiêu và ai trả?","Giá được duyệt và ai trả, bằng tin nhắn."),
   stuck("repair-not-use",2,"Thợ báo đã sửa, chưa rõ dùng được chưa?",["Hỏi chính thợ: đã sửa gì, dùng lại được chưa, cần tránh gì.", "Phần điện, gas chưa rõ thì chưa bật thử."],"Anh đã sửa phần nào? Em dùng lại ngay được chưa, cần lưu ý gì không?","Xác nhận dùng lại được và lưu ý."),
  ],
  "electric":[
   stuck("no-customer-code",1,"Không có mã khách hàng điện?",["Nhờ chủ trọ báo sự cố, hoặc xin mã trên hóa đơn điện của chủ trọ.", "Tổng đài có thể tra theo địa chỉ; không cần mật khẩu tài khoản điện."],"Khu [địa chỉ] mất điện từ [giờ]. Tôi là người thuê, không có mã khách hàng. Tổng đài tra theo địa chỉ giúp được không?","Xác nhận sự cố và giờ dự kiến có điện."),
   stuck("restored-not-room",2,"Khu đã có điện, riêng phòng vẫn mất?",["Báo chủ trọ: cả khu đã có điện nhưng phòng bạn chưa.", "Xin giờ thợ tới; không tự mở tủ điện để thử."],"Các phòng khác có điện từ [giờ] nhưng phòng [số] vẫn mất. Anh/chị cho thợ kiểm tra giúp, khoảng mấy giờ tới ạ?","Giờ thợ đến kiểm tra."),
  ],
  "water":[
   stuck("bill-no-meter",0,"Tiền tăng mà thiếu ảnh chỉ số?",["Xin chủ trọ số đầu, số cuối, ngày ghi và đồng hồ của phòng nào.", "Dùng chung thì hỏi chia theo người hay theo phòng."],"Kỳ này tiền nước [số], tăng so với tháng trước. Anh/chị cho em xin số đầu, số cuối, ngày ghi và cách chia nhé.","Chỉ số đầu, cuối và cách chia."),
   stuck("leak-share",1,"Đã rò, chưa rõ ai chịu phần nước mất?",["Ghi ngày phát hiện, ngày báo và kết quả thợ kiểm tra.", "Hỏi riêng tiền sửa và phần nước bị rò sẽ tính thế nào."],"Nước rò ở [vị trí] từ [ngày], em đã báo ngày [ngày]. Tiền sửa và phần nước bị rò tính thế nào ạ?","Cách chia tiền sửa và tiền nước."),
  ],
 },
 "late":{
  "not-left":[
   stuck("no-arrival-answer",0,"Chưa ai trả lời có còn nhận không?",["Gọi thay vì nhắn; nói mã hẹn và giờ đến mới.", "Hỏi giờ cuối nhận việc của bạn; đừng mặc định họ giữ lượt."],"Tôi có hẹn [việc] lúc [giờ], mã [mã]. Tôi sẽ đến khoảng [giờ]. Lúc đó còn nhận không, hay tôi cần đổi lịch?","Còn nhận hay phải đổi lịch."),
   stuck("arrival-slips",2,"Đã báo giờ đến nhưng lại trễ thêm?",["Báo lại giờ mới ngay khi biết.", "Hỏi họ còn nhận được không; đừng nói “sắp tới” nhiều lần."],"Tôi bị trễ thêm, giờ đến mới khoảng [giờ]. Lúc đó còn nhận được không ạ?","Còn nhận hay đổi lịch."),
  ],
  "on-way":[
   stuck("seller-operator",1,"Nơi bán và hãng đẩy qua lại?",["Gửi mã đặt chỗ và trả lời của hai bên cho mỗi bên.", "Hỏi bên nào đổi, hủy được đúng mã này và cần gì."],"Vé [mã] mua qua [nơi bán]. [Bên kia] bảo liên hệ bên anh/chị. Bên nào đổi/hủy được vé này và cần tôi cung cấp gì?","Bên chịu xử lý và giấy cần thiết."),
   stuck("change-more-than-new",2,"Đổi được vé nhưng phí chưa rõ?",["Xin tổng tiền đổi: phí đổi cộng chênh lệch giá.", "So với giá vé mới trừ khoản hoàn đã được xác nhận."],"Đổi vé [mã] sang chuyến [giờ] thì tổng phải trả bao nhiêu, gồm những khoản nào, và hạn xác nhận là khi nào?","Tổng tiền đổi và hạn xác nhận."),
  ],
  "missed":[
   stuck("no-partial-acceptance",1,"Người nhận chưa đồng ý nhận từng phần?",["Nói phần nào dùng được ngay, phần thiếu ảnh hưởng gì.", "Hỏi họ muốn nhận trước hay chờ đủ."],"Em đã xong [phần], còn thiếu [phần] đến [giờ/ngày]. Anh/chị muốn nhận phần đã xong trước hay chờ đủ ạ?","Nhận trước hay chờ đủ."),
   stuck("new-scope-old-deadline",2,"Có thêm yêu cầu mà hạn giữ nguyên?",["Tách yêu cầu mới khỏi phần đã hẹn, nói cần thêm bao lâu.", "Đưa hai cách: bớt phần nào để giữ hạn, hoặc làm đủ và dời đến ngày nào."],"Yêu cầu mới [x] cần thêm [thời gian]. Em giữ hạn và bỏ [phần], hay làm đủ và nộp ngày [ngày] ạ?","Chọn bớt phần hay dời hạn."),
  ],
 },
 "phone":{
  "iphone":[
   stuck("verification-lost",0,"Đăng nhập đòi mã gửi về máy đã mất?",["Mở icloud.com/find để đánh dấu mất máy; bước này không cần mã.", "Muốn đăng nhập đầy đủ thì khôi phục tài khoản tại iforgot.apple.com."],"Tôi mất iPhone và không nhận được mã xác minh. Tôi cần làm gì để khôi phục Apple ID?","Hướng dẫn khôi phục tài khoản chính thức."),
   stuck("found-link",2,"Nhận tin báo “đã tìm thấy máy” kèm link?",["Đây thường là lừa để lấy Apple ID; tự mở icloud.com/find để kiểm tra.", "Không đưa mật mã, mã xác minh. Apple không nhắn tin báo đã tìm thấy máy."],"Tôi nhận được tin báo đã tìm thấy iPhone kèm đường link. Đây có phải tin của Apple không, tôi nên làm gì?","Xác nhận tin giả và cách bảo vệ tài khoản."),
  ],
  "android":[
   stuck("offline-device",0,"Chỉ thấy vị trí cũ, máy không có mạng?",["Vẫn chọn “Bảo mật thiết bị”; lệnh sẽ chạy khi máy có mạng.", "Tiếp tục khóa SIM, báo ngân hàng; không chờ máy hiện lại."],"Máy Android của tôi không hiện vị trí mới. Tôi nên khóa hay xóa máy từ xa, và cần làm gì thêm?","Hướng dẫn chọn khóa hay xóa."),
   stuck("erase-decision",2,"Phân vân có nên xóa từ xa?",["Xóa sẽ mất dữ liệu chưa sao lưu và không tìm được máy nữa.", "Chỉ xóa khi chắc không lấy lại; xóa máy không thay được việc báo ngân hàng."],"Tôi định xóa máy từ xa. Sau khi xóa, tôi cần làm gì thêm để bảo vệ tài khoản ngân hàng?","Các việc cần làm thêm với ngân hàng."),
  ],
  "unavailable":[
   stuck("sim-owner-mismatch",0,"SIM đứng tên người khác?",["Nói rõ với tổng đài SIM đứng tên ai.", "Hỏi người đó phải đi cùng hay ủy quyền thế nào."],"Số [số] đứng tên [người khác]. Tôi muốn làm lại SIM thì người đó phải đi cùng hay ủy quyền thế nào?","Giấy tờ và người cần có mặt."),
   stuck("new-sim-no-otp",2,"Có SIM mới mà chưa nhận mã OTP?",["Thử nhận tin nhắn thường; không nhận được thì báo nhà mạng.", "Chỉ một dịch vụ không gửi mã: gọi dịch vụ đó để cập nhật số."],"SIM mới của tôi nhận tin nhắn thường được nhưng không nhận mã của [dịch vụ]. Tôi cần làm gì?","Cách cập nhật để nhận mã."),
  ],
 },
 "lost-documents":{
  "identity":[
   stuck("wrong-procedure",0,"Không thấy thủ tục, hoặc VNeID chưa mức 2?",["Gõ “Cấp lại thẻ Căn cước” vào ô tìm kiếm của VNeID.", "VNeID chưa mức 2 hoặc không đăng nhập được: đến Công an xã/phường để làm trực tiếp."],"Tôi bị mất thẻ căn cước và chưa dùng được VNeID mức 2. Tôi làm lại ở đâu, cần mang gì?","Nơi làm và giấy cần mang."),
   stuck("receipt-needed-elsewhere",2,"Nơi khác vẫn đòi thẻ khi đang chờ?",["Đưa căn cước điện tử trên VNeID và trạng thái hồ sơ cấp lại.", "Không được chấp nhận: hỏi họ cho bổ sung sau khi nhận thẻ."],"Tôi đang chờ cấp lại căn cước (hồ sơ trên VNeID, dự kiến nhận [ngày]). Có thể dùng căn cước điện tử VNeID hoặc bổ sung thẻ sau không?","Giấy được chấp nhận, hoặc hạn bổ sung."),
  ],
  "licence":[
   stuck("two-documents",0,"Mất cùng lúc bằng lái và đăng ký xe?",["Nộp hai hồ sơ riêng: một cho bằng lái, một cho đăng ký xe.", "Ghi mã hồ sơ của từng giấy để theo dõi."],"Tôi mất cả bằng lái và đăng ký xe. Tôi nộp hai hồ sơ riêng phải không, mỗi hồ sơ cần giấy gì?","Thủ tục và giấy cho từng hồ sơ."),
   stuck("drive-while-waiting",2,"Đang chờ cấp lại nhưng cần đi xe?",["Xuất trình bằng lái, đăng ký xe trên VNeID nếu đã tích hợp.", "Chưa có bản điện tử thì đi phương tiện khác đến khi nhận giấy."],"Tôi đang chờ cấp lại [bằng lái/đăng ký xe], hồ sơ [mã]. Trong lúc chờ, tôi dùng giấy tờ nào để đi xe được?","Giấy tờ được chấp nhận khi đi xe."),
  ],
  "other":[
   stuck("deadline-before-reissue",0,"Hạn nộp đến trước ngày cấp lại?",["Báo nơi nhận ngày cấp lại dự kiến và bản sao đang có.", "Hỏi có nhận trước, bổ sung sau, hoặc đổi lịch không."],"Giấy [tên] của tôi đang được cấp lại, dự kiến [ngày], sau hạn nộp [ngày]. Tôi nộp trước và bổ sung sau được không?","Đồng ý bổ sung sau, hoặc lịch mới."),
   stuck("verbal-exception",2,"Chỉ được hứa miệng cho bổ sung sau?",["Nhắn lại tóm tắt vào kênh chính thức: ai hướng dẫn, lúc nào.", "Xin xác nhận hồ sơ đã nhận, thiếu gì, hạn bổ sung."],"Theo hướng dẫn của [người] lúc [giờ], tôi được nộp trước và bổ sung [giấy] trước ngày [ngày]. Xin xác nhận lại giúp tôi.","Xác nhận bằng văn bản."),
  ],
 },
 "vehicle":{
  "bike":[
   stuck("inspection-is-repair",1,"Mới cho kiểm tra mà thợ đã muốn thay đồ?",["Nói rõ: mới đồng ý kiểm tra, chưa đồng ý thay.", "Xin giá công, linh kiện và tổng tiền rồi mới quyết."],"Em mới đồng ý kiểm tra. Anh báo giúp lỗi gì, cần thay món nào, tổng tiền bao nhiêu ạ?","Kết quả kiểm tra và tổng giá."),
   stuck("old-part-unavailable",2,"Món thay không đúng như đã chốt?",["So tên, loại (mới hay cũ) trên báo giá với món đã lắp.", "Hỏi tiệm giải thích; chưa ký nhận khi chưa rõ."],"Báo giá ghi [món], nhưng xe được lắp [món khác]. Anh giải thích giúp và bảo hành thế nào ạ?","Giải thích và cách xử lý."),
  ],
  "car":[
   stuck("transport-extra",1,"Giá chở chưa gồm bốc dỡ, chờ?",["Gửi đủ điểm nhận, điểm giao, tình trạng xe để báo giá đúng.", "Xin tổng giá trọn gói; thay đổi phải báo trước."],"Xe [loại] ở [điểm nhận], cần chở đến [tiệm]. Báo giúp tổng tiền trọn gói gồm bốc dỡ, chờ và phụ phí.","Tổng giá trọn gói."),
   stuck("handover-missing",2,"Tiệm nói chưa nhận xe, đồ kèm?",["Gửi ảnh, phiếu giao của bên chở cho tiệm.", "Hỏi ai đã nhận, lúc nào, danh sách đồ kèm."],"Bên chở báo đã giao xe [biển số] lúc [giờ] kèm [đồ]. Tiệm kiểm tra giúp ai đã nhận ạ?","Xác nhận người nhận và đồ kèm."),
  ],
  "service":[
   stuck("fault-not-reproduced",0,"Đến tiệm thì xe lại không lỗi?",["Đưa video và mô tả: lỗi khi máy nguội hay nóng, sau bao lâu.", "Nhờ tiệm ghi hiện tượng vào phiếu và hẹn kiểm tra lại."],"Xe bị [lỗi] khi [điều kiện], video đây. Tiệm ghi giúp vào phiếu và hẹn lịch kiểm tra lại ạ.","Ghi nhận lỗi và lịch kiểm tra."),
   stuck("warranty-or-new-work",1,"Tiệm nói là lỗi khác, đòi sửa thêm?",["Hỏi kết quả kiểm tra nào cho thấy là lỗi khác.", "Xin giá riêng; chưa đồng ý chỉ vì lỗi giống lần trước."],"Vì sao lỗi này không thuộc phần đã sửa ngày [ngày]? Tiệm cho em xem kết quả kiểm tra và giá riêng ạ.","Lý do và giá riêng."),
  ],
 },
 "rent":{
  "before-due":[
   stuck("seen-not-agreed",1,"Chủ trọ đã xem nhưng chưa đồng ý?",["Nhắn lại số trả từng đợt, ngày trả, hỏi rõ có đồng ý không.", "Chưa được chấp nhận thì vẫn giữ hạn cũ và hỏi lựa chọn khác."],"Em xin trả [số] hôm nay và [số] còn lại vào [ngày]. Anh/chị đồng ý giúp em không ạ, có phí gì thêm không?","Đồng ý hay không, có phí gì."),
   stuck("partial-allocated",2,"Đã chuyển một phần, chưa rõ trừ khoản nào?",["Gửi mã chuyển khoản, ghi rõ trả cho tháng nào, khoản nào.", "Xin xác nhận số còn lại và hạn."],"Em đã chuyển [số] lúc [giờ] (mã [mã]) cho tiền [khoản] tháng [x]. Anh/chị xác nhận giúp còn lại bao nhiêu và hạn trả ạ.","Số còn lại và hạn."),
  ],
  "overdue":[
   stuck("deposit-deduction",1,"Bị trừ cọc gộp “tiền sửa phòng”?",["Xin tách từng chỗ sửa, giá, ảnh lúc nhận và lúc trả phòng.", "Đồng ý khoản nào thì ghi rõ; hỏi lại từng khoản còn lại."],"Anh/chị ghi giúp em từng khoản sửa phòng, giá mỗi khoản và ảnh/hóa đơn kèm theo để em đối chiếu ạ.","Danh sách từng khoản có căn cứ."),
   stuck("deposit-promised",2,"Đã hẹn trả cọc nhưng chưa thấy tiền?",["Nhắn lại số tiền và ngày đã hẹn; nói chưa thấy tiền về.", "Hỏi ngày chuyển mới; lỡ hẹn tiếp thì nhờ hòa giải."],"Anh/chị hẹn hoàn cọc [số] vào [ngày] nhưng em chưa nhận được. Khi nào anh/chị chuyển ạ?","Ngày chuyển mới."),
  ],
  "bill-error":[
   stuck("different-periods",0,"Hai ảnh đồng hồ không cùng kỳ?",["Xin ngày ghi của từng chỉ số để lấy đúng đầu kỳ, cuối kỳ.", "Kỳ dài hơn hoặc đổi người ở thì hỏi cách chia theo ngày, theo người."],"Anh/chị cho em xin chỉ số đầu kỳ, cuối kỳ và ngày ghi của tháng [x] để em đối chiếu ạ.","Chỉ số và ngày ghi đúng kỳ."),
   stuck("bill-still-disputed",2,"Đã chỉ ra chênh lệch mà chưa thống nhất?",["Gửi số liệu và phép tính; hỏi đúng chỗ khác: chỉ số, đơn giá hay phí.", "Trả phần đã thống nhất; phần còn lại nhờ điện lực (1558) hoặc UBND xã/phường giải thích."],"Theo chỉ số [số] và giá [số]đ/kWh, tiền điện là [số], nhưng hóa đơn ghi [số]. Anh/chị xem giúp chỗ chênh ở đâu ạ?","Chỗ chênh và số tiền đúng."),
  ],
 },
 "fire-flood":{
  "fire":[
   stuck("return-conflicting",0,"Mỗi người nói một kiểu về việc vào lại?",["Ở nơi an toàn; hỏi người đang phụ trách hiện trường.", "Xin trả lời riêng: được lấy đồ, hay được ở lại."],"Anh/chị là người phụ trách khu [địa chỉ] phải không? Khi nào tôi được vào lấy đồ, khi nào được ở lại?","Thời điểm được lấy đồ và được ở lại."),
   stuck("retrieve-only",1,"Chỉ được lấy đồ thiết yếu trong ít phút?",["Chuẩn bị sẵn danh sách: giấy tờ, thuốc, sạc, ví.", "Đi cùng người hướng dẫn; không bật thiết bị."],"Tôi cần lấy [danh sách đồ]. Tôi được vào lúc nào, trong bao lâu và có người đi cùng không?","Giờ vào, thời gian và người đi cùng."),
  ],
  "flood":[
   stuck("cleanup-before-record",0,"Cần dọn gấp, chưa kịp chụp hết?",["Quay nhanh một video toàn cảnh rồi mới dọn.", "Ghi món nào bị bỏ, chuyển đi đâu."],"Trước khi dọn, cho tôi quay nhanh toàn cảnh và ghi lại các món bị bỏ được không?","Đồng ý quay lại và danh sách món bỏ."),
   stuck("wet-device",1,"Đồ điện bị ướt nhưng đã khô?",["Không cắm điện thử; để riêng.", "Nhờ thợ kiểm tra từng món trước khi dùng lại."],"[Thiết bị] bị ngập ngày [ngày]. Anh kiểm tra giúp còn dùng được không, sửa hết bao nhiêu?","Tình trạng và giá sửa."),
  ],
  "after":[
   stuck("temporary-stay-cost",1,"Ở tạm nhưng chưa rõ ai trả tiền?",["Ghi riêng: tiền phòng cũ, chỗ ở tạm, đi lại, tiền sửa.", "Hỏi chủ nhà đồng ý trả hoặc giảm khoản nào, trong bao lâu."],"Trong thời gian phòng sửa ([ngày]–[ngày]), tiền phòng tháng này và chỗ ở tạm tính thế nào ạ?","Khoản được giảm hoặc hỗ trợ."),
   stuck("repair-date-moves",2,"Ngày sửa xong cứ bị dời?",["Hỏi còn việc gì chưa xong, ai làm, ngày báo tiến độ.", "Gia hạn chỗ ở tạm trước khi hết hạn."],"Phòng [số] còn việc gì chưa sửa xong và khi nào xong ạ?","Việc còn lại và ngày xong mới."),
  ],
 },
 "sick-alone":{
  "mild":[
   stuck("unclear-clinic",0,"Không biết nên khám ở đâu?",["Gọi tổng đài bệnh viện, nói triệu chứng và từ khi nào để được chỉ khoa.", "Tình trạng xấu đi: đến cấp cứu hoặc gọi 113, 115, không chờ."],"Tôi bị [triệu chứng] từ [thời điểm]. Tôi nên đăng ký khám khoa nào, giờ nào và cần mang gì?","Khoa khám, giờ và giấy cần mang."),
   stuck("medication-details",1,"Không nhớ tên, liều thuốc đã dùng?",["Mang vỏ thuốc, đơn cũ hoặc ảnh chụp.", "Nói rõ phần không nhớ; không đoán tên hay liều."],"Tôi đã dùng thuốc [mô tả] nhưng không nhớ tên, liều. Tôi mang vỏ thuốc theo để bác sĩ xem được không?","Cách cung cấp thông tin thuốc."),
  ],
  "worse":[
   stuck("electronic-card-error",0,"Ứng dụng không mở được thẻ BHYT?",["Đưa căn cước gắn chip cho quầy tra trực tiếp.", "Không hiện thẻ chưa có nghĩa là hết quyền lợi."],"Ứng dụng của tôi không hiện thẻ BHYT. Quầy tra giúp bằng thẻ căn cước của tôi được không?","Kết quả tra cứu BHYT."),
   stuck("temporary-payment",1,"Bị yêu cầu tạm trả khi đang xác minh?",["Hỏi lý do, khoản nào và cách được thanh toán lại.", "Giữ hóa đơn, chứng từ; hỏi nơi nộp hồ sơ thanh toán lại."],"Vì sao tôi phải tạm trả khoản này? Sau khi xác minh BHYT, tôi nộp chứng từ ở đâu để được thanh toán lại?","Lý do và nơi đề nghị thanh toán lại."),
  ],
  "alone":[
   stuck("results-without-review",1,"Có kết quả mà chưa ai giải thích?",["Hỏi cơ sở bác sĩ nào đọc, có cần đặt lượt không.", "Không tự kết luận từ chỉ số bị đánh dấu."],"Tôi đã có kết quả [xét nghiệm] ngày [ngày]. Tôi cần gặp bác sĩ nào để được giải thích và có phải đặt lượt không?","Bác sĩ giải thích và cách đặt lượt."),
   stuck("followup-unclear",2,"Lời dặn tái khám chưa rõ?",["Gọi cơ sở, đọc phần chưa hiểu trong đơn hoặc giấy hẹn.", "Hỏi ngày quay lại, giấy phải mang; thuốc sắp hết thì hỏi có uống tiếp không."],"Giấy hẹn của tôi ghi [nội dung] nhưng tôi chưa rõ. Khi nào tôi cần quay lại, mang gì? Thuốc hết trước ngày đó thì làm sao?","Ngày tái khám và hướng dẫn dùng thuốc."),
  ],
 },
};
