'use client';
// Các mẫu thẻ ở đầu trang Cài đặt và hoạt động: thẻ tài khoản (đã đăng nhập) và thẻ xem thử (chưa đăng nhập).
// App dùng mẫu ghi trong LIVE_ACCOUNT_CARD. Các mẫu còn lại nằm ở trang Quản trị nội dung, mục Thẻ tài khoản, để dùng lại sau.
// Kiểu chữ và màu của từng mẫu nằm trong app/accounts.css (lớp acd1, acd2, ...).
import { useEffect, useState, type ReactNode } from 'react';
import { Apple, BadgeCheck, Check, ChevronRight, Clock3, CloudUpload, ImageIcon, KeyRound, LogIn, Mail, MonitorSmartphone, Phone, ShieldCheck, UserRound, UserRoundCog, type LucideIcon } from 'lucide-react';

export type MemberCardData = {
  name: string; contact: string; provider: string;
  /** "22:05, 20/12", hoặc "Chưa có" khi chưa lưu lần nào. */
  savedAt: string;
  /** "22:05", hoặc chuỗi rỗng khi chưa lưu lần nào. */
  savedClock: string;
  status: string; syncTitle: string; syncDetail: string; SyncIcon: LucideIcon;
  admin: boolean; avatar: ReactNode; onManage: () => void;
};
export type GuestCardData = { onLogin: () => void; onRegister: () => void };
type CardProps<T> = { data: T; className?: string };
export type AccountCardDesign = {
  id: string; name: string; note: string;
  Member: (props: CardProps<MemberCardData>) => ReactNode;
  Guest: (props: CardProps<GuestCardData>) => ReactNode;
};

const GUEST_TITLE = 'Bạn đang xem thử', GUEST_TEXT = 'Đăng nhập để lưu và tiếp tục trên thiết bị khác.';
const cx = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(' ');
const roleLabel = (admin: boolean) => admin ? 'Tài khoản Admin' : 'Tài khoản của bạn';

function MemberCard({ id, data, className, children }: { id: string; data: MemberCardData; className?: string; children: ReactNode }) {
  return <section className={cx('acd', 'acd' + id, 'is-member', 'sync-' + data.status, className)} aria-label="Tài khoản và trạng thái đồng bộ">{children}</section>;
}
function GuestCard({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  return <section className={cx('acd', 'acd' + id, 'is-guest', className)} aria-label="Trạng thái tài khoản">{children}</section>;
}
function Avatar({ data, className }: { data: MemberCardData; className: string }) {
  return <span className={cx('acd-av account-summary-monogram', className)} aria-hidden="true">{data.avatar}</span>;
}
function Verified({ className }: { className: string }) {
  return <span className={className} role="img" aria-label="Tài khoản đã xác minh"><ShieldCheck size={18} aria-hidden="true"/></span>;
}
function SyncChip({ data }: { data: MemberCardData }) {
  return <span className="acd-sync" role="status"><data.SyncIcon size={16} aria-hidden="true"/>{data.syncTitle}</span>;
}
/** Dòng giải thích khi chưa đồng bộ xong (đang lưu, chờ lưu, lỗi, hai phiên khác nhau). */
function SyncDetail({ data }: { data: MemberCardData }) {
  return data.status === 'saved' ? null : <p className="acd-detail"><data.SyncIcon size={16} aria-hidden="true"/><span>{data.syncDetail}</span></p>;
}
function Login({ data, icon }: { data: GuestCardData; icon?: boolean }) {
  return <button type="button" className="acd-btn acd-sun" onClick={data.onLogin}>{icon && <LogIn size={18} aria-hidden="true"/>}Đăng nhập</button>;
}
function Register({ data }: { data: GuestCardData }) {
  return <button type="button" className="acd-btn acd-ghost" onClick={data.onRegister}>Đăng ký</button>;
}
function RegisterLink({ data }: { data: GuestCardData }) {
  return <button type="button" className="acd-link" onClick={data.onRegister}>Chưa có tài khoản? <b>Đăng ký</b></button>;
}
const savedChip = (data: MemberCardData) => data.savedClock ? data.savedAt : 'Chưa lưu';

/* Mẫu 1 · Nắng góc */
function Member1({ data, className }: CardProps<MemberCardData>) {
  return <MemberCard id="1" data={data} className={className}>
    <div className="acd1-top"><span className="acd1-ring"><Avatar data={data} className="acd1-av"/></span>
      <div className="acd1-id"><small>{roleLabel(data.admin)}</small><strong className="acd-ell">{data.name}</strong><span className="acd-ell" title={data.contact}>{data.contact}</span></div>
      <Verified className="acd1-shield"/></div>
    <div className="acd1-row"><SyncChip data={data}/><span className="acd1-meta">{data.provider} · {data.savedClock ? `Lưu ${data.savedAt}` : 'Chưa có mốc lưu'}</span></div>
    <SyncDetail data={data}/>
    <button type="button" className="acd1-manage" onClick={data.onManage}><span>Quản lý tài khoản</span><ChevronRight size={18} aria-hidden="true"/></button>
  </MemberCard>;
}
function Guest1({ data, className }: CardProps<GuestCardData>) {
  return <GuestCard id="1" className={className}>
    <div className="acd1-top"><span className="acd-y acd1-badge" aria-hidden="true"><UserRound size={24}/></span>
      <div className="acd1-id"><strong>{GUEST_TITLE}</strong><p>{GUEST_TEXT}</p></div></div>
    <div className="acd-pair"><Login data={data}/><Register data={data}/></div>
  </GuestCard>;
}

/* Mẫu 2 · Dải nắng */
function Member2({ data, className }: CardProps<MemberCardData>) {
  return <MemberCard id="2" data={data} className={className}>
    <div className="acd2-band"><b>{roleLabel(data.admin)}</b><Verified className="acd2-shield"/></div>
    <div className="acd2-body"><Avatar data={data} className="acd2-av"/>
      <div className="acd2-id"><strong className="acd-ell">{data.name}</strong><span className="acd-ell" title={data.contact}>{data.contact}</span></div></div>
    <div className="acd2-chips"><SyncChip data={data}/><span className="acd2-chip"><KeyRound size={15} aria-hidden="true"/>{data.provider}</span><span className="acd2-chip"><Clock3 size={15} aria-hidden="true"/>{savedChip(data)}</span></div>
    <SyncDetail data={data}/>
    <button type="button" className="acd2-manage" onClick={data.onManage}><UserRoundCog size={18} aria-hidden="true"/>Quản lý tài khoản</button>
  </MemberCard>;
}
function Guest2Main({ data }: { data: GuestCardData }) {
  return <div className="acd2-gbody"><strong>{GUEST_TITLE}</strong><p>{GUEST_TEXT}</p>
    <div className="acd-pair"><Login data={data}/><Register data={data}/></div></div>;
}
function Guest2Body({ data }: { data: GuestCardData }) {
  return <>
    <div className="acd2-band" aria-hidden="true"><b>Tôi Tự Lập</b>
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cò Vàng nhỏ có sẵn trong app */}
      <img className="acd2-mascot" src="/island-co-vang.webp" alt="" width={120} height={120} decoding="async" draggable={false}/></div>
    <Guest2Main data={data}/>
  </>;
}
function Guest2({ data, className }: CardProps<GuestCardData>) {
  return <GuestCard id="2" className={className}><Guest2Body data={data}/></GuestCard>;
}

/* Mẫu 3 · Thẻ ví */
/** icons: thêm biểu tượng nhỏ trước tên ba ô (chìa khoá, đồng hồ, biểu tượng đồng bộ theo trạng thái), như mẫu 183. */
function Member3Body({ data, icons }: { data: MemberCardData; icons?: boolean }) {
  const ic = { size: 14, strokeWidth: 2.2, 'aria-hidden': true } as const;
  return <>
    <div className="acd3-pass">
      <div className="acd3-head"><span className="acd3-brand">Tôi Tự Lập</span><span className="acd3-tags">{data.admin && <span className="acd3-tag">Admin</span>}<span className="acd3-tag"><BadgeCheck size={15} aria-hidden="true"/>Đã xác minh</span></span></div>
      <div className="acd3-id"><Avatar data={data} className="acd3-av"/><div><strong className="acd-ell">{data.name}</strong><span className="acd-ell" title={data.contact}>{data.contact}</span></div></div>
      <dl className="acd3-fields">
        <div><dt>{icons && <KeyRound className="acd3-ic acd3-ic-key" {...ic}/>}Đăng nhập</dt><dd>{data.provider}</dd></div>
        <div><dt>{icons && <Clock3 className="acd3-ic acd3-ic-clock" {...ic}/>}Lưu gần nhất</dt><dd>{data.savedAt}</dd></div>
        <div><dt>{icons && <data.SyncIcon className="acd3-ic acd3-ic-sync" {...ic}/>}Trạng thái</dt><dd><span role="status">{data.syncTitle}</span></dd></div>
      </dl>
    </div>
    <SyncDetail data={data}/>
    <button type="button" className="acd3-manage" onClick={data.onManage}><span>Quản lý tài khoản</span><ChevronRight size={18} aria-hidden="true"/></button>
  </>;
}
function Member3({ data, className }: CardProps<MemberCardData>) {
  return <MemberCard id="3" data={data} className={className}><Member3Body data={data}/></MemberCard>;
}
function Guest3({ data, className }: CardProps<GuestCardData>) {
  return <GuestCard id="3" className={className}>
    <div className="acd3-pass acd3-blank">
      <div className="acd3-head"><span className="acd3-brand">Tôi Tự Lập</span><span className="acd3-tag">Chưa đăng nhập</span></div>
      <div className="acd3-id">
        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cò Vàng nhỏ có sẵn trong app */}
        <img className="acd3-mascot" src="/co-vang-head-v1.webp" alt="" width={54} height={54} decoding="async" draggable={false}/>
        <div><strong>{GUEST_TITLE}</strong><p>{GUEST_TEXT}</p></div></div>
    </div>
    <div className="acd-pair"><Login data={data}/><Register data={data}/></div>
  </GuestCard>;
}

/* Mẫu 4 · Gọn như Cài đặt */
function Member4({ data, className }: CardProps<MemberCardData>) {
  const saved = data.status === 'saved';
  return <MemberCard id="4" data={data} className={className}>
    <button type="button" className="acd4-main" onClick={data.onManage} aria-label={`Quản lý tài khoản: ${data.name}`}>
      <Avatar data={data} className="acd4-av"/><span className="acd4-id"><strong className="acd-ell">{data.name}</strong><span className="acd-ell">{data.contact}</span></span><ChevronRight size={20} aria-hidden="true"/></button>
    <div className="acd4-status"><span className="acd4-dot" aria-hidden="true">{saved ? <Check size={13} strokeWidth={3}/> : <data.SyncIcon size={13} strokeWidth={2.6}/>}</span>
      <span role="status"><strong>{data.syncTitle}</strong>{saved && data.savedClock ? ` lúc ${data.savedClock}` : ''}</span><em>{data.provider}</em></div>
    <SyncDetail data={data}/>
  </MemberCard>;
}
function Guest4({ data, className }: CardProps<GuestCardData>) {
  return <GuestCard id="4" className={className}>
    <div className="acd4-guest"><span className="acd-y acd4-gav" aria-hidden="true"><UserRound size={26}/></span>
      <div className="acd4-id"><strong>{GUEST_TITLE}</strong><p>{GUEST_TEXT}</p></div></div>
    <div className="acd4-actions"><Login data={data} icon/><RegisterLink data={data}/></div>
  </GuestCard>;
}

/* Mẫu 5 · Ba ô thông tin */
function Member5({ data, className }: CardProps<MemberCardData>) {
  return <MemberCard id="5" data={data} className={className}>
    <div className="acd5-head"><Avatar data={data} className="acd5-av"/>
      <div className="acd5-id"><small>{roleLabel(data.admin)}</small><strong className="acd-ell">{data.name}</strong><span className="acd-ell" title={data.contact}>{data.contact}</span></div>
      <Verified className="acd5-shield"/></div>
    <div className="acd5-tiles">
      <div className="acd5-sync"><data.SyncIcon size={19} aria-hidden="true"/><small>Đồng bộ</small><b role="status">{data.status === 'saved' ? 'Đã lưu' : data.syncTitle}</b></div>
      <div><KeyRound size={19} aria-hidden="true"/><small>Đăng nhập</small><b>{data.provider}</b></div>
      <div><Clock3 size={19} aria-hidden="true"/><small>Lần lưu</small><b>{data.savedClock || 'Chưa có'}</b></div>
    </div>
    <SyncDetail data={data}/>
    <button type="button" className="acd-btn acd5-manage" onClick={data.onManage}><UserRoundCog size={18} aria-hidden="true"/>Quản lý tài khoản</button>
  </MemberCard>;
}
function Guest5({ data, className }: CardProps<GuestCardData>) {
  return <GuestCard id="5" className={className}>
    <div className="acd5-head"><span className="acd-y acd5-badge" aria-hidden="true"><UserRound size={24}/></span>
      <div className="acd5-id"><strong>{GUEST_TITLE}</strong><p>Dữ liệu xem thử chỉ nằm trên máy này.</p></div></div>
    <div className="acd5-tiles acd5-two"><div><CloudUpload size={19} aria-hidden="true"/><b>Lưu vào tài khoản</b></div><div><MonitorSmartphone size={19} aria-hidden="true"/><b>Mở trên máy khác</b></div></div>
    <div className="acd-pair"><Login data={data}/><Register data={data}/></div>
  </GuestCard>;
}

/* Mẫu 10 · Hồ sơ ở giữa */
function Member10({ data, className }: CardProps<MemberCardData>) {
  return <MemberCard id="10" data={data} className={className}>
    <Verified className="acd10-shield"/>
    <span className="acd10-ring"><Avatar data={data} className="acd10-av"/></span>
    <small>{roleLabel(data.admin)}</small><strong className="acd10-name">{data.name}</strong><span className="acd10-mail acd-ell" title={data.contact}>{data.contact}</span>
    <div className="acd10-chips"><SyncChip data={data}/><span className="acd10-chip"><KeyRound size={15} aria-hidden="true"/>{data.provider}</span><span className="acd10-chip"><Clock3 size={15} aria-hidden="true"/>{savedChip(data)}</span></div>
    <SyncDetail data={data}/>
    <button type="button" className="acd-btn acd10-manage" onClick={data.onManage}>Quản lý tài khoản</button>
  </MemberCard>;
}
function Guest10({ data, className }: CardProps<GuestCardData>) {
  return <GuestCard id="10" className={className}>
    {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cò Vàng nhỏ có sẵn trong app */}
    <img className="acd10-mascot" src="/co-vang-head-v1.webp" alt="" width={84} height={84} decoding="async" draggable={false}/>
    <strong className="acd10-name">{GUEST_TITLE}</strong><p>{GUEST_TEXT}</p>
    <div className="acd10-stack"><Login data={data}/><RegisterLink data={data}/></div>
  </GuestCard>;
}

/* Mẫu 41 · Thẻ ví loang tinh chỉnh: nền màu loang tím nhạt, bạc hà, vàng nhạt; ba ô thông tin trong một dải kính trắng */
function Member41({ data, className }: CardProps<MemberCardData>) {
  return <MemberCard id="41" data={data} className={className}>
    <div className="acd41-pass">
      <div className="acd41-head"><span className="acd41-brand">Tôi Tự Lập</span><span className="acd41-tags">{data.admin && <span className="acd41-tag">Admin</span>}<span className="acd41-tag"><BadgeCheck size={15} aria-hidden="true"/>Đã xác minh</span></span></div>
      <div className="acd41-id"><Avatar data={data} className="acd41-av"/><div><strong className="acd-ell">{data.name}</strong><span className="acd-ell" title={data.contact}>{data.contact}</span></div></div>
      <dl className="acd41-fields"><div><dt>Đăng nhập</dt><dd>{data.provider}</dd></div><div><dt>Lưu gần nhất</dt><dd>{data.savedAt}</dd></div><div><dt>Trạng thái</dt><dd><span role="status">{data.syncTitle}</span></dd></div></dl>
    </div>
    <SyncDetail data={data}/>
    <button type="button" className="acd41-manage" onClick={data.onManage}><span>Quản lý tài khoản</span><ChevronRight size={18} aria-hidden="true"/></button>
  </MemberCard>;
}
function Guest41({ data, className }: CardProps<GuestCardData>) {
  return <GuestCard id="41" className={className}>
    <div className="acd41-pass">
      <div className="acd41-head"><span className="acd41-brand">Tôi Tự Lập</span><span className="acd41-tag">Chưa đăng nhập</span></div>
      <div className="acd41-id">
        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cò Vàng nhỏ có sẵn trong app */}
        <img className="acd41-mascot" src="/co-vang-head-v1.webp" alt="" width={56} height={56} decoding="async" draggable={false}/>
        <div><strong>{GUEST_TITLE}</strong><p>{GUEST_TEXT}</p></div></div>
    </div>
    <div className="acd-pair"><Login data={data}/><Register data={data}/></div>
  </GuestCard>;
}

/* Mẫu 43 · Kính nổi: tấm kính mờ nổi trên nền màu loang, chứa tên và ba ô thông tin.
   Mẫu 113 dùng đúng phần ruột này (lớp acd43) và chỉ đổi viền tấm kính. */
function Head43({ data }: { data: MemberCardData }) {
  return <div className="acd43-head"><span className="acd43-brand">Tôi Tự Lập</span><span className="acd43-tags">{data.admin && <span className="acd43-tag">Admin</span>}<span className="acd43-tag"><BadgeCheck size={15} aria-hidden="true"/>Đã xác minh</span></span></div>;
}
function Who43({ data }: { data: MemberCardData }) {
  return <>
    <div className="acd43-id"><Avatar data={data} className="acd43-av"/><div><strong className="acd-ell">{data.name}</strong><span className="acd-ell" title={data.contact}>{data.contact}</span></div></div>
    <dl className="acd43-fields"><div><dt>Đăng nhập</dt><dd>{data.provider}</dd></div><div><dt>Lưu gần nhất</dt><dd>{data.savedAt}</dd></div><div><dt>Trạng thái</dt><dd><span role="status">{data.syncTitle}</span></dd></div></dl>
  </>;
}
function Manage43({ data }: { data: MemberCardData }) {
  return <button type="button" className="acd43-manage" onClick={data.onManage}><span>Quản lý tài khoản</span><ChevronRight size={18} aria-hidden="true"/></button>;
}
function Member43Body({ data }: { data: MemberCardData }) {
  return <><Head43 data={data}/><div className="acd43-glass"><Who43 data={data}/></div><SyncDetail data={data}/><Manage43 data={data}/></>;
}
function Guest43Body({ data }: { data: GuestCardData }) {
  return <>
    <div className="acd43-head"><span className="acd43-brand">Tôi Tự Lập</span><span className="acd43-tag">Chưa đăng nhập</span></div>
    <div className="acd43-glass">
      <div className="acd43-id">
        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cò Vàng nhỏ có sẵn trong app */}
        <img className="acd43-mascot" src="/co-vang-head-v1.webp" alt="" width={54} height={54} decoding="async" draggable={false}/>
        <div><strong>{GUEST_TITLE}</strong><p>{GUEST_TEXT}</p></div></div>
    </div>
    <div className="acd-pair"><Login data={data}/><Register data={data}/></div>
  </>;
}
function Member43({ data, className }: CardProps<MemberCardData>) {
  return <MemberCard id="43" data={data} className={className}><Member43Body data={data}/></MemberCard>;
}
function Guest43({ data, className }: CardProps<GuestCardData>) {
  return <GuestCard id="43" className={className}><Guest43Body data={data}/></GuestCard>;
}

/* Mẫu 103 · Kính trọn thẻ: dùng lại mẫu 43 (lớp acd43); tên app, ảnh, thông tin và nút quản lý nằm gọn trong một tấm kính, nền loang chỉ còn là khung */
function Member103({ data, className }: CardProps<MemberCardData>) {
  return <MemberCard id="103" data={data} className={cx('acd43', className)}>
    <div className="acd43-glass"><Head43 data={data}/><Who43 data={data}/><SyncDetail data={data}/><Manage43 data={data}/></div>
  </MemberCard>;
}
function Guest103({ data, className }: CardProps<GuestCardData>) {
  return <GuestCard id="103" className={cx('acd43', className)}>
    <div className="acd43-glass">
      <div className="acd43-head"><span className="acd43-brand">Tôi Tự Lập</span><span className="acd43-tag">Chưa đăng nhập</span></div>
      <div className="acd43-id">
        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cò Vàng nhỏ có sẵn trong app */}
        <img className="acd43-mascot" src="/co-vang-head-v1.webp" alt="" width={54} height={54} decoding="async" draggable={false}/>
        <div><strong>{GUEST_TITLE}</strong><p>{GUEST_TEXT}</p></div></div>
      <div className="acd-pair"><Login data={data}/><Register data={data}/></div>
    </div>
  </GuestCard>;
}

/* Mẫu 113 · Kính viền loang: bố cục mẫu 43, viền tấm kính chuyển màu tím nhạt, bạc hà, vàng, đào như mẫu 47 */
function Member113({ data, className }: CardProps<MemberCardData>) {
  return <MemberCard id="113" data={data} className={cx('acd43', className)}><Member43Body data={data}/></MemberCard>;
}
function Guest113({ data, className }: CardProps<GuestCardData>) {
  return <GuestCard id="113" className={cx('acd43', className)}><Guest43Body data={data}/></GuestCard>;
}

/* Mẫu 132 · Vàng chanh: bố cục mẫu 3 (đã đăng nhập) và mẫu 2 (xem thử), màu vàng chanh nhạt; tên ô, nhãn và mũi tên màu xanh ngọc */
function Member132({ data, className }: CardProps<MemberCardData>) {
  return <MemberCard id="132" data={data} className={cx('acd3', className)}><Member3Body data={data}/></MemberCard>;
}
function Guest132({ data, className }: CardProps<GuestCardData>) {
  return <GuestCard id="132" className={cx('acd2', className)}><Guest2Body data={data}/></GuestCard>;
}

/* Mẫu 141 · Vàng vừa: bố cục mẫu 3 và mẫu 2, màu vàng nằm giữa bản gốc và các mẫu vàng nhạt */
function Member141({ data, className }: CardProps<MemberCardData>) {
  return <MemberCard id="141" data={data} className={cx('acd3', className)}><Member3Body data={data}/></MemberCard>;
}
function Guest141({ data, className }: CardProps<GuestCardData>) {
  return <GuestCard id="141" className={cx('acd2', className)}><Guest2Body data={data}/></GuestCard>;
}

/* Mẫu 142 · Thẻ ví vàng chanh: thẻ tài khoản mẫu 141 với đúng nền vàng chanh của thẻ xem thử mẫu 132; thẻ xem thử dùng chung mẫu 132 */
function Member142({ data, className }: CardProps<MemberCardData>) {
  return <MemberCard id="142" data={data} className={cx('acd3', className)}><Member3Body data={data}/></MemberCard>;
}

/* Mẫu 183 · Hào quang: nền vàng chanh của mẫu 142 (dùng chung lớp acd142); ảnh có viền trắng và quầng sáng vàng như mẫu 181;
   nhãn Đã xác minh nền trắng dấu xanh lá; ba biểu tượng trước tên ô màu tím, lam, xanh lá. Thẻ xem thử dùng chung mẫu 132 */
function Member183({ data, className }: CardProps<MemberCardData>) {
  return <MemberCard id="183" data={data} className={cx('acd3 acd142', className)}><Member3Body data={data} icons/></MemberCard>;
}

/* Mẫu 194 · Dải chanh trình chiếu: thẻ xem thử mẫu 132 (dùng chung lớp acd132) có trình chiếu dưới chữ Tôi Tự Lập.
   Trang 1: cách đăng nhập (Google, Apple, email, điện thoại); trang 2: các điều có khi đăng nhập. Mỗi trang 4 giây, chuyển bằng mờ dần và trượt nhẹ.
   Dừng khi rê chuột lên trình chiếu và khi tab bị ẩn. Khi máy hoặc app bật giảm chuyển động, trang vẫn đổi nhưng đổi ngay, không có hiệu ứng.
   Biểu tượng Apple: trên iPhone, iPad và Mac dùng ký tự  (U+F8FF) của chính phông chữ hệ thống, nên hiện giống hệt khi gõ ký tự này;
   app không vẽ hay chép logo. Máy khác (Android, Windows) không có ký tự này nên dùng quả táo tô đặc màu đen của lucide. */
export const GUEST_SLIDE_MS = 4000;
export const APPLE_MARK = '\uF8FF';
/** Ký tự  chỉ có trong phông chữ của thiết bị Apple (iPad đời mới báo là Macintosh). */
export function hasAppleMark(ua = typeof navigator === 'undefined' ? '' : navigator.userAgent) {
  return /iPhone|iPad|iPod|Macintosh/.test(ua);
}
function GoogleG() {
  return <svg aria-hidden="true" width="15" height="15" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C44.4 38.03 46.98 31.89 46.98 24.55Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.78-4.59l-7.97-6.19A23.86 23.86 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.97 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>;
}
function GuestSlides() {
  const [slide, setSlide] = useState(0);
  const [moved, setMoved] = useState(false); // đã chuyển trang ít nhất một lần: từ đó mới chạy hiệu ứng
  const [held, setHeld] = useState(false); // chuột đang đặt lên trình chiếu
  const [appleMark] = useState(() => hasAppleMark());
  useEffect(() => {
    if (held) return;
    const timer = window.setInterval(() => { if (document.visibilityState !== 'hidden') { setMoved(true); setSlide(s => (s + 1) % 2); } }, GUEST_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [held]);
  const state = (i: number) => slide === i ? (moved ? 'is-on is-moving' : 'is-on') : moved ? 'is-out' : undefined;
  return <div className="acd194-slides" role="group" aria-roledescription="trình chiếu" aria-label="Đăng nhập và lợi ích" aria-live="off"
    onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}>
    <div className={cx('acd194-slide', state(0))} role="group" aria-roledescription="trang" aria-label="1 trên 2" aria-hidden={slide !== 0}>
      <span className="acd194-ways" aria-hidden="true">
        <span className="acd194-way"><GoogleG/></span><span className="acd194-way acd194-apple">{appleMark ? <span className="acd194-apple-mark">{APPLE_MARK}</span> : <Apple size={15} fill="currentColor" strokeWidth={1.6}/>}</span>
        <span className="acd194-way"><Mail size={14} strokeWidth={2.2}/></span><span className="acd194-way"><Phone size={14} strokeWidth={2.2}/></span>
      </span>
      <span className="acd194-cap">Google, Apple, email hoặc điện thoại</span>
    </div>
    <div className={cx('acd194-slide', state(1))} role="group" aria-roledescription="trang" aria-label="2 trên 2" aria-hidden={slide !== 1}>
      <span className="acd194-chips">
        <span className="acd194-chip"><ShieldCheck size={12} aria-hidden="true"/>Bảo mật dữ liệu</span>
        <span className="acd194-chip"><MonitorSmartphone size={12} aria-hidden="true"/>Dùng nhiều máy</span>
        <span className="acd194-chip"><CloudUpload size={12} aria-hidden="true"/>Đồng bộ tự động</span>
        <span className="acd194-chip"><ImageIcon size={12} aria-hidden="true"/>Lưu ảnh</span>
      </span>
    </div>
  </div>;
}
function Guest194({ data, className }: CardProps<GuestCardData>) {
  return <GuestCard id="194" className={cx('acd2 acd132', className)}>
    <div className="acd2-band">
      <div className="acd194-col"><b aria-hidden="true">Tôi Tự Lập</b><GuestSlides/></div>
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cò Vàng nhỏ có sẵn trong app */}
      <img className="acd2-mascot" src="/island-co-vang.webp" alt="" width={120} height={120} decoding="async" draggable={false} aria-hidden="true"/></div>
    <Guest2Main data={data}/>
  </GuestCard>;
}

/* Mẫu 47 · Viền loang: thẻ trắng có viền chuyển màu tím nhạt, bạc hà, vàng, đào; vòng màu quanh ảnh */
function Member47({ data, className }: CardProps<MemberCardData>) {
  return <MemberCard id="47" data={data} className={className}>
    <div className="acd47-pass">
      <div className="acd47-head"><span className="acd47-brand">Tôi Tự Lập</span><span className="acd47-tags">{data.admin && <span className="acd47-tag">Admin</span>}<span className="acd47-tag"><BadgeCheck size={15} aria-hidden="true"/>Đã xác minh</span></span></div>
      <div className="acd47-id"><span className="acd47-ring"><Avatar data={data} className="acd47-av"/></span><div><strong className="acd-ell">{data.name}</strong><span className="acd-ell" title={data.contact}>{data.contact}</span></div></div>
      <dl className="acd47-fields"><div><dt>Đăng nhập</dt><dd>{data.provider}</dd></div><div><dt>Lưu gần nhất</dt><dd>{data.savedAt}</dd></div><div><dt>Trạng thái</dt><dd><span role="status">{data.syncTitle}</span></dd></div></dl>
    </div>
    <SyncDetail data={data}/>
    <button type="button" className="acd47-manage" onClick={data.onManage}><span>Quản lý tài khoản</span><ChevronRight size={18} aria-hidden="true"/></button>
  </MemberCard>;
}
function Guest47({ data, className }: CardProps<GuestCardData>) {
  return <GuestCard id="47" className={className}>
    <div className="acd47-pass">
      <div className="acd47-head"><span className="acd47-brand">Tôi Tự Lập</span><span className="acd47-tag">Chưa đăng nhập</span></div>
      <div className="acd47-id"><span className="acd47-ring">
        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cò Vàng nhỏ có sẵn trong app */}
        <img className="acd47-mascot" src="/co-vang-head-v1.webp" alt="" width={50} height={50} decoding="async" draggable={false}/></span>
        <div><strong>{GUEST_TITLE}</strong><p>{GUEST_TEXT}</p></div></div>
    </div>
    <div className="acd-pair"><Login data={data}/><Register data={data}/></div>
  </GuestCard>;
}

/* Mẫu 351 · Biểu tượng trên viền: thẻ trắng một lớp; nhãn Đã xác minh ở góc trên bên phải, nhãn Admin gắn ở chân ảnh;
   ba ô Đăng nhập, Lưu gần nhất, Trạng thái có biểu tượng tròn nằm ngay trên viền ô; nút Quản lý tài khoản cùng màu
   với nút Đăng nhập của thẻ xem thử (chung lớp acd-sun). Ảnh đại diện có viền trắng nổi, không có vòng vàng hay quầng sáng. Chữ lớn hoặc màn hình rất hẹp thì ba ô xếp thành ba dòng. Thẻ xem thử là mẫu 194 */
function Member351({ data, className }: CardProps<MemberCardData>) {
  const ic = { size: 18, 'aria-hidden': true } as const;
  return <MemberCard id="351" data={data} className={className}>
    <div className="acd351-top">
      <span className="acd351-photo"><Avatar data={data} className="acd351-av"/>{data.admin && <span className="acd351-role">Admin</span>}</span>
      <div className="acd351-id"><strong className="acd-ell">{data.name}</strong><span className="acd-ell" title={data.contact}>{data.contact}</span></div>
      <span className="acd351-tag"><BadgeCheck size={16} aria-hidden="true"/>Đã xác minh</span>
    </div>
    <dl className="acd351-tiles">
      <div><dt><span className="acd351-ic acd351-ic-key"><KeyRound {...ic}/></span>Đăng nhập</dt><dd>{data.provider}</dd></div>
      <div><dt><span className="acd351-ic acd351-ic-clock"><Clock3 {...ic}/></span>Lưu gần nhất</dt><dd>{data.savedAt}</dd></div>
      <div><dt><span className="acd351-ic acd351-ic-sync"><data.SyncIcon {...ic}/></span>Trạng thái</dt><dd><span role="status">{data.syncTitle}</span></dd></div>
    </dl>
    <SyncDetail data={data}/>
    <button type="button" className="acd-sun acd351-manage" onClick={data.onManage}>Quản lý tài khoản</button>
  </MemberCard>;
}

/** Các mẫu đã thiết kế ngày 21/12/2026: vòng đầu (bỏ mẫu 6, 7, 8, 9), mẫu 41 và 43 (nền màu loang), mẫu 47 (viền chuyển màu), mẫu 103 và 113 (theo mẫu 43), mẫu 132, 141 và 142 (theo mẫu 2 và mẫu 3, màu vàng nhạt hơn), mẫu 183 (mẫu 142 với quầng sáng và biểu tượng màu), mẫu 194 (thẻ xem thử mẫu 132 có trình chiếu). Ngày 22/12/2026: mẫu 351 (thẻ tài khoản trắng, ba ô có biểu tượng trên viền). */
export const ACCOUNT_CARD_DESIGNS: readonly AccountCardDesign[] = [
  { id: '1', name: 'Nắng góc', note: 'Thẻ trắng, góc phải ánh vàng, ảnh đại diện viền vàng. Gần thẻ cũ nhất.', Member: Member1, Guest: Guest1 },
  { id: '2', name: 'Dải nắng', note: 'Dải vàng trên đầu thẻ, ảnh đại diện nằm đè lên dải. Khách thấy Cò Vàng ló sau dải.', Member: Member2, Guest: Guest2 },
  { id: '3', name: 'Thẻ ví', note: 'Thẻ vàng như thẻ trong ví: cách đăng nhập, lần lưu gần nhất và trạng thái đồng bộ.', Member: Member3, Guest: Guest3 },
  { id: '4', name: 'Gọn như Cài đặt', note: 'Một hàng như Cài đặt của iPhone; chạm cả hàng để mở Quản lý tài khoản.', Member: Member4, Guest: Guest4 },
  { id: '5', name: 'Ba ô thông tin', note: 'Ba ô cho Đồng bộ, Đăng nhập, Lần lưu. Khách thấy hai lợi ích khi đăng nhập.', Member: Member5, Guest: Guest5 },
  { id: '10', name: 'Hồ sơ ở giữa', note: 'Ảnh đại diện lớn ở giữa như trang hồ sơ; nút xếp dọc, dễ bấm.', Member: Member10, Guest: Guest10 },
  { id: '41', name: 'Thẻ ví loang tinh chỉnh', note: 'Thẻ ví trên nền màu loang tím nhạt, bạc hà, vàng nhạt; ảnh viền trắng, ba ô thông tin trong một dải kính trắng.', Member: Member41, Guest: Guest41 },
  { id: '43', name: 'Kính nổi', note: 'Tấm kính mờ nổi trên nền màu loang tím nhạt, bạc hà, vàng nhạt; tên và ba ô thông tin nằm trong tấm kính.', Member: Member43, Guest: Guest43 },
  { id: '47', name: 'Viền loang', note: 'Thẻ trắng có viền chuyển màu tím nhạt, bạc hà, vàng, đào; ảnh đại diện có vòng màu cùng tông.', Member: Member47, Guest: Guest47 },
  { id: '103', name: 'Kính trọn thẻ', note: 'Tên app, ảnh, ba thông tin và nút Quản lý tài khoản nằm gọn trong một tấm kính; nền màu loang chỉ còn là khung.', Member: Member103, Guest: Guest103 },
  { id: '113', name: 'Kính viền loang', note: 'Như mẫu 43, nhưng viền tấm kính là đường chuyển màu tím nhạt, bạc hà, vàng, đào như mẫu 47.', Member: Member113, Guest: Guest113 },
  { id: '132', name: 'Vàng chanh', note: 'Bố cục mẫu 3 và mẫu 2 với màu vàng chanh nhạt; tên ô, nhãn và mũi tên màu xanh ngọc như ô Bảo mật.', Member: Member132, Guest: Guest132 },
  { id: '141', name: 'Vàng vừa', note: 'Bố cục mẫu 3 và mẫu 2 với màu vàng vừa phải: nhẹ hơn bản gốc nhưng đậm hơn các mẫu vàng nhạt.', Member: Member141, Guest: Guest141 },
  { id: '142', name: 'Thẻ ví vàng chanh', note: 'Thẻ tài khoản cùng nền vàng chanh với thẻ xem thử mẫu 132; chữ và nhãn giữ như mẫu 141. Thẻ xem thử là mẫu 132.', Member: Member142, Guest: Guest132 },
  { id: '183', name: 'Hào quang', note: 'Nền vàng chanh của mẫu 142; ảnh có quầng sáng vàng, nhãn Đã xác minh nền trắng dấu xanh lá, ba biểu tượng màu tím, lam, xanh lá trước tên ô. Thẻ xem thử là mẫu 132.', Member: Member183, Guest: Guest132 },
  { id: '194', name: 'Dải chanh trình chiếu', note: 'Thẻ xem thử mẫu 132 có trình chiếu dưới chữ Tôi Tự Lập: cách đăng nhập, rồi các điều có khi đăng nhập, đổi sau mỗi 4 giây. Thẻ tài khoản là mẫu 183.', Member: Member183, Guest: Guest194 },
  { id: '351', name: 'Biểu tượng trên viền', note: 'Thẻ trắng một lớp, ảnh có viền trắng nổi, nhãn Đã xác minh ở góc trên bên phải; ba ô có biểu tượng tròn nằm trên viền, nút Quản lý tài khoản cùng màu với nút Đăng nhập của thẻ xem thử. Thẻ xem thử là mẫu 194.', Member: Member351, Guest: Guest194 },
];
/** Mẫu app đang dùng cho từng thẻ. Đổi số ở đây để dùng lại một mẫu khác trong kho. */
export const LIVE_ACCOUNT_CARD = { member: '351', guest: '194' } as const;
const byId = (id: string) => ACCOUNT_CARD_DESIGNS.find(design => design.id === id) ?? ACCOUNT_CARD_DESIGNS[2];
export const LiveMemberCard = byId(LIVE_ACCOUNT_CARD.member).Member;
export const LiveGuestCard = byId(LIVE_ACCOUNT_CARD.guest).Guest;
