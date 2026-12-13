'use client';
import {useEffect, useRef} from 'react';
import {PhoneCall, ShieldAlert, ArrowUpRight, ChevronLeft} from 'lucide-react';
import type {IncidentSafetyKind} from '../lib/incident-action-types';

const emergencySource = 'https://xaydungchinhsach.chinhphu.vn/tong-dai-112-tiep-nhan-thong-tin-ve-su-co-thien-tai-tham-hoa-11925091521172236.htm';
const numberSource = 'https://congbao.chinhphu.vn/tai-ve-van-ban-so-04-vbhn-btttt-36965-40179';
const gasSource = 'https://pccc-congan.hochiminhcity.gov.vn/w/xu-ly-dung-cach-khi-ro-ri-khi-gas-va-2611161001';
const safety = {
  general: {title: 'Ưu tiên đến nơi an toàn.', instruction: 'Nếu có nguy hiểm, tìm sự hỗ trợ trực tiếp. Gọi từ vị trí an toàn và nói rõ nơi xảy ra sự việc.', number: '112', service: 'Sự cố, thiên tai, cứu nạn'},
  fire: {title: 'Có cháy hoặc khói nguy hiểm.', instruction: 'Báo cho người xung quanh và di chuyển theo lối thoát an toàn nếu có thể. Không quay lại lấy đồ. Gọi 114 từ nơi an toàn và làm theo hướng dẫn của lực lượng hỗ trợ.', number: '114', service: 'Chữa cháy và cứu nạn'},
  gas: {title: 'Nghi có khí gas rò rỉ.', instruction: 'Không bật hoặc tắt công tắc, thiết bị điện và không dùng điện thoại trong khu vực nghi rò rỉ. Đưa người ra xa. Gọi 114 từ nơi an toàn nếu không kiểm soát được rò rỉ, có mùi nồng hoặc có cháy.', number: '114', service: 'Chữa cháy và cứu nạn'},
  flood: {title: 'Nước ngập hoặc mắc kẹt.', instruction: 'Tránh khu vực có điện, nước chảy xiết và nơi chưa được xác nhận an toàn. Tìm hỗ trợ tại chỗ; không quay lại lấy tài sản. Báo vị trí và tình trạng của bạn cho bộ phận cứu nạn.', number: '112', service: 'Sự cố, thiên tai, cứu nạn'},
  medical: {title: 'Cần hỗ trợ y tế khẩn cấp.', instruction: 'Nếu khó thở, bất tỉnh hoặc có dấu hiệu nguy hiểm, gọi 113, 115 hoặc nhờ người gần đó gọi giúp. Nói rõ vị trí, tình trạng và làm theo hướng dẫn của nhân viên cấp cứu.', number: '115', service: 'Cấp cứu y tế'},
  violence: {title: 'Đang có đe dọa hoặc bạo lực.', instruction: 'Đến nơi an toàn nếu có thể và tìm người hỗ trợ trực tiếp. Gọi 113 khi cần công an can thiệp. Không đối đầu nếu việc đó làm tăng nguy hiểm.', number: '113', service: 'Công an'},
} as const;

export function IncidentSafetyPanel({kind = 'general', onSelect, onLeave, onHelp}: {kind?: IncidentSafetyKind; onSelect?: (kind: IncidentSafetyKind) => void; onLeave?: () => void; onHelp: () => void}) {
  const item = safety[kind];
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {heading.current?.focus({preventScroll: true}); heading.current?.scrollIntoView({block: 'nearest', behavior: 'auto'});}, [kind]);
  return <section className="sab-safety" data-mode="safety" role="region" aria-label="Trợ giúp khi có nguy hiểm">
    <span className="sab-eyebrow"><ShieldAlert size={16} aria-hidden="true"/>ƯU TIÊN AN TOÀN</span>
    <h2 ref={heading} tabIndex={-1}>{item.title}</h2><p>{item.instruction}</p>
    <a className="sab-call" href={'tel:' + item.number}><PhoneCall size={22} aria-hidden="true"/><span>Mở trình gọi {item.number}<small>{item.service}</small></span><ArrowUpRight size={20} aria-hidden="true"/></a>
    <p className="sab-caption">Bạn tự xác nhận cuộc gọi trên thiết bị. Ứng dụng không gọi thay hoặc ghi nhận đã có người đến.</p>
    {onSelect && <div className="sab-safety-options" aria-label="Chọn trợ giúp phù hợp">{(Object.keys(safety) as IncidentSafetyKind[]).map(value => <button key={value} type="button" aria-pressed={kind === value} onClick={() => onSelect(value)}>{value === 'gas' ? 'Mùi gas' : value === 'fire' ? 'Cháy / khói' : value === 'flood' ? 'Ngập / cứu nạn' : value === 'medical' ? 'Cấp cứu' : value === 'violence' ? 'Đe dọa / bạo lực' : 'Trợ giúp khác'}</button>)}</div>}
    <button type="button" className="sab-secondary" onClick={onHelp}>Danh bạ và kênh hỗ trợ khác<ArrowUpRight size={16} aria-hidden="true"/></button>
    <p className="sab-caption">Các số trên dùng tại Việt Nam. Ở nước khác, dùng số khẩn cấp địa phương.</p>
    <details><summary>Nguồn và phạm vi hướng dẫn</summary><p>Chỉ dẫn ban đầu để tìm trợ giúp, không thay thế người ứng cứu tại chỗ. Đối chiếu kênh liên hệ ngày 13/12/2026. Từ 01/11/2026, tổng đài 113 cũng tiếp nhận cấp cứu y tế; gọi 115 vẫn được trong giai đoạn chuyển tiếp.</p><a href={emergencySource} target="_blank" rel="noreferrer">Cổng TTĐT Chính phủ · Tổng đài 112</a><a href={numberSource} target="_blank" rel="noreferrer">Công báo Chính phủ · 113, 114, 115</a><a href="https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/11/42-byt.signed.pdf" target="_blank" rel="noreferrer">Bộ Y tế · Thông tư 42/2026/TT-BYT (113 tiếp nhận cấp cứu)</a><a href={gasSource} target="_blank" rel="noreferrer">Cảnh sát PCCC TP.HCM · Cháy và rò rỉ gas</a></details>
    {onLeave && <button type="button" className="sab-text-button" onClick={onLeave}><ChevronLeft size={16} aria-hidden="true"/>Tôi đã ở nơi an toàn · quay lại</button>}
  </section>;
}
