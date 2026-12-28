"use client";

import { ArrowUpRight, Check, ChevronUp, Ellipsis, ListPlus, Pause, Play } from "lucide-react";
import { createContext, useContext, useLayoutEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type { FocusRecord } from "../lib/focus-types";
import { SMALL_STEP_MAX } from "../lib/task-focus";
import type { TaskFocusAnswers } from "./use-task-focus";
import type { IslandMetricsOverrides } from "../lib/islandcn/config";
import { useIslandContext } from "../lib/islandcn/context";
import { Island } from "../lib/islandcn/island-root";
import { IslandProvider } from "../lib/islandcn/provider";
import { useIslandActions } from "../lib/islandcn/use-island";
import { IslandWindow } from "./island-window";

export type FocusIslandSession = {
  id: string;
  objective: string;
  duration: number;
  seconds: number;
  /** asking: hết giờ một việc mở từ trang Việc, đang chờ trả lời việc tới đâu. */
  state: "running" | "paused" | "asking";
  /** Giờ máy bị vặn lùi giữa chừng nên không biết đã đủ phút chưa. */
  clockChanged?: boolean;
  /** Có việc gắn với đồng hồ để mở ra xem. */
  hasTask?: boolean;
};

type FocusIslandCommand = { type: "pause" | "start" } | { type: "end"; confirm: true };
type Props = {
  session: FocusIslandSession;
  onCommand: (command: FocusIslandCommand) => Promise<FocusRecord | null>;
  onOpen: () => void;
  onNext: () => void;
  collapseRef: { current: (() => boolean) | null };
  answers: TaskFocusAnswers;
  /** Mã phiên mà người dùng đã tự thu gọn câu hỏi: sang trang khác không tự mở lại nữa. */
  askClosedRef: { current: string | null };
};

const metrics: IslandMetricsOverrides = {
  top: 0,
  idle: { width: 118, height: 38 },
  compact: {
    height: 38,
    sensorWidth: 7,
    edgePadding: 8,
    innerPadding: { leading: 1, trailing: 1 },
    maxSlotWidth: 70,
    maxWidth: 136,
    balance: 0.88,
  },
  expanded: {
    top: 0,
    sideInset: 12,
    minHeight: 152,
    maxHeight: 238,
    radius: 26,
    padding: { top: 12, side: 15, trailing: 15, bottom: 14 },
    rowGap: 0,
    shadow: { grain: { levels: 0 } },
  },
  sensor: { opacity: 0 },
};

const FocusIslandContext = createContext<Props | null>(null);

function useFocusIsland() {
  const value = useContext(FocusIslandContext);
  if (!value) throw new Error("The clock island requires an active session.");
  return value;
}

const readReducedMotion = () => document.documentElement.dataset.reduceMotion === "true";
const subscribeReducedMotion = (change: () => void) => {
  const observer = new MutationObserver(change);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-reduce-motion"] });
  return () => observer.disconnect();
};

function clockLabel(total: number) {
  const minutes = Math.floor(total / 60).toString().padStart(2, "0");
  const seconds = (total % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function FocusClock() {
  const { session } = useFocusIsland();
  return <span className="focus-island-clock" role="timer" aria-label="Thời gian còn lại" aria-live="off">{clockLabel(session.seconds)}</span>;
}

function CompactFocus() {
  const { state } = useFocusIsland().session;
  return (
    <span className="focus-island-compact">
      <FocusClock />
      <span className="oco-caption">{state === "asking" ? "Hết giờ" : state === "paused" ? "Tạm dừng" : "Đang làm"}</span>
    </span>
  );
}

function ExpandedFocus() {
  const { session, onCommand, onOpen, onNext } = useFocusIsland();
  const island = useIslandActions();
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const endButton = useRef<HTMLButtonElement>(null);
  const running = session.state === "running";
  const progress = Math.min(1, Math.max(0, 1 - session.seconds / Math.max(1, session.duration)));

  useLayoutEffect(() => {
    // Keep focus in the controls when expansion was invoked with the keyboard.
    if (document.activeElement?.matches('.focus-island [data-islandcn-hit="pill"]:focus-visible')) {
      headingRef.current?.focus({ preventScroll: true });
    }
  }, []);

  function collapse(restoreFocus: boolean) {
    const root = headingRef.current?.closest(".focus-island");
    island.collapse();
    if (restoreFocus) root?.querySelector<HTMLButtonElement>('[data-islandcn-hit="pill"]')?.focus({ preventScroll: true });
  }

  async function send(command: FocusIslandCommand) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      if (!(await onCommand(command))) setError("Chưa lưu được thay đổi. Hãy thử lại.");
    } catch {
      setError("Chưa lưu được thay đổi. Hãy thử lại.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function toggleConfirmation(value: boolean) {
    setConfirmEnd(value);
    setError("");
  }

  useLayoutEffect(() => {
    if (confirmEnd) confirmButton.current?.focus({ preventScroll: true });
  }, [confirmEnd]);

  return (
    <div className="focus-island-panel" data-paused={!running}>
      <div className="focus-island-head">
        <div className="focus-island-heading">
          <h2 ref={headingRef} tabIndex={-1}>Đồng hồ</h2>
          <span>{running ? "Đang tập trung" : "Đã tạm dừng"}</span>
        </div>
        <button type="button" className="focus-island-icon-button" aria-label={session.hasTask ? "Mở việc này" : "Mở trang Việc"} title={session.hasTask ? "Mở việc này" : "Mở trang Việc"} onClick={() => { collapse(false); onOpen(); }}>
          <ArrowUpRight size={17} aria-hidden="true" />
        </button>
        <button type="button" className="focus-island-icon-button" aria-label="Thu gọn" title="Thu gọn" onClick={() => collapse(true)}>
          <ChevronUp size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="focus-island-info">
        <strong title={session.objective}>{session.objective || "Tập trung một việc"}</strong>
        <FocusClock />
      </div>
      <div className="focus-island-progress" aria-hidden="true"><span style={{ transform: `scaleX(${progress})` }} /></div>
      {confirmEnd ? (
        <div className="focus-island-confirm">
          <p>Kết thúc phiên này?</p>
          <div className="focus-island-actions">
            <button type="button" className="focus-island-action" disabled={busy} onClick={() => {
              toggleConfirmation(false);
              requestAnimationFrame(() => endButton.current?.focus({ preventScroll: true }));
            }}>Giữ phiên</button>
            <button ref={confirmButton} type="button" className="focus-island-action is-end" disabled={busy} onClick={() => void send({ type: "end", confirm: true })}>Kết thúc phiên</button>
          </div>
        </div>
      ) : (
        <div className="focus-island-actions">
          <button type="button" className="focus-island-action is-primary" disabled={busy} onClick={() => void send({ type: running ? "pause" : "start" })}>
            {running ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
            {running ? "Tạm dừng" : "Tiếp tục"}
          </button>
          <button ref={endButton} type="button" className="focus-island-action" disabled={busy} onClick={() => toggleConfirmation(true)}>Kết thúc</button>
          <button type="button" className="focus-island-icon-button is-next" aria-label="Hoạt động tiếp theo" title="Hoạt động tiếp theo" onClick={() => { collapse(false); onNext(); }}>
            <Ellipsis size={18} aria-hidden="true" />
          </button>
        </div>
      )}
      {error && <p className="focus-island-error" role="status">{error}</p>}
    </div>
  );
}

/** Hết giờ: hỏi việc tới đâu, ngay trong đồng hồ. */
function AskFocus() {
  const { session, answers } = useFocusIsland();
  const [splitting, setSplitting] = useState(false);
  const [step, setStep] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const input = useRef<HTMLInputElement>(null);

  async function answer(run: () => Promise<string>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setError(await run());
    pending.current = false;
    setBusy(false);
  }

  function split(event: FormEvent) {
    event.preventDefault();
    if (step.trim()) void answer(() => answers.split(step));
    else input.current?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    if (splitting) input.current?.focus({ preventScroll: true });
  }, [splitting]);

  return (
    <div className="focus-island-panel focus-island-ask">
      {splitting ? (
        <form className="focus-island-split" onSubmit={split}>
          <label>
            <span className="focus-island-question">Bước nhỏ nhất bạn làm được ngay?</span>
            <input ref={input} value={step} maxLength={SMALL_STEP_MAX} autoComplete="off" enterKeyHint="done" placeholder="Ví dụ: chỉ mở ra xem trước" onChange={(event) => setStep(event.target.value)} />
          </label>
          <div className="focus-island-actions is-split">
            <button type="submit" className="focus-island-action is-primary" disabled={busy}>Giữ bước này</button>
            <button type="button" className="focus-island-action" disabled={busy} onClick={() => { setSplitting(false); setError(""); }}>Để sau</button>
          </div>
        </form>
      ) : (
        <>
          <p className="focus-island-question" role="status">
            <small>{session.objective}</small>
            <b>{session.clockChanged ? "Giờ trên máy vừa đổi." : `Hết ${Math.round(session.duration / 60)} phút.`}</b> Việc này tới đâu rồi?
          </p>
          <div className="focus-island-actions is-answers">
            <button type="button" className="focus-island-action is-primary" disabled={busy} onClick={() => void answer(answers.done)}><Check size={16} aria-hidden="true" />Xong rồi</button>
            <button type="button" className="focus-island-action" disabled={busy} aria-label="Làm tiếp 25 phút" onClick={() => void answer(answers.more)}><Play size={14} aria-hidden="true" />Làm tiếp</button>
            <button type="button" className="focus-island-action" disabled={busy} onClick={() => setSplitting(true)}><ListPlus size={16} aria-hidden="true" />Chia nhỏ</button>
          </div>
        </>
      )}
      {error && <p className="focus-island-error" role="status">{error}</p>}
    </div>
  );
}

function OpenFocus() {
  return useFocusIsland().session.state === "asking" ? <AskFocus /> : <ExpandedFocus />;
}

function FocusIslandRenderer({ sessionId, collapseRef }: { sessionId: string; collapseRef: Props["collapseRef"] }) {
  const { store } = useIslandContext()!;
  const { session, askClosedRef } = useFocusIsland();
  const asking = session.state === "asking";

  useLayoutEffect(() => {
    // Slot components read the app's session through context. A clock tick leaves the
    // activity and the animation intact, so it can't interrupt a press or an expansion.
    store.instantly(() => store.api.start({
      id: sessionId,
      label: "Đồng hồ đang làm việc",
      onPress: () => store.api.expand(sessionId),
      compact: { leading: <span className="focus-island-compact-space" aria-hidden="true" />, trailing: <CompactFocus /> },
      expanded: { bottom: <OpenFocus /> },
    }));
    const collapse = () => {
      if (store.api.presentation !== "expanded") return false;
      store.api.collapse();
      return true;
    };
    collapseRef.current = collapse;
    return () => {
      if (collapseRef.current === collapse) collapseRef.current = null;
      store.release({ cancel: true });
      store.instantly(() => store.api.end(sessionId));
    };
  }, [collapseRef, sessionId, store]);

  useLayoutEffect(() => {
    // Câu hỏi tự mở một lần. Chạm ra ngoài là thu gọn, chạm lại vào đồng hồ thì mở lại.
    if (!asking || askClosedRef.current === sessionId) return;
    store.api.expand(sessionId);
    let open = true;
    const stop = store.subscribe(() => {
      // Đồng hồ bị gỡ khi sang trang khác không phải là người dùng thu gọn.
      const kept = store.api.activities.some((activity) => activity.id === sessionId);
      if (open && kept && store.api.presentation !== "expanded") askClosedRef.current = sessionId;
    });
    return () => { open = false; stop(); };
  }, [askClosedRef, asking, sessionId, store]);

  return <Island className="focus-island" locale="vi" label="Đồng hồ đang làm việc" keyline="on" surfaceDecoration={<IslandWindow scene="focus" />} />;
}

export default function FocusActivityIsland(props: Props) {
  const reduced = useSyncExternalStore(subscribeReducedMotion, readReducedMotion, () => false);
  return (
    <div className="focus-island-anchor oco-panel">
      <FocusIslandContext value={props}>
        <IslandProvider metrics={metrics} reducedMotion={reduced ? "always" : "user"}>
          <FocusIslandRenderer sessionId={props.session.id} collapseRef={props.collapseRef} />
        </IslandProvider>
      </FocusIslandContext>
    </div>
  );
}
