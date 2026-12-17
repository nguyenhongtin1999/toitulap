// K4: mọi phần giao diện của Trợ lý nằm trong một gói riêng.
// Trang chính không nhập tệp này trực tiếp: app/coach-ui-loader.tsx tải nó khi máy rảnh hoặc khi mở Trợ lý.
export {CoachWorkspace,CoachAttachmentCard,CoachQuickChip} from './coach-workspace';
export {CoachComposer} from './coach-composer';
export {CoachHistoryPanel} from './coach-history-panel';
export {CoachMoreMenu} from './coach-more-menu';
export {CoachCleanupSheet,CoachDataUseSheet,CoachDeleteSheet,CoachNewsSheet,CoachNoticesSheet,CoachRenameSheet,CoachTipsSheet,CoachTodaySheet,CoachVoiceSheet} from './coach-more-sheets';
export {CoachTour} from './coach-tour';
