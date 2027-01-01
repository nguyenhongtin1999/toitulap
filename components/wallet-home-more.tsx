'use client';
// Ví · Ba thẻ cuối trang chính (thiết kế lại ngày 1/1/2027): Công cụ của bạn, Sổ tay tiền nhỏ, và thẻ nói Ví giữ ghi chép thế nào. Cùng khung, bảng màu và cỡ chữ với các thẻ
// phía trên (app/wallet-home-cards.css); phần riêng ở app/wallet-home-more.css. Mười tám trang chia hai cỡ cho dễ tìm: sáu trang hay mở là ô màu có hình lớn và một dòng tình
// trạng, mười hai trang còn lại là ô nhỏ nền trung tính. Chỉ trình bày số liệu nơi gọi đưa vào và báo nơi cần mở, không tự tính và không lưu gì.
import type { CSSProperties } from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { Pic } from './wallet-home-cards';
import type { PageTone } from './wallet-page-kit';
import { PAGE_PICTURES, guidePicture } from './wallet-browse-panels';
import { LifeSaveStatus } from './life-workspace';
import { WALLET_APPS, type WalletGuide, type WalletTool } from '../content/wallet-guides';
import { TOOL_EVIDENCE } from '../lib/action-boundaries.mjs';
import { pictureIn, type PictureId } from '../lib/wallet-picture';
import { MAIN_TOOLS, MORE_TOOLS, type MainTool, type ToolLine } from '../lib/wallet-tools';
import '../app/wallet-home-more.css';

const appOf = (id: WalletTool) => WALLET_APPS.find(app => app.id === id)!;
/** Hình và màu của sáu ô lớn. Hình riêng cho chỗ này để không lặp lại chiếc ví, hũ xu ở thẻ Theo ghi chép ngay bên trên. */
const LOOKS: Record<MainTool, readonly [picture: PictureId, tone: PageTone]> = { budget: ['jar', 'yellow'], cash: ['report', 'sky'], recurring: ['due', 'pink'], ledger: ['book', 'mint'], bill: ['register', 'peach'], fund: ['piggy', 'violet'] };
/** Tên ngắn cho vừa một dòng; phần thứ hai chỉ hiện khi đủ chỗ. Trình đọc màn hình vẫn đọc tên đầy đủ của trang. */
const NAMES: Partial<Record<WalletTool, readonly [name: string, more?: string]>> = { recurring: ['Hóa đơn'], group: ['Chia nhóm'], tet: ['Tết'], compare: ['Cân nhắc', ' mua'] };
const More = ({ children }: { children?: string }) => children ? <i>{children}</i> : null;
function ToolName({ id }: { id: WalletTool }) { const [name, more] = NAMES[id] ?? [appOf(id).title]; return <>{name}<More>{more}</More></>; }

/** Hình đặt vừa một khung: cỡ và chỗ đặt tính sẵn theo khung thật của vật, CSS co cả khung theo bề ngang máy. */
function Art({ id, frame, area, corner }: { id: PictureId; frame: readonly [number, number]; area: number; corner?: boolean }) {
  const { width, left, top } = pictureIn(id, frame, area, corner);
  return <span className="wh-box" style={{ '--bw': frame[0], '--bh': frame[1], '--pw': width, '--px': left, '--py': top } as CSSProperties}><Pic id={id} later /></span>;
}

function Tools({ lines, onOpen }: { lines: Record<MainTool, ToolLine>; onOpen: (id: WalletTool) => void }) {
  return <section className="wh-card wh-tools" aria-labelledby="wh-tools">
    <h3 className="wh-title" id="wh-tools">Công cụ của bạn</h3>
    <ul className="wh-main">{MAIN_TOOLS.map(id => { const { title, note } = appOf(id), [picture, tone] = LOOKS[id], { text, more, alert } = lines[id];
      return <li key={id} data-tone={tone}><button type="button" aria-label={`Mở ${title}. ${note}. ${text}${more ?? ''}`} onClick={() => onOpen(id)}><Art id={picture} frame={[82, 70]} area={4700} corner /><b><ToolName id={id} /></b><em data-alert={alert}>{text}<More>{more}</More></em></button></li>; })}</ul>
    <ul className="wh-rest">{MORE_TOOLS.map(id => <li key={id}><button type="button" aria-label={`Mở ${appOf(id).title}. ${appOf(id).note}`} onClick={() => onOpen(id)}><span className="wh-slot"><Art id={PAGE_PICTURES[id]} frame={[54, 50]} area={2250} /></span><span><ToolName id={id} /></span></button></li>)}</ul>
  </section>;
}

/** Mỗi bài là một cuốn sổ mỏng: gáy màu bên trái, hình và tên bài ở bìa. Chạm vào là đọc ngay. */
const COVERS: readonly PageTone[] = ['yellow', 'mint', 'peach'];
/** Hai chữ cuối đi liền nhau: “khả năng” không bị tách ra hai dòng. */
const tied = (title: string) => title.replace(/ (?=\S+$)/, '\u00a0');
function Guides({ guides, total, onOpen, onGuide }: { guides: readonly WalletGuide[]; total: number; onOpen: (id: WalletTool) => void; onGuide: (guide: WalletGuide) => void }) {
  return <section className="wh-card wh-guides" aria-labelledby="wh-guides">
    <div className="wh-head"><h3 className="wh-title" id="wh-guides">Sổ tay tiền nhỏ</h3><button type="button" className="wh-new" data-plain="" aria-label={`Xem cả ${total} bài trong sổ tay`} onClick={() => onOpen('learn')}><More>Xem cả </More>{total} bài</button></div>
    <ul className="wh-books">{guides.map((guide, i) => <li key={guide.id} data-tone={COVERS[i % COVERS.length]}><button type="button" aria-label={`Đọc bài ${guide.title}, ${guide.steps.length} bước. ${guide.note}`} onClick={() => onGuide(guide)}><Art id={guidePicture(guide)} frame={[70, 60]} area={3500} corner /><span><b>{tied(guide.title)}</b><em>{guide.steps.length} bước</em></span></button></li>)}</ul>
  </section>;
}

/** Ví là sổ ghi chép, không phải tài khoản: nói rõ ở cuối trang, kèm nơi đang lưu và nguồn của số liệu. */
function About() {
  return <section className="wh-card wh-about" aria-labelledby="wh-about">
    <div className="wh-vow"><Art id="safe" frame={[74, 62]} area={4400} /><div><h3 id="wh-about">Ví là sổ ghi chép của bạn</h3><p>Không liên kết ngân hàng, không giữ tiền, không thanh toán thay bạn.</p></div></div>
    <LifeSaveStatus group="finance" />
    <details><summary><Info size={18} strokeWidth={2.2} aria-hidden="true" /><span>Về công cụ này</span><ChevronDown size={18} strokeWidth={2.4} aria-hidden="true" /></summary><p>{TOOL_EVIDENCE.finance}</p></details>
  </section>;
}

export function WalletHomeMore({ lines, guides, total, onOpen, onGuide }: {
  lines: Record<MainTool, ToolLine>; /** Vài bài mở đầu sổ tay. */ guides: readonly WalletGuide[]; /** Sổ tay có tất cả bao nhiêu bài. */ total: number;
  onOpen: (id: WalletTool) => void; onGuide: (guide: WalletGuide) => void;
}) {
  return <div className="wh">
    <Tools lines={lines} onOpen={onOpen} />
    <Guides guides={guides} total={total} onOpen={onOpen} onGuide={onGuide} />
    <About />
  </div>;
}
