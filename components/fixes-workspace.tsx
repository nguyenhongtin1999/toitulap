'use client';
// Gỡ rối nhanh (GĐ11.1): tìm bài theo việc đang trục trặc, làm từng bước, lưu bài cần giữ.
import { useMemo, useState } from 'react';
import { BadgeCheck, Bookmark, BookmarkCheck, Check, ChevronRight, ExternalLink, Feather, Search, ShieldAlert, Wrench, X } from 'lucide-react';
import { toolFor } from '../lib/fix-tools';
import { slipChange, slipFor, slipStateId, slipStates } from '../lib/fix-slips';
import { FixSlipPanel, FixToolPanel } from './fix-tools-panels';
import type { QuickViewLaunch } from '../lib/app-quick-actions';
import { FIX_GROUPS, QUICK_FIXES, type FixOpen, type QuickFix } from '../content/quick-fixes';
import { MINI_APP_DIRECTORY } from '../content/mini-app-directory';
import { filterFixes, fixChange, fixGroupLabel, fixStateOf, fixStates, fixSummary, parseFixLaunch, toggleFixDone, toggleFixSaved, toggleFixStep, type FixFilter } from '../lib/quick-fixes';
import type { FixState, SlipState } from '../lib/life-spaces';
import { dayKey } from '../lib/habits';
import { useLifeSpace } from './use-life-space';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';

const appName = (id: string) => MINI_APP_DIRECTORY.find(app => app.id === id)?.shortTitle ?? '';
const shortDay = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;

export function FixesWorkspace({ notify, onOpen, initialQuick }: { notify: (message: string) => void; onOpen: (target: FixOpen) => void; initialQuick?: QuickViewLaunch | null }) {
  const space = useLifeSpace('fixes');
  const states = useMemo(() => fixStates(space.items), [space.items]);
  const slips = useMemo(() => slipStates(space.items), [space.items]);
  const [filter, setFilter] = useState<FixFilter>(() => parseFixLaunch(initialQuick?.view).filter);
  const [openRef, setOpenRef] = useState<string | null>(() => parseFixLaunch(initialQuick?.view).open);
  // A new shortcut (Tác vụ nhanh, Tìm kiếm) while the app is already open applies its filter once.
  const nonce = initialQuick?.nonce;
  const [seenNonce, setSeenNonce] = useState(nonce);
  if (nonce !== undefined && nonce !== seenNonce) {
    setSeenNonce(nonce);
    const launch = parseFixLaunch(initialQuick?.view);
    setFilter(launch.filter); setOpenRef(launch.open);
  }

  const list = useMemo(() => filterFixes(filter, states, undefined, slips), [filter, states, slips]);
  const summary = useMemo(() => fixSummary(states, undefined, slips), [states, slips]);
  const open = openRef ? QUICK_FIXES.find(f => f.ref === openRef) ?? null : null;
  const set = (patch: Partial<FixFilter>) => setFilter(f => ({ ...f, ...patch }));
  const save = (fix: QuickFix, next: FixState, message?: string) => {
    const result = space.apply([fixChange(fix, next)]);
    if (!result.ok) notify(result.reason); else if (message) notify(message);
  };
  const saveSlip = (fix: QuickFix, state: SlipState) => {
    const result = space.apply([slipChange(fix.ref, state, dayKey(new Date()))]);
    if (!result.ok) notify(result.reason);
    return result.ok;
  };
  const heading = filter.saved ? 'Bài đã lưu' : filter.group ? fixGroupLabel(filter.group) : filter.query.trim() ? 'Kết quả tìm' : 'Chọn việc đang vướng';

  if (!space.ready) return <div className="mini-app-content life-app fixes-app"><p role="status">Đang mở Gỡ rối nhanh…</p></div>;
  return <div className="mini-app-content life-app fixes-app">
    <section className="fixes-cover" aria-labelledby="fixes-cover-title">
      <span className="fixes-kicker"><Wrench size={14} aria-hidden="true" />GỠ RỐI NHANH · {summary.total} BÀI</span>
      <h2 id="fixes-cover-title">Trục trặc nhỏ?<br /><span>Gỡ từng bước.</span></h2>
      <p>Mỗi bài vài bước ngắn, một cách nhẹ hơn và điều cần lưu ý.</p>
      {(summary.saved > 0 || summary.done > 0 || summary.slips > 0) && <p className="fixes-tally">Đã lưu {summary.saved} · Phiếu {summary.slips} · Đã xử lý {summary.done}</p>}
    </section>
    <label className="life-search fixes-search"><Search size={19} aria-hidden="true" /><input aria-label="Tìm trong Gỡ rối nhanh" placeholder="Ví dụ: wifi, đồng hồ nước, in mất chữ" value={filter.query} maxLength={60} onChange={e => set({ query: e.target.value })} />{filter.query && <button type="button" className="fixes-clear" aria-label="Xoá từ khoá" onClick={() => set({ query: '' })}><X size={16} aria-hidden="true" /></button>}</label>
    {filter.app && <div className="fixes-scope" role="status"><span>Bài liên quan <strong>{appName(filter.app)}</strong></span><button type="button" className="life-text-button" onClick={() => set({ app: null })}>Xem tất cả</button></div>}
    <div className="life-chips life-category-chips fixes-chips" role="group" aria-label="Lọc bài gỡ rối">
      <button type="button" aria-pressed={!filter.group && !filter.saved} className={!filter.group && !filter.saved ? 'selected' : undefined} onClick={() => set({ group: null, saved: false })}>Tất cả</button>
      <button type="button" aria-pressed={filter.saved} className={filter.saved ? 'selected' : undefined} onClick={() => set({ saved: !filter.saved, group: null })}>Đã lưu{summary.kept ? ` · ${summary.kept}` : ''}</button>
      {FIX_GROUPS.map(g => <button type="button" key={g.id} aria-pressed={filter.group === g.id} className={filter.group === g.id ? 'selected' : undefined} onClick={() => set({ group: filter.group === g.id ? null : g.id, saved: false })}>{g.label}</button>)}
    </div>
    <div className="life-section-title"><h3>{heading}</h3><small role="status">{list.length} bài</small></div>
    {list.length > 0 ? <ul className="fixes-list">{list.map(fix => {
      const s = fixStateOf(states, fix), slip = slips.has(slipStateId(fix.ref));
      return <li key={fix.ref}><button type="button" className="fix-row" data-group={fix.group} onClick={() => setOpenRef(fix.ref)}>
        <span className="fix-row-body">
          <span className="fix-row-group">{fixGroupLabel(fix.group)}</span>
          <strong>{fix.title}</strong>
          <span className="fix-row-meta">{fix.steps.length} bước{toolFor(fix.ref) ? ' · Có công cụ' : fix.covered ? ' · Có công cụ trong app' : ''}{slip ? ' · Phiếu đã lưu' : slipFor(fix.ref) ? ' · Có phiếu' : ''}{fix.checked ? ' · Đã kiểm chứng' : fix.care ? ' · Cần cẩn thận' : ''}{s.doneOn ? ` · Đã xử lý ${shortDay(s.doneOn)}` : s.steps.length ? ` · Đã làm ${s.steps.length}/${fix.steps.length}` : ''}</span>
        </span>
        {s.saved ? <BookmarkCheck size={18} className="fix-row-saved" aria-label="Đã lưu" /> : <ChevronRight size={18} aria-hidden="true" />}
      </button></li>;
    })}</ul> : <section className="life-card fixes-empty"><Search size={24} aria-hidden="true" /><h3>{filter.saved ? 'Chưa lưu bài nào' : 'Chưa có bài phù hợp'}</h3><p>{filter.saved ? 'Mở một bài rồi chọn “Lưu bài” hoặc lưu phiếu để xem lại nhanh ở đây.' : 'Thử từ khác, ví dụ “wifi”, “tiền cọc” hoặc “nhãn giặt”.'}</p>{(filter.query || filter.group || filter.app || filter.saved) && <button type="button" className="life-secondary" onClick={() => setFilter({ query: '', group: null, saved: false, app: null })}>Xem tất cả bài</button>}</section>}
    <p className="fixes-note">Bài mang tính tham khảo, không thay thế thợ, bác sĩ, luật sư hay đơn vị cung cấp dịch vụ. Bài có nhãn “Đã kiểm chứng” là tình huống rủi ro cao, được viết lại theo nguồn chính thức và ghi rõ nguồn; quy định có thể thay đổi, hãy mở nguồn để xem bản mới nhất. Khẩn cấp: 112 cứu nạn, 113 công an, 114 cứu hoả, 115 cấp cứu.</p>
    <LifeSyncCard space={space} what="các bài gỡ rối đã lưu" stored="Bài đã lưu, bước đã làm và ngày đã xử lý" notify={notify} />
    {open && <FixDetail fix={open} state={fixStateOf(states, open)} slip={slips.get(slipStateId(open.ref)) ?? null} onClose={() => setOpenRef(null)}
      onChange={(next, message) => save(open, next, message)} onSaveSlip={state => saveSlip(open, state)} notify={notify}
      onOpen={target => { setOpenRef(null); onOpen(target); }} />}
  </div>;
}

type DetailTab = 'steps' | 'tool' | 'slip';
function FixDetail({ fix, state, slip, onClose, onChange, onOpen, onSaveSlip, notify }: { fix: QuickFix; state: FixState; slip: SlipState | null; onClose: () => void; onChange: (next: FixState, message?: string) => void; onOpen: (target: FixOpen) => void; onSaveSlip: (state: SlipState) => boolean; notify: (message: string) => void }) {
  const today = dayKey(new Date());
  const done = state.steps.length;
  const tool = toolFor(fix.ref), template = slipFor(fix.ref);
  const [tab, setTab] = useState<DetailTab>('steps');
  const tabs: [DetailTab, string][] = [['steps', 'Các bước'], ...(tool ? [['tool', tool.kind === 'select' ? 'Chọn nhanh' : 'Công cụ'] as [DetailTab, string]] : []), ...(template ? [['slip', slip ? 'Phiếu ✓' : 'Phiếu'] as [DetailTab, string]] : [])];
  return <LifeDialog title={fix.title} onClose={onClose} className="fix-sheet" scrollBody footer={<div className="life-actions">
    <button type="button" className="life-secondary" aria-pressed={state.saved} onClick={() => onChange(toggleFixSaved(state), state.saved ? 'Đã bỏ lưu bài.' : 'Đã lưu bài vào Gỡ rối nhanh.')}>{state.saved ? <BookmarkCheck size={17} aria-hidden="true" /> : <Bookmark size={17} aria-hidden="true" />}{state.saved ? 'Đã lưu' : 'Lưu bài'}</button>
    <button type="button" className="life-primary" aria-pressed={!!state.doneOn} onClick={() => onChange(toggleFixDone(state, today), state.doneOn ? undefined : 'Đã đánh dấu xử lý xong.')}><Check size={17} aria-hidden="true" />{state.doneOn ? 'Bỏ đánh dấu' : 'Đã xử lý xong'}</button>
  </div>}>
    <div className="fix-detail">
      <div className="fix-tags"><span className="fix-tag" data-group={fix.group}>{fixGroupLabel(fix.group)}</span>{fix.care && <span className="fix-tag fix-care"><ShieldAlert size={13} aria-hidden="true" />Cần cẩn thận</span>}{fix.checked && <span className="fix-tag fix-verified"><BadgeCheck size={13} aria-hidden="true" />Đã kiểm chứng {shortDay(fix.checked)}/{fix.checked.slice(0, 4)}</span>}{state.doneOn && <span className="fix-tag fix-done">Đã xử lý {shortDay(state.doneOn)}</span>}</div>
      {tabs.length > 1 && <div className="workspace-segment fix-tabs" role="tablist" aria-label="Nội dung bài">{tabs.map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} data-active={tab === id || undefined} onClick={() => setTab(id)}>{label}</button>)}</div>}
      {tab === 'tool' && tool && <FixToolPanel tool={tool} month={today.slice(0, 7)} notify={notify} />}
      {tab === 'slip' && template && <FixSlipPanel key={fix.ref} slip={template} saved={slip} onSave={onSaveSlip} notify={notify} />}
      {tab === 'steps' && <>
      {fix.covered && fix.open && <section className="fix-covered"><strong>App đã có công cụ cho việc này</strong><p>Các bước dưới đây là bản tóm tắt nhanh; ghi và theo dõi trong công cụ sẽ tiện hơn.</p><button type="button" className="life-secondary" onClick={() => onOpen(fix.open!)}>{fix.open.label}<ChevronRight size={16} aria-hidden="true" /></button></section>}
      <div className="fix-steps-head"><h3>Làm theo từng bước</h3><small>{done}/{fix.steps.length}</small></div>
      <ol className="fix-steps">{fix.steps.map((step, i) => {
        const on = state.steps.includes(i);
        return <li key={i}><button type="button" aria-pressed={on} onClick={() => onChange(toggleFixStep(state, i, fix.steps.length))}><span className="fix-step-no" aria-hidden="true">{on ? <Check size={14} /> : i + 1}</span><span>{step}</span></button></li>;
      })}</ol>
      <section className="fix-light"><Feather size={18} aria-hidden="true" /><div><strong>Cách nhẹ hơn</strong><p>{fix.light}</p></div></section>
      <dl className="fix-facts"><div><dt>Kết quả mong đợi</dt><dd>{fix.outcome}</dd></div>{fix.caution && <div className="fix-caution"><dt>Lưu ý</dt><dd>{fix.caution}</dd></div>}</dl>
      </>}
      {fix.sources && fix.sources.length > 0 && <section className="fix-sources" aria-label="Nguồn đã kiểm"><h3>Nguồn đã kiểm{fix.checked ? ` · ${shortDay(fix.checked)}/${fix.checked.slice(0, 4)}` : ''}</h3><ul>{fix.sources.map(src => <li key={src.url}><a href={src.url} target="_blank" rel="noopener noreferrer">{src.label}<ExternalLink size={13} aria-hidden="true" /></a></li>)}</ul></section>}
      {!fix.covered && fix.open && <button type="button" className="life-secondary full fix-open" onClick={() => onOpen(fix.open!)}>{fix.open.label}<ChevronRight size={16} aria-hidden="true" /></button>}
    </div>
  </LifeDialog>;
}
