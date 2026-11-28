"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CheckCheck, LockKeyhole, Palette, UserRound } from "lucide-react";
import { AVATAR_FRAMES, avatarFrameFor, normalizeAvatarFrame } from "../lib/avatar-frames.mjs";
import { AvatarFrame } from "./avatar-frame";

export function AvatarFramePicker({ avatar, name, value, isMember, isAdmin, inEditor, onApply, onCancel, onSavingChange }: {
  avatar: string; name: string; value: string; isMember: boolean; isAdmin: boolean; inEditor: boolean;
  onApply: (frame: string) => Promise<void>; onCancel: () => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const [selected, setSelected] = useState(normalizeAvatarFrame(value, isAdmin));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const design = avatarFrameFor(selected);
  const initials = name.trim().split(/\s+/).slice(-2).map(word => word[0]).join("");
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    onSavingChange?.(saving);
    return () => onSavingChange?.(false);
  }, [saving, onSavingChange]);

  const option = (frame: typeof AVATAR_FRAMES[number]) => <button type="button" key={frame.id}
    className={`frame-option${selected === frame.id ? " is-selected" : ""}${frame.available ? "" : " is-premium"}`}
    aria-pressed={selected === frame.id} aria-label={`${frame.name}${frame.available || isAdmin ? "" : ", chỉ xem trước"}`}
    disabled={saving} onClick={() => { setSelected(frame.id); setError(""); }}>
    <span className="frame-option-marker">{selected === frame.id ? <Check size={12} /> : !frame.available && !isAdmin ? <LockKeyhole size={12} /> : null}</span>
    <AvatarFrame avatar={avatar} frame={frame.id} className="frame-option-avatar">{initials || <UserRound />}</AvatarFrame>
    <strong>{frame.name}</strong>
    <small>{frame.available || isAdmin ? frame.id === "none" ? "Không khung" : "Dùng ngay" : "Xem trước"}</small>
  </button>;

  return <section className="avatar-frame-picker" aria-labelledby="avatar-frame-title" onKeyDown={event => {
    if (event.key === "Escape") { event.stopPropagation(); if (!saving) onCancel(); }
  }}>
    <header className="frame-picker-heading"><span><Palette size={14} /> TRANG TRÍ CÁ NHÂN</span>
      <h2 id="avatar-frame-title" tabIndex={-1} ref={heading}>Khung Avatar</h2><p>Một nét riêng cho ảnh đại diện của bạn.</p>
    </header>

    <div className="frame-preview" data-preview-frame={selected}>
      <span className="frame-preview-label">Xem trước</span>
      <AvatarFrame avatar={avatar} frame={selected} className="frame-preview-avatar">{initials || <UserRound />}</AvatarFrame>
      <strong className="frame-preview-name">{name}</strong>
      <div className="frame-preview-caption" aria-live="polite"><strong>{design.name}</strong><p>{design.note}</p></div>
      <div className="frame-home-preview"><span><CheckCheck size={15} />Hiển thị trên màn hình chính</span>
        <span className={`profile-avatar${avatar ? "" : " is-empty"}${selected !== "none" ? " has-avatar-frame" : ""}`}>
          <AvatarFrame avatar={avatar} frame={selected} compact><UserRound size={21} strokeWidth={1.9} /></AvatarFrame>
        </span>
      </div>
    </div>

    <div className="frame-collection-heading"><h3>Bộ sưu tập</h3><span>Miễn phí</span></div>
    <div className="frame-option-grid" role="group" aria-label="Khung có thể sử dụng">{AVATAR_FRAMES.filter(frame => frame.available).map(option)}</div>
    <div className="frame-collection-heading"><h3>Phiên bản đặc biệt</h3><span>{isAdmin ? "Admin · dùng thử" : <><LockKeyhole size={11} /> Sắp ra mắt</>}</span></div>
    <div className="frame-option-grid frame-premium-grid" role="group" aria-label={isAdmin ? "Khung Plus và Pro dành cho Admin" : "Khung Plus và Pro, chỉ xem trước"}>{AVATAR_FRAMES.filter(frame => !frame.available).map(option)}</div>
    <p className="frame-premium-note">{isAdmin ? "Admin có thể lưu khung Plus và Pro để trải nghiệm. Gói trả phí chưa được mở cho người dùng khác." : "Khung Plus và Pro hiện chỉ để xem trước. Bạn có thể sử dụng khi gói tương ứng được mở đăng ký."}</p>

    <footer className="frame-picker-footer">
      <p className="frame-save-hint" aria-live="polite">{!design.available && !isAdmin ? `Khung ${design.name} chưa khả dụng.` : inEditor ? "Khung sẽ được lưu cùng hồ sơ của bạn." : isMember ? "Lưu vào tài khoản, đồng bộ trên các thiết bị." : "Lưu trên trình duyệt bạn đang sử dụng."}</p>
      {error && <p className="frame-save-error" role="alert">{error}</p>}
      <div><button type="button" onClick={onCancel} disabled={saving}>Hủy</button>
        <button type="button" className="frame-apply" disabled={saving || (!design.available && !isAdmin)} onClick={async () => {
          if ((!design.available && !isAdmin) || saving) return;
          setSaving(true); setError("");
          try { await onApply(selected); }
          catch (failure) { setError(failure instanceof Error ? failure.message : "Chưa lưu được khung. Hãy thử lại."); setSaving(false); }
        }}>{saving ? "Đang lưu…" : !design.available && !isAdmin ? <><LockKeyhole size={15} />Chỉ xem trước</> : <><Check size={17} />{inEditor ? "Dùng khung này" : selected === "none" ? "Dùng nguyên bản" : "Lưu khung"}</>}</button>
      </div>
    </footer>
  </section>;
}
