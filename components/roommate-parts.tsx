'use client';
// Mảnh dùng chung cho năm phần của trang Ở ghép: hình 3D, dòng danh sách có chữ cái, nút lớn trong bảng, ô chọn người, chép và gửi chữ.
// Khung bảng, ô nhập và dòng danh sách lấy từ bento-parts.tsx (lớp tq-, hk-); phần riêng của trang mang lớp og-, ở app/roommate-bento.css.
// Hệ màu theo Color Bento của ScreenBench (MIT © 2026 ScreenBench).
import { useState, type ComponentProps, type ReactNode } from 'react';
import { ArrowUpRight, Check, ChevronRight, Copy, Plus, type LucideIcon } from 'lucide-react';
import { Face, Panel as BentoPanel, Row, Title, order } from './bento-parts';
import type { BentoTone } from '../lib/bento-look';
import type { LifeItem } from '../lib/life-spaces';
import { finishTurn, swapTurn, turnAhead, type BillView, type GuestView, type House, type HouseChanges, type RuleView, type TurnView } from '../lib/shared-home';
import type { BillForm, SpendForm, TurnForm } from '../lib/shared-home-forms';
import { called, calledLow, homeArt, lower, personLook, units, type HomeArt, type TalkId } from '../lib/shared-home-look';

export type Tab = 'home' | 'rules' | 'chores' | 'money' | 'talk';
/** Mọi bảng mở được trên trang; mở chồng thì bảng sau đứng trên, đóng lại là về bảng trước. */
export type Sheet =
  | { kind: 'rule'; id: string } | { kind: 'rule-form'; id: string | null }
  | { kind: 'turn'; id: string } | { kind: 'turn-form'; id: string | null; start?: Partial<TurnForm> } | { kind: 'month'; name: string }
  | { kind: 'bill'; id: string } | { kind: 'bill-form'; id: string | null; start?: Partial<BillForm> }
  | { kind: 'spend'; id: string } | { kind: 'spend-form'; id: string | null; start?: Partial<SpendForm> }
  | { kind: 'owed'; from: string; to: string }
  | { kind: 'guest'; id: string } | { kind: 'guest-form'; id: string | null }
  | { kind: 'person'; name: string } | { kind: 'person-form'; name: string | null; /** Bảng mở tiếp sau khi thêm người xong. */ then?: Sheet }
  | { kind: 'write'; title: string; text: string; talk?: TalkId }
  | { kind: 'add' } | { kind: 'card' } | { kind: 'houses' };
/** Những thứ mọi bảng cần: hai sổ, giờ hiện tại, người trong nhà và các mục đã tính sẵn, cách lưu, cách mở và đóng bảng. */
export type Desk = {
  home: readonly LifeItem[]; money: readonly LifeItem[]; today: string; /** Số phút đã qua trong ngày. */ minutes: number; hour: number;
  house: House; rules: readonly RuleView[]; turns: readonly TurnView[]; bills: readonly BillView[]; guests: readonly GuestView[];
  /** Lưu thay đổi của Sổ nhà và sổ tiền; lời báo luôn kèm nút Hoàn tác, bấm là trở về đúng như trước. */
  save: (changes: HouseChanges, message?: string) => boolean; notify: (message: string) => void;
  open: (sheet: Sheet) => void; back: () => void; /** Thay bảng đang đứng trên cùng bằng bảng khác; `sure` là vừa thêm người xong, khỏi hỏi lại nhà có ai. */ swap: (sheet: Sheet, sure?: boolean) => void;
  /** Sang một phần khác của trang. */ show: (tab: Tab) => void; /** Đóng hết bảng, sang phần Mở lời với đúng chuyện ấy. */ talkAbout: (talk: TalkId) => void; openWallet: () => void; openChores: () => void;
};

/** Khung bảng của trang: như khung chung, hình trên đầu bảng đứng trọn trong khối màu. */
export const Panel = ({ className, ...rest }: ComponentProps<typeof BentoPanel>) => <BentoPanel {...rest} className={className ? `og-panel ${className}` : 'og-panel'} />;
/** Hình 3D; `size` là bề rộng hiện trên màn hình, để trình duyệt tự lấy cỡ ảnh vừa đủ nét. */
export function Art({ name, size }: { name: HomeArt; size: number }) {
  const { large, small, width } = homeArt(name);
  return <img src={large} srcSet={`${small} 192w, ${large} ${width}w`} sizes={`${size}px`} width={size} height={size} alt="" draggable={false} decoding="async" />;
}
export const ArtTile = ({ name, tone, size = 53 }: { name: HomeArt; tone?: BentoTone; size?: number }) => <span className="tq-tile" data-tone={tone} aria-hidden="true"><Art name={name} size={size} /></span>;
/** Chữ cái của một người trên màu riêng; chính mình là chữ B của “Bạn”. */
export const Who = ({ house, name }: { house: House; name: string }) => <Face name={called(house, name)} tone={personLook(house, name).tone} />;
/** Dấu cộng ở cuối dòng, dùng cho gợi ý chạm là điền sẵn. */
export const AddMark = () => <em className="og-plus"><Plus size={19} strokeWidth={2.5} aria-hidden="true" /></em>;

/** Danh sách gợi ý lúc chưa có gì: chạm là mở biểu mẫu đã điền sẵn. */
export const Starts = ({ title, rows }: { title: string; rows: readonly { title: string; note: string; art: HomeArt; tone: BentoTone; onClick: () => void }[] }) => <><Title>{title}</Title>
  <ul className="tq-list">{rows.map((row, i) => <Row key={row.title} i={i} picture={<ArtTile name={row.art} tone={row.tone} />} title={row.title} note={row.note} side={<AddMark />} onClick={row.onClick} />)}</ul></>;
/** Một việc làm tiếp trong bảng: biểu tượng, tên, dòng giải thích. */
export const Go = ({ Icon, title, note, onClick }: { Icon: LucideIcon; title: string; note?: string; onClick: () => void }) => <button type="button" className="og-go" onClick={onClick}><Icon size={21} strokeWidth={2.2} aria-hidden="true" /><span><strong>{title}</strong>{note && <small>{note}</small>}</span><ChevronRight size={20} strokeWidth={2.3} aria-hidden="true" /></button>;
/** Lối sang trang khác của app, nằm cuối phần. */
export const Out = ({ title, note, onClick }: { title: string; note: string; onClick: () => void }) => <button type="button" className="og-out" onClick={onClick}><span><strong>{title}</strong><small>{note}</small></span><ArrowUpRight size={20} strokeWidth={2.3} aria-hidden="true" /></button>;

/** Chọn người trong nhà: một người, hoặc nhiều người khi `value` là danh sách. */
export function People({ desk, label, value, onPick, extra = [] }: { desk: Desk; label: string; value: string | readonly string[]; onPick: (name: string) => void; /** Người đã dọn đi nhưng còn trong khoản cũ. */ extra?: readonly string[] }) {
  const { house } = desk, names = [...house.people, ...extra.filter(name => !house.people.includes(name))];
  return <div className="hk-fill"><p className="hk-label">{label}</p><div className="og-who" role="group" aria-label={label}>{names.map(name => <button type="button" key={name} aria-pressed={typeof value === 'string' ? value === name : value.includes(name)} onClick={() => onPick(name)}><Who house={house} name={name} /><span>{called(house, name)}</span></button>)}</div></div>;
}

/** Ghi xong một lượt việc nhà; lời báo nói luôn lượt sau tới ai. */
export const finish = (desk: Desk, view: TurnView) => desk.save(finishTurn(view, desk.home, desk.today), units(`${called(desk.house, view.who)} ${lower(view.turn.title)} xong. Lượt sau tới ${calledLow(desk.house, turnAhead(view, 1, desk.today).who)}.`));
export const swapWithNext = (desk: Desk, view: TurnView) => desk.save(swapTurn(view), `Đã đổi: ${calledLow(desk.house, turnAhead(view, 1, desk.today).who)} làm trước, ${calledLow(desk.house, view.who)} làm lượt sau.`);
export const DoneButton = ({ desk, view }: { desk: Desk; view: TurnView }) => <button type="button" className="tq-main" onClick={() => finish(desk, view)}><Check size={19} strokeWidth={2.5} aria-hidden="true" />Xong rồi</button>;

/** Nút chép: chép được thì nút tự đổi chữ một lúc. */
export function CopyButton({ text, desk, className = 'tq-soft', children = 'Chép' }: { text: string; desk: Desk; className?: string; children?: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(text.replace(/\u00a0/g, ' ')); setCopied(true); setTimeout(() => setCopied(false), 2400); } catch { desk.notify('Chưa chép được. Nhấn giữ vào chữ để chép.'); } };
  return <button type="button" className={className} disabled={!text.trim()} onClick={copy}>{copied ? <Check size={18} strokeWidth={2.6} aria-hidden="true" /> : <Copy size={18} strokeWidth={2.3} aria-hidden="true" />}<span role="status">{copied ? 'Đã chép' : children}</span></button>;
}
/** Bốn lượt tới của một việc: ai, ngày nào. */
export const Ahead = ({ desk, view, when }: { desk: Desk; view: TurnView; when: (day: string, step: number) => string }) => <ol className="og-ahead">{[0, 1, 2, 3].slice(0, Math.max(2, Math.min(4, view.people.length + 1))).map(step => { const { who, day } = turnAhead(view, step, desk.today); return <li key={step} data-now={step === 0 || undefined} style={order(step)}><Who house={desk.house} name={who} /><strong>{called(desk.house, who)}</strong><small>{when(day, step)}</small></li>; })}</ol>;
