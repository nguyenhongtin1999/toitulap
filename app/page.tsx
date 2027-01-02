"use client";
import {HOME_APP_NAME} from '../lib/app-names.mjs';
import {wardrobeReturnNavigation,type CaptureClothingView} from '../lib/wardrobe-navigation';
import type {WardrobeTarget,WardrobeLaunch} from '../lib/wardrobe-types';
import { createRecordId } from '../lib/record-id.mjs';
import {createRecentScreenCache,rememberRecentScreen,type RecentScreenSnapshot} from '../lib/recent-screen';
import {RecentScreenBoundary,RecentScreenPreview,type LoadRecentScreen} from '../components/recent-screen-preview';
import {loadStoredRecentScreen,persistRecentScreen,recentScreenStore} from '../lib/recent-screen-persistence';
import {watchRecentScreen} from '../lib/recent-screen-lifecycle';

import Image from "next/image";
import {LauncherIconButton} from "../components/app-icon-button";
import {AppQuickActionPanel} from "../components/app-quick-action-panel";
import {AppLibrary} from "../components/app-library";
import {MINI_APP_DIRECTORY} from "../content/mini-app-directory";
import {APP_LIBRARY_GROUPS, createLibraryScrollMemory, type LibraryGroup} from "../lib/app-library";
import {findAppQuickAction,type QuickViewLaunch} from "../lib/app-quick-actions";
import { LifeWorkspaceProvider, useLife } from "../components/life-workspace";
import { GuideLibrary, findGuides } from "../components/guide-library";
import { LifeTaskPreview } from "../components/life-dialog";
import { type ClothingExitGuard, type ClothingLive } from "../components/clothing-workspace";
import { type HouseExitGuard, type HouseLive } from "../components/house-workspace";
import type {FocusIslandSession} from '../components/focus-activity-island';
import {useFocusSession} from '../components/use-focus-session';
import {useTaskFocus,type TaskFocusAnswers} from '../components/use-task-focus';
import {isTaskFocus} from '../lib/focus-session.mjs';
import {asksAfter} from '../lib/task-focus';
import {liveAppId,liveAppIds} from '../lib/retired-apps.mjs';
import type {FocusRecord} from '../lib/focus-types';
import type { HouseView } from "../lib/house-types";
import type { ClothingView } from "../content/clothing-catalog";
import { type TransportExitGuard } from "../components/transport-workspace";
import type { TransportView } from "../content/transport-catalog";
import { type MoodExitGuard, type MoodLive } from "../components/wellbeing-workspace";
import { openPeacePreset, openPeaceSound } from "../components/peace-corner";
import { LOST_INCIDENTS } from "../lib/tidy-more";
import type { MoodView } from "../content/mood-catalog";
import { type HealthExitGuard } from "../components/health-workspace";
import type { HealthView } from "../content/health-catalog";
import {laundryTimerRun,laundryRunSeconds,laundryRunStage} from '../lib/laundry-flow.mjs';
import {useLaundryEditorial} from "../components/use-laundry-editorial";
import {DEFAULT_LAUNDRY_EDITORIAL, LAUNDRY_EDITORIAL_ID, LAUNDRY_EDITORIAL_SAVED_ID, LAUNDRY_EDITORIAL_SOURCE} from "../lib/laundry-editorial";
import {laundryRemainingSeconds,laundryRestartSeconds,validLaundryMinutes} from '../lib/laundry-tools';
import {type PetExitGuard} from "../components/pet-workspace";
import { MotionTouch } from "../components/motion-touch";
import {openHealthTab} from "../components/health-records";
import {openHomeBookTab} from "../components/home-book";
import {openSavingTab, openWealthTab} from "../components/saving-wealth";
import {openLedgerTab} from "../components/ledger-workspace";
import {openRecurringTab} from "../components/commitments-workspace";
import {openFundTab} from "../lib/wallet-pages";
import type {HousingTarget} from '../lib/housing-types';
import type {WalletSourceRef} from "../lib/wallet-budget-types";
import type {WalletTaskRequest,WalletTaskResult} from "../components/wallet-budget-extras";
import {upsertWalletTask} from "../lib/wallet-linked-work";
import {readLatestAppItem,writeAppItemGuarded} from "../lib/app-storage";
import {walletView as normalizeWalletView} from "../lib/wallet-os.mjs";
import {DayWorkspace} from "../components/day-workspace";
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {INCIDENT_CASE_MESSAGES} from '../content/incident-messages';
import {createIncidentSession,incidentWorkspaceForRoute,prepareIncidentCreate,readIncidentWorkspace,rememberIncidentWorkspace,prepareIncidentCapture,prepareIncidentFollowupSave,incidentTicketText,type IncidentCaptureRequest,type IncidentFollowupEditor} from '../lib/incident-followup';
import {IncidentCatalogPage} from '../components/incident-catalog-page';
import {incidentTicketEntries,type IncidentTicketFilter} from '../lib/incident-tickets';
import {IncidentSearchDialog} from '../components/incident-search-dialog';
import {incidentGuideLaunchForOwner,prepareIncidentGuideTarget,readIncidentGuideTarget,type IncidentGuideLaunch,type IncidentGuideTarget} from '../lib/incident-guide-target';
import {INCIDENTS as incidents,INCIDENT_BY_ID as incidentById,INCIDENT_FILTERS as incidentFilters} from '../content/incident-catalog';
import {openIncidentScreen,readIncidentScreen,incidentCatalogueNavigation} from '../lib/incident-navigation';
import type {Incident,IncidentCategory,IncidentTab,IncidentTicket} from '../lib/incident-types';
import {MiniAppHeader} from "../components/mini-app-header";
import {HEADER_TOOL_APPS,requestAppTool} from "../components/use-app-tool";
import {quickFixesLoader} from "../lib/quick-fixes-loader";
import {exploreSearchLoader} from "../lib/explore-search-loader";
import {openAsked,openDone} from "../lib/open-link";
import {dayKey} from "../lib/habits";
import {moduleLoader} from "../lib/module-loader";
import {LazySectionWaiting,useLazyModule} from "../components/lazy-section";
import type {FixOpen} from "../content/quick-fixes";
import {SystemBackGesture} from "../components/system-back-gesture";
import type {ChecklistLaunch,ChecklistLocation} from "../lib/checklist-navigation";
import {backAppNavigation,createAppNavigation,exitAppNavigation,hasAppBackDestination,openAppNavigation,shouldUseInternalAppBack,type AppNavigation,type AppRoute} from "../lib/app-navigation";
import {SmartStart} from "../components/smart-start";
import {type CoachVoiceSettings} from "../components/coach-more-sheets";
import {COACH_NEWS_KEY,COACH_NOTICE_KEY,COACH_VOICE_KEY,coachNewsUnseen,coachNoticeCount,coachNotices,coachNoticeSettings,coachVoiceSettings} from "../lib/coach-more.mjs";
import {coachBarStep} from "../lib/coach-bar.mjs";
import {coachSpeechSupported,stopCoachSpeech} from "../lib/coach-speech";
import {coachQuickTool} from "../lib/coach-quick-tools.mjs";
import {CoachUiWaiting,useCoachUi} from "./coach-ui-loader";
import {createPortal} from "react-dom";
import {useAssistantConnections} from "../components/use-assistant-connections";
import {validAssistantAction} from "../lib/assistant-protocol.mjs";
import {resolveAssistantLaunch} from "../lib/assistant-navigation.mjs";
import type {AssistantAction} from "../lib/assistant-types";
import {prepareQuickAction,vietnamNow} from "../lib/quick-start.mjs";
import {coachThreadTitle,oldCoachConversations} from "../lib/coach-history.mjs";
import {COACH_HISTORY_KEY,COACH_HISTORY_MAX_CHARS,openChecklistChat,restoreCoachHistory,validCoachHistoryRecord,coachHistoryAtStart} from "../lib/coach-history.mjs";
import type {ChecklistChatAttachment} from "../lib/checklist-chat";
import {createCoachDictationSession} from "../lib/coach-dictation.mjs";
import {readCoachSession,pruneCoachSession,latestCoachAnswerId} from "../lib/coach-session.mjs";
import type {QuickRoute} from "../lib/quick-actions";
import {type MealView} from "../components/pantry-workspace";
import {incidentEvidence} from "../lib/action-boundaries.mjs";
import {checklistText,incidentText} from "../lib/tool-exports.mjs";
import {downloadText} from "../components/everyday-shared";
import {HelpDirectory} from "../components/help-directory";
import {dueReminders,quietNow} from "../lib/everyday-reminders.mjs";
import {addNoticeRecords,alertNotices,bellUnread,byUrgency,islandNotice,lockNoticeRows,NOTICE_SETTINGS_KEY,NOTICE_SNOOZE_KEY,noticeLabel,noticeMarked,noticeSettings,pruneNoticeRecords,pruneSnoozes,reminderTime,removeNoticeRecords,snoozeChoices,snoozedUntil} from "../lib/notifications.mjs";
import {NoticeSettings} from "../components/notice-settings";
import {NoticeIslandAlert} from "../components/notice-island-alert";
import {NoticeSources} from "../components/notice-sources";
import type {QuickAlert} from "../lib/quick-summary";
import {todayTasks} from "../lib/workspace-view.mjs";
import {datedTasks,nextCalendarMark} from "../lib/calendar-widget.mjs";
import {MESSAGE_PRESETS,cleanAgreements,cleanPackChecks,isSampleMessage} from "../lib/sample-defaults";
import {CalendarIdeaCard} from "../components/calendar-idea-card";
import type {HubLink,HubSession} from '../lib/task-hub';
import {resolveHubDestination,type HouseTaskTarget} from '../lib/task-hub-navigation';
import type {ReminderHandoffDraft} from '../lib/reminder-handoff';
import {reliefDestination} from '../lib/day-relief-destinations';
import type {BuyingLaunch} from '../lib/buying-handoff';
import {writingSeedForOwner,type WritingSeed} from '../lib/writing-handoff';
import { applyTaskAction, isActionable, localDay, undoTaskAction, type PersonalTask, type TaskUndo } from "../lib/task-board";
import { emptyPaperNote, paperNoteHasContent, paperNoteSummary, paperNoteText, validPaperNote } from '../lib/paper-note.mjs';
import { PaperNoteDialog } from '../components/paper-note';
import type { PaperNote } from '../lib/paper-note-types';
import {useCmsExploreGuides} from "../components/use-cms-explore-guides";
import {cmsListed} from "../lib/cms-guide-presentation";
import { AccountProvider, AccountSyncNotice, useAccount } from "../components/account-provider";
import { AccountPanel } from "../components/account-panel";
import { appStorage, subscribeAppStorage } from "../lib/app-storage";
import { mergeRecord } from "../lib/merge-records.mjs";
import { applyDisplayPrefs, TEXT_SIZE_KEY, textSize } from "../lib/text-size";
import { rememberAppearance } from "../lib/launch-theme";
import { RELEASE_NOTES } from "../content/release-notes";
import {normalizeRecords} from "../lib/account-data.mjs";
import { PersonalMenu, PERSONAL_PARENTS, PERSONAL_TITLES, useSavedItems, type PersonalView, type SavedEntry } from "../components/personal-menu";
import type { QuickToolGroup } from "../components/quick-set";
import { PrivateProfile } from "../components/private-profile";
import type {ProfileTab} from "../lib/profile-community";
import type {ProfileModelId} from "../lib/profile-models";
import {useProfileModelGuide,type ProfileModelGuideLaunch} from "../components/use-profile-model-guide";
import {PinnedCollectionShortcut} from "../components/collections-workspace";
import type {CollectionSession,CollectionSource} from "../lib/collections";
import {CollectionRecordDialog} from "../components/collection-source-picker";
import type {CollectionNativeRecord} from "../lib/collection-native";
import { avatarFrameFor } from "../lib/avatar-frames.mjs";
import { AvatarFrame } from "../components/avatar-frame";
import { HomeHighlights } from "../components/home-highlights";
import {HomeCardTools} from '../components/home-card-tools';
import type {HomeCardTool} from '../lib/home-card-tools';
import {DEFAULT_HOME_CARDS,HOME_CARD_CATALOG,HOME_CARD_LAYOUT_VERSION,restoreHomeCards,type HomeCardId,type HomeCardAction} from "../lib/home-cards";
import { HomeUtilities } from "../components/home-utilities";
import { HomeMotto } from "../components/home-motto";
import { HomeAppGrid } from "../components/home-app-grid";
import { HomeWallpaperLayer } from "../components/home-wallpaper";
import { DEFAULT_HOME_WALLPAPER, HOME_WALLPAPER_KEY, restoreHomeWallpaper } from "../lib/home-wallpapers.mjs";
import type { HomeWallpaperState } from "../lib/wallpaper-image";
import { DEFAULT_HOME_APPS, HOME_APPS_KEY, restoreHomeApps } from "../lib/home-apps.mjs";
import { SurveyContext } from "../components/checklist-surveys";
// Gói nhẹ hơn, đợt 2: màn của từng ứng dụng tải riêng, dùng y như màn gốc (xem app/app-screens.tsx).
import {ClothingWorkspace,HomeChecklist,HomeExplore,ExploreWorkspace,GrowthWorkspace,HabitWorkspace,HealthWorkspace,HomecareWorkspace,HouseWorkspace,LaundryWorkspace,MentalMath,MoodWorkspace,MovingWorkspace,PackingWorkspace,PantryWorkspace,PapersWorkspace,PauseBuyWorkspace,PeopleWorkspace,PetWorkspace,ProgressWorkspace,ReflectWorkspace,RoommateWorkspace,ShoppingWorkspace,TaskBoard,TaskHub, TodayPicks,TransportWorkspace,WalletWorkspace,WritingWorkspace,usePrefetchAppScreens} from "./app-screens";
import type { ExploreLaunch } from "../components/home-explore";
import { TodayView, preloadQuickView, usePrefetchQuickView } from "../components/quick-view-lazy";
import { CommunityActivityTracker } from "../components/community-activity";
import { ExploreDraftProvider } from "../components/explore-drafts";
import { ExploreDesignPin } from "../lib/explore-design-live";
import { ControlCenter } from "../components/control-center";
import { MusicProvider, useMusic } from "../components/music-provider";
import { IslandMusic } from "../components/island-music";
import { IslandWindow, type IslandWindowScene } from "../components/island-window";
import { PinSetupView, ScreenLockView, useScreenLock } from "../components/screen-lock";
import { OnboardingScreen, ONBOARDING_SEEN_KEY, type OnboardingDestination } from "../components/onboarding-screen";
import {
  AlarmClock,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Bird,
  BookOpen,
  Bookmark,
  BusFront,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardCheck,
  Clock3,
  Copy,
  CloudRain,
  Compass,
  CookingPot,
  CreditCard,
  Droplets,
  FileText,
  Flame,
  Gift,
  HeartPulse,
  PawPrint,
  CalendarCheck2,
  HeartHandshake,
  Sprout,
  BookHeart,
  Trophy,
  Home,
  House,
  KeyRound,
  LayoutGrid,
  Lightbulb,
  ListChecks,
  ListTodo,
  LockKeyhole,
  MapPin,
  MessageCircle,
  Settings,
  SlidersHorizontal,
  Mic,
  Moon,
  MoreHorizontal,
  Pause,
  PiggyBank,
  Play,
  Plus,
  RotateCcw,
  ReceiptText,
  ScanLine,
  Search,
  Send,
  Settings2,
  ShieldAlert,
  Shirt,
  ShoppingBasket,
  Sparkles,
  Smartphone,
  Smile,
  Sun,
  Timer,
  UserRound,
  UtensilsCrossed,
  Volume2,
  WalletCards,
  Wrench,
  X,
  Zap,
  Leaf,
  type LucideIcon,
  History,
  Pencil,
  Quote,
} from "lucide-react";
import { Component, lazy, Suspense, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

type MiniAppId = "pets"
  | "fixes"
  | "habits"
  | "checklist"
  | "people"
  | "growth"
  | "reflect"
  | "progress"
  | "today"
  | "tasks"
  | "coach"
  | "explore"
  | "profile"
  | "incident"
  | "money"
  | "meal"
  | "clothing"
  | "transport"
  | "mood"
  | "health"
  | "homecare"
  | "message"
  | "laundry"
  | "documents"
  | "calendar"
  | "pack"
  | "pausebuy"
  | "roommate"
  | "shopping"
  | "notes"
  | "journal"
  | "mentalMath"
  | "moving";

type OverlayId = "control" | "spotlight" | "library" | "todayView" | "switcher" | "notifications" | null;
type Tone = "yellow" | "blue" | "violet" | "mint" | "coral" | "ink" | "pink";
type WidgetId = HomeCardId;
type DayMode = "Mềm" | "Ổn" | "Bùng";
type AppearanceMode = "light" | "dark" | "auto";
type LibraryCategory = "Tất cả" | "Tiền" | typeof HOME_APP_NAME | "Mood" | "Kỹ năng" | "An toàn";
type LiveActivityKind = "focus" | "laundry" | "incident" | "calendar" | "day" | "mood" | "clothing" | "house";
const APP_TIME_ZONE = "Asia/Ho_Chi_Minh";

type MiniApp = {
  id: MiniAppId;
  title: string;
  shortTitle: string;
  subtitle: string;
  keywords: string[];
  tone: Tone;
  Icon: LucideIcon;
};

const LOCAL_APP_BACK_LABELS: Partial<Record<MiniAppId, string>> = {
  tasks: 'Trở về Việc',
  profile: 'Trở về',
  explore: 'Trở về Cẩm nang',
  meal: 'Về bếp của Ăn uống',
  money: 'Về màn hình chính của Ví',
  documents: 'Về tủ hồ sơ Giấy tờ',
  health: 'Về tổng quan Sức khoẻ',
  transport: 'Về tổng quan Đi lại',
  mood: 'Về tổng quan Tâm trạng',
  clothing: 'Về trang chính Mặc gì',
  today: 'Trở về Hôm nay',
  journal: 'Trở về Nhật ký',
  calendar: 'Trở về Lịch',
  homecare: 'Về không gian '+HOME_APP_NAME,
};

type Task = {
  id: string;
  eyebrow: string;
  title: string;
  note: string;
  duration: string;
  energy: string;
  doneWhen: string;
  lightVersion: string;
  tone: Tone;
  Icon: LucideIcon;
  steps: string[];
};

import {useCoachActions,useCoachState,type CoachMessage,type CoachHistoryRecord,type CoachSessionEntry} from "./coach-controller";

type LibraryItem = {
  id: string;
  category: Exclude<LibraryCategory, "Tất cả">;
  eyebrow: string;
  title: string;
  note: string;
  tags: string[];
  target: MiniAppId;
  tone: Tone;
  Icon: LucideIcon;
};

type CalendarReminder = {
  id: string;
  reminderId?: string;
  title: string;
  note: string;
  time: string;
  tone: Tone;
  Icon: LucideIcon;
};

type LiveActivity = {
  id: string;
  kind: LiveActivityKind;
  label: string;
  title: string;
  detail: string;
  time: string;
  tone: Tone;
  Icon: LucideIcon;
  target: MiniAppId;
  ticketId?: string;
};

type NotificationGroup = "Đang diễn ra" | "Bây giờ" | "Nhắc nhẹ";
type PackMode = "Sáng mai" | "Công tác" | "Du lịch";
type BuyNeed = "Cần ngay" | "Cần sớm" | "Muốn thôi";

type OSNotification = {
  id: string;
  group: NotificationGroup;
  title: string;
  note: string;
  time: string;
  tone: Tone;
  Icon: LucideIcon;
  target: MiniAppId;
  ticketId?: string;
  /** Mức nội dung (ví dụ số việc): tăng lên thì thẻ thành chưa xem lại. */
  level?: number;
  /** Lời nhắc trong Lịch: xem ở đây là đánh dấu luôn "Đã xem" trong Lịch. */
  reminder?: { id: string; occurrence: string; time: string };
  /** Số ngày đã trễ (hiện "Trễ N ngày"); days: âm là trễ, 0 là hôm nay; minute: giờ trong ngày để xếp thứ tự. */
  late?: number;
  days?: number;
  minute?: number;
  /** Gợi ý: không có chấm, không tính vào số chưa xem, không hiện trên màn khoá. */
  quiet?: boolean;
  /** Mở đúng chỗ: một việc trong Việc, hoặc một màn trong ứng dụng (như Xem nhanh). */
  launch?: { kind: "task"; id: string } | { kind: "app"; app: string; view?: string };
  /** Thông báo của Cò Vàng: mở Tóm tắt hôm nay hoặc đúng cuộc đã ghim. */
  coachAction?: {sheet?: "today"; threadId?: string};
};

type QuickCapture = PersonalTask;

type ActionProfile = {
  focusArea: string;
  timeBudget: string;
  supportStyle: string;
  historyEnabled: boolean;
};

type FocusSound = "Mưa nhẹ" | "Quán nhỏ" | "Không âm thanh";
type HomecareZone = "Bàn" | "Giường" | "Bếp" | "Lối đi";

type SpeechRecognitionHandle = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionHandle;
  webkitSpeechRecognition?: new () => SpeechRecognitionHandle;
};

type WebMCPContext = {
  registerTool: (tool: {
    name: string;
    title: string;
    description: string;
    inputSchema: Record<string, unknown>;
    annotations: { readOnlyHint: boolean; untrustedContentHint: boolean };
    execute: (input: unknown) => unknown | Promise<unknown>;
  }, options?: { signal?: AbortSignal }) => void | Promise<void>;
};

type WebMCPDocument = Document & { modelContext?: WebMCPContext };

const homecarePlans: Record<HomecareZone, { minutes: string; title: string; actions: string[] }> = {
  "Bàn": { minutes: "2′", title: "Mặt bàn trong 2 phút", actions: ["Bỏ rác nhìn thấy", "Cất ba món không thuộc chỗ", "Lau đúng một khoảng nhỏ"] },
  "Giường": { minutes: "5′", title: "Giường gọn trong 5 phút", actions: ["Gấp chăn về một phía", "Đặt gối ngay ngắn", "Cất quần áo khỏi mặt giường"] },
  "Bếp": { minutes: "10′", title: "Bếp dễ dùng trong 10 phút", actions: ["Gom bát đĩa về một chỗ", "Lau vùng đang nấu", "Bỏ rác thực phẩm"] },
  "Lối đi": { minutes: "3′", title: "Lối đi thoáng trong 3 phút", actions: ["Nhặt đồ dưới chân", "Xếp dép sát mép", "Mở một khoảng đi lại an toàn"] },
};

const miniAppIcons = {
  moving: House,
  mentalMath: Lightbulb,
  shopping: ShoppingBasket,
  notes: FileText,
  journal: BookOpen,
  today: Sun,
  tasks: ListTodo,
  coach: Bird,
  explore: Compass,
  profile: UserRound,
  incident: ShieldAlert,
  money: WalletCards,
  meal: CookingPot,
  clothing: Shirt,
  transport: BusFront,
  mood: Smile,
  health: HeartPulse,
  homecare: House,
  message: MessageCircle,
  laundry: Shirt,
  documents: FileText,
  calendar: CalendarDays,
  pack: ShoppingBasket,
  pausebuy: CreditCard,
  roommate: House,
  pets: PawPrint,
  fixes: Wrench,
  habits: CalendarCheck2,
  checklist: ListChecks,
  people: HeartHandshake,
  growth: Sprout,
  reflect: BookHeart,
  progress: Trophy,
} satisfies Record<MiniAppId, LucideIcon>;
const miniApps: MiniApp[] = MINI_APP_DIRECTORY.map(app => ({...app, keywords: [...app.keywords], Icon: miniAppIcons[app.id]}));

const appById = Object.fromEntries(miniApps.map((app) => [app.id, app])) as Record<MiniAppId, MiniApp>;
// Công cụ cho trang Bộ nhanh: mọi mini app, theo đúng nhóm của Thư viện ứng dụng.
const QUICK_TOOL_GROUPS: QuickToolGroup[] = APP_LIBRARY_GROUPS.map(group => ({ title: group.title, apps: group.ids.filter(id => id in appById).map(id => ({ id, title: appById[id as MiniAppId].title, short: appById[id as MiniAppId].shortTitle, note: appById[id as MiniAppId].subtitle, words: appById[id as MiniAppId].keywords.join(" ") })) })).filter(group => group.apps.length);
/** Bộ nhanh mặc định: Hôm nay, Việc, Ví, Trợ lý (tối đa 4). Ai còn giữ nguyên bộ mặc định cũ (Hôm nay, Sự Cố, Trợ lý) thì được chuyển sang bộ mới;
 * bộ đã tự chọn khác đi thì giữ nguyên. */
const DEFAULT_QUICK_FAVORITES: MiniAppId[] = ["today", "tasks", "money", "coach"];
const OLD_DEFAULT_QUICK_FAVORITES = "today,incident,coach";

const appLibraryGroups = APP_LIBRARY_GROUPS satisfies readonly LibraryGroup<MiniAppId>[];


const tasks: Task[] = [
  {
    id: "desk",
    eyebrow: "VIỆC 2 PHÚT",
    title: "Dọn một điểm chạm",
    note: "Chọn mặt bàn hoặc chiếc ghế đang chất đồ — một chỗ thôi.",
    duration: "2 phút",
    energy: "Rất nhẹ",
    doneWhen: "Nhìn thấy lại một khoảng trống đủ đặt điện thoại.",
    lightVersion: "Bỏ đúng một món không thuộc về chỗ đó.",
    tone: "yellow",
    Icon: Sparkles,
    steps: ["Chọn đúng một điểm", "Cất hoặc bỏ ba món", "Hết hai phút là dừng"],
  },
  {
    id: "meal",
    eyebrow: "VIỆC 10 PHÚT",
    title: "Cứu bữa tối nay",
    note: "Trứng, cơm và một món rau có sẵn là đủ tử tế.",
    duration: "10 phút",
    energy: "Vừa",
    doneWhen: "Có một phần ăn nóng hoặc đủ no trước mặt.",
    lightVersion: "Ăn món sẵn có và thêm nước hoặc trái cây.",
    tone: "mint",
    Icon: CookingPot,
    steps: ["Kiểm tra trứng hoặc đậu hũ", "Lấy một phần tinh bột vừa đủ", "Thêm rau, canh hoặc trái cây có sẵn"],
  },
  {
    id: "tomorrow",
    eyebrow: "THỬ THÁCH NHỎ",
    title: "Soạn đồ cho sáng mai",
    note: "Ba món thiết yếu để khỏi cuống khi ra cửa.",
    duration: "5 phút",
    energy: "Nhẹ",
    doneWhen: "Chìa khóa, ví và đồ cần mang nằm cùng một chỗ.",
    lightVersion: "Chỉ đặt chìa khóa cạnh điện thoại.",
    tone: "violet",
    Icon: ShoppingBasket,
    steps: ["Chọn quần áo", "Đặt chìa khóa và ví cạnh nhau", "Kiểm tra pin điện thoại"],
  },
];


const exploreCategories: Array<{ title: string; note: string; Icon: LucideIcon; tone: Tone; target: MiniAppId }> = [
  { title: "Tiền bạc", note: "6 công cụ", Icon: PiggyBank, tone: "mint", target: "money" },
  { title: "Bữa ăn", note: "8 hướng dẫn", Icon: UtensilsCrossed, tone: "yellow", target: "meal" },
  { title: "Nhà cửa", note: "7 checklist", Icon: Home, tone: "blue", target: "homecare" },
  { title: "Thuê trọ", note: "5 bộ kiểm tra", Icon: House, tone: "violet", target: "documents" },
  { title: "Công việc", note: "9 mẫu câu", Icon: CalendarDays, tone: "coral", target: "message" },
  { title: "Giấy tờ", note: "4 lộ trình", Icon: FileText, tone: "ink", target: "documents" },
  { title: "Sức khỏe", note: "6 chỉ dẫn", Icon: Droplets, tone: "blue", target: "coach" },
  { title: "Cảm xúc", note: "5 nhịp nhẹ", Icon: CloudRain, tone: "pink", target: "coach" },
  { title: "Giao tiếp", note: "12 kịch bản", Icon: MessageCircle, tone: "yellow", target: "message" },
  { title: "An toàn số", note: "7 bộ quét", Icon: LockKeyhole, tone: "coral", target: "incident" },
  { title: "Di chuyển", note: "6 playbook", Icon: MapPin, tone: "mint", target: "incident" },
  { title: "Học tập", note: "8 phương pháp", Icon: BookOpen, tone: "violet", target: "tasks" },
  { title: "Soạn đồ", note: "3 checklist", Icon: ShoppingBasket, tone: "violet", target: "pack" },
  { title: "Mua sắm", note: "Bộ dừng 30 giây", Icon: CreditCard, tone: "pink", target: "pausebuy" },
  { title: "Ở ghép", note: "4 quy ước", Icon: House, tone: "mint", target: "roommate" },
];

const widgetCatalog: Array<{ id: WidgetId; title: string; note: string; tone: Tone; Icon: LucideIcon }> = HOME_CARD_CATALOG.map(item=>({...item,Icon:({calendar:CalendarDays,meal:UtensilsCrossed,departure:ShoppingBasket,space:House,situations:ShieldAlert,tasks:ListChecks,pro:Sparkles,bill:ReceiptText,gift:Gift,repair:Wrench})[item.id]}));
const defaultHomeWidgets: WidgetId[] = [...DEFAULT_HOME_CARDS];
const homeWidgetLayoutVersion = HOME_CARD_LAYOUT_VERSION;

const dayPlans: Record<DayMode, Array<{ title: string; note: string; Icon: LucideIcon }>> = {
  Mềm: [
    { title: "Uống nước và ngồi lại", note: "1 phút", Icon: Droplets },
    { title: "Dọn đúng một món", note: "2 phút", Icon: Sparkles },
    { title: "Soạn chìa khóa cho mai", note: "3 phút", Icon: KeyRound },
  ],
  Ổn: [
    { title: "Dọn một điểm chạm", note: "2 phút", Icon: Sparkles },
    { title: "Cứu bữa tối nay", note: "10 phút", Icon: CookingPot },
    { title: "Soạn đồ cho sáng mai", note: "5 phút", Icon: ShoppingBasket },
  ],
  Bùng: [
    { title: "Chốt việc đang né", note: "15 phút", Icon: ListTodo },
    { title: "Ghi chi và chia khoản", note: "8 phút", Icon: WalletCards },
    { title: "Chuẩn bị cả ngày mai", note: "12 phút", Icon: CalendarDays },
  ],
};

const libraryFilters: LibraryCategory[] = ["Tất cả", "Tiền", HOME_APP_NAME, "Mood", "Kỹ năng", "An toàn"];

const libraryItems: LibraryItem[] = [
  { id: "budget-soft", category: "Tiền", eyebrow: "MONEY · 60 GIÂY", title: "Chia tiền phiên bản mềm", note: "Giữ riêng tiền ở, ăn và đi lại trước khi chia phần còn lại.", tags: ["ngân sách", "không kê khai"], target: "money", tone: "mint", Icon: WalletCards },
  { id: "safe-spend", category: "Tiền", eyebrow: "TOOL · NHÌN NHANH", title: "Số tiền an toàn hôm nay", note: "Tính một con số dễ dùng đến cuối tháng, không phán xét khoản cũ.", tags: ["cuối tháng", "mỗi ngày"], target: "money", tone: "yellow", Icon: CircleDollarSign },
  { id: "room-five", category: HOME_APP_NAME, eyebrow: "HOME · CHECKLIST", title: "Dọn phòng 5 phút không ngán", note: "Chia phòng thành điểm nhỏ và dừng khi hết giờ.", tags: ["ở trọ", "việc nhỏ"], target: "homecare", tone: "blue", Icon: House },
  { id: "laundry-safe", category: HOME_APP_NAME, eyebrow: "LAUNDRY · BEGINNER", title: "Giặt đồ không làm hỏng áo", note: "Phân màu, xem nhãn và chọn cách phơi cho phòng nhỏ.", tags: ["quần áo", "checklist"], target: "laundry", tone: "violet", Icon: Shirt },
  { id: "mood-short", category: "Mood", eyebrow: "MOOD · 30 GIÂY", title: "Check-in cảm xúc không sến", note: "Chọn trạng thái và nhận đúng một việc nhỏ để ổn hơn.", tags: ["riêng tư", "nhắc nhẹ"], target: "coach", tone: "pink", Icon: CloudRain },
  { id: "overload-two", category: "Mood", eyebrow: "VIỆC · 2 PHÚT", title: "Thoát trì hoãn bằng 2 phút", note: "Chuẩn bị bước đầu tiên, chưa cần ép mình làm trọn việc.", tags: ["quá tải", "bắt đầu"], target: "tasks", tone: "coral", Icon: Timer },
  { id: "say-no", category: "Kỹ năng", eyebrow: "TALK · SCRIPT", title: "Mẫu câu từ chối lịch sự", note: "Nói rõ điều mình không nhận mà vẫn giữ sự tôn trọng.", tags: ["giao tiếp", "ranh giới"], target: "message", tone: "yellow", Icon: MessageCircle },
  { id: "documents-ready", category: "Kỹ năng", eyebrow: "DOCUMENT · WALLET", title: "Mang đúng giấy tờ cần thiết", note: "Checklist theo thủ tục, phỏng vấn hoặc thuê trọ.", tags: ["CCCD", "ngoại tuyến"], target: "documents", tone: "ink", Icon: FileText },
  { id: "scam-scan", category: "An toàn", eyebrow: "SAFE · SCAN", title: "Kiểm tra trước khi chuyển khoản", note: "Đọc dấu hiệu mạo danh, liên kết lạ và yêu cầu OTP.", tags: ["lừa đảo", "ngân hàng"], target: "incident", tone: "coral", Icon: ShieldAlert },
  { id: "lost-kit", category: "An toàn", eyebrow: "SOS · OFFLINE", title: "Khi bị lạc hoặc mất đồ", note: "Giữ pin, tìm điểm an toàn và gọi đúng người hỗ trợ.", tags: ["mất điện thoại", "đi xa"], target: "incident", tone: "blue", Icon: MapPin },
  { id: "pack-fast", category: "Kỹ năng", eyebrow: "PACK · 3 PHÚT", title: "Soạn đồ nhanh theo tình huống", note: "Chuyển giữa sáng mai, công tác và du lịch mà không làm lại checklist.", tags: ["chuẩn bị", "ngoại tuyến"], target: "pack", tone: "violet", Icon: ShoppingBasket },
  { id: "pause-buy", category: "Tiền", eyebrow: "BUY · 30 GIÂY", title: "Đừng mua vội", note: "Nhập món, giá và mức cần để thấy điều nên kiểm tra trước khi chốt.", tags: ["24 giờ", "chi tiêu"], target: "pausebuy", tone: "pink", Icon: CreditCard },
  { id: "shared-home", category: HOME_APP_NAME, eyebrow: "SHARE · HOUSE RULES", title: "Ở ghép đỡ khó nói", note: "Chốt bốn quy ước về tiếng ồn, bếp, tiền chung và khách ghé.", tags: ["sống chung", "mẫu câu"], target: "roommate", tone: "mint", Icon: House },
];

const profileLifeAreas: Array<{ title: string; note: string; target: MiniAppId; tone: Tone; Icon: LucideIcon }> = [
  { title: "Ví tiền", note: "đủ nhìn", target: "money", tone: "mint", Icon: WalletCards },
  { title: "Mood", note: "ổn nhẹ", target: "coach", tone: "pink", Icon: CloudRain },
  { title: "Nhà cửa", note: "1 việc", target: "homecare", tone: "blue", Icon: House },
  { title: "Lịch", note: "3 mốc", target: "calendar", tone: "yellow", Icon: CalendarDays },
  { title: "Giấy tờ", note: "2/4", target: "documents", tone: "ink", Icon: FileText },
  { title: "An toàn", note: "offline", target: "incident", tone: "coral", Icon: ShieldAlert },
  { title: "Soạn đồ", note: "3 chế độ", target: "pack", tone: "violet", Icon: ShoppingBasket },
  { title: "Ở ghép", note: "4 quy ước", target: "roommate", tone: "mint", Icon: House },
];

const messagePresets = MESSAGE_PRESETS;

const ingredientOptions = ["Trứng", "Cơm", "Mì", "Rau", "Đậu hũ", "Cá hộp"];

const documentChecklists = {
  "Làm thủ tục": {
    items: ["CCCD bản gốc", "01 bản photo", "Ảnh giấy tờ lưu ngoại tuyến", "Bút và số điện thoại liên hệ"],
    tip: "Chụp mặt trước hồ sơ và kiểm tra giờ làm việc từ nguồn chính thức.",
  },
  "Đi phỏng vấn": {
    items: ["CCCD hoặc giấy tờ tùy thân", "CV đã kiểm tra", "Địa chỉ và tên người liên hệ", "Bút, sổ và câu hỏi cần hỏi"],
    tip: "Đến sớm 10–15 phút và chỉ mang bản sao khi chưa cần giao bản gốc.",
  },
  "Thuê trọ": {
    items: ["CCCD và bản photo", "Hợp đồng cần đọc lại", "Ảnh hiện trạng phòng", "Biên nhận cọc và chỉ số điện nước"],
    tip: "Chụp hiện trạng, công tơ và điều khoản tiền cọc trước khi ký hoặc chuyển tiền.",
  },
} as const;

type DocumentContext = keyof typeof documentChecklists;

const defaultDocumentChecks: Record<DocumentContext, string[]> = {
  "Làm thủ tục": ["CCCD bản gốc", "01 bản photo"],
  "Đi phỏng vấn": [],
  "Thuê trọ": [],
};

const packLists: Record<PackMode, { note: string; items: string[]; light: string[] }> = {
  "Sáng mai": {
    note: "Ba phút trước khi ngủ, sáng mai ra cửa đỡ cuống.",
    items: ["Chìa khóa", "Ví hoặc thẻ", "Điện thoại đủ pin", "Giấy tờ cần dùng", "Nước hoặc áo mưa"],
    light: ["Chìa khóa", "Điện thoại đủ pin", "Giấy tờ cần dùng"],
  },
  "Công tác": {
    note: "Ưu tiên đồ bắt buộc cho công việc rồi mới thêm đồ tiện nghi.",
    items: ["CCCD và vé", "Sạc điện thoại", "Laptop và sạc", "Một bộ đồ dự phòng", "Thuốc đang dùng", "Địa chỉ nơi đến"],
    light: ["CCCD và vé", "Sạc điện thoại", "Địa chỉ nơi đến"],
  },
  "Du lịch": {
    note: "Mang theo hoàn cảnh thật: thời tiết, phương tiện và số ngày đi.",
    items: ["CCCD và vé", "Tiền dự phòng", "Sạc và pin dự phòng", "Thuốc cá nhân", "Áo mưa hoặc chống nắng", "Đồ vệ sinh cỡ nhỏ"],
    light: ["CCCD và vé", "Tiền dự phòng", "Sạc và pin dự phòng"],
  },
};

const roommateTopics = [
  { id: "quiet", title: "Giờ yên lặng", note: "Sau 23:00 · báo trước nếu có việc", tone: "violet" as Tone, Icon: Moon },
  { id: "kitchen", title: "Bếp chung", note: "Dọn phần mình dùng trong ngày", tone: "yellow" as Tone, Icon: CookingPot },
  { id: "bills", title: "Tiền chung", note: "Chốt ngày và giữ ảnh hóa đơn", tone: "mint" as Tone, Icon: ReceiptText },
  { id: "guests", title: "Khách ghé", note: "Nhắn trước và tôn trọng không gian riêng", tone: "pink" as Tone, Icon: Bell },
];

function normalizeSearch(value: string) {
  return value
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
}

function formatClock(total: number) {
  const minutes = Math.floor(total / 60).toString().padStart(2, "0");
  const seconds = Math.floor(total % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

/** "19:30" thành số phút trong ngày, để xếp thẻ thông báo cùng ngày theo giờ. */
const clockMinute = (time: string) => { const [hour, minute] = time.split(":").map(Number); return Number.isFinite(hour) && Number.isFinite(minute) ? hour * 60 + minute : 0; };

function AppUtilityBar({ isDark, unreadCount, quiet = false, disabled, onControl, onHome, onNotifications, onToggleAppearance }: { isDark: boolean; unreadCount: number; quiet?: boolean; disabled: boolean; onControl: () => void; onHome: () => void; onNotifications: () => void; onToggleAppearance: () => void }) {
  const toggleLabel = isDark ? "Bật giao diện sáng" : "Bật giao diện tối";

  return (
    <nav className="app-utility-bar" aria-label="Nhận diện và điều khiển nhanh">
      <button type="button" className="app-utility-brand" onClick={onHome} disabled={disabled} aria-label="Về Màn hình chính" title="Về Màn hình chính">
        <span className="app-utility-wordmark" aria-hidden="true">
          <span className="app-utility-logo app-utility-logo-light">
            <Image src="/toi-tu-lap-logo-v9-light.webp" alt="" width={720} height={240} priority unoptimized />
          </span>
          <span className="app-utility-logo app-utility-logo-dark">
            <Image src="/toi-tu-lap-logo-v7-dark.webp" alt="" width={720} height={240} priority unoptimized />
          </span>
        </span>
      </button>
      <span className="app-utility-actions">
        <button type="button" className="app-utility-button" onClick={onNotifications} disabled={disabled} aria-label={`Mở thông báo. ${unreadCount > 0 ? `${unreadCount} thông báo chưa xem.${quiet ? " Đang trong giờ yên lặng." : ""}` : "Không có thông báo mới."}`} aria-haspopup="dialog" title={unreadCount > 0 ? `Thông báo · ${unreadCount} chưa xem${quiet ? " · giờ yên lặng" : ""}` : "Thông báo"}>
          <Bell size={20} strokeWidth={1.8} aria-hidden="true" />
          {!disabled && !quiet && unreadCount > 0 && <span className="app-utility-badge" aria-hidden="true" />}
        </button>
        <button type="button" className="app-utility-button app-theme-toggle" onClick={onToggleAppearance} disabled={disabled} aria-label={toggleLabel} aria-pressed={isDark} title={toggleLabel}>
          {isDark ? <Moon size={20} strokeWidth={1.8} aria-hidden="true" /> : <Sun size={20} strokeWidth={1.8} aria-hidden="true" />}
        </button>
        <button type="button" className="app-utility-button" onClick={onControl} disabled={disabled} aria-label="Mở Trung tâm điều khiển" aria-haspopup="dialog" title="Trung tâm điều khiển">
          <Settings2 size={20} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </span>
    </nav>
  );
}

const FocusActivityIsland = lazy(() => import("../components/focus-activity-island"));
// Việc đề nghị từ Ví mở trong bảng tấm vé của Ví; mã của bảng nằm chung gói với trang Ví nên lúc này đã có sẵn.
const WalletTaskPanel = lazy(() => import("../components/wallet-shared-panels").then((panels) => ({ default: panels.TaskTicket })));
// Gói nhẹ hơn: Gỡ rối nhanh và trang hướng dẫn của từng sự cố tải riêng (tải sẵn lúc máy rảnh, tải ngay khi mở).
const fixesUiLoader=moduleLoader(()=>import("../components/fixes-workspace"));
const incidentDetailLoader=moduleLoader(()=>import("../components/incident-detail-ui"));

class FocusIslandFallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

type LiveIslandProps = {
  activities: LiveActivity[];
  activeIndex: number;
  expanded: boolean;
  onToggle: () => void;
  onNext: () => void;
  onOpen: () => void;
  focusSession: FocusIslandSession | null;
  focusNavigationKey: string;
  focusCollapseRef: { current: (() => boolean) | null };
  onFocusCommand: (command: Record<string, unknown>) => Promise<FocusRecord | null>;
  focusAnswers: TaskFocusAnswers;
  focusAskClosedRef: { current: string | null };
};

function LiveIsland({ activities, activeIndex, expanded, onToggle, onNext, onOpen, focusSession, focusNavigationKey, focusCollapseRef, onFocusCommand, focusAnswers, focusAskClosedRef }: LiveIslandProps) {
  const music = useMusic();
  const [musicPinned, setMusicPinned] = useState(false);
  const showMusic = Boolean(music.current && (music.playing || (expanded && musicPinned)));
  // Bật nhạc rồi bấm "Bắt đầu" ở trang Việc: vẫn thấy giờ chạy. Chạm "Hoạt động tiếp theo" thì nhạc hiện lại.
  const taskClock = Boolean(focusSession && isTaskFocus(focusSession.id) && activities[activeIndex % activities.length].kind === "focus");
  if (showMusic && music.current && !taskClock) {
    return <IslandMusic music={music} track={music.current} expanded={expanded} onToggle={() => { setMusicPinned(!expanded); onToggle(); }} />;
  }
  const index = activeIndex % activities.length;
  const activity = activities[index];
  const Icon = activity.Icon;
  const displayTime = activity.kind === "calendar" ? activity.time.replace(/^(\d{4})-(\d{2})-(\d{2}) · (\d{1,2}:\d{2})$/, "$4 · $3/$2/$1") : activity.time;
  const compactLabel = activity.kind === "day" ? "Hôm nay" : activity.kind === "incident" ? "Sự cố" : activity.kind === "calendar" ? (activity.time.match(/\d{1,2}:\d{2}$/)?.[0] ?? "Lịch nhỏ") : activity.time;
  const scene: IslandWindowScene = activity.kind === "incident" ? "incident"
    : activity.kind === "calendar" || activity.kind === "laundry" ? "reminder"
    : activity.kind === "focus" ? "focus" : "idle";
  const caption: Record<Exclude<LiveActivityKind, "incident">, string> = {
    day: "Một việc nhỏ", calendar: "Lời nhắc", laundry: "Giặt đồ", focus: "Đang làm",
    mood: "Tâm trạng", clothing: "Mặc gì", house: HOME_APP_NAME,
  };
  const incident = activity.kind === "incident";
  const hasLetter = activity.kind === "calendar" || activity.kind === "day";
  const actionLabel = activity.kind === "calendar" ? "Mở Lịch" : activity.kind === "day" ? "Mở Hôm nay" : "Mở";
  const openLabel = activity.kind === "day" ? actionLabel : `${actionLabel}${activity.kind === "calendar" ? " cho" : ""} ${activity.title}`;
  const actions = (
    <div className="island-footer">
      {activities.length > 1 && !hasLetter && <span className="island-position" aria-label={`Hoạt động ${index + 1} trên ${activities.length}`}>{index + 1} / {activities.length}</span>}
      {activities.length > 1 && <button type="button" className="island-next" onClick={onNext} aria-label="Hoạt động tiếp theo"><span>Tiếp</span><ChevronRight size={15} aria-hidden="true" /></button>}
      <button type="button" className="island-open" onClick={onOpen} aria-label={openLabel}><span>{actionLabel}</span><ArrowUpRight size={15} aria-hidden="true" /></button>
    </div>
  );

  const fallback = (
    <div className={`dynamic-island oco-panel island-tone-${activity.tone}${expanded ? " expanded" : ""}${incident ? " island-incident" : ""}${hasLetter ? " island-mail" : ""}`} role="region" aria-label="Dynamic Island và Live Activities">
      <IslandWindow scene={scene} />
      <button type="button" className="island-primary" onClick={onToggle} aria-expanded={expanded} aria-controls={expanded && hasLetter ? "island-mail-ticket" : undefined} aria-label={expanded ? `Thu gọn ${activity.title}` : `Xem hoạt động ${activity.title}`}>
        {expanded && hasLetter ? (
          <ChevronRight className="island-compact-chevron island-mail-caret" size={15} aria-hidden="true" />
        ) : expanded ? (
          <span className="island-expanded-head">
            {incident && <span className="island-activity-icon"><Icon size={20} strokeWidth={1.9} aria-hidden="true" /></span>}
            <span className="island-copy"><small>{activity.label}</small><strong title={activity.title}>{activity.title}</strong></span>
            <ChevronRight className="island-compact-chevron" size={15} aria-hidden="true" />
          </span>
        ) : (
          <span className="island-compact">
            {incident && <span className="island-compact-icon"><Icon size={14} strokeWidth={2} aria-hidden="true" /></span>}
            <span className="oco-reading">
              <span className="island-compact-label">{compactLabel}</span>
              {activity.kind !== "incident" && <span className="oco-caption">{caption[activity.kind]}</span>}
            </span>
            <ChevronRight className="island-compact-chevron" size={13} aria-hidden="true" />
          </span>
        )}
      </button>
      {expanded && (hasLetter ? (
        <div className="island-mail-slot" id="island-mail-ticket">
          <div className="island-mail-ticket">
            <div className="island-mail-meta">
              <span>{activity.label}</span>
              <span className="island-mail-time">{displayTime}</span>
            </div>
            <div className="island-mail-copy">
              <strong className="island-mail-title">{activity.title}</strong>
              {activity.detail && <p className="island-detail">{activity.detail}</p>}
            </div>
            {actions}
          </div>
        </div>
      ) : (
        <div className="island-expanded-bottom">
          <div className="island-detail-line">
            <span className="island-time" title={activity.time}>{displayTime}</span>
            {activity.detail && <p className="island-detail" title={activity.detail}>{activity.detail}</p>}
          </div>
          {actions}
        </div>
      ))}
    </div>
  );
  if (activity.kind !== "focus" || !focusSession) return fallback;
  return (
    <FocusIslandFallback key={focusSession.id} fallback={fallback}>
      <Suspense fallback={fallback}>
        <FocusActivityIsland
          key={focusNavigationKey}
          session={focusSession}
          onCommand={onFocusCommand}
          onOpen={onOpen}
          onNext={onNext}
          collapseRef={focusCollapseRef}
          answers={focusAnswers}
          askClosedRef={focusAskClosedRef}
        />
      </Suspense>
    </FocusIslandFallback>
  );
}

/** Trợ lý có một hình duy nhất ở mọi nơi (thanh dưới, Xem nhanh, Bộ nhanh, Thư viện, Tìm kiếm, Hoạt động gần đây): cận mặt Cò Vàng trên nền vàng.
 * Ảnh vuông 256 px, nền trong suốt, cắt sẵn từ tro-ly-mascot-transparent.webp nên cỡ nào cũng cùng một khung hình. Dùng đúng lớp kính bóng của mọi nút khác, đặt sau nhân vật để không làm mờ mắt cò; ảnh không tải được thì hiện biểu tượng nét. */
const ASSISTANT_GLYPH = "/tro-ly-icon-v1.webp";
function AppGlyph({ app, size = "regular" }: { app: Pick<MiniApp,"tone"|"Icon"> & {id:string}; size?: "regular" | "small" | "large" }) {
  const Icon = app.Icon;
  const [mascotFailed, setMascotFailed] = useState(false);
  const mascot = app.id === "coach" && !mascotFailed;
  return (
    <span className={`app-glyph tone-${app.tone} glyph-${size}${app.id==='pets'?' glyph-pets':''}`}>
      {mascot
        ? <><span className="glyph-shine" /><img src={ASSISTANT_GLYPH} alt="" width={55} height={55} className="glyph-mascot" loading="eager" decoding="sync" onError={() => setMascotFailed(true)} /></>
        : <><Icon size={size === "small" ? 20 : size === "large" ? 31 : 26} strokeWidth={2.15} /><span className="glyph-shine" /></>}
    </span>
  );
}

function AppIconButton({app,onOpen,onQuickActions}:{app:MiniApp;onOpen:(id:MiniAppId)=>void;onQuickActions?:(id:MiniAppId)=>void}){
 return <LauncherIconButton app={app} onOpen={onOpen} onQuickActions={onQuickActions} icon={<AppGlyph app={app}/>}/>;
}

const HOME_PAGE_NAMES = ["Hôm nay", "Khám phá", "Tiện ích"];

function HomePages({ children, page, onPageChange, showControls, onSearch, onLibrary, onMenu, blocked=false }: {
  children: React.ReactNode[]; blocked?:boolean; page: number; onPageChange: (page: number) => void;
  showControls: boolean; onSearch: () => void; onLibrary: () => void; onMenu: () => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const currentPage = useRef(page);
  const programmaticTarget = useRef<number | null>(null);
  const pointer = useRef<{ id: number; x: number; y: number; left: number; moved: boolean; mouseDrag: boolean } | null>(null);
  const suppressClickUntil = useRef(0);
  const [dragging, setDragging] = useState(false);
  const releaseProgrammaticScroll = (element: HTMLDivElement) => {
    programmaticTarget.current = null;
    element.style.scrollSnapType = '';
  };
  const goToPage = (index: number) => {
    const target = Math.max(0, Math.min(2, index));
    const element = viewport.current;
    currentPage.current = target;
    onPageChange(target);
    if (!element) return;
    const left = target * element.clientWidth;
    if (Math.abs(element.scrollLeft - left) <= 1) {
      releaseProgrammaticScroll(element);
      return;
    }
    // A button click owns the transition. Intermediate scroll events must not
    // move the indicator back to the previous page; snapping resumes at rest.
    programmaticTarget.current = target;
    element.style.scrollSnapType = 'none';
    element.scrollTo({ left, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  useLayoutEffect(() => {
    if (page !== currentPage.current) goToPage(page);
  }, [page]);
  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    let width = element.clientWidth;
    element.scrollLeft = currentPage.current * width;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth === width) return;
      width = element.clientWidth;
      element.scrollTo({ left: currentPage.current * width, behavior: 'instant' });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const finish = (event: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    const start = pointer.current;
    if (!start || start.id !== event.pointerId) return;
    pointer.current = null;
    if (start.moved || cancelled) suppressClickUntil.current = Date.now() + 450;
    if (start.mouseDrag) {
      const element = event.currentTarget;
      const dx = event.clientX - start.x;
      const origin = Math.round(start.left / element.clientWidth);
      const target = cancelled ? origin : Math.abs(dx) > 45 ? origin + (dx < 0 ? 1 : -1) : origin;
      // Restore snapping before settling the drag onto one complete page.
      element.style.scrollSnapType = '';
      setDragging(false);
      goToPage(target);
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
    }
  };
  useEffect(()=>{if(!blocked)return;const p=pointer.current;pointer.current=null;setDragging(false);const element=viewport.current;if(element){element.style.scrollSnapType='';if(p&&element.hasPointerCapture(p.id))element.releasePointerCapture(p.id);}},[blocked]);
  return <>
    <div ref={viewport} className={`home-pages${dragging ? ' is-dragging' : ''}`} aria-label="Các trang Màn hình chính"
      onScroll={(event) => {
        if (event.target !== event.currentTarget) return;
        suppressClickUntil.current = Date.now() + 180;
        if (pointer.current?.mouseDrag) return;
        const element = event.currentTarget;
        if (programmaticTarget.current !== null) {
          if (Math.abs(element.scrollLeft - programmaticTarget.current * element.clientWidth) > 2) return;
          releaseProgrammaticScroll(element);
        }
        const next = Math.max(0, Math.min(2, Math.round(element.scrollLeft / Math.max(1, element.clientWidth))));
        if (next !== currentPage.current) { currentPage.current = next; onPageChange(next); }
      }}
      onScrollEnd={(event) => {
        if (event.target !== event.currentTarget || programmaticTarget.current === null) return;
        const element = event.currentTarget;
        // An interrupted smooth scroll can dispatch its old scrollend after
        // the next page was selected. Keep that newer transition in control.
        if (Math.abs(element.scrollLeft - programmaticTarget.current * element.clientWidth) > 2) return;
        releaseProgrammaticScroll(element);
        const next = Math.max(0, Math.min(2, Math.round(element.scrollLeft / Math.max(1, element.clientWidth))));
        if (next !== currentPage.current) { currentPage.current = next; onPageChange(next); }
      }}
      onWheelCapture={(event) => { if (programmaticTarget.current !== null) releaseProgrammaticScroll(event.currentTarget); }}
      onPointerDownCapture={(event) => {
        // Portals bubble through this React tree even though their dialog is outside
        // the pager in the DOM. Drawing and text selection must never swipe a page.
        if (blocked || !event.currentTarget.contains(event.target as Node) || (event.target as HTMLElement).closest('.widget-carousel, input, textarea, select, [contenteditable], [data-widget-control], [role="dialog"]')) { pointer.current = null; return; }
        if (!event.isPrimary || event.button !== 0) return;
        if (programmaticTarget.current !== null) releaseProgrammaticScroll(event.currentTarget);
        pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: event.currentTarget.scrollLeft, moved: false, mouseDrag: false };
      }}
      onPointerMoveCapture={(event) => {
        const start = pointer.current;
        if (!start || start.id !== event.pointerId) return;
        const dx = event.clientX - start.x, dy = event.clientY - start.y;
        if (Math.hypot(dx, dy) > 10) { start.moved = true; suppressClickUntil.current = Date.now() + 450; }
        if (event.pointerType !== 'mouse') return; // Touch uses native iOS scrolling and scroll-snap.
        if (!start.mouseDrag && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          start.mouseDrag = true;
          event.currentTarget.style.scrollSnapType = 'none';
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragging(true);
        }
        if (start.mouseDrag) { event.preventDefault(); event.currentTarget.scrollLeft = start.left - dx; }
      }}
      onPointerUpCapture={(event) => finish(event)} onPointerCancelCapture={(event) => finish(event, true)}
      onLostPointerCapture={(event) => { if (pointer.current?.mouseDrag) finish(event, true); }}
      onDragStart={(event) => event.preventDefault()}
      onClickCapture={(event) => { if (event.currentTarget.contains(event.target as Node) && Date.now() < suppressClickUntil.current) { event.preventDefault(); event.stopPropagation(); } }}>
      {children.map((content, index) => <section key={index} className="home-scroll home-page" aria-label={`Trang ${HOME_PAGE_NAMES[index]}`} inert={index !== page}>{content}</section>)}
    </div>
    {showControls && <nav className="home-page-control" aria-label="Chuyển trang Màn hình chính">
      <div className="home-page-indicators">{HOME_PAGE_NAMES.map((name, index) => <button key={name} className={index === page ? 'active' : ''} aria-label={`Trang ${index + 1}: ${name}`} aria-current={index === page ? 'page' : undefined} onClick={() => goToPage(index)}><span /></button>)}</div>
      <button className="home-page-action" aria-label="Tìm kiếm" onClick={onSearch}><Search size={11} /></button>
      <button className="home-page-action" aria-label="Mở App Library" onClick={onLibrary}><LayoutGrid size={11} /></button>
      <button className="home-page-action" aria-label="Cài đặt và hoạt động" onClick={onMenu}><Settings size={11} aria-hidden="true" /></button>
    </nav>}
  </>;
}

function Toggle({ enabled, onToggle, label }: { enabled: boolean; onToggle: () => void; label: string }) {
  return <button className={`ios-toggle ${enabled ? "on" : ""}`} onClick={onToggle} aria-pressed={enabled} aria-label={label}><span /></button>;
}

function RecentAppLibrary({ recents, screens, owner, loading=false, loadScreen, onOpen, onDismiss, onClear, onBack, onClose }: {
  recents: MiniAppId[];
  screens: ReadonlyMap<string,RecentScreenSnapshot>;
  owner: string;
  loading?: boolean;
  loadScreen?: LoadRecentScreen;
  onOpen: (id: MiniAppId) => void;
  onDismiss: (id: MiniAppId) => void;
  onClear: () => void;
  onBack: () => void;
  onClose: () => void;
}) {
  // Ảnh xem trước chỉ dựng cho các thẻ đang ở gần vùng nhìn thấy (trước khi đo được: sáu thẻ đầu).
  const firstScreens = 6;
  const backButton = useRef<HTMLButtonElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [nearby, setNearby] = useState<ReadonlySet<string> | null>(null);
  const [, noteLoaded] = useState<RecentScreenSnapshot | null>(null);
  useEffect(() => { backButton.current?.focus({preventScroll:true}); }, []);
  useEffect(() => {
    const root = scroller.current;
    if (!root || typeof IntersectionObserver !== 'function') return;
    const seen = new Map<string, boolean>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) { const id = (entry.target as HTMLElement).dataset.recentId; if (id) seen.set(id, entry.isIntersecting); }
      setNearby(new Set([...seen].flatMap(([id, near]) => near ? [id] : [])));
    }, { root, rootMargin: '60% 0px' });
    root.querySelectorAll<HTMLElement>('[data-recent-id]').forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [recents]);
  return <div className="system-overlay recent-library-overlay" role="dialog" aria-modal="true" aria-label="Tất cả các trang gần đây" onPointerDown={(event) => event.stopPropagation()} onPointerUp={(event) => event.stopPropagation()} onKeyDown={(event) => { if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onBack();} }}>
    <div className="switcher-wallpaper" aria-hidden="true" />
    <header className="recent-library-header">
      <button ref={backButton} type="button" className="recent-library-back" onClick={onBack}><ChevronLeft size={18} aria-hidden="true" /><span>Trở về</span></button>
      <h2>Tất cả các trang</h2>
      <button type="button" className="recent-library-close" onClick={onClose} aria-label="Đóng hoạt động gần đây"><X size={20} aria-hidden="true" /></button>
    </header>
    <div className="recent-library-summary"><span>Hoạt động gần đây</span><span aria-live="polite">{recents.length} trang</span></div>
    <div ref={scroller} className="recent-library-scroll" role="region" aria-label="Thư viện các trang ứng dụng" tabIndex={0}>
      {recents.length > 0 ? <div className="recent-library-grid">{recents.filter((id) => appById[id]).map((id, index) => {
        const app=appById[id], saved=screens.get(id), snapshot=saved?.owner===owner?saved:undefined;
        const near = nearby ? nearby.has(id) : index < firstScreens;
        return <article key={id} className="recent-library-card" data-recent-id={id} data-recent-theme={snapshot?.theme}>
          <div className="recent-library-card-head"><AppGlyph app={app} size="small" /><span>{app.title}</span><button type="button" onClick={() => onDismiss(id)} aria-label={`Đóng thẻ ${app.title}`}><X size={16} aria-hidden="true" /></button></div>
          <button type="button" className="recent-library-open" aria-label={`Tiếp tục ${app.title}`} onClick={() => onOpen(id)}><RecentScreenPreview snapshot={snapshot} loading={loading} app={id} load={loadScreen} active={near} onLoad={noteLoaded}/></button>
        </article>;
      })}</div> : <div className="recent-library-empty" role="status"><strong>Đã đóng tất cả các trang</strong><span>Dữ liệu của bạn vẫn được giữ lại.</span><button type="button" onClick={onClose}>Về màn hình trước</button></div>}
    </div>
    {recents.length > 0 && <footer className="recent-library-footer"><button type="button" className="recent-library-clear" onClick={() => { onClear(); backButton.current?.focus({preventScroll:true}); }}><X size={18} aria-hidden="true" /><span>Đóng tất cả các trang</span></button></footer>}
  </div>;
}

function RecentAppsUnavailable({ onRetry, onClose }: { onRetry: () => void; onClose: () => void }) {
  return <div className="system-overlay switcher-overlay" role="dialog" aria-modal="true" aria-label="Hoạt động gần đây">
    <div className="switcher-wallpaper" />
    <header><span>HOẠT ĐỘNG GẦN ĐÂY</span><button onClick={onClose} aria-label="Đóng hoạt động gần đây"><X size={20} /></button></header>
    <div className="switcher-cards"><div className="recent-apps-unavailable" role="alert"><strong>Chưa hiện được các trang gần đây</strong><span>Ứng dụng và dữ liệu của bạn vẫn bình thường.</span><button onClick={onRetry}>Thử lại</button></div></div>
  </div>;
}

function RecentApps({ recents, setRecents, onOpen, onClose, screens, owner, loading=false, loadScreen }: {
  recents: MiniAppId[];
  setRecents: React.Dispatch<React.SetStateAction<MiniAppId[]>>;
  onOpen: (id: MiniAppId) => void;
  onClose: () => void;
  screens: ReadonlyMap<string,RecentScreenSnapshot>;
  owner: string;
  loading?: boolean;
  loadScreen?: LoadRecentScreen;
}) {
  // Chồng thẻ chỉ dựng bốn thẻ nhìn thấy được và một thẻ nằm sau cùng (để vuốt qua lại vẫn có chuyển động).
  // Những thẻ còn lại nằm khuất hoàn toàn nên không dựng: 30 trang gần đây cũng nhẹ như 5 trang.
  const stackShown = 4;
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [, noteLoaded] = useState<RecentScreenSnapshot | null>(null);
  const libraryTrigger = useRef<HTMLButtonElement>(null);
  useEffect(() => { if(!libraryOpen)libraryTrigger.current?.focus({preventScroll:true}); }, [libraryOpen]);
  const [motion, setMotion] = useState<{ id: MiniAppId; x: number; y: number; exiting: boolean } | null>(null);
  const gesture = useRef<{ id: MiniAppId; pointer: number; x: number; y: number; time: number; width: number; moved: boolean } | null>(null);
  const suppressClickUntil = useRef(0);
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (dismissTimer.current) clearTimeout(dismissTimer.current); }, []);

  const cycle = (direction: number) => {
    suppressClickUntil.current = Date.now() + 450;
    setRecents((items) => items.length < 2 ? items : direction < 0 ? [...items.slice(1), items[0]] : [items[items.length - 1], ...items.slice(0, -1)]);
  };
  const dismiss = (id: MiniAppId, direction: number) => {
    if (dismissTimer.current) return;
    suppressClickUntil.current = Date.now() + 700;
    setMotion({ id, x: direction * 650, y: -30, exiting: true });
    dismissTimer.current = setTimeout(() => {
      setRecents((items) => items.filter((item) => item !== id));
      setMotion(null);
      dismissTimer.current = null;
    }, 340);
  };
  const finish = (event: React.PointerEvent<HTMLElement>, cancelled = false) => {
    event.stopPropagation();
    const start = gesture.current;
    if (!start || start.pointer !== event.pointerId) return;
    gesture.current = null;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const moved = start.moved || Math.hypot(dx, dy) > 10;
    if (cancelled || moved || performance.now() - start.time > 500) suppressClickUntil.current = Date.now() + 450;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!cancelled && Math.abs(dx) > Math.abs(dy) * 1.2) {
      const velocity = Math.abs(dx) / Math.max(1, performance.now() - start.time);
      if (Math.abs(dx) >= Math.max(96, start.width * .38) || (Math.abs(dx) >= 72 && velocity > .9)) {
        dismiss(start.id, Math.sign(dx));
        return;
      }
    }
    setMotion(null);
    if (!cancelled && moved && Math.max(Math.abs(dx), Math.abs(dy)) >= 28) cycle(Math.abs(dx) >= Math.abs(dy) ? dx : dy);
  };

  if(libraryOpen)return <RecentAppLibrary recents={recents} screens={screens} owner={owner} loading={loading} loadScreen={loadScreen} onOpen={onOpen} onClose={onClose} onBack={() => setLibraryOpen(false)} onDismiss={(id) => setRecents((items) => items.filter((item) => item!==id))} onClear={() => { if(dismissTimer.current)clearTimeout(dismissTimer.current);dismissTimer.current=null;gesture.current=null;setMotion(null);setRecents([]); }} />;

  return <div className="system-overlay switcher-overlay" role="dialog" aria-modal="true" aria-label="Hoạt động gần đây" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClickCapture={(e) => {
    if (Date.now() < suppressClickUntil.current && (e.target as HTMLElement).closest('.switcher-card')) { e.preventDefault(); e.stopPropagation(); }
  }}>
    <div className="switcher-wallpaper" />
    <header><span>HOẠT ĐỘNG GẦN ĐÂY</span><button onClick={onClose} aria-label="Đóng hoạt động gần đây"><X size={20} /></button></header>
    <div className="switcher-cards">
      {recents.map((id, index) => {
        const back = index >= stackShown;
        if ((back && index !== recents.length - 1) || !appById[id]) return null;
        const app = appById[id], saved = screens.get(id), snapshot = saved?.owner===owner?saved:undefined;
        const activeMotion = motion?.id === id ? motion : null;
        return <article key={id} className={`switcher-card switcher-${index}${back ? ' is-back' : ''}${activeMotion ? activeMotion.exiting ? ' is-exiting' : ' is-dragging' : ''}`} data-recent-theme={snapshot?.theme} aria-hidden={back || undefined} inert={back || undefined}
          style={activeMotion ? { transform: `translateX(calc(-50% + ${activeMotion.x}px)) translateY(${activeMotion.y}px) rotate(${activeMotion.x / 28}deg)`, opacity: activeMotion.exiting ? 0 : 1, zIndex: 10 } : undefined}
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (!e.isPrimary || e.button !== 0 || gesture.current || dismissTimer.current || (e.target as HTMLElement).closest('.switcher-dismiss')) return;
            // Own the complete gesture, including when the pointer leaves the card.
            gesture.current = { id, pointer: e.pointerId, x: e.clientX, y: e.clientY, time: performance.now(), width: e.currentTarget.offsetWidth, moved: false };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const start = gesture.current;
            if (!start || start.pointer !== e.pointerId || start.id !== id) return;
            const dx = e.clientX - start.x, dy = e.clientY - start.y;
            if (Math.hypot(dx, dy) > 10) start.moved = true;
            if (start.moved) {
              e.preventDefault(); e.stopPropagation();
              suppressClickUntil.current = Date.now() + 450;
              setMotion({ id, x: dx, y: dy * .22, exiting: false });
            }
          }}
          onPointerUp={(e) => finish(e)} onPointerCancel={(e) => finish(e, true)}
          onLostPointerCapture={(e) => {
            // Touch browsers can release implicit capture on a child button when
            // the card takes over. That bubbling event must not cancel the drag.
            if (e.target === e.currentTarget && gesture.current?.pointer === e.pointerId) finish(e, true);
          }}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('.switcher-dismiss')) return;
            // Capture can retarget a tap to the article; keyboard button clicks
            // bubble here too. Both use the same guard against opening on swipe.
            if (!gesture.current && !dismissTimer.current && Date.now() >= suppressClickUntil.current) onOpen(id);
          }}>
          <button className="switcher-open" aria-label={`Tiếp tục ${app.title}`}>
            <div className="switcher-card-head"><AppGlyph app={app} size="small" /><span>{app.title}</span></div>
            <RecentScreenPreview snapshot={snapshot} loading={loading} app={id} load={loadScreen} active={!back} onLoad={noteLoaded}/>
          </button>
          <button className="switcher-dismiss" aria-label={`Đóng thẻ ${app.title}`} onClick={() => dismiss(id, 1)}><X size={17} /></button>
        </article>;
      })}
      {recents.length === 0 && <div className="switcher-empty" role="status"><strong>Không còn hoạt động gần đây</strong><span>Đóng thẻ không xóa dữ liệu của bạn.</span><button onClick={onClose}>Về màn hình trước</button></div>}
    </div>
    {recents.length > 1 && <div className="switcher-controls"><button aria-label="Đưa thẻ phía sau lên trước" disabled={!!motion} onClick={() => cycle(1)}><ChevronLeft size={20} /></button><span aria-live="polite">{appById[recents[0]]?.shortTitle ?? 'Trang gần đây'} · {recents.length} thẻ</span><button aria-label="Đưa thẻ phía trước ra sau" disabled={!!motion} onClick={() => cycle(-1)}><ChevronRight size={20} /></button></div>}
    <p><button ref={libraryTrigger} type="button" className="recent-library-trigger" disabled={!!motion} onClick={() => { gesture.current=null;setLibraryOpen(true); }}>Xem tất cả các trang <ChevronRight size={14} aria-hidden="true" /></button></p>
  </div>;
}

const personalEntries: SavedEntry[] = [
  {id:LAUNDRY_EDITORIAL_SAVED_ID,title:DEFAULT_LAUNDRY_EDITORIAL.entry.label,note:"Tra hướng dẫn theo tình trạng của máy giặt",kind:"Hướng dẫn",Icon:BookOpen,tone:"lilac"},
  ...incidents.map(guide => ({ id: `guide:${guide.id}`, title: guide.title, note: guide.first, kind: "Hướng dẫn" as const, Icon: guide.Icon, tone: guide.tone })),
];

export default function AppRoot({ accountEntry = false }: { accountEntry?: boolean }) { return <AccountProvider initialOpen={accountEntry}><MusicProvider><LifeWorkspaceProvider><ExploreDraftProvider><HomePage /></ExploreDraftProvider></LifeWorkspaceProvider></MusicProvider></AccountProvider>; }

/** Bản đã báo "Có gì mới" trên máy này (không vào tài khoản). */
const RELEASE_SEEN_KEY = "ttl-release-seen-v1";
function HomePage() {
  const account = useAccount();
  const life = useLife();
  const exploreGuides=useCmsExploreGuides(),listedExploreGuides=useMemo(()=>exploreGuides.filter(cmsListed),[exploreGuides]);
  const music = useMusic();
  const [guideSelection, setGuideSelection] = useState<string | null>(null);
  const [taskLaunch,setTaskLaunch]=useState<{id:string;nonce:number}|null>(null);
  const [planTemplateLaunch,setPlanTemplateLaunch]=useState<{id?:string;nonce:number}|null>(null);
  const [recipeFilterLaunch,setRecipeFilterLaunch]=useState<{filter:'all'|'pantry';collection?:'morning'|'noheat';nonce:number}|null>(null);
  const [reminderLaunch,setReminderLaunch]=useState<{id:string;nonce:number}|null>(null);
  const [packingLaunch,setPackingLaunch]=useState<{id:string;nonce:number}|null>(null);
  const [paymentLaunch,setPaymentLaunch]=useState<{id:string;nonce:number}|null>(null);
  const [housingLaunch,setHousingLaunch]=useState<(HousingTarget&{nonce:number})|null>(null);
  const [movingRoomLaunch,setMovingRoomLaunch]=useState<{id:string;nonce:number}|null>(null);
  const [packingTripLaunch,setPackingTripLaunch]=useState<{id:string;nonce:number}|null>(null);
  const [reminderDraftLaunch,setReminderDraftLaunch]=useState<(ReminderHandoffDraft&{nonce:number})|null>(null);
  const [mealLaunch,setMealLaunch]=useState<{kind:'meal'|'pantry'|'recipe'|'portion';id:string;slot?:'sang'|'trua'|'toi'|'phu';nonce:number}|null>(null);
  const [buyingLaunch,setBuyingLaunch]=useState<BuyingLaunch|null>(null);
  const [shoppingItemLaunch,setShoppingItemLaunch]=useState<{id:string;nonce:number}|null>(null);
  const [movingCostLaunch,setMovingCostLaunch]=useState<{id:string;nonce:number}|null>(null);
  const [petHubLaunch,setPetHubLaunch]=useState<{petId:string;view?:string;nonce:number}|null>(null);
  const [profileModelGuideLaunch,setProfileModelGuideLaunch]=useState<ProfileModelGuideLaunch|null>(null);
  const [laundryCleaning,setLaundryCleaning]=useState<{runId:string;region:string}|null>(null);
  const [laundryRunLaunch,setLaundryRunLaunch]=useState<{id:string;nonce:number}|null>(null);
  const openLaundryRunRef=useRef<string|null>(null);
  const registerOpenLaundryRun=useCallback((id:string|null)=>{openLaundryRunRef.current=id;},[]);
  const [laundryToolLaunch,setLaundryToolLaunch]=useState<{tool:'plan'|'dose'|'dry'|'rescue';nonce:number}|null>(null);
  const [movingBoxLaunch,setMovingBoxLaunch]=useState<{id:string;nonce:number}|null>(null);
  const [wardrobeScope,setWardrobeScope]=useState<{app:'homecare'|'moving';id:string;owner:string}|null>(null);
  const [wardrobeLaunch,setWardrobeLaunch]=useState<WardrobeLaunch|null>(null);
  const [laundryWardrobeLaunch,setLaundryWardrobeLaunch]=useState<WardrobeLaunch|null>(null);
  const [laundryReceiptLaunch,setLaundryReceiptLaunch]=useState<{id:string;nonce:number}|null>(null);
  const [paperLaunch,setPaperLaunch]=useState<{kind:'paper'|'dossier'|'form'|'draft';id:string;roomId?:string;nonce:number}|null>(null);
  useEffect(()=>{setTaskLaunch(null);setPlanTemplateLaunch(null);setRecipeFilterLaunch(null);setReminderLaunch(null);setPackingLaunch(null);setPaymentLaunch(null);setMovingRoomLaunch(null);setHousingLaunch(null);setPackingTripLaunch(null);setReminderDraftLaunch(null);setMealLaunch(null);setBuyingLaunch(null);setShoppingItemLaunch(null);setMovingCostLaunch(null);setPaperLaunch(null);setLaundryReceiptLaunch(null);setLaundryRunLaunch(null);openLaundryRunRef.current=null;setWardrobeLaunch(null);setLaundryWardrobeLaunch(null);setWardrobeScope(null);setMovingBoxLaunch(null);setLaundryToolLaunch(null);setLaundryCleaning(null);setProfileModelGuideLaunch(null);setPetHubLaunch(null);setHouseTaskLaunch(null);setChecklistLaunch(null);},[account.session.account?.id]);
  const [checklistLaunch,setChecklistLaunch]=useState<ChecklistLaunch|null>(null);
  const [exploreLaunch,setExploreLaunch]=useState<ExploreLaunch|null>(null);
  const launchSequence=useRef(0);
  const [financeView,setFinanceView]=useState("home");
  const [papersView,setPapersView]=useState("home");
  const [healthView,setHealthView]=useState<HealthView>("home");
  const [movingView,setMovingView]=useState("rooms");
  const [writingSeed, setWritingSeed] = useState<WritingSeed>();
  const [noteLaunch,setNoteLaunch]=useState<{title:string;body:string;nonce:number;owner:string;source?:string}|null>(null);
  const [homeCardTool,setHomeCardTool]=useState<{kind:HomeCardTool;owner:string}|null>(null);
  const [houseTaskLaunch,setHouseTaskLaunch]=useState<(HouseTaskTarget&{nonce:number})|null>(null);
  const [homeSeed, setHomeSeed] = useState<{id:number;zone:string}>();
  const [taskProposal, setTaskProposal] = useState<{id:string;titles:string[];source:string;wallet?:boolean}|null>(null);
  const [taskReceipt, setTaskReceipt] = useState<string[]>([]);
  const appliedProposal = useRef<string | null>(null);
  const proposeTasks = (titles:string[], source:string, wallet=false) => setTaskProposal({id:createRecordId(),titles:titles.slice(0,7).map(t=>t.slice(0,500)),source,wallet});
  const TaskPanel = taskProposal?.wallet ? WalletTaskPanel : LifeTaskPreview;
  const screenLock = useScreenLock(account.isMember ? `member:${account.session.account?.id}` : "guest");
  const isLocked = screenLock.locked;
  const storageLabel = account.isMember ? "Trong tài khoản của bạn" : "Trên trình duyệt này";
  const [now, setNow] = useState(() => new Date("2026-08-20T00:00:00.000Z"));
  const [clockReady, setClockReady] = useState(false);
  const navigationOwner = account.session.account?.id || 'guest';
  const incidentSessionRef=useRef(createIncidentSession(navigationOwner));
  if(incidentSessionRef.current.owner!==navigationOwner)incidentSessionRef.current=createIncidentSession(navigationOwner);
  const [incidentGuideLaunch,setIncidentGuideLaunch]=useState<IncidentGuideLaunch|null>(null);
  useEffect(()=>{setIncidentGuideLaunch(null);},[navigationOwner]);
  const [navigation, setNavigation] = useState<AppNavigation<MiniAppId>>(() => createAppNavigation(navigationOwner));
  const navigationRef = useRef(navigation);
  const navigationOwnerRef = useRef(navigationOwner);
  navigationOwnerRef.current = navigationOwner;
  const activeApp = navigation.owner === navigationOwner ? navigation.current.app : null;
  const miniAppScrollRef = useRef<HTMLDivElement>(null);
  const captureClothingView=useRef<CaptureClothingView|null>(null);
  const registerClothingView=useCallback((capture:CaptureClothingView|null)=>{captureClothingView.current=capture;},[]);
  useProfileModelGuide(profileModelGuideLaunch,activeApp,account.session.account?.id||'guest',miniAppScrollRef,()=>setProfileModelGuideLaunch(null));
  const miniAppScreenRef = useRef<HTMLElement>(null);
  const recentScreenCache = useRef(createRecentScreenCache(navigationOwner));
  const recentScreenRetained = useRef<{owner:string;ids:Set<string>}>({owner:navigationOwner,ids:new Set()});
  if(recentScreenCache.current.owner!==navigationOwner)recentScreenCache.current=createRecentScreenCache(navigationOwner);
  const rememberCurrentScreen = useCallback(()=>{
    const current=navigationRef.current;
    if(current.owner===navigationOwner&&navigationOwnerRef.current===navigationOwner&&current.current.app&&recentScreenRetained.current.owner===navigationOwner&&recentScreenRetained.current.ids.has(current.current.app)){
      const snapshot=rememberRecentScreen(recentScreenCache.current,navigationOwner,current.current.app,miniAppScreenRef.current);
      if(snapshot)void persistRecentScreen(snapshot);
    }
  },[navigationOwner]);
  const incidentReturnFocus = useRef<string|null>(null);
  const appBackRef = useRef<(() => void) | null>(null);
  const commitNavigation = useCallback((next: AppNavigation<MiniAppId>) => {
    if(next.owner===navigationRef.current.owner&&next.current.app!==navigationRef.current.current.app)rememberCurrentScreen();
    navigationRef.current = next;
    setNavigation(next);
  }, [rememberCurrentScreen]);
  useEffect(() => {
    if (navigationRef.current.owner !== navigationOwner) {incidentReturnFocus.current=null;commitNavigation(createAppNavigation(navigationOwner));}
  }, [navigationOwner, commitNavigation]);
  useEffect(() => {
    if (!activeApp || navigation.owner !== navigationOwner) return;
    const frame = window.requestAnimationFrame(() => {
      if (navigationRef.current === navigation && navigationOwnerRef.current === navigationOwner && miniAppScrollRef.current) {
        miniAppScrollRef.current.scrollTop = navigation.current.scrollTop;
        if(activeApp==='incident'&&readIncidentScreen(navigation.current.view).kind==='list'&&incidentReturnFocus.current){
          miniAppScrollRef.current.querySelector<HTMLButtonElement>(`button[data-incident-id="${incidentReturnFocus.current}"]`)?.focus({preventScroll:true});
        }
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [navigation, navigationOwner, activeApp]);
  const taskBack = useRef<(() => void) | null>(null);
  const taskHubSession = useRef<{owner:string;value:HubSession}|null>(null);
  const [taskCanGoBack, setTaskCanGoBack] = useState(false);
  const [taskSourceFocused, setTaskSourceFocused] = useState(false);
  const registerTaskBack = useCallback((back: (() => void) | null, sourceFocused = false) => { taskBack.current = back; setTaskCanGoBack(!!back); setTaskSourceFocused(!!back&&sourceFocused); }, []);
  const profileBack = useRef<(() => void) | null>(null);
  const collectionSession = useRef<{owner:string;value:CollectionSession}|null>(null);
  const profileTabSession=useRef<{owner:string;tab:ProfileTab}|null>(null);
  const [collectionRecord,setCollectionRecord]=useState<{owner:string;source:CollectionSource}|null>(null);
  const [profileCanGoBack, setProfileCanGoBack] = useState(false);
  const [profileBackDisabled, setProfileBackDisabled] = useState(false);
  const registerProfileBack = useCallback((back: (() => void) | null, disabled = false) => {
    profileBack.current = back;
    setProfileCanGoBack(Boolean(back));
    setProfileBackDisabled(disabled);
  }, []);
  const petExitGuard=useRef<PetExitGuard|null>(null);
  const registerPetExitGuard=useCallback((guard:PetExitGuard|null)=>{petExitGuard.current=guard;},[]);
  const healthExitGuard = useRef<HealthExitGuard | null>(null);
  const transportExitGuard = useRef<TransportExitGuard | null>(null);
  const moodExitGuard = useRef<MoodExitGuard | null>(null);
  const laundryWardrobeExitGuard=useRef<ClothingExitGuard|null>(null);
  const registerLaundryWardrobeExitGuard=useCallback((guard:ClothingExitGuard|null)=>{laundryWardrobeExitGuard.current=guard;},[]);
  const clothingExitGuard = useRef<ClothingExitGuard | null>(null);
  const houseExitGuard = useRef<HouseExitGuard | null>(null);
  // Thẻ Đọc, Xem, Nghe đang mở ở trang 2 của Màn hình chính: nút quay lại và phím Esc đóng thẻ trước.
  const homeWidgetClose=useRef<(()=>void)|null>(null);
  const registerHomeWidget=useCallback((close:(()=>void)|null)=>{homeWidgetClose.current=close;},[]);
  const houseBack=useRef<(()=>void)|null>(null);
  const [houseCanGoBack,setHouseCanGoBack]=useState(false);
  const registerHouseBack=useCallback((back:(()=>void)|null)=>{houseBack.current=back;setHouseCanGoBack(!!back);},[]);
  const fixesBack=useRef<(()=>void)|null>(null);
  const [fixesCanGoBack,setFixesCanGoBack]=useState(false);
  const registerFixesBack=useCallback((back:(()=>void)|null)=>{fixesBack.current=back;setFixesCanGoBack(!!back);},[]);
  const libraryBack=useRef<(()=>void)|null>(null);
  const [libraryCanGoBack,setLibraryCanGoBack]=useState(false);
  // Bài mở từ một túi ở Bảng tin thì nút này về lại túi đó, nên tên nút do Khám phá đưa lên.
  const [libraryBackLabel,setLibraryBackLabel]=useState('Trở về Thư viện');
  const registerLibraryBack=useCallback((back:(()=>void)|null,label='Trở về Thư viện')=>{libraryBack.current=back;setLibraryCanGoBack(!!back);setLibraryBackLabel(label);},[]);
  const [houseView,setHouseView]=useState<HouseView>("home");
  const [houseLive,setHouseLive]=useState<HouseLive>(null);
  const registerHouseExitGuard=useCallback((guard:HouseExitGuard|null)=>{houseExitGuard.current=guard;},[]);
  const updateHouseLive=useCallback((live:HouseLive)=>setHouseLive(live),[]);
  const [clothingView,setClothingView]=useState<ClothingView>("home");
  const [clothingLive,setClothingLive]=useState<ClothingLive>(null);
  const registerClothingExitGuard=useCallback((guard:ClothingExitGuard|null)=>{clothingExitGuard.current=guard;},[]);
  // Mặc gì giữ đường đi của riêng nó. `deep` là còn trang nằm bên dưới, khi đó nút trở về gỡ trang đó trước rồi mới tính chuyện rời ứng dụng.
  const clothingBack=useRef<(()=>void)|null>(null),[clothingBackTo,setClothingBackTo]=useState<'root'|'page'|'section'>('root'),[clothingAsked,setClothingAsked]=useState(0);
  const registerClothingBack=useCallback((back:(()=>void)|null,deep=false)=>{clothingBack.current=back;setClothingBackTo(back?deep?'page':'section':'root');},[]);
  // Hôm nay, Nhật ký, Lịch: Sổ ghi, mục tiêu tháng, nhìn lại là trang con, nút trở về đưa về đúng thẻ vừa mở chúng.
  const dayBack=useRef<(()=>void)|null>(null),[dayCanGoBack,setDayCanGoBack]=useState(false);
  const registerDayBack=useCallback((back:(()=>void)|null)=>{dayBack.current=back;setDayCanGoBack(!!back);},[]);
  const updateClothingLive=useCallback((live:ClothingLive)=>setClothingLive(live),[]);
  const [moodView,setMoodView]=useState<MoodView>("home");
  const [moodLive,setMoodLive]=useState<MoodLive>(null);
  const registerMoodExitGuard=useCallback((guard:MoodExitGuard|null)=>{moodExitGuard.current=guard;},[]);
  const updateMoodLive=useCallback((live:MoodLive)=>setMoodLive(live),[]);
  const [transportView,setTransportView]=useState<TransportView>("home");
  const registerTransportExitGuard = useCallback((guard: TransportExitGuard | null) => { transportExitGuard.current = guard; }, []);
  const registerHealthExitGuard = useCallback((guard: HealthExitGuard | null) => { healthExitGuard.current = guard; }, []);
  const requestHealthExit = useCallback((leave: () => void) => { if(laundryWardrobeExitGuard.current)laundryWardrobeExitGuard.current(leave); else if(petExitGuard.current)petExitGuard.current(leave); else if (healthExitGuard.current) healthExitGuard.current(leave); else if (transportExitGuard.current) transportExitGuard.current(leave); else if(moodExitGuard.current)moodExitGuard.current(leave); else if(clothingExitGuard.current)clothingExitGuard.current(leave); else if(houseExitGuard.current)houseExitGuard.current(leave); else leave(); }, []);
  const [mealView, setMealView] = useState<MealView>("home");
  const [overlay, setOverlay] = useState<OverlayId>(null);
  const [pendingLockNotificationId, setPendingLockNotificationId] = useState<string | null>(null);
  const [islandOpen, setIslandOpen] = useState(false);
  const focusCollapseRef = useRef<(() => boolean) | null>(null);
  const [liveActivityIndex, setLiveActivityIndex] = useState(0);
  const [libraryQuery, setLibraryQuery] = useState("");
  const libraryScrollMemory = useRef({owner:navigationOwner, value:createLibraryScrollMemory()});
  if (libraryScrollMemory.current.owner !== navigationOwner) {
    libraryScrollMemory.current = {owner:navigationOwner, value:createLibraryScrollMemory()};
  }
  const [quickActionApp, setQuickActionApp] = useState<MiniAppId | null>(null);
  const [launcherView,setLauncherView]=useState<(QuickViewLaunch&{app:MiniAppId;owner:string})|null>(null);
  const [quickFavorites, setQuickFavorites] = useState<MiniAppId[]>(DEFAULT_QUICK_FAVORITES);
  const [notificationRead, setNotificationRead] = useState<string[]>([]);
  const [notificationDismissed, setNotificationDismissed] = useState<string[]>([]);
  // Mốc tới hạn từ bộ "Cần để ý" (null khi các kho còn đang mở).
  const [noticeAlerts, setNoticeAlerts] = useState<QuickAlert[] | null>(null);
  // Cài đặt thông báo (mức, từng loại, màn khoá, chấm chuông), thẻ đang hoãn, trang cài đặt đang mở, bảng nhắc lại, báo đã đóng ở Dynamic Island.
  const [noticePrefs, setNoticePrefs] = useState(() => noticeSettings(null));
  const [noticeSnoozes, setNoticeSnoozes] = useState<string[]>([]);
  const [noticeSettingsOpen, setNoticeSettingsOpen] = useState(false);
  const [snoozeMenuFor, setSnoozeMenuFor] = useState<string | null>(null);
  const [islandClosed, setIslandClosed] = useState<string[]>([]);
  const [widgetIndex, setWidgetIndex] = useState(0);
  const [activeWidgets, setActiveWidgets] = useState<WidgetId[]>(defaultHomeWidgets);
  const [homeEditing, setHomeEditing] = useState(false);
  const [homeApps, setHomeApps] = useState<string[]>(DEFAULT_HOME_APPS);
  const [homeWallpaper,setHomeWallpaper] = useState<HomeWallpaperState>(DEFAULT_HOME_WALLPAPER);
  const [homeAppsOpen, setHomeAppsOpen] = useState(false);
  // Tab mở đầu của phần sắp xếp Màn hình chính (mở từ Cài đặt có thể vào thẳng Hình nền).
  const [homeAppsTab, setHomeAppsTab] = useState<"apps" | "wallpaper">("apps");
  const [homePage, setHomePage] = useState(0);
  const [assistantMusicLaunch,setAssistantMusicLaunch]=useState(0);
  const incidentScreen = readIncidentScreen(activeApp === 'incident' ? navigation.current.view : undefined);
  const exploreCanGoBack = !!guideSelection;
  const activeView = activeApp === 'incident' ? navigation.current.view || 'home' : activeApp === 'meal' ? mealView : activeApp === 'money' ? financeView : activeApp === 'documents' ? papersView : activeApp === 'moving' ? movingView : activeApp === 'health' ? healthView : activeApp === 'transport' ? transportView : activeApp === 'mood' ? moodView : activeApp === 'clothing' ? clothingView : activeApp === 'homecare' ? houseView : (activeApp === 'tasks' && taskCanGoBack) || (activeApp === 'profile' && profileCanGoBack) || (activeApp === 'explore' && (exploreCanGoBack || libraryCanGoBack)) ? 'detail' : 'home';
  const commitActiveApp = useCallback((id: MiniAppId | null, entryView = 'home', checklist?:ChecklistLocation) => {
    if (navigationOwnerRef.current !== navigationOwner) return;
    const state = navigationRef.current.owner === navigationOwner ? navigationRef.current : createAppNavigation<MiniAppId>(navigationOwner, homePage);
    if (!id) { commitNavigation(exitAppNavigation(state, homePage)); return; }
    if(id==='incident'&&state.current.app===id&&entryView==='home'&&readIncidentScreen(state.current.view).kind==='detail'){commitNavigation(incidentCatalogueNavigation(state,id));return;}
    const source: AppRoute<MiniAppId> = { app: activeApp, homePage, view: activeView, scrollTop: miniAppScrollRef.current?.scrollTop || 0, ...(activeApp==='laundry'&&openLaundryRunRef.current?{laundryRunId:openLaundryRunRef.current}:{}), ...(activeApp==='clothing'?{clothing:captureClothingView.current?.()||undefined}:{}), ...(activeApp==='checklist'?{checklist:checklist||{view:'list' as const}}:{}), ...(!activeApp&&homePage===1?{discover:true}:{}) };
    commitNavigation(openAppNavigation(state, source, { app: id, homePage, view: entryView, entryView, scrollTop: 0 }));
  }, [activeApp, activeView, homePage, navigationOwner, commitNavigation]);
  const setActiveApp = useCallback((id: MiniAppId | null) => { if (id === 'health' && !petExitGuard.current && !transportExitGuard.current && !moodExitGuard.current && !clothingExitGuard.current && !houseExitGuard.current) commitActiveApp(id); else requestHealthExit(() => commitActiveApp(id)); }, [requestHealthExit, commitActiveApp]);
  const [widgetGalleryOpen, setWidgetGalleryOpen] = useState(false);
  const [dayMode, setDayMode] = useState<DayMode>("Ổn");
  const [completed, setCompleted] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [taskSheet, setTaskSheet] = useState<Task | null>(null);
  const [helpOpen,setHelpOpen]=useState(false);
  const [incidentSearchOpen,setIncidentSearchOpen]=useState(false);
  const [incidentFilter, setIncidentFilter] = useState<"Tất cả" | IncidentCategory>("Tất cả");
  const [incidentTicketFilter,setIncidentTicketFilter]=useState<{owner:string;value:IncidentTicketFilter}>({owner:navigationOwner,value:'all'});
  const [incidentTickets, setIncidentTickets] = useState<Record<string, IncidentTicket>>({});
  const incidentTicketsRef=useRef(incidentTickets);incidentTicketsRef.current=incidentTickets;
  const [calendarChecks, setCalendarChecks] = useState<string[]>([]);
  const [customReminders, setCustomReminders] = useState<string[]>([]);
  const [calendarDraft, setCalendarDraft] = useState("");
  const [selectedCalendarOffset, setSelectedCalendarOffset] = useState(0);
  const [toast, setToast] = useState("");
  // Ví: vừa lưu, sửa hay xoá xong thì lời báo hiện chữ to hơn, kèm nút Hoàn tác nếu có, đang ở đâu trong trang cũng thấy.
  const [moneyNote, setMoneyNote] = useState<{ text: string; run?: () => void; at: number } | null>(null);
  const moneySaid = useRef("");
  // Đưa chữ trống là cất lời báo của Ví; lời báo của phần khác đang hiện thì để yên.
  const notifyMoney = useCallback((text: string, run?: () => void) => { const said = moneySaid.current; moneySaid.current = text; setMoneyNote(text ? { text, run, at: performance.now() } : null); setToast(now => text || (now === said ? "" : now)); }, [setToast]);
  // Mở một bảng khác của Ví thì cất lời báo của việc trước, để không nằm đè lên bảng; lời báo vừa hiện cùng lúc với bảng thì giữ.
  useEffect(() => {
    if (!moneyNote) return;
    const clear = () => { if (performance.now() - moneyNote.at > 600) { setMoneyNote(null); setToast(now => now === moneyNote.text ? "" : now); } };
    window.addEventListener("ttl-ticket-open", clear);
    return () => window.removeEventListener("ttl-ticket-open", clear);
  }, [moneyNote]);
  // Lời báo một lần sau mỗi bản cập nhật; nút trên lời báo mở trang Về Tôi Tự Lập (Có gì mới).
  const [releaseToast, setReleaseToast] = useState("");
  // Hoàn tác trong dòng báo của Thông báo: danh sách đã xem trước đó và mốc "Đã xem" cũ của các lời nhắc.
  const [noticeUndo, setNoticeUndo] = useState<{ text: string; read: string[]; acks: [string, string][]; task?: TaskUndo | null; snoozes?: string[] } | null>(null);
  const [energy, setEnergy] = useState(68);
  const [searchQuery, setSearchQuery] = useState("");
  const [recents, setRecents] = useState<MiniAppId[]>(["today", "coach", "incident"]);
  recentScreenRetained.current={owner:navigationOwner,ids:new Set(recents)};
  // Ảnh các trang gần đây không còn dựng lại hết lúc mở ứng dụng: mỗi thẻ chỉ đọc ảnh của nó khi sắp hiện.
  const loadRecentScreen=useCallback<LoadRecentScreen>((app)=>{
    const cache=recentScreenCache.current;
    return loadStoredRecentScreen(cache,app,()=>recentScreenRetained.current.owner===cache.owner?recentScreenRetained.current.ids:new Set<string>(),document);
  },[]);
  useEffect(()=>{
    const retained=new Set<string>(recents);for(const app of recentScreenCache.current.screens.keys())if(!retained.has(app))recentScreenCache.current.screens.delete(app);
    // Initial defaults must never prune saved screens before account data has hydrated.
    if(hydrated)void recentScreenStore.retain(navigationOwner,retained).catch(()=>{});
  },[recents,navigationOwner,hydrated]);
  const openRecentApps=()=>{rememberCurrentScreen();setOverlay('switcher');};
  const focusController=useFocusSession(navigationOwner,hydrated&&life.ready,isLocked||!!screenLock.flow);
  const focusSeconds=focusController.seconds,focusRunning=focusController.running,focusSound=focusController.record.sound;
  const focusSession = focusController.record.session;
  const focusIslandSession: FocusIslandSession | null =
    focusController.ready && focusSession?.mode === "focus" && focusSeconds > 0
      && (focusSession.state === "running" || focusSession.state === "paused")
      ? { id: focusSession.id, objective: focusSession.objective, duration: focusSession.duration, seconds: focusSeconds, state: focusSession.state, hasTask: !!focusSession.source?.taskId }
      : focusController.ready && asksAfter(focusSession, now.getTime())
        ? { id: focusSession.id, objective: focusSession.objective, duration: focusSession.duration, seconds: 0, state: "asking", clockChanged: focusSession.state === "review" }
        : null;
  const focusIslandSessionId = focusIslandSession?.id;
  useEffect(() => {
    if (!focusIslandSessionId) return;
    setLiveActivityIndex(0);
    setIslandOpen(false);
  }, [focusIslandSessionId]);
  const focusAsking = focusIslandSession?.state === "asking";
  /** Việc đang có giờ, để đồng hồ mở đúng việc đó. */
  const focusTaskId = focusIslandSession || focusSession?.state === "ready" ? focusSession?.source?.taskId : undefined;
  const focusAskClosedRef = useRef<string | null>(null);
  useEffect(() => { if (focusAsking) setLiveActivityIndex(0); }, [focusAsking]);
  const [focusAudioActive,setFocusAudioActive]=useState(false);
  const [deskPaperGroup,setDeskPaperGroup]=useState<{group:string;nonce:number}|null>(null);
  useEffect(()=>{setDeskPaperGroup(null);},[navigationOwner]);
  const [legacyLaundrySeconds, setLaundrySeconds] = useState(35 * 60);
  const [legacyLaundryRunning, setLaundryRunning] = useState(false);
  const [legacyLaundryDurationMinutes,setLaundryDurationMinutes]=useState(35);
  const flowTimer=life.ready&&!life.conflicts.clothing&&!life.recovery?.clothing?laundryTimerRun(life.values.clothing):null;
  const [laundryNow,setLaundryNow]=useState(Date.now());
  const laundrySeconds=flowTimer?laundryRunSeconds(flowTimer,laundryNow):legacyLaundrySeconds;
  const laundryRunning=flowTimer?laundryNow<flowTimer.timing.expectedEndAt:legacyLaundryRunning;
  const laundryDurationMinutes=flowTimer?flowTimer.timing.durationMinutes:legacyLaundryDurationMinutes;
  useEffect(()=>{setLaundryRunning(false);},[navigationOwner]);
  useEffect(()=>{if(!flowTimer)return;const tick=()=>setLaundryNow(Date.now());tick();const t=window.setInterval(tick,1000);document.addEventListener('visibilitychange',tick);window.addEventListener('focus',tick);return()=>{window.clearInterval(t);document.removeEventListener('visibilitychange',tick);window.removeEventListener('focus',tick);};},[flowTimer?.id,flowTimer?.timing.expectedEndAt,navigationOwner]);
  const [appearanceMode, setAppearanceMode] = useState<AppearanceMode>("light");
  const [systemPrefersDark, setSystemPrefersDark] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const isDarkAppearance = appearanceMode === "dark" || (appearanceMode === "auto" && systemPrefersDark);
  const [libraryFilter, setLibraryFilter] = useState<LibraryCategory>("Tất cả");
  const [moneyAvailable, setMoneyAvailable] = useState("");
  const [daysLeft, setDaysLeft] = useState("");
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [laundryType, setLaundryType] = useState("Áo màu");
  const [homecareZone, setHomecareZone] = useState<HomecareZone>("Bàn");
  const [homecareChecks, setHomecareChecks] = useState<Record<HomecareZone, string[]>>({ "Bàn": [], "Giường": [], "Bếp": [], "Lối đi": [] });
  const [messageType, setMessageType] = useState("roommate");
  const [messageDraft, setMessageDraft] = useState("");
  const [documentContext, setDocumentContext] = useState<DocumentContext>("Làm thủ tục");
  const [documentChecks, setDocumentChecks] = useState<Record<DocumentContext, string[]>>(defaultDocumentChecks);
  const [packMode, setPackMode] = useState<PackMode>("Sáng mai");
  const [packChecks, setPackChecks] = useState<Record<PackMode, string[]>>({ "Sáng mai": [], "Công tác": [], "Du lịch": [] });
  const [packLightOnly, setPackLightOnly] = useState(false);
  const [buyName, setBuyName] = useState("");
  const [buyPrice, setBuyPrice] = useState("");
  const [buyNeed, setBuyNeed] = useState<BuyNeed>("Cần sớm");
  const [buyWaited, setBuyWaited] = useState(false);
  const [roommateAgreements, setRoommateAgreements] = useState<string[]>([]);
  // K2: trạng thái của Trợ lý nằm ở app/coach-controller.tsx.
  const coachState=useCoachState(navigationOwner,navigationOwnerRef);
  // K4: giao diện Trợ lý tải riêng (app/coach-ui-loader.tsx); trước khi tải xong, các phần này chưa hiện.
  const coachUi=useCoachUi(activeApp==="coach");const CoachUi=coachUi.ui;
  usePrefetchAppScreens();
  // Đợt 3: Xem nhanh cũng tải riêng; tải sẵn lúc máy rảnh, và bắt đầu tải ngay khi chạm nút tia sét.
  usePrefetchQuickView();
  const {coachHistory,setCoachHistory,coachHistoryOpen,setCoachHistoryOpen,coachMode,setCoachMode,activeQuickId,setActiveQuickId,coachWorkspaceReset,coachToolbarHost,setCoachToolbarHost,coachBarHidden,setCoachBarHidden,coachBarRef,coachSpeakingId,coachContextHost,setCoachContextHost,coachSuggestHost,setCoachSuggestHost,coachReveal,setCoachReveal,coachFloatHost,setCoachFloatHost,coachQuote,setCoachQuote,coachAllowNote,coachStartHost,setCoachStartHost,isListening,setIsListening,coachPrivate,coachMoreOpen,setCoachMoreOpen,coachSheet,setCoachSheet,coachTourOn,setCoachTourOn,coachNoticePrefs,setCoachNoticePrefs,coachVoice,setCoachVoice,coachNewsSeen,setCoachNewsSeen,coachDataRequest,coachSendLatestRef,coachSelectLatestRef,coachAttached,setCoachAttached,coachQuick,setCoachQuick,coachMessages,coachInput,coachHistoryItems,setCoachInput,coachInputRef,coachScrollRef,coachShouldScrollRef,coachNextMessageIdRef,coachHistoryStoredRef,coachSessionRef,rememberCoachView,requestCoachMessageScroll,speechRecognitionRef,cancelCoachDictation}=coachState;
  const [personalView, setPersonalView] = useState<PersonalView>("menu");
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(()=>{const params=new URLSearchParams(window.location.search);if(params.get('action')==='delete-account'||params.get('return')==='delete'){setPersonalView('data-account');setMenuOpen(true);if(account.session.kind==='member'||account.session.kind==='unregistered')account.closeAccount();}},[account.session.kind]);
  const [personalOrigin,setPersonalOrigin]=useState<'menu'|'profile'>('menu');
  const profileUtilityReturn=useRef<{owner:string;scrollTop:number;focus:'saved'|'surveys'}|null>(null);
  const utilityFromProfile=(personalView==='saved'||personalView==='surveys')&&personalOrigin==='profile';
  // Các trang đã đi qua trong lượt mở Cài đặt, để nút quay lại trả về đúng trang trước (kể cả trang con lồng nhau).
  const [personalTrail,setPersonalTrail]=useState<PersonalView[]>([]);
  const personalBack:PersonalView=personalTrail.at(-1)??PERSONAL_PARENTS[personalView]??'menu';
  const openPersonalView=useCallback((next:PersonalView)=>{
    if(next===personalView)return;
    setPersonalTrail(trail=>next==='menu'?[]:[...trail,personalView].slice(-12));
    setPersonalView(next);
  },[personalView]);
  const closePersonalView=useCallback(()=>{
    if(personalView!=='menu'&&!utilityFromProfile){setPersonalTrail(trail=>trail.slice(0,-1));setPersonalView(personalBack);}
    else setMenuOpen(false);
  },[personalView,utilityFromProfile,personalBack]);
  useEffect(()=>{
    if(menuOpen||activeApp!=='profile')return;
    const spot=profileUtilityReturn.current;
    if(!spot)return;
    profileUtilityReturn.current=null;
    if(spot.owner!==navigationOwner)return;
    const frame=window.requestAnimationFrame(()=>{
      if(navigationOwnerRef.current!==spot.owner)return;
      const pane=miniAppScrollRef.current;
      pane?.scrollTo({top:spot.scrollTop,behavior:'instant'});
      pane?.querySelector<HTMLButtonElement>(spot.focus==='surveys'?'[data-profile-entry=surveys]':'.identity-saved-entry')?.focus({preventScroll:true});
    });
    return()=>window.cancelAnimationFrame(frame);
  },[menuOpen,activeApp,navigationOwner]);
  useEffect(()=>{
    const source=miniAppScreenRef.current;
    if(hydrated&&activeApp&&!isLocked&&!screenLock.flow&&!menuOpen&&!overlay&&source)return watchRecentScreen(source,rememberCurrentScreen);
  },[hydrated,activeApp,navigationOwner,isLocked,screenLock.flow,menuOpen,overlay,rememberCurrentScreen]);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [quickCaptures, setQuickCaptures] = useState<QuickCapture[]>([]);
  // Ghi chú ý tưởng (giấy vàng) thay cho bảng Ghi nhanh cũ: mọi nút Ghi nhanh trong app mở cùng một tờ giấy và cùng bản nháp.
  const [ideaOpen, setIdeaOpen] = useState(false), [ideaDraft, setIdeaDraft] = useState<PaperNote>(emptyPaperNote), [ideaSource, setIdeaSource] = useState("Tiện ích");
  const [profileEditorOpen, setProfileEditorOpen] = useState(false);
  const profileAppearance = account.appearance;
  const { avatar: profileAvatar, frame: profileFrame } = profileAppearance;
  const [actionProfile, setActionProfile] = useState<ActionProfile>({ focusArea: "Việc sinh hoạt", timeBudget: "10 phút", supportStyle: "Nhẹ và rõ", historyEnabled: true });
  const { savedIds, toggleSaved, ready:savedReady, error:savedError } = useSavedItems(personalEntries, setToast);
  const laundryEditorial=useLaundryEditorial(activeApp==="laundry").entry;
  const spotlightInput = useRef<HTMLInputElement>(null);
  const focusAudioRef = useRef<{ context: AudioContext; sources: AudioScheduledSourceNode[] } | null>(null);

  const stopFocusAudio = () => {
    const session = focusAudioRef.current;
    setFocusAudioActive(false);
    if (!session) return;
    session.sources.forEach((source) => {
      try { source.stop(); } catch { /* The source may already be stopped. */ }
    });
    void session.context.close();
    focusAudioRef.current = null;
  };

  const startFocusAudio = (sound: FocusSound, primed?:AudioContext|null) => {
    stopFocusAudio();
    if (sound === "Không âm thanh") return;
    try {
      const context = primed || new AudioContext();
      const sampleCount = context.sampleRate * 2;
      const buffer = context.createBuffer(1, sampleCount, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < sampleCount; index += 1) data[index] = Math.random() * 2 - 1;
      const noise = context.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = sound === "Mưa nhẹ" ? "lowpass" : "bandpass";
      filter.frequency.value = sound === "Mưa nhẹ" ? 1700 : 760;
      filter.Q.value = sound === "Mưa nhẹ" ? 0.35 : 0.8;
      const gain = context.createGain();
      gain.gain.value = sound === "Mưa nhẹ" ? 0.035 : 0.022;
      noise.connect(filter).connect(gain).connect(context.destination);
      const sources: AudioScheduledSourceNode[] = [noise];
      if (sound === "Quán nhỏ") {
        const hum = context.createOscillator();
        const humGain = context.createGain();
        hum.type = "sine";
        hum.frequency.value = 126;
        humGain.gain.value = 0.006;
        hum.connect(humGain).connect(context.destination);
        hum.start();
        sources.push(hum);
      }
      noise.start();
      focusAudioRef.current = { context, sources };
      setFocusAudioActive(context.state==='running');
      context.onstatechange=()=>{if(focusAudioRef.current?.context===context)setFocusAudioActive(context.state==='running');};
    } catch {
      if(primed)void primed.close();
      setToast("Thiết bị này chưa phát được âm thanh nền");
    }
  };

  useEffect(() => {
    const refreshClock = () => setNow(new Date());
    window.queueMicrotask(() => {
      refreshClock();
      setClockReady(true);
    });
    const timer = window.setInterval(refreshClock, 15_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let savedCompleted: string[] = [];
    let savedDocumentChecks = defaultDocumentChecks;
    let savedIncidentTickets: Record<string, IncidentTicket> = {};
    let savedWidgets: WidgetId[] = defaultHomeWidgets;
    const savedHomeApps = restoreHomeApps(appStorage.getItem(HOME_APPS_KEY), miniApps.map(app=>app.id));
    const savedHomeWallpaper = restoreHomeWallpaper(appStorage.getItem(HOME_WALLPAPER_KEY));
    let savedDayMode: DayMode = "Ổn";
    let savedCalendarChecks: string[] = [];
    let savedCustomReminders: string[] = [];
    let savedQuickFavorites: MiniAppId[] = DEFAULT_QUICK_FAVORITES;
    let savedNotificationRead: string[] = [];
    let savedNotificationDismissed: string[] = [];
    let savedNoticePrefs = noticeSettings(null);
    let savedNoticeSnoozes: string[] = [];
    let savedPackChecks: Record<PackMode, string[]> = { "Sáng mai": [], "Công tác": [], "Du lịch": [] };
    let savedRoommateAgreements: string[] = [];
    let savedQuickCaptures: QuickCapture[] = [];
    let savedActionProfile: ActionProfile = { focusArea: "Việc sinh hoạt", timeBudget: "10 phút", supportStyle: "Nhẹ và rõ", historyEnabled: true };
    let savedAppearance: AppearanceMode = "light";
    const onboardingSeen = appStorage.getItem(ONBOARDING_SEEN_KEY) === "1";
    try {
      const saved = appStorage.getItem("ttl-os-completed");
      if (saved) savedCompleted = JSON.parse(saved);
      const savedDocuments = appStorage.getItem("ttl-os-documents");
      if (savedDocuments) savedDocumentChecks = { ...defaultDocumentChecks, ...JSON.parse(savedDocuments) };
      const savedTickets = appStorage.getItem("ttl-os-incident-tickets");
      if (savedTickets) savedIncidentTickets = JSON.parse(savedTickets);
      const widgets = appStorage.getItem("ttl-os-widgets");
      const widgetLayoutVersion = appStorage.getItem("ttl-os-widgets-layout-version");
      savedWidgets = restoreHomeCards(widgets,widgetLayoutVersion);
      const mode = appStorage.getItem("ttl-os-day-mode");
      if (mode === "Mềm" || mode === "Ổn" || mode === "Bùng") savedDayMode = mode;
      const checks = appStorage.getItem("ttl-os-calendar-checks");
      if (checks) savedCalendarChecks = JSON.parse(checks);
      const reminders = appStorage.getItem("ttl-os-custom-reminders");
      if (reminders) savedCustomReminders = JSON.parse(reminders);
      const favorites = appStorage.getItem("ttl-os-quick-favorites");
      if (favorites) {
        const parsed = JSON.parse(favorites) as MiniAppId[];
        savedQuickFavorites = parsed.join(",") === OLD_DEFAULT_QUICK_FAVORITES ? DEFAULT_QUICK_FAVORITES : (liveAppIds(parsed) as MiniAppId[]).filter((id) => Boolean(appById[id])).slice(0, 4);
      }
      const readNotifications = appStorage.getItem("ttl-os-notification-read");
      if (readNotifications) savedNotificationRead = pruneNoticeRecords(JSON.parse(readNotifications), { today: vietnamNow().day });
      const dismissedNotifications = appStorage.getItem("ttl-os-notification-dismissed");
      if (dismissedNotifications) savedNotificationDismissed = pruneNoticeRecords(JSON.parse(dismissedNotifications), { today: vietnamNow().day });
      savedNoticePrefs = noticeSettings(appStorage.getItem(NOTICE_SETTINGS_KEY));
      const snoozedNotifications = appStorage.getItem(NOTICE_SNOOZE_KEY);
      if (snoozedNotifications) savedNoticeSnoozes = pruneSnoozes(JSON.parse(snoozedNotifications), Date.now());
      const savedPack = appStorage.getItem("ttl-os-pack-checks");
      if (savedPack) savedPackChecks = cleanPackChecks({ ...savedPackChecks, ...JSON.parse(savedPack) });
      const savedAgreements = appStorage.getItem("ttl-os-roommate-agreements");
      if (savedAgreements) savedRoommateAgreements = cleanAgreements(JSON.parse(savedAgreements), JSON.parse(appStorage.getItem("ttl-os-tool-state") || "{}")?.clean === 1);
      const captures = appStorage.getItem("ttl-os-quick-captures");
      if (captures) savedQuickCaptures = JSON.parse(captures);
      const profile = appStorage.getItem("ttl-os-action-profile");
      if (profile) savedActionProfile = { ...savedActionProfile, ...JSON.parse(profile) };
      const appearance = appStorage.getItem("ttl-os-appearance");
      if (appearance === "light" || appearance === "dark" || appearance === "auto") savedAppearance = appearance;
      else if (appearance === "system") savedAppearance = "auto";
    } catch {
      // Local preferences are optional.
    }
    window.queueMicrotask(() => {
      setCompleted(savedCompleted);
      setDocumentChecks(savedDocumentChecks);
      setIncidentTickets(savedIncidentTickets);
      setActiveWidgets(savedWidgets);
      setHomeApps(savedHomeApps);
      setHomeWallpaper(savedHomeWallpaper);
      setDayMode(savedDayMode);
      setCalendarChecks(savedCalendarChecks);
      setCustomReminders(savedCustomReminders);
      setQuickFavorites(savedQuickFavorites);
      setNotificationRead(savedNotificationRead);
      setNotificationDismissed(savedNotificationDismissed);
      setNoticePrefs(savedNoticePrefs);
      setNoticeSnoozes(savedNoticeSnoozes);
      setPackChecks(savedPackChecks);
      setRoommateAgreements(savedRoommateAgreements);
      setQuickCaptures(savedQuickCaptures);
      setActionProfile(savedActionProfile);
      setAppearanceMode(savedAppearance);
      let legacyCoachState:Record<string,unknown> = {};
      try {
        const tool = JSON.parse(appStorage.getItem("ttl-os-tool-state") || "{}");
        if(tool && typeof tool === "object") legacyCoachState=tool;
        const str = (key: string, setter: (v: string) => void, max = 3000) => { if (typeof tool[key] === "string") setter(tool[key].slice(0, max)); };
        const choice = <T extends string,>(key: string, values: T[], setter: (v: T) => void) => { if (values.includes(tool[key])) setter(tool[key]); };
        if (typeof tool.energy === "number") setEnergy(Math.min(100, Math.max(0, tool.energy)));
        if (Array.isArray(tool.recents)) setRecents((liveAppIds(tool.recents) as MiniAppId[]).filter((id: unknown) => typeof id === 'string' && Object.hasOwn(appById, id)));
        str("moneyAvailable", setMoneyAvailable, 20); str("daysLeft", setDaysLeft, 5);
        if (Array.isArray(tool.ingredients)) setIngredients(tool.ingredients.filter((v: unknown) => typeof v === "string").slice(0, 30));
        str("laundryType", setLaundryType, 60);
        choice("homecareZone", Object.keys(homecarePlans) as HomecareZone[], setHomecareZone);
        if (tool.homecareChecks && typeof tool.homecareChecks === "object") setHomecareChecks(current => Object.fromEntries(Object.keys(current).map(zone => [zone, Array.isArray(tool.homecareChecks[zone]) ? tool.homecareChecks[zone].filter((v: unknown) => typeof v === "string") : []])) as Record<HomecareZone, string[]>);
        choice("messageType", Object.keys(messagePresets), setMessageType); str("messageDraft", draft => setMessageDraft(isSampleMessage(draft) ? "" : draft));
        choice("documentContext", Object.keys(defaultDocumentChecks) as DocumentContext[], setDocumentContext);
        choice("packMode", Object.keys(packLists) as PackMode[], setPackMode);
        if (typeof tool.packLightOnly === "boolean") setPackLightOnly(tool.packLightOnly);
        str("buyName", setBuyName, 200); str("buyPrice", setBuyPrice, 20);
        choice("buyNeed", ["Cần ngay", "Cần sớm", "Muốn thôi"] as BuyNeed[], setBuyNeed);
        if (typeof tool.buyWaited === "boolean") setBuyWaited(tool.buyWaited);
        if (typeof tool.laundrySeconds === "number") setLaundrySeconds(Math.max(0, Math.min(14400, tool.laundrySeconds)));
        if (validLaundryMinutes(tool.laundryDurationMinutes)) setLaundryDurationMinutes(tool.laundryDurationMinutes);
      } catch { /* Keep useful defaults for an invalid legacy draft. */ }
      // Mở ứng dụng: Trợ lý luôn bắt đầu ở màn bắt đầu; cuộc trò chuyện cũ nằm trong Lịch sử.
      setCoachHistory(coachHistoryAtStart(restoreCoachHistory(appStorage.getItem(COACH_HISTORY_KEY),legacyCoachState,(appId:string)=>!!appById[liveAppId(appId) as MiniAppId])) as CoachHistoryRecord);
      // Cài đặt riêng của máy này cho menu “…” của Trợ lý (không vào tài khoản).
      try{setCoachNoticePrefs(coachNoticeSettings(localStorage.getItem(COACH_NOTICE_KEY)));setCoachVoice(coachVoiceSettings(localStorage.getItem(COACH_VOICE_KEY)) as CoachVoiceSettings);setCoachNewsSeen(localStorage.getItem(COACH_NEWS_KEY)||"");}catch{/* Trình duyệt chặn bộ nhớ: dùng mặc định. */}
      // Người bấm vào link của một món thì vào thẳng món đó; màn giới thiệu để dành cho lần mở app sau.
      if (!onboardingSeen) onboardedHere.current = true;
      setOnboardingOpen(!onboardingSeen && !openAsked() && window.location.pathname !== "/tai-khoan");
      setHydrated(true);
    });
  }, [setCoachHistory,setCoachNewsSeen,setCoachNoticePrefs,setCoachVoice]);

  // Máy khác cùng tài khoản vừa lưu thêm: nhận phần mới ngay khi app đang mở, vẫn giữ điều vừa làm trên máy này.
  useEffect(() => {
    if (!hydrated) return;
    return subscribeAppStorage((key, value, remote) => {
      if (!remote) return;
      const take = <T,>(set: (update: (current: T) => T) => void, empty: T) => set((current) => {
        const merged = mergeRecord(key, remote.before, JSON.stringify(current), value).value;
        return merged === null ? empty : JSON.parse(merged) as T;
      });
      if (key === "ttl-os-completed") take(setCompleted, []);
      else if (key === "ttl-os-documents") take(setDocumentChecks, defaultDocumentChecks);
      else if (key === "ttl-os-incident-tickets") take(setIncidentTickets, {});
      else if (key === "ttl-os-calendar-checks") take(setCalendarChecks, []);
      else if (key === "ttl-os-custom-reminders") take(setCustomReminders, []);
      else if (key === "ttl-os-notification-read") take(setNotificationRead, []);
      else if (key === "ttl-os-notification-dismissed") take(setNotificationDismissed, []);
      else if (key === NOTICE_SNOOZE_KEY) take(setNoticeSnoozes, []);
      else if (key === "ttl-os-pack-checks") take<Record<PackMode, string[]>>(setPackChecks, { "Sáng mai": [], "Công tác": [], "Du lịch": [] });
      else if (key === "ttl-os-roommate-agreements") take(setRoommateAgreements, []);
      else if (key === "ttl-os-quick-captures") take(setQuickCaptures, []);
      else if (key === COACH_HISTORY_KEY) take(setCoachHistory, { conversations: [], activeId: null, drafts: {} } as unknown as CoachHistoryRecord);
    });
  }, [hydrated, setCoachHistory]);

  useEffect(() => {
    if (!hydrated) return;
    appStorage.setItem("ttl-os-completed", JSON.stringify(completed));
  }, [completed, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    appStorage.setItem("ttl-os-documents", JSON.stringify(documentChecks));
  }, [documentChecks, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    appStorage.setItem("ttl-os-incident-tickets", JSON.stringify(incidentTickets));
  }, [hydrated, incidentTickets]);

  useEffect(() => {
    if (!hydrated) return;
    if(appStorage.setItem("ttl-os-widgets", JSON.stringify(activeWidgets)))appStorage.setItem("ttl-os-widgets-layout-version",homeWidgetLayoutVersion);
    appStorage.setItem("ttl-os-day-mode", dayMode);
    appStorage.setItem("ttl-os-calendar-checks", JSON.stringify(calendarChecks));
    appStorage.setItem("ttl-os-custom-reminders", JSON.stringify(customReminders));
  }, [activeWidgets, calendarChecks, customReminders, dayMode, hydrated]);

  useEffect(() => {
    if (hydrated) appStorage.setItem(HOME_APPS_KEY, JSON.stringify(homeApps));
  }, [homeApps, hydrated]);
  useEffect(() => {
    if(hydrated)appStorage.setItem(HOME_WALLPAPER_KEY,JSON.stringify(homeWallpaper));
  }, [homeWallpaper,hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    appStorage.setItem("ttl-os-quick-favorites", JSON.stringify(quickFavorites));
    appStorage.setItem("ttl-os-notification-read", JSON.stringify(notificationRead));
    appStorage.setItem("ttl-os-notification-dismissed", JSON.stringify(notificationDismissed));
    appStorage.setItem(NOTICE_SETTINGS_KEY, JSON.stringify(noticePrefs));
    appStorage.setItem(NOTICE_SNOOZE_KEY, JSON.stringify(noticeSnoozes));
  }, [hydrated, notificationDismissed, notificationRead, quickFavorites, noticePrefs, noticeSnoozes]);

  useEffect(() => {
    if (!hydrated) return;
    appStorage.setItem("ttl-os-pack-checks", JSON.stringify(packChecks));
    appStorage.setItem("ttl-os-roommate-agreements", JSON.stringify(roommateAgreements));
  }, [hydrated, packChecks, roommateAgreements]);

  useEffect(() => {
    if (!hydrated) return;
    appStorage.setItem("ttl-os-quick-captures", JSON.stringify(quickCaptures));
    appStorage.setItem("ttl-os-action-profile", JSON.stringify(actionProfile));
  }, [actionProfile, hydrated, quickCaptures]);

  // Running timers stay on this device; save the paused time, never a write every second.
  const pausedLaundrySeconds = legacyLaundryRunning ? null : legacyLaundrySeconds;
  useEffect(() => {
    if (!hydrated || !validCoachHistoryRecord(coachHistory)) return;
    coachHistoryStoredRef.current=appStorage.setItem(COACH_HISTORY_KEY,JSON.stringify(coachHistory));
  }, [coachHistory,hydrated,coachHistoryStoredRef]);

  useEffect(() => {
    if (!hydrated) return;
    const previous = JSON.parse(appStorage.getItem("ttl-os-tool-state") || "{}");
    const legacyCoach = coachHistoryStoredRef.current ? {} : {coachInput:previous.coachInput,coachChatDraft:previous.coachChatDraft,coachMessages:previous.coachMessages};
    appStorage.setItem("ttl-os-tool-state", JSON.stringify({energy, recents, moneyAvailable, daysLeft, ingredients, laundryType, laundryDurationMinutes:legacyLaundryDurationMinutes, homecareZone, homecareChecks, messageType, messageDraft, documentContext, packMode, packLightOnly, buyName, buyPrice, buyNeed, buyWaited, ...legacyCoach, focusSound:previous.focusSound, focusTaskIndex:previous.focusTaskIndex, focusSeconds:previous.focusSeconds, laundrySeconds: pausedLaundrySeconds ?? previous.laundrySeconds ?? 2100, clean: 1}));
  }, [hydrated, energy, recents, moneyAvailable, daysLeft, ingredients, laundryType, legacyLaundryDurationMinutes, homecareZone, homecareChecks, messageType, messageDraft, documentContext, packMode, packLightOnly, buyName, buyPrice, buyNeed, buyWaited, pausedLaundrySeconds,coachHistoryStoredRef]);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-color-scheme: dark)");
    const syncPreference = () => setSystemPrefersDark(preference.matches);
    syncPreference();
    preference.addEventListener?.("change", syncPreference);
    return () => preference.removeEventListener?.("change", syncPreference);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const apply = () => applyDisplayPrefs(textSize(appStorage.getItem(TEXT_SIZE_KEY), appStorage.getItem("ttl-os-menu-large-text")), appStorage.getItem("ttl-os-reduce-motion") === "true");
    apply();
    return subscribeAppStorage(key => { if (key === TEXT_SIZE_KEY || key === "ttl-os-menu-large-text" || key === "ttl-os-reduce-motion") apply(); });
  }, [hydrated, account.session.account?.id]);

  // Ghi chú phát hành (Đợt 3, mục 3.3): báo nhẹ một lần trên mỗi máy sau khi cập nhật; người mới vừa xem giới thiệu thì chỉ ghi lại.
  const onboardedHere = useRef(false);
  useEffect(() => { if (onboardingOpen) onboardedHere.current = true; }, [onboardingOpen]);
  useEffect(() => {
    const latest = RELEASE_NOTES[0];
    if (!hydrated || !latest || isLocked || screenLock.flow || onboardingOpen || account.accountScreen) return;
    let seen: string | null;
    try { seen = localStorage.getItem(RELEASE_SEEN_KEY); } catch { return; }
    if (seen === latest.version) return;
    if (seen === null && onboardedHere.current) { try { localStorage.setItem(RELEASE_SEEN_KEY, latest.version); } catch { /* Lần sau sẽ thử lại. */ } return; }
    const timer = window.setTimeout(() => {
      try { localStorage.setItem(RELEASE_SEEN_KEY, latest.version); } catch { return; }
      const text = `Tôi Tự Lập đã cập nhật bản ${latest.version}`;
      setReleaseToast(text); setToast(text);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [hydrated, isLocked, screenLock.flow, onboardingOpen, account.accountScreen]);

  useLayoutEffect(() => {
    if (!hydrated) return;
    const resolvedAppearance = isDarkAppearance ? "dark" : "light";
    document.documentElement.dataset.theme = resolvedAppearance;
    document.documentElement.style.colorScheme = resolvedAppearance;
    appStorage.setItem("ttl-os-appearance", appearanceMode);
    rememberAppearance(appearanceMode, isDarkAppearance);
  }, [appearanceMode, hydrated, isDarkAppearance]);

  useEffect(() => () => {
    cancelCoachDictation(false);
    stopFocusAudio();
  }, [cancelCoachDictation]);

  useEffect(()=>{if(!focusRunning||isLocked||screenLock.flow)stopFocusAudio();},[focusRunning,navigationOwner,isLocked,screenLock.flow]);
  useEffect(()=>{const hide=()=>{if(document.hidden)stopFocusAudio();};document.addEventListener('visibilitychange',hide);return()=>document.removeEventListener('visibilitychange',hide);},[]);

  useEffect(() => {
    if (!legacyLaundryRunning||flowTimer) return;
    // Catch up after tab throttling instead of counting delayed interval callbacks.
    const deadline=Date.now()+legacyLaundrySeconds*1000;
    const update=()=>{
      const remaining=laundryRemainingSeconds(deadline,Date.now());
      setLaundrySeconds(remaining);
      if(remaining===0){setLaundryRunning(false);setToast("Đã hết giờ bạn đặt. Hãy kiểm tra máy giặt trước khi lấy đồ.");}
    };
    const timer=window.setInterval(update,1000);
    document.addEventListener('visibilitychange',update);window.addEventListener('focus',update);
    return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',update);window.removeEventListener('focus',update);};
  }, [legacyLaundryRunning,flowTimer?.id]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => { setToast(""); setNoticeUndo(null); setMoneyNote(null); setReleaseToast(""); }, noticeUndo?.text === toast || moneyNote?.run && moneyNote.text === toast ? 6000 : releaseToast === toast ? 7000 : 2300);
    return () => window.clearTimeout(timer);
  }, [toast, noticeUndo, moneyNote, releaseToast]);

  useEffect(() => {
    if (!screenLock.message) return;
    setToast(screenLock.message);
    screenLock.clearMessage();
  }, [screenLock.message]);

  useEffect(() => {
    if (overlay === "spotlight") window.setTimeout(() => spotlightInput.current?.focus(), 80);
  }, [overlay]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || account.accountScreen || isLocked || screenLock.flow || onboardingOpen) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOverlay("spotlight");
      }
      if (event.key === "Escape") {
        if (profileEditorOpen) setProfileEditorOpen(false);
        else if (ideaOpen) setIdeaOpen(false);
        else if (quickActionApp) setQuickActionApp(null);
        else if (homeAppsOpen) setHomeAppsOpen(false);
        else if (widgetGalleryOpen) setWidgetGalleryOpen(false);
        else if (taskSheet) setTaskSheet(null);
        else if (incidentSearchOpen) setIncidentSearchOpen(false);
        else if (helpOpen) setHelpOpen(false);
        else if (overlay) setOverlay(null);
        else if (islandOpen) {
          setIslandOpen(false);
          document.activeElement?.closest(".dynamic-island")?.querySelector<HTMLButtonElement>(".island-primary")?.focus({ preventScroll: true });
        }
        else if (menuOpen) closePersonalView();
        else if (activeApp) appBackRef.current?.();
        else if (homeEditing) setHomeEditing(false);
        else homeWidgetClose.current?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [account.accountScreen, activeApp, menuOpen, closePersonalView, homeEditing, homeAppsOpen, helpOpen, incidentSearchOpen, isLocked, islandOpen, ideaOpen, overlay, profileEditorOpen, quickActionApp, onboardingOpen, screenLock.flow, taskSheet, widgetGalleryOpen]);

  useEffect(()=>{setIncidentSearchOpen(false);},[navigationOwner,activeApp,incidentScreen.kind,overlay,menuOpen,isLocked,screenLock.flow,account.accountScreen,onboardingOpen]);
  const handledQuickIntent=useRef<number|null>(null);
  useEffect(()=>{if(!launcherView||launcherView.owner!==navigationOwner||launcherView.app!==activeApp||handledQuickIntent.current===launcherView.nonce)return;handledQuickIntent.current=launcherView.nonce;if(launcherView.view==='incident-search')setIncidentSearchOpen(true);else if(launcherView.view==='help')setHelpOpen(true);else if(launcherView.view==='coach-history')setCoachHistoryOpen(true);},[launcherView,activeApp,navigationOwner,setCoachHistoryOpen]);

  const dateLabel = clockReady ? new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "numeric", month: "long", timeZone: APP_TIME_ZONE }).format(now) : "Hôm nay";
  const selectedCalendarDate = new Date(now.getTime() + selectedCalendarOffset * 86400000);
  const greetingHour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: APP_TIME_ZONE }).format(now));
  const greeting = clockReady ? `Chào buổi ${greetingHour < 11 ? "sáng" : greetingHour < 18 ? "chiều" : "tối"}` : "Chào bạn";
  const completionPercent = Math.round((completed.length / tasks.length) * 100);
  const currentPack = packLists[packMode];
  const currentHomecarePlan = homecarePlans[homecareZone];
  const currentHomecareZone = currentHomecarePlan;
  const currentFocusTask = {title:focusController.record.session?.objective||'Chọn một việc để bắt đầu'};
  const visiblePackItems = packLightOnly ? currentPack.light : currentPack.items;
  const packProgress = Math.round((visiblePackItems.filter((item) => packChecks[packMode].includes(item)).length / visiblePackItems.length) * 100);
  const spotlightResults = useMemo(() => {
    const query = normalizeSearch(searchQuery);
    if (!query) return miniApps.slice(0, 7);
    const tokens = query.split(/\s+/).filter(Boolean);
    return miniApps.filter((app) => {
      const haystack = normalizeSearch([app.title, app.shortTitle, app.subtitle, ...app.keywords].join(" "));
      return tokens.every((token) => haystack.includes(token));
    }).sort((a,b)=>Number([b.title,b.shortTitle].some(name=>normalizeSearch(name)===query||normalizeSearch(name).startsWith(query+' ')))-Number([a.title,a.shortTitle].some(name=>normalizeSearch(name)===query||normalizeSearch(name).startsWith(query+' ')))).slice(0, 8);
  }, [searchQuery]);

  const spotlightIncidents = useMemo(() => {
    const query = normalizeSearch(searchQuery);
    if (!query) return [];
    const tokens = query.split(/\s+/).filter(Boolean);
    return incidents.filter((incident) => {
      const haystack = normalizeSearch([incident.title, incident.category, incident.first, ...incident.keywords].join(" "));
      return tokens.every((token) => haystack.includes(token));
    }).slice(0, 3);
  }, [searchQuery]);

  const visibleSpotlightApps = spotlightIncidents.length ? spotlightResults.filter((app) => app.id !== "incident").slice(0, 3) : spotlightResults;
  const hasSpotlightQuery = normalizeSearch(searchQuery).length > 0;
  const spotlightGuides = hasSpotlightQuery && !spotlightIncidents.length ? findGuides(searchQuery).slice(0,4) : [];
  // Dữ liệu Gỡ rối nhanh tải khi bắt đầu tìm; kết quả hiện ngay khi dữ liệu về.
  const spotlightFixData=useLazyModule(quickFixesLoader,hasSpotlightQuery,false).module;
  const spotlightFixes = hasSpotlightQuery && !spotlightIncidents.length && spotlightFixData ? spotlightFixData.findQuickFixes(searchQuery).slice(0,3) : [];
  // Bài, video, podcast và Thư viện trong Khám phá; các bài Cẩm nang đã có mục riêng ở trên.
  const exploreSearch=useLazyModule(exploreSearchLoader,hasSpotlightQuery,false).module;
  const exploreIndex=useMemo(()=>exploreSearch?exploreSearch.searchIndex(dayKey(new Date())):[],[exploreSearch]);
  const spotlightExplore=useMemo(()=>exploreSearch&&hasSpotlightQuery?exploreSearch.searchExplore(exploreIndex,searchQuery):[],[exploreSearch,exploreIndex,hasSpotlightQuery,searchQuery]),spotlightExploreShown=spotlightExplore.slice(0,spotlightIncidents.length?2:4);
  const spotlightResultCount = spotlightIncidents.length + visibleSpotlightApps.length + spotlightGuides.length + spotlightFixes.length + spotlightExplore.length;
  const filteredIncidents = incidentFilter === "Tất cả" ? incidents : incidents.filter((incident) => incident.category === incidentFilter);
  const filteredLibrary = libraryFilter === "Tất cả" ? libraryItems : libraryItems.filter((item) => item.category === libraryFilter);
  const incidentTicketRows=incidentTicketEntries(Object.keys(incidentTickets),incidentTickets);
  const ticketIds = incidentTicketRows.map(entry=>entry.incident.id);
  const activeIncident = incidentScreen.kind==='detail' ? incidentById[incidentScreen.id] : undefined;
  const fixesUi=useLazyModule(fixesUiLoader,activeApp==="fixes");
  // Hướng dẫn sự cố luôn được tải sẵn, kể cả khi bật Tiết kiệm dữ liệu, để vẫn mở được nếu mất mạng sau đó.
  const incidentDetailUi=useLazyModule(incidentDetailLoader,activeApp==="incident"&&incidentScreen.kind==='detail','always');
  const activeIncidentTicket = activeIncident ? incidentTickets[activeIncident.id] : undefined;
  const allCalendarReminders: CalendarReminder[] = [
    ...life.values.diary.reminders.filter(r=>r.active).map(r=>({id:`diary-${r.id}`,reminderId:r.id,title:r.title,note:"Lời nhắc bạn đã đặt",time:`${r.day} · ${r.time}`,tone:"yellow" as Tone,Icon:Bell})),
    ...customReminders.map((title, index) => ({ id: `custom-${index}`, title, note: "Nhắc riêng của bạn, không gửi thông báo đẩy.", time: "Chưa đặt giờ", tone: "mint" as Tone, Icon: Bell })),
  ];
  const pendingReminder = allCalendarReminders.find((item) => !calendarChecks.includes(item.id));
  const runningTicket=incidentTicketRows.find(entry=>!entry.ticket.safe);
  const runningTicketId=runningTicket?.incident.id;
  const runningTicketIncident=runningTicket?.incident;
  const todaySuggestion = dayPlans[dayMode][0];
  const liveActivities: LiveActivity[] = [
    ...(focusIslandSession ? [{ id: "focus-live", kind: "focus" as const, label: focusRunning ? "ĐỒNG HỒ ĐANG CHẠY" : focusAsking ? "ĐỒNG HỒ HẾT GIỜ" : "ĐỒNG HỒ TẠM DỪNG", title: currentFocusTask.title, detail: `${focusSound} · ${focusAudioActive?"đang phát âm tổng hợp":"âm đang tắt"}`, time: formatClock(focusAsking ? 0 : focusSeconds), tone: "coral" as Tone, Icon: Timer, target: "tasks" as MiniAppId }] : []),
    ...(houseLive ? [{id:"house-live",kind:"house" as const,label:HOME_APP_NAME.toLocaleUpperCase('vi-VN')+" · BƯỚC BẠN ĐÁNH DẤU",title:houseLive.title,detail:houseLive.detail,time:"Việc nhà",tone:"blue" as Tone,Icon:House,target:"homecare" as MiniAppId}] : []),
    ...(clothingLive ? [{id:"clothing-live",kind:"clothing" as const,label:"MẶC GÌ · BẢN ĐANG PHỐI",title:clothingLive.title,detail:clothingLive.detail,time:"Bản phối",tone:"pink" as Tone,Icon:Shirt,target:"clothing" as MiniAppId}] : []),
    ...(moodLive ? [{id:"mood-live",kind:"mood" as const,label:"TÂM TRẠNG · ĐANG DIỄN RA",title:moodLive.title,detail:moodLive.detail,time:moodLive.time,tone:"violet" as Tone,Icon:Smile,target:"mood" as MiniAppId}] : []),
    ...((flowTimer||laundryRunning) ? [{ id: "laundry-live", kind: "laundry" as const, label: "GIẶT ĐỒ", title: flowTimer?.name||laundryType, detail: flowTimer&&laundryRunStage(flowTimer,laundryNow)==='awaiting-removal'?'Chờ kiểm tra máy và lấy đồ':"Hẹn giờ theo thời gian bạn nhập", time: formatClock(laundrySeconds), tone: "violet" as Tone, Icon: Shirt, target: "laundry" as MiniAppId }] : []),
    ...(runningTicketId && runningTicketIncident ? [{ id: `ticket-${runningTicketId}`, kind: "incident" as const, label: "PHIẾU SỰ CỐ ĐANG MỞ", title: runningTicketIncident.title, detail: `${runningTicket?.done||0}/${runningTicketIncident.steps.length} bước bạn đánh dấu · ${incidentTickets[runningTicketId].checkpoint}`, time: "Đang xử lý", tone: runningTicketIncident.tone, Icon: ShieldAlert, target: "incident" as MiniAppId, ticketId: runningTicketId }] : []),
    ...(pendingReminder ? [{ id: `calendar-${pendingReminder.id}`, kind: "calendar" as const, label: "LỜI NHẮC", title: pendingReminder.title, detail: pendingReminder.reminderId ? "" : pendingReminder.note, time: pendingReminder.time, tone: pendingReminder.tone, Icon: CalendarDays, target: "calendar" as MiniAppId }] : []),
    { id: "day-live", kind: "day", label: "Hôm nay", title: todaySuggestion.title, detail: "", time: todaySuggestion.note, tone: "yellow", Icon: todaySuggestion.Icon, target: "today" },
  ];
  const currentLiveActivity = liveActivities[liveActivityIndex % liveActivities.length];
  const nextLiveActivity = () => {
    const index = (liveActivityIndex + 1) % liveActivities.length;
    if (currentLiveActivity.kind === "focus" || liveActivities[index].kind === "focus") setIslandOpen(false);
    setLiveActivityIndex(index);
  };
  const nextPendingTask = tasks.find((task) => !completed.includes(task.id));
  const pendingQuickCaptures = quickCaptures.filter((item) => isActionable(item,localDay()));
  // Mẫu 354: thông báo từ Cò Vàng, hiện trong mục Thông báo khi đến giờ (không phải thông báo đẩy).
  const coachClock=vietnamNow(now);
  const coachTasksOn=coachHistory.preferences?.plans!==false&&!(coachHistory.sourcesOff||[]).includes("tasks");
  const coachTodayTaskCount=coachTasksOn?quickCaptures.filter(task=>task.promoted&&!task.done&&!task.deletedAt&&!task.archivedAt&&task.dueOn===coachClock.day).length:0;
  const coachPinnedThread=[...coachHistory.conversations].filter(thread=>thread.pinnedAt).sort((a,b)=>(b.pinnedAt||0)-(a.pinnedAt||0))[0];
  const coachNoticeList=coachNotices(coachNoticePrefs,{day:coachClock.day,time:coachClock.time,weekday:new Date(coachClock.day+"T00:00:00Z").getUTCDay(),todayTasks:coachTodayTaskCount,pinned:coachPinnedThread?{id:coachPinnedThread.id,title:coachThreadTitle(coachPinnedThread)}:null,summaryLine:coachTodayTaskCount?coachTodayTaskCount+" việc hẹn hôm nay · mở Tóm tắt hôm nay":""}) as {id:string;kind:string;group:NotificationGroup;title:string;note:string;time:string;threadId?:string}[];
  // Mã theo từng lần (ngày hoặc phiên): gỡ hay xem hôm nay không ẩn thông báo cùng loại của ngày sau.
  const noticeDay = coachClock.day;
  const trayCount = pendingQuickCaptures.filter((item) => item.promoted).length;
  const suggestedTask = todayTasks(quickCaptures, noticeDay).find((task: PersonalTask) => !task.dueOn);
  // Giờ yên lặng (đặt trong Lịch): chuông không có chấm; hết giờ thì các thẻ chưa xem mới báo một lần.
  const packing = life.values.packing, packingItems = packing.items.filter((item) => item.active);
  const packingLeft = packingItems.filter((item) => !["PACKED", "AVAILABLE_THERE", "NOT_TAKING"].includes(item.state)).length;
  const noticeQuiet = quietNow(life.values.diary.quiet, coachClock.time);
  const allOSNotifications: OSNotification[] = [
    ...coachNoticeList.map(item=>({id:item.id,group:item.group,title:item.title,note:item.note,time:`Hôm nay · ${item.time}`,days:0,minute:clockMinute(item.time),tone:"yellow" as Tone,Icon:MessageCircle,target:"coach" as MiniAppId,coachAction:item.threadId?{threadId:item.threadId}:{sheet:"today" as const}})),
    ...(noticePrefs.categories.reminders ? dueReminders(life.values.diary.reminders,now) : []).map((r:{id:string;title:string;time:string;occurrence:string})=>({id:`notify-personal-${r.id}-${r.occurrence}`,group:"Bây giờ" as const,title:r.title,note:"Lời nhắc bạn đã chọn · chạm để xem trong Lịch",...reminderTime(r.occurrence,r.time,noticeDay),minute:clockMinute(r.time),tone:"blue" as Tone,Icon:CalendarDays,target:"calendar" as MiniAppId,reminder: { id: r.id, occurrence: r.occurrence, time: r.time }})),
    ...(runningTicketId && runningTicketIncident ? [{ id: `notify-ticket-${runningTicketId}`, group: "Đang diễn ra" as const, title: `Đang xử lý: ${runningTicketIncident.title}`, note: `${incidentTickets[runningTicketId].completedSteps.length}/${runningTicketIncident.steps.length} bước bạn đánh dấu · ${incidentTickets[runningTicketId].checkpoint}`, time: "Bây giờ", tone: runningTicketIncident.tone, Icon: ShieldAlert, target: "incident" as MiniAppId, ticketId: runningTicketId }] : []),
    ...((flowTimer||laundryRunning) ? [{ id: `notify-laundry-${flowTimer?.id ?? noticeDay}`, group: "Đang diễn ra" as const, title: flowTimer&&laundrySeconds===0?"Kiểm tra máy trước khi lấy đồ":`Hẹn giờ giặt còn ${formatClock(laundrySeconds)}`, note: `${flowTimer?.name||laundryType} · hẹn giờ trong ứng dụng, không kết nối máy`, time: flowTimer&&laundrySeconds===0?"Chờ kiểm tra":"Đang chạy", tone: "violet" as Tone, Icon: Shirt, target: "laundry" as MiniAppId }] : []),
    ...(focusRunning ? [{ id: `notify-focus-${focusSession?.id ?? noticeDay}`, group: "Đang diễn ra" as const, title: `Đồng hồ còn ${formatClock(focusSeconds)}`, note: `${currentFocusTask.title} · ${focusSound} · ${focusAudioActive?"đang phát âm tổng hợp":"âm đang tắt"}`, time: "Đang chạy", tone: "coral" as Tone, Icon: Timer, target: "tasks" as MiniAppId, ...(focusTaskId ? { launch: { kind: "task" as const, id: focusTaskId } } : {}) }] : []),
    // Gợi ý vừa sức lấy từ Việc của bạn (việc chưa đặt hạn), không có chấm và không tính vào số chưa xem.
    ...(suggestedTask && noticePrefs.categories.tray ? [{ id: `notify-suggest-${suggestedTask.id}-${noticeDay}`, quiet: true, days: 999, group: "Nhắc nhẹ" as const, title: suggestedTask.text, note: "Gợi ý từ Việc của bạn, không cần làm ngay", time: "Gợi ý vừa sức", tone: appById.tasks.tone, Icon: appById.tasks.Icon, target: "tasks" as MiniAppId, launch: { kind: "task" as const, id: suggestedTask.id } }] : []),
    ...(trayCount > 0 && noticePrefs.categories.tray ? [{ id: `notify-capture-tray-${noticeDay}`, level: trayCount, group: "Bây giờ" as const, title: `${trayCount} việc trong Khay riêng`, note: "Chỉ những mục bạn tự đưa vào Việc mới xuất hiện ở đây.", time: "Hôm nay", tone: "blue" as Tone, Icon: FileText, target: "tasks" as MiniAppId }] : []),
    // Danh sách bạn đang soạn thật (app Soạn đồ), chưa bấm “Đủ để đi”: nhắc nhẹ, không có chấm.
    ...(noticePrefs.categories.packing && packing.updatedAt > 0 && !packing.ready && packingLeft > 0 ? [{ id: `notify-pack-${noticeDay}`, quiet: true, days: 999, group: "Nhắc nhẹ" as const, title: `${packing.title || "Danh sách soạn đồ"}: còn ${packingLeft} món`, note: `${packingItems.length - packingLeft}/${packingItems.length} món đã chốt · chạm để xếp tiếp`, time: "Đang soạn", tone: "violet" as Tone, Icon: ShoppingBasket, target: "pack" as MiniAppId }] : []),
    // Mốc tới hạn từ mọi phần của app (cùng bộ "Cần để ý" với Xem nhanh) và việc có hạn.
    ...alertNotices({ alerts: noticeAlerts ?? [], tasks: noticeAlerts ? quickCaptures.filter((item) => item.promoted && !item.done && !item.deletedAt && !item.archivedAt) : [], today: noticeDay, enabled: noticePrefs.categories }).map((notice) => {
      const app = appById[notice.app as MiniAppId];
      return { ...notice, group: notice.group as NotificationGroup, note: notice.id.startsWith("notify-alert-group-") ? notice.detail : [app?.shortTitle, notice.detail].filter(Boolean).join(" · "), tone: app?.tone ?? ("blue" as Tone), Icon: app?.Icon ?? Bell, target: (app ? notice.app : "today") as MiniAppId };
    }),

  ];
  const visibleNotifications = allOSNotifications.filter((item) => !noticeMarked(notificationDismissed, item) && !snoozedUntil(noticeSnoozes, item.id, now.getTime()));
  const noticeRead = (item: OSNotification) => item.quiet === true || noticeMarked(notificationRead, item);
  const unreadNotificationCount = visibleNotifications.filter((item) => !noticeRead(item)).length;
  const lockable = visibleNotifications.filter((item) => !item.quiet);
  const lockNotices = lockNoticeRows(lockable, noticePrefs.lock, noticeRead, (target: MiniAppId) => appById[target]?.shortTitle ?? appById[target]?.title ?? "Tôi Tự Lập", Bell);
  const bellNotificationCount = bellUnread(visibleNotifications, noticeRead, noticePrefs.bell);
  // Báo ở Dynamic Island: lời nhắc vừa tới giờ hoặc thẻ vừa hết hoãn, khi app đang mở, ngoài giờ yên lặng.
  const islandItem = hydrated && !isLocked && !screenLock.flow && overlay !== "notifications" && !noticeQuiet
    ? islandNotice(visibleNotifications, { now: now.getTime(), isRead: noticeRead, closed: islandClosed, snoozes: noticeSnoozes }) : null;
  const islandItemId = islandItem?.id;



  // Links from Lộ trình 30 ngày and Nhìn lại to the right place in another app.
  const openLifeTarget = (app: string, view?: string) => {
    if (app === 'money' && (view === 'bigbuy' || view === 'wish')) { openSavingTab(view); openMiniApp('money', 'saving'); }
    else if (app === 'money' && (view === 'ledger-budget' || view === 'ledger-report')) { openLedgerTab(view === 'ledger-budget' ? 'budget' : 'report'); openMiniApp('money', 'ledger'); }
    else if (app === 'money' && view === 'fund-jars') { openFundTab('jars'); openMiniApp('money', 'fund'); }
    else if (app === 'money' && (view === 'cashplan' || view === 'moneyyear' || view === 'runway')) { openWealthTab(view === 'runway' ? 'runway' : 'cashplan'); openMiniApp('money', 'wealth'); }
    else if (app === 'money' && view === 'invest') { openWealthTab('invest'); openMiniApp('money', 'wealth'); }
    else if (app === 'money' && view === 'recurring-auto') { openRecurringTab('auto'); openMiniApp('money', 'recurring'); }
    else if (app === 'money') openMiniApp('money', view);
    else if (app === 'meal') openMiniApp('meal', undefined, (view || 'home') as MealView);
    else if (app === 'homecare') { if (view === 'deepclean') openHomeBookTab('clean'); else if (view === 'meters' || view === 'repairs' || view === 'safety') openHomeBookTab(view); openMiniApp('homecare', undefined, undefined, undefined, { houseView: view === 'homebook' || view === 'deepclean' || view === 'meters' || view === 'repairs' || view === 'safety' ? 'homebook' : 'chores' }); }
    else if (app === 'health') { if (view) openHealthTab(view as Parameters<typeof openHealthTab>[0]); openMiniApp('health', undefined, undefined, undefined, { healthView: 'records' }); }
    else if (app === 'transport') openMiniApp('transport', undefined, undefined, undefined, { transportView: 'garage' });
    else if (app === 'documents') openMiniApp('documents', undefined, undefined, undefined, { papersView: 'warranty' });
    else if (app === 'mood') { if (view === 'peace-release') openPeacePreset('buong-bo'); else if (view?.startsWith('peace-')) openPeaceSound(view.slice(6)); openMiniApp('mood', undefined, undefined, undefined, view ? { moodView: (view.startsWith('peace-') ? 'peace' : view) as MoodView } : undefined); }
    else openMiniApp(app as MiniAppId, undefined, undefined, undefined, view ? { quickView: view } : undefined);
  };
  // Lối mở dùng chung cho thẻ Hôm nay và Xem nhanh: cùng một mục thì mở cùng một chỗ.
  const openLifeLink = (appId: string, kind: string) => {
    if (kind === 'house-chores') openMiniApp('homecare', undefined, undefined, undefined, { houseView: 'chores' });
    else if (kind.startsWith('wallet:')) openMiniApp('money', kind.slice(7));
    else if (kind === 'health:records') openMiniApp('health', undefined, undefined, undefined, { healthView: 'records' });
    else if (kind === 'transport:garage') openMiniApp('transport', undefined, undefined, undefined, { transportView: 'garage' });
    else if (kind === 'house:homebook') openMiniApp('homecare', undefined, undefined, undefined, { houseView: 'homebook' });
    else if (kind === 'papers:warranty') openMiniApp('documents', undefined, undefined, undefined, { papersView: 'warranty' });
    else if (kind === 'habits:quit') openMiniApp('habits', undefined, undefined, undefined, { quickView: 'quit' });
    else if (kind.startsWith('life:')) openLifeTarget(appId, kind.slice(5) || undefined);
    else if (kind === 'reflect:month' || kind === 'reflect:year') openMiniApp('reflect', undefined, undefined, undefined, { quickView: kind.slice(8) });
    else if (kind === 'people:lend' || kind === 'people:gifts') openMiniApp('people', undefined, undefined, undefined, { quickView: kind.slice(7) });
    else return false;
    return true;
  };
  const openMiniApp = (requested: MiniAppId, walletView?: string, targetMealView?: MealView, homeZone?:string, launch?:{wardrobeBoxId?:string;wardrobeScopeId?:string;wardrobe?:WardrobeTarget;laundryWardrobe?:WardrobeTarget&{pieceId?:string};housing?:HousingTarget;quickView?:string;quickIntent?:'incident-search'|'incident-tickets'|'help'|'coach-history';profileModel?:ProfileModelId;clothingView?:ClothingView;houseTask?:HouseTaskTarget;petHub?:{petId:string;view?:string};laundryReceiptId?:string;laundryRunId?:string;laundryTool?:'plan'|'dose'|'dry'|'rescue';laundryCleaning?:{runId:string;region:string};/** Chỗ đang xem ở trang Checklist, để công cụ mở từ đó quay lại đúng chỗ. */checklist?:ChecklistLocation;/** Danh sách cần mở ngay ở trang Checklist. */checklistTarget?:{id:string;runId?:string};buyingDishId?:string;shoppingItemId?:string;movingCostId?:string;taskId?:string;planTemplateId?:string;planLibrary?:boolean;recipeFilter?:'all'|'pantry';recipeCollection?:'morning'|'noheat';reminderId?:string;reminderDraft?:ReminderHandoffDraft;packingItemId?:string;packingTripId?:string;paymentId?:string;roomId?:string;meal?:{kind:'meal'|'pantry'|'recipe'|'portion';id:string;slot?:'sang'|'trua'|'toi'|'phu'};paper?:{kind:'paper'|'dossier'|'form'|'draft';id:string;roomId?:string};papersView?:'vault'|'dossiers'|'forms'|'learn'|'warranty'|'digital'|'expiry';movingView?:'rooms'|'plan'|'handover';houseView?:HouseView;explore?:Omit<ExploreLaunch,'nonce'>;healthView?:HealthView;transportView?:TransportView;moodView?:MoodView;writing?:Omit<WritingSeed,'id'|'owner'>;note?:{title:string;body:string;source?:string}}) => {
    // Trang đã gỡ khỏi app thì mở trang thay thế.
    const id = liveAppId(requested) as MiniAppId;
    const owner = account.session.account?.id || 'guest';
    const enter = () => {
      if (navigationOwnerRef.current !== owner) return;
      const nonce=++launchSequence.current;
      setLauncherView(launch?.quickView||launch?.quickIntent?{app:id,owner,view:launch.quickView||launch.quickIntent!,nonce}:null);
      if(id==='incident'&&launch?.quickIntent){setIncidentFilter('Tất cả');setIncidentTicketFilter({owner,value:launch.quickIntent==='incident-tickets'?'active':'all'});}
      if(id==='message')setWritingSeed(launch?.writing?{...launch.writing,id:nonce,owner}:undefined);
      setNoteLaunch(id==='notes'&&launch?.note?{...launch.note,nonce,owner}:null);
      setTaskLaunch(launch?.taskId?{id:launch.taskId,nonce}:null);
      setChecklistLaunch(id==='checklist'&&launch?.checklistTarget?{...launch.checklistTarget,nonce}:null);
      setPlanTemplateLaunch(id==='tasks'&&(launch?.planTemplateId||launch?.planLibrary)?{id:launch.planTemplateId,nonce}:null);
      setRecipeFilterLaunch(id==='meal'&&(launch?.recipeFilter||launch?.recipeCollection)?{filter:launch.recipeFilter||'all',collection:launch.recipeCollection,nonce}:null);
      setReminderLaunch(launch?.reminderId?{id:launch.reminderId,nonce}:null);
      setPackingLaunch(launch?.packingItemId?{id:launch.packingItemId,nonce}:null);
      setPaymentLaunch(launch?.paymentId?{id:launch.paymentId,nonce}:null);
      setHousingLaunch(id==='moving'&&launch?.housing?{...launch.housing,nonce}:null);
      setMovingRoomLaunch(id==='moving'&&launch?.roomId?{id:launch.roomId,nonce}:null);
      setPackingTripLaunch(id==='pack'&&launch?.packingTripId?{id:launch.packingTripId,nonce}:null);
      setReminderDraftLaunch(id==='calendar'&&launch?.reminderDraft?{...launch.reminderDraft,nonce}:null);
      setMealLaunch(launch?.meal?{...launch.meal,nonce}:null);
      setBuyingLaunch(id==='shopping'&&launch?.buyingDishId?{dishId:launch.buyingDishId,owner,nonce}:null);
      setShoppingItemLaunch(id==='shopping'&&launch?.shoppingItemId?{id:launch.shoppingItemId,nonce}:null);
      setMovingCostLaunch(id==='moving'&&launch?.movingCostId?{id:launch.movingCostId,nonce}:null);
      setPaperLaunch(launch?.paper?{...launch.paper,nonce}:null);
      setProfileModelGuideLaunch(launch?.profileModel?{model:launch.profileModel,app:id,owner,nonce}:null);
      setWardrobeScope((id==='homecare'||id==='moving')&&launch?.wardrobeScopeId?{app:id,id:launch.wardrobeScopeId,owner}:null);
      setWardrobeLaunch(id==='clothing'&&launch?.wardrobe?{...launch.wardrobe,nonce}:null);
      setMovingBoxLaunch(id==='moving'&&launch?.wardrobeBoxId?{id:launch.wardrobeBoxId,nonce}:null);
      setLaundryWardrobeLaunch(id==='laundry'&&launch?.laundryWardrobe?{...launch.laundryWardrobe,nonce}:null);
      setLaundryCleaning(id==='laundry'&&launch?.laundryCleaning?launch.laundryCleaning:null);
      setLaundryRunLaunch(id==='laundry'&&launch?.laundryRunId?{id:launch.laundryRunId,nonce}:null);
      setLaundryToolLaunch(id==='laundry'&&launch?.laundryTool?{tool:launch.laundryTool,nonce}:null);
      setLaundryReceiptLaunch(id==='laundry'&&launch?.laundryReceiptId?{id:launch.laundryReceiptId,nonce}:null);
      setPetHubLaunch(id==='pets'&&launch?.petHub?{...launch.petHub,nonce}:null);
      setHouseTaskLaunch(id==='homecare'&&launch?.houseTask?{...launch.houseTask,nonce}:null);
      setExploreLaunch(launch?.explore?{...launch.explore,nonce}:null);
      if(launch?.explore)setGuideSelection(null);
      if (id === "meal") setMealView(targetMealView || "home");
      if (id === "money") setFinanceView(normalizeWalletView(walletView || "home"));
      if (id === "documents"&&(launch?.paper||launch?.papersView)) setPapersView(launch.paper?launch.paper.kind==='paper'?'vault':launch.paper.kind==='dossier'?'dossiers':'forms':launch.papersView!);
      if (id === "moving"&&launch?.movingView) setMovingView(launch.movingView);
      if (id === "health") setHealthView(launch?.healthView||"home");
      if (id === "transport") setTransportView(launch?.transportView||"home");
      if (id === "mood") setMoodView(launch?.moodView||"home");
      if (id === "clothing") {setClothingView(launch?.clothingView||"home");setClothingAsked(nonce);}
      if (id === "homecare") {setHouseView(launch?.houseView||(homeZone?"chores":"home"));setHomeSeed(homeZone?{id:Date.now(),zone:homeZone}:undefined);}
      setMenuOpen(false);
      const entryView = id === 'meal' ? targetMealView || 'home' : id === 'money' ? normalizeWalletView(walletView || 'home') : id === 'documents' ? launch?.paper ? launch.paper.kind === 'paper' ? 'vault' : launch.paper.kind === 'dossier' ? 'dossiers' : 'forms' : launch?.papersView || papersView : id === 'moving' && launch?.movingView ? launch.movingView : id === 'mood' ? launch?.moodView || 'home' : id === 'clothing' ? launch?.clothingView || 'home' : id === 'homecare' && (homeZone || launch?.houseView) ? launch?.houseView || 'chores' : id === 'tasks' && (launch?.taskId || launch?.planTemplateId) ? 'detail' : 'home';
      commitActiveApp(id, entryView, launch?.checklist);
      if(id==='coach'){
        const retained=readCoachSession(coachSessionRef.current,owner,coachHistory.activeId) as CoachSessionEntry|undefined;
        const current=navigationRef.current;
        if(retained?.scrollTop!==undefined){
          coachShouldScrollRef.current=false;
          commitNavigation({...current,current:{...current.current,scrollTop:retained.scrollTop}});
        }else requestCoachMessageScroll(latestCoachAnswerId(coachMessages));
      }
      setOverlay(null);
      setIslandOpen(false);
      setRecents((current) => [id, ...current.filter((item) => item !== id)]);
    };
    if (!laundryWardrobeExitGuard.current && !petExitGuard.current && ((id === "health" && !transportExitGuard.current && !moodExitGuard.current && !clothingExitGuard.current && !houseExitGuard.current) || (id === "transport" && !healthExitGuard.current && !moodExitGuard.current && !clothingExitGuard.current && !houseExitGuard.current) || (id === "mood" && !healthExitGuard.current && !transportExitGuard.current && !clothingExitGuard.current && !houseExitGuard.current) || (id === "clothing" && !healthExitGuard.current && !transportExitGuard.current && !moodExitGuard.current && !houseExitGuard.current) || (id === "homecare" && !healthExitGuard.current && !transportExitGuard.current && !moodExitGuard.current && !clothingExitGuard.current && !houseExitGuard.current))) enter(); else requestHealthExit(enter);
  };

  /** Mở một món tìm thấy trong Khám phá: bài của Bảng tin mở thành bảng, bài của Thư viện mở thành trang. */
  const openExploreFound = (entry:{id:string;kind:string}) => openMiniApp('explore',undefined,undefined,undefined,{explore:entry.kind==='read'?{articleId:entry.id}:{entryId:entry.id}});

  // Mở món trong link /?mo=<tên> khi app đã sẵn sàng và không còn khoá màn hình.
  const canOpenLink=hydrated&&clockReady&&!isLocked&&!screenLock.flow&&!account.accountScreen;
  useEffect(()=>{
    const name=canOpenLink?openAsked():null;if(!name)return;
    let live=true;
    void import('../lib/explore-links').then(({linkTarget})=>{
      if(!live)return;openDone();const target=linkTarget(name);if(!target)return;
      if(target.kind==='guide'){setGuideSelection(target.id);openMiniApp('explore');}
      else openMiniApp('explore',undefined,undefined,undefined,{explore:target.kind==='entry'?{entryId:target.id}:{articleId:target.id}});
    }).catch(()=>{});
    return()=>{live=false;};
  },[canOpenLink]);

  const openChecklist = (id?:string,runId?:string) => openMiniApp('checklist',undefined,undefined,undefined,id?{checklistTarget:{id,runId}}:undefined);

  const goHome = () => requestHealthExit(() => {
    commitActiveApp(null);
    setMenuOpen(false);
    setOverlay(null);
    setIslandOpen(false);
    setQuickActionApp(null);
    setWidgetGalleryOpen(false);
    setHomeEditing(false);
    setHomeAppsOpen(false);
    setPersonalView("menu");
    setPersonalTrail([]);
    setHomePage(0);
  });

  const previousAppRoute = navigation.history.at(-1);
  const dayPageOpen = dayCanGoBack && (activeApp === 'today' || activeApp === 'journal' || activeApp === 'calendar');
  const localAppBack = activeApp === 'tasks' && taskCanGoBack ? () => taskBack.current?.()
    : activeApp === 'profile' && profileCanGoBack ? () => profileBack.current?.()
    : activeApp === 'explore' && libraryCanGoBack ? () => libraryBack.current?.()
    : activeApp === 'explore' && exploreCanGoBack ? () => setGuideSelection(null)
    : activeApp === 'meal' && mealView !== 'home' ? () => setMealView('home')
    : activeApp === 'money' && financeView !== 'home' ? () => setFinanceView('home')
    : activeApp === 'documents' && papersView !== 'home' ? () => setPapersView('home')
    : activeApp === 'health' && healthView !== 'home' ? () => setHealthView('home')
    : activeApp === 'transport' && transportView !== 'home' ? () => setTransportView('home')
    : activeApp === 'mood' && moodView !== 'home' ? () => setMoodView('home')
    : activeApp === 'clothing' && clothingBackTo !== 'root' ? () => clothingBack.current?.()
    : dayPageOpen ? () => dayBack.current?.()
    : activeApp === 'homecare' && houseCanGoBack ? () => houseBack.current?.()
    : activeApp === 'fixes' && fixesCanGoBack ? () => fixesBack.current?.()
    : activeApp === 'homecare' && houseView !== 'home' ? () => setHouseView('home') : null;
  const useLocalBack = shouldUseInternalAppBack(navigation, activeView, Boolean(localAppBack), activeApp === 'tasks' && taskSourceFocused || activeApp === 'homecare' && houseCanGoBack || activeApp === 'fixes' && fixesCanGoBack || activeApp === 'explore' && libraryCanGoBack || dayPageOpen || activeApp === 'clothing' && clothingBackTo === 'page');
  const appBackLabel = useLocalBack && activeApp==='clothing' && clothingBackTo==='page' ? 'Trở về trang trước' : useLocalBack && activeApp==='explore' && libraryCanGoBack ? libraryBackLabel : useLocalBack && activeApp==='homecare' && houseCanGoBack ? 'Trở về Nhà ở' : useLocalBack && activeApp==='fixes' && fixesCanGoBack ? 'Về danh sách bài Gỡ rối' : useLocalBack && activeApp ? LOCAL_APP_BACK_LABELS[activeApp] || 'Trở về trang trước' : previousAppRoute?.app ? `Trở về ${appById[previousAppRoute.app].title}` : previousAppRoute?.discover && activeApp !== 'explore' ? 'Trở về Khám phá' : 'Trở về Màn hình chính';
  const showAppBack = hasAppBackDestination(navigation, Boolean(localAppBack));
  const unifiedAppHeader = Boolean(activeApp);
  // Đi lại trong Mặc gì không bỏ mất gì nên không hỏi như lúc rời ứng dụng; trang nào đang ghi dở thì trang đó tự hỏi.
  const handleAppBack = () => activeApp === 'clothing' && useLocalBack && localAppBack ? localAppBack() : requestHealthExit(() => {
    if (navigationOwnerRef.current !== navigationOwner) return;
    if (activeApp === 'profile' && profileBackDisabled) return;
    if (useLocalBack && localAppBack) { localAppBack(); return; }
    const next = backAppNavigation(navigationRef.current);
    const route = next.current;
    if (route.app === 'meal') setMealView((route.view || 'home') as MealView);
    else if (route.app === 'money') setFinanceView(route.view || 'home');
    else if (route.app === 'documents') setPapersView(route.view || 'home');
    else if (route.app === 'moving') setMovingView(['rooms','plan','handover'].includes(route.view||'')?route.view!:'rooms');
    else if (route.app === 'health') setHealthView((route.view || 'home') as HealthView);
    else if (route.app === 'transport') setTransportView((route.view || 'home') as TransportView);
    else if (route.app === 'mood') setMoodView((route.view || 'home') as MoodView);
    else if (route.app === 'laundry') setLaundryRunLaunch(route.laundryRunId?{id:route.laundryRunId,nonce:++launchSequence.current}:null);
    else if (route.app === 'clothing') {setWardrobeLaunch(null);setClothingView((route.view || 'home') as ClothingView);}
    else if (route.app === 'homecare') setHouseView((route.view || 'home') as HouseView);
    else if (route.app === 'checklist') setChecklistLaunch(route.checklist?{...route.checklist,nonce:++launchSequence.current}:null);
    setHomePage(route.homePage);
    commitNavigation(next);
    setMenuOpen(false);
    setOverlay(null);
    setIslandOpen(false);
  });
  appBackRef.current = handleAppBack;
  const returnToWardrobe=(target:WardrobeTarget)=>{
    const next=wardrobeReturnNavigation(navigationRef.current,target);
    if(!next){openMiniApp('clothing',undefined,undefined,undefined,{wardrobe:target,clothingView:['location','organize'].includes(target.kind)?'capsule':'care'});return;}
    requestHealthExit(()=>{if(navigationOwnerRef.current!==next.owner)return;setWardrobeLaunch(null);setClothingView(next.current.clothing!.view);commitNavigation(next);setOverlay(null);setIslandOpen(false);});
  };


  const prepareScreenLock = () => {
    setOverlay(null);
    setIslandOpen(false);
    setQuickActionApp(null);
    setWidgetGalleryOpen(false);
    setHomeAppsOpen(false);
    setTaskSheet(null);
    setIdeaOpen(false);
    setProfileEditorOpen(false);
    setOnboardingOpen(false);
  };

  const startScreenLock = () => { prepareScreenLock(); screenLock.lockNow(); };
  const manageScreenPin = (action: "change" | "disable") => { prepareScreenLock(); screenLock.manage(action); };
  // Đặt hay đổi mã từ Cài đặt: huỷ thì quay về Cài đặt, không mở Trung tâm điều khiển.
  const pinFromSettings = useRef(false);

  const openIncidentPlaybook = (incident: Incident, tab: IncidentTab='guide', branchId?:string, guideTarget?:IncidentGuideTarget, guideSource:'search'|'return'='search') => requestHealthExit(() => {
    if(navigationOwnerRef.current!==navigationOwner||!incidentById[incident.id])return;
    const state=navigationRef.current.owner===navigationOwner?navigationRef.current:createAppNavigation<MiniAppId>(navigationOwner,homePage);
    const source:AppRoute<MiniAppId>={app:activeApp,homePage,view:activeView,scrollTop:miniAppScrollRef.current?.scrollTop||0,...(activeApp==='checklist'?{checklist:{view:'list' as const}}:{}),...(!activeApp&&homePage===1?{discover:true}:{})};
    const target=tab==='guide'&&branchId?readIncidentGuideTarget(incident.id,branchId,guideTarget):undefined;
    const baseWorkspace=incidentWorkspaceForRoute(incidentSessionRef.current,navigationOwner,incident.id,tab,incidentTicketsRef.current[incident.id],branchId);
    const workspace=target?prepareIncidentGuideTarget(incident.id,baseWorkspace,target):baseWorkspace;incidentSessionRef.current=rememberIncidentWorkspace(incidentSessionRef.current,navigationOwner,incident.id,workspace);
    setIncidentGuideLaunch(target?{owner:navigationOwner,incidentId:incident.id,caseId:workspace.branchId,nonce:++launchSequence.current,target,source:guideSource}:null);
    incidentReturnFocus.current=incident.id;
    commitNavigation(openIncidentScreen(state,source,'incident',incident.id,tab));
    setMenuOpen(false);
    setOverlay(null);
    setIslandOpen(false);
    setRecents(current=>['incident' as MiniAppId,...current.filter(item=>item!=='incident')]);
  });

  // Đồng hồ không có trang riêng: mở đúng việc đang có giờ chạy, không thì mở trang Việc.
  const openFocusTask = () => openMiniApp('tasks',undefined,undefined,undefined,focusTaskId?{taskId:focusTaskId}:undefined);
  const openLiveActivity = () => {
    setIslandOpen(false);
    const ticketId = currentLiveActivity.ticketId;
    if (ticketId&&incidentById[ticketId]) {
      openIncidentPlaybook(incidentById[ticketId],'ticket');
      return;
    }
    if (currentLiveActivity.kind === "calendar" && pendingReminder?.reminderId) {
      openMiniApp("calendar", undefined, undefined, undefined, { reminderId: pendingReminder.reminderId });
      return;
    }
    if (currentLiveActivity.kind === "focus") { openFocusTask(); return; }
    openMiniApp(currentLiveActivity.target,undefined,undefined,undefined,currentLiveActivity.target==='laundry'&&flowTimer?{laundryRunId:flowTimer.id}:undefined);
  };

  const primeFocusAudio=(sound:FocusSound)=>{if(sound==='Không âm thanh')return null;try{const context=new AudioContext();void context.resume();return context;}catch{return null;}};
  const focusCommand=async(command:Record<string,unknown>,early?:AudioContext|null)=>{
    const primed=command.type==='start'?early===undefined?primeFocusAudio(focusSound):early:null;
    const result=await focusController.send(command);
    if(result?.session?.state==='running'&&command.type==='start')startFocusAudio(result.sound,primed);
    else if(primed)void primed.close();
    if(result?.session?.state!=='running')stopFocusAudio();
    return result;
  };
  const taskFocus=useTaskFocus({controller:focusController,items:quickCaptures,at:now.getTime(),save:items=>saveQuickTasks(items),command:focusCommand,prime:()=>primeFocusAudio(focusSound),inHub:activeApp==='tasks'&&!overlay&&!menuOpen,
    say:(message,undo)=>{if(undo)setNoticeUndo({text:message,read:notificationRead,acks:[],task:undo});setToast(message);}});
  const toggleFocusTimer=()=>{const session=focusController.record.session;if(!focusController.ready||!session||session.mode!=='focus'||!['ready','running','paused'].includes(session.state)){openFocusTask();return;}void focusCommand({type:focusRunning?'pause':'start'});};
  const chooseFocusSound=async(sound:FocusSound)=>{const primed=focusRunning?primeFocusAudio(sound):null;const result=await focusController.send({type:'sound',sound});if(result?.session?.state==='running')startFocusAudio(sound,primed);else if(primed)void primed.close();};

  const chooseCalendarDay = (offset: number) => {
    const date = new Date(now.getTime() + offset * 86400000);
    setSelectedCalendarOffset(offset);
    setToast(offset === 0 ? "Đang xem hôm nay" : `Đang xem ${new Intl.DateTimeFormat("vi-VN", { weekday: "short", day: "numeric", month: "numeric", timeZone: APP_TIME_ZONE }).format(date)}`);
  };

  const toggleHomecareAction = (item: string) => {
    setHomecareChecks((current) => ({
      ...current,
      [homecareZone]: current[homecareZone].includes(item)
        ? current[homecareZone].filter((value) => value !== item)
        : [...current[homecareZone], item],
    }));
  };

  const toggleVoiceInput = () => {
    if (speechRecognitionRef.current) {
      speechRecognitionRef.current?.stop();
      return;
    }
    const recognitionWindow = window as SpeechRecognitionWindow;
    const Recognition = recognitionWindow.SpeechRecognition ?? recognitionWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setToast("Trình duyệt này chưa hỗ trợ nhập giọng nói");
      coachInputRef.current?.focus();
      return;
    }
    let recognition:SpeechRecognitionHandle;
    try{recognition=new Recognition();}catch{setToast("Chưa mở được micro. Bạn có thể nhập bằng bàn phím.");return;}
    // Mẫu 360: nghe theo ngôn ngữ đã chọn; bật “Tự gửi khi ngừng nói” thì gửi luôn câu vừa nghe.
    stopCoachSpeech();
    const base=coachInput.trim();let heard="";
    const session=createCoachDictationSession(recognition,{
      // Câu cuối có thể đến ngay sau khi bạn chạm mic để dừng; phiên đã bị hủy (đổi cuộc trò chuyện) thì không còn gửi chữ.
      onText:(transcript:string)=>{heard=[heard,transcript].filter(Boolean).join(" ");setCoachInput(current=>[current.trim(),transcript].filter(Boolean).join(" "));},
      onError:()=>{if(speechRecognitionRef.current===session)setToast("Chưa nghe rõ. Bạn có thể nhập bằng bàn phím.");},
      onEnd:()=>{if(speechRecognitionRef.current===session){setIsListening(false);speechRecognitionRef.current=null;if(coachVoice.autoSend&&heard)coachSendLatestRef.current?.([base,heard].filter(Boolean).join(" "));}},
    },{lang:coachVoice.lang});
    speechRecognitionRef.current = session;
    setIsListening(true);
    session.start();
  };

  const startLaundryTimer = (minutes:number) => {
    if(flowTimer||legacyLaundryRunning||!validLaundryMinutes(minutes))return;
    setLaundryDurationMinutes(minutes);
    setLaundrySeconds(minutes*60);
    setLaundryRunning(true);
    setToast(`Đang đếm ${minutes} phút trong ứng dụng. Hãy kiểm tra máy khi tới giờ.`);
  };

  const toggleLaundryTimer = () => {
    if(flowTimer){openMiniApp('laundry',undefined,undefined,undefined,{laundryRunId:flowTimer.id});return;}
    if (laundrySeconds <= 0) setLaundrySeconds(laundryRestartSeconds(laundryDurationMinutes));
    setLaundryRunning((current) => !current);
    setToast(laundryRunning ? "Đã tạm dừng hẹn giờ giặt" : "Hẹn giờ giặt đã bắt đầu");
  };

  const noticeRecordOptions = () => ({ visible: allOSNotifications.map((notice) => notice.id), today: noticeDay });
  // Lời nhắc: xem trong Thông báo là đánh dấu luôn "Đã xem" trong Lịch. Trả về mốc cũ để hoàn tác (rỗng nếu không ghi).
  const ackReminders = (items: OSNotification[]) => {
    const wanted = new Map(items.flatMap((item) => item.reminder ? [[item.reminder.id, item.reminder.occurrence] as const] : []));
    if (!wanted.size || !life.ready || life.conflicts.diary) return [] as [string, string][];
    const diary = life.values.diary;
    const changed = diary.reminders.filter((r) => wanted.has(r.id) && r.ack < (wanted.get(r.id) ?? ""));
    if (!changed.length) return [] as [string, string][];
    const saved = life.set("diary", { ...diary, updatedAt: Date.now(), reminders: diary.reminders.map((r) => changed.includes(r) ? { ...r, ack: wanted.get(r.id) ?? r.ack } : r) });
    return saved ? changed.map((r) => [r.id, r.ack] as [string, string]) : [] as [string, string][];
  };
  const showUndoToast = (text: string, read: string[], acks: [string, string][]) => { setNoticeUndo({ text, read, acks }); setToast(text); };
  const toastAction = noticeUndo && noticeUndo.text === toast || moneyNote?.run && moneyNote.text === toast ? { label: "Hoàn tác" } : releaseToast && releaseToast === toast ? { label: "Xem có gì mới" } : null;
  // Mở trang Thông báo (settings: mở thẳng màn Cài đặt thông báo).
  const openNotifications = (settings = false) => { setNoticeSettingsOpen(settings); setSnoozeMenuFor(null); setOverlay("notifications"); };
  // Mở màn Cài đặt thông báo từ trong trang (nút cạnh nút đóng, nút Cài đặt cuối trang).
  const openNoticeSettings = () => { setSnoozeMenuFor(null); setNoticeSettingsOpen(true); };

  const undoQuickTask = (task: TaskUndo) => {
    try { if (saveQuickTasks(undoTaskAction(quickCaptures, task))) return true; setToast("Chưa hoàn tác được. Bạn thử lại nhé."); }
    catch (error) { setToast(error instanceof Error ? error.message : "Chưa hoàn tác được."); }
    return false;
  };
  const runToastAction = () => {
    if (releaseToast && releaseToast === toast) { setReleaseToast(""); setToast(""); openUtilityMenu("about"); return; }
    if (moneyNote?.run && moneyNote.text === toast) { setMoneyNote(null); setToast(""); moneyNote.run(); return; }
    const undo = noticeUndo;
    if (!undo) return;
    setNoticeUndo(null);
    setNotificationRead(undo.read);
    if (undo.snoozes) setNoticeSnoozes(undo.snoozes);
    if (undo.task && !undoQuickTask(undo.task)) return;
    if (undo.acks.length && life.ready && !life.conflicts.diary) {
      const acks = new Map(undo.acks), diary = life.values.diary;
      life.set("diary", { ...diary, updatedAt: Date.now(), reminders: diary.reminders.map((r) => acks.has(r.id) ? { ...r, ack: acks.get(r.id) ?? r.ack } : r) });
    }
    setToast("Đã hoàn tác");
  };

  const openNotification = (item: OSNotification) => {
    const readBefore = notificationRead;
    setNotificationRead((current) => addNoticeRecords(current, [item], noticeRecordOptions()));
    const acks = ackReminders([item]);
    if (acks.length) showUndoToast("Đã đánh dấu đã xem trong Lịch", readBefore, acks);
    noticeLeftForApp.current = true;
    if(item.coachAction){openMiniApp("coach");if(item.coachAction.threadId)coachSelectLatestRef.current?.(item.coachAction.threadId);else if(item.coachAction.sheet)setCoachSheet(item.coachAction.sheet);return;}
    const ticketId = item.ticketId;
    if (ticketId&&incidentById[ticketId]) {
      openIncidentPlaybook(incidentById[ticketId],'ticket');
      return;
    }
    if (item.reminder) { openMiniApp("calendar",undefined,undefined,undefined,{reminderId:item.reminder.id}); return; }
    if (item.launch?.kind === "task") { openMiniApp("tasks",undefined,undefined,undefined,{taskId:item.launch.id}); return; }
    if (item.launch?.kind === "app") {
      const { app, view } = item.launch;
      if (view && openLifeLink(app, view)) return;
      if (appById[app as MiniAppId]) openMiniApp(app as MiniAppId, app === "money" ? view : undefined, app === "meal" ? view as MealView : undefined);
      return;
    }
    openMiniApp(item.target,undefined,undefined,undefined,item.target==='laundry'&&flowTimer?{laundryRunId:flowTimer.id}:undefined);
  };

  useEffect(() => {
    if (isLocked || !pendingLockNotificationId) return;
    const selected = visibleNotifications.find((item) => item.id === pendingLockNotificationId);
    setPendingLockNotificationId(null);
    if (pendingLockNotificationId.startsWith("lock-")) { openNotifications(); return; }
    if (selected) openNotification(selected);
  }, [isLocked, pendingLockNotificationId]);

  const dismissNotification = (item: OSNotification) => {
    setNotificationDismissed((current) => addNoticeRecords(current, [item], noticeRecordOptions()));
    setToast("Đã gỡ thông báo này");
  };

  const markAllNotificationsRead = () => {
    const readBefore = notificationRead;
    setNotificationRead((current) => addNoticeRecords(current, visibleNotifications, noticeRecordOptions()));
    showUndoToast("Đã đánh dấu tất cả là đã xem", readBefore, ackReminders(visibleNotifications));
  };

  // Nút nhanh trên thẻ lời nhắc và việc (mẫu 2.7.A): Xong, Nhắc lại sau.
  const noticeCanAct = (item: OSNotification) => !item.quiet && (!!item.reminder || item.launch?.kind === "task");
  const finishNotice = (item: OSNotification) => {
    const readBefore = notificationRead;
    if (item.reminder) {
      const acks = ackReminders([item]);
      if (!acks.length) { setToast("Chưa ghi được vào Lịch. Bạn mở Lịch để đánh dấu nhé."); return; }
      setNotificationRead((current) => addNoticeRecords(current, [item], noticeRecordOptions()));
      showUndoToast(`Đã xong: ${item.title}`, readBefore, acks);
      return;
    }
    if (item.launch?.kind !== "task") return;
    try {
      const next = applyTaskAction(quickCaptures, { type: "complete", id: item.launch.id });
      if (!saveQuickTasks(next.items)) { setToast("Chưa lưu được trên thiết bị. Bạn thử lại nhé."); return; }
      setNoticeUndo({ text: `Đã xong: ${item.title}`, read: readBefore, acks: [], task: next.undo });
      setToast(`Đã xong: ${item.title}`);
    } catch (error) { setToast(error instanceof Error ? error.message : "Chưa lưu được việc này."); }
  };
  const snoozeNotice = (item: OSNotification, choice: { at: number; time: string }) => {
    const snoozesBefore = noticeSnoozes, readBefore = notificationRead, text = `Sẽ nhắc lại lúc ${choice.time}`;
    setNoticeSnoozes((current) => pruneSnoozes(current, Date.now(), { id: item.id, until: choice.at }));
    setNotificationRead((current) => removeNoticeRecords(current, [item.id]));
    setSnoozeMenuFor(null);
    setNoticeUndo({ text, read: readBefore, acks: [], snoozes: snoozesBefore });
    setToast(text);
  };
  useEffect(() => {
    if (!islandItemId) return;
    const timer = window.setTimeout(() => setIslandClosed((current) => [...current, islandItemId]), 8000);
    return () => window.clearTimeout(timer);
  }, [islandItemId]);

  // Trang Thông báo: mở thì đưa con trỏ vào tiêu đề, đóng (nút X hoặc Esc) thì trả về chỗ đã mở; Tab không ra khỏi trang.
  const noticeHeading = useRef<HTMLHeadingElement | null>(null);
  const noticeOpener = useRef<HTMLElement | null>(null);
  const noticeLeftForApp = useRef(false);
  const noticeWasOpen = useRef(false);
  useEffect(() => {
    if (overlay === "notifications") {
      if (noticeWasOpen.current) return;
      noticeWasOpen.current = true;
      noticeLeftForApp.current = false;
      noticeOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const frame = window.requestAnimationFrame(() => noticeHeading.current?.focus({ preventScroll: true }));
      return () => window.cancelAnimationFrame(frame);
    }
    if (!noticeWasOpen.current) return;
    noticeWasOpen.current = false;
    if (noticeLeftForApp.current || overlay) return;
    const opener = noticeOpener.current;
    (opener?.isConnected ? opener : document.querySelector<HTMLElement>('.app-utility-button[aria-haspopup="dialog"]'))?.focus({ preventScroll: true });
  }, [overlay]);
  // Bảng Nhắc lại: mũi tên lên xuống chuyển lựa chọn, Escape đóng bảng và trả con trỏ về nút Nhắc lại sau.
  const moveInSnoozeMenu = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      items[(at + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(".notice-chip")?.focus();
      setSnoozeMenuFor(null);
    }
  };
  const keepFocusInNotices = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const stops = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter((node) => node.getClientRects().length > 0);
    if (!stops.length) return;
    const first = stops[0], last = stops[stops.length - 1], active = document.activeElement;
    if (event.shiftKey && (active === first || active === noticeHeading.current)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
  };

  const toggleQuickFavorite = (id: MiniAppId) => {
    if (!quickFavorites.includes(id) && quickFavorites.length >= 4) {
      setToast("Bộ nhanh đã đủ 4 công cụ. Hãy bỏ chọn một mục trước.");
      return;
    }
    setQuickFavorites((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      return [...current, id];
    });
    setToast(quickFavorites.includes(id) ? "Đã bỏ khỏi Bộ nhanh" : "Đã thêm vào Bộ nhanh");
    setQuickActionApp(null);
  };
  /** Bộ nhanh đã đủ: đổi một công cụ lấy công cụ khác, giữ nguyên vị trí. */
  const replaceQuickFavorite = (from: MiniAppId, to: MiniAppId) => {
    if (!quickFavorites.includes(from) || quickFavorites.includes(to)) return;
    setQuickFavorites(current => current.map(item => item === from ? to : item));
    setToast(`Đã thay ${appById[from].shortTitle} bằng ${appById[to].shortTitle}`);
  };

  const searchRelatedToApp = (id: MiniAppId) => {
    setQuickActionApp(null);
    setSearchQuery(appById[id].shortTitle);
    setOverlay("spotlight");
  };

  const startOnboarding = () => setOnboardingOpen(true);

  const closeOnboarding = () => {
    appStorage.setItem(ONBOARDING_SEEN_KEY, "1");
    setOnboardingOpen(false);
  };

  const finishOnboarding = (destination: OnboardingDestination) => {
    closeOnboarding();
    if (destination === "checklist") openChecklist();
    else if (destination === "home") goHome();
    else openMiniApp(destination);
  };

  const storeQuickCapture = (text: string) => {
    const value = text.trim().slice(0, 500);
    if (!value) return false;
    const createdAt = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: APP_TIME_ZONE }).format(new Date());
    const next=[{ id: `capture-${createRecordId()}`, text: value, createdAt, promoted: false, done: false }, ...quickCaptures];
    if(next.length>1000||JSON.stringify(next).length>140000){setToast("Khay việc đã đầy. Hãy xuất và dọn dữ liệu trước khi thêm.");return false;}
    setQuickCaptures(next);
    return true;
  };

  const promoteCapture = (id: string) => {
    setQuickCaptures((current) => current.map((item) => item.id === id ? { ...item, promoted: true } : item));
    setToast("Đã đưa vào Việc. Không tự đặt hạn.");
  };

  const toggleCaptureDone = (id: string) => {
    setQuickCaptures((current) => current.map((item) => item.id === id ? { ...item, done: !item.done } : item));
  };

  const exportToolText = (name:string,text:string) => {
    try { downloadText(name,text); setToast("Đã chuẩn bị tệp tải xuống. Kiểm tra mục tải về của trình duyệt."); }
    catch { setToast("Chưa tạo được tệp. Giữ trang mở và thử lại."); }
  };
  const saveSnapshot = async (key:string,value:string) => {
    try { if(!appStorage.setItem(key,value))throw new Error(); await account.flush(); setToast("Đã lưu bản ghi của bạn."); }
    catch { setToast("Chưa xác nhận lưu được. Giữ trang mở và kiểm tra trạng thái lưu."); }
  };
  const createIncidentTicket = (incident: Incident, caseId?:string) => {
    if(!hydrated||navigationOwnerRef.current!==navigationOwner)return;
    try{
      const next=prepareIncidentCreate(navigationOwner,navigationOwnerRef.current,incidentTicketsRef.current,{incidentId:incident.id,caseId});
      if(next!==incidentTicketsRef.current){
        if(!appStorage.setItem('ttl-os-incident-tickets',JSON.stringify(next)))throw new Error('Chưa lưu được phiếu. Hãy thử lại; thông tin đang nhập vẫn còn trong phiên này.');
        incidentTicketsRef.current=next;setIncidentTickets(next);
      }
      openIncidentPlaybook(incident,'ticket');
    }catch(cause){setToast((cause as Error).message);}
  };

  const keepIncidentOutput = (incident:Incident,request:Omit<IncidentCaptureRequest,'incidentId'>) => {
    if(!hydrated||navigationOwnerRef.current!==navigationOwner)return {ok:false,message:'Trang hoặc tài khoản đã thay đổi. Mở lại phiếu để tiếp tục.'};
    try{
      const next=prepareIncidentCapture(navigationOwner,navigationOwnerRef.current,incidentTicketsRef.current,{...request,incidentId:incident.id});
      if(!appStorage.setItem('ttl-os-incident-tickets',JSON.stringify(next)))throw new Error('Chưa lưu được phiếu. Nội dung đang nhập vẫn được giữ; hãy thử lại.');
      incidentTicketsRef.current=next;setIncidentTickets(next);setToast('Đã giữ kết quả trong phiếu.');openIncidentPlaybook(incident,'ticket');
      return {ok:true,message:'Đã giữ kết quả trong phiếu.'};
    }catch(cause){return {ok:false,message:(cause as Error).message};}
  };

  const saveIncidentFollowup = (incident:Incident,request:IncidentFollowupEditor) => {
    if(!hydrated||navigationOwnerRef.current!==navigationOwner)return {ok:false,message:'Trang hoặc tài khoản đã thay đổi. Mở lại phiếu để tiếp tục.'};
    try{
      const next=prepareIncidentFollowupSave(navigationOwner,navigationOwnerRef.current,incidentTicketsRef.current,{...request,incidentId:incident.id});
      if(!appStorage.setItem('ttl-os-incident-tickets',JSON.stringify(next)))throw new Error('Chưa lưu được việc theo dõi. Nháp vẫn được giữ; hãy thử lại.');
      incidentTicketsRef.current=next;setIncidentTickets(next);setToast('Đã lưu việc theo dõi vào phiếu.');
      return {ok:true,message:'Đã lưu việc theo dõi.'};
    }catch(cause){return {ok:false,message:(cause as Error).message};}
  };

  const updateIncidentTicket = (incidentId: string | null, patch: Partial<IncidentTicket>) => {
    if (!incidentId||!hydrated||navigationOwnerRef.current!==navigationOwner) return;
    setIncidentTickets(current=>current[incidentId]?{...current,[incidentId]:{...current[incidentId],...patch}}:current);
  };

  const toggleTicketStep = (incidentId: string | null, step: string) => {
    if(!incidentId||!hydrated||navigationOwnerRef.current!==navigationOwner||!incidentById[incidentId]?.steps.includes(step))return;
    setIncidentTickets(current=>{
      const ticket=current[incidentId];if(!ticket)return current;
      return {...current,[incidentId]:{...ticket,completedSteps:ticket.completedSteps.includes(step)?ticket.completedSteps.filter(item=>item!==step):[...ticket.completedSteps,step]}};
    });
  };

  const runCoachAction = (incoming: AssistantAction) => {
    const action=incoming.incidentId&&!incoming.appId?{...incoming,appId:"incident"}:incoming;
    if(!validAssistantAction(action)){setToast("Hành động này chưa được hỗ trợ. Hãy chọn ứng dụng trong phần kết nối.");return;}
    if(action.destination==="checklist"){openChecklist(action.recordId);return;}
    if(action.destination==="library"){setOverlay("library");return;}
    if(action.destination==="settings"){openUtilityMenu();return;}
    if(action.destination==="notifications"){openNotifications();return;}
    if(action.destination==="utilities"||action.destination==="music"){
      requestHealthExit(()=>{commitActiveApp(null);setHomePage(2);setMenuOpen(false);setOverlay(null);setIslandOpen(false);if(action.destination==="music")setAssistantMusicLaunch(current=>current+1);});
      return;
    }
    if (action.incidentId && incidentById[action.incidentId]) {openIncidentPlaybook(incidentById[action.incidentId]);return;}
    const appId=liveAppId(action.appId||"") as MiniAppId;
    if(!appById[appId])return;
    const resolved=resolveAssistantLaunch(action,{values:life.values,tasks:quickCaptures});
    if (!("appId" in resolved)) return;
    openMiniApp(appId,resolved.walletView,resolved.mealView as MealView|undefined,resolved.homeZone,resolved.launch as Parameters<typeof openMiniApp>[4]);
  };

  const toggleTask = (id: string) => setCompleted((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

  const chooseDayMode = (mode: DayMode) => {
    setDayMode(mode);
    setEnergy(mode === "Mềm" ? 38 : mode === "Ổn" ? 68 : 88);
    setToast(`Đã đổi nhịp hôm nay sang ${mode}`);
  };
  const chooseAppearance = (mode: AppearanceMode) => {
    setAppearanceMode(mode);
    const label = mode === "light" ? "Sáng" : mode === "dark" ? "Tối" : "Tự động";
    setToast(`Giao diện đã chuyển sang ${label}`);
  };
  const toggleWidget = (id: WidgetId) => {
    setWidgetIndex(0);
    setActiveWidgets((current) => {
      if (current.includes(id)) {
        if (current.length === 1) {
          setToast("Giữ lại ít nhất một widget");
          return current;
        }
        return current.filter((item) => item !== id);
      }
      return [...current, id];
    });
  };
  const moveWidgetToFront = (id: WidgetId) => {
    setActiveWidgets((current) => [id, ...current.filter((item) => item !== id)]);
    setWidgetIndex(0);
    setToast("Đã đưa widget lên đầu dải thẻ");
  };
  const toggleCalendarReminder = (id: string) => setCalendarChecks((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const addCalendarReminder = () => {
    const value = calendarDraft.trim();
    if (!value) return;
    setCustomReminders((current) => [...current, value]);
    setCalendarDraft("");
    setToast("Đã thêm vào Lịch nhỏ");
  };
  const toggleDocument = (item: string) => setDocumentChecks((current) => ({
    ...current,
    [documentContext]: current[documentContext].includes(item)
      ? current[documentContext].filter((value) => value !== item)
      : [...current[documentContext], item],
  }));
  const togglePackItem = (item: string) => setPackChecks((current) => ({
    ...current,
    [packMode]: current[packMode].includes(item)
      ? current[packMode].filter((value) => value !== item)
      : [...current[packMode], item],
  }));
  const toggleRoommateAgreement = (id: string) => setRoommateAgreements((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const draftRoommateMessage = (topic: string) => {
    const copy: Record<string, string> = {
      quiet: "Mình muốn thống nhất giờ yên lặng sau 23:00 để cả hai nghỉ được. Nếu hôm nào cần dùng không gian chung muộn hơn, mình báo nhau trước nhé.",
      kitchen: "Mình thống nhất dọn phần bếp đã dùng trong ngày nhé. Nếu bận, chỉ cần nhắn trước để người còn lại biết và mình chốt giờ dọn sau.",
      bills: "Mình gửi lại ảnh hóa đơn và phần chia của tháng này. Mình cùng chốt một ngày chuyển cố định để đỡ phải nhắc nhiều lần nhé.",
      guests: "Nếu có bạn ghé hoặc ở lại, mình báo nhau trước để tôn trọng không gian riêng và giờ nghỉ của cả hai nhé.",
    };
    openMiniApp("message",undefined,undefined,undefined,{writing:{scenario:"roommate",draft:copy[topic] ?? messagePresets.roommate,source:"Mẫu quy ước ở ghép"}});
  };

  const handleSystemBack = (modalOpen:boolean) => {
    if(isLocked||screenLock.flow||onboardingOpen)return;
    if(profileEditorOpen)setProfileEditorOpen(false);
    else if(ideaOpen)setIdeaOpen(false);
    else if(quickActionApp)setQuickActionApp(null);
    else if(homeAppsOpen)setHomeAppsOpen(false);
    else if(widgetGalleryOpen)setWidgetGalleryOpen(false);
    else if(taskSheet)setTaskSheet(null);
    else if(incidentSearchOpen)setIncidentSearchOpen(false);
    else if(helpOpen)setHelpOpen(false);
    else if(overlay)setOverlay(null);
    else if(modalOpen||account.accountScreen)return;
    else if(focusCollapseRef.current?.())return;
    else if(islandOpen)setIslandOpen(false);
    else if(menuOpen)closePersonalView();
    else if(activeApp)appBackRef.current?.();
    else if(homeEditing)setHomeEditing(false);
    else if(homeWidgetClose.current)homeWidgetClose.current();
    else if(homePage!==0)setHomePage(0);
  };

  const commitCoachHistory = (next:CoachHistoryRecord) => {
    const value=JSON.stringify(next);
    if(!hydrated || value.length>COACH_HISTORY_MAX_CHARS || !validCoachHistoryRecord(next)) {setToast("Lịch sử trò chuyện đã đầy. Xóa bớt một cuộc trò chuyện rồi thử lại.");return false;}
    if(!appStorage.setItem(COACH_HISTORY_KEY,value)) {setToast("Chưa lưu được lịch sử trên thiết bị. Bạn thử lại nhé.");return false;}
    setCoachHistory(next);
    return true;
  };

  const assistantOwner=account.session.account?.id||"guest";
  const checklistChatMoving=useRef(false);
  useEffect(()=>{checklistChatMoving.current=false;},[assistantOwner,activeApp]);
  const transferChecklistToChat=(attachment:ChecklistChatAttachment,source:ChecklistLocation,owner:string)=>{
    if(checklistChatMoving.current||!hydrated||!account.isMember||owner!==assistantOwner||navigationOwnerRef.current!==owner)return false;
    checklistChatMoving.current=true;
    const at=Date.now(),messageId=Math.max(at,coachNextMessageIdRef.current+2);
    const opened=openChecklistChat(coachHistory,attachment,at,messageId);
    if(!opened.history){checklistChatMoving.current=false;setToast(opened.error==='capacity'?"Lịch sử trò chuyện đã đầy. Xóa bớt một cuộc trò chuyện rồi thử lại.":"Chưa chuyển được checklist. Hãy mở lại phần phân tích.");return false;}
    if(!commitCoachHistory(opened.history as CoachHistoryRecord)){checklistChatMoving.current=false;return false;}
    coachNextMessageIdRef.current=messageId+1;
    cancelCoachDictation();setActiveQuickId(null);setCoachHistoryOpen(false);setCoachMode("help");
    openMiniApp("coach",undefined,undefined,undefined,{checklist:source});
    requestCoachMessageScroll(opened.answerId);
    setToast("Đã chuyển checklist và phân tích vào Trợ lý.");
    return true;
  };
  useEffect(()=>{
    coachSessionRef.current=pruneCoachSession(coachSessionRef.current,assistantOwner,coachHistory.conversations);
  },[assistantOwner,coachHistory.conversations,coachSessionRef]);
  useEffect(()=>{cancelCoachDictation();return()=>cancelCoachDictation(false);},[assistantOwner,activeApp,coachHistory.activeId,coachHistoryOpen,isLocked,cancelCoachDictation]);
  const assistantConnections=useAssistantConnections(assistantOwner,hydrated,activeApp==="coach"&&!isLocked&&!coachPrivate&&coachHistory.preferences?.community!==false&&!coachHistory.sourcesOff?.includes("explore"));
  const assistantMinute=Math.floor(now.getTime()/60000);
  // K2: cách Trợ lý gửi, sửa, lưu và các bảng con nằm ở app/coach-controller.tsx.
  const {coachContext,setCoachPreferences,setCoachSourcesOff,editCoachQuestion,quoteCoachAnswer,cancelCoachEdit,coachEditingMessage,coachEditingAt,allowCoachSource,undoCoachAllow,coachLength,coachDefault,setCoachDefault,setCoachLength,likeCoachAnswer,setCoachPrivateMode,coachAttachables,startNewCoachConversation,selectCoachConversation,deleteCoachConversation,pinCoachThread,renameCoachThread,coachThreadText,clearOldCoachThreads,clearAllCoachThreads,changeCoachNotices,changeCoachVoice,coachPrevious,coachOpenConversation,coachOpenThread,copyCoachThread,coachOldCount,coachTodayInfo,coachDataInfo,coachVoiceLabel,closeCoachMore,downloadCoachHistory,closeCoachSheet,askCoachFromSheet,openCoachDataPanel,listenCoachAnswer,sendCoach,coachMoreActions}=useCoachActions(coachState,{actionProfile,activeApp,assistantConnections,assistantMinute,assistantOwner,clockReady,commitCoachHistory,hydrated,incidentTickets,isLocked,laundryRunning,laundrySeconds,life,music,navigationOwnerRef,now,quickCaptures,roommateAgreements,savedIds,setAssistantMusicLaunch,setToast});

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(messageDraft);
      setToast("Đã sao chép tin nhắn");
    } catch {
      setToast("Hãy chạm giữ để sao chép");
    }
  };

  useEffect(() => {
    const context = (document as WebMCPDocument).modelContext;
    if (!context?.registerTool) return;
    const lifecycle = new AbortController();
    const register = (tool: Parameters<WebMCPContext["registerTool"]>[0]) => {
      try {
        void Promise.resolve(context.registerTool(tool, { signal: lifecycle.signal })).catch(() => undefined);
      } catch {
        // WebMCP is an optional browser capability.
      }
    };

    register({
      name: "get_today_status",
      title: "Xem trạng thái hôm nay",
      description: "Đọc tiến độ, năng lượng và việc tiếp theo đang hiển thị trong Tôi Tự Lập.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true, untrustedContentHint: false },
      execute: () => ({
        completed: completed.length,
        total: tasks.length,
        energy,
        nextTask: nextPendingTask?.title ?? null,
        reminderCount: allCalendarReminders.length,
      }),
    });

    register({
      name: "open_mini_app",
      title: "Mở mini app",
      description: "Mở một mini app có sẵn trong giao diện Tôi Tự Lập.",
      inputSchema: {
        type: "object",
        properties: { appId: { type: "string", enum: miniApps.map((app) => app.id) } },
        required: ["appId"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false, untrustedContentHint: false },
      execute: async (input) => {
        const appId = input && typeof input === "object" ? (input as Record<string, unknown>).appId : null;
        if (typeof appId !== "string" || !(appId in appById)) throw new Error("Mini app không hợp lệ.");
        openMiniApp(appId as MiniAppId);
        await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
        return { opened: appId, title: appById[appId as MiniAppId].title };
      },
    });

    register({
      name: "add_quick_capture",
      title: "Ghi vào Khay việc riêng",
      description: "Lưu một ghi chú ngắn vào Khay việc riêng của bạn.",
      inputSchema: {
        type: "object",
        properties: { text: { type: "string", minLength: 1, maxLength: 500 } },
        required: ["text"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false, untrustedContentHint: true },
      execute: async (input) => {
        const text = input && typeof input === "object" ? (input as Record<string, unknown>).text : null;
        if (typeof text !== "string" || !text.trim() || text.length > 500) throw new Error("Nội dung phải từ 1 đến 500 ký tự.");
        if (!storeQuickCapture(text)) throw new Error("Không thể lưu nội dung trống.");
        await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
        return { saved: true, text: text.trim().slice(0, 500) };
      },
    });

    return () => lifecycle.abort();
  }, [allCalendarReminders.length, completed.length, energy, nextPendingTask?.title]);

  const openTaskHubLink = (link:HubLink) => {
    const target=resolveHubDestination(link);if(!target)return;
    if(target.kind==='checklist'){openChecklist(target.id,target.runId);return;}
    if(target.kind==='incident'){if(incidentById[target.id])openIncidentPlaybook(incidentById[target.id],'ticket');return;}
    if(target.kind==='guide'){setGuideSelection(target.id);openMiniApp('explore');return;}
    if(appById[target.app as MiniAppId])openMiniApp(target.app as MiniAppId,target.walletView,target.mealView,target.homeZone,target.launch);
  };
  const openCollection = (id:string|null=null) => {
    collectionSession.current={owner:navigationOwner,value:{open:true,selectedId:id}};
    openMiniApp('profile');
  };
  const runAppQuickAction=(app:MiniAppId,key:string)=>{
    if(key==='related-search'){searchRelatedToApp(app);return;}
    if(key==='app-control'){setQuickActionApp(null);requestAppTool(app,'control');return;}
    if(key==='quick-fixes'){setQuickActionApp(null);openMiniApp('fixes',undefined,undefined,undefined,{quickView:'app:'+app});return;}
    const shortcut=findAppQuickAction(app,key);if(!shortcut)return;
    setQuickActionApp(null);const target=shortcut.target;
    if('action' in target){
      if(target.action==='collections'){openCollection();return;}
      if(target.action==='saved'){openUtilityMenu('saved',activeApp==='profile'?'profile':'menu');return;}
      if(target.action==='checklist'){openChecklist();return;}
      if(target.action==='music'){runCoachAction({label:shortcut.title,destination:'music'});return;}
      if(target.action==='coach-history'){openMiniApp('coach',undefined,undefined,undefined,{quickIntent:'coach-history'});return;}
      openMiniApp('incident',undefined,undefined,undefined,{quickIntent:target.action});return;
    }
    openQuickView(target.app,target.view);
  };
  const openQuickView=(app:string,view?:string,writingSource='Tác vụ nhanh · Soạn lời')=>{
    const id=liveAppId(app) as MiniAppId;if(!appById[id])return;
    if(id==='money')openMiniApp(id,view);
    else if(id==='meal')openMiniApp(id,undefined,view as MealView);
    else if(id==='clothing')openMiniApp(id,undefined,undefined,undefined,{clothingView:view as ClothingView});
    else if(id==='health')openMiniApp(id,undefined,undefined,undefined,{healthView:view as HealthView});
    else if(id==='transport')openMiniApp(id,undefined,undefined,undefined,{transportView:view as TransportView});
    else if(id==='mood')openMiniApp(id,undefined,undefined,undefined,{moodView:view as MoodView});
    else if(id==='homecare')openMiniApp(id,undefined,undefined,undefined,{houseView:view as HouseView});
    else if(id==='documents')openMiniApp(id,undefined,undefined,undefined,{papersView:view as 'vault'|'dossiers'|'forms'|'expiry'});
    else if(id==='moving')openMiniApp(id,undefined,undefined,undefined,{movingView:view as 'rooms'|'plan'|'handover'});
    else if(id==='laundry')openMiniApp(id,undefined,undefined,undefined,{laundryTool:view as 'plan'|'dose'|'dry'});
    else if(id==='message')openMiniApp(id,undefined,undefined,undefined,{writing:{scenario:view!,source:writingSource}});
    else if(id==='explore')openMiniApp(id,undefined,undefined,undefined,{explore:view==='groups'?{groups:true}:{filter:view as ExploreLaunch['filter']}});
    else if(id==='tasks')openMiniApp(id,undefined,undefined,undefined,view==='library'?{planLibrary:true}:undefined);
    else openMiniApp(id,undefined,undefined,undefined,view?{quickView:view}:undefined);
  };
  // Gỡ rối nhanh: nút "Mở …" trong một bài đưa tới đúng công cụ đã có.
  const openFixTarget=(target:FixOpen)=>{
    if(target.app==='incident'){const [incidentId,caseId]=(target.view||'').split(':',2),incident=incidentId?incidentById[incidentId as keyof typeof incidentById]:undefined;if(incident)openIncidentPlaybook(incident,'guide',caseId&&INCIDENT_PLAYBOOKS[incident.id]?.branches.some(branch=>branch.id===caseId)?caseId:undefined);else openMiniApp('incident');return;}
    if(target.via==='life'){openLifeTarget(target.app,target.view);return;}
    if(target.app==='message'&&target.draft){openMiniApp('message',undefined,undefined,undefined,{writing:{scenario:target.view||'support',draft:target.draft.slice(0,3000),source:'Gỡ rối nhanh'}});return;}
    openQuickView(target.app,target.view,'Gỡ rối nhanh');
  };

  const openCollectionSource = (source:CollectionSource) => {
    if(source.kind==='record'&&source.refId===LAUNDRY_EDITORIAL_SOURCE&&source.runId===LAUNDRY_EDITORIAL_ID){openMiniApp('laundry',undefined,undefined,undefined,{laundryTool:LAUNDRY_EDITORIAL_ID});return;}
    if(source.kind==='record'){setCollectionRecord({owner:navigationOwner,source});return;}
    if(source.kind==='task'&&source.refId)openMiniApp('tasks',undefined,undefined,undefined,{taskId:source.refId});
    else if(source.kind==='checklist'&&source.refId)openChecklist(source.refId,source.runId||undefined);
    else if(source.kind==='guide'&&source.refId){setGuideSelection(source.refId);openMiniApp('explore');}
    else if(source.kind==='tool'&&source.refId&&appById[liveAppId(source.refId) as MiniAppId])openMiniApp(source.refId as MiniAppId);
  };
  const continueCollectionRecord = (record:CollectionNativeRecord) => {
    setCollectionRecord(null);
    const type=record.refId,id=record.runId;
    if(type==='note'){openMiniApp('notes',undefined,undefined,undefined,{taskId:id});return;}
    if(type==='reminder'){openMiniApp('calendar',undefined,undefined,undefined,{reminderId:id});return;}
    if(type==='wallet-document'||type==='wallet-review'){openMiniApp('money','budget',undefined,undefined,{paymentId:'cycle:'+(type==='wallet-document'?'document:':'review:')+id});return;}
    if(type==='wallet-cycle'){openMiniApp('money','budget',undefined,undefined,{paymentId:'cycle:'+id});return;}
    if(type==='money-line'){openMiniApp('money','cash',undefined,undefined,{paymentId:id});return;}
    if(type==='bill'){openMiniApp('money','bill');return;}
    if(type==='wallet-guide'){openMiniApp('money',record.view);return;}
    if(type==='wallet-fund'||type==='wallet-outing'||type==='wallet-compare'){openMiniApp('money',type==='wallet-fund'?'fund':type==='wallet-outing'?'outing':'compare');return;}
    if(type==='media'||type==='editorial'){openMiniApp('explore',undefined,undefined,undefined,{explore:{entryId:id}});return;}
    if(type==='recipe'||type==='meal'||type==='pantry'||type==='stored-portion'){openMiniApp('meal',undefined,type==='recipe'?'recipes':type==='pantry'?'pantry':'plan',undefined,{meal:{kind:type==='recipe'?'recipe':type==='pantry'?'pantry':type==='stored-portion'?'portion':'meal',id}});return;}
    if(type==='moving-box'){openMiniApp('moving',undefined,undefined,undefined,{movingView:'plan',wardrobeBoxId:id,wardrobeScopeId:life.values.moving.boxes?.find(b=>b.id===id)?.sourceLocationId});return;}
    if(type.startsWith('housing-')){openMiniApp('moving',undefined,undefined,undefined,{housing:{kind:type.slice(8) as HousingTarget['kind'],id},movingView:type==='housing-session'?'handover':'rooms'});return;}
    if(type==='room'){openMiniApp('moving',undefined,undefined,undefined,{roomId:id,movingView:'rooms'});return;}
    if(type==='move'){openMiniApp('moving',undefined,undefined,undefined,{movingView:'handover'});return;}
    if(type==='trip'){openMiniApp('pack',undefined,undefined,undefined,{packingTripId:id});return;}
    if(type==='paper'||type==='dossier'){openMiniApp('documents',undefined,undefined,undefined,{paper:{kind:type,id}});return;}
    if(type===LAUNDRY_EDITORIAL_SOURCE&&id===LAUNDRY_EDITORIAL_ID){openMiniApp('laundry',undefined,undefined,undefined,{laundryTool:LAUNDRY_EDITORIAL_ID});return;}
    if(type==='laundry-run'){openMiniApp('laundry',undefined,undefined,undefined,{laundryRunId:id});return;}
    if(type==='laundry-receipt'){openMiniApp('laundry',undefined,undefined,undefined,{laundryReceiptId:id});return;}
    if(type==='pet'||type==='pet-memory'||type==='pet-milestone'){openMiniApp('pets',undefined,undefined,undefined,{petHub:{petId:record.parentId||id,view:record.view}});return;}
    if(type==='incident-guide'||type==='incident-ticket'){const incident=incidentById[id];if(incident)openIncidentPlaybook(incident,type==='incident-ticket'?'ticket':'guide');return;}
    if(type==='house-clean-session'){openMiniApp('homecare',undefined,undefined,undefined,{houseView:'clean',houseTask:{kind:'clean-run',id}});return;}
    if(type==='house-plan'){openMiniApp('homecare',undefined,undefined,undefined,{houseView:record.view as HouseView,houseTask:{kind:'plan',id}});return;}
    if(type==='desk-decor'){openMiniApp('homecare',undefined,undefined,undefined,{houseView:'home',houseTask:{kind:'desk-decor'}});return;}
    if(type==='house-project'){openMiniApp('homecare',undefined,undefined,undefined,{houseView:'objects',houseTask:{kind:'project'}});return;}
    if(['clothing-item','clothing-location','clothing-organize','clothing-care','wardrobe-guide'].includes(type)){const kinds:Record<string,WardrobeTarget['kind']>={'clothing-item':'garment','clothing-location':'location','clothing-organize':'organize','clothing-care':'care-session','wardrobe-guide':'guide'};openMiniApp('clothing',undefined,undefined,undefined,{clothingView:['clothing-location','clothing-organize'].includes(type)?'capsule':'care',wardrobe:{kind:kinds[type],id}});return;}
    if(type==='clothing-board'||type==='clothing-look'||type==='clothing-guide'){openMiniApp('clothing',undefined,undefined,undefined,{clothingView:(type==='clothing-board'?'saved':record.view||'guides') as ClothingView});return;}
    if(type==='coach-thread'){selectCoachConversation(id);openMiniApp('coach');return;}
    if(type==='health-guide'){openMiniApp('health',undefined,undefined,undefined,{healthView:record.view as HealthView});return;}
    if(type==='transport-guide'){openMiniApp('transport',undefined,undefined,undefined,{transportView:record.view as TransportView});return;}
    if(type==='paper-guide'){openMiniApp('documents',undefined,undefined,undefined,{papersView:'learn'});return;}
    if(type==='mood-guide'){openMiniApp('mood',undefined,undefined,undefined,{moodView:record.view as MoodView});return;}
    if(type==='paper-form'||type==='paper-draft'){openMiniApp('documents',undefined,undefined,undefined,{paper:{kind:type==='paper-form'?'form':'draft',id}});return;}
    if(appById[liveAppId(record.app) as MiniAppId])openMiniApp(record.app as MiniAppId);
  };
  const openHomeCard = (action:HomeCardAction) => {
    if(navigationOwnerRef.current!==navigationOwner)return;
    if(action.kind==='tasks')openMiniApp('tasks');
    else if(action.kind==='membership')void account.navigate('plans',action.plan);
    else if(action.kind==='bill')openMiniApp('money','bill');
    else if(action.kind==='tool')setHomeCardTool({kind:action.tool,owner:navigationOwner});
    else if(action.kind==='recipe')openMiniApp('meal',undefined,'recipes',undefined,{meal:{kind:'recipe',id:action.id}});
    else if(action.kind==='meal-library')openMiniApp('meal',undefined,'recipes',undefined,{recipeFilter:'all'});
    else if(action.kind==='app')openMiniApp(action.app);
    else if(action.kind==='house')openMiniApp('homecare',undefined,undefined,undefined,{houseView:action.view});
    else if(action.kind==='incident'){const incident=incidentById[action.id];if(incident)openIncidentPlaybook(incident);}
    else openMiniApp('incident');
  };

  const renderCalendarWidget = () => {
    return (
      <div className="hero-widget calendar-widget">
        <div className="widget-topline"><span>LỊCH NHỎ ĐỜI SỐNG</span><span>{allCalendarReminders.length + datedTasks(quickCaptures).length} mốc đã ghi</span></div>
        <div className="mini-week">{[-3, -2, -1, 0, 1, 2, 3].map((offset) => { const date = new Date(now.getTime() + offset * 86400000); return <span key={offset} className={offset === 0 ? "active" : ""}><small>{({ Sun: "CN", Mon: "T2", Tue: "T3", Wed: "T4", Thu: "T5", Fri: "T6", Sat: "T7" } as Record<string, string>)[new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: APP_TIME_ZONE }).format(date)]}</small><b>{new Intl.DateTimeFormat("vi-VN", { day: "numeric", timeZone: APP_TIME_ZONE }).format(date)}</b></span>; })}</div>
        {(() => { const mark = nextCalendarMark({ reminders: life.values.diary.reminders, custom: customReminders, tasks: quickCaptures, now: now.getTime() }); return <div className="mini-suggest" role="group" aria-label="Gợi ý từ Lịch nhỏ">
          <button type="button" className="mini-suggest-card" data-kind="mark" data-due={mark?.due || undefined} aria-label={mark ? `Mốc gần nhất: ${mark.title}, ${mark.when}` : "Chưa có mốc nào. Thêm lời nhắc trong Lịch nhỏ"} onClick={() => openMiniApp("calendar")}><small>{mark ? (mark.due ? "ĐẾN GIỜ" : "MỐC GẦN NHẤT") : "CHƯA CÓ MỐC"}</small><span className="mini-suggest-row"><span className="mini-suggest-icon" aria-hidden="true">{mark ? <Bell size={14} /> : <Plus size={15} />}</span><span className="mini-suggest-copy"><strong>{mark ? mark.title : "Thêm lời nhắc đầu tiên"}</strong><em>{mark ? mark.when + (mark.more > 0 ? ` · +${mark.more} mốc` : "") : "Chọn ngày, giờ cần nhớ"}</em></span></span></button>
          <CalendarIdeaCard onOpen={(app) => openMiniApp(app as MiniAppId)} />
        </div>; })()}
        <button className="widget-open" onClick={() => openMiniApp("calendar")}>Mở Lịch nhỏ <ChevronRight size={17} /></button>
      </div>
    );
  };

  const openQuickDestination = (action:QuickRoute) => {
    if(action.appId==="message")setWritingSeed(undefined);
    if(action.appId==="homecare")setHomeSeed(undefined);
    setActiveQuickId(null);
    runCoachAction(action as NonNullable<CoachMessage["action"]>);
  };
  const saveQuickTasks = (items:PersonalTask[]) => {
    if(!hydrated||!appStorage.setItem("ttl-os-quick-captures",JSON.stringify(items)))return false;
    setQuickCaptures(items);setTaskReceipt([]);setNow(new Date());return true;
  };
  const openIdea = (source:string) => { setIdeaSource(source); setIdeaOpen(true); };
  const saveWidgetIdea = (paper:PaperNote, source="Tiện ích") => {
    if(!validPaperNote(paper)||!paperNoteHasContent(paper)||quickCaptures.length>=1000)return false;
    const text=paperNoteSummary(paper);
    const createdAt=new Intl.DateTimeFormat("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",hour:"2-digit",minute:"2-digit"}).format(now);
    const item:PersonalTask={id:`idea-${createRecordId()}`,text,notes:paperNoteText(paper).slice(0,1000),paper,createdAt,promoted:false,done:false,kind:"idea",source};
    const next=[item,...quickCaptures];
    if(JSON.stringify(next).length>140000)return false;
    return saveQuickTasks(next);
  };
  const renderCoachDraft = (message:CoachMessage) => {
    const owner=assistantOwner,id=coachHistory.activeId;
    const retained=readCoachSession(coachSessionRef.current,owner,id) as CoachSessionEntry|undefined;
    return <SmartStart key={`${owner}:${message.id}`} embedded assistant request={{text:message.quickRequest!,at:message.quickAt!}}
      retained={retained?.draft?.id===message.id?retained.draft.state:undefined}
      onRetain={state=>rememberCoachView(owner,id,{draft:{id:message.id,state}})}
      onDismiss={()=>setActiveQuickId(null)}
      tasks={quickCaptures} onTasks={saveQuickTasks} onOpen={openQuickDestination} now={now} ready={hydrated&&clockReady} input="" onInput={()=>{}}/>;
  };

  const renderHome = () => (
    <div className={`home-screen ${homeEditing ? "edit-mode" : ""}`} data-wallpaper={homeWallpaper.preset}>
      <HomeWallpaperLayer value={homeWallpaper} dark={isDarkAppearance}/>
      <div className="wallpaper-orb orb-a" /><div className="wallpaper-orb orb-b" />
      <HomePages blocked={!!quickActionApp} page={homePage} onPageChange={setHomePage} showControls={!overlay} onSearch={() => setOverlay("spotlight")} onLibrary={() => setOverlay("library")} onMenu={() => openUtilityMenu()}>
        {[
        <>
        <header className="home-heading">
          <div className="home-heading-copy">{homeEditing ? <><h1>Tùy chỉnh Màn hình chính</h1><p>Widget, mini app và nhịp hôm nay</p></> : <><p className="home-date">{dateLabel}</p><h1>{greeting}</h1></>}</div>
          <nav className="home-heading-actions" aria-label="Lối tắt màn hình chính">
            <button className="today-view-button" onPointerDown={preloadQuickView} onClick={() => setOverlay("todayView")} aria-label="Mở Xem nhanh" title="Xem nhanh"><Zap size={20} strokeWidth={1.9} aria-hidden="true" /></button>
            <button className="home-edit-button" onClick={openRecentApps} aria-label="Hoạt động gần đây" title="Hoạt động gần đây"><History size={20} strokeWidth={1.9} aria-hidden="true" /></button>
            <button className={`profile-avatar${profileAvatar ? "" : " is-empty"}${profileFrame !== "none" ? " has-avatar-frame" : ""}`} onClick={() => openMiniApp("profile")} aria-label="Mở trang cá nhân của tôi" title={`Trang cá nhân · ${avatarFrameFor(profileFrame).name}`}><AvatarFrame avatar={profileAvatar} frame={profileFrame} compact><UserRound size={21} strokeWidth={1.9} /></AvatarFrame></button>
          </nav>
        </header>
        {homeEditing && <div className="home-edit-banner"><button onClick={() => setWidgetGalleryOpen(true)}><Plus size={18} /> Thêm hoặc ẩn widget</button><span>Chạm Xong để lưu bố cục</span></div>}
        <HomeHighlights key={`home-cards:${navigationOwner}`}
          ids={activeWidgets} index={widgetIndex} onIndexChange={setWidgetIndex} calendar={renderCalendarWidget()} onOpen={openHomeCard} renderAppIcon={id=><AppGlyph app={appById[id]} size="small"/>}
          active={homePage === 0 && !overlay && !widgetGalleryOpen && !homeAppsOpen && !onboardingOpen && !quickActionApp && !homeEditing && !isLocked && !homeCardTool && !account.accountScreen}/>
        <PinnedCollectionShortcut onOpen={openCollection}/>
        <HomeAppGrid apps={miniApps} ids={homeApps} wallpaper={homeWallpaper} onWallpaperChange={setHomeWallpaper} dark={isDarkAppearance} ready={hydrated} open={homeAppsOpen&&!isLocked&&!screenLock.flow&&!overlay&&homePage===0} onChange={setHomeApps} initialTab={homeAppsTab} onOpenChange={(open) => { if (!open) setHomeAppsTab("apps"); setHomeAppsOpen(open); }} renderApp={id=><AppIconButton app={appById[id as MiniAppId]} onOpen={homeEditing ? () => setToast("Giữ app trên Màn hình chính") : openMiniApp} onQuickActions={homeEditing ? undefined : setQuickActionApp}/>} renderGlyph={(id,small)=><AppGlyph app={appById[id as MiniAppId]} size={small?"small":"regular"}/>}/>
        <HomeMotto active={homePage===0&&!overlay&&!isLocked&&!screenLock.flow&&!menuOpen&&!quickActionApp&&!widgetGalleryOpen&&!homeEditing&&!homeAppsOpen} ready={hydrated&&clockReady}/>
        </>,
        <ExploreDesignPin.Provider key="home-explore" value="canh-cua"><HomeExplore key={`home-explore:${account.session.account?.id||'guest'}`} active={homePage===1&&!overlay&&!isLocked&&!screenLock.flow&&!menuOpen&&!quickActionApp&&!widgetGalleryOpen} ready={hydrated&&clockReady} onOpen={target=>openMiniApp(target as MiniAppId)} onAll={(filter,topic)=>openMiniApp('explore',undefined,undefined,undefined,{explore:{filter,topic}})} onWidget={registerHomeWidget}>
        <div className="home-checklist home-life-tools"><section className="ck-tools" aria-label="Công cụ đời sống"><div className="ck-section-heading"><div><p>MỞ ĐÚNG THỨ ĐANG CẦN</p><h3>Công cụ đời sống</h3></div><SlidersHorizontal size={21}/></div>
        <button className="home-tool-search" onClick={() => setOverlay("spotlight")}><Search size={18} /><span>Tìm công cụ hoặc tình huống</span></button>
        <section className="drive-marquee" aria-label="Tình huống mở nhanh"><div>{["phòng trọ có chuyện", "việc nhà dồn cục", "mai cần mang gì", "ở ghép khó nói", "đừng mua vội", "mưa lớn cần chuẩn bị"].map((item) => <button key={item} onClick={() => { setSearchQuery(item); setOverlay("spotlight"); }}>{item}<span>·</span></button>)}</div></section>
        <section className="app-grid home-tool-grid" aria-label="Công cụ đời sống">{(["today", "tasks", "coach", "explore", "calendar", "pack", "pausebuy", "roommate"] as MiniAppId[]).map((tool) => <AppIconButton key={tool} app={appById[tool]} onOpen={openMiniApp} onQuickActions={setQuickActionApp} />)}</section>
        </section></div>
        </HomeExplore></ExploreDesignPin.Provider>,
        <HomeUtilities key={`utilities:${account.session.account?.id||'guest'}`} active={homePage===2&&!overlay&&!isLocked&&!screenLock.flow&&!menuOpen&&!quickActionApp&&!widgetGalleryOpen} ready={hydrated&&clockReady} now={now} ideas={quickCaptures} ideaDraft={ideaDraft} onIdea={() => openIdea("Tiện ích")} musicLaunch={assistantMusicLaunch} onOpen={openMiniApp} onMeal={view=>openMiniApp("meal",undefined,view)}/>
        ]}
      </HomePages>
    </div>
  );

  const renderCaptureTray = (variant: "today" | "tasks" | "glance") => (
    <section className={`capture-tray capture-tray-${variant}`}>
      <header><div><span>KHAY VIỆC RIÊNG · {account.isMember ? "TÀI KHOẢN" : "THIẾT BỊ"}</span><strong>{pendingQuickCaptures.length ? `${pendingQuickCaptures.length} điều đã cất` : "Đầu óc đang có chỗ trống"}</strong></div><button onClick={() => openIdea("Khay việc")} aria-label="Ghi nhanh một điều"><Plus size={17} /></button></header>
      {variant==="tasks"&&taskReceipt.length>0&&<div className="life-undo"><span>Đã thêm {taskReceipt.length} việc</span><button onClick={()=>{setQuickCaptures(current=>current.filter(i=>!taskReceipt.includes(i.id)));setTaskReceipt([]);setToast("Đã hoàn tác thêm việc.");}}>Hoàn tác</button></div>}
      {pendingQuickCaptures.length ? <div>{pendingQuickCaptures.slice(0, variant === "tasks" ? pendingQuickCaptures.length : 3).map((item) => <article key={item.id}><button className={`capture-check ${item.promoted ? "promoted" : ""}`} onClick={() => item.promoted ? toggleCaptureDone(item.id) : promoteCapture(item.id)} aria-label={item.promoted ? `Hoàn thành ${item.text}` : `Đưa ${item.text} vào Việc`}>{item.promoted ? <Check size={15} /> : <Plus size={15} />}</button><div><strong>{item.text}</strong><small>{item.createdAt} · {item.promoted ? "Đã đưa vào Việc · chưa có hạn" : "Chưa phải nhiệm vụ"}</small></div>{item.promoted && <button className="capture-done" onClick={() => toggleCaptureDone(item.id)}>Xong</button>}</article>)}</div> : <button className="capture-empty" onClick={() => openIdea("Khay việc")}><FileText size={19} /><span>Ghi lộn xộn cũng được. App chưa biến nó thành nhiệm vụ.</span></button>}
    </section>
  );

  const openWalletSource=(source:WalletSourceRef)=>{
    if(source.app==='pack'){openMiniApp('pack');return;}
    if(source.app==='shopping'){openMiniApp('shopping',undefined,undefined,undefined,{shoppingItemId:source.id});return;}
    if(source.app==='moving'){openMiniApp('moving',undefined,undefined,undefined,{movingView:'plan',movingCostId:source.id});return;}
    if(source.app==='homecare'){openMiniApp('homecare',undefined,undefined,undefined,{houseView:'objects',houseTask:{kind:'project'}});return;}
    if(source.app==='meal'){openMiniApp('meal',undefined,'plan',undefined,{meal:{kind:'meal',id:source.id}});return;}
    if(source.app==='laundry'){openMiniApp('laundry',undefined,undefined,undefined,{laundryReceiptId:source.id});return;}
    if(source.app==='incident'){const incident=incidentById[source.id];if(incident)openIncidentPlaybook(incident,'ticket');else openMiniApp('incident');return;}
    if(source.app==='money')openMiniApp('money',source.type==='bill-share'?'bill':source.type==='outing-share'?'outing':'compare');
  };
  const saveWalletTask=(request:WalletTaskRequest):WalletTaskResult=>{
    if(!hydrated||!life.ready)return {ok:false,message:'Đang mở dữ liệu của bạn. Phần đang nhập vẫn được giữ.'};
    let latest:PersonalTask[]|null=null;
    try{
      const raw=readLatestAppItem('ttl-os-quick-captures');latest=raw?JSON.parse(raw):[];
      const next=upsertWalletTask(latest!,request,{id:createRecordId(),at:Date.now(),createdAt:new Date().toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})});
      if(next.status!=='unchanged'&&!writeAppItemGuarded('ttl-os-quick-captures',JSON.stringify(next.items),raw))return {ok:false,message:'Chưa lưu được trên thiết bị. Phần đang nhập vẫn ở đây; hãy thử lại.'};
      setQuickCaptures(next.items);setTaskReceipt([]);setNow(new Date());return {ok:true,status:next.status};
    }catch(cause){if(latest)setQuickCaptures(latest);return {ok:false,message:cause instanceof Error?cause.message:'Chưa lưu được việc liên kết. Giữ phần đang nhập và thử lại.'};}
  };
  const renderMiniApp = (id: MiniAppId) => {
    if(id==="progress")return <ProgressWorkspace key={`progress:${account.session.account?.id||'guest'}`} notify={setToast} initialQuick={launcherView?.app===id&&launcherView.owner===navigationOwner?launcherView:null} onOpenApp={openLifeTarget} onOpenArea={area=>area==='home'?openMiniApp('homecare',undefined,undefined,undefined,{houseView:'chores'}):area==='health'?openMiniApp('health',undefined,undefined,undefined,{healthView:'records'}):openMiniApp(area==='learning'?'growth':area)}/>;
    if(id==="reflect")return <ReflectWorkspace onOpenApp={openLifeTarget} initialQuick={launcherView?.app===id&&launcherView.owner===navigationOwner?launcherView:null} key={`reflect:${account.session.account?.id||'guest'}`} notify={setToast}/>;
    if(id==="growth")return <GrowthWorkspace initialQuick={launcherView?.app===id&&launcherView.owner===navigationOwner?launcherView:null} key={`growth:${account.session.account?.id||'guest'}`} notify={setToast}/>;
    if(id==="people")return <PeopleWorkspace initialQuick={launcherView?.app===id&&launcherView.owner===navigationOwner?launcherView:null} key={`people:${account.session.account?.id||'guest'}`} notify={notifyMoney}/>;
    if(id==="habits")return <HabitWorkspace initialQuick={launcherView?.app===id&&launcherView.owner===navigationOwner?launcherView:null} key={`habits:${account.session.account?.id||'guest'}`} notify={setToast}/>;
    if(id==="fixes")return !fixesUi.module?<LazySectionWaiting name="Gỡ rối nhanh" failures={fixesUi.failures} onRetry={fixesUi.retry}/>:<fixesUi.module.FixesWorkspace onBackChange={registerFixesBack} initialQuick={launcherView?.app===id&&launcherView.owner===navigationOwner?launcherView:null} key={`fixes:${account.session.account?.id||'guest'}`} notify={setToast} onOpen={openFixTarget}/>;
    if(id==="pets")return <PetWorkspace initialQuick={launcherView?.app===id&&launcherView.owner===navigationOwner?launcherView:null} key={`pets:${account.session.account?.id||'guest'}`} initialHub={petHubLaunch} onHubHandled={()=>setPetHubLaunch(null)} now={now} ready={hydrated&&clockReady} notify={setToast} onOpen={target=>openMiniApp(target,target==='money'?'budget':undefined)} onReminder={draft=>openMiniApp('calendar',undefined,undefined,undefined,{reminderDraft:draft})} onTasks={proposeTasks} onExitGuardChange={registerPetExitGuard}/>;
    if(id==="moving")return <MovingWorkspace initialWardrobeBox={movingBoxLaunch} onWardrobeBoxHandled={()=>setMovingBoxLaunch(null)} onWardrobeExitGuardChange={registerClothingExitGuard} wardrobeLocationId={wardrobeScope?.owner===navigationOwner&&wardrobeScope.app==='moving'?wardrobeScope.id:undefined} onReturnWardrobe={()=>{if(wardrobeScope?.owner===navigationOwner)openMiniApp('clothing',undefined,undefined,undefined,{clothingView:'capsule',wardrobe:{kind:'location',id:wardrobeScope.id}});}} key={'moving:'+navigationOwner} initial={movingView} onViewChange={setMovingView} initialHousing={housingLaunch} onHousingHandled={()=>setHousingLaunch(null)} initialRoom={movingRoomLaunch} initialCost={movingCostLaunch} onCostHandled={()=>setMovingCostLaunch(null)} onLaunchHandled={()=>setMovingRoomLaunch(null)} notify={setToast} onTasks={proposeTasks} onOpen={(target,variant,draft)=>{
      if(target==='documents'&&(variant==='rental'||variant==='residence')){openMiniApp('documents',undefined,undefined,undefined,{paper:{kind:'dossier',id:variant,roomId:draft||undefined}});return;}
      if(target==='calendar'&&variant==='housing'&&draft){try{const value=JSON.parse(draft) as ReminderHandoffDraft;openMiniApp('calendar',undefined,undefined,undefined,{reminderDraft:value});}catch{setToast('Chưa đọc được mốc. Mở lại bản ghi để chọn.');}return;}
      if(target==='incident'&&variant==='rent'){const incident=incidentById.rent;if(incident)openIncidentPlaybook(incident);return;}
      if(appById[target as MiniAppId])openMiniApp(target as MiniAppId,target==='money'?variant||'budget':undefined,undefined,undefined,target==='message'&&variant?{writing:{scenario:variant,draft,source:'Hồ sơ chỗ ở bạn đã chọn'}}:undefined);
    }}/>;
    if (["today","calendar","journal"].includes(id)) return <DayWorkspace Picks={TodayPicks} onBackChange={registerDayBack} onOpenHousing={target=>openMiniApp('moving',undefined,undefined,undefined,{housing:target,movingView:target.kind==='session'?'handover':'rooms'})} initialQuick={launcherView?.app===id&&launcherView.owner===navigationOwner?launcherView:null} key={`${id}:${account.session.account?.id||'guest'}`} initialReminder={reminderLaunch} onLaunchHandled={()=>setReminderLaunch(null)} initialReminderDraft={reminderDraftLaunch} onDraftHandled={()=>setReminderDraftLaunch(null)} onNavigate={openMiniApp} initial={id==="calendar"?"reminders":id==="journal"?"journal":"light"} items={quickCaptures} onChange={saveQuickTasks} onOpenTasks={()=>openMiniApp("tasks")} onCapture={()=>openIdea("Hôm nay")} notify={notifyMoney} now={now} ready={hydrated&&clockReady} timeBudget={actionProfile.timeBudget} focusArea={actionProfile.focusArea} supportStyle={actionProfile.supportStyle} onProfile={()=>setProfileEditorOpen(true)} useHistory={actionProfile.historyEnabled} energy={dayMode==="Mềm"?'low':dayMode==="Bùng"?'high':'medium'} onEnergy={value=>chooseDayMode(value==='low'?"Mềm":value==='high'?"Bùng":"Ổn")} onOpenAction={action=>{
      if(action.kind==='checklist'||action.kind==='survey-step')openChecklist(action.recordId,action.checklistRunId);
      else if(action.kind==='task')openMiniApp("tasks",undefined,undefined,undefined,{taskId:action.recordId});
      else if(action.kind==='reminder')openMiniApp("calendar",undefined,undefined,undefined,{reminderId:action.recordId});
      else if(action.kind==='packing')openMiniApp("pack",undefined,undefined,undefined,{packingItemId:action.recordId});
      else if(action.kind==='payment')openMiniApp("money","cash",undefined,undefined,{paymentId:action.recordId});
      else if(action.kind==='shopping-pick'&&action.recordId)openMiniApp('shopping',undefined,undefined,undefined,{buyingDishId:action.recordId});
      else if(action.kind==='recipe'&&action.recipeId)openMiniApp("meal",undefined,'recipes',undefined,{meal:{kind:'recipe',id:action.recipeId,slot:action.mealSlot}});
      else if((action.kind==='meal'||action.kind==='pantry')&&action.recordId)openMiniApp("meal",undefined,action.kind==='meal'?'plan':'pantry',undefined,{meal:{kind:action.kind,id:action.recordId}});
      else if((action.kind==='paper'||action.kind==='dossier')&&action.recordId)openMiniApp("documents",undefined,undefined,undefined,{paper:{kind:action.kind,id:action.recordId}});
      else if(action.kind==='clean-run'&&action.recordId)openMiniApp('homecare',undefined,undefined,undefined,{houseView:'clean',houseTask:{kind:'clean-run',id:action.recordId}});
      else if(action.kind==='home')openMiniApp("homecare",undefined,undefined,action.id.slice('home:'.length));
      else if(action.kind==='writing'){setWritingSeed(undefined);openMiniApp("message");}
      else if(action.kind==='explore-entry'&&action.recordId)openMiniApp('explore',undefined,undefined,undefined,{explore:{entryId:action.recordId}});
      else if(action.kind==='explore-read'||action.kind==='explore-podcasts')openMiniApp('explore',undefined,undefined,undefined,{explore:{filter:action.kind==='explore-read'?'read':'podcasts'}});
      else if(action.kind==='relief'){
        const route=reliefDestination(action.id);if(!route){setToast('Nội dung này chưa có lối mở phù hợp.');return;}
        if(route.app==='meal')openMiniApp('meal',undefined,route.view,undefined,'filter' in route||'collection' in route?{recipeFilter:'filter' in route?route.filter:'all',recipeCollection:'collection' in route?route.collection:undefined}:undefined);
        else if(route.app==='money')openMiniApp('money',route.view);
        else if(route.app==='mood')openMiniApp('mood',undefined,undefined,undefined,{moodView:route.view});
        else if(route.app==='homecare')openMiniApp('homecare',undefined,undefined,route.zone);
        else if(route.app==='notes')openMiniApp('notes',undefined,undefined,undefined,{note:route.note});
        else if(route.app==='message')openMiniApp('message',undefined,undefined,undefined,'writing' in route?{writing:route.writing}:undefined);
        else openMiniApp(route.app);
      }
      else if(!openLifeLink(action.appId as string,action.kind))openMiniApp(action.appId as MiniAppId,action.kind==='money'?"budget":undefined);
    }}/>;
    if (id === "mentalMath") return <MentalMath initialQuick={launcherView?.app===id&&launcherView.owner===navigationOwner?launcherView:null}/>;
    if (id === "shopping") return <ShoppingWorkspace initialQuick={launcherView?.app===id&&launcherView.owner===navigationOwner?launcherView:null} key={`shopping:${account.session.account?.id||'guest'}`} initialItem={shoppingItemLaunch} onItemHandled={()=>setShoppingItemLaunch(null)} initialDish={buyingLaunch} onDishHandled={()=>setBuyingLaunch(null)} notify={setToast} onTask={(title,source)=>proposeTasks([title],source)}/>;
    if (id === "notes") return <div className="mini-app-content life-app notes-app notes-genz"><TaskBoard initialNew={launcherView?.app===id&&launcherView.owner===navigationOwner&&launcherView.view==='new'?launcherView.nonce:null} key={`notes:${account.session.account?.id||'guest'}`} notes initialItem={taskLaunch} initialCapture={noteLaunch?.owner===(account.session.account?.id||'guest')?noteLaunch:null} onLaunchHandled={()=>{setNoteLaunch(null);setTaskLaunch(null);}} items={quickCaptures} onChange={saveQuickTasks} notify={setToast} receiptIds={[]} onUndoImport={()=>{}}/></div>;

    if (id === "tasks") return <TaskHub key={`task-hub:${navigationOwner}`} owner={navigationOwner} ready={hydrated}
      items={quickCaptures} tickets={incidentTickets} onChange={saveQuickTasks} notify={setToast}
      renderAppIcon={(appId,size='regular')=>{const app=appById[appId as MiniAppId];return app?<AppGlyph app={app} size={size}/>:null;}}
      onBackChange={registerTaskBack} initialItem={taskLaunch} initialTemplate={planTemplateLaunch}
      onLaunchHandled={()=>setTaskLaunch(null)} onTemplateHandled={()=>setPlanTemplateLaunch(null)}
      session={taskHubSession.current?.owner===navigationOwner?taskHubSession.current.value:undefined}
      initialScrollTop={navigation.owner===navigationOwner&&navigation.current.app==='tasks'?navigation.current.scrollTop:0}
      onSession={value=>{if(navigationOwnerRef.current===navigationOwner)taskHubSession.current={owner:navigationOwner,value};}}
      receiptIds={taskReceipt} onUndoImport={()=>{if(saveQuickTasks(quickCaptures.filter(item=>!taskReceipt.includes(item.id))))setToast("Đã hoàn tác thêm việc.");}}
      onOpen={openTaskHubLink} focus={taskFocus.ui}/>;

    if (id === "coach") return !coachUi.ready ? <CoachUiWaiting failures={coachUi.failures} onRetry={coachUi.retry}/> : <CoachUi.CoachWorkspace
      key={"coach:"+assistantOwner+":"+(coachPrivate?"private":coachHistory.activeId??"new")+":"+coachWorkspaceReset} context={coachContext}
      attachables={coachAttachables} attached={coachAttached} onAttach={list=>{setCoachAttached(list);if(list.length){setCoachQuick(null);window.setTimeout(()=>coachInputRef.current?.focus(),0);}}}
      onQuickTool={id=>{setCoachQuick(id);setCoachAttached([]);window.setTimeout(()=>coachInputRef.current?.focus(),0);}}
      answerLength={coachLength} onAnswerLength={setCoachLength} privateMode={coachPrivate} onPrivateMode={setCoachPrivateMode} onLike={likeCoachAnswer} onListen={coachSpeechSupported()?listenCoachAnswer:undefined} listeningId={coachSpeakingId} messages={coachMessages} mode={coachMode} onMode={setCoachMode} defaultMode={coachDefault} onDefaultMode={setCoachDefault}
      toolbarHost={coachToolbarHost} contextHost={coachContextHost} suggestHost={coachSuggestHost} revealId={coachReveal} onRevealed={()=>setCoachReveal(null)} floatHost={coachFloatHost} editingId={coachEditingMessage?coachEditingMessage.id:null} onEditQuestion={editCoachQuestion} onAllowSource={allowCoachSource} allowNote={coachAllowNote} onUndoAllow={undoCoachAllow} onQuote={quoteCoachAnswer} startComposerHost={setCoachStartHost}
      initialView={readCoachSession(coachSessionRef.current,assistantOwner,coachHistory.activeId)?.view}
      onViewChange={view=>rememberCoachView(assistantOwner,coachHistory.activeId,{view})} dataRequest={coachDataRequest}
      onSend={sendCoach} onOpen={runCoachAction} onPreferences={setCoachPreferences} sourcesOff={coachHistory.sourcesOff||[]} onSourcesOff={setCoachSourcesOff} onHistory={()=>{cancelCoachDictation();coachInputRef.current?.blur();setCoachHistoryOpen(true);}} onNew={startNewCoachConversation}
      activeQuickId={activeQuickId} onQuick={messageId=>{requestCoachMessageScroll(messageId);setActiveQuickId(messageId);}}
      renderDraft={renderCoachDraft} renderAppIcon={appId=>{const app=appById[appId as MiniAppId];return app?<AppGlyph app={app} size="small"/>:null;}} notify={setToast}/>;

    if (id === "incident"&&activeIncident&&incidentScreen.kind==='detail') return !incidentDetailUi.module ? <LazySectionWaiting name="hướng dẫn sự cố" failures={incidentDetailUi.failures} onRetry={incidentDetailUi.retry} note="Nếu đang nguy hiểm, hãy gọi ngay 113 hoặc 115."/> : <incidentDetailUi.module.IncidentGuidedDetail prep={LOST_INCIDENTS.includes(activeIncident.id)?<incidentDetailUi.module.LostPrepPanel/>:undefined} owner={navigationOwner} onCoach={context=>{openMiniApp('coach');setCoachInput(context);}} key={navigationOwner+':'+activeIncident.id} incident={activeIncident} tab={incidentScreen.tab} ticket={activeIncidentTicket} ready={hydrated}
      guideLaunch={incidentGuideLaunchForOwner(incidentGuideLaunch,navigationOwner)} onGuideLaunchHandled={nonce=>{if(navigationOwnerRef.current===navigationOwner)setIncidentGuideLaunch(current=>current?.owner===navigationOwner&&current.nonce===nonce?null:current);}}
      initialWorkspace={readIncidentWorkspace(incidentSessionRef.current,navigationOwner,activeIncident.id)} onWorkspaceChange={workspace=>{if(navigationOwnerRef.current===navigationOwner)incidentSessionRef.current=rememberIncidentWorkspace(incidentSessionRef.current,navigationOwner,activeIncident.id,workspace);}}
      onKeep={request=>keepIncidentOutput(activeIncident,request)} onReminder={draft=>{if(navigationOwnerRef.current===navigationOwner)openMiniApp('calendar',undefined,undefined,undefined,{reminderDraft:draft});}}
      calendar={{ready:life.ready&&!life.conflicts.diary&&!life.localError,reminders:life.ready&&!life.conflicts.diary?life.values.diary.reminders:[],onOpen:id=>{if(navigationOwnerRef.current===navigationOwner)openMiniApp('calendar',undefined,undefined,undefined,{reminderId:id});}}}
      onFollowupSave={request=>saveIncidentFollowup(activeIncident,request)}
      onDownloadTicket={()=>{const ticket=incidentTicketsRef.current[activeIncident.id];if(!hydrated||navigationOwnerRef.current!==navigationOwner||!ticket)return;exportToolText('toi-tu-lap-phieu-'+activeIncident.id+'.txt',incidentTicketText(activeIncident,ticket));}}
      onTab={(tab,caseId,guideTarget)=>openIncidentPlaybook(activeIncident,tab,caseId,guideTarget,'return')} onCreate={caseId=>createIncidentTicket(activeIncident,caseId)} onToggle={step=>toggleTicketStep(activeIncident.id,step)} onUpdate={patch=>updateIncidentTicket(activeIncident.id,patch)}
      onSave={()=>saveSnapshot('ttl-os-incident-tickets',JSON.stringify(incidentTickets))} onDownload={caseId=>exportToolText('toi-tu-lap-huong-dan-'+activeIncident.id+'-'+caseId+'.txt',incidentText(activeIncident,INCIDENT_PLAYBOOKS[activeIncident.id],INCIDENT_CASE_MESSAGES[activeIncident.id],caseId))} onHelp={()=>setHelpOpen(true)}
      onDraft={(draft,scenario)=>openMiniApp('message',undefined,undefined,undefined,{writing:{scenario:scenario??INCIDENT_PLAYBOOKS[activeIncident.id].message.scenario,draft,source:'Sự cố · '+activeIncident.title}})}
      onNote={body=>openMiniApp('notes',undefined,undefined,undefined,{note:{title:'Xử lý · '+activeIncident.title,body,source:'Sự cố · '+activeIncident.title}})} onOpenTool={target=>openMiniApp(target)} onOpenFix={ref=>openQuickView('fixes','fix:'+ref)}/>;
    if (id === "incident") return <IncidentCatalogPage key={navigationOwner+':incident-catalog'} incidents={filteredIncidents} filters={incidentFilters} filter={incidentFilter} ticketIds={ticketIds} tickets={incidentTickets} ready={hydrated}
      onFilter={setIncidentFilter} onOpen={openIncidentPlaybook} onHelp={()=>setHelpOpen(true)} onSearch={()=>setIncidentSearchOpen(true)}
      ticketFilter={incidentTicketFilter.owner===navigationOwner?incidentTicketFilter.value:'all'} onTicketFilter={value=>{if(hydrated&&navigationOwnerRef.current===navigationOwner)setIncidentTicketFilter({owner:navigationOwner,value});}}/>;

    if (id === "money") return <WalletWorkspace view={financeView} onOpenSource={openWalletSource} onWalletTask={saveWalletTask} walletTasks={quickCaptures} key={`wallet:${account.session.account?.id||'guest'}`} initialItem={paymentLaunch} onLaunchHandled={()=>setPaymentLaunch(null)} onViewChange={setFinanceView} notify={notifyMoney} onTask={(title,source)=>proposeTasks([title],source,true)} isDark={isDarkAppearance} onAppearance={()=>chooseAppearance(isDarkAppearance?"light":"dark")}/>;
    if (id === "meal") return <PantryWorkspace key={`meal:${account.session.account?.id||'guest'}`} initialRecord={mealLaunch} onLaunchHandled={()=>setMealLaunch(null)} initialFilter={recipeFilterLaunch} onFilterHandled={()=>setRecipeFilterLaunch(null)} notify={setToast} onMoving={()=>openMiniApp("moving")} onShopping={()=>openMiniApp("shopping")} view={mealView} onViewChange={setMealView}/>;
    if (id === "clothing") return <ClothingWorkspace resume={navigation.current.clothing} onCaptureView={registerClothingView} onWardrobeNote={note=>openMiniApp('notes',undefined,undefined,undefined,{note})} key={`clothing:${account.session.account?.id||'guest'}`} initialWardrobe={wardrobeLaunch} onWardrobeHandled={()=>setWardrobeLaunch(null)} onWardrobeLaundry={target=>openMiniApp('laundry',undefined,undefined,undefined,{laundryWardrobe:target})} onWardrobeRelated={(app,id)=>openMiniApp(app,undefined,undefined,undefined,{wardrobeScopeId:id,...(app==='homecare'?{houseView:'organize' as const}:{movingView:'plan' as const})})} view={clothingView} onViewChange={setClothingView} asked={clothingAsked} onBackChange={registerClothingBack} isDark={isDarkAppearance} onAppearance={()=>chooseAppearance(isDarkAppearance?"light":"dark")} onOpen={openMiniApp} onExitGuardChange={registerClothingExitGuard} onLiveChange={updateClothingLive}/>;
    if (id === "transport") return <TransportWorkspace view={transportView} onViewChange={setTransportView} isDark={isDarkAppearance} onAppearance={()=>chooseAppearance(isDarkAppearance?"light":"dark")} onOpen={openMiniApp} onExitGuardChange={registerTransportExitGuard}/>;
    if (id === "mood") return <MoodWorkspace view={moodView} onViewChange={setMoodView} isDark={isDarkAppearance} onAppearance={()=>chooseAppearance(isDarkAppearance?"light":"dark")} onOpen={openMiniApp} onTask={proposeTasks} onExitGuardChange={registerMoodExitGuard} onLiveChange={updateMoodLive} notify={setToast}/>;
    if (id === "health") return <HealthWorkspace view={healthView} onViewChange={setHealthView} isDark={isDarkAppearance} onAppearance={()=>chooseAppearance(isDarkAppearance?"light":"dark")} onOpen={openMiniApp} onExitGuardChange={registerHealthExitGuard} onMeal={view=>openMiniApp("meal",undefined,view)}/>;

    if (id === "message") return <WritingWorkspace key={`writing:${account.session.account?.id||'guest'}`} notify={setToast} seed={writingSeedForOwner(writingSeed,account.session.account?.id||'guest')} onSeedHandled={()=>setWritingSeed(undefined)}/>;

    if (id === "laundry") return <LaundryWorkspace editorial={laundryEditorial} rescueSaved={savedIds.includes(LAUNDRY_EDITORIAL_SAVED_ID)} onToggleRescueSave={savedReady&&!savedError?()=>{toggleSaved(LAUNDRY_EDITORIAL_SAVED_ID);}:undefined} initialRun={laundryRunLaunch} onRunHandled={()=>setLaundryRunLaunch(null)} onOpenRunChange={registerOpenLaundryRun} flowTimer={flowTimer} legacyRunning={legacyLaundryRunning} now={laundryNow} initialWardrobe={laundryWardrobeLaunch} onWardrobeHandled={()=>setLaundryWardrobeLaunch(null)} onWardrobeExitGuardChange={registerLaundryWardrobeExitGuard} onWardrobe={returnToWardrobe} key={`laundry:${account.session.account?.id||'guest'}`} cleaningContext={laundryCleaning} onReturnCleaning={()=>{if(laundryCleaning)openMiniApp('homecare',undefined,undefined,undefined,{houseTask:{kind:'clean-run',id:laundryCleaning.runId}});}} initialTool={laundryToolLaunch} onToolHandled={()=>setLaundryToolLaunch(null)} initialReceipt={laundryReceiptLaunch} onReceiptHandled={()=>setLaundryReceiptLaunch(null)} type={laundryType} onTypeChange={setLaundryType} seconds={laundrySeconds} durationMinutes={laundryDurationMinutes} clock={formatClock(laundrySeconds)} running={laundryRunning} onToggle={toggleLaundryTimer} onStartTimer={startLaundryTimer} onDurationChange={minutes=>{if(flowTimer||legacyLaundryRunning||!validLaundryMinutes(minutes))return;setLaundryDurationMinutes(minutes);setLaundrySeconds(minutes*60);setToast(`Đã đặt ${minutes} phút. Bấm Bật / tiếp tục khi sẵn sàng.`);}} onTask={title=>proposeTasks([title],'Giặt đồ')} onOpen={id=>openMiniApp(id)}/>;

    if (id === "documents") return <PapersWorkspace onHousing={target=>openMiniApp('moving',undefined,undefined,undefined,{housing:target,movingView:target.kind==='session'?'handover':'rooms'})} initialDeskGroup={deskPaperGroup} onDeskGroupHandled={()=>setDeskPaperGroup(null)} view={papersView} key={`papers:${account.session.account?.id||'guest'}`} initialRecord={paperLaunch} onLaunchHandled={()=>setPaperLaunch(null)} onViewChange={setPapersView} notify={setToast} isDark={isDarkAppearance} onAppearance={()=>chooseAppearance(isDarkAppearance?"light":"dark")} legacy={
      <div className="mini-app-content documents-app">
        <section className="document-wallet"><div className="wallet-stack"><i /><i /><span><FileText size={30} /></span></div><div><span>VÍ GIẤY TỜ</span><h2>Mang đúng, không mang thừa.</h2><p>Danh sách gợi ý. Đối chiếu yêu cầu với nơi tiếp nhận trước khi đi.</p></div></section>
        <div className="document-context">{(Object.keys(documentChecklists) as DocumentContext[]).map((context) => <button key={context} className={documentContext === context ? "active" : ""} onClick={() => setDocumentContext(context)}>{context}</button>)}</div>
        <section className="document-progress" aria-label="Tiến độ chuẩn bị giấy tờ"><span>BẠN ĐÃ ĐÁNH DẤU</span><strong>{documentChecks[documentContext].length}/{documentChecklists[documentContext].items.length}</strong><i><b style={{ width: `${documentChecks[documentContext].length / documentChecklists[documentContext].items.length * 100}%` }} /></i></section>
        <section className="document-list">{documentChecklists[documentContext].items.map((item) => { const checked = documentChecks[documentContext].includes(item); return <label key={item}><input type="checkbox" checked={checked} onChange={() => toggleDocument(item)} /><span>{checked && <Check size={16} />}</span><strong>{item}</strong></label>; })}</section>
        <section className="document-tip"><ScanLine size={22} /><div><strong>Trước khi đi</strong><span>{documentChecklists[documentContext].tip}</span></div></section>
        <button className="primary-action-button" onClick={() => exportToolText("toi-tu-lap-giay-to.txt",checklistText(documentContext,documentChecklists[documentContext].items,documentChecks[documentContext],documentChecklists[documentContext].tip))}>Tải danh sách TXT</button>
      </div>
    }/>;

    if (id === "homecare") return <HouseWorkspace onBackChange={registerHouseBack} onWardrobeChecklist={openChecklist} wardrobeLocationId={wardrobeScope?.owner===navigationOwner&&wardrobeScope.app==='homecare'?wardrobeScope.id:undefined} onReturnWardrobe={()=>{if(wardrobeScope?.owner===navigationOwner)openMiniApp('clothing',undefined,undefined,undefined,{clothingView:'capsule',wardrobe:{kind:'location',id:wardrobeScope.id}});}} key={`house:${navigationOwner}`} initialTask={houseTaskLaunch} onTaskHandled={()=>setHouseTaskLaunch(null)} view={houseView} onViewChange={setHouseView} isDark={isDarkAppearance} onAppearance={()=>chooseAppearance(isDarkAppearance?"light":"dark")} onOpen={openMiniApp} onExitGuardChange={registerHouseExitGuard} onLiveChange={updateHouseLive} onTask={(title,source)=>proposeTasks([title],source)} onOpenCleaningLaundry={context=>openMiniApp('laundry',undefined,undefined,undefined,{laundryCleaning:context})} onOpenShopping={id=>openMiniApp('shopping',undefined,undefined,undefined,{shoppingItemId:id})} onReminder={draft=>openMiniApp('calendar',undefined,undefined,undefined,{reminderDraft:draft})} legacy={<HomecareWorkspace notify={setToast} onTask={(title,source)=>proposeTasks([title],source)} seed={homeSeed} legacyChecks={homecareChecks}/>}/>;

    if (id === "pack") return <PackingWorkspace key={`pack:${account.session.account?.id||'guest'}`} initialItem={packingLaunch} onLaunchHandled={()=>setPackingLaunch(null)} initialTrip={packingTripLaunch} onTripHandled={()=>setPackingTripLaunch(null)} notify={setToast} onTask={(title,source)=>proposeTasks([title],source)}/>;

    if (id === "checklist") return <div className="mini-app-content checklist-app"><HomeChecklist initialQuick={launcherView?.app===id&&launcherView.owner===navigationOwner?launcherView:null} key={`checklist:${account.session.account?.id||'guest'}`} active={!overlay&&!isLocked&&!screenLock.flow&&!menuOpen&&!quickActionApp} ready={hydrated&&clockReady} now={now} tasks={quickCaptures} onTasks={saveQuickTasks} useHistory={actionProfile.historyEnabled} launch={checklistLaunch} onLaunchHandled={()=>setChecklistLaunch(null)} onChecklistChat={transferChecklistToChat} onOpen={target=>openMiniApp(target as MiniAppId)} onOpenTool={(target,source)=>{
          if(target.app==='meal')openMiniApp('meal',undefined,target.view,undefined,{checklist:source,meal:target.record});
          else if(target.app==='money')openMiniApp('money',target.view,undefined,undefined,{checklist:source,paymentId:target.paymentId});
          else if(target.app==='mood')openMiniApp('mood',undefined,undefined,undefined,{checklist:source,moodView:target.view});
          else if(target.app==='documents')openMiniApp('documents',undefined,undefined,undefined,{checklist:source,papersView:target.view,paper:target.paper});
          else if(target.app==='moving')openMiniApp('moving',undefined,undefined,undefined,{checklist:source,movingView:target.view,roomId:target.roomId});
          else if(target.app==='homecare')openMiniApp('homecare',undefined,undefined,target.zone,{checklist:source,houseView:target.view});
          else if(target.app==='calendar')openMiniApp('calendar',undefined,undefined,undefined,{checklist:source,reminderId:target.reminderId,reminderDraft:target.reminderDraft});
          else if(target.app==='pack')openMiniApp('pack',undefined,undefined,undefined,{checklist:source,packingItemId:target.packingItemId,packingTripId:target.tripId});
          else if(target.app==='message')openMiniApp('message',undefined,undefined,undefined,{checklist:source,writing:target.writing});
          else if(target.app==='tasks'||target.app==='notes')openMiniApp(target.app,undefined,undefined,undefined,{checklist:source,taskId:target.taskId});
          else openMiniApp(target.app,undefined,undefined,undefined,{checklist:source});
        }}/></div>;

    if (id === "pausebuy") return <PauseBuyWorkspace onOpenBudget={()=>openMiniApp('money','budget')} onOpenWish={()=>{openSavingTab('wish');openMiniApp('money','saving');}} key={`pausebuy:${account.session.account?.id||'guest'}`} notify={setToast}/>;

    if (id === "roommate") return <RoommateWorkspace topics={roommateTopics} agreements={roommateAgreements} onToggle={toggleRoommateAgreement} onDraft={draftRoommateMessage} onBills={()=>openMiniApp("money","bill")} onChores={()=>openMiniApp("homecare",undefined,undefined,undefined,{houseView:"chores"})} onExport={() => exportToolText("toi-tu-lap-quy-uoc-o-ghep.txt",checklistText("Quy ước ở ghép",roommateTopics.map(t=>t.title),roommateTopics.filter(t=>roommateAgreements.includes(t.id)).map(t=>t.title),"Bản ghi riêng theo lời bạn; chưa phải xác nhận của người ở cùng."))}/>;

    if (id === "explore") return <ExploreWorkspace key={`explore:${account.session.account?.id||'guest'}`} launch={exploreLaunch} ready={hydrated&&clockReady} active={!overlay&&!isLocked&&!screenLock.flow&&!menuOpen&&!quickActionApp} onOpen={target=>openMiniApp(target as MiniAppId)} selected={guideSelection} onSelect={setGuideSelection} guides={listedExploreGuides} onLibraryBack={registerLibraryBack} guideLibrary={<GuideLibrary selected={guideSelection} onSelect={setGuideSelection} onTasks={proposeTasks} onTool={(target,variant)=>{
      if(target==='moving')setMovingView(variant||'rooms');
      if(target==='money')setFinanceView(variant||'budget');
      if(appById[target as MiniAppId])openMiniApp(target as MiniAppId,target==='money'?variant||'budget':undefined,undefined,target==='homecare'?variant:undefined,target==='message'&&variant?{writing:{scenario:variant,source:'Mẫu bạn chọn từ Cẩm nang',...(variant==='decline'?{draft:'Mình không cho mượn khoản hoặc món đồ này được. Mong bạn tìm phương án khác.'}:{})}}:undefined);
    }}/>}/>;

    return <PrivateProfile onOpenModelTool={destination=>openMiniApp(destination.app,undefined,destination.app==='meal'?'home':undefined,undefined,{profileModel:destination.model,...(destination.app==='clothing'?{clothingView:'home' as const}:{})})} key={`profile:${navigationOwner}`} initialTab={profileTabSession.current?.owner===navigationOwner?profileTabSession.current.tab:undefined} onTabChange={tab=>{profileTabSession.current={owner:navigationOwner,tab};}} onOpenCommunity={launch=>openMiniApp("explore",undefined,undefined,undefined,{explore:launch})} collectionSession={collectionSession.current?.owner===navigationOwner?collectionSession.current.value:undefined} onCollectionSession={value=>{collectionSession.current={owner:navigationOwner,value};}} allTasks={quickCaptures} onTasks={saveQuickTasks} onOpenCollectionSource={openCollectionSource} onBackChange={registerProfileBack} captures={quickCaptures.filter(item=>!item.deletedAt)} completedTasks={[...tasks.filter(task => completed.includes(task.id)), ...quickCaptures.filter(item => item.done && !item.deletedAt).map(item => ({ id: item.id, title: item.text }))]} focusArea={actionProfile.focusArea} timeBudget={actionProfile.timeBudget} supportStyle={actionProfile.supportStyle} onCapture={() => openIdea("Hồ sơ")} onPreferences={() => setProfileEditorOpen(true)} onOpenTasks={() => openMiniApp("tasks")} onSaved={()=>openUtilityMenu("saved","profile")} notify={setToast} />;

  };

  const openUtilityMenu = (view: PersonalView = "menu",origin:'menu'|'profile'='menu') => requestHealthExit(() => {
    rememberCurrentScreen();
    profileUtilityReturn.current=origin==='profile'&&activeApp==='profile'?{owner:navigationOwner,scrollTop:miniAppScrollRef.current?.scrollTop||0,focus:view==='surveys'?'surveys':'saved'}:null;
    setPersonalOrigin(origin);
    setPersonalTrail([]);
    setPersonalView(view);
    setMenuOpen(true);
    setOverlay(null);
    setIslandOpen(false);
    setQuickActionApp(null);
  });

  const renderUtilityMenu = () => <section className="mini-app-screen app-utility-menu" aria-label={utilityFromProfile?PERSONAL_TITLES[personalView]:"Cài đặt và hoạt động"}>
    <MiniAppHeader homeExit={false} app={{ ...appById.profile, title: PERSONAL_TITLES[personalView], subtitle: utilityFromProfile?"Trang cá nhân":personalView === "menu" ? "Tôi Tự Lập" : PERSONAL_TITLES[personalBack] }} closeLabel={utilityFromProfile?"Về trang cá nhân":personalView === "menu" ? "Quay lại màn hình trước" : `Về ${PERSONAL_TITLES[personalBack]}`} onClose={closePersonalView} onMore={() => {}} trailing={<button className="round-icon-button" aria-label={utilityFromProfile?(personalView==="saved"?"Đóng mục đã lưu":"Đóng khảo sát"):"Đóng cài đặt"} onClick={() => setMenuOpen(false)}><X size={20} /></button>} />
    <div className="mini-app-scroll"><PersonalMenu renderAppIcon={id=>{const app=appById[id as MiniAppId];return app?<AppGlyph app={app} size="small"/>:null;}} view={personalView} onView={openPersonalView} entries={[...personalEntries,...listedExploreGuides.map(g=>({id:`life:${g.id}`,title:g.title,note:g.done,kind:"Hướng dẫn" as const,Icon:BookOpen,tone:"blue"}))]} guides={[...incidents,...listedExploreGuides.map(g=>({id:g.id,title:g.title,category:g.category,first:g.summary.join(" "),avoid:g.caution,steps:g.steps,light:g.light,done:g.done}))]} savedIds={[...savedIds,...life.values.guides.saved.map(id=>`life:${id}`)]} onToggleSaved={id=>{if(id.startsWith("life:")){if(!life.ready||life.conflicts.guides)return false;const key=id.slice(5),reading=life.values.guides;return life.set("guides",{...reading,saved:reading.saved.includes(key)?reading.saved.filter(v=>v!==key):[...reading.saved,key],updatedAt:Date.now()});}return toggleSaved(id);}} savedReady={savedReady} savedError={savedError} onOpenCollections={id=>openCollection(id||null)} onOpenSavedSource={openCollectionSource} onOpenSavedExplore={postId=>openMiniApp("explore",undefined,undefined,undefined,{explore:{filter:"saved",...(postId?{postId}:{})}})}
      onOpenEntry={(id) => { const [kind, value] = id.split(":"); if(kind==="life"){setGuideSelection(value);openMiniApp("explore");}else if (kind === "app" && appById[liveAppId(value) as MiniAppId]) openMiniApp(value as MiniAppId); else { const guide = incidents.find(item => item.id === value); if (guide) openIncidentPlaybook(guide); } }}
      appearance={appearanceMode} onAppearance={chooseAppearance} onEditProfile={() => setProfileEditorOpen(true)} onOnboarding={startOnboarding} onNotifications={() => openNotifications()} onNotificationSettings={() => openNotifications(true)}
      onSearch={() => { setMenuOpen(false); setOverlay("spotlight"); }}
      onAppLibrary={() => { setMenuOpen(false); setOverlay("library"); }} onIncident={() => openMiniApp("incident")}
      onRecent={() => { setMenuOpen(false); openRecentApps(); }} onCustomize={() => { setMenuOpen(false); setWidgetGalleryOpen(true); }}
      onOpenToday={() => openMiniApp("today")} onOpenChecklist={()=>openChecklist()} quickFavorites={quickFavorites} onToggleQuickFavorite={(id) => { if (appById[id as MiniAppId]) toggleQuickFavorite(id as MiniAppId); }} onReplaceQuickFavorite={(from, to) => { if (appById[from as MiniAppId] && appById[to as MiniAppId]) replaceQuickFavorite(from as MiniAppId, to as MiniAppId); }} tools={QUICK_TOOL_GROUPS}
      lockEnabled={screenLock.enabled} onLock={() => { pinFromSettings.current = true; startScreenLock(); }} onManagePin={(action) => { pinFromSettings.current = true; manageScreenPin(action); }}
      coachVoice={coachVoice} onCoachVoice={changeCoachVoice} coachNotices={coachNoticePrefs} onCoachNotices={changeCoachNotices} noticeCategories={noticePrefs.categories}
      onHomeApps={(tab) => requestHealthExit(() => { setMenuOpen(false); setActiveApp(null); setHomePage(0); setHomeAppsTab(tab); setHomeAppsOpen(true); })}
      unreadCount={unreadNotificationCount} focusArea={actionProfile.focusArea} timeBudget={actionProfile.timeBudget} notify={setToast} /><div className="mini-app-spacer" /></div>
  </section>;

  const renderLockScreen = () => <ScreenLockView controller={screenLock} notifications={lockNotices} total={lockable.length} readIds={lockNotices.filter((group) => group.read).map((group) => group.id)} selectedId={pendingLockNotificationId} onSelectNotification={setPendingLockNotificationId} />;

  const renderOverlay = () => {
    if (overlay === "todayView") return <TodayView key={`today-view:${account.session.account?.id||'guest'}`} ready={hydrated&&clockReady} now={now} items={quickCaptures} unread={unreadNotificationCount}
      appCatalog={miniApps.map(app=>({id:app.id,name:app.shortTitle,subtitle:app.subtitle,icon:<AppGlyph app={app} size="small"/>}))}
      liveActivities={liveActivities.filter(item=>!['day','calendar'].includes(item.kind)).map(item=>({id:item.id,title:item.title,detail:item.detail,time:item.time,app:item.target,icon:<AppGlyph app={appById[item.target]} size="small"/>}))}
      runtimeStats={{
        incident:{value:String(Object.values(incidentTickets).filter(ticket=>!ticket.safe).length),label:"phiếu sự cố đang mở",detail:"Các bước bạn đã đánh dấu",active:Object.values(incidentTickets).some(ticket=>!ticket.safe)},
        coach:{value:String(coachHistory.conversations.filter(conversation=>conversation.messages.some(message=>message.role==='user')).length),label:"cuộc trò chuyện đã lưu",detail:"Trợ lý cho việc tiếp theo"},
        laundry:{value:flowTimer||laundryRunning?formatClock(laundrySeconds):"—",label:flowTimer&&laundrySeconds===0?"chờ kiểm tra máy và lấy đồ":laundryRunning?"hẹn giờ giặt đang chạy":"chưa chạy hẹn giờ",detail:flowTimer?.name||(laundryRunning?laundryType:"Hướng dẫn giặt và chăm đồ"),active:!!flowTimer||laundryRunning},
        pausebuy:{value:buyName.trim()?"1":"0",label:"lựa chọn mua đang cân nhắc",detail:buyName.trim()||"Dừng lại trước khi chốt",active:!!buyName.trim()},
        roommate:{value:String(roommateAgreements.length),label:"quy ước đã chọn",detail:"Các thoả thuận cho không gian chung"},
      }} quickApps={quickFavorites.map(id=>({id,name:appById[id].shortTitle,icon:<AppGlyph app={appById[id]} size="small"/>}))}
      onClose={()=>setOverlay(null)} onNotifications={()=>openNotifications()} onLibrary={()=>setOverlay("library")}
      onCapture={()=>openIdea("Xem nhanh")}
      onUtilities={()=>requestHealthExit(()=>{commitActiveApp(null);setMenuOpen(false);setOverlay(null);setHomePage(2);})}
      onOpen={(id,view)=>{if(view&&openLifeLink(id,view))return;if(appById[id as MiniAppId])openMiniApp(id as MiniAppId,id==='money'?view:undefined,id==='meal'?view as MealView:undefined);}}
      onTask={id=>openMiniApp("tasks",undefined,undefined,undefined,{taskId:id})}
      onReminder={id=>openMiniApp("calendar",undefined,undefined,undefined,{reminderId:id})}
      onChecklist={id=>openChecklist(id)}
      onExplore={launch=>openMiniApp("explore",undefined,undefined,undefined,{explore:launch||{filter:'all'}})}
      onCoach={text=>{openMiniApp("coach");if(text)setCoachInput(text);}}
      onTaskAction={action=>{try{return saveQuickTasks(applyTaskAction(quickCaptures,action).items);}catch{return false;}}}
      onQuickAction={(app,key)=>runAppQuickAction(app as MiniAppId,key)}/>;
    if (overlay === "control") return (
      <ControlCenter appearance={appearanceMode} onAppearance={chooseAppearance} dayMode={dayMode} energy={energy} onDayMode={chooseDayMode}
        focusTime={formatClock(focusSeconds)} focusRunning={focusRunning} focusTask={currentFocusTask.title} focusSound={focusSound} focusState={focusSession?.mode === "focus" ? focusSession.state : undefined} focusAudioActive={focusAudioActive}
        onFocusSound={chooseFocusSound} onToggleFocus={toggleFocusTimer} onOpenFocus={openFocusTask}
        nextTask={nextPendingTask?.title ?? "Mọi việc đã xong"} nextReminder={pendingReminder?.title ?? "Không có mốc sắp tới"}
        onShortcut={(shortcut) => {
          if (shortcut === "capture") { setOverlay(null); openIdea("Trung tâm điều khiển"); }
          else if (shortcut === "saved") openUtilityMenu("saved");
          else { openMiniApp(shortcut); }
        }}
        onCustomize={() => { setOverlay(null); setWidgetGalleryOpen(true); }}
        onSettings={() => openUtilityMenu()}
        onAccount={() => { setOverlay(null); void account.navigate(account.isMember ? "account" : "login"); }}
        lockEnabled={screenLock.enabled} onLock={startScreenLock} onManagePin={manageScreenPin}
        onClose={() => setOverlay(null)} />
    );

    if (overlay === "spotlight") return (
      <div className="system-overlay spotlight-overlay" role="dialog" aria-modal="true" aria-label="Tìm kiếm">
        <div className="spotlight-wallpaper" aria-hidden="true" />
        <div className="spotlight-shell">
          <form className="spotlight-search" onSubmit={(event) => { event.preventDefault(); if (spotlightIncidents[0]) openIncidentPlaybook(spotlightIncidents[0]); else if (spotlightGuides[0]) { setGuideSelection(spotlightGuides[0].id); openMiniApp("explore"); } else if (visibleSpotlightApps[0]) openMiniApp(visibleSpotlightApps[0].id); else if (spotlightExplore[0]) openExploreFound(spotlightExplore[0]); }}>
            <label className="spotlight-search-field">
              <span className="spotlight-search-icon" aria-hidden="true"><Search size={18} /></span>
              <input ref={spotlightInput} value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Tìm việc hoặc tình huống" aria-label="Tìm kiếm trong Tôi Tự Lập" autoComplete="off" enterKeyHint="go" />
              {searchQuery && <button type="button" onClick={() => setSearchQuery("")} aria-label="Xóa nội dung tìm kiếm"><X size={16} /></button>}
            </label>
            <button type="button" className="cancel-search" onClick={() => setOverlay(null)} aria-label="Đóng tìm kiếm"><X size={18} /></button>
          </form>

          <div className="spotlight-scroll">
            {!hasSpotlightQuery && <section className="spotlight-suggestions" aria-label="Gợi ý tìm kiếm nhanh">
              <div className="spotlight-section-label"><span>Gợi ý nhanh</span><span className="spotlight-private" aria-label="Tìm kiếm được xử lý trực tiếp trên thiết bị" title="Từ khóa được lọc trực tiếp trên thiết bị"><LockKeyhole size={12} /> Trên thiết bị</span></div>
              <div className="spotlight-chip-rail">
                {([
                  { label: "Nghi lừa đảo", Icon: ShieldAlert, tone: "coral" },
                  { label: "Mất giấy tờ", Icon: FileText, tone: "violet" },
                  { label: "Xe hỏng", Icon: Wrench, tone: "blue" },
                  { label: "Ăn uống", Icon: CookingPot, tone: "mint" },
                  { label: "Lịch nhỏ", Icon: CalendarDays, tone: "yellow" },
                  { label: "Mất điện thoại", Icon: Smartphone, tone: "ink" },
                ] as const).map(({ label, Icon, tone }) => <button key={label} type="button" onClick={() => setSearchQuery(label)}><span className={`spotlight-chip-icon tone-${tone}`}><Icon size={15} /></span>{label}</button>)}
              </div>
            </section>}

            {hasSpotlightQuery && <div className="spotlight-query-summary" aria-live="polite"><span>{spotlightResultCount > 0 ? `${spotlightResultCount} kết quả phù hợp` : "Chưa có kết quả phù hợp"}</span><small>Cho “{searchQuery.trim()}”</small></div>}

            {spotlightIncidents.length > 0 && <section className="spotlight-results spotlight-playbooks" aria-label="Kết quả sự cố">
              <div className="spotlight-section-label"><span>Ưu tiên an toàn</span><em>{spotlightIncidents.length} playbook</em></div>
              <div className="spotlight-result-card">{spotlightIncidents.map((incident) => { const Icon = incident.Icon; return <button type="button" key={incident.id} onClick={() => openIncidentPlaybook(incident)}><span className={`spotlight-incident-icon tone-${incident.tone}`}><Icon size={20} /></span><div><strong>{incident.title}</strong><small>{incident.first}</small></div><span className="spotlight-row-trailing"><span>Xử lý</span><ChevronRight size={17} /></span></button>; })}</div>
            </section>}

            {spotlightGuides.length>0&&<section className="spotlight-results"><div className="spotlight-section-label"><span>Hướng dẫn dùng ngay</span><em>{spotlightGuides.length} mục</em></div><div className="spotlight-result-card">{spotlightGuides.map(guide=><button key={guide.id} type="button" onClick={()=>{setGuideSelection(guide.id);openMiniApp("explore");}}><BookOpen size={21}/><div><strong>{guide.title}</strong><small>{guide.duration} · {guide.category}</small></div><ChevronRight size={17}/></button>)}</div></section>}
            {spotlightFixes.length>0&&<section className="spotlight-results spotlight-fixes" aria-label="Gỡ rối nhanh"><div className="spotlight-section-label"><span>Gỡ rối nhanh</span><em>{spotlightFixes.length} bài</em></div><div className="spotlight-result-card">{spotlightFixes.map(fix=><button key={fix.ref} type="button" onClick={()=>openMiniApp("fixes",undefined,undefined,undefined,{quickView:"fix:"+fix.ref})}><Wrench size={21}/><div><strong>{fix.title}</strong><small>{fix.steps.length} bước · {spotlightFixData?.fixGroupLabel(fix.group)}</small></div><ChevronRight size={17}/></button>)}</div></section>}
            {(visibleSpotlightApps.length > 0 || spotlightIncidents.length === 0 && !spotlightExplore.length) && <section className="spotlight-results spotlight-app-results" aria-label="Kết quả ứng dụng và công cụ">
              <div className="spotlight-section-label"><span>{hasSpotlightQuery ? "Ứng dụng & công cụ" : "Gợi ý từ Cò Vàng"}</span>{visibleSpotlightApps.length > 0 && <em>{visibleSpotlightApps.length} mục</em>}</div>
              {visibleSpotlightApps.length > 0 && <div className="spotlight-result-card">{visibleSpotlightApps.map((app) => <button type="button" key={app.id} onClick={() => openMiniApp(app.id)}><AppGlyph app={app} size="small" /><div><strong>{app.title}</strong><small>{app.subtitle}</small></div><span className="spotlight-row-trailing"><span>Mở</span><ChevronRight size={17} /></span></button>)}</div>}
              {!spotlightIncidents.length && !visibleSpotlightApps.length && !spotlightGuides.length && <div className="empty-search"><span className="empty-search-icon"><Search size={24} /></span><strong>Chưa tìm thấy “{searchQuery.trim()}”</strong><span>Thử viết ngắn hơn hoặc chọn một tình huống gần nhất.</span><div className="empty-search-actions"><button type="button" onClick={() => setSearchQuery("Mất giấy tờ")}>Mất giấy tờ</button><button type="button" onClick={() => setSearchQuery("Tiền trọ")}>Tiền trọ</button><button type="button" onClick={() => setSearchQuery("Giặt đồ")}>Giặt đồ</button></div></div>}
            </section>}
            {spotlightExploreShown.length>0&&<section className="spotlight-results spotlight-explore" aria-label="Kết quả trong Khám phá"><div className="spotlight-section-label"><span>Khám phá</span><em>{spotlightExplore.length} món</em></div><div className="spotlight-result-card">{spotlightExploreShown.map(entry=><button key={entry.id} type="button" onClick={()=>openExploreFound(entry)}><img src={entry.art} alt="" width={40} height={40} loading="lazy"/><div><strong>{entry.title}</strong><small>{entry.meta}</small></div><ChevronRight size={17}/></button>)}{spotlightExplore.length>spotlightExploreShown.length&&<button type="button" className="spotlight-explore-all" onClick={()=>openMiniApp("explore",undefined,undefined,undefined,{explore:{search:searchQuery.trim()}})}>Xem thêm trong Khám phá</button>}</div></section>}
          </div>
        </div>
      </div>
    );

    if (overlay === "library") return (
      <AppLibrary key={navigationOwner} apps={miniApps} groups={appLibraryGroups} query={libraryQuery}
        onQueryChange={setLibraryQuery} onOpen={openMiniApp} onQuickActions={setQuickActionApp}
        scrollMemory={libraryScrollMemory.current.value}
        onClose={() => {setOverlay(null); setLibraryQuery("");}}
        renderGlyph={app => <AppGlyph app={app} size="small"/>}/>
    );

    if (overlay === "switcher") return (
      <RecentScreenBoundary onRetry={() => recentScreenCache.current.screens.clear()} fallback={(retry) => <RecentAppsUnavailable onRetry={retry} onClose={() => setOverlay(null)} />}>
        <RecentApps recents={recents} setRecents={setRecents} screens={recentScreenCache.current.screens} owner={navigationOwner} loadScreen={loadRecentScreen} onOpen={openMiniApp} onClose={() => setOverlay(null)} />
      </RecentScreenBoundary>
    );

    if (noticeSettingsOpen) return (
      <div className="system-overlay notifications-overlay notice-settings-overlay" role="dialog" aria-modal="true" aria-label="Cài đặt thông báo" onKeyDown={keepFocusInNotices}>
        <div className="notification-wallpaper" />
        <NoticeSettings onExit={() => { setNoticeSettingsOpen(false); window.requestAnimationFrame(() => noticeHeading.current?.focus({ preventScroll: true })); }} settings={noticePrefs} onSettings={setNoticePrefs} appLook={(app) => appById[app as MiniAppId]}
          quiet={life.values.diary.quiet} coach={coachNoticePrefs} onCoach={changeCoachNotices}
          onQuiet={(quiet) => { if (!life.ready || life.conflicts.diary || !life.set("diary", { ...life.values.diary, updatedAt: Date.now(), quiet })) setToast("Chưa lưu được giờ yên lặng. Bạn thử lại nhé."); }} />
      </div>
    );
    return (
      <div className="system-overlay notifications-overlay" role="dialog" aria-modal="true" aria-label="Trung tâm thông báo" onKeyDown={keepFocusInNotices}>
        <div className="notification-wallpaper" />
        <header className="notice-header">
          <div className="notice-heading"><span className="notice-emblem"><Bell size={21} strokeWidth={2} /></span><h1 ref={noticeHeading} tabIndex={-1}>Thông báo</h1></div>
          <div className="notice-header-actions">
            <button type="button" className="notice-settings-open" onClick={openNoticeSettings} aria-label="Cài đặt thông báo"><Settings size={20} aria-hidden="true" /></button>
            <button type="button" className="notice-close" onClick={() => setOverlay(null)} aria-label="Đóng thông báo"><X size={20} /></button>
          </div>
        </header>
        <section className={`notice-summary ${unreadNotificationCount === 0 ? "is-clear" : ""}`} aria-label="Tổng quan thông báo">
          <div className="notice-summary-date"><span>HÔM NAY</span><span>{new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "numeric", month: "long", timeZone: APP_TIME_ZONE }).format(now)}</span></div>
          <div className="notice-summary-row">
            <div className="notice-summary-count">
              <strong>{unreadNotificationCount}</strong>
              <span>{unreadNotificationCount > 0 ? "thông báo chưa xem" : "thông báo mới"}</span>
            </div>
            {unreadNotificationCount > 0
              ? <button type="button" className="notice-summary-action" onClick={markAllNotificationsRead}><CheckCircle2 size={17} /><span>Đánh dấu đã xem</span></button>
              : <span className="notice-summary-done"><CheckCircle2 size={17} /> Đã xem tất cả</span>}
          </div>
        </section>
        <div className="notification-center-scroll" role="region" aria-label="Danh sách thông báo" tabIndex={0}>
          {(["Đang diễn ra", "Bây giờ", "Nhắc nhẹ"] as NotificationGroup[]).map((group) => {
            const items = byUrgency(visibleNotifications.filter((item) => item.group === group));
            if (!items.length) return null;
            const unreadInGroup = items.filter((item) => !noticeRead(item)).length;
            return <section className="notification-group" key={group}>
              <header><h2>{group}</h2><span>{unreadInGroup ? `${unreadInGroup} chưa xem` : `${items.length} thông báo`}</span></header>
              <div>{items.map((item) => { const Icon = item.Icon; const read = noticeRead(item); return <article key={item.id} className={`${read ? "read" : "unread"}${noticeCanAct(item) ? " has-actions" : ""}${snoozeMenuFor === item.id ? " has-menu" : ""}`}>
                <button type="button" className="notification-main" onClick={() => openNotification(item)} aria-label={noticeLabel(item, read, noticeDay)}>
                  <span className={`notification-symbol tone-${item.tone}`}><Icon size={21} strokeWidth={1.9} /></span>
                  <span className="notification-content"><small><span>{item.time}</span>{item.late ? <em className="notification-late">Trễ {item.late} ngày</em> : null}</small><strong>{item.title}{!read && <i className="notification-unread-dot" aria-hidden="true" />}</strong><span>{item.note}</span></span>
                  <ChevronRight size={17} className="notification-chevron" aria-hidden="true" />
                </button>
                <button type="button" className="notification-dismiss" onClick={() => dismissNotification(item)} aria-label={`Gỡ thông báo ${item.title}`} title="Gỡ thông báo"><X size={16} /></button>
                {noticeCanAct(item) && <div className="notice-actions">
                  <button type="button" className="notice-chip is-done" onClick={() => finishNotice(item)} aria-label={`Xong: ${item.title}`}><span><Check size={15} strokeWidth={2.6} aria-hidden="true" />Xong</span></button>
                  <span className="notice-snooze">
                    <button type="button" className="notice-chip" onClick={() => setSnoozeMenuFor((current) => current === item.id ? null : item.id)} aria-haspopup="menu" aria-expanded={snoozeMenuFor === item.id} aria-label={`Nhắc lại sau: ${item.title}`}><span><AlarmClock size={15} strokeWidth={2.3} aria-hidden="true" />Nhắc lại sau</span></button>
                    {snoozeMenuFor === item.id && <>
                      <button type="button" className="notice-menu-backdrop" tabIndex={-1} aria-label="Đóng lựa chọn nhắc lại" onClick={() => setSnoozeMenuFor(null)} />
                      <div className="notice-snooze-menu" role="menu" aria-label={`Nhắc lại ${item.title}`} onKeyDown={moveInSnoozeMenu}>
                        <b aria-hidden="true">Nhắc lại</b>
                        {snoozeChoices(now.getTime()).map((choice, index) => <button key={choice.key} type="button" role="menuitem" autoFocus={index === 0} onClick={() => snoozeNotice(item, choice)}><span>{choice.label}</span><em>{choice.time}</em></button>)}
                      </div>
                    </>}
                  </span>
                </div>}
              </article>; })}</div>
            </section>;
          })}
          {!visibleNotifications.length && <section className="notification-empty"><span><CheckCircle2 size={26} /></span><strong>{notificationDismissed.length > 0 ? "Không còn thông báo nào" : "Chưa có thông báo nào"}</strong><p>{notificationDismissed.length > 0 ? "Thông báo đã gỡ có thể khôi phục bên dưới." : "Lời nhắc và việc tới hạn của bạn sẽ hiện ở đây."}</p></section>}
          <section className="notification-privacy"><LockKeyhole size={18} /><div><strong>Quản lý riêng tư</strong><small>Trạng thái đã xem và đã gỡ được lưu cùng dữ liệu ứng dụng.</small></div><span className="notification-privacy-actions">{notificationDismissed.length > 0 && <button type="button" onClick={() => setNotificationDismissed([])}>Khôi phục</button>}<button type="button" onClick={openNoticeSettings} aria-label="Cài đặt thông báo"><Settings size={16} aria-hidden="true" />Cài đặt</button></span></section>
        </div>
      </div>
    );
  };

  return (
    <main className="os-page">
      <div className="device-shadow" />
      <div data-theme={isDarkAppearance ? "dark" : "light"} className={`iphone-shell ${activeApp || menuOpen ? "app-is-open" : ""} ${isLocked ? "is-locked" : ""} ${screenLock.flow ? "has-pin-flow" : ""}${islandItem ? " has-island-alert" : ""}`}>
        <CommunityActivityTracker enabled={hydrated&&!isLocked&&!screenLock.flow&&!account.accountScreen&&!onboardingOpen}/>
        {hydrated && clockReady && <NoticeSources today={noticeDay} items={quickCaptures} now={Math.floor(now.getTime() / 60000) * 60000} onAlerts={setNoticeAlerts} />}
        <div className="account-underlay" inert={!isLocked && !screenLock.flow && (account.accountScreen !== null || onboardingOpen)}>
        <AppUtilityBar isDark={isDarkAppearance} unreadCount={bellNotificationCount} quiet={noticeQuiet} disabled={isLocked || Boolean(screenLock.flow)} onControl={() => { setIslandOpen(false); setOverlay("control"); }} onHome={goHome} onNotifications={() => { setIslandOpen(false); openNotifications(); }} onToggleAppearance={() => { setIslandOpen(false); chooseAppearance(isDarkAppearance ? "light" : "dark"); }} />
        {!isLocked && !screenLock.flow && <LiveIsland
          activities={liveActivities}
          activeIndex={liveActivityIndex}
          expanded={islandOpen}
          onToggle={() => setIslandOpen((current) => !current)}
          onNext={nextLiveActivity}
          onOpen={openLiveActivity}
          focusSession={overlay || account.accountScreen || onboardingOpen ? null : focusIslandSession}
          focusNavigationKey={`${navigationOwner}:${activeApp ?? "home"}:${activeView ?? ""}:${menuOpen}`}
          focusCollapseRef={focusCollapseRef}
          onFocusCommand={focusCommand}
          focusAnswers={taskFocus.answers}
          focusAskClosedRef={focusAskClosedRef}
        />}
        {islandItem && <NoticeIslandAlert eyebrow={islandItem.reminder ? `Đến giờ · ${islandItem.reminder.time}` : "Nhắc lại"} title={islandItem.title}
          note={islandItem.reminder ? "Lời nhắc trong Lịch" : islandItem.note}
          onLater={() => setIslandClosed((current) => [...current, islandItem.id])}
          onOpen={() => { setIslandClosed((current) => [...current, islandItem.id]); openNotification(islandItem); }} />}
{isLocked ? renderLockScreen() : screenLock.flow ? <PinSetupView controller={screenLock} onCancel={() => { screenLock.cancelFlow(); if (!pinFromSettings.current) setOverlay("control"); pinFromSettings.current = false; }} /> : menuOpen ? renderUtilityMenu() : activeApp ? <section ref={miniAppScreenRef} data-recent-app={activeApp} data-coach-private={activeApp==="coach"&&coachPrivate?"true":undefined} className={`mini-app-screen app-${activeApp}`}><MiniAppHeader app={activeApp === "homecare" && houseCanGoBack ? {...appById.homecare,title:"Bàn làm việc",subtitle:"Decor · Nhà ở"} : activeApp === "profile" ? { ...appById.profile, subtitle: "Trang cá nhân" } : appById[activeApp]} onClose={goHome} homeExit={showAppBack || unifiedAppHeader} centered={unifiedAppHeader || undefined} closeLabel="Thoát về Màn hình chính" leading={showAppBack ? <button type="button" className="round-icon-button app-header-back" aria-label={appBackLabel} title={appBackLabel} disabled={activeApp === "profile" && profileBackDisabled} onClick={handleAppBack}><ChevronLeft size={23} aria-hidden="true" /></button> : undefined} onMore={() => {if(activeApp==="coach"){cancelCoachDictation();coachInputRef.current?.blur();setCoachMoreOpen(open=>!open);}else setQuickActionApp(activeApp);}} moreLabel={activeApp==="coach"?"Tuỳ chọn Trợ lý":undefined} moreExpanded={activeApp==="coach"&&coachMoreOpen} toolAction={HEADER_TOOL_APPS[activeApp] ? <button type="button" className="round-icon-button app-header-search" aria-label={HEADER_TOOL_APPS[activeApp].search} title="Tìm kiếm" onClick={() => requestAppTool(activeApp, "search")}><Search size={21} aria-hidden="true" /></button> : undefined} trailing={activeApp === "profile" ? <button className="round-icon-button" aria-label="Cài đặt và hoạt động" onClick={() => openUtilityMenu()}><Settings size={21} /></button> : activeApp === "incident" ? <button className="round-icon-button danger-button" aria-label="Danh bạ trợ giúp" onClick={() => setHelpOpen(true)}><ShieldAlert size={20} /></button> : undefined} />{activeApp==="coach"&&<div className="coach-toolbar-host" ref={setCoachToolbarHost} data-hidden={coachBarHidden&&coachMessages.length>0||undefined} inert={coachBarHidden&&coachMessages.length>0}/>}{activeApp==="coach"&&coachMoreOpen&&<CoachUi.CoachMoreMenu thread={coachOpenThread} previous={coachPrevious} privateMode={coachPrivate} newsUnseen={coachNewsUnseen(coachNewsSeen)} noticeCount={coachNoticeCount(coachNoticePrefs)} voiceLabel={coachVoiceLabel} historyCount={coachHistory.conversations.length} oldCount={coachOldCount} now={coachContext.at} onClose={closeCoachMore} {...coachMoreActions}/>}{activeApp==="coach"&&coachTourOn&&<CoachUi.CoachTour selector=".mini-app-screen.app-coach" onClose={()=>setCoachTourOn(false)}/>}{activeApp==="coach"&&coachSheet==="tips"&&<CoachUi.CoachTipsSheet onClose={closeCoachSheet} onPick={text=>{setCoachSheet(null);setCoachInput(text);coachInputRef.current?.focus();}}/>}{activeApp==="coach"&&coachSheet==="notices"&&<CoachUi.CoachNoticesSheet settings={coachNoticePrefs} onChange={changeCoachNotices} onClose={closeCoachSheet}/>}{activeApp==="coach"&&coachSheet==="voice"&&<CoachUi.CoachVoiceSheet settings={coachVoice} onChange={changeCoachVoice} onClose={closeCoachSheet}/>}{activeApp==="coach"&&coachSheet==="news"&&<CoachUi.CoachNewsSheet onClose={closeCoachSheet} onTry={askCoachFromSheet}/>}{activeApp==="coach"&&coachSheet==="today"&&<CoachUi.CoachTodaySheet summary={coachTodayInfo} dayLabel={new Intl.DateTimeFormat("vi-VN",{weekday:"long",day:"numeric",month:"long",timeZone:APP_TIME_ZONE}).format(coachContext.at).replace(/^./,letter=>letter.toLocaleUpperCase("vi-VN"))} privateMode={coachPrivate} onAsk={askCoachFromSheet} onOpenData={openCoachDataPanel} onClose={closeCoachSheet}/>}{activeApp==="coach"&&coachSheet==="data"&&<CoachUi.CoachDataUseSheet watching={coachDataInfo.watching} ready={coachDataInfo.ready} off={coachDataInfo.off} accountSaved={!!account.session.account} onOpenData={openCoachDataPanel} onClose={closeCoachSheet}/>}{activeApp==="coach"&&coachSheet==="rename"&&coachOpenConversation&&<CoachUi.CoachRenameSheet key={coachOpenConversation.id} title={coachThreadTitle(coachOpenConversation)} named={!!coachOpenConversation.name} onSave={name=>{const ok=renameCoachThread(coachOpenConversation.id,name);setCoachSheet(null);setToast(ok?"Đã đổi tên cuộc này":"Chưa đổi được tên. Bạn thử lại nhé.");}} onClose={closeCoachSheet}/>}{coachSheet==="delete"&&coachOpenConversation&&<CoachUi.CoachDeleteSheet title={coachThreadTitle(coachOpenConversation)} onCopy={()=>copyCoachThread(coachOpenConversation,true)} onConfirm={()=>{const ok=deleteCoachConversation(coachOpenConversation.id);setCoachSheet(null);setToast(ok?"Đã xóa cuộc trò chuyện":"Chưa xóa được. Bạn thử lại nhé.");}} onClose={closeCoachSheet}/>}{coachSheet==="cleanup"&&<CoachUi.CoachCleanupSheet count={coachOldCount} onDownload={downloadCoachHistory} onConfirm={()=>{const removed=clearOldCoachThreads();setCoachSheet(null);setToast(removed?"Đã dọn "+removed+" cuộc cũ":"Chưa có cuộc nào cũ hơn 30 ngày");}} onClose={closeCoachSheet}/>}<div className="mini-app-scroll" ref={node=>{miniAppScrollRef.current=node;coachScrollRef.current=activeApp==="coach"?node:null;}} onScroll={event=>{if(activeApp!=="coach")return;const el=event.currentTarget;rememberCoachView(assistantOwner,coachHistory.activeId,{scrollTop:el.scrollTop});const bar=coachBarStep(coachBarRef.current,{top:el.scrollTop,max:el.scrollHeight-el.clientHeight,now:event.timeStamp,active:coachMessages.length>0});coachBarRef.current=bar;if(bar.hidden!==coachBarHidden)setCoachBarHidden(bar.hidden);}}>{renderMiniApp(activeApp)}{actionProfile.historyEnabled&&((activeApp==="mood"&&moodView==="home")||(activeApp==="homecare"&&houseView==="home"&&!houseCanGoBack)||(activeApp==="money"&&financeView==="home"))&&<SurveyContext key={`survey:${account.session.account?.id||"guest"}:${activeApp}`} tool={activeApp}/>}<div className="mini-app-spacer" /></div>{activeApp==="coach"&&(()=>{const composer=<CoachUi.CoachComposer value={coachInput} onChange={setCoachInput} onSend={sendCoach} onVoice={toggleVoiceInput} listening={isListening} ready={coachContext.ready} inputRef={coachInputRef} contextHostRef={setCoachContextHost} suggestHostRef={setCoachSuggestHost} floatHostRef={setCoachFloatHost} banner={coachEditingMessage||coachQuote?<>{coachQuote&&<div className="cg-quote-chip" role="status"><Quote size={16} aria-hidden="true"/><span>{coachQuote.text}</span><button type="button" aria-label="Bỏ đoạn trích" onClick={()=>{setCoachQuote(null);coachInputRef.current?.focus();}}><X size={15} aria-hidden="true"/></button></div>}{coachEditingMessage&&<div className="cg-edit-banner" role="status"><Pencil size={16} aria-hidden="true"/><span>Đang sửa câu hỏi{coachEditingAt?" lúc "+new Intl.DateTimeFormat("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",hour:"2-digit",minute:"2-digit"}).format(coachEditingAt):""}</span><button type="button" onClick={cancelCoachEdit}>Hủy</button></div>}</>:undefined} variant={coachStartHost?"start":"chat"} placeholder={coachQuick?coachQuickTool(coachQuick)!.placeholder:coachAttached.length?"Hỏi về mục đính kèm…":coachStartHost?"Nhắn cho Cò Vàng…":coachPrivate?"Nhắn riêng tư…":"Nhắn tiếp…"} hasAttachments={!coachQuick&&!coachPrivate&&coachAttached.length>0} attachments={coachQuick?<CoachUi.CoachQuickChip id={coachQuick} onRemove={()=>setCoachQuick(null)}/>:!coachPrivate&&coachAttached.length>0?<div className="cg-composer-attached" role="group" aria-label="Mục đính kèm cho câu hỏi">{coachAttached.map(item=><CoachUi.CoachAttachmentCard key={item.appId+':'+item.recordId} item={item} onRemove={()=>setCoachAttached(current=>current.filter(row=>row.appId!==item.appId||row.recordId!==item.recordId))}/>)}</div>:undefined}/>;return coachStartHost?createPortal(composer,coachStartHost):composer;})()}</section> : renderHome()}
        {!isLocked && !screenLock.flow && activeApp==="coach" && coachHistoryOpen && <CoachUi.CoachHistoryPanel items={coachHistoryItems} activeId={coachHistory.activeId} at={Math.max(coachContext.at,...coachHistory.conversations.map(item=>item.updatedAt))} onClose={()=>setCoachHistoryOpen(false)} onNew={startNewCoachConversation} onSelect={selectCoachConversation} onDelete={deleteCoachConversation} onPin={pinCoachThread} onRename={renameCoachThread} textOf={coachThreadText} oldCount={oldCoachConversations(coachHistory,coachContext.at).length} onClearOld={clearOldCoachThreads} onClearAll={clearAllCoachThreads}/>}
        {!isLocked && !screenLock.flow && !menuOpen && !activeApp && !overlay && <><nav className="os-dock" aria-label="Dock Tôi Tự Lập">{(["today", "tasks", "coach", "explore", "profile"] as MiniAppId[]).map((id) => <button key={id} onClick={() => openMiniApp(id)} aria-label={`Mở ${appById[id].shortTitle}`}><AppGlyph app={appById[id]} size="small" /><span>{appById[id].shortTitle}</span></button>)}</nav></>}
        {!isLocked && !screenLock.flow && overlay && renderOverlay()}
        {!isLocked && !screenLock.flow && homeCardTool?.owner===navigationOwner && <HomeCardTools key={`${navigationOwner}:${homeCardTool.kind}`} kind={homeCardTool.kind} items={quickCaptures} onClose={()=>setHomeCardTool(null)} onOpenTask={id=>{if(navigationOwnerRef.current!==navigationOwner)return;setHomeCardTool(null);openMiniApp('tasks',undefined,undefined,undefined,id?{taskId:id}:undefined);}} onSave={item=>{
          if(!hydrated||navigationOwnerRef.current!==navigationOwner||homeCardTool.owner!==navigationOwner)return false;
          try{const next=applyTaskAction(quickCaptures,{type:'save',item});if(!saveQuickTasks(next.items))return false;setHomeCardTool(null);setToast('Đã lưu vào Việc.');openMiniApp('tasks',undefined,undefined,undefined,{taskId:item.id});return true;}catch(error){setToast(error instanceof Error?error.message:'Chưa lưu được bản ghi.');return false;}
        }}/>}
        {!isLocked && !screenLock.flow && taskProposal && <Suspense fallback={null}><TaskPanel key={taskProposal.id} titles={taskProposal.titles} source={taskProposal.source} existingTitles={quickCaptures.filter(i=>!i.deletedAt).map(i=>i.text)} onClose={()=>setTaskProposal(null)} onConfirm={titles=>{
          if(appliedProposal.current===taskProposal.id)return;
          if(quickCaptures.length+titles.length>1000){setToast("Khay việc đã đầy. Hãy xuất và dọn dữ liệu trước khi thêm.");return;}
          const entries=titles.map((text,index)=>({id:`action-${taskProposal.id}-${index}`,text,createdAt:new Intl.DateTimeFormat("vi-VN",{hour:"2-digit",minute:"2-digit",timeZone:APP_TIME_ZONE}).format(new Date()),promoted:true,done:false,source:taskProposal.source}));
          if(JSON.stringify([...entries,...quickCaptures]).length>140000){setToast("Khay việc đã đầy. Hãy xuất và dọn dữ liệu trước khi thêm.");return;}
          appliedProposal.current=taskProposal.id;
          setQuickCaptures(current=>[...entries,...current]);setTaskReceipt(entries.map(e=>e.id));setTaskProposal(null);openMiniApp("tasks");setToast(`Đã thêm ${entries.length} việc, chưa đặt hạn.`);
        }}/></Suspense>}
        {!isLocked && !screenLock.flow && taskSheet && <div className="sheet-backdrop" onClick={() => setTaskSheet(null)}><section className="ios-sheet task-sheet" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}><span className="sheet-grabber" /><header><div className={`sheet-icon tone-${taskSheet.tone}`}><taskSheet.Icon size={24} /></div><div><span>{taskSheet.eyebrow}</span><h2>{taskSheet.title}</h2></div><button onClick={() => setTaskSheet(null)}><X size={19} /></button></header><div className="sheet-meta"><span><Clock3 size={15} /> {taskSheet.duration}</span><span><Zap size={15} /> {taskSheet.energy}</span></div><div className="done-when"><span>ĐỦ XONG KHI</span><p>{taskSheet.doneWhen}</p></div><ol>{taskSheet.steps.map((step, index) => <li key={step}><span>{index + 1}</span><p>{step}</p></li>)}</ol><div className="light-version"><Lightbulb size={19} /><p><span>Nếu hôm nay quá mệt</span>{taskSheet.lightVersion}</p></div><div className="sheet-actions"><button onClick={() => { setTaskSheet(null); setToast("Đã đóng gợi ý. Chưa thay đổi hạn hoặc tạo lời nhắc."); }}>Để sau</button><button className="primary" onClick={() => { toggleTask(taskSheet.id); setTaskSheet(null); setToast(completed.includes(taskSheet.id) ? "Đã mở lại việc" : "Xong vừa đủ rồi"); }}>{completed.includes(taskSheet.id) ? "Mở lại" : "Xong vừa đủ"}</button></div></section></div>}
        {!isLocked && !screenLock.flow && !account.accountScreen && !onboardingOpen && !overlay && !menuOpen && activeApp==='incident' && incidentScreen.kind==='list' && incidentSearchOpen && <IncidentSearchDialog key={navigationOwner} tickets={incidentTickets} onClose={()=>setIncidentSearchOpen(false)} onIncident={(incident,tab,branchId,guideTarget)=>{setIncidentSearchOpen(false);openIncidentPlaybook(incident,tab,branchId,guideTarget);}} onTool={tool=>{setIncidentSearchOpen(false);if(tool.target.kind==='help')setHelpOpen(true);else if(tool.target.kind==='app')openMiniApp(tool.target.app);}}/>}
        {!isLocked && !screenLock.flow && helpOpen && <HelpDirectory onClose={()=>setHelpOpen(false)}/>}
        {!isLocked && !screenLock.flow && widgetGalleryOpen && <div className="sheet-backdrop widget-gallery-backdrop" onClick={() => setWidgetGalleryOpen(false)}><section className="ios-sheet widget-gallery-sheet" role="dialog" aria-modal="true" aria-label="Thư viện widget" onClick={(event) => event.stopPropagation()}><span className="sheet-grabber" /><header><div className="sheet-icon tone-violet"><Settings2 size={24} /></div><div><span>THẺ MÀN HÌNH CHÍNH</span><h2>Tùy chỉnh Màn hình chính</h2></div><button onClick={() => setWidgetGalleryOpen(false)}><X size={19} /></button></header><section className="widget-gallery-hero"><div><span>GÓC NHÌN ĐỜI SỐNG</span><h3>Xem gọn điều cần, mở đúng nơi.</h3><p>{activeWidgets.length}/{widgetCatalog.length} thẻ đang ở trên màn hình chính.</p></div><div className="widget-gallery-orbit"><i /><i /><i /><strong>{activeWidgets.length}</strong></div></section><div className="widget-gallery-list">{widgetCatalog.map((item) => { const enabled = activeWidgets.includes(item.id); return <article key={item.id}><span className={`tone-${item.tone}`}><item.Icon size={20} /></span><div><strong>{item.title}</strong><small>{item.note}</small></div>{enabled && <button className="widget-front-action" onClick={() => moveWidgetToFront(item.id)}>Lên đầu</button>}<button className={`widget-toggle-action ${enabled ? "enabled" : ""}`} onClick={() => toggleWidget(item.id)} aria-label={enabled ? `Ẩn ${item.title}` : `Thêm ${item.title}`}>{enabled ? <Check size={17} /> : <Plus size={17} />}</button></article>; })}</div><div className="sheet-actions"><button onClick={() => setActiveWidgets(defaultHomeWidgets)}>Khôi phục</button><button className="primary" onClick={() => { setWidgetGalleryOpen(false); setHomeEditing(false); setToast("Đã lưu Màn hình chính"); }}>Xong</button></div></section></div>}
        {!isLocked && !screenLock.flow && ideaOpen && <PaperNoteDialog value={ideaDraft} onChange={setIdeaDraft} onClose={() => setIdeaOpen(false)} onSave={note => hydrated && clockReady && saveWidgetIdea(note, ideaSource)} onSaved={() => { setIdeaDraft(emptyPaperNote()); setIdeaOpen(false); setToast("Đã lưu ý tưởng vào Ghi chú."); }} />}
        {!isLocked && !screenLock.flow && profileEditorOpen && <div className="sheet-backdrop profile-editor-backdrop" onClick={() => setProfileEditorOpen(false)}><section className="ios-sheet profile-editor-sheet" role="dialog" aria-modal="true" aria-label="Sửa Hồ sơ hành động" onClick={(event) => event.stopPropagation()}><span className="sheet-grabber" /><header><div className="sheet-icon tone-violet"><Settings2 size={24} /></div><div><span>HỒ SƠ HÀNH ĐỘNG</span><h2>App đang dựa vào điều gì?</h2></div><button onClick={() => setProfileEditorOpen(false)}><X size={19} /></button></header><p className="profile-editor-intro">Đây là lựa chọn hỗ trợ, không phải bài kiểm tra tính cách. Bạn có thể bỏ bất kỳ mục nào.</p><section className="profile-editor-group"><span>ĐANG MUỐN LO</span><div>{["Việc sinh hoạt", "Chuẩn bị & soạn đồ", "Ra quyết định", "Việc đang chiếm chỗ trong đầu", "Không muốn lưu"].map((item) => <button key={item} className={actionProfile.focusArea === item ? "active" : ""} onClick={() => setActionProfile((current) => ({ ...current, focusArea: item }))}>{item}{actionProfile.focusArea === item && <Check size={15} />}</button>)}</div></section><section className="profile-editor-group"><span>THỜI GIAN THƯỜNG PHÙ HỢP</span><div>{["2 phút", "5 phút", "10 phút", "15+ phút", "Không muốn lưu"].map((item) => <button key={item} className={actionProfile.timeBudget === item ? "active" : ""} onClick={() => setActionProfile((current) => ({ ...current, timeBudget: item }))}>{item}{actionProfile.timeBudget === item && <Check size={15} />}</button>)}</div></section><section className="profile-editor-group"><span>CÁCH APP HỖ TRỢ</span><div>{["Nhẹ và rõ", "Thẳng và ngắn", "Chỉ dữ kiện", "Chỉ trả lời khi hỏi"].map((item) => <button key={item} className={actionProfile.supportStyle === item ? "active" : ""} onClick={() => setActionProfile((current) => ({ ...current, supportStyle: item }))}>{item}{actionProfile.supportStyle === item && <Check size={15} />}</button>)}</div></section><div className="profile-history-row"><span className="tone-mint"><LockKeyhole size={18} /></span><div><strong>Dùng lịch sử của tôi để đề xuất</strong><small>Tắt mục này không xóa việc hoặc ghi chú đã lưu.</small></div><Toggle label="Dùng lịch sử của tôi" enabled={actionProfile.historyEnabled} onToggle={() => setActionProfile((current) => ({ ...current, historyEnabled: !current.historyEnabled }))} /></div><div className="profile-editor-actions"><button onClick={() => { setProfileEditorOpen(false); startOnboarding(); }}>Xem lại giới thiệu</button><button className="primary" onClick={() => { setProfileEditorOpen(false); setToast("Đã cập nhật Hồ sơ hành động"); }}>Xong</button></div></section></div>}
        {!isLocked&&!screenLock.flow&&collectionRecord?.owner===navigationOwner&&<CollectionRecordDialog source={collectionRecord.source} onClose={()=>setCollectionRecord(null)} onContinue={continueCollectionRecord}/>}
        {!isLocked && !screenLock.flow && quickActionApp && <AppQuickActionPanel key={quickActionApp} app={appById[quickActionApp]} icon={<AppGlyph app={appById[quickActionApp]}/>} onAction={key=>runAppQuickAction(quickActionApp,key)} onClose={()=>setQuickActionApp(null)}/>}
        <MotionTouch />
        </div>
        {/* Lời báo nằm ngoài lớp bị khoá khi có bảng mở, để nút Hoàn tác vẫn bấm được trong lúc bảng còn đó. */}
        {!isLocked && !screenLock.flow && toast && <div className="ios-toast" role="status" data-wallet={moneyNote?.text === toast || undefined}><CheckCircle2 size={19} /><span>{toast}</span>{toastAction && <button type="button" className="ios-toast-action" onClick={runToastAction}>{toastAction.label}</button>}</div>}
        {!isLocked && !screenLock.flow && !account.accountScreen && onboardingOpen && <OnboardingScreen isMember={account.isMember} onSkip={closeOnboarding} onFinish={finishOnboarding} />}
        {!isLocked && !screenLock.flow && account.accountScreen && <AccountPanel onProfile={() => { account.closeAccount(); setMenuOpen(false); setActiveApp("profile"); }} onData={() => { account.closeAccount(); openUtilityMenu("data"); }} onSaved={() => { account.closeAccount(); openUtilityMenu("saved"); }} />}
        {!isLocked && !screenLock.flow && !account.accountScreen && <AccountSyncNotice />}
        {!isLocked&&!screenLock.flow&&!onboardingOpen&&<SystemBackGesture contextKey={`${navigationOwner}:${activeApp}:${activeView}:${homePage}:${menuOpen}:${personalView}:${overlay}:${account.accountScreen}`} onBack={handleSystemBack}/>}
      </div>
      <p className="desktop-gesture-note">Vuốt ngang: 3 trang Màn hình chính · vuốt mép trái sang phải: Trở về · nút lưới: App Library · nút lịch sử: Hoạt động gần đây</p>
    </main>
  );
}
