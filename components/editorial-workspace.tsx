"use client";
import { useCallback, useRef, useState } from "react";
import { LayoutDashboard, PencilLine } from "lucide-react";
import { EditorialOverview } from "./editorial-overview";
import { EditorialStudio } from "./editorial-studio";
import type { EditGuard, EditorialRef, ReportEditGuard } from "../lib/editorial-overview";

type View = "overview" | "editor";
export function EditorialWorkspace() {
  const [view, setView] = useState<View>("overview"), [editor, setEditor] = useState<{ key: number; target?: EditorialRef } | null>(null);
  const [notice, setNotice] = useState("");
  const guards = useRef<Partial<Record<"card" | "guide", EditGuard>>>({}), serial = useRef(0);
  const report = useCallback<ReportEditGuard>((kind, guard) => {
    if (guard) guards.current[kind] = guard;
    else delete guards.current[kind];
  }, []);
  function choose(next: View) {
    setNotice("");
    if (next === "editor") setEditor(current => current ?? { key: ++serial.current });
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
  </nav>;
  return <>
    <div hidden={view !== "overview"} inert={view !== "overview"}>
      <EditorialOverview active={view === "overview"} navigation={tabs("overview")} onOpen={open} notice={notice}/>
    </div>
    {editor && <div hidden={view !== "editor"} inert={view !== "editor"}>
      <EditorialStudio key={editor.key} initialTarget={editor.target} navigation={tabs("editor")} reportEditGuard={report}/>
    </div>}
  </>;
}
