"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject, type UIEvent } from "react";
import { ArrowRight, ArrowUpRight, Bird, CalendarDays, Check, ChevronLeft, ChevronsRight, ClipboardList, Clock3, CookingPot, House, ListTodo, PiggyBank, ReceiptText, BanknoteArrowDown, Luggage, ShieldAlert, Sparkles, Users, WalletCards } from "lucide-react";

export const ONBOARDING_SEEN_KEY = "ttl-os-first-relief-seen-v1";
export type OnboardingDestination = "home" | "checklist" | "tasks" | "money" | "meal" | "coach";
export type OnboardingStep = 0 | 1 | 2 | 3 | 4;

const screens = [
  { kind: "welcome", progressTitle: "Chào mừng", category: "Tự Lập Là Chuyện Nhỏ", icon: Sparkles, title: ["Chào mừng đến với ứng dụng", "Tôi Tự Lập"], description: "Công cụ cho chuyện ăn ở, tiền bạc và việc cần làm. Cò Vàng giúp bạn tìm bước tiếp theo.", shortTitle: "Chào mừng đến với Tôi Tự Lập", launch: null, action: null },
  { kind: "daily", progressTitle: "Đời sống", category: "Đời sống hằng ngày", icon: House, title: ["Việc thường ngày,", "xử lý gọn hơn."], description: "Tìm món từ đồ sẵn có, phối đồ theo dịp, dọn góc sống và tìm lại giấy tờ cần dùng.", shortTitle: "Công cụ cho việc thường ngày", launch: "meal", action: "Thử Ăn uống" },
  { kind: "money", progressTitle: "Tiền bạc", category: "Tiền bạc", icon: WalletCards, title: ["Tiền của bạn,", "rõ từng khoản."], description: "Ghi thu chi, dành tiền cho khoản sắp tới, theo dõi quỹ tiết kiệm và chia hoá đơn.", shortTitle: "Thu chi, quỹ và chia tiền", launch: "money", action: "Mở Ví tự lập" },
  { kind: "work", progressTitle: "Việc & lịch", category: "Việc & lịch", icon: ClipboardList, title: ["Biết bước tiếp.", "Dễ quay lại làm."], description: "Checklist gợi ý từng bước. Lưu việc cần làm và lịch hẹn vào công cụ để tiếp tục thực hiện.", shortTitle: "Checklist, việc và lịch", launch: "checklist", action: "Mở Checklist" },
  { kind: "coach", progressTitle: "Cò Vàng", category: "Trợ lý & Sự Cố", icon: Bird, title: ["Chưa biết cách?", "Hỏi Cò Vàng."], description: "Tìm gợi ý và mở đúng công cụ với Cò Vàng. Khi có sự cố, xem hướng dẫn theo tình huống.", shortTitle: "Cò Vàng và hướng dẫn Sự Cố", launch: "coach", action: "Gặp Cò Vàng" },
] as const;
type OnboardingScene = typeof screens[number]["kind"];

export function resolveOnboardingScroll(scrollLeft: number, pageWidth: number): OnboardingStep {
  if (!Number.isFinite(scrollLeft) || !Number.isFinite(pageWidth) || pageWidth <= 0) return 0;
  return Math.max(0, Math.min(screens.length - 1, Math.round(scrollLeft / pageWidth))) as OnboardingStep;
}

type PageProps = {
  step: OnboardingStep;
  isMember: boolean;
  onStep: (step: OnboardingStep) => void;
  onSkip: () => void;
  onFinish: (destination: OnboardingDestination) => void;
  viewportRef?: RefObject<HTMLDivElement | null>;
  onViewportScroll?: (event: UIEvent<HTMLDivElement>) => void;
  onViewportInteract?: () => void;
  revealedSteps?: readonly OnboardingStep[];
};

function Brand() {
  return <span className="onboarding-brand" role="img" aria-label="Tôi Tự Lập"><span className="app-utility-wordmark" aria-hidden="true">
    <span className="app-utility-logo app-utility-logo-light"><Image src="/toi-tu-lap-header-logo.webp" alt="" width={720} height={240} loading="eager" unoptimized /></span>
    <span className="app-utility-logo app-utility-logo-dark"><Image src="/toi-tu-lap-header-logo-dark.webp" alt="" width={720} height={240} loading="eager" unoptimized /></span>
  </span></span>;
}

function WelcomeArt() {
  return <div className="onboarding-welcome-art">
    <div className="onboarding-welcome-halo"><span /></div>
    <svg className="onboarding-welcome-orbit" viewBox="0 0 320 300" fill="none"><ellipse cx="160" cy="150" rx="148" ry="106" transform="rotate(-24 160 150)" /><path d="M42 82L45 74L48 82L56 85L48 88L45 96L42 88L34 85Z" /><circle cx="282" cy="210" r="3" /><circle cx="83" cy="256" r="2" /></svg>
    <div className="onboarding-welcome-character"><Image src="/onboarding/co-vang-welcome-v167.webp" alt="" width={1254} height={1254} unoptimized loading="eager" draggable={false} /></div>
    <span className="onboarding-welcome-greeting">Chào bạn!<Sparkles size={12} /></span>
    <span className="onboarding-welcome-tool onboarding-welcome-meal"><CookingPot size={19} strokeWidth={1.65} /><span>Ăn uống</span></span>
    <span className="onboarding-welcome-tool onboarding-welcome-money"><WalletCards size={19} strokeWidth={1.65} /><span>Tiền bạc</span></span>
    <span className="onboarding-welcome-tool onboarding-welcome-work"><ClipboardList size={19} strokeWidth={1.65} /><span>Việc & lịch</span></span>
    <span className="onboarding-welcome-tool onboarding-welcome-coach"><Bird size={19} strokeWidth={1.65} /><span>Cò Vàng</span></span>
  </div>;
}

function MealSketch() {
  return <svg className="onboarding-plate-sketch" viewBox="0 0 144 132" fill="none" aria-hidden="true">
    <defs><linearGradient id="onboarding-plate-rim" x1="24" y1="15" x2="116" y2="111" gradientUnits="userSpaceOnUse"><stop stopColor="#fffefa" /><stop offset="1" stopColor="#e5dcc9" /></linearGradient><radialGradient id="onboarding-yolk"><stop offset="0" stopColor="#ffe477" /><stop offset="1" stopColor="#f5ba38" /></radialGradient></defs>
    <ellipse cx="72" cy="119" rx="47" ry="6" fill="#baa77b" opacity=".16" />
    <ellipse cx="10" cy="42" rx="5.5" ry="9" fill="#dfd5bf" stroke="#b8a47c" strokeWidth="1.3" /><path d="M10 51V100" stroke="#b8a47c" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M131 32L127 100M138 33L134 101" stroke="#b39664" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="72" cy="64" r="49" fill="url(#onboarding-plate-rim)" stroke="#d8ccb4" strokeWidth="1.2" />
    <circle cx="72" cy="64" r="40" fill="#fffaf0" stroke="#e5dbc6" strokeWidth="1.2" />
    <ellipse cx="68" cy="74" rx="29" ry="24" fill="#efe1be" />
    <g fill="#fff8e9">{[[44,70,-25],[48,81,25],[53,90,-15],[64,86,30],[67,96,-25],[80,86,15],[89,72,-20],[89,87,35],[62,69,20],[77,94,-15]].map(([x,y,angle]) => <ellipse key={x + ":" + y} cx={x} cy={y} rx="2.8" ry="1.1" transform={"rotate(" + angle + " " + x + " " + y + ")"} />)}</g>
    <path d="M48 51C52 39 61 43 68 39C78 37 88 46 89 56C98 65 84 77 75 75C63 80 49 74 45 67C36 63 39 54 48 51Z" fill="#fffefa" stroke="#e5d5ad" strokeWidth="1.4" />
    <circle cx="68" cy="56" r="12" fill="url(#onboarding-yolk)" stroke="#ebba45" /><path d="M61 53C65 49 68 49 73 50" stroke="#fff1b1" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="97" cy="79" r="9" fill="#df785d" /><circle cx="97" cy="79" r="6.2" fill="#f09b7b" stroke="#f8c0a4" /><circle cx="88" cy="94" r="7.5" fill="#e78465" /><circle cx="88" cy="94" r="4.8" fill="#f3ad8c" stroke="#f8c0a4" />
    <g fill="#ffe1a6"><ellipse cx="97" cy="75" rx="1.1" ry="1.7" /><ellipse cx="100" cy="81" rx="1.6" ry="1" /><ellipse cx="94" cy="81" rx="1.6" ry="1" /><ellipse cx="88" cy="91" rx=".9" ry="1.3" /><ellipse cx="90.5" cy="95" rx="1.2" ry=".8" /><ellipse cx="85.5" cy="95" rx="1.2" ry=".8" /></g>
    <path d="M40 78C28 80 31 94 43 94C52 91 53 82 40 78ZM55 93C44 94 45 105 58 105C67 101 65 95 55 93Z" fill="#96b582" />
    <path d="M35 84L46 89M39 86L40 82M42 88L44 84M50 99L60 100M54 99L55 96" stroke="#72955f" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M60 23C69 20 81 21 89 25" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
  </svg>;
}

function ToolSketch({ kind }: { kind: "clothes" | "house" | "papers" }) {
  return <svg className={"onboarding-tool-sketch onboarding-tool-sketch-" + kind} viewBox="0 0 64 58" fill="none" aria-hidden="true">
    <ellipse cx="32" cy="52" rx="22" ry="3" fill="currentColor" opacity=".1" />
    {kind === "clothes" ? <>
      <path d="M29 9C29 3 37 3 37 8C37 12 32 12 32 17M32 17L13 28H51L32 17Z" stroke="#bb87a3" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M23 17L15 21L7 33L17 38L22 30V49H42V30L47 38L57 33L49 21L41 17C39 21 36 23 32 23C28 23 25 21 23 17Z" fill="#f4cada" stroke="#be89a4" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M25 19C28 25 36 25 39 19M25 45H39M11 32L17 35M47 35L53 32" stroke="#fff2f6" strokeWidth="1.7" strokeLinecap="round" />
    </> : kind === "house" ? <>
      <path d="M13 26L32 10L51 26V49H13V26Z" fill="#dceaf7" stroke="#8ea7bf" strokeWidth="1.3" /><path d="M8 27L32 7L56 27" stroke="#7896b5" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="26" y="33" width="12" height="16" rx="2" fill="#8eaccc" /><circle cx="35" cy="42" r=".8" fill="#f5f9fe" />
      <rect x="17" y="29" width="7" height="8" rx="1.5" fill="#fff8d8" /><rect x="40" y="29" width="7" height="8" rx="1.5" fill="#fff8d8" /><path d="M20.5 29V37M17 33H24M43.5 29V37M40 33H47" stroke="#b2c3d0" />
      <path d="M54 46V38M54 42C48 43 48 37 54 39M54 41C60 40 59 35 54 38" stroke="#7da487" strokeWidth="1.7" strokeLinecap="round" /><rect x="50.5" y="45" width="7" height="7" rx="1.5" fill="#b1c3a8" />
    </> : <>
      <path d="M9 20C9 18 11 16 13 16H25L30 21H53V47C53 50 51 51 49 51H13C11 51 9 49 9 47V20Z" fill="#cfc4e1" stroke="#9b8bb3" strokeWidth="1.3" />
      <rect x="15" y="13" width="27" height="31" rx="3" transform="rotate(-5 28.5 28.5)" fill="#f3eef8" stroke="#cec4d9" />
      <g transform="rotate(4 32 25)"><rect x="19" y="7" width="27" height="35" rx="3" fill="#fffdfa" stroke="#cec4d9" /><path d="M24 15H40M24 20H37M24 25H40" stroke="#c2b6d2" strokeWidth="1.7" strokeLinecap="round" /></g>
      <path d="M8 29C8 27 10 26 12 26H52C54 26 56 28 55 31L51 48C51 50 49 51 47 51H13C11 51 10 49 10 47L8 29Z" fill="#e9e1f2" stroke="#a997bc" strokeWidth="1.3" /><rect x="25" y="35" width="13" height="5" rx="2.5" fill="#fcfaff" />
    </>}
  </svg>;
}

function MapLinks({ branches }: { branches: 2 | 3 }) {
  return <div className="onboarding-map-links" data-branches={branches} aria-hidden="true"><span className="onboarding-map-stem" /><span className="onboarding-map-left" />{branches === 3 && <span className="onboarding-map-center" />}<span className="onboarding-map-right" /></div>;
}

function SceneObject({ kind }: { kind: "money" | "work" | "coach" }) {
  const image = kind === "money" ? "/onboarding/money-v164.webp" : kind === "work" ? "/onboarding/plan-v164.webp" : "/onboarding/co-vang-guide-v167.webp";
  return <div className={"onboarding-scene-object onboarding-scene-object-" + kind}><span className="onboarding-object-disc" /><Image src={image} alt="" width={1254} height={1254} unoptimized loading="lazy" draggable={false} /><Sparkles className="onboarding-object-spark" size={17} strokeWidth={1.4} /></div>;
}

function DailyPreview() {
  return <div className="onboarding-showcase onboarding-daily-showcase">
    <div className="onboarding-preview-surface onboarding-kitchen-preview">
      <div className="onboarding-preview-top"><span className="onboarding-preview-app"><CookingPot size={18} />Ăn uống</span><small>MINH HOẠ</small></div>
      <div className="onboarding-kitchen-scene"><div><div className="onboarding-kitchen-heading"><strong>Có gì trong bếp?</strong><span>Chọn món từ đồ đang có</span></div><div className="onboarding-ingredients">{["Cơm", "Trứng", "Cà chua", "Rau"].map(item => <span key={item}>{item}</span>)}</div></div><MealSketch /></div>
      <div className="onboarding-recipe-preview"><span className="onboarding-recipe-art"><CookingPot size={21} strokeWidth={1.6} /></span><div><small>GỢI Ý MÓN QUEN</small><strong>Cơm trứng cà chua</strong><span><Clock3 size={12} />Khoảng 12 phút</span></div><ArrowUpRight size={17} /></div>
    </div>
    <div className="onboarding-daily-tools">
      <div><ToolSketch kind="clothes" /><strong>Mặc gì</strong></div>
      <div><ToolSketch kind="house" /><strong>Nhà ở</strong></div>
      <div><ToolSketch kind="papers" /><strong>Giấy tờ</strong></div>
    </div>
  </div>;
}

function MoneyPreview() {
  return <div className="onboarding-showcase onboarding-money-showcase">
    <div className="onboarding-map onboarding-money-map" data-map="money">
      <div className="onboarding-preview-surface onboarding-money-preview onboarding-map-root">
        <div className="onboarding-preview-top"><span className="onboarding-preview-app"><WalletCards size={18} />Ví tự lập</span><small>MINH HOẠ</small></div>
        <div className="onboarding-object-scene"><div className="onboarding-object-copy"><span className="onboarding-money-label">Dành trước cho</span><strong className="onboarding-money-purpose">Tiền nhà</strong><strong className="onboarding-money-amount">1.500.000<span>₫</span></strong></div><SceneObject kind="money" /></div>
      </div>
      <MapLinks branches={3} />
      <div className="onboarding-money-tools onboarding-map-nodes"><div data-node="ledger"><span><ReceiptText size={19} strokeWidth={1.6} /></span><strong>Thu chi</strong></div><div data-node="fund"><span><PiggyBank size={19} strokeWidth={1.6} /></span><strong>Quỹ nhỏ</strong></div><div data-node="split"><span><Users size={19} strokeWidth={1.6} /></span><strong>Chia tiền</strong></div></div>
    </div>
    <div className="onboarding-expense-preview"><span className="onboarding-expense-glyph"><BanknoteArrowDown size={22} /></span><div><small>Ăn uống · Đi lại · Mua sắm</small><strong>Ghi chi nhanh</strong></div><ArrowUpRight size={17} /></div>
  </div>;
}

function WorkPreview() {
  return <div className="onboarding-showcase onboarding-work-showcase onboarding-map" data-map="checklist">
    <div className="onboarding-preview-surface onboarding-checklist-preview onboarding-map-root">
      <div className="onboarding-preview-top"><span className="onboarding-preview-app"><ClipboardList size={18} />Checklist</span><small>MINH HOẠ</small></div>
      <div className="onboarding-object-scene"><div className="onboarding-object-copy"><strong className="onboarding-checklist-title"><span>Chuẩn bị</span><span>Cho ngày mai</span></strong>
        <div className="onboarding-checklist-row" data-example-step="1"><span className="onboarding-example-check"><Check size={12} strokeWidth={2.5} /></span><span>Chọn việc cần ưu tiên</span></div>
        <div className="onboarding-checklist-row" data-example-step="2"><span className="onboarding-example-check"><Check size={12} strokeWidth={2.5} /></span><span>Xem lịch cần nhớ</span></div>
      </div><SceneObject kind="work" /></div>
    </div>
    <MapLinks branches={2} />
    <div className="onboarding-work-destinations onboarding-map-nodes">
      <div data-node="tasks"><span className="onboarding-destination-glyph"><ListTodo size={22} /></span><strong>Việc của tôi</strong><span>Giữ việc cần làm</span></div>
      <div data-node="calendar"><span className="onboarding-destination-glyph"><CalendarDays size={22} /></span><strong>Lịch</strong><span>Giữ mốc cần nhớ</span></div>
    </div>
  </div>;
}

function CoachPreview() {
  return <div className="onboarding-showcase onboarding-coach-showcase">
    <div className="onboarding-preview-surface onboarding-chat-preview">
      <div className="onboarding-preview-top"><span className="onboarding-preview-app"><Bird size={18} />Trợ lý cò vàng</span><small>MINH HOẠ</small></div>
      <div className="onboarding-object-scene">
        <div className="onboarding-conversation"><div className="onboarding-chat-question">Đi du lịch 3 ngày, mang gì?</div><div className="onboarding-chat-answer">Chọn điểm đến để soạn đồ vừa đủ nhé.</div></div>
        <SceneObject kind="coach" />
      </div>
      <div className="onboarding-chat-tool"><span className="onboarding-chat-tool-glyph"><Luggage size={20} strokeWidth={1.6} /></span><div><small>GỢI Ý TIẾP THEO</small><strong>Soạn đồ nhanh</strong></div><ArrowUpRight size={17} /></div>
    </div>
    <div className="onboarding-incident-preview"><span><ShieldAlert size={23} strokeWidth={1.7} /></span><div><strong>Sự Cố</strong><small>Quên chìa · Xe hỏng · Nghi lừa đảo</small></div><ArrowUpRight size={17} /></div>
  </div>;
}

function Showcase({ scene }: { scene: OnboardingScene }) {
  return <div className={"onboarding-hero onboarding-hero-" + scene} aria-hidden="true"><div className="onboarding-feature-wash" /><div className="onboarding-cinema-light"><span /><span /></div><div className="onboarding-art-parallax">
    {scene === "welcome" ? <WelcomeArt /> : scene === "daily" ? <DailyPreview /> : scene === "money" ? <MoneyPreview /> : scene === "work" ? <WorkPreview /> : <CoachPreview />}
  </div></div>;
}

export function OnboardingPage({ step, isMember, onStep, onSkip, onFinish, viewportRef, onViewportScroll, onViewportInteract, revealedSteps = [step] }: PageProps) {
  const current = screens[step];
  const primaryLabel = step === 0 ? "Khám phá" : step === screens.length - 1 ? "Bắt đầu" : "Tiếp tục";
  return <>
    <div className="onboarding-ambient" aria-hidden="true"><span /><span /></div>
    <header className="onboarding-header">
      <div className="onboarding-header-top"><Brand /><button type="button" className="onboarding-skip" onClick={onSkip}><span>Bỏ qua</span><ChevronsRight size={15} strokeWidth={1.8} aria-hidden="true" /></button></div>
      <div className="onboarding-progress-row">
        <div className="onboarding-progress-heading"><span>Giới thiệu ứng dụng</span><span className="onboarding-page-count" aria-hidden="true">{step + 1}<span>{" / 5"}</span></span></div>
        <div className="onboarding-progress" role="progressbar" aria-label="Tiến trình giới thiệu" aria-valuemin={0} aria-valuemax={screens.length} aria-valuenow={step + 1} aria-valuetext={"Màn " + (step + 1) + " trên " + screens.length + ": " + current.progressTitle} style={{ "--onboarding-current-page": step } as CSSProperties}>
          <ol className="onboarding-progress-stages" aria-hidden="true">{screens.map((screen,index)=><li key={screen.kind} className="onboarding-progress-stage" data-state={index < step ? "passed" : index === step ? "current" : "upcoming"} style={{ "--onboarding-stage-index": index } as CSSProperties}><span className="onboarding-progress-track"><span className="onboarding-progress-fill" /></span></li>)}</ol>
        </div>
      </div>
    </header>
    <div ref={viewportRef} className="onboarding-viewport" role="group" aria-roledescription="chuỗi giới thiệu" aria-label="Giới thiệu Tôi Tự Lập" onDragStart={event => event.preventDefault()} onScroll={onViewportScroll} onPointerDown={onViewportInteract} onWheel={onViewportInteract}>
      <div className="onboarding-track">
        {screens.map((screen, index) => { const Icon = screen.icon; return <section key={screen.shortTitle} className={"onboarding-slide onboarding-slide-" + screen.kind + (step === index ? " is-active" : "") + (revealedSteps.includes(index as OnboardingStep) ? " is-presenting" : "")} style={{ "--onboarding-scene-index": index } as CSSProperties} inert={step !== index} aria-hidden={step !== index} aria-label={(index + 1) + " / " + screens.length + ": " + screen.shortTitle}>
          <div className="onboarding-slide-inner"><Showcase scene={screen.kind} />
            <div className="onboarding-copy"><span className="onboarding-category"><Icon size={14} aria-hidden="true" />{screen.category}</span><h2 id={"onboarding-title-" + index} tabIndex={-1}><span>{screen.title[0]}</span><span className="onboarding-title-emphasis">{screen.title[1]}</span></h2><p id={"onboarding-description-" + index}>{screen.description}</p>
            </div>
          </div>
        </section>; })}
      </div>
    </div>
    <footer className="onboarding-footer">
      <div className={"onboarding-action-row" + (step === 0 ? " is-first" : "")}>
        <button type="button" className="onboarding-back" disabled={step === 0} aria-label="Trở về màn trước" onClick={() => onStep(Math.max(0, step - 1) as OnboardingStep)}><ChevronLeft size={20} strokeWidth={1.8} aria-hidden="true" /></button>
        <button type="button" className="onboarding-primary" onClick={step === screens.length - 1 ? () => onFinish("home") : () => onStep((step + 1) as OnboardingStep)}><span className="onboarding-primary-label" key={primaryLabel}>{primaryLabel}</span><span className="onboarding-primary-arrow" aria-hidden="true"><ArrowRight size={20} strokeWidth={1.8} /></span></button>
      </div>
      <div className="onboarding-footer-secondary">{current.launch ? <button type="button" className="onboarding-tool-link" onClick={() => onFinish(current.launch)}><span>{current.action}</span><ArrowUpRight size={14} aria-hidden="true" /></button> : <span className="onboarding-account-note">{isMember ? "Bắt đầu từ việc bạn đang cần." : "Dùng ngay, không cần tài khoản."}</span>}</div>
    </footer>
  </>;
}

export function OnboardingScreen({ isMember, onSkip, onFinish }: { isMember: boolean; onSkip: () => void; onFinish: (destination: OnboardingDestination) => void }) {
  const [step, setStep] = useState<OnboardingStep>(0);
  // Keep each scene's timeline mounted: first arrival plays it; returning never resets it.
  const [revealedSteps, setRevealedSteps] = useState<readonly OnboardingStep[]>([0]);
  const panel = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement | null>(null);
  const currentStep = useRef<OnboardingStep>(0);
  const scrollTarget = useRef<OnboardingStep | null>(null);
  const revealStep = (next: OnboardingStep) => {
    setRevealedSteps(previous => previous.includes(next) ? previous : [...previous, next]);
  };

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    return () => { if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, []);
  useEffect(() => {
    const slide = panel.current?.querySelector<HTMLElement>(".onboarding-slide.is-active");
    if (slide) slide.scrollTop = 0;
    panel.current?.querySelector<HTMLElement>("#onboarding-title-" + step)?.focus({ preventScroll: true });
  }, [step]);
  useEffect(() => {
    const element = viewport.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      scrollTarget.current = null;
      element.scrollTo({ left: currentStep.current * element.clientWidth, behavior: "auto" });
      panel.current?.style.setProperty("--onboarding-scroll-position", String(currentStep.current));
      revealStep(currentStep.current);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const changeStep = (next: OnboardingStep) => {
    currentStep.current = next;
    setStep(next);
    const element = viewport.current;
    if (!element || element.clientWidth <= 0) { scrollTarget.current = null; revealStep(next); return; }
    const reduceMotion = document.documentElement.dataset.reduceMotion === "true" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panel.current?.style.setProperty("--onboarding-scroll-position", String(reduceMotion ? next : element.scrollLeft / element.clientWidth));
    const aligned = Math.abs(element.scrollLeft - next * element.clientWidth) <= 1;
    scrollTarget.current = aligned ? null : next;
    if (reduceMotion || aligned) revealStep(next);
    element.scrollTo({ left: next * element.clientWidth, behavior: reduceMotion ? "auto" : "smooth" });
  };
  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    const element = event.currentTarget, width = element.clientWidth;
    if (width <= 0) return;
    const position = Math.max(0, Math.min(screens.length - 1, element.scrollLeft / width));
    panel.current?.style.setProperty("--onboarding-scroll-position", String(position));
    if (scrollTarget.current !== null) {
      if (Math.abs(element.scrollLeft - scrollTarget.current * width) > 1) return;
      scrollTarget.current = null;
    }
    const next = resolveOnboardingScroll(element.scrollLeft, width);
    if (Math.abs(element.scrollLeft - next * width) <= 1) revealStep(next);
    if (next !== currentStep.current) { currentStep.current = next; setStep(next); }
  };
  const handleKey = (event: KeyboardEvent<HTMLElement>) => {
    event.stopPropagation();
    if (event.key === "Escape") { event.preventDefault(); onSkip(); return; }
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      changeStep(Math.max(0, Math.min(screens.length - 1, step + (event.key === "ArrowRight" ? 1 : -1))) as OnboardingStep);
      return;
    }
    if (event.key !== "Tab") return;
    const controls = Array.from(panel.current?.querySelectorAll<HTMLButtonElement>("button:not([disabled])") ?? []).filter(element => element.tabIndex >= 0 && !element.closest("[inert]") && element.getClientRects().length > 0);
    const first = controls[0], last = controls.at(-1), active = document.activeElement;
    if (!first || !last) { event.preventDefault(); return; }
    const onHeading = active === panel.current?.querySelector("#onboarding-title-" + step);
    if (event.shiftKey && (active === first || onHeading)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
  };

  return <section ref={panel} className={"onboarding-screen onboarding-scene-" + screens[step].kind} role="dialog" aria-modal="true" aria-labelledby={"onboarding-title-" + step} aria-describedby={"onboarding-description-" + step} onKeyDown={handleKey} onPointerDown={event => event.stopPropagation()} onPointerUp={event => event.stopPropagation()}>
    <OnboardingPage step={step} isMember={isMember} onStep={changeStep} onSkip={onSkip} onFinish={onFinish} viewportRef={viewport} onViewportScroll={handleScroll} onViewportInteract={() => { scrollTarget.current = null; }} revealedSteps={revealedSteps} />
  </section>;
}
