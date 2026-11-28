import type {IncidentActionDefinition} from './incident-action-types';

// Display copy only. Instructions, criteria, tools and saved action IDs stay canonical.
export type IncidentGuidePresentation = {
  routeTitle: string;
  toolLabel: string;
  messageLabel: string;
  confirmations: readonly [string, string, string];
  outcomeTitle: string;
  outcomeDetail: string;
  waitingLabel?: string;
};
const guide = (routeTitle: string, toolLabel: string, messageLabel: string,
  confirmations: IncidentGuidePresentation['confirmations'], outcomeTitle: string,
  outcomeDetail: string): IncidentGuidePresentation => ({routeTitle, toolLabel, messageLabel, confirmations, outcomeTitle, outcomeDetail});

export const KEY_INSIDE_CONFIRM_LABELS = ['Đã rõ người và cách hỗ trợ', 'Đã thống nhất cách làm và chi phí', 'Đã kiểm tra cửa và chìa'] as const;

export const INCIDENT_GUIDE_PRESENTATIONS: Readonly<Record<string, IncidentGuidePresentation>> = {
  'scam:money-sent': guide('Từng bước kiểm tra khoản chuyển nhầm', 'Ghi lần chuyển nhầm', 'Soạn tin tra soát',
    ['Đã lưu biên nhận chuyển nhầm', 'Đã rõ mã yêu cầu hoặc giấy cần bổ sung', 'Đã kiểm tra tiền về và phần còn chờ'],
    'Khoản chuyển nhầm đã có kết quả chưa?', 'Đối chiếu tiền thực nhận hoặc câu trả lời của ngân hàng; nếu còn chờ, giữ trạng thái đang chờ.'),
  'scam:credentials': guide('Từng bước đối chiếu khoản đã trả', 'Ghi khoản đã trả', 'Soạn tin đối chiếu',
    ['Đã rõ giao dịch và đơn hàng cần kiểm tra', 'Đã có mã yêu cầu và cách tránh trả hai lần', 'Đã đối chiếu từng khoản đã trả'],
    'Khoản thanh toán đã được ghi nhận đúng chưa?', 'Kiểm tra đơn hàng, khoản trừ và phần trả thừa; chưa coi một yêu cầu đang chờ là đã hoàn tiền.'),
  'scam:suspicious': guide('Từng bước bảo vệ tài khoản', 'Ghi thông tin sự việc', 'Soạn tin báo khoản lạ',
    ['Đã rõ việc khóa và cách kiểm tra hiệu lực', 'Đã giữ bản gốc và ghi nơi tiếp nhận', 'Đã rõ tình trạng tài khoản và khoản tiền'],
    'Tài khoản và yêu cầu kiểm tra đã có phản hồi chưa?', 'Đối chiếu xác nhận của ngân hàng và nơi nhận hồ sơ; phần tiền còn chờ được theo dõi riêng.'),

  'key:inside': {...guide('Từng bước mở lại cửa', 'Ghi người hỗ trợ', 'Soạn tin nhờ giúp', KEY_INSIDE_CONFIRM_LABELS,
    'Bạn đã vào lại phòng chưa?', 'Xác nhận sau khi bạn đã vào được phòng, thử khóa và nhận đủ chìa.'), waitingLabel: 'Chờ người hỗ trợ'},
  'key:missing': {...guide('Từng bước làm lại chìa, thẻ', 'Ghi chìa, thẻ đã mất', 'Soạn tin báo mất',
    ['Đã liệt kê chìa, thẻ và người phụ trách', 'Đã rõ cách cấp lại và chi phí', 'Đã kiểm tra chìa mới và thẻ cũ'],
    'Chìa, thẻ đã được xử lý đủ chưa?', 'Đối chiếu từng chìa, thẻ. Nếu vẫn còn phần chờ cấp lại hoặc thay khóa, chọn đang chờ hoặc cần hỗ trợ.'), waitingLabel: 'Chờ người hỗ trợ'},
  'key:locksmith': {...guide('Từng bước chốt giá với thợ', 'Cộng báo giá của thợ', 'Soạn tin hỏi giá',
    ['Đã rõ phí khi làm hoặc dừng', 'Đã chọn có làm thêm hay không', 'Đã thử khóa và đối chiếu khoản thu'],
    'Khóa và khoản thu đã rõ chưa?', 'Xác nhận sau khi thử khóa, nhận đủ chìa và đối chiếu biên nhận với báo giá đã đồng ý.'), waitingLabel: 'Chờ người hỗ trợ'},

  'money:bridge': guide('Từng bước lo phần tiền còn thiếu', 'Tính phần còn thiếu', 'Soạn tin hỏi ngày trả',
    ['Đã có ngày nhận tiền hoặc ngày hỏi lại', 'Đã tính khoản thiếu trong ba ngày', 'Đã rõ cách lo phần tiền còn thiếu'],
    'Nhu cầu trước mắt đã có cách lo chưa?', 'Đối chiếu tiền cần cho ăn, đi lại và khoản đến hạn; phần chưa có cách lo vẫn cần theo dõi.'),
  'money:food': guide('Từng bước nhờ giúp nhu cầu trước mắt', 'Ghi nhu cầu trước mắt', 'Soạn lời nhờ giúp',
    ['Đã rõ nhu cầu và thời điểm cần', 'Đã rõ phần được giúp và điều kiện', 'Đã ghi phần nhận và số còn thiếu'],
    'Nhu cầu trước mắt đã được lo chưa?', 'Xác nhận phần đã nhận thực tế; nếu có mượn, đối chiếu số cần trả và cách trả đã thống nhất.'),
  'money:bills': guide('Từng bước thu xếp các khoản đến hạn', 'Tính khoản trả trước', 'Soạn tin xin chia đợt',
    ['Đã rõ hạn và việc xảy ra khi trả chậm', 'Đã tính khoản có thể trả trước', 'Đã rõ hạn trả và phí được chấp nhận'],
    'Các khoản đến hạn đã có xác nhận chưa?', 'Đối chiếu số còn lại, hạn trả và phí; đề nghị chưa được đồng ý vẫn là phần đang chờ.'),

  'overload:right-now': guide('Từng bước gỡ chỗ đang mắc', 'Ghi chỗ đang vướng', 'Soạn câu hỏi làm tiếp',
    ['Đã rõ câu hỏi và người có thể trả lời', 'Đã đưa lựa chọn và giờ cần phản hồi', 'Đã rõ phần việc, hạn hoặc người còn chờ'],
    'Bạn đã có đủ thông tin để làm tiếp chưa?', 'Xác nhận phần việc đã rõ; nếu còn chờ người quyết định, giữ việc đó ở trạng thái đang chờ.'),
  'overload:too-many': guide('Từng bước thu xếp việc trùng hạn', 'Ghi việc trùng hạn', 'Soạn tin đổi hạn',
    ['Đã chỉ ra các việc không thể cùng xong', 'Đã rõ thứ tự và việc được đổi hạn', 'Đã báo lại phần việc và hạn mới'],
    'Thứ tự và lời hẹn đã thống nhất chưa?', 'Đối chiếu với người giao việc và người nhận kết quả; phần chưa được phản hồi vẫn cần hỏi lại.'),
  'overload:lasting': guide('Từng bước thử cách chia việc mới', 'Ghi thay đổi sẽ thử', 'Soạn lời chia lại việc',
    ['Đã có một ví dụ về việc quá sức', 'Đã thống nhất việc thử và ngày xem lại', 'Đã xem kết quả thử và chọn cách tiếp'],
    'Cách chia việc mới đã giúp đỡ hơn chưa?', 'Dựa vào lần thử thực tế; nếu cần đổi tiếp, ghi phần còn cần hỗ trợ thay vì tự coi là đã ổn.'),

  'power:gas': guide('Từng bước xử lý đồ trong phòng bị hỏng', 'Ghi việc sửa và tiền', 'Soạn tin báo hỏng',
    ['Đã ghi đồ hỏng và người sở hữu', 'Đã rõ ai gọi thợ và khoản phải hỏi lại', 'Đã rõ kết quả sửa và việc dùng lại'],
    'Thiết bị và khoản sửa đã được làm rõ chưa?', 'Dựa vào kết quả kiểm tra của thợ, hướng dẫn dùng lại và phần chi phí mỗi bên đã đồng ý.'),
  'power:electric': guide('Từng bước xử lý mất điện kéo dài', 'Ghi người nhận kiểm tra', 'Soạn tin báo mất điện',
    ['Đã rõ phạm vi mất điện được xác nhận', 'Đã có người nhận kiểm tra và giờ hỏi lại', 'Đã lo sinh hoạt và kiểm tra điện phòng'],
    'Phòng đã có điện hoặc có cách chờ phù hợp chưa?', 'Phân biệt điện đã có lại với việc người phụ trách mới nhận kiểm tra; phần sửa còn chờ được ghi riêng.'),
  'power:water': guide('Từng bước đối chiếu nước và chỗ rò', 'Ghi chỉ số và chỗ rò', 'Soạn tin hỏi tiền nước',
    ['Đã có chỉ số và kỳ thu cần đối chiếu', 'Đã tách việc kiểm tra với cách tính tiền', 'Đã ghi kết quả sửa và ngày đo lại'],
    'Chỗ rò và khoản tiền nước đã có kết quả chưa?', 'Đối chiếu kết quả kiểm tra, số nước và câu trả lời về hóa đơn; phần chưa rõ vẫn cần theo dõi.'),

  'late:not-left': guide('Từng bước xử lý giờ đến muộn', 'Ghi giờ và phản hồi', 'Soạn tin báo giờ đến',
    ['Đã tính giờ đến và có thông tin lịch', 'Đã rõ việc còn được nhận khi tới muộn', 'Đã giữ xác nhận hoặc có lịch mới'],
    'Bạn đã biết đi tiếp hay đổi lịch chưa?', 'Xác nhận theo câu trả lời của nơi nhận; nếu đổi lịch, kiểm tra cả lịch mới và tình trạng lịch cũ.'),
  'late:on-way': guide('Từng bước xử lý vé bị lỡ', 'Ghi vé cũ, vé mới', 'Soạn tin hỏi vé',
    ['Đã có mã đặt và nơi cần liên hệ', 'Đã rõ lựa chọn và tổng tiền mới', 'Đã kiểm tra xác nhận và vé cũ'],
    'Vé mới và khoản tiền vé cũ đã rõ chưa?', 'Đối chiếu xác nhận sau khi chọn; việc hoàn hoặc đổi vé chưa có kết quả vẫn là phần đang chờ.'),
  'late:missed': guide('Từng bước thu xếp phần việc trễ hạn', 'Ghi phần giao và hạn', 'Soạn tin xin đổi hạn',
    ['Đã chia phần giao được và phần thiếu', 'Đã rõ phần được nhận và hạn mới', 'Đã gửi đúng phần việc theo lời hẹn'],
    'Phần đã giao và lời hẹn còn lại đã rõ chưa?', 'Đối chiếu với người nhận về phần dùng được và hạn bổ sung; chưa coi lời đề nghị là đã được đồng ý.'),

  'phone:iphone': guide('Từng bước xử lý khi mất iPhone', 'Ghi việc khóa và lấy lại', 'Soạn tin nhờ hỗ trợ',
    ['Đã rõ trạng thái chế độ mất', 'Đã rõ phản hồi của nhà mạng và ngân hàng', 'Đã kiểm tra tài khoản dùng lại và phần chờ'],
    'Số điện thoại và tài khoản đã dùng lại được chưa?', 'Đối chiếu từng dịch vụ đã kiểm tra; yêu cầu khóa hay khôi phục còn chờ không được coi là đã xong.'),
  'phone:android': guide('Từng bước xử lý khi mất Android', 'Ghi việc khóa và lấy lại', 'Soạn tin nhờ hỗ trợ',
    ['Đã rõ trạng thái máy và yêu cầu khóa', 'Đã rõ cách từng dịch vụ được bảo vệ', 'Đã kiểm tra tài khoản và máy cần đăng xuất'],
    'Các dịch vụ quan trọng đã dùng lại được chưa?', 'Đối chiếu từng tài khoản và phần còn cần xác minh; không suy ra yêu cầu khóa đã thành công khi còn chờ.'),
  'phone:unavailable': guide('Từng bước lấy lại SIM và mã xác nhận', 'Ghi giấy cần mang', 'Soạn tin hỏi SIM',
    ['Đã rõ việc khóa SIM và cách lấy lại số', 'Đã có nơi đến, giờ nhận và giấy cần mang', 'Đã thử số và kiểm tra từng dịch vụ'],
    'Số điện thoại và các dịch vụ đã dùng được chưa?', 'Xác nhận phần nhà mạng đã xử lý và phần dịch vụ còn cần khôi phục riêng sau khi có SIM.'),

  'lost-documents:identity': guide('Từng bước theo dõi hồ sơ căn cước', 'Ghi hồ sơ và ngày nhận', 'Soạn câu hỏi hồ sơ',
    ['Đã rõ thủ tục, nơi nhận và giấy cần có', 'Đã có mã hồ sơ hoặc giấy cần bổ sung', 'Đã rõ cách nhận thẻ và giấy được chấp nhận'],
    'Hồ sơ và cách nhận căn cước đã rõ chưa?', 'Đối chiếu câu trả lời của nơi nhận về hồ sơ, ngày nhận và phần còn phải bổ sung.'),
  'lost-documents:licence': guide('Từng bước làm lại giấy của xe', 'Ghi từng giấy bị mất', 'Soạn câu hỏi giấy xe',
    ['Đã ghi từng giấy bị mất và thông tin còn có', 'Đã rõ nơi nhận và giấy cần cho từng hồ sơ', 'Đã rõ kết quả hồ sơ và điều kiện dùng xe'],
    'Từng giấy của xe đã có kết quả chưa?', 'Theo dõi riêng mỗi hồ sơ và kiểm tra thông tin giấy đã nhận; phần còn chờ vẫn cần ngày hỏi lại.'),
  'lost-documents:other': guide('Từng bước nộp hồ sơ khi thiếu giấy', 'Ghi giấy cần bổ sung', 'Soạn tin xin bổ sung',
    ['Đã rõ giấy đang thiếu và lý do cần', 'Đã có trả lời về giấy thay hoặc hạn bổ sung', 'Đã so ngày nhận giấy với hạn nộp hồ sơ'],
    'Cách nộp và phần giấy còn thiếu đã rõ chưa?', 'Xác nhận theo nơi nhận hồ sơ về giấy thay, cách bổ sung hoặc lịch mới; giấy xin lại được theo dõi riêng.'),

  'vehicle:bike': guide('Từng bước chốt việc sửa xe', 'Cộng báo giá sửa xe', 'Soạn tin hỏi giá sửa',
    ['Đã rõ phần kiểm tra và phí nếu chưa sửa', 'Đã chốt việc thay và tổng giá', 'Đã kiểm tra xe, tiền thu và cách quay lại'],
    'Xe và khoản sửa đã được kiểm tra chưa?', 'Đối chiếu lỗi đã báo, việc thực làm, tiền đã trả và điều kiện bảo hành trên phiếu.'),
  'vehicle:car': guide('Từng bước thu xếp chuyến chở xe', 'Cộng giá chở xe', 'Soạn tin hỏi giá chở',
    ['Đã báo đúng vị trí và tình trạng xe', 'Đã rõ điểm giao, người nhận và tổng giá', 'Đã xác nhận xe, đồ giao kèm và tiền'],
    'Xe đã được nơi đến nhận đủ chưa?', 'Đối chiếu xác nhận nhận xe và đồ giao kèm; kiểm tra thông tin bàn giao cùng khoản tiền đã trả.'),
  'vehicle:service': guide('Từng bước kiểm tra lỗi sau sửa', 'Ghi lỗi sau sửa', 'Soạn tin nhờ kiểm tra',
    ['Đã có phiếu cũ và mô tả lỗi lặp lại', 'Đã rõ phí kiểm tra và phần đề nghị sửa mới', 'Đã nhận kết quả và cách tiệm xử lý tiếp'],
    'Tiệm đã có kết quả kiểm tra lại chưa?', 'Xác nhận theo câu trả lời về lỗi và việc xử lý tiếp; chưa coi việc đã gọi điện là đã sửa xong.'),

  'rent:before-due': guide('Từng bước xin trả tiền trọ nhiều đợt', 'Tính khoản trả trước', 'Soạn tin xin chia đợt',
    ['Đã rõ số còn phải trả và hạn từng khoản', 'Đã tính số trả, ngày trả và phần sinh hoạt', 'Đã rõ khoản được đồng ý và khoản còn chờ'],
    'Các đợt trả tiền đã được chủ trọ đồng ý chưa?', 'Đối chiếu số tiền, ngày trả và phí đã được xác nhận; phần chưa đồng ý vẫn cần hỏi tiếp.'),
  'rent:overdue': guide('Từng bước đối chiếu tiền cọc', 'Ghi cọc và tiền hoàn', 'Soạn tin hỏi tiền cọc',
    ['Đã có thông tin cọc và giấy trả phòng', 'Đã có danh sách từng khoản muốn trừ', 'Đã rõ tiền đã nhận và phần chưa thống nhất'],
    'Tiền cọc hoàn lại đã khớp phần thống nhất chưa?', 'Đối chiếu khoản tiền thực nhận; số còn chờ và khoản trừ chưa được đồng ý được giữ riêng.'),
  'rent:bill-error': guide('Từng bước đối chiếu hóa đơn', 'Kiểm tra phép tính', 'Soạn tin hỏi dòng lệch',
    ['Đã có số liệu đúng kỳ và khoản đã trả', 'Đã chỉ ra dòng lệch và cách tính', 'Đã có trả lời về số cuối và hạn trả'],
    'Hóa đơn và khoản còn phải trả đã rõ chưa?', 'Đối chiếu số công tơ, cách tính và tiền đã trả; khoản chưa thống nhất vẫn cần người xử lý và ngày hỏi tiếp.'),

  'fire-flood:fire': guide('Từng bước thu xếp việc vào lại phòng', 'Ghi giờ được vào lại', 'Soạn tin hỏi giờ vào',
    ['Đã có thông tin từ người chịu trách nhiệm', 'Đã rõ nơi và việc được phép làm', 'Đã lấy đồ cần hoặc có lịch nhận mới'],
    'Lần vào lại và phần còn phải tránh đã rõ chưa?', 'Xác nhận theo người chịu trách nhiệm về giờ vào và việc được làm; lịch còn chờ không có nghĩa đã được vào.'),
  'fire-flood:flood': guide('Từng bước xử lý đồ hư sau ngập', 'Ghi đồ hư và cách xử lý', 'Soạn tin hỏi đồ hư',
    ['Đã ghi đồ hư và người sở hữu', 'Đã rõ đồ được xử lý và đồ phải giữ', 'Đã chốt cách làm và khoản tiền từng nhóm'],
    'Đồ hư đã được xử lý theo phần thống nhất chưa?', 'Đối chiếu kết quả kiểm tra và chi phí; món còn chờ hoặc khoản chưa đồng ý vẫn cần theo dõi riêng.'),
  'fire-flood:after': guide('Từng bước thu xếp chỗ ở trong lúc sửa', 'Ghi chỗ ở và lịch sửa', 'Soạn tin hỏi lịch sửa',
    ['Đã rõ phần phòng chưa dùng và người sửa', 'Đã rõ hỗ trợ và khoản tiền còn cần bàn', 'Đã kiểm tra phòng và chi phí thống nhất'],
    'Chỗ ở, lịch sửa và khoản tiền đã rõ chưa?', 'Đối chiếu chỗ sinh hoạt trong lúc chờ, lịch hỏi tiến độ và thỏa thuận từng khoản; không tự suy ra đã được hoàn tiền.'),

  'sick-alone:mild': guide('Từng bước chuẩn bị đi khám', 'Ghi điều cần hỏi', 'Soạn câu hỏi trước khám',
    ['Đã rõ nơi đến, giờ nhận và giấy cần mang', 'Đã ghi điều cần kể và hỏi bác sĩ', 'Đã hiểu hướng dẫn sau khám và cách hỏi lại'],
    'Hướng dẫn sau khám và phần còn chờ đã rõ chưa?', 'Dựa vào hướng dẫn của cơ sở khám về việc làm tiếp, nhận kết quả và lịch quay lại nếu được dặn.'),
  'sick-alone:worse': guide('Từng bước nhờ kiểm tra BHYT', 'Ghi kết quả tra cứu', 'Soạn câu hỏi BHYT',
    ['Đã cho quầy biết lỗi và giấy đang có', 'Đã rõ nơi nhận kiểm tra và giấy cần thêm', 'Đã có biên nhận và cách hỏi kết quả'],
    'BHYT và khoản thu đã được trả lời rõ chưa?', 'Đối chiếu câu trả lời của bộ phận phụ trách; phần còn xác minh vẫn cần người nhận và ngày hỏi lại.'),
  'sick-alone:alone': guide('Từng bước thu xếp kết quả và lịch hẹn', 'Ghi kết quả và lịch hẹn', 'Soạn câu hỏi lịch hẹn',
    ['Đã rõ kết quả còn chờ và cách nhận', 'Đã rõ việc chuẩn bị cho buổi tiếp theo', 'Đã khớp lịch hẹn và người hỗ trợ cần có'],
    'Kết quả và buổi hẹn tiếp đã được thu xếp chưa?', 'Đối chiếu kết quả được bác sĩ giải thích, lịch tiếp theo và việc cần người hỗ trợ theo hướng dẫn của cơ sở.'),
};

export function incidentGuidePresentation(incidentId: string, caseId: string): IncidentGuidePresentation | undefined {
  const key = incidentId + ':' + caseId;
  return Object.hasOwn(INCIDENT_GUIDE_PRESENTATIONS, key) ? INCIDENT_GUIDE_PRESENTATIONS[key] : undefined;
}

// Keep the engine's priority order while retaining canonical stage IDs and saved progress.
export function incidentGuideStageOrder(definition: IncidentActionDefinition) {
  return definition.workflowNodes.map(node => Number(node.nodeId.slice(node.nodeId.lastIndexOf('action-') + 7)) - 1);
}

// The scroll surface begins behind the app header; reserve both fixed layers.
export function guideScrollMargin(root: HTMLElement, tabsHeight: number) {
  const scroll = root.closest('.mini-app-scroll');
  const header = root.closest('.mini-app-screen')?.querySelector('.mini-app-header');
  const headerInset = scroll && header ? Math.max(0, header.getBoundingClientRect().bottom - scroll.getBoundingClientRect().top) : 0;
  return Math.ceil(headerInset + tabsHeight + 16);
}
