"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, ArrowLeft, Bell, Check, ChevronRight, CircleHelp, Delete, Download, KeyRound, LockKeyhole, Share2, ShieldCheck, X, type LucideIcon } from "lucide-react";
import { createScreenPin, nextBlockUntil, pinStorageKey, readScreenPin, removeScreenPin, verifyScreenPin, writeScreenPin } from "../lib/screen-lock";

type PinFlow = { action: "setup" | "change" | "disable"; stage: "verify" | "new" | "confirm" };

export function useScreenLock(owner: string) {
  const [enabled, setEnabled] = useState(() => Boolean(readScreenPin(owner)));
  const [locked, setLocked] = useState(() => Boolean(readScreenPin(owner)));
  const [flow, setFlow] = useState<PinFlow | null>(null);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [blockedUntil, setBlockedUntil] = useState(() => readScreenPin(owner)?.blockedUntil ?? 0);
  const [now, setNow] = useState(Date.now);
  const [message, setMessage] = useState("");
  const draft = useRef("");
  const processing = useRef(false);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== pinStorageKey(owner)) return;
      const record = readScreenPin(owner);
      setEnabled(Boolean(record));
      setLocked(Boolean(record));
      setBlockedUntil(record?.blockedUntil ?? 0);
      setFlow(null);
      setInput("");
      draft.current = "";
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [owner]);

  useEffect(() => {
    if (blockedUntil <= Date.now()) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [blockedUntil]);

  const remaining = Math.max(0, Math.ceil((blockedUntil - now) / 1000));
  const resetInput = () => { setInput(""); setError(""); };
  const cancelFlow = () => { setFlow(null); resetInput(); draft.current = ""; };

  const lockNow = () => {
    const record = readScreenPin(owner);
    if (!record) {
      setFlow({ action: "setup", stage: "new" });
      resetInput();
      return;
    }
    setEnabled(true);
    setBlockedUntil(record.blockedUntil);
    setNow(Date.now());
    setLocked(true);
    resetInput();
  };

  const manage = (action: "change" | "disable") => {
    if (!readScreenPin(owner)) { lockNow(); return; }
    setFlow({ action, stage: "verify" });
    resetInput();
  };

  const submit = async (pin: string) => {
    if (processing.current) return;
    if (flow?.stage === "new") {
      draft.current = pin;
      setFlow({ action: flow.action, stage: "confirm" });
      setInput("");
      return;
    }
    if (flow?.stage === "confirm") {
      if (pin !== draft.current) { setInput(""); setError("Hai lần nhập chưa trùng nhau. Hãy thử lại."); return; }
      processing.current = true;
      setBusy(true);
      try {
        const record = await createScreenPin(pin);
        writeScreenPin(owner, record);
        setEnabled(true);
        setBlockedUntil(0);
        setFlow(null);
        if (flow.action === "setup") setLocked(true);
        else setMessage("Đã đổi mã khoá màn hình.");
        setInput("");
        setError("");
        draft.current = "";
      } catch { setInput(""); setError("Chưa lưu được mã khoá trên trình duyệt này. Hãy thử lại."); }
      finally { processing.current = false; setBusy(false); }
      return;
    }

    const record = readScreenPin(owner);
    if (!record) { setInput(""); setError("Không đọc được mã khoá. Hãy kiểm tra dữ liệu trình duyệt."); return; }
    if (record.blockedUntil > Date.now()) {
      setBlockedUntil(record.blockedUntil);
      setNow(Date.now());
      setInput("");
      return;
    }
    processing.current = true;
    setBusy(true);
    try {
      const valid = await verifyScreenPin(pin, record);
      if (!valid) {
        const attempts = record.attempts + 1;
        const until = nextBlockUntil(attempts);
        writeScreenPin(owner, { ...record, attempts, blockedUntil: until });
        setBlockedUntil(until);
        setNow(Date.now());
        setInput("");
        setError(until ? "Đã nhập sai nhiều lần. Vui lòng chờ trước khi thử lại." : "Mã chưa đúng. Hãy thử lại.");
        return;
      }
      writeScreenPin(owner, { ...record, attempts: 0, blockedUntil: 0 });
      setBlockedUntil(0);
      setInput("");
      setError("");
      if (!flow) setLocked(false);
      else if (flow.action === "disable") {
        removeScreenPin(owner);
        setEnabled(false);
        setFlow(null);
        setMessage("Đã tắt khoá màn hình trên thiết bị này.");
      } else {
        setFlow({ action: "change", stage: "new" });
      }
    } catch { setInput(""); setError("Không thể kiểm tra mã lúc này. Hãy thử lại."); }
    finally { processing.current = false; setBusy(false); }
  };

  const digit = (value: string) => {
    if (!/^\d$/.test(value) || busy || processing.current || remaining > 0 || input.length >= 6) return;
    const next = input + value;
    setInput(next);
    if (error) setError("");
    if (next.length === 6) void submit(next);
  };
  const erase = () => { if (!busy && remaining === 0) { setInput((value) => value.slice(0, -1)); setError(""); } };

  return { enabled, locked, flow, input, error, busy, remaining, message, clearMessage: () => setMessage(""), lockNow, manage, cancelFlow, restart: () => { if (flow) { setFlow({ action: flow.action, stage: "new" }); draft.current = ""; resetInput(); } }, digit, erase };
}

type Controller = ReturnType<typeof useScreenLock>;

function PinHelpSheet({ onClose }: { onClose: () => void }) {
  const [view, setView] = useState<"choose" | "forgot" | "report">("choose");
  const [issueType, setIssueType] = useState("Lỗi khi nhập mã PIN");
  const [details, setDetails] = useState("");
  const [feedback, setFeedback] = useState("");
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { closeButton.current?.focus(); }, [view]);

  const reportText = () => `TÔI TỰ LẬP · BÁO CÁO MÀN HÌNH KHOÁ\nLoại: ${issueType}\nThời gian: ${new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}\n\nMô tả:\n${details.trim()}\n\nỨng dụng không tự đính kèm mã PIN hoặc thông tin tài khoản.\n`;
  const validReport = () => {
    if (details.trim().length < 10) { setFeedback("Hãy mô tả sự cố ít nhất 10 ký tự."); return false; }
    if (/\d{6}/.test(details)) { setFeedback("Không ghi mã PIN hoặc dãy 6 chữ số vào báo cáo."); return false; }
    return true;
  };
  const downloadReport = () => {
    if (!validReport()) return;
    try {
      const url = URL.createObjectURL(new Blob([reportText()], { type: "text/plain;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "toi-tu-lap-bao-cao-ma-pin.txt";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setFeedback("Đã tải tệp báo cáo. Tệp chưa tự gửi đi; hãy chia sẻ qua kênh hỗ trợ bạn đang liên hệ.");
    } catch { setFeedback("Chưa tạo được tệp. Hãy thử lại trên trình duyệt này."); }
  };
  const shareReport = async () => {
    if (!validReport() || !navigator.share) return;
    try {
      await navigator.share({ title: "Báo cáo mã PIN · Tôi Tự Lập", text: reportText() });
      setFeedback("Đã mở chia sẻ. Hãy kiểm tra ứng dụng bạn chọn để xác nhận đã gửi.");
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== "AbortError") setFeedback("Chưa chia sẻ được. Bạn có thể tải tệp báo cáo thay thế.");
    }
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    event.stopPropagation();
    if (event.key === "Escape") { event.preventDefault(); onClose(); }
    if (event.key !== "Tab") return;
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("button:not([disabled]), textarea"));
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  };

  return <div className="secure-pin-help-backdrop" onClick={onClose}>
    <section className="secure-pin-help-sheet" role="dialog" aria-modal="true" aria-labelledby="secure-pin-help-title" onClick={(event) => event.stopPropagation()} onKeyDown={handleKeyDown}>
      <span className="secure-pin-help-grabber" aria-hidden="true" />
      <header><span className="secure-pin-help-mark"><CircleHelp size={22} /></span><button ref={closeButton} type="button" onClick={onClose} aria-label="Đóng trợ giúp mã PIN"><X size={20} /></button></header>
      {view === "choose" && <><small className="secure-pin-help-eyebrow">TRỢ GIÚP MÀN HÌNH KHOÁ</small><h2 id="secure-pin-help-title">Bạn cần hỗ trợ gì?</h2><p>Chọn vấn đề đang gặp. Mã PIN của bạn không được đưa vào báo cáo.</p><div className="secure-pin-help-options"><button type="button" onClick={() => { setIssueType("Lỗi khi nhập mã PIN"); setView("report"); }}><span><AlertTriangle size={21} /></span><strong>Nhập mã gặp sự cố<small>Mô tả lỗi và tạo bản báo cáo</small></strong><ChevronRight size={18} /></button><button type="button" onClick={() => setView("forgot")}><span><KeyRound size={21} /></span><strong>Tôi quên mã PIN<small>Xem cách xử lý trên thiết bị này</small></strong><ChevronRight size={18} /></button></div></>}
      {view === "forgot" && <><small className="secure-pin-help-eyebrow">QUÊN MÃ PIN</small><h2 id="secure-pin-help-title">Lấy lại quyền truy cập</h2><p>Mã PIN chỉ nằm trên trình duyệt này; ứng dụng không thể đọc lại hoặc gửi mã cũ cho bạn.</p><ol className="secure-pin-help-steps"><li>Nếu còn nhớ mã, quay lại nhập và đổi mã trong Trung tâm điều khiển sau khi mở khoá.</li><li>Nếu quên hẳn, bạn có thể xoá <strong>dữ liệu trang web của Tôi Tự Lập</strong> trong cài đặt trình duyệt rồi mở lại ứng dụng để tạo mã mới.</li></ol><p className="secure-pin-help-warning"><AlertTriangle size={17} /> Việc xoá dữ liệu trang cũng xoá dữ liệu xem thử chưa đồng bộ và các thiết lập trên thiết bị này. Dữ liệu tài khoản đã đồng bộ có thể tải lại sau khi đăng nhập.</p><div className="secure-pin-help-actions"><button type="button" onClick={() => { setIssueType("Quên mã PIN"); setView("report"); }}>Báo cáo vấn đề này</button><button type="button" onClick={onClose}>Quay lại nhập mã</button></div></>}
      {view === "report" && <><small className="secure-pin-help-eyebrow">BÁO CÁO SỰ CỐ</small><h2 id="secure-pin-help-title">Ghi lại điều đã xảy ra</h2><p>Mô tả thao tác và thông báo lỗi bạn nhìn thấy. Không ghi mã PIN, OTP hoặc thông tin cá nhân.</p><label className="secure-pin-help-field">Mô tả sự cố<textarea value={details} onChange={(event) => { setDetails(event.target.value); setFeedback(""); }} rows={4} maxLength={1200} placeholder="Ví dụ: Tôi nhập mã nhưng màn hình không phản hồi…" /></label><div className="secure-pin-help-actions">{canShare && <button type="button" onClick={() => void shareReport()}><Share2 size={17} />Chia sẻ báo cáo</button>}<button type="button" onClick={downloadReport}><Download size={17} />Tải tệp báo cáo</button></div><p className="secure-pin-help-status" role="status">{feedback || "Báo cáo chưa được gửi tự động. Bạn chọn nơi chia sẻ hoặc tải tệp để gửi sau."}</p></>}
      {view !== "choose" && <button className="secure-pin-help-back" type="button" onClick={() => { setFeedback(""); setView("choose"); }}><ArrowLeft size={16} /> Các lựa chọn khác</button>}
    </section>
  </div>;
}

function PinPad({ controller }: { controller: Controller }) {
  const disabled = controller.busy || controller.remaining > 0;
  const [helpOpen, setHelpOpen] = useState(false);
  const helpButton = useRef<HTMLButtonElement>(null);
  const closeHelp = () => { setHelpOpen(false); window.requestAnimationFrame(() => helpButton.current?.focus()); };
  const key = (value: string) => <button type="button" key={value} onClick={() => controller.digit(value)} disabled={disabled} aria-label={`Số ${value}`}><strong>{value}</strong></button>;
  return <>
    <div className="secure-pin-dots" role="status" aria-label={`Đã nhập ${controller.input.length} trên 6 số`}>{Array.from({ length: 6 }, (_, index) => <i key={index} className={index < controller.input.length ? "filled" : ""} aria-hidden="true" />)}</div>
    <div className="secure-pin-feedback" role="status" aria-live="polite">{controller.busy ? "Đang kiểm tra mã…" : controller.remaining > 0 ? `Thử lại sau ${controller.remaining} giây` : controller.error || "\u00a0"}</div>
    <div className="secure-pin-grid" role="group" aria-label="Bàn phím mã khoá">{["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(key)}<button ref={helpButton} type="button" className="secure-pin-help" onClick={() => setHelpOpen(true)} aria-label="Báo cáo sự cố hoặc quên mã PIN" aria-expanded={helpOpen}><CircleHelp size={30} strokeWidth={2} aria-hidden="true" /></button>{key("0")}<button type="button" className="secure-pin-delete" onClick={controller.erase} disabled={disabled || !controller.input.length} aria-label="Xoá số cuối"><Delete size={32} strokeWidth={2} aria-hidden="true" /></button></div>
    {helpOpen && createPortal(<PinHelpSheet onClose={closeHelp} />, document.querySelector(".secure-pin-setup, .secure-lock-screen") ?? document.body)}
  </>;
}

function handlePinKey(event: KeyboardEvent<HTMLElement>, controller: Controller, onCancel?: () => void) {
  if (/^\d$/.test(event.key)) { event.preventDefault(); event.stopPropagation(); controller.digit(event.key); }
  else if (event.key === "Backspace") { event.preventDefault(); event.stopPropagation(); controller.erase(); }
  else if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onCancel?.(); }
}

type LockNotice = { id: string; title: string; note: string; time: string; tone: string; Icon: LucideIcon };

export function ScreenLockView({ controller, notifications, total, readIds, selectedId, onSelectNotification }: {
  controller: Controller;
  /** Mỗi dòng là một nguồn kèm số lượng; tiêu đề và ghi chú chỉ hiện sau khi mở khoá. */
  notifications: LockNotice[];
  total?: number;
  readIds: string[];
  selectedId: string | null;
  onSelectNotification: (id: string) => void;
}) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => { root.current?.focus({ preventScroll: true }); }, []);
  return <section ref={root} tabIndex={-1} className="lock-screen secure-lock-screen" role="dialog" aria-modal="true" aria-label="Màn hình khoá Tôi Tự Lập" onKeyDown={(event) => handlePinKey(event, controller)}>
    <div className="secure-lock-wallpaper" aria-hidden="true" />
    <div className="secure-lock-content">
      <header className="secure-lock-heading">
        <span className="app-utility-wordmark secure-lock-wordmark" role="img" aria-label="Tôi Tự Lập">
          <span className="app-utility-logo app-utility-logo-light">
            <Image src="/toi-tu-lap-logo-v9-light.webp" alt="" width={720} height={240} priority unoptimized />
          </span>
          <span className="app-utility-logo app-utility-logo-dark">
            <Image src="/toi-tu-lap-logo-v7-dark.webp" alt="" width={720} height={240} priority unoptimized />
          </span>
        </span>
        <small><LockKeyhole size={13} /> MÀN HÌNH ĐÃ KHOÁ</small>
      </header>
      <div className="secure-lock-pin"><span className="secure-lock-mascot" aria-hidden="true"><Image src="/tro-ly-mascot-transparent.webp" alt="" width={180} height={180} priority unoptimized /></span><h1 className={selectedId ? "notice-target" : undefined}>{selectedId ? "Nhập mã để mở thông báo" : "Nhập mã để mở khoá"}</h1><PinPad controller={controller} /></div>
      <section className={`secure-lock-notices ${notifications.length ? "" : "is-empty"}`} aria-label="Thông báo gần đây">
        <header><div><Bell size={16} /><strong>Thông báo gần đây</strong></div><span>{total ?? notifications.length}</span></header>
        <div className="secure-lock-notice-stack" role="region" aria-label="Danh sách thông báo gần đây" tabIndex={notifications.length > 2 ? 0 : undefined}>
          {notifications.map((item) => <button type="button" key={item.id} className={`secure-lock-notice ${readIds.includes(item.id) ? "read" : ""} ${selectedId === item.id ? "selected" : ""}`} onClick={() => onSelectNotification(item.id)} aria-label={`Mở thông báo ${item.title}: ${item.note}, sau khi nhập mã`}>
            <span className={`secure-lock-notice-icon tone-${item.tone}`}><item.Icon size={20} /></span>
            <span className="secure-lock-notice-copy"><span><b>TÔI TỰ LẬP</b><time>{item.time}</time></span><strong>{item.title}</strong><small>{item.note}</small></span>
          </button>)}
          {!notifications.length && <div className="secure-lock-notice-empty">Chưa có thông báo nào.</div>}
        </div>
      </section>
    </div>
  </section>;
}

export function PinSetupView({ controller, onCancel }: { controller: Controller; onCancel: () => void }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => { root.current?.focus({ preventScroll: true }); }, [controller.flow?.stage]);
  const flow = controller.flow;
  if (!flow) return null;
  const verify = flow.stage === "verify";
  const confirm = flow.stage === "confirm";
  const title = verify ? flow.action === "disable" ? "Tắt khoá màn hình" : "Xác nhận mã hiện tại" : confirm ? "Nhập lại mã vừa tạo" : flow.action === "change" ? "Tạo mã khoá mới" : "Tạo mã khoá màn hình";
  const instruction = verify ? "Nhập mã hiện tại để tiếp tục." : confirm ? "Nhập lại 6 chữ số để xác nhận." : "Chọn 6 chữ số bạn có thể nhớ. Tránh dùng mã quá dễ đoán.";
  return <section ref={root} tabIndex={-1} className="secure-pin-setup" role="dialog" aria-modal="true" aria-label={title} onKeyDown={(event) => handlePinKey(event, controller, onCancel)}>
    <div className="secure-lock-wallpaper" aria-hidden="true" />
    <div className="secure-setup-content">
      <header><button type="button" onClick={onCancel} aria-label="Huỷ thiết lập mã khoá"><ArrowLeft size={20} /></button><span>MÀN HÌNH KHOÁ</span><button type="button" onClick={onCancel} aria-label="Đóng"><X size={20} /></button></header>
      <div className="secure-setup-symbol"><LockKeyhole size={30} /><span><Check size={16} /></span></div>
      <div className="secure-setup-copy"><small>{verify ? "BẢO MẬT TRÊN THIẾT BỊ" : confirm ? "BƯỚC 2 / 2" : "BƯỚC 1 / 2"}</small><h1>{title}</h1><p>{instruction}</p></div>
      <div className="secure-setup-panel"><PinPad controller={controller} />{confirm && <button type="button" className="secure-setup-restart" onClick={controller.restart}>Chọn mã khác</button>}</div>
      <p className="secure-setup-note"><ShieldCheck size={16} /> Mã này chỉ khoá giao diện trên trình duyệt này; không thay cho đăng nhập tài khoản hoặc mã hoá dữ liệu.</p>
    </div>
  </section>;
}
