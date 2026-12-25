"use client";
// Mục Màn hình khởi động ở Quản trị nội dung: các màn hình lúc mở app giữ lại để dùng sau, chạy thử được từ đầu tới lúc vào trang Hôm nay.
// Mẫu 777 vẽ bằng CSS (components/launch-keyhole.tsx), các mẫu còn lại là hàm vẽ theo thời gian (components/launch-designs.ts). Trang Hôm nay ở dưới là ảnh chụp với dữ liệu mẫu.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, LockKeyhole, Moon, Play, Rocket, RotateCcw, Sun, X } from "lucide-react";
import { LAUNCH_DESIGNS, type LaunchDesign } from "./launch-designs";
import { LaunchKeyhole } from "./launch-keyhole";
import { H, Stage, W, launchArt, type LaunchTheme } from "./launch-kit";
import { EDITORIAL_APP_HOME } from "../lib/editorial-session";
import "../app/launch-library.css";

type Intro = Pick<LaunchDesign, "id" | "name" | "note"> & Partial<LaunchDesign>;
/** Các mẫu trong kho, theo số. Mẫu không có build là mẫu vẽ bằng CSS. */
export const LAUNCH_SHELF: readonly Intro[] = [
  { id: "777", name: "Lỗ khoá", note: "Nhìn qua lỗ khoá thấy căn phòng nhỏ, rồi lao qua đó vào app. Buổi tối đèn bàn bật sáng." },
  ...LAUNCH_DESIGNS,
];
const THEMES = [{ id: "light", label: "Sáng", Icon: Sun }, { id: "dark", label: "Tối", Icon: Moon }] as const;

/** Chờ ảnh trang Hôm nay tải xong rồi mới chạy, để lúc vào app không thấy trang trống. Mạng chậm quá thì chạy luôn. */
const artReady = (theme: LaunchTheme) => Promise.race([
  Promise.all(Object.values(launchArt(theme)).map(src => { const image = new Image(); image.src = src; return image.decode().catch(() => {}); })),
  new Promise(done => setTimeout(done, 1500)),
]);
const wantsCalm = () => document.documentElement.dataset.reduceMotion === "true" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const WIDE = "(min-width: 900px)";
const watchWide = (run: () => void) => { const query = window.matchMedia(WIDE); query.addEventListener("change", run); return () => query.removeEventListener("change", run); };
/** Máy tính: đủ chỗ xem giao diện sáng và tối cạnh nhau. */
const useWide = () => useSyncExternalStore(watchWide, () => window.matchMedia(WIDE).matches, () => false);

type StageProps = { theme: LaunchTheme; play: boolean; onEnd?: () => void };
function DrawnIntro({ design, theme, play, onEnd }: StageProps & { design: LaunchDesign }) {
  const art = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = art.current;
    if (!svg) return;
    const draw = design.build(new Stage(svg, theme));
    let frame = 0, begin = 0, current = true;
    const step = (now: number) => {
      begin ||= now;
      const time = Math.min(design.seconds, (now - begin) / 1000);
      draw(time);
      if (time < design.seconds) frame = requestAnimationFrame(step); else onEnd?.();
    };
    draw(play ? 0 : design.still);
    if (play) void artReady(theme).then(() => { if (current) frame = requestAnimationFrame(step); });
    return () => { current = false; cancelAnimationFrame(frame); svg.replaceChildren(); };
  }, [design, theme, play, onEnd]);
  return <svg ref={art} viewBox={`0 0 ${W} ${H}`}/>;
}
/** Trang Hôm nay nằm dưới mẫu vẽ bằng CSS, có cả logo ở đầu trang vì mẫu đó không có tên app bay về. */
function TodayPicture({ theme }: { theme: LaunchTheme }) {
  const art = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = art.current;
    if (!svg) return;
    const stage = new Stage(svg, theme);
    stage.home();
    stage.logo();
    return () => svg.replaceChildren();
  }, [theme]);
  return <svg ref={art} viewBox={`0 0 ${W} ${H}`}/>;
}
/** Một mẫu trên khung 414 × 896 điểm, thu phóng theo chỗ chứa. play: chạy từ đầu tới lúc vào app; không thì đứng ở một khung hình. Chỉ để xem, không bấm được. */
function IntroStage({ intro, theme, play, onEnd }: StageProps & { intro: Intro }) {
  return <div className="lsl-stage" data-theme={theme} inert aria-hidden="true">
    {intro.build ? <DrawnIntro design={intro as LaunchDesign} theme={theme} play={play} onEnd={onEnd}/> : <>
      {play && <TodayPicture theme={theme}/>}
      <LaunchKeyhole theme={theme} play={play} onEnd={onEnd}/>
    </>}
  </div>;
}

/** Chạy thử: điện thoại xem trọn màn hình, máy tính xem sáng và tối cạnh nhau. Đang chạy thì thanh điều khiển ẩn đi, chạy xong thì hiện lại; chạm vào hình để ẩn hoặc hiện. */
function IntroViewer({ index, theme, onIndex, onTheme, onClose }: { index: number; theme: LaunchTheme; onIndex: (next: number) => void; onTheme: (next: LaunchTheme) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), wide = useWide(), [calm] = useState(wantsCalm), [play, setPlay] = useState(!calm), [round, setRound] = useState(0), [bar, setBar] = useState(calm);
  const intro = LAUNCH_SHELF[index], total = LAUNCH_SHELF.length, shown = bar || wide;
  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
    node?.focus();
  }, []);
  const end = useCallback(() => setBar(true), []);
  /** Chạy lại từ đầu, có thể đổi mẫu hoặc đổi giao diện trước khi chạy. Máy bật giảm chuyển động thì chỉ chạy khi bấm Chạy thử. */
  const start = (asked: boolean) => { const run = asked || !calm; setPlay(run); setBar(!run); setRound(count => count + 1); };
  const go = (step: number) => { onIndex((index + step + total) % total); start(false); };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowLeft") go(-1);
    else if (event.key === "ArrowRight") go(1);
  };
  return <dialog ref={dialog} className="lsl-view" tabIndex={-1} aria-labelledby="lsl-view-title" onClose={onClose} onKeyDown={onKey}>
    <div className="lsl-screens">{THEMES.filter(({ id }) => wide || id === theme).map(({ id }) => <IntroStage key={`${intro.id}-${id}-${round}`} intro={intro} theme={id} play={play} onEnd={end}/>)}</div>
    {!wide && <button type="button" className="lsl-tap" aria-label={bar ? "Ẩn thanh điều khiển" : "Hiện thanh điều khiển"} onClick={() => setBar(on => !on)}/>}
    <div className="lsl-bar" data-hidden={shown ? undefined : true} inert={!shown}>
      <div className="lsl-bar-head"><h2 id="lsl-view-title">Mẫu {intro.id} · {intro.name}</h2>
        <button type="button" className="lsl-round" aria-label="Đóng" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true"/></button></div>
      {!wide && <div className="lsl-pick" role="group" aria-label="Giao diện">{THEMES.map(({ id, label, Icon }) => <button key={id} type="button" aria-pressed={theme === id} onClick={() => { onTheme(id); start(false); }}><Icon size={16} aria-hidden="true"/> {label}</button>)}</div>}
      <div className="lsl-bar-play"><button type="button" className="lsl-round" aria-label="Mẫu trước" onClick={() => go(-1)}><ChevronLeft size={22} aria-hidden="true"/></button>
        <button type="button" className="lsl-replay" onClick={() => start(true)}>{play ? <RotateCcw size={18} aria-hidden="true"/> : <Play size={18} aria-hidden="true"/>} {play ? "Chạy lại" : "Chạy thử"}</button>
        <button type="button" className="lsl-round" aria-label="Mẫu sau" onClick={() => go(1)}><ChevronRight size={22} aria-hidden="true"/></button></div>
    </div>
  </dialog>;
}

export function LaunchLibrary({ navigation }: { navigation?: ReactNode }) {
  const [theme, setTheme] = useState<LaunchTheme>("light"), [viewing, setViewing] = useState<number | null>(null);
  return <main className="ce-admin lsl"><div className="ce-wrap">
    <header className="ce-top"><a className="ce-back" href={EDITORIAL_APP_HOME}><ArrowLeft size={18}/> Về Tôi Tự Lập</a><span className="ce-private"><LockKeyhole size={14}/> Quản trị riêng</span></header>
    <section className="ce-heading"><p className="ce-kicker"><Rocket size={16}/> Tôi Tự Lập <ChevronRight size={14}/> Màn hình khởi động</p><h1>Quản trị nội dung</h1>
      <p>Các màn hình khởi động giữ ở đây để dùng lại sau. App đang chạy mẫu 850 Nắng dâng đầy chữ, chưa dùng mẫu nào trong kho.</p></section>
    {navigation}
    <div className="acl-tools"><div className="acl-seg" role="group" aria-label="Giao diện xem trước">
      {THEMES.map(({ id, label, Icon }) => <button key={id} type="button" aria-pressed={theme === id} onClick={() => setTheme(id)}><Icon size={16} aria-hidden="true"/> {label}</button>)}
    </div></div>
    <p className="ce-muted lsl-hint">Chạm một hình để chạy thử từ lúc mở app tới khi vào trang Hôm nay.</p>
    <div className="lsl-grid">{LAUNCH_SHELF.map((intro, index) => <section className="lsl-item" key={intro.id} aria-labelledby={`lsl-${intro.id}`}>
      <div className="lsl-shot"><IntroStage intro={intro} theme={theme} play={false}/><span className="lsl-badge" aria-hidden="true"><Play size={17} fill="currentColor"/></span>
        <button type="button" className="lsl-open" aria-label={`Chạy thử mẫu ${intro.id}, ${intro.name}`} onClick={() => setViewing(index)}/></div>
      <h2 id={`lsl-${intro.id}`}><b>{intro.id}</b> {intro.name}</h2>
      <p className="ce-muted">{intro.note}</p>
    </section>)}</div>
  </div>
  {viewing !== null && <IntroViewer index={viewing} theme={theme} onIndex={setViewing} onTheme={setTheme} onClose={() => setViewing(null)}/>}
  </main>;
}
