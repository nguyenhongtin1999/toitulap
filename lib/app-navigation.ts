import type {ChecklistLocation} from './checklist-navigation';
import type {ClothingReturnView} from './wardrobe-navigation';

export type AppRoute<AppId extends string = string> = {
  app: AppId | null;
  homePage: number;
  view?: string;
  entryView?: string;
  scrollTop: number;
  checklist?:ChecklistLocation;
  /** Đang ở trang Khám phá của Màn hình chính: ứng dụng mở từ đó có nút trở về đúng trang này. */
  discover?:boolean;
  clothing?:ClothingReturnView;
  laundryRunId?:string;
};

export type AppNavigation<AppId extends string = string> = {
  owner: string;
  current: AppRoute<AppId>;
  history: AppRoute<AppId>[];
};

export function createAppNavigation<AppId extends string>(owner: string, homePage = 0): AppNavigation<AppId> {
  return { owner, current: { app: null, homePage, scrollTop: 0 }, history: [] };
}

/** Keep only screen locations in memory; user records and launch drafts never enter history. */
export function openAppNavigation<AppId extends string>(
  state: AppNavigation<AppId>, source: AppRoute<AppId>, target: AppRoute<AppId>,
): AppNavigation<AppId> {
  if (state.current.app === target.app) return { ...state, current: target };
  // A second tap before React renders must not push the stale source screen twice.
  const previous = state.current.app === source.app
    ? { ...source, entryView: state.current.entryView }
    : state.current;
  return { ...state, current: target, history: [...state.history, previous].slice(-32) };
}

export function backAppNavigation<AppId extends string>(state: AppNavigation<AppId>): AppNavigation<AppId> {
  const previous = state.history.at(-1);
  return previous
    ? { ...state, current: previous, history: state.history.slice(0, -1) }
    : createAppNavigation<AppId>(state.owner, state.current.homePage);
}

export function exitAppNavigation<AppId extends string>(state: AppNavigation<AppId>, homePage = 0): AppNavigation<AppId> {
  return createAppNavigation<AppId>(state.owner, homePage);
}

/** Home already has its own exit button; Back is reserved for an app or an internal screen. */
export function hasAppBackDestination<AppId extends string>(state: AppNavigation<AppId>, hasInternalBack = false): boolean {
  return Boolean(state.current.app && (state.history.at(-1)?.app || state.history.at(-1)?.checklist || state.history.at(-1)?.discover || hasInternalBack));
}

/** Explicit internal lists return first; otherwise linked screens keep their original return action. */
export function shouldUseInternalAppBack<AppId extends string>(state: AppNavigation<AppId>, view: string, hasInternalBack: boolean, preferInternal = false): boolean {
  if (!hasInternalBack) return false;
  if (preferInternal) return true;
  if (state.history.at(-1)?.checklist) return false;
  if (!state.history.at(-1)?.app&&!state.history.at(-1)?.checklist) return true;
  return view !== 'home' && view !== state.current.entryView;
}
