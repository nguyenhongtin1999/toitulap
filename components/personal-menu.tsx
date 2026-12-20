"use client";

import { useEffect, useRef, useState } from "react";
import { Accessibility, AppWindow, ArrowDownToLine, ArrowUpRight, Bell, BellRing, Bird, BookOpen, Bookmark, Check, ChevronRight, CircleHelp, Copy, Download, FileText, HardDrive, History, House, Image as ImageIcon, Info, LayoutGrid, Library, ListChecks, LockKeyhole, Mail, MessageSquare, Mic, Moon, PencilLine, Plus, Search, ShieldAlert, ShieldCheck, Sparkles, Sun, SunMoon, Sunrise, Trash2, Volume2, WifiOff, X, type LucideIcon } from "lucide-react";
import { appStorage,subscribeAppStorage } from "../lib/app-storage";
import {SavedWorkspace} from './saved-workspace';
import type {CollectionSource} from '../lib/collections';
import {OfflineKitExport} from "./offline-kit-export";
import {PrivacyInformation} from './privacy-information';
import {AccountDeletion} from './account-deletion';
import {DataRestore} from "./data-restore";
import {LifeBooksBackup} from "./life-backup";
import {ContentPackPanel} from "./content-pack";
import {lifeOwner} from "./use-life-space";
import {exportLifeSpaces} from "../lib/life-sync";
import {LIFE_SPACES} from "../lib/life-spaces";
import {ChecklistSurveyProfile} from "./checklist-surveys";
import {LAUNDRY_EDITORIAL_ADMIN_PATH,LAUNDRY_EDITORIAL_PAGE} from "../lib/laundry-editorial";
import {isNativeEditorialClient} from "../lib/editorial-client";
import {pendingPrefix} from "../lib/pending-records.mjs";
import { AccountSummary, useAccount } from "./account-provider";
import { BlockedList, TermsInformation } from "./community-safety-ui";
import { LifeDialog as TermsDialog } from "./life-dialog";
import { clearAppData, offlineBooklet, parseSavedIds, readAppData,toggleSavedId } from "../lib/personal-library.mjs";
import { PRIVACY_PUBLICATION } from "../content/privacy-catalog";
import { APP_VERSION } from "../lib/app-version";
import { isPlayEdition } from "../lib/store-edition";
import { COACH_NOTICE_OPTIONS, COACH_VOICE_LANGS } from "../lib/coach-more.mjs";
import { coachSpeechSupported, coachVoices, speakCoach } from "../lib/coach-speech";
import type { CoachVoiceSettings } from "./coach-more-sheets";

import { clearLifeDevice, readLifeDevice } from "../lib/life-device";

export type PersonalView = "menu" | "settings" | "saved" | "offline" | "privacy" | "data" | "help" | "about" | "shortcuts" | "accessibility" | "start" | "surveys" | "lock" | "coach" | "home";
export const PERSONAL_TITLES: Record<PersonalView, string> = { menu: "Cài đặt và hoạt động", settings: "Giao diện", saved: "Đã lưu", offline: "Nội dung ngoại tuyến", privacy: "Bảo mật và quyền riêng tư", data: "Dữ liệu của bạn", help: "Trung tâm trợ giúp", about: "Về Tôi Tự Lập", shortcuts: "Bộ nhanh", accessibility: "Trợ năng", start: "Hướng dẫn bắt đầu", surveys:"Khảo sát của tôi", lock: "Khoá ứng dụng bằng mã", coach: "Trợ lý Cò Vàng", home: "Màn hình chính" };
/** Nhóm công cụ cho trang Bộ nhanh, theo đúng nhóm của Thư viện ứng dụng. */
export type QuickToolGroup = { title: string; apps: { id: string; title: string; note: string }[] };
export type SavedEntry = { id: string; title: string; note: string; kind: "Công cụ" | "Hướng dẫn"; Icon: LucideIcon; tone: string };
export type OfflineGuide = { id: string; title: string; category: string; first: string; avoid: string; steps: string[]; light?:string; done?:string };
type OfflinePack = { savedAt: string; guides: OfflineGuide[] };
const SAVED_KEY = "ttl-os-saved-items";
const OFFLINE_KEY = "ttl-os-offline-pack";

export function useSavedItems(entries: SavedEntry[], notify: (message: string) => void) {
  const account=useAccount(),owner=account.session.account?.id||'guest';
  const allowedIds=entries.filter(e=>!e.id.startsWith('app:')).map(e=>e.id);
  const [saved,setSaved]=useState<{owner:string;ids:string[];ready:boolean;error:string}>({owner:'',ids:[],ready:false,error:''});
  useEffect(() => {
    const read=()=>{try{const raw=appStorage.getItem(SAVED_KEY),all=JSON.parse(raw||'[]');if(!Array.isArray(all)||!all.every(id=>typeof id==='string'))throw new Error();setSaved({owner,ids:parseSavedIds(raw,allowedIds),ready:true,error:''});}catch{setSaved({owner,ids:[],ready:true,error:'Chưa đọc được các hướng dẫn đã lưu. Hãy xuất bản sao dữ liệu trước khi kiểm tra lại.'});}};
    read();return subscribeAppStorage(key=>{if(key===SAVED_KEY)read();});
  }, [owner]);
  const toggleSaved = (id: string) => {
    if(saved.owner!==owner||!saved.ready||saved.error)return false;
    try {
      const next=toggleSavedId(appStorage.getItem(SAVED_KEY),id,allowedIds);
      if(!appStorage.setItem(SAVED_KEY,JSON.stringify(next)))throw new Error('Chưa lưu được trên thiết bị. Hãy thử lại.');
      setSaved({owner,ids:next.filter(value=>allowedIds.includes(value)),ready:true,error:''});
      notify(next.includes(id) ? "Đã thêm vào mục Đã lưu" : "Đã bỏ khỏi mục Đã lưu");
      return true;
    } catch(e) { notify(e instanceof Error?e.message:"Chưa lưu được. Hãy kiểm tra dung lượng hoặc quyền lưu trữ.");return false; }
  };
  return { savedIds:saved.owner===owner?saved.ids:[],toggleSaved,ready:saved.owner===owner&&saved.ready,error:saved.owner===owner?saved.error:'' };
}

function downloadFile(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

type MenuRowItem = { Icon: LucideIcon; title: string; note: string; badge?: string; tone?: string } &
  ({ onClick: () => void; href?: never } | { href: string; onClick?: never });

function MenuRow({ Icon, title, note, onClick, href, badge, tone = "neutral" }: MenuRowItem) {
  const Direction = href ? ArrowUpRight : ChevronRight;
  const content = <>
    <span className={`personal-row-icon personal-${tone}`}><Icon size={19} strokeWidth={1.7} aria-hidden="true" /></span>
    <span className="personal-row-copy"><strong>{title}</strong><small>{note}</small></span>
    {badge && <em>{badge}</em>}
    <Direction className="personal-chevron" size={16} aria-hidden="true" />
  </>;
  return href ? <a className="personal-row" data-row={title} href={href} target="_blank" rel="noopener noreferrer">{content}</a> :
    <button type="button" className="personal-row" data-row={title} onClick={onClick}>{content}</button>;
}
function Section({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return <section className="personal-section" id={id}><h3>{title}</h3><div className="personal-group">{children}</div></section>;
}
/** Mục nằm bên trong các trang con, để ô tìm trong cài đặt mở thẳng tới đúng chỗ. */
type SettingsSpot = { title: string; where: string; view: PersonalView; anchor?: string; words: string };
const SETTINGS_SPOTS: SettingsSpot[] = [
  { title: "Quyền micro", where: "Bảo mật và quyền riêng tư", view: "privacy", anchor: "settings-mic", words: "micro quyền ghi âm giọng nói" },
  { title: "Người đã chặn", where: "Bảo mật và quyền riêng tư", view: "privacy", anchor: "settings-blocked", words: "chặn bỏ chặn người dùng cộng đồng báo cáo điều khoản quy tắc" },
  { title: "Xuất dữ liệu", where: "Dữ liệu của bạn", view: "data", anchor: "settings-export", words: "xuất json tải bản sao sao lưu" },
  { title: "Sao lưu sổ ghi chép", where: "Dữ liệu của bạn", view: "data", anchor: "settings-backup", words: "sao lưu khôi phục sổ ghi chép bản sao" },
  { title: "Khôi phục từ tệp JSON", where: "Dữ liệu của bạn", view: "data", anchor: "settings-restore", words: "khôi phục phục hồi nhập json bản sao" },
  { title: "Xoá tài khoản", where: "Dữ liệu của bạn", view: "data", anchor: "settings-account-delete", words: "xoá tài khoản đăng nhập huỷ tài khoản" },
  { title: "Xoá dữ liệu ứng dụng", where: "Dữ liệu của bạn", view: "data", anchor: "settings-clear", words: "xoá dữ liệu bắt đầu lại làm mới" },
  { title: "Mã khoá ứng dụng", where: "Khoá ứng dụng bằng mã", view: "lock", words: "mã khoá pin khoá màn hình khoá ứng dụng đổi mã tắt khoá" },
  { title: "Giọng nói và đọc to", where: "Trợ lý Cò Vàng", view: "coach", anchor: "settings-voice", words: "giọng nói đọc to ngôn ngữ micro tự gửi giọng đọc cò vàng" },
  { title: "Thông báo của Cò Vàng", where: "Trợ lý Cò Vàng", view: "coach", anchor: "settings-coach-notices", words: "thông báo cò vàng gợi ý buổi sáng việc còn dở cuộc đã ghim" },
  { title: "Hình nền", where: "Màn hình chính", view: "home", words: "hình nền ảnh nền màn hình chính" },
  { title: "Ứng dụng trên Màn hình chính", where: "Màn hình chính", view: "home", words: "sắp xếp ứng dụng biểu tượng app màn hình chính" },
  { title: "Widget", where: "Màn hình chính", view: "home", words: "widget tiện ích màn hình chính" },
  { title: "Chữ lớn", where: "Trợ năng", view: "accessibility", words: "cỡ chữ chữ lớn dễ đọc" },
  { title: "Giảm chuyển động", where: "Trợ năng", view: "accessibility", words: "hoạt ảnh chuyển động hiệu ứng" },
  { title: "Tự động theo điện thoại", where: "Giao diện", view: "settings", words: "sáng tối tự động chế độ màu ban đêm giao diện" },
  { title: "Góp ý và báo lỗi", where: "Trung tâm trợ giúp", view: "help", anchor: "settings-feedback", words: "góp ý báo lỗi email phản hồi liên hệ" },
  { title: "Bộ công cụ mang theo", where: "Nội dung ngoại tuyến", view: "offline", anchor: "settings-offline-kit", words: "ngoại tuyến mất mạng bộ công cụ tệp" },
];
function Note({ children }: { children: React.ReactNode }) {
  return <p className="personal-note"><Info size={15} /><span>{children}</span></p>;
}
/** Một dòng bật/tắt: chạm cả dòng để đổi, không chỉ chạm vào công tắc. */
function ToggleRow({ id, title, note, on, onToggle }: { id: string; title: string; note: string; on: boolean; onToggle: () => void }) {
  return <button type="button" role="switch" aria-checked={on} aria-labelledby={`${id}-title`} aria-describedby={`${id}-note`} className="personal-toggle-row" onClick={onToggle}>
    <span><strong id={`${id}-title`}>{title}</strong><small id={`${id}-note`}>{note}</small></span>
    <span className={`personal-switch ${on ? "on" : ""}`} aria-hidden="true"><span /></span>
  </button>;
}
const deviceLabel = () => {
  const agent = navigator.userAgent, kind = /iPhone|iPad|iPod/.test(agent) ? "iPhone hoặc iPad" : /Android/.test(agent) ? "Android" : "Máy tính";
  const installed = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return `${kind}, ${installed ? "app đã thêm vào Màn hình chính" : "mở bằng trình duyệt"}`;
};
const faqs = [
  ["Bắt đầu từ đâu?", "Mở Hôm nay để chọn một việc vừa sức. Dùng Cò Vàng khi chưa biết bắt đầu thế nào, hoặc Tìm kiếm để mở nhanh công cụ và hướng dẫn xử lý tình huống."],
  ["“Đã lưu” khác “Bộ sưu tập” và “Ngoại tuyến” thế nào?", "Đã lưu tổng hợp những nội dung bạn đã giữ ở các mini app. Bộ sưu tập giúp sắp xếp chúng vào thư mục; một nội dung có thể ở nhiều thư mục. Bỏ dấu lưu tại một nguồn không xoá nội dung gốc hoặc mục đã cất trong thư mục. Ngoại tuyến là bản đọc cần tải về riêng để mở khi mất mạng."],
  ["“Trên thiết bị” trong Tìm kiếm là gì?", "Từ khóa được lọc trực tiếp trong trình duyệt, trên danh sách công cụ và tình huống có sẵn. Nội dung tìm kiếm không được lưu vào lịch sử. Nhãn này không phải nút bật ngoại tuyến hay công cụ tìm tất cả tệp trong điện thoại."],
  ["Vì sao thiết bị khác không có dữ liệu của tôi?", "Đăng nhập bằng cùng Google, email hoặc số điện thoại đã đăng ký Tôi Tự Lập. Đợi trạng thái Đã đồng bộ trước khi đóng trang. Dữ liệu xem thử chỉ ở trình duyệt hiện tại; bạn có thể chọn chuyển nó khi tạo tài khoản."],
  ["Thông báo có hiện khi đóng ứng dụng không?", "Chưa. Phiên bản này chưa gửi thông báo đẩy khi bạn đóng trang. Khi app đang mở, lời nhắc vừa tới giờ hiện ở Dynamic Island đầu màn hình, và thẻ lời nhắc hay việc có nút Xong và Nhắc lại sau. Loại thông báo, giờ yên lặng và nội dung trên màn khoá chỉnh trong Cài đặt thông báo."],
  ["Làm sao đổi sáng/tối và quyền micro?", "Mở Giao diện trong Cài đặt và hoạt động để chọn Sáng, Tối hoặc Tự động theo điện thoại; nút Sáng/Tối ở đầu Màn hình chính dùng để đổi nhanh. Với micro, mở cài đặt quyền của trang trong trình duyệt để cho phép hoặc thu hồi. Cò Vàng chỉ bắt đầu nhận giọng nói khi bạn chủ động bấm micro."],
];

export function PersonalMenu({ renderAppIcon, view, onView, entries, guides, savedIds, onToggleSaved, onOpenEntry, onOpenCollections, onOpenSavedSource, onOpenSavedExplore, savedReady, savedError, appearance, onAppearance, onEditProfile, onOnboarding, onNotifications, onNotificationSettings, onCapture, onSearch, onAppLibrary, onIncident, onRecent, onCustomize, onOpenToday, onOpenChecklist, quickFavorites, onToggleQuickFavorite, tools, lockEnabled, onLock, onManagePin, coachVoice, onCoachVoice, coachNotices, onCoachNotices, onHomeApps, unreadCount, focusArea, timeBudget, notify }: {
  renderAppIcon?:(id:string)=>React.ReactNode;view: PersonalView; onView: (view: PersonalView) => void; entries: SavedEntry[]; guides: OfflineGuide[]; savedIds: string[]; onToggleSaved: (id: string) => boolean; onOpenEntry: (id: string) => void;
  onOpenCollections:(id?:string|null)=>void;onOpenSavedSource:(source:CollectionSource)=>void;onOpenSavedExplore:(postId?:string)=>void;savedReady:boolean;savedError:string;
  appearance: "light" | "dark" | "auto"; onAppearance: (mode: "light" | "dark" | "auto") => void; onEditProfile: () => void; onOnboarding: () => void; onNotifications: () => void; onNotificationSettings?: () => void;
  onCapture: () => void; onSearch: () => void; onAppLibrary: () => void; onIncident: () => void; onRecent: () => void; onCustomize: () => void; onOpenToday: () => void; onOpenChecklist:()=>void;
  quickFavorites: string[]; onToggleQuickFavorite: (id: string) => void; tools: QuickToolGroup[];
  lockEnabled: boolean; onLock: () => void; onManagePin: (action: "change" | "disable") => void;
  coachVoice: CoachVoiceSettings; onCoachVoice: (next: CoachVoiceSettings) => void; coachNotices: Record<string, boolean>; onCoachNotices: (next: Record<string, boolean>) => void;
  onHomeApps: (tab: "apps" | "wallpaper") => void; unreadCount: number; focusArea: string; timeBudget: string; notify: (message: string) => void;
}) {
  const account = useAccount();
  const [termsOpen, setTermsOpen] = useState(false);
  const storagePlace = account.isMember ? "tài khoản của bạn" : "trình duyệt này";
  const root = useRef<HTMLDivElement>(null);
  const [menuQuery, setMenuQuery] = useState("");
  const [selected, setSelected] = useState<string[]>(guides.map(item => item.id));
  const [pack, setPack] = useState<OfflinePack | null>(null);
  const [packUrl, setPackUrl] = useState("");
  const [readPack, setReadPack] = useState(false);
  const [removePack, setRemovePack] = useState(false);
  const [storageInfo, setStorageInfo] = useState({ count: 0, bytes: 0 });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteWord, setDeleteWord] = useState("");
  const [permission, setPermission] = useState("Chưa kiểm tra");
  const [helpQuery, setHelpQuery] = useState("");
  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("Báo lỗi");
  const [feedbackReady, setFeedbackReady] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [largeMenuText, setLargeMenuText] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [canEditContent,setCanEditContent]=useState(false);
  const [toolQuery, setToolQuery] = useState("");
  // Dòng vừa mở và vị trí cuộn của menu, để quay lại đúng chỗ.
  const lastRow = useRef<{ title: string; top: number } | null>(null);
  // Mục cần mở tới trong trang con khi chọn kết quả tìm sâu.
  const pendingAnchor = useRef<string | null>(null);
  const [voices, setVoices] = useState<{ name: string; label: string }[]>([]);
  const speech = coachSpeechSupported();

  useEffect(()=>{
    if(view!=="menu"||isNativeEditorialClient())return;
    const controller=new AbortController();
    void fetch(LAUNDRY_EDITORIAL_ADMIN_PATH+"/access",{cache:"no-store",credentials:"same-origin",signal:controller.signal}).then(async res=>{
      const data=res.ok&&res.headers.get("Content-Type")?.includes("application/json")?await res.json():null;
      if(!controller.signal.aborted)setCanEditContent(data?.canEdit===true);
    }).catch(()=>{if(!controller.signal.aborted)setCanEditContent(false);});
    return ()=>controller.abort();
  },[view]);

  useEffect(() => {
    try {
      const parsed = JSON.parse(appStorage.getItem(OFFLINE_KEY) || "null");
      if (parsed && typeof parsed.savedAt === "string" && Number.isFinite(Date.parse(parsed.savedAt)) && Array.isArray(parsed.guides) && parsed.guides.length && parsed.guides.every((g: OfflineGuide) => g && [g.id, g.title, g.category, g.first, g.avoid].every(v => typeof v === "string") && Array.isArray(g.steps) && g.steps.every(step => typeof step === "string"))) { setPack(parsed); setSelected(parsed.guides.map((guide: OfflineGuide) => guide.id)); }
      setReduceMotion(appStorage.getItem("ttl-os-reduce-motion") === "true");
      setLargeMenuText(appStorage.getItem("ttl-os-menu-large-text") === "true");
    } catch { setStorageError(true); }
  }, []);
  useEffect(() => {
    if (!pack) { setPackUrl(""); return; }
    const url = URL.createObjectURL(new Blob([offlineBooklet(pack.guides, pack.savedAt)], { type: "text/html;charset=utf-8" }));
    setPackUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pack]);
  useEffect(() => {
    const scroller = root.current?.closest<HTMLElement>(".mini-app-scroll");
    const back = view === "menu" ? lastRow.current : null;
    if (view === "menu") lastRow.current = null;
    scroller?.scrollTo({ top: back?.top ?? 0 });
    const frame = window.requestAnimationFrame(() => {
      if (back) { root.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(back.title)}"]`)?.focus({ preventScroll: true }); return; }
      if (view === "menu") return;
      const anchor = pendingAnchor.current ? root.current?.querySelector<HTMLElement>(`#${pendingAnchor.current}`) : null;
      pendingAnchor.current = null;
      const heading = anchor?.querySelector<HTMLElement>("h1, h2, h3") ?? anchor ?? root.current?.querySelector<HTMLElement>("h1, h2, h3");
      if (anchor) anchor.scrollIntoView({ block: "start" });
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    });
    setConfirmDelete(false); setDeleteWord(""); setRemovePack(false);
    if (view === "data") {
      try { const data = readAppData(appStorage); setStorageInfo({ count: Object.keys(data).length, bytes: new Blob([JSON.stringify(data)]).size }); }
      catch { setStorageError(true); }
    }
    let active = true;
    if (view === "privacy" || view === "coach") {
      if (!navigator.permissions) setPermission("Xem trong trình duyệt");
      else navigator.permissions.query({ name: "microphone" as PermissionName }).then(result => {
        if (active) setPermission(({ granted: "Đã cho phép", denied: "Đang bị chặn", prompt: "Sẽ hỏi khi dùng" })[result.state]);
      }).catch(() => { if (active) setPermission("Xem trong trình duyệt"); });
    }
    let loadVoices: (() => void) | null = null;
    if (view === "coach" && coachSpeechSupported()) {
      loadVoices = () => { if (active) setVoices(coachVoices().map(voice => ({ name: voice.name, label: voice.name.replace(/\s*\(.*\)$/, "") }))); };
      loadVoices();
      window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
    }
    return () => { active = false; window.cancelAnimationFrame(frame); if (loadVoices) window.speechSynthesis.removeEventListener?.("voiceschanged", loadVoices); };
  }, [view]);

  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLocaleLowerCase("vi");
  const savePack = () => {
    if (!selected.length) return;
    const next = { savedAt: new Date().toISOString(), guides: guides.filter(item => selected.includes(item.id)) };
    try {
      appStorage.setItem(OFFLINE_KEY, JSON.stringify(next));
      setPack(next); setReadPack(false); setStorageError(false);
      root.current?.closest(".mini-app-scroll")?.scrollTo({ top: 0 });
      notify("Đã lưu bản đọc. Chọn Tải tệp HTML để mang theo ngoại tuyến.");
    } catch { notify("Chưa lưu được cẩm nang. Kiểm tra dung lượng và thử lại."); }
  };
  const exportData = () => {
    try { downloadFile(JSON.stringify({ app: "Tôi Tự Lập", formatVersion: 1, exportedAt: new Date().toISOString(), data: readAppData(appStorage), deviceTools: readLifeDevice(account.session.account?.id || "guest"), lifeSpaces: exportLifeSpaces(lifeOwner(account), Object.keys(LIFE_SPACES)) }, null, 2), "toi-tu-lap-du-lieu.json", "application/json"); notify("Đã tạo bản xuất dữ liệu. Kiểm tra mục Tải xuống."); }
    catch { notify("Chưa xuất được dữ liệu trên trình duyệt này."); }
  };
  const feedbackText = () => `Loại: ${feedbackType}\nNội dung:\n${feedback.trim()}\n\nPhiên bản: ${APP_VERSION} (${isPlayEdition() ? "bản Google Play" : "bản đầy đủ"})\nThiết bị: ${deviceLabel()}\n`;
  const feedbackMail = () => `mailto:${PRIVACY_PUBLICATION.supportEmail}?subject=${encodeURIComponent(`Tôi Tự Lập: ${feedbackType}`)}&body=${encodeURIComponent(feedbackText())}`;
  const copyFeedback = () => {
    const done = () => notify("Đã sao chép nội dung phản hồi"), fail = () => notify("Chưa sao chép được. Bạn có thể chọn và sao chép trong ô nội dung.");
    try { if (!navigator.clipboard) { fail(); return; } navigator.clipboard.writeText(feedbackText()).then(done, fail); } catch { fail(); }
  };
  const toggleLargeText = () => { const next = !largeMenuText; try { appStorage.setItem("ttl-os-menu-large-text", String(next)); setLargeMenuText(next); } catch { notify("Chưa lưu được cỡ chữ."); } };
  const toggleReduceMotion = () => { const next = !reduceMotion; try { appStorage.setItem("ttl-os-reduce-motion", String(next)); document.documentElement.dataset.reduceMotion = String(next); setReduceMotion(next); } catch { notify("Chưa lưu được cài đặt."); } };
  const openSpot = (spot: SettingsSpot) => { remember(spot.title); pendingAnchor.current = spot.anchor ?? null; onView(spot.view); };
  const remember = (title: string) => { lastRow.current = { title, top: root.current?.closest<HTMLElement>(".mini-app-scroll")?.scrollTop ?? 0 }; };
  const saveFeedback = () => {
    try { downloadFile(`TÔI TỰ LẬP · PHẢN HỒI\nLoại: ${feedbackType}\nNgày: ${new Date().toLocaleDateString("vi-VN")}\n\n${feedback.trim()}\n`, "toi-tu-lap-phan-hoi.txt", "text/plain;charset=utf-8"); setFeedbackReady(true); } catch { notify("Chưa tạo được tệp phản hồi. Bạn có thể sao chép nội dung đã nhập."); }
  };

  // Mẫu 2.1.A: bảy nhóm theo việc bạn muốn chỉnh; lối tắt mở app gom thành một hàng nút ở cuối trang.
  const menuGroups: { title: string; items: MenuRowItem[] }[] = [
    { title: "Thông báo", items: [
      { Icon: Bell, title: "Thông báo và nhắc việc", note: "Xem, đánh dấu đã xem và quản lý nhắc việc", badge: unreadCount ? String(unreadCount) : undefined, onClick: onNotifications },
      ...(onNotificationSettings ? [{ Icon: BellRing, title: "Cài đặt thông báo", note: "Loại thông báo, giờ yên lặng và màn khoá", onClick: onNotificationSettings }] : []),
    ] },
    { title: "Hiển thị", items: [
      { Icon: Sun, title: "Giao diện", note: "Sáng, Tối hoặc Tự động", badge: { light: "Sáng", dark: "Tối", auto: "Tự động" }[appearance], onClick: () => onView("settings") },
      { Icon: House, title: "Màn hình chính", note: "Widget, ứng dụng và hình nền", onClick: () => onView("home") },
      { Icon: LayoutGrid, title: "Bộ nhanh", note: "Chọn các công cụ thường dùng", badge: `${quickFavorites.length}/4`, onClick: () => onView("shortcuts") },
      { Icon: Accessibility, title: "Trợ năng", note: "Chữ dễ đọc và giảm chuyển động", onClick: () => onView("accessibility") },
    ] },
    { title: "Trợ lý Cò Vàng", items: [
      { Icon: Bird, title: "Trợ lý Cò Vàng", note: "Giọng nói, đọc to và thông báo của Cò Vàng", onClick: () => onView("coach") },
      { Icon: Sparkles, title: "Nhu cầu và cách hỗ trợ", note: `${focusArea} · ${timeBudget}`, onClick: onEditProfile },
    ] },
    { title: "Bảo mật", items: [
      { Icon: LockKeyhole, title: "Khoá ứng dụng bằng mã", note: lockEnabled ? "Mã PIN 6 số đã sẵn sàng" : "Đặt mã PIN 6 số để khoá khi rời máy", badge: lockEnabled ? "Đang bật" : "Tắt", onClick: () => onView("lock") },
      { Icon: ShieldCheck, title: "Bảo mật và quyền riêng tư", note: "Quyền truy cập và cách dữ liệu được sử dụng", onClick: () => onView("privacy") },
    ] },
    { title: "Dữ liệu", items: [
      { Icon: HardDrive, title: "Dữ liệu của bạn", note: "Xem dung lượng, xuất hoặc xoá dữ liệu", onClick: () => onView("data") },
      { Icon: WifiOff, title: "Nội dung ngoại tuyến", note: "Lưu và tải cẩm nang để đọc khi mất mạng", badge: pack ? String(pack.guides.length) : undefined, onClick: () => onView("offline") },
    ] },
    { title: "Hoạt động của bạn", items: [
      { Icon: Bookmark, title: "Đã lưu", note: "Bộ sưu tập và nội dung từ các mini app", onClick: () => onView("saved") },
      { Icon: MessageSquare, title:"Khảo sát của tôi", note:"Câu trả lời và thống kê theo từng lượt", onClick:()=>onView("surveys") },
      { Icon: History, title: "Hoạt động gần đây", note: "Mở lại các ứng dụng vừa dùng", onClick: onRecent },
    ] },
    ...(canEditContent ? [{ title: "Quản trị", items: [
      {Icon:PencilLine,title:"Quản trị nội dung",note:"Biên tập Giặt đồ, Thư viện ứng dụng và cẩm nang",href:LAUNDRY_EDITORIAL_PAGE},
    ] }] : []),
    { title: "Trợ giúp", items: [
      { Icon: BookOpen, title: "Hướng dẫn bắt đầu", note: "Tìm cách dùng phù hợp với việc đang cần", onClick: () => onView("start") },
      { Icon: CircleHelp, title: "Trung tâm trợ giúp", note: "Câu hỏi thường gặp, góp ý và báo lỗi", onClick: () => onView("help") },
      { Icon: ShieldAlert, title: "Trung tâm Sự Cố", note: "Các bước xử lý tình huống cần giúp ngay", onClick: onIncident },
      { Icon: Info, title: "Về Tôi Tự Lập", note: "Nguyên tắc hỗ trợ và khả năng hiện tại", onClick: () => onView("about") },
    ] },
  ];
  const shortcuts: MenuRowItem[] = [
    { Icon: ListChecks, title: "Việc và mục tiêu", note: "Việc hôm nay, kế hoạch tuần và nhìn lại", onClick: () => onOpenEntry("app:tasks") },
    { Icon: Sunrise, title: "Nhịp hôm nay", note: "Chọn một việc phù hợp với năng lượng", onClick: onOpenToday },
    { Icon: PencilLine, title: "Ghi nhanh", note: "Ghi một ý tưởng vào Ghi chú", onClick: onCapture },
    { Icon: Library, title: "Thư viện công cụ", note: "Khám phá các mini app cho việc hằng ngày", onClick: onAppLibrary },
  ];
  const toolGroups = tools.map(group => ({ ...group, apps: group.apps.filter(app => normalize(`${app.title} ${app.note}`).includes(normalize(toolQuery.trim()))) })).filter(group => group.apps.length);
  // Bàn phím có thể đặt dấu kiểu cũ (XOÁ) hay kiểu mới (XÓA): nhận cả hai.
  const deleteConfirmed = ["XOÁ", "XÓA"].includes(deleteWord.normalize("NFC").trim().toLocaleUpperCase("vi"));
  const query = normalize(menuQuery.trim());
  const visibleGroups = menuGroups.map(group => ({ ...group, items: group.items.filter(item => normalize(`${group.title} ${item.title} ${item.note}`).includes(query)) })).filter(group => group.items.length);
  const visibleSpots = query ? SETTINGS_SPOTS.filter(spot => normalize(`${spot.title} ${spot.where} ${spot.words}`).includes(query)) : [];
  const visibleShortcuts = query ? shortcuts.filter(item => normalize(`Lối tắt ${item.title} ${item.note}`).includes(query)) : [];

  return <div className="mini-app-content personal-menu" data-text-size={largeMenuText ? "large" : "default"} ref={root}>
    {storageError && <Note>Chưa đọc được một phần dữ liệu đã lưu. Bạn có thể kiểm tra quyền lưu trữ của trình duyệt.</Note>}
    {view==="surveys"&&<ChecklistSurveyProfile onOpenChecklist={onOpenChecklist} onOpenTool={tool=>onOpenEntry('app:'+tool)}/>}
    {view === "menu" && <div className="settings-directory">
      <AccountSummary />
      <label className="personal-search settings-search"><Search size={19} aria-hidden="true" /><input type="search" aria-label="Tìm trong cài đặt" placeholder="Tìm trong cài đặt" value={menuQuery} onChange={event => setMenuQuery(event.target.value)} />{menuQuery && <button onClick={() => setMenuQuery("")} aria-label="Xoá tìm kiếm cài đặt"><X size={17} /></button>}</label>
      {menuQuery.trim() && <p className="settings-search-count" role="status">{visibleGroups.reduce((count, group) => count + group.items.length, 0) + visibleSpots.length + visibleShortcuts.length} mục phù hợp</p>}
      {visibleGroups.map(group => <Section key={group.title} title={group.title}>{group.items.map(item => { const open = item.onClick; return open ? <MenuRow key={item.title} Icon={item.Icon} title={item.title} note={item.note} badge={item.badge} tone={item.tone} onClick={() => { remember(item.title); open(); }} /> : <MenuRow key={item.title} {...item} />; })}</Section>)}
      {visibleSpots.length > 0 && <Section title="Trong các trang cài đặt">{visibleSpots.map(spot => <MenuRow key={spot.title} Icon={Search} title={spot.title} note={`Trong ${spot.where}`} onClick={() => openSpot(spot)} />)}</Section>}
      {visibleShortcuts.length > 0 && <Section title="Lối tắt">{visibleShortcuts.map(item => <MenuRow key={item.title} Icon={item.Icon} title={item.title} note={item.note} onClick={() => { remember(item.title); item.onClick?.(); }} />)}</Section>}
      {!query && <section className="personal-section settings-shortcuts" aria-labelledby="settings-shortcuts-title"><h3 id="settings-shortcuts-title">Lối tắt</h3><div className="settings-shortcut-chips">{shortcuts.map(item => <button key={item.title} type="button" data-row={item.title} onClick={() => { remember(item.title); item.onClick?.(); }}><item.Icon size={17} aria-hidden="true" />{item.title}</button>)}</div></section>}
      {!visibleGroups.length && !visibleSpots.length && !visibleShortcuts.length && <section className="personal-empty"><Search size={28} /><h3>Chưa tìm thấy cài đặt</h3><p>Thử “giao diện”, “đã lưu” hoặc “quyền riêng tư”.</p><button className="personal-primary" onClick={() => setMenuQuery("")}>Xem tất cả cài đặt</button></section>}
      <footer className="personal-footer settings-footer"><strong>Tôi Tự Lập</strong><span>Tự Lập Là Chuyện Nhỏ</span></footer>
    </div>}

    {view === "settings" && <>
      <div className="personal-page-intro"><h2>Giao diện của bạn</h2><p>Chọn Sáng, Tối hoặc Tự động theo điện thoại.</p></div>
      <Section title="Chế độ màu"><div className="personal-appearance" role="group" aria-label="Chọn chế độ giao diện">{([{ id: "light", label: "Sáng", Icon: Sun }, { id: "dark", label: "Tối", Icon: Moon }, { id: "auto", label: "Tự động", Icon: SunMoon }] as const).map(item => <button key={item.id} type="button" aria-pressed={appearance === item.id} className={appearance === item.id ? "selected" : ""} onClick={() => onAppearance(item.id)}><span className={`personal-theme-preview preview-${item.id}`}><i /><i /><i /></span><span><item.Icon size={14} />{item.label}{appearance === item.id && <Check size={13} />}</span></button>)}</div><p className="personal-inset-note">Sáng là mặc định cho lần đầu sử dụng. Tự động đổi theo cài đặt Sáng hoặc Tối của điện thoại. Lựa chọn được lưu theo chế độ tài khoản đang dùng.</p></Section>

    </>}

    {view === "shortcuts" && <>
      <div className="personal-page-intro"><span className="personal-intro-icon"><LayoutGrid size={26} /></span><h2>Bộ nhanh của bạn</h2><p>Chọn tối đa bốn công cụ. Các công cụ này hiện trong Xem nhanh để mở nhanh.</p></div>
      <div className="personal-selection-status" role="status"><strong>{quickFavorites.length}/4 đã chọn</strong><span>Thay đổi được lưu trong {storagePlace}.</span></div>
      <label className="personal-search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Tìm công cụ" placeholder="Tìm công cụ" value={toolQuery} onChange={event => setToolQuery(event.target.value)} />{toolQuery && <button type="button" onClick={() => setToolQuery("")} aria-label="Xoá tìm công cụ"><X size={17} /></button>}</label>
      {toolGroups.map(group => <Section key={group.title} title={group.title}><div className="personal-quick-list">{group.apps.map(app => { const active = quickFavorites.includes(app.id); return <article key={app.id} className={active ? "selected" : ""}><button type="button" className="personal-quick-open" onClick={() => onOpenEntry(`app:${app.id}`)} aria-label={`Mở ${app.title}`}><span className="personal-quick-glyph" aria-hidden="true">{renderAppIcon?.(app.id)}</span><span><strong>{app.title}</strong><small>{app.note}</small></span></button><button type="button" className={`personal-quick-toggle ${active ? "selected" : ""}`} onClick={() => onToggleQuickFavorite(app.id)} disabled={!active && quickFavorites.length >= 4} aria-label={`${active ? "Bỏ" : "Thêm"} ${app.title} ${active ? "khỏi" : "vào"} Bộ nhanh`} aria-pressed={active}>{active ? <Check size={19} /> : <Plus size={19} />}</button></article>; })}</div></Section>)}
      {!toolGroups.length && <p className="personal-inset-note" role="status">Chưa tìm thấy công cụ phù hợp. Thử tên khác.</p>}
      <Note>Khi đã đủ bốn mục, bỏ chọn một mục trước khi thêm công cụ khác. Bạn vẫn mở được mọi mini app từ Thư viện ứng dụng.</Note>
      <button className="personal-primary" onClick={onAppLibrary}><LayoutGrid size={17} />Xem Thư viện ứng dụng</button>
    </>}

    {view === "lock" && <>
      <div className="personal-page-intro"><span className="personal-intro-icon"><LockKeyhole size={26} /></span><h2>Khoá ứng dụng bằng mã</h2><p>Khoá giao diện bằng mã PIN 6 số khi bạn rời máy hoặc đưa máy cho người khác.</p></div>
      <section className={`personal-lock-status${lockEnabled ? " is-on" : ""}`} role="status"><span className="personal-status-dot" aria-hidden="true" /><div><strong>{lockEnabled ? "Đang bật" : "Đang tắt"}</strong><small>{lockEnabled ? "Mã PIN 6 số đã sẵn sàng trên thiết bị này." : "Chưa đặt mã trên thiết bị này."}</small></div></section>
      <button type="button" className="personal-primary" onClick={onLock}><LockKeyhole size={17} aria-hidden="true" />{lockEnabled ? "Khoá ngay" : "Đặt mã PIN"}</button>
      {lockEnabled && <div className="personal-button-pair"><button type="button" onClick={() => onManagePin("change")}>Đổi mã</button><button type="button" onClick={() => onManagePin("disable")}>Tắt khoá</button></div>}
      <div className="personal-group"><MenuRow Icon={BellRing} title="Nội dung trên màn khoá" note="Ẩn hết, chỉ nguồn hoặc đầy đủ, trong Cài đặt thông báo" onClick={() => (onNotificationSettings ?? onNotifications)()} /></div>
      <Note>Mã chỉ khoá giao diện trên thiết bị này. Dữ liệu vẫn nằm trong trình duyệt và không được mã hoá, nên hãy đăng xuất khi dùng máy chung. Bạn cũng khoá nhanh được trong Trung tâm điều khiển.</Note>
    </>}

    {view === "coach" && <>
      <div className="personal-page-intro"><span className="personal-intro-icon"><Bird size={26} /></span><h2>Trợ lý Cò Vàng</h2><p>Cách Cò Vàng nghe bạn nói, đọc câu trả lời và nhắc bạn.</p></div>
      <section className="personal-section" id="settings-voice"><h3>Giọng nói</h3><div className="personal-group">
        <div className="personal-coach-lang"><span id="personal-coach-lang">Ngôn ngữ khi nói với Cò Vàng</span><div className="personal-seg" role="radiogroup" aria-labelledby="personal-coach-lang">{COACH_VOICE_LANGS.map(item => <button key={item.id} type="button" role="radio" aria-checked={coachVoice.lang === item.id} onClick={() => onCoachVoice({ ...coachVoice, lang: item.id as CoachVoiceSettings["lang"] })}>{item.label}</button>)}</div><small>Đây là ngôn ngữ app nghe khi bạn chạm micro. Cò Vàng vẫn trả lời bằng tiếng Việt.</small></div>
        <ToggleRow id="personal-coach-autosend" title="Tự gửi khi ngừng nói" note="Nói xong là gửi, không cần chạm nút gửi." on={coachVoice.autoSend} onToggle={() => onCoachVoice({ ...coachVoice, autoSend: !coachVoice.autoSend })} />
        <ToggleRow id="personal-coach-read" title="Đọc to câu trả lời" note={speech ? "Đọc tiêu đề và lời trả lời bằng giọng trên máy." : "Trình duyệt này chưa đọc to được."} on={coachVoice.readAloud && speech} onToggle={() => { if (!speech) return; const readAloud = !coachVoice.readAloud; onCoachVoice({ ...coachVoice, readAloud }); if (readAloud) speakCoach("Mình sẽ đọc to câu trả lời.", coachVoice.voice); }} />
        {speech && <div className="personal-coach-voice"><label htmlFor="personal-coach-voice">Giọng đọc</label><select id="personal-coach-voice" value={voices.some(voice => voice.name === coachVoice.voice) ? coachVoice.voice : ""} onChange={event => onCoachVoice({ ...coachVoice, voice: event.target.value })}><option value="">Giọng mặc định của máy</option>{voices.map(voice => <option key={voice.name} value={voice.name}>{voice.label}</option>)}</select><button type="button" onClick={() => speakCoach("Chào bạn, mình là Cò Vàng.", coachVoice.voice)}><Volume2 size={17} aria-hidden="true" />Nghe thử</button></div>}
      </div></section>
      <Section title="Thông báo của Cò Vàng" id="settings-coach-notices">{COACH_NOTICE_OPTIONS.map(option => <ToggleRow key={option.id} id={`personal-coach-notice-${option.id}`} title={option.title} note={option.note} on={coachNotices[option.id] === true} onToggle={() => onCoachNotices({ ...coachNotices, [option.id]: !coachNotices[option.id] })} />)}</Section>
      <Section title="Quyền micro"><article className="personal-prose"><div className="personal-permission"><Mic size={19} /><h3>Micro</h3><span>{permission}</span></div><p>Cò Vàng chỉ nghe khi bạn chạm micro. Đổi quyền tại biểu tượng cài đặt trang cạnh thanh địa chỉ, mục Quyền, rồi Micro.</p></article></Section>
      <div className="personal-group"><MenuRow Icon={Bird} title="Mở Trợ lý Cò Vàng" note="Trò chuyện và xem lại các cuộc đã lưu" onClick={() => onOpenEntry("app:coach")} /></div>
      <Note>Các cài đặt này dùng chung với Trợ lý Cò Vàng: đổi ở đâu cũng giống nhau.</Note>
    </>}

    {view === "home" && <>
      <div className="personal-page-intro"><span className="personal-intro-icon"><House size={26} /></span><h2>Màn hình chính</h2><p>Chọn widget, sắp xếp ứng dụng và đổi hình nền.</p></div>
      <div className="personal-group">
        <MenuRow Icon={LayoutGrid} title="Widget" note="Chọn widget và thứ tự hiển thị" onClick={onCustomize} />
        <MenuRow Icon={AppWindow} title="Ứng dụng trên Màn hình chính" note="Thêm, bỏ và sắp xếp ứng dụng" onClick={() => onHomeApps("apps")} />
        <MenuRow Icon={ImageIcon} title="Hình nền" note="Chọn hình có sẵn hoặc ảnh của bạn" onClick={() => onHomeApps("wallpaper")} />
      </div>
      <Note>Trên Màn hình chính, nút dấu cộng ở cuối lưới ứng dụng cũng mở phần sắp xếp ứng dụng và hình nền.</Note>
    </>}

    {view === "accessibility" && <>
      <div className="personal-page-intro"><span className="personal-intro-icon"><Accessibility size={26} /></span><h2>Dễ đọc, dễ dùng.</h2><p>Chọn cách hiển thị phù hợp với mắt và nhịp thao tác của bạn.</p></div>
      <Section title="Đọc nội dung"><ToggleRow id="personal-large-text" title="Chữ lớn trong phần cài đặt" note="Tăng cỡ chữ các mục, ghi chú và hướng dẫn ở đây." on={largeMenuText} onToggle={toggleLargeText} /></Section>
      <Section title="Chuyển động"><ToggleRow id="personal-reduce-motion" title="Giảm chuyển động" note="Giảm hoạt ảnh và hiệu ứng chuyển cảnh trong ứng dụng." on={reduceMotion} onToggle={toggleReduceMotion} /></Section>
      <Section title="Giao diện"><MenuRow Icon={Sun} title="Sáng, Tối hoặc Tự động" note="Chọn chế độ màu phù hợp với bạn" onClick={() => onView("settings")} tone="sand" /></Section>
      <Note>Bạn cũng có thể tăng cỡ chữ và độ tương phản trong cài đặt trình duyệt hoặc điện thoại. Cài đặt chữ lớn ở trên chỉ áp dụng cho phần Cài đặt và hoạt động.</Note>
    </>}

    {view === "start" && <>
      <div className="personal-page-intro"><span className="personal-intro-icon"><BookOpen size={26} /></span><h2>Bắt đầu từ việc nhỏ.</h2><p>Không cần tạo tài khoản hay hoàn thành một bảng thiết lập dài để dùng ứng dụng.</p></div>
      <div className="personal-start-steps">
        <article><span className="personal-start-icon" aria-hidden="true"><ListChecks size={19} /></span><div><h3>Có một việc cần làm?</h3><p>Mở Hôm nay để chọn một bước vừa sức. Việc riêng có thể ghi vào Khay trước, chưa cần xếp lịch.</p><button onClick={onOpenToday}>Mở Hôm nay <ChevronRight size={16} /></button></div></article>
        <article><span className="personal-start-icon" aria-hidden="true"><Search size={19} /></span><div><h3>Chưa biết dùng công cụ nào?</h3><p>Tìm bằng lời thường dùng như “mất giấy tờ” hoặc “chia tiền”. Kết quả được lọc trên thiết bị.</p><button onClick={onSearch}>Mở Tìm kiếm <ChevronRight size={16} /></button></div></article>
        <article><span className="personal-start-icon" aria-hidden="true"><ShieldAlert size={19} /></span><div><h3>Cần xử lý chuyện gấp?</h3><p>Mở Trung tâm Sự Cố để xem bước an toàn trước, điều cần tránh và cách theo dõi tiếp.</p><button onClick={onIncident}>Mở Sự Cố <ChevronRight size={16} /></button></div></article>
      </div>
      <div className="personal-group"><MenuRow Icon={Sparkles} title="Xem lại giới thiệu" note="Khám phá cách dùng Tôi Tự Lập" onClick={onOnboarding} /><MenuRow Icon={CircleHelp} title="Câu hỏi thường gặp" note="Tìm hiểu Đã lưu, Ngoại tuyến và dữ liệu" onClick={() => onView("help")} /></div>
      <Note>Ứng dụng gợi ý và chuẩn bị; bạn quyết định có thực hiện hay không.</Note>
    </>}

    {view === "saved" && <SavedWorkspace renderAppIcon={renderAppIcon} entries={entries} savedIds={savedIds} savedReady={savedReady} savedError={savedError} onToggleSaved={onToggleSaved} onOpenSource={onOpenSavedSource} onOpenCollections={onOpenCollections} onOpenExplore={onOpenSavedExplore} notify={notify}/>}

    {view === "offline" && <>
      <div id="settings-offline-kit"><OfflineKitExport/></div>
      <section className="personal-offline-hero"><WifiOff size={28} /><span>Cẩm nang mang theo</span><h2>Mất mạng.<br />Vẫn có hướng dẫn.</h2><p>Tải bản đọc độc lập, mở trực tiếp từ tệp đã lưu trên thiết bị.</p></section>
      {pack && <section className="personal-pack"><div><span className="personal-status-dot" /><strong>{pack.guides.length} hướng dẫn đã lưu</strong></div><p>Cập nhật {new Date(pack.savedAt).toLocaleString("vi-VN")}</p><div className="personal-button-pair"><button onClick={() => setReadPack(!readPack)}><FileText size={16} />{readPack ? "Đóng bản đọc" : "Đọc bản đã lưu"}</button>{packUrl && <a href={packUrl} download="toi-tu-lap-cam-nang-ngoai-tuyen.html"><Download size={16} />Tải tệp HTML</a>}</div>{readPack && <div className="personal-guide-reader">{pack.guides.map(guide => <details key={guide.id}><summary>{guide.title}</summary><p>{guide.first}</p><ol>{guide.steps.map(step => <li key={step}>{step}</li>)}</ol><p><strong>Cần tránh: </strong>{guide.avoid}</p></details>)}</div>}</section>}
      <div className="personal-section-heading"><h3>Chọn nội dung</h3><button onClick={() => setSelected(selected.length === guides.length ? [] : guides.map(item => item.id))}>{selected.length === guides.length ? "Bỏ chọn tất cả" : "Chọn tất cả"}</button></div>
      <div className="personal-group personal-guide-options">{guides.map(guide => <label key={guide.id}><input type="checkbox" checked={selected.includes(guide.id)} onChange={() => setSelected(current => current.includes(guide.id) ? current.filter(id => id !== guide.id) : [...current, guide.id])} /><span><strong>{guide.title}</strong><small>{guide.category.replace("Sức khỏe", "Sức khoẻ")} · {guide.steps.length} bước</small></span></label>)}</div>
      <button className="personal-primary" disabled={!selected.length} onClick={savePack}><ArrowDownToLine size={18} />{pack ? "Cập nhật bản đọc" : "Lưu bản đọc"} <span>· {selected.length}</span></button>
      <Note>Tệp HTML chứa nội dung đã chọn, không kèm dữ liệu cá nhân. Mở bằng trình duyệt từ mục Tải xuống; trang ứng dụng đầy đủ vẫn cần mạng khi mở lại. Bản đã tải không tự cập nhật.</Note>
      {pack && <>{removePack ? <div className="personal-confirm"><p>Xoá bản đọc lưu trong ứng dụng? Tệp đã tải về vẫn nằm trên thiết bị.</p><div className="personal-button-pair"><button onClick={() => setRemovePack(false)}>Giữ lại</button><button onClick={() => { try { appStorage.removeItem(OFFLINE_KEY); setPack(null); setReadPack(false); setRemovePack(false); notify("Đã xoá bản đọc trong ứng dụng"); } catch { notify("Chưa xoá được bản đọc."); } }}>Xoá bản đọc</button></div></div> : <button className="personal-text-action" onClick={() => setRemovePack(true)}><Trash2 size={15} /> Xoá bản đọc trong ứng dụng</button>}</>}
    </>}

    {view === "privacy" && <>
      <PrivacyInformation/>
      <Section title="Cộng đồng an toàn" id="settings-blocked"><article className="personal-prose cs-settings"><h3>Người đã chặn</h3><p>Người bị chặn và bạn không thấy bài, bình luận, trang cá nhân của nhau; họ không nhận được thông báo.</p><BlockedList owner={account.isMember ? account.session.account?.id || "" : ""} /><h3>Điều khoản sử dụng & Quy tắc cộng đồng</h3><p>Nội dung không được phép, cách báo cáo, chặn và xử lý vi phạm.</p><button type="button" className="personal-primary" onClick={() => setTermsOpen(true)}>Đọc Điều khoản & Quy tắc cộng đồng</button></article></Section>
      <Section title="Không gian riêng"><article className="personal-prose"><h3>Lưu trong {storagePlace}</h3><p>{account.isMember ? "Hồ sơ và các nhóm dữ liệu cũ được lưu theo tài khoản. Các công cụ đời sống mới chỉ đồng bộ khi bạn bật riêng cho từng nhóm. Bản chờ lưu trên máy giúp phục hồi thay đổi chưa gửi được." : "Bạn đang xem thử. Dữ liệu lưu trong trình duyệt này, chưa thuộc một tài khoản và chưa được đồng bộ."}</p><p>Đăng nhập bằng Google, email hoặc số điện thoại được Firebase xác thực; máy chủ ứng dụng không lưu mật khẩu hay mã OTP. Hãy đăng xuất khi dùng thiết bị chung. Dữ liệu xem thử và bản công cụ trên thiết bị có thể được người dùng chung trình duyệt nhìn thấy. PIN màn khóa không mã hóa các bản này.</p></article><MenuRow Icon={HardDrive} title="Quản lý dữ liệu của tôi" note="Xem dung lượng, xuất và xoá" onClick={() => onView("data")} /></Section>
      <Section title="Quyền truy cập" id="settings-mic"><article className="personal-prose"><div className="personal-permission"><Mic size={19} /><h3>Micro</h3><span>{permission}</span></div><p>Dùng để nhập giọng nói trong Cò Vàng khi bạn bấm micro. Tùy trình duyệt, âm thanh có thể được dịch vụ nhận dạng giọng nói xử lý qua mạng.</p><p>Thay đổi quyền tại biểu tượng cài đặt trang cạnh thanh địa chỉ → Quyền → Micro. Ứng dụng không thể tự cấp hoặc thu hồi quyền này.</p></article><article className="personal-prose"><h3>Vị trí, camera và danh bạ</h3><p>Phiên bản hiện tại không yêu cầu các quyền này. Trung tâm điều khiển chỉ thay đổi tiện ích trong ứng dụng, không can thiệp cài đặt hệ thống của điện thoại.</p></article></Section>
      <Section title="Cách kết nối"><article className="personal-prose"><h3>Tìm kiếm & truy cập trang</h3><p>Tìm kiếm lọc nội dung có sẵn trên thiết bị; từ khóa không lưu thành lịch sử. Đăng nhập và đồng bộ tài khoản cần kết nối mạng.</p><p>Ảnh đại diện tài khoản chỉ được tải khi phiên đăng nhập có quyền truy cập. Hồ sơ, bài viết và ảnh có thể được chia sẻ theo lựa chọn riêng tư, bạn bè hoặc công khai. Kiểm tra phạm vi của từng nội dung trước khi lưu hoặc đăng.</p></article></Section>
      {termsOpen && <TermsDialog title="Điều khoản & Quy tắc cộng đồng" onClose={() => setTermsOpen(false)} scrollBody><div className="ex-dialog cs-sheet"><TermsInformation compact /></div></TermsDialog>}
    </>}

    {view === "data" && <>
      <div className="personal-page-intro"><h2>Dữ liệu, bạn giữ quyền.</h2><p>Quản lý dữ liệu của Tôi Tự Lập trong {storagePlace}.</p></div>
      <section className="personal-storage"><HardDrive size={25} /><strong>{(storageInfo.bytes / 1024).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}<small> KB</small></strong><span>{storageInfo.count} nhóm dữ liệu ứng dụng</span><p>Dung lượng dữ liệu hiện có, không bao gồm ảnh tài khoản và tệp đã tải.</p></section>
      <Section title="Bản xuất của bạn" id="settings-export"><article className="personal-prose"><h3>Xuất dữ liệu dạng JSON</h3><p>Gồm checklist, ghi chú, mục đã lưu, cài đặt và các sổ ghi chép hiện có. Tệp có thể chứa nội dung cá nhân, hãy cất ở nơi phù hợp. Bạn có thể nhập lại từng nhóm có xem trước bên dưới.</p><button className="personal-primary" onClick={exportData}><Download size={17} />Xuất dữ liệu</button></article></Section>
      <div id="settings-backup"><LifeBooksBackup/></div>
      <ContentPackPanel/>
      <div id="settings-account-delete"><AccountDeletion/></div>
      <Note>Phiên Focus giữ riêng trên thiết bị này, không nằm trong bản sao lưu hay đồng bộ tài khoản. Phần chuẩn bị chỗ làm và nơi cất đồ được giữ trong dữ liệu Nhà ở.</Note><div id="settings-restore"><DataRestore/></div><Section title="Xoá dữ liệu" id="settings-clear"><article className="personal-prose"><h3>Bắt đầu lại trong {storagePlace}</h3><p>Xoá checklist, ghi chú, tùy chọn, mục đã lưu và bản đọc ngoại tuyến trong ứng dụng. {account.isMember ? "Thao tác được đồng bộ và áp dụng cho tài khoản trên các thiết bị. Tài khoản đăng ký vẫn còn." : "Chỉ áp dụng cho dữ liệu xem thử trên trình duyệt này."} Bản công cụ lưu riêng trên thiết bị này cũng sẽ bị xoá. Bản lưu riêng trên thiết bị khác và tệp đã tải về không bị xoá.</p>{!confirmDelete ? <button className="personal-danger-button" onClick={() => setConfirmDelete(true)}><Trash2 size={16} />Xoá dữ liệu ứng dụng…</button> : <div className="personal-confirm"><label>Không thể hoàn tác. Nhập <strong>XOÁ</strong> để xác nhận.<input aria-label="Nhập XOÁ để xác nhận" value={deleteWord} onChange={event => setDeleteWord(event.target.value)} autoComplete="off" /></label><div className="personal-button-pair"><button onClick={() => { setConfirmDelete(false); setDeleteWord(""); }}>Hủy</button><button disabled={!deleteConfirmed} onClick={async () => { try { clearAppData(appStorage); await account.flush(); clearLifeDevice(account.session.account?.id || "guest"); const prefix=pendingPrefix(account.session.account?.id||"guest");for(const key of Object.keys(localStorage))if(key.startsWith(prefix))localStorage.removeItem(key); window.location.reload(); } catch { notify("Chưa xoá xong. Kiểm tra thông báo đồng bộ và thử lại."); } }}>Xoá vĩnh viễn</button></div></div>}</article></Section>
    </>}

    {view === "help" && <>
      <div className="personal-page-intro"><span className="personal-intro-icon"><CircleHelp size={26} /></span><h2>Cần một chút trợ giúp?</h2><p>Tìm lời giải nhanh, hoặc ghi lại điều cần cải thiện.</p></div>
      <label className="personal-search"><Search size={17} /><input aria-label="Tìm câu hỏi trợ giúp" placeholder="Tìm câu hỏi…" value={helpQuery} onChange={event => setHelpQuery(event.target.value)} /></label>
      <section className="personal-faq">{faqs.filter(([question, answer]) => normalize(`${question} ${answer}`).includes(normalize(helpQuery))).map(([question, answer]) => <details key={question}><summary>{question}<Plus size={17} /></summary><p>{answer}</p></details>)}{!faqs.some(([question, answer]) => normalize(`${question} ${answer}`).includes(normalize(helpQuery))) && <p className="personal-inset-note">Chưa tìm thấy câu hỏi phù hợp. Thử từ khóa khác hoặc ghi phản hồi bên dưới.</p>}</section>
      <Section title="Góp ý và báo lỗi" id="settings-feedback"><div className="personal-feedback"><MessageSquare size={22} /><h3>Để ứng dụng tốt hơn mỗi ngày.</h3><p>Mô tả màn hình, thao tác và điều bạn mong muốn. Không ghi mật khẩu, OTP hoặc thông tin nhạy cảm.</p><label>Loại phản hồi<select value={feedbackType} onChange={event => { setFeedbackType(event.target.value); setFeedbackReady(false); }}><option>Báo lỗi</option><option>Góp ý tính năng</option><option>Câu hỏi sử dụng</option></select></label><label>Nội dung<textarea rows={4} maxLength={3000} placeholder="Tôi gặp vấn đề khi…" value={feedback} onChange={event => { setFeedback(event.target.value); setFeedbackReady(false); }} /></label>{feedback.trim() ? <a className="personal-primary" href={feedbackMail()}><Mail size={17} aria-hidden="true" />Gửi qua email</a> : <button type="button" className="personal-primary" disabled><Mail size={17} aria-hidden="true" />Gửi qua email</button>}<div className="personal-button-pair"><button type="button" disabled={!feedback.trim()} onClick={copyFeedback}><Copy size={16} aria-hidden="true" />Sao chép</button><button type="button" disabled={!feedback.trim()} onClick={saveFeedback}><Download size={16} aria-hidden="true" />Tải tệp</button></div><small role="status">{feedbackReady ? "Đã tạo tệp phản hồi. Bạn có thể đính kèm tệp khi gửi email." : `Gửi qua email mở ứng dụng thư với nội dung soạn sẵn tới ${PRIVACY_PUBLICATION.supportEmail}, kèm phiên bản app và loại thiết bị. Bạn xem lại rồi tự bấm gửi; app không tự gửi gì.`}</small></div></Section>
    </>}

    {view === "about" && <>
      <section className="personal-about"><span className="personal-brand-mark">t.</span><span>Tôi Tự Lập</span><h2>Việc nhỏ hơn.<br />Cuộc sống nhẹ hơn.</h2><p>Một không gian cho việc hằng ngày: chuẩn bị, sắp xếp, ra quyết định và xử lý tình huống từng bước.</p></section>
      <Section title="Nguyên tắc thiết kế"><article className="personal-prose"><h3>Vừa sức, không thúc ép</h3><p>Bắt đầu bằng một bước nhỏ. Không cần hoàn hảo, không chấm điểm giá trị của bạn.</p></article><article className="personal-prose"><h3>Bạn quyết định hành động</h3><p>Công cụ giúp sắp xếp lựa chọn; các quyết định về tiền, sức khoẻ và an toàn vẫn cần bạn cân nhắc và tìm hỗ trợ phù hợp.</p></article><article className="personal-prose"><h3>Minh bạch về khả năng</h3><p>Tài khoản đã đăng ký được đồng bộ đa thiết bị; khách xem thử lưu trên trình duyệt. Chưa có thông báo đẩy; bạn có thể tải cẩm nang, bộ công cụ ngoại tuyến hoặc lời nhắc để nhập vào lịch.</p></article></Section>
      <div className="personal-group"><MenuRow Icon={CircleHelp} title="Trung tâm trợ giúp" note="Câu hỏi thường gặp, góp ý và báo lỗi" onClick={() => onView("help")} /><MenuRow Icon={ShieldCheck} title="Bảo mật và quyền riêng tư" note="Tìm hiểu cách dữ liệu được xử lý" onClick={() => onView("privacy")} /></div>
    </>}
  </div>;
}
