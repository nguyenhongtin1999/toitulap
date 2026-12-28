"use client";

import { useEffect, useRef } from "react";
import {useSystemBack} from './use-system-back';
import { Bookmark, CalendarDays, ChevronRight, CircleDollarSign, FileText, Flame, HeartPulse, LayoutGrid, ListChecks, LockKeyhole, Moon, Pause, Play, Settings2, ShieldAlert, Smartphone, Sun, Timer, UserRound, Volume2, X, Zap } from "lucide-react";
import { useAccount } from "./account-provider";
import { ControlMusicPlayer } from "./control-music-player";

type Appearance = "light" | "dark" | "auto";
type DayMode = "Mềm" | "Ổn" | "Bùng";
type FocusSound = "Mưa nhẹ" | "Quán nhỏ" | "Không âm thanh";
type Shortcut = "capture" | "tasks" | "calendar" | "money" | "saved" | "incident";

export function ControlCenter({ appearance, onAppearance, dayMode, energy, onDayMode, focusTime, focusRunning, focusTask, focusSound, focusState, focusAudioActive=false, onFocusSound, onToggleFocus, onOpenFocus, nextTask, nextReminder, onShortcut, onCustomize, onSettings, onAccount, lockEnabled, onLock, onManagePin, onClose }: {
  appearance: Appearance; onAppearance: (mode: Appearance) => void;
  dayMode: DayMode; energy: number; onDayMode: (mode: DayMode) => void;
  focusTime: string; focusRunning: boolean; focusTask: string; focusSound: FocusSound; focusState?:string; focusAudioActive?:boolean;
  onFocusSound: (sound: FocusSound) => void; onToggleFocus: () => void; onOpenFocus: () => void;
  nextTask: string; nextReminder: string;
  onShortcut: (shortcut: Shortcut) => void; onCustomize: () => void;
  onSettings: () => void; onAccount: () => void;
  lockEnabled: boolean; onLock: () => void; onManagePin: (action: "change" | "disable") => void; onClose: () => void;
}) {
  const account = useAccount();
  const root = useRef<HTMLDivElement>(null);
  useSystemBack(root,onClose);
  const closeButton = useRef<HTMLButtonElement>(null);
  const syncLabel = { guest: "Lưu trên trình duyệt này", saved: "Đã đồng bộ", saving: "Đang đồng bộ…", pending: "Có thay đổi chờ lưu", error: "Chưa đồng bộ · cần kiểm tra", conflict: "Có phiên bản khác · cần kiểm tra" }[account.status];
  const accountLabel = account.isMember ? "Tài khoản & dữ liệu" : account.session.kind === "unverified" ? "Xác minh tài khoản" : account.session.kind === "unregistered" ? "Hoàn tất đăng ký" : "Bạn đang xem thử";

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButton.current?.focus({ preventScroll: true });
    return () => { if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, []);

  return (
    <div ref={root} className="system-overlay control-center" role="dialog" aria-modal="true" aria-labelledby="control-title" onPointerDown={(event) => event.stopPropagation()} onPointerUp={(event) => event.stopPropagation()} onKeyDown={(event) => {
      if (event.key === "Escape") { event.stopPropagation(); onClose(); }
      if (event.key !== "Tab") return;
      const items = root.current?.querySelectorAll<HTMLElement>('button:not([disabled]), select, input:not([disabled]):not([tabindex="-1"]), [tabindex="0"]');
      if (!items?.length) return;
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }}>
      <div className="overlay-blur-bg" aria-hidden="true" />
      <header className="cc-header">
        <div className="cc-heading"><span className="cc-heading-icon" aria-hidden="true"><Settings2 size={21} strokeWidth={2} /></span><h2 id="control-title">Trung tâm điều khiển</h2></div>
        <button ref={closeButton} className="cc-close" type="button" onClick={onClose} aria-label="Đóng Trung tâm điều khiển"><X size={20} /></button>
      </header>

      <div className="cc-content">
        <section className="cc-mosaic" aria-label="Điều khiển nhanh">
          <div className="cc-today cc-glass">
            <span className="cc-eyebrow">HÔM NAY</span>
            <button type="button" onClick={() => onShortcut("tasks")}><span className="cc-round cc-blue"><ListChecks size={20} /></span><span><strong>Việc cần làm</strong><small>{nextTask}</small></span><ChevronRight size={15} /></button>
            <button type="button" onClick={() => onShortcut("calendar")}><span className="cc-round cc-violet"><CalendarDays size={20} /></span><span><strong>Lịch nhỏ</strong><small>{nextReminder}</small></span><ChevronRight size={15} /></button>
          </div>
          <button type="button" className="cc-mini cc-glass" onClick={() => onShortcut("capture")}><span className="cc-round cc-yellow"><FileText size={22} /></span><span><strong>Ghi nhanh</strong><small>Ghi chú ý tưởng</small></span></button>
          <button type="button" className="cc-mini cc-glass" onClick={() => onShortcut("saved")}><span className="cc-round cc-pink"><Bookmark size={22} /></span><span><strong>Đã lưu</strong><small>Mở lại khi cần</small></span></button>
        </section>

        <ControlMusicPlayer />

        <section className="cc-player cc-glass" aria-label="Bộ hẹn giờ tập trung">
          <div className="cc-player-head"><span><Timer size={17} /> TẬP TRUNG</span><span className={focusRunning ? "cc-running" : ""}>{focusRunning ? "Đang chạy" : ({ready:"Sẵn sàng",paused:"Tạm dừng",expired:"Đã hết phiên",ended:"Đã kết thúc",review:"Cần xem lại giờ"} as Record<string,string>)[focusState||""]||"Chưa chạy"}</span></div>
          <div className="cc-player-main"><button type="button" className="cc-player-detail" onClick={onOpenFocus} aria-label="Mở trang Việc"><strong role="timer" aria-label={`Còn ${focusTime}`}>{focusTime}</strong><small>{focusTask}<ChevronRight size={14} /></small></button><button type="button" className="cc-play" onClick={onToggleFocus} aria-label={focusRunning ? "Tạm dừng đồng hồ" : focusState === "ready" || focusState === "paused" ? "Chạy đồng hồ" : "Chọn việc để bắt đầu"}>{focusRunning ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}</button></div>
          <label className="cc-sound"><span><Volume2 size={15} /> Âm thanh nền</span><select aria-label="Âm thanh nền khi làm việc" value={focusSound} onChange={(event) => onFocusSound(event.target.value as FocusSound)}><option>Mưa nhẹ</option><option>Quán nhỏ</option><option>Không âm thanh</option></select></label><p className="cc-focus-audio-status">{focusAudioActive?"Đang phát âm tổng hợp":focusSound==="Không âm thanh"?"Không âm thanh":"Đã chọn âm · hiện đang tắt"}</p>
        </section>

        <section className="cc-lock cc-glass" aria-label="Màn hình khoá">
          <span className="cc-lock-symbol"><LockKeyhole size={22} /></span>
          <div className="cc-lock-copy"><span>RIÊNG TƯ TRÊN THIẾT BỊ</span><strong>Màn hình khoá</strong><small>{lockEnabled ? "Mã PIN 6 số đã sẵn sàng" : "Tạo mã PIN 6 số trước khi khoá"}</small></div>
          <button type="button" className="cc-lock-main" onClick={onLock}>{lockEnabled ? "Khoá ngay" : "Thiết lập"}</button>
          {lockEnabled && <div className="cc-lock-manage"><button type="button" onClick={() => onManagePin("change")}>Đổi mã</button><span aria-hidden="true">·</span><button type="button" onClick={() => onManagePin("disable")}>Tắt khoá</button></div>}
        </section>

        <section className="appearance-panel" aria-label="Chọn giao diện"><div className="appearance-copy"><span>GIAO DIỆN</span><strong>{appearance === "light" ? "Sáng" : appearance === "dark" ? "Tối" : "Tự động"}</strong></div><div className="appearance-switch">{([{id:"light",label:"Sáng",Icon:Sun},{id:"dark",label:"Tối",Icon:Moon},{id:"auto",label:"Tự động",Icon:Smartphone}] as const).map(({id,label,Icon}) => <button type="button" key={id} className={appearance === id ? "active" : ""} aria-pressed={appearance === id} onClick={() => onAppearance(id)}><Icon size={16} /><span>{label}</span></button>)}</div></section>

        <section className="control-mode-panel" aria-label="Nhịp hôm nay"><div><span>NHỊP HÔM NAY</span><strong>{dayMode} · {energy}% năng lượng</strong></div><div className="day-mode-switch dark-switch" role="group" aria-label="Chọn nhịp hôm nay">{([{mode:"Mềm",Icon:HeartPulse},{mode:"Ổn",Icon:Zap},{mode:"Bùng",Icon:Flame}] as const).map(({mode,Icon}) => <button type="button" key={mode} className={dayMode === mode ? "active" : ""} aria-pressed={dayMode === mode} onClick={() => onDayMode(mode)}><Icon size={15} /><span>{mode}</span></button>)}</div></section>

        <nav className="control-shortcuts" aria-label="Công cụ nhanh"><button type="button" onClick={() => onShortcut("money")}><CircleDollarSign size={21} /><span>Ví</span></button><button type="button" onClick={() => onShortcut("incident")}><ShieldAlert size={21} /><span>Sự cố</span></button><button type="button" onClick={onCustomize}><LayoutGrid size={21} /><span>Tùy chỉnh</span></button><button type="button" onClick={onSettings}><Settings2 size={21} /><span>Cài đặt</span></button></nav>

        <button type="button" className="cc-account cc-glass" onClick={onAccount}><UserRound size={19} /><span><strong>{accountLabel}</strong><small className={account.status === "error" || account.status === "conflict" ? "cc-sync-warning" : ""}>{account.isMember ? syncLabel : "Dữ liệu xem thử trên trình duyệt này"}</small></span><ChevronRight size={17} /></button>
      </div>
    </div>
  );
}
