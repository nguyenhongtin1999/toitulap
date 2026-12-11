'use client';
// Gỡ rối nhanh (GĐ11.1): tìm bài theo việc đang trục trặc, làm từng bước, lưu bài cần giữ.
import { useMemo, useRef, useState } from 'react';
import { ArrowUpRight, BadgeCheck, Bookmark, BookmarkCheck, CalendarCheck, CalendarClock, Check, ChevronRight, ClipboardCheck, ExternalLink, Feather, FileText, HeartPulse, House, LayoutGrid, MessageCircle, MessageSquareText, Route, Search, ShieldAlert, Shirt, ShoppingBag, Smartphone, UtensilsCrossed, Wallet, Wrench, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { toolFor, type ToolHandoff } from '../lib/fix-tools';
import { slipChange, slipFor, slipStateId, slipStates } from '../lib/fix-slips';
import { FixSlipPanel, FixToolPanel, type ToolPrefill } from './fix-tools-panels';
import type { QuickViewLaunch } from '../lib/app-quick-actions';
import { FIX_GROUPS, QUICK_FIXES, type FixGroup, type FixOpen, type QuickFix } from '../content/quick-fixes';
import { MINI_APP_DIRECTORY } from '../content/mini-app-directory';
import { FOLLOW_CHOICES, clearFixFollow, filterFixes, fixByRef, fixChange, fixGroupLabel, fixStateOf, fixStates, fixSummary, fixesInProgress, followDraft, parseFixLaunch, setFixFollow, snoozeFixFollow, toggleFixDone, toggleFixSaved, toggleFixStep, type FixFilter } from '../lib/quick-fixes';
import type { FixState, SlipState } from '../lib/life-spaces';
import { dayKey } from '../lib/habits';
import { useLifeSpace } from './use-life-space';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { AccordionCard, StepBars } from './motion-expand';

const appName = (id: string) => MINI_APP_DIRECTORY.find(app => app.id === id)?.shortTitle ?? '';
// Same layout language as Sự Cố: each group gets a 3D picture, an icon, a tone and a one-line hint.
const GROUP_LOOK: Record<FixGroup, { Icon: LucideIcon; tone: string; hint: string }> = {
  suco: { Icon: ShieldAlert, tone: 'coral', hint: 'Mất nước, ổ cắm quá tải, nước tràn, kẹt thang máy.' },
  nha: { Icon: House, tone: 'blue', hint: 'Phòng bừa, xem trọ, trả phòng, tường ẩm mốc.' },
  tien: { Icon: Wallet, tone: 'yellow', hint: 'Ví cuối tháng, khoản tự trừ, trả góp, tiền điện.' },
  so: { Icon: Smartphone, tone: 'blue', hint: 'Wi-Fi, đổi số, dữ liệu cá nhân, máy rơi nước.' },
  an: { Icon: UtensilsCrossed, tone: 'yellow', hint: 'Tối nay ăn gì, đồ thừa, tủ lạnh, cứu món.' },
  suckhoe: { Icon: HeartPulse, tone: 'mint', hint: 'Đi khám, lịch thuốc, ngủ sớm, uống đủ nước.' },
  viec: { Icon: CalendarCheck, tone: 'violet', hint: 'Sáng bớt vội, việc ngán, lời nhắc, bàn giao.' },
  giat: { Icon: Shirt, tone: 'coral', hint: 'Đồ có mùi ẩm, vết bẩn, nhãn giặt, giày ướt.' },
  noi: { Icon: MessageCircle, tone: 'violet', hint: 'Đòi nợ khéo, từ chối, hàng xóm ồn, đổi hẹn.' },
  di: { Icon: Route, tone: 'mint', hint: 'Chi phí chuyến đi, xe máy, hành lý, gửi đồ.' },
  giayto: { Icon: FileText, tone: 'blue', hint: 'Bảo hành, ký giấy tờ, PDF nặng, in mất chữ.' },
  mua: { Icon: ShoppingBag, tone: 'coral', hint: 'Sửa hay mua mới, đổi trả, đồ cũ, đơn thất lạc.' },
};
const groupArt = (g: FixGroup) => `/fix-art/${g}-v1.webp`;
const shortDay = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;

export function FixesWorkspace({ notify, onOpen, initialQuick }: { notify: (message: string) => void; onOpen: (target: FixOpen) => void; initialQuick?: QuickViewLaunch | null }) {
  const space = useLifeSpace('fixes');
  const states = useMemo(() => fixStates(space.items), [space.items]);
  const slips = useMemo(() => slipStates(space.items), [space.items]);
  const [filter, setFilter] = useState<FixFilter>(() => parseFixLaunch(initialQuick?.view).filter);
  const [openRef, setOpenRef] = useState<string | null>(() => parseFixLaunch(initialQuick?.view).open);
  const [startTab, setStartTab] = useState<DetailTab>('steps');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [prefill, setPrefill] = useState<(ToolPrefill & { ref: string }) | null>(null);
  // A new shortcut (Tác vụ nhanh, Tìm kiếm) while the app is already open applies its filter once.
  const listTitle = useRef<HTMLHeadingElement>(null), shelfTitle = useRef<HTMLHeadingElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const nonce = initialQuick?.nonce;
  const [seenNonce, setSeenNonce] = useState(nonce);
  if (nonce !== undefined && nonce !== seenNonce) {
    setSeenNonce(nonce);
    const launch = parseFixLaunch(initialQuick?.view);
    setFilter(launch.filter); setOpenRef(launch.open); setStartTab('steps'); setPrefill(null);
  }

  const list = useMemo(() => filterFixes(filter, states, undefined, slips), [filter, states, slips]);
  const summary = useMemo(() => fixSummary(states, undefined, slips), [states, slips]);
  const progress = useMemo(() => fixesInProgress(states, slips), [states, slips]);
  const browsing = !filter.query.trim() && !filter.group && !filter.saved && !filter.app;
  const openFix = (ref: string, tab: DetailTab = 'steps') => { setPrefill(null); setStartTab(tab); setOpenRef(ref); };
  // Chuyển tiếp: mở bài đích ở tab công cụ với ô đã điền sẵn (chỉ trong bộ nhớ, không lưu).
  const handoff = (from: QuickFix, h: ToolHandoff) => {
    const target = fixByRef(h.ref);
    if (!target || !toolFor(target.ref)) return;
    setPrefill({ ref: target.ref, from: from.title, values: h.values, note: h.note }); setStartTab('tool'); setOpenRef(target.ref);
  };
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
  const groupCount = (g: FixGroup) => QUICK_FIXES.filter(f => f.group === g).length;
  const jump = (el: HTMLElement | null) => { el?.focus({ preventScroll: true }); (el?.closest('.section-title') as HTMLElement | null ?? el)?.scrollIntoView({ block: 'start', behavior: 'auto' }); };
  const pick = (patch: Partial<FixFilter>) => { set(patch); setExpanded(null); requestAnimationFrame(() => { jump(listTitle.current); const chip = document.querySelector<HTMLElement>('.fx-filters > .active'); const row = chip?.parentElement; if (chip && row) row.scrollLeft = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2; }); };

  if (!space.ready) return <div className="mini-app-content life-app fixes-app fx-app"><p role="status">Đang mở Gỡ rối nhanh…</p></div>;
  return <div className="mini-app-content life-app fixes-app fx-app">
    <section className="fx-safety-card fixes-cover" aria-labelledby="fixes-cover-title">
      <div className="fx-safety-hero">
        <div className="fx-safety-copy">
          <span className="fx-safety-eyebrow"><Wrench size={12} aria-hidden="true" focusable="false" />GỠ RỐI NHANH · {summary.total} BÀI</span>
          <h2 id="fixes-cover-title">Trục trặc nhỏ? Gỡ từng bước.</h2>
          <p>Mỗi bài vài bước ngắn, một cách nhẹ hơn và điều cần lưu ý.</p>
          {(summary.saved > 0 || summary.done > 0 || summary.slips > 0) && <p className="fx-safety-tally fixes-tally">Đã lưu {summary.saved} · Phiếu {summary.slips} · Đã xử lý {summary.done}</p>}
        </div>
        <div className="fx-safety-sticker" aria-hidden="true"><img src="/fix-art/hero-v1.webp" alt="" width={300} height={300} decoding="async" draggable={false} /></div>
      </div>
      <button type="button" className="fx-safety-help" onClick={() => pick({ saved: true, group: null, query: '', app: null })}>
        <span className="fx-safety-phone" aria-hidden="true"><Bookmark size={18} focusable="false" /></span>
        <span className="fx-safety-help-label">Bài đã lưu{summary.kept ? ` · ${summary.kept}` : ''}</span>
        <ArrowUpRight size={19} aria-hidden="true" focusable="false" />
      </button>
    </section>
    {progress.length > 0 && <button type="button" className="fx-shelf-jump" onClick={() => jump(shelfTitle.current)}><ClipboardCheck size={20} aria-hidden="true" /><span><strong>Làm tiếp {progress.length} bài đang dở</strong><small>Bước đã làm và ngày hẹn vẫn được giữ</small></span><ChevronRight size={18} aria-hidden="true" /></button>}
    <div className="section-title"><div><span>{FIX_GROUPS.length} NHÓM · {summary.total} BÀI</span><h3 ref={listTitle} tabIndex={-1}>{browsing ? 'Đang vướng chuyện gì?' : heading}</h3></div><button type="button" aria-label="Tìm trong Gỡ rối nhanh" aria-expanded={searchOpen || !!filter.query} onClick={() => setSearchOpen(o => !o)}><Search size={16} aria-hidden="true" />Tìm</button></div>
    {(searchOpen || filter.query) && <label className="life-search fixes-search"><Search size={19} aria-hidden="true" /><input aria-label="Tìm trong Gỡ rối nhanh" placeholder="Ví dụ: wifi, đồng hồ nước, in mất chữ" value={filter.query} maxLength={60} autoFocus onChange={e => set({ query: e.target.value })} />{filter.query && <button type="button" className="fixes-clear" aria-label="Xoá từ khoá" onClick={() => set({ query: '' })}><X size={16} aria-hidden="true" /></button>}</label>}
    {filter.app && <div className="fixes-scope" role="status"><span>Bài liên quan <strong>{appName(filter.app)}</strong></span><button type="button" className="life-text-button" onClick={() => set({ app: null })}>Xem tất cả</button></div>}
    <nav className="fx-filters fixes-chips" aria-label="Lọc bài gỡ rối">
      <button type="button" data-filter="all" aria-pressed={!filter.group && !filter.saved} className={!filter.group && !filter.saved ? 'active' : undefined} onClick={() => set({ group: null, saved: false })}><span className="fx-filter-glyph" aria-hidden="true"><LayoutGrid size={17} aria-hidden="true" focusable="false" /></span><span>Tất cả</span></button>
      <button type="button" data-filter="saved" aria-pressed={filter.saved} className={filter.saved ? 'active' : undefined} onClick={() => set({ saved: !filter.saved, group: null })}><span className="fx-filter-glyph" aria-hidden="true"><Bookmark size={17} aria-hidden="true" focusable="false" /></span><span>Đã lưu{summary.kept ? ` · ${summary.kept}` : ''}</span></button>
      {FIX_GROUPS.map(g => { const Icon = GROUP_LOOK[g.id].Icon; return <button type="button" key={g.id} data-filter={g.id} aria-pressed={filter.group === g.id} className={filter.group === g.id ? 'active' : undefined} onClick={() => set({ group: filter.group === g.id ? null : g.id, saved: false })}><span className="fx-filter-glyph" aria-hidden="true"><Icon size={17} aria-hidden="true" focusable="false" /></span><span>{g.label}</span></button>; })}
    </nav>
    {browsing ? <section className="fx-grid" aria-label="Chọn nhóm việc đang vướng">{FIX_GROUPS.map(g => { const look = GROUP_LOOK[g.id], Icon = look.Icon; return <button type="button" key={g.id} className={`fx-tile tone-card-${look.tone}`} data-tone={look.tone} data-group={g.id} onClick={() => pick({ group: g.id, saved: false })}>
      <span className="fx-tile-picture" aria-hidden="true"><img src={groupArt(g.id)} alt="" width={112} height={112} loading="lazy" decoding="async" /><i><Icon size={14} /></i></span>
      <em>{groupCount(g.id)} bài</em><strong>{g.label}</strong><small>{look.hint}</small><ChevronRight size={16} aria-hidden="true" />
    </button>; })}</section> : <>
    <div className="fx-list-head"><small role="status">{list.length} bài</small><button type="button" onClick={() => setFilter({ query: '', group: null, saved: false, app: null })}>Xem tất cả nhóm</button></div>
    {list.length > 0 ? <ul className="fixes-list" data-open={expanded && list.some(f => f.ref === expanded) || undefined}>{list.map(fix => {      const s = fixStateOf(states, fix), slip = slips.has(slipStateId(fix.ref)), open = expanded === fix.ref;
      const next = s.doneOn ? null : fix.steps.findIndex((_, k) => !s.steps.includes(k));
      return <AccordionCard key={fix.ref} className="fix-acc" data={{ 'data-group': fix.group }} open={open} recede={!!expanded && !open && list.some(f => f.ref === expanded)}
        onToggle={() => setExpanded(open ? null : fix.ref)}
        head={<span className="fix-row-body">
          <span className="fix-row-group">{fixGroupLabel(fix.group)}</span>
          <strong>{fix.title}</strong>
          <span className="fix-row-meta">{fix.steps.length} bước{toolFor(fix.ref) ? ' · Có công cụ' : fix.covered ? ' · Có công cụ trong app' : ''}{slip ? ' · Phiếu đã lưu' : slipFor(fix.ref) ? ' · Có phiếu' : ''}{fix.checked ? ' · Đã kiểm chứng' : fix.care ? ' · Cần cẩn thận' : ''}{s.doneOn ? ` · Đã xử lý ${shortDay(s.doneOn)}` : s.steps.length ? ` · Đã làm ${s.steps.length}/${fix.steps.length}` : ''}</span>
        </span>}
        side={s.saved ? <BookmarkCheck size={18} className="fix-row-saved" aria-label="Đã lưu" /> : undefined}>
        <StepBars total={fix.steps.length} done={fix.steps.map((_, k) => s.steps.includes(k))} />
        <ul className="fix-acc-notes">
          <li data-main>{s.doneOn ? `Đã xử lý ngày ${shortDay(s.doneOn)}.` : next !== null && next >= 0 ? `Bước ${next + 1}: ${fix.steps[next]}` : 'Đã làm hết các bước.'}</li>
          <li>Cách nhẹ hơn: {fix.light}</li>
        </ul>
        <div className="fix-acc-actions">
          <button type="button" className="life-primary" onClick={() => openFix(fix.ref)}>{s.steps.length && !s.doneOn ? 'Làm tiếp bài này' : 'Mở bài'}</button>
          {toolFor(fix.ref) ? <button type="button" className="life-secondary" onClick={() => openFix(fix.ref, 'tool')}>Dùng công cụ</button> : slipFor(fix.ref) ? <button type="button" className="life-secondary" onClick={() => openFix(fix.ref, 'slip')}>Điền phiếu</button> : null}
        </div>
      </AccordionCard>;
    })}</ul> : <section className="life-card fixes-empty"><Search size={24} aria-hidden="true" /><h3>{filter.saved ? 'Chưa lưu bài nào' : 'Chưa có bài phù hợp'}</h3><p>{filter.saved ? 'Mở một bài rồi chọn “Lưu bài” hoặc lưu phiếu để xem lại nhanh ở đây.' : 'Thử từ khác, ví dụ “wifi”, “tiền cọc” hoặc “nhãn giặt”.'}</p>{(filter.query || filter.group || filter.app || filter.saved) && <button type="button" className="life-secondary" onClick={() => setFilter({ query: '', group: null, saved: false, app: null })}>Xem tất cả bài</button>}</section>}
    </>}
    <section className="fx-shelf fixes-progress" aria-labelledby="fixes-progress-title">
      <header><span className="fx-shelf-sticker" aria-hidden="true"><ClipboardCheck size={23} /></span><div><small>GIỮ MẠCH VIỆC ĐANG LÀM</small><h3 ref={shelfTitle} tabIndex={-1} id="fixes-progress-title">Bài đang làm dở</h3><p>{progress.length ? `${progress.length} bài · bước đã làm và ngày hẹn được giữ lại` : 'Đánh dấu bước đã làm hoặc hẹn ngày làm tiếp để giữ mạch ở đây.'}</p></div></header>
      {progress.length > 0 ? <ul className="fx-shelf-list" aria-label="Bài đang làm dở">{progress.slice(0, 6).map(p => <li key={p.fix.ref}><button type="button" className="fx-shelf-row fix-resume" onClick={() => openFix(p.fix.ref, p.tab)}>
        <span className="fx-shelf-art" aria-hidden="true"><img src={groupArt(p.fix.group)} alt="" width={54} height={54} loading="lazy" decoding="async" /></span>
        <span className="fx-shelf-copy"><strong>{p.fix.title}</strong><span className="fx-shelf-badge"><CalendarClock size={12} aria-hidden="true" />{p.state.follow ? `${p.state.follow.kind === 'waiting' ? 'Chờ phản hồi, hỏi lại' : 'Hẹn làm tiếp'} ${shortDay(p.state.follow.on)}` : p.state.steps.length ? `Đã làm ${p.state.steps.length}/${p.fix.steps.length} bước` : 'Phiếu đang điền'}</span></span>
        <ChevronRight size={18} aria-hidden="true" />
      </button></li>)}</ul> : <div className="fx-shelf-empty"><p>Chọn một bài, làm vài bước rồi quay lại bất cứ lúc nào.</p><button type="button" onClick={() => { setFilter({ query: '', group: null, saved: false, app: null }); requestAnimationFrame(() => jump(listTitle.current)); }}><Search size={16} aria-hidden="true" />Chọn bài</button></div>}
    </section>
    <p className="fixes-note">Bài mang tính tham khảo, không thay thế thợ, bác sĩ, luật sư hay đơn vị cung cấp dịch vụ. Bài có nhãn “Đã kiểm chứng” là tình huống rủi ro cao, được viết lại theo nguồn chính thức và ghi rõ nguồn; quy định có thể thay đổi, hãy mở nguồn để xem bản mới nhất. Khẩn cấp: 112 cứu nạn, 113 công an, 114 cứu hoả, 115 cấp cứu.</p>
    <LifeSyncCard space={space} what="các bài gỡ rối đã lưu" stored="Bài đã lưu, bước đã làm, ngày hẹn làm tiếp và ngày đã xử lý" notify={notify} />
    {open && <FixDetail key={open.ref} fix={open} state={fixStateOf(states, open)} slip={slips.get(slipStateId(open.ref)) ?? null} startTab={startTab} prefill={prefill?.ref === open.ref ? prefill : null}
      onClose={() => { setOpenRef(null); setPrefill(null); }}
      onChange={(next, message) => save(open, next, message)} onSaveSlip={state => saveSlip(open, state)} notify={notify}
      onHandoff={h => handoff(open, h)} onDropPrefill={() => setPrefill(null)}
      onOpen={target => { setOpenRef(null); setPrefill(null); onOpen(target); }} />}
  </div>;
}

type DetailTab = 'steps' | 'tool' | 'slip';
function FixDetail({ fix, state, slip, startTab, prefill, onClose, onChange, onOpen, onSaveSlip, onHandoff, onDropPrefill, notify }: { fix: QuickFix; state: FixState; slip: SlipState | null; startTab: DetailTab; prefill: ToolPrefill | null; onClose: () => void; onChange: (next: FixState, message?: string) => void; onOpen: (target: FixOpen) => void; onSaveSlip: (state: SlipState) => boolean; onHandoff: (handoff: ToolHandoff) => void; onDropPrefill: () => void; notify: (message: string) => void }) {
  const today = dayKey(new Date());
  const done = state.steps.length;
  const tool = toolFor(fix.ref), template = slipFor(fix.ref);
  const [tab, setTab] = useState<DetailTab>(() => startTab === 'tool' && tool ? 'tool' : startTab === 'slip' && template ? 'slip' : 'steps');
  const follow = state.follow && !state.doneOn ? state.follow : null;
  const draft = (scenario: string, text: string) => onOpen({ app: 'message', view: scenario, label: 'Soạn lời', draft: text });
  const tabs: [DetailTab, string][] = [['steps', 'Các bước'], ...(tool ? [['tool', tool.kind === 'select' ? 'Chọn nhanh' : 'Công cụ'] as [DetailTab, string]] : []), ...(template ? [['slip', slip ? 'Phiếu ✓' : 'Phiếu'] as [DetailTab, string]] : [])];
  return <LifeDialog title={fix.title} onClose={onClose} className="fix-sheet" scrollBody footer={<div className="life-actions">
    <button type="button" className="life-secondary" aria-pressed={state.saved} onClick={() => onChange(toggleFixSaved(state), state.saved ? 'Đã bỏ lưu bài.' : 'Đã lưu bài vào Gỡ rối nhanh.')}>{state.saved ? <BookmarkCheck size={17} aria-hidden="true" /> : <Bookmark size={17} aria-hidden="true" />}{state.saved ? 'Đã lưu' : 'Lưu bài'}</button>
    <button type="button" className="life-primary" aria-pressed={!!state.doneOn} onClick={() => onChange(toggleFixDone(state, today), state.doneOn ? undefined : 'Đã đánh dấu xử lý xong.')}><Check size={17} aria-hidden="true" />{state.doneOn ? 'Bỏ đánh dấu' : 'Đã xử lý xong'}</button>
  </div>}>
    <div className="fix-detail">
      <div className="fix-tags"><span className="fix-tag" data-group={fix.group}>{fixGroupLabel(fix.group)}</span>{fix.care && <span className="fix-tag fix-care"><ShieldAlert size={13} aria-hidden="true" />Cần cẩn thận</span>}{fix.checked && <span className="fix-tag fix-verified"><BadgeCheck size={13} aria-hidden="true" />Đã kiểm chứng {shortDay(fix.checked)}/{fix.checked.slice(0, 4)}</span>}{state.doneOn && <span className="fix-tag fix-done">Đã xử lý {shortDay(state.doneOn)}</span>}{follow && <span className="fix-tag fix-follow"><CalendarClock size={13} aria-hidden="true" />{follow.kind === 'waiting' ? 'Hỏi lại' : 'Làm tiếp'} {shortDay(follow.on)}</span>}</div>
      {tabs.length > 1 && <div className="workspace-segment fix-tabs" role="tablist" aria-label="Nội dung bài">{tabs.map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} data-active={tab === id || undefined} onClick={() => setTab(id)}>{label}</button>)}</div>}
      {tab === 'tool' && tool && <FixToolPanel tool={tool} today={today} notify={notify} prefill={prefill} onHandoff={onHandoff} onDropPrefill={onDropPrefill} onDraft={d => draft(d.scenario, d.text)} />}
      {tab === 'slip' && template && <FixSlipPanel key={fix.ref} slip={template} saved={slip} onSave={onSaveSlip} notify={notify} />}
      {tab === 'steps' && <>
      {fix.covered && fix.open && <section className="fix-covered"><strong>App đã có công cụ cho việc này</strong><p>Các bước dưới đây là bản tóm tắt nhanh; ghi và theo dõi trong công cụ sẽ tiện hơn.</p><button type="button" className="life-secondary" onClick={() => onOpen(fix.open!)}>{fix.open.label}<ChevronRight size={16} aria-hidden="true" /></button></section>}
      <div className="fix-steps-head"><h3>Làm theo từng bước</h3><small>{done}/{fix.steps.length}</small></div>
      <ol className="fix-steps">{fix.steps.map((step, i) => {
        const on = state.steps.includes(i);
        return <li key={i}><button type="button" aria-pressed={on} onClick={() => onChange(toggleFixStep(state, i, fix.steps.length, today))}><span className="fix-step-no" aria-hidden="true">{on ? <Check size={14} /> : i + 1}</span><span>{step}</span></button></li>;
      })}</ol>
      {!state.doneOn && <section className="fix-later" aria-label="Làm tiếp lần sau">{follow ? <>
        <p><CalendarClock size={16} aria-hidden="true" /><span>{follow.kind === 'waiting' ? `Đang chờ phản hồi từ ${shortDay(follow.since)}. Hỏi lại ngày ${shortDay(follow.on)}; việc này sẽ hiện ở Hôm nay vào ngày đó.` : `Hẹn làm tiếp ngày ${shortDay(follow.on)}; việc này sẽ hiện ở Hôm nay vào ngày đó.`}</span></p>
        <div className="fix-later-actions">
          {follow.kind === 'waiting' && <button type="button" className="life-secondary" onClick={() => { const d = followDraft(fix, follow); draft(d.scenario, d.text); }}><MessageSquareText size={16} aria-hidden="true" />Soạn lời hỏi lại</button>}
          {follow.on <= today && <button type="button" className="life-text-button" onClick={() => onChange(snoozeFixFollow(state, today), 'Đã dời sang ngày mai.')}>Dời sang mai</button>}
          <button type="button" className="life-text-button" onClick={() => onChange(clearFixFollow(state), 'Đã bỏ hẹn làm tiếp.')}>Bỏ hẹn</button>
        </div>
      </> : <>
        <p><CalendarClock size={16} aria-hidden="true" /><span>Chưa xong hôm nay? Chọn ngày làm tiếp; chỉ ngày đó việc này mới hiện ở Hôm nay.</span></p>
        <div className="fix-later-actions">{FOLLOW_CHOICES.map(c => <button type="button" key={c.id} className="life-text-button" onClick={() => onChange(setFixFollow(state, c.kind, c.days, today), c.kind === 'waiting' ? 'Đã ghi đang chờ phản hồi.' : 'Đã hẹn làm tiếp.')}>{c.label}</button>)}</div>
      </>}</section>}
      <section className="fix-light"><Feather size={18} aria-hidden="true" /><div><strong>Cách nhẹ hơn</strong><p>{fix.light}</p></div></section>
      <dl className="fix-facts"><div><dt>Kết quả mong đợi</dt><dd>{fix.outcome}</dd></div>{fix.caution && <div className="fix-caution"><dt>Lưu ý</dt><dd>{fix.caution}</dd></div>}</dl>
      </>}
      {fix.sources && fix.sources.length > 0 && <section className="fix-sources" aria-label="Nguồn đã kiểm"><h3>Nguồn đã kiểm{fix.checked ? ` · ${shortDay(fix.checked)}/${fix.checked.slice(0, 4)}` : ''}</h3><ul>{fix.sources.map(src => <li key={src.url}><a href={src.url} target="_blank" rel="noopener noreferrer">{src.label}<ExternalLink size={13} aria-hidden="true" /></a></li>)}</ul></section>}
      {!fix.covered && fix.open && <button type="button" className="life-secondary full fix-open" onClick={() => onOpen(fix.open!)}>{fix.open.label}<ChevronRight size={16} aria-hidden="true" /></button>}
    </div>
  </LifeDialog>;
}
