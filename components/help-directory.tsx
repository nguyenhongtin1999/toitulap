'use client';
import {Phone,ExternalLink} from 'lucide-react';
import {LifeDialog} from './life-dialog';

const SOURCE='https://xaydungchinhsach.chinhphu.vn/tong-dai-so-112-tiep-nhan-24-7-cac-thong-tin-ve-su-co-thien-tai-tham-hoa-119250902150528929.htm';
export function HelpDirectory({onClose}:{onClose:()=>void}){
 return <LifeDialog title="Kênh trợ giúp" onClose={onClose}>
  <section className="life-card"><span className="life-eyebrow">KHẨN CẤP · VIỆT NAM</span><h3>Tổng đài 112</h3><p>Tiếp nhận 24/7 thông tin sự cố, thiên tai, thảm họa và tình huống nguy cấp cần trợ giúp.</p><a className="life-primary help-call" href="tel:112"><Phone size={18}/>Mở trình gọi 112</a><p className="life-caption">Bạn thực hiện cuộc gọi trên thiết bị. App không biết cuộc gọi đã kết nối và không tự gửi vị trí.</p><a href={SOURCE} target="_blank" rel="noreferrer" className="life-text-button">Nguồn: Báo điện tử Chính phủ <ExternalLink size={14}/></a><small>Đối chiếu ngày 29/09/2026</small></section>
  <section className="life-card"><h3>Việc không khẩn cấp</h3><p>Liên hệ người bạn tin cậy, chủ trọ hoặc đơn vị đang cung cấp dịch vụ. Với ngân hàng, dùng kênh được ghi trong ứng dụng hoặc trang chính thức của ngân hàng.</p><p className="life-caption">Chưa có dịch vụ nhận xử lý hoặc đặt thợ qua Tôi Tự Lập.</p></section>
  <p className="life-caption">Nếu đang ngoài Việt Nam, hãy dùng số trợ giúp khẩn cấp tại nơi bạn đang ở.</p>
 </LifeDialog>;
}
