"use client";
import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Compass, House, IdCard, LayoutDashboard, LogIn, PanelBottom, PencilLine, Rocket, Shapes, Tv } from "lucide-react";
import { EditorialOverview } from "./editorial-overview";
import { EditorialStudio } from "./editorial-studio";
import { TvChannelDesk } from "./tv-channel-desk";
import { AccountCardLibrary } from "./account-card-library";
import type { EditGuard, EditorialRef, ReportEditGuard } from "../lib/editorial-overview";

type LibraryProps = { navigation?: ReactNode };
/** Kho mẫu có nhiều hình và kiểu riêng nên chỉ tải khi mở mục của nó. Tải hỏng thì báo ngay trong mục, không đụng tới phần đang biên tập. */
function LazyLibrary({ open, navigation }: LibraryProps & { open: () => Promise<ComponentType<LibraryProps>> }) {
  const [Library, setLibrary] = useState<ComponentType<LibraryProps> | null>(null), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    open().then(loaded => { if (current) setLibrary(() => loaded); }, () => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [open, attempt]);
  if (Library) return <Library navigation={navigation}/>;
  return <main className="ce-admin"><div className="ce-wrap">{navigation}
    <p className="ce-muted" role="status">{failed ? "Chưa tải được kho mẫu. Kiểm tra mạng rồi thử lại." : "Đang mở kho mẫu…"}</p>
    {failed && <button type="button" className="ce-secondary" onClick={() => { setFailed(false); setAttempt(count => count + 1); }}>Thử lại</button>}
  </div></main>;
}
const openAuthPages = () => import("./auth-page-library").then(module => module.AuthPageLibrary);
const openLaunches = () => import("./launch-library").then(module => module.LaunchLibrary);
const openHomes = () => import("./home-library").then(module => module.HomeLibrary);
const openPanels = () => import("./panel-library").then(module => module.PanelLibrary);
const openArt = () => import("./art-library").then(module => module.ArtLibrary);
const openExplore = () => import("./explore-library").then(module => module.ExploreLibrary);
const AuthPages = ({ navigation }: LibraryProps) => <LazyLibrary open={openAuthPages} navigation={navigation}/>;
const Launches = ({ navigation }: LibraryProps) => <LazyLibrary open={openLaunches} navigation={navigation}/>;
const Homes = ({ navigation }: LibraryProps) => <LazyLibrary open={openHomes} navigation={navigation}/>;
const Panels = ({ navigation }: LibraryProps) => <LazyLibrary open={openPanels} navigation={navigation}/>;
const Art = ({ navigation }: LibraryProps) => <LazyLibrary open={openArt} navigation={navigation}/>;
const Explore = ({ navigation }: LibraryProps) => <LazyLibrary open={openExplore} navigation={navigation}/>;

type View = "overview" | "editor" | "tv" | "cards" | "pages" | "launches" | "homes" | "explore" | "panels" | "art";
export function EditorialWorkspace() {
  const [view, setView] = useState<View>("overview"), [editor, setEditor] = useState<{ key: number; target?: EditorialRef } | null>(null);
  const [notice, setNotice] = useState(""), [tvOpened, setTvOpened] = useState(false), [cardsOpened, setCardsOpened] = useState(false), [pagesOpened, setPagesOpened] = useState(false), [launchesOpened, setLaunchesOpened] = useState(false), [homesOpened, setHomesOpened] = useState(false), [exploreOpened, setExploreOpened] = useState(false), [panelsOpened, setPanelsOpened] = useState(false), [artOpened, setArtOpened] = useState(false);
  const guards = useRef<Partial<Record<"card" | "guide" | "tv", EditGuard>>>({}), serial = useRef(0);
  const report = useCallback<ReportEditGuard>((kind, guard) => {
    if (guard) guards.current[kind] = guard;
    else delete guards.current[kind];
  }, []);
  function choose(next: View) {
    setNotice("");
    if (next === "editor") setEditor(current => current ?? { key: ++serial.current });
    if (next === "tv") setTvOpened(true);
    if (next === "cards") setCardsOpened(true);
    if (next === "pages") setPagesOpened(true);
    if (next === "launches") setLaunchesOpened(true);
    if (next === "homes") setHomesOpened(true);
    if (next === "explore") setExploreOpened(true);
    if (next === "panels") setPanelsOpened(true);
    if (next === "art") setArtOpened(true);
    setView(next);
  }
  function open(target: EditorialRef) {
    const edits = Object.values(guards.current);
    if (edits.some(item => item.busy)) {
      setNotice("Một thao tác biên tập đang mở. Hãy quay lại Biên tập để hoàn tất trước khi chuyển nội dung.");
      return;
    }
    if (edits.some(item => item.dirty) && !window.confirm("Biên tập còn thay đổi chưa lưu. Mở nội dung khác sẽ bỏ phần đang nhập. Bạn muốn chuyển?")) return;
    setEditor({ key: ++serial.current, target: { area: target.area, id: target.id } });
    choose("editor");
  }
  const tabs = (current: View) => <nav className="ce-desk-nav" aria-label="Trang quản trị">
    <button type="button" aria-pressed={current === "overview"} onClick={() => choose("overview")}><LayoutDashboard size={17}/> Tổng quan</button>
    <button type="button" aria-pressed={current === "editor"} onClick={() => choose("editor")}><PencilLine size={17}/> Biên tập</button>
    <button type="button" aria-pressed={current === "tv"} onClick={() => choose("tv")}><Tv size={17}/> Kênh tivi</button>
    <button type="button" aria-pressed={current === "cards"} onClick={() => choose("cards")}><IdCard size={17}/> Thẻ tài khoản</button>
    <button type="button" aria-pressed={current === "pages"} onClick={() => choose("pages")}><LogIn size={17}/> Trang đăng nhập</button>
    <button type="button" aria-pressed={current === "launches"} onClick={() => choose("launches")}><Rocket size={17}/> Màn hình khởi động</button>
    <button type="button" aria-pressed={current === "homes"} onClick={() => choose("homes")}><House size={17}/> Màn hình chính</button>
    <button type="button" aria-pressed={current === "explore"} onClick={() => choose("explore")}><Compass size={17}/> Trang Khám phá</button>
    <button type="button" aria-pressed={current === "panels"} onClick={() => choose("panels")}><PanelBottom size={17}/> Panel</button>
    <button type="button" aria-pressed={current === "art"} onClick={() => choose("art")}><Shapes size={17}/> Hình minh hoạ</button>
  </nav>;
  return <>
    <div hidden={view !== "overview"} inert={view !== "overview"}>
      <EditorialOverview active={view === "overview"} navigation={tabs("overview")} onOpen={open} notice={notice}/>
    </div>
    {editor && <div hidden={view !== "editor"} inert={view !== "editor"}>
      <EditorialStudio key={editor.key} initialTarget={editor.target} navigation={tabs("editor")} reportEditGuard={report}/>
    </div>}
    {tvOpened && <div hidden={view !== "tv"} inert={view !== "tv"}>
      <TvChannelDesk navigation={tabs("tv")} reportEditGuard={report}/>
    </div>}
    {cardsOpened && <div hidden={view !== "cards"} inert={view !== "cards"}>
      <AccountCardLibrary navigation={tabs("cards")}/>
    </div>}
    {pagesOpened && <div hidden={view !== "pages"} inert={view !== "pages"}>
      <AuthPages navigation={tabs("pages")}/>
    </div>}
    {launchesOpened && <div hidden={view !== "launches"} inert={view !== "launches"}>
      <Launches navigation={tabs("launches")}/>
    </div>}
    {homesOpened && <div hidden={view !== "homes"} inert={view !== "homes"}>
      <Homes navigation={tabs("homes")}/>
    </div>}
    {exploreOpened && <div hidden={view !== "explore"} inert={view !== "explore"}>
      <Explore navigation={tabs("explore")}/>
    </div>}
    {panelsOpened && <div hidden={view !== "panels"} inert={view !== "panels"}>
      <Panels navigation={tabs("panels")}/>
    </div>}
    {artOpened && <div hidden={view !== "art"} inert={view !== "art"}>
      <Art navigation={tabs("art")}/>
    </div>}
  </>;
}
