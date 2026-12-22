"use client";
// Mục Thẻ tài khoản ở trang Quản trị nội dung: kho các mẫu thẻ ở đầu Cài đặt và hoạt động (thẻ tài khoản và thẻ xem thử),
// dựng bằng đúng thành phần app dùng, xem ở giao diện sáng hoặc tối, để chọn và dùng lại sau. Dữ liệu trong thẻ là dữ liệu mẫu.
import { useState, type ReactNode } from "react";
import { ArrowLeft, Check, ChevronRight, CloudCheck, CloudOff, IdCard, LockKeyhole, Moon, Sun } from "lucide-react";
import { ACCOUNT_CARD_DESIGNS, LIVE_ACCOUNT_CARD, type GuestCardData, type MemberCardData } from "./account-card-designs";
import { EDITORIAL_APP_HOME } from "../lib/editorial-session";

/** Ảnh đại diện vẽ sẵn cho các trang mẫu. */
export const SampleAvatar = () => <svg viewBox="0 0 96 96" width="100%" height="100%" aria-hidden="true">
  <rect width="96" height="96" fill="#aedbf2"/><circle cx="64" cy="34" r="12" fill="#ffd51e"/>
  <path d="M0 66 Q22 48 46 62 T96 56 V96 H0Z" fill="#86cfa3"/><path d="M0 80 Q30 64 60 78 T96 72 V96 H0Z" fill="#4c9f76"/>
</svg>;
const noop = () => {};
const GUEST: GuestCardData = { onLogin: noop, onRegister: noop };
function sampleMember(synced: boolean): MemberCardData {
  return {
    name: "Nguyễn Minh An", contact: "ban@example.com", provider: "Google", savedAt: "22:05, 20/12", savedClock: "22:05",
    status: synced ? "saved" : "error", syncTitle: synced ? "Đã đồng bộ" : "Chưa đồng bộ",
    syncDetail: synced ? "Hồ sơ và nội dung riêng đã được lưu vào tài khoản." : "Thay đổi mới chưa được lưu. Hãy kiểm tra kết nối.",
    SyncIcon: synced ? CloudCheck : CloudOff, admin: false, avatar: <SampleAvatar/>, onManage: noop,
  };
}
function liveLabel(id: string) {
  const member = LIVE_ACCOUNT_CARD.member === id, guest = LIVE_ACCOUNT_CARD.guest === id;
  return member && guest ? "Đang dùng cho cả hai thẻ" : member ? "Đang dùng cho thẻ tài khoản" : guest ? "Đang dùng cho thẻ xem thử" : "";
}

export function AccountCardLibrary({ navigation }: { navigation?: ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light"), [synced, setSynced] = useState(true);
  const member = sampleMember(synced);
  return <main className="ce-admin acl"><div className="ce-wrap">
    <header className="ce-top"><a className="ce-back" href={EDITORIAL_APP_HOME}><ArrowLeft size={18}/> Về Tôi Tự Lập</a><span className="ce-private"><LockKeyhole size={14}/> Quản trị riêng</span></header>
    <section className="ce-heading"><p className="ce-kicker"><IdCard size={16}/> Tôi Tự Lập <ChevronRight size={14}/> Thẻ tài khoản</p><h1>Quản trị nội dung</h1>
      <p>Các mẫu thẻ ở đầu trang Cài đặt và hoạt động: thẻ tài khoản khi đã đăng nhập và thẻ xem thử khi chưa đăng nhập. Mẫu đang dùng được đánh dấu; các mẫu còn lại giữ ở đây để dùng lại sau.</p></section>
    {navigation}
    <div className="acl-tools">
      <div className="acl-seg" role="group" aria-label="Giao diện xem trước">
        <button type="button" aria-pressed={theme === "light"} onClick={() => setTheme("light")}><Sun size={16}/> Sáng</button>
        <button type="button" aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}><Moon size={16}/> Tối</button>
      </div>
      <div className="acl-seg" role="group" aria-label="Trạng thái đồng bộ trong thẻ mẫu">
        <button type="button" aria-pressed={synced} onClick={() => setSynced(true)}>Đã đồng bộ</button>
        <button type="button" aria-pressed={!synced} onClick={() => setSynced(false)}>Chưa đồng bộ</button>
      </div>
    </div>
    <p className="ce-muted acl-sample">Tên, email và ảnh đại diện trong thẻ là dữ liệu mẫu.</p>
    <div className="acl-list">
      {ACCOUNT_CARD_DESIGNS.map(design => {
        const live = liveLabel(design.id);
        return <section className="ce-card acl-design" key={design.id} data-live={live ? true : undefined} aria-labelledby={`acl-title-${design.id}`}>
          <header className="acl-head"><h2 id={`acl-title-${design.id}`}>Mẫu {design.id} · {design.name}</h2>{live && <span className="acl-live"><Check size={14} aria-hidden="true"/>{live}</span>}</header>
          <p className="ce-muted acl-note">{design.note}</p>
          <div className="acl-pair">
            <figure><figcaption>Thẻ tài khoản</figcaption><div className="acl-stage" data-theme={theme} inert><design.Member data={member}/></div></figure>
            <figure><figcaption>Thẻ xem thử</figcaption><div className="acl-stage" data-theme={theme} inert><design.Guest data={GUEST}/></div></figure>
          </div>
        </section>;
      })}
    </div>
  </div></main>;
}
