'use client';
import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, CalendarDays, Clapperboard, Clock, Flag, FolderKanban, List, Plus, Sparkles, Trash2 } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import type { useLifeSpace } from './use-life-space';
import { CONTENT_STATUSES, WATCH_KINDS, WATCH_PRIORITIES, type ContentItem, type LifeChange, type WatchItem } from '../lib/life-spaces';
import { CONTENT_PLATFORMS, CONTENT_STATUS_LABELS, PROJECT_TEMPLATES, WATCH_KIND_LABELS, WATCH_PRIORITY_LABELS, contentChange, contentMonth, contentStats, contentStatusChange, contentViews, minutesText, nextContentStatus, projectAddMilestone, projectAddTask, projectChange, projectFromTemplate, projectMoveMilestone, projectRemoveMilestone, projectRemoveTask, projectStatusChange, projectToggleTask, projectViews, visionAdd, visionChange, visionViews, watchChange, watchDoneChange, watchPick, watchViews } from '../lib/growth-more';
import { motto, mottoChange } from '../lib/growth';
import { ArticleLink } from './life-article';

type Space = ReturnType<typeof useLifeSpace>;
type Props = { space: Space; today: string; notify: (message: string) => void };
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const useApply = (space: Space, notify: (m: string) => void) => (changes: (LifeChange | null | string)[], done: string) => {
  const bad = changes.find(c => typeof c === 'string');
  if (bad) { notify(bad as string); return false; }
  const list = changes.filter((c): c is LifeChange => !!c && typeof c !== 'string');
  if (!list.length) return false;
  const r = space.apply(list); notify(r.ok ? done : r.reason); return r.ok;
};
function Actions({ onDelete, onCancel, onSave }: { onDelete?: () => void; onCancel: () => void; onSave: () => void }) {
  return <div className="life-actions">{onDelete ? <button type="button" className="life-secondary" onClick={onDelete}>Xoá</button> : <button type="button" className="life-secondary" onClick={onCancel}>Huỷ</button>}<button type="button" className="life-primary" onClick={onSave}>Lưu</button></div>;
}

// ---- Chờ xem/đọc ----
type WatchForm = { id: string | null; title: string; kind: WatchItem['kind']; est: string; priority: WatchItem['priority']; note: string; doneDate: string | null; error: string };
export function WatchPanel({ space, today, notify }: Props) {
  const apply = useApply(space, notify);
  const v = useMemo(() => watchViews(space.items, today), [space.items, today]);
  const [free, setFree] = useState<number | null | undefined>(undefined);
  const [showDone, setShowDone] = useState(false);
  const [form, setForm] = useState<WatchForm | null>(null);
  const pick = free === undefined ? null : watchPick(space.items, today, free);
  const open = (r?: typeof v.pending[number]) => setForm(r ? { id: r.id, ...r.data, est: r.data.estMinutes ? String(r.data.estMinutes) : '', error: '' } : { id: null, title: '', kind: 'phim', est: '', priority: 'thuong', note: '', doneDate: null, error: '' });
  const save = () => {
    if (!form) return;
    const title = form.title.trim(), est = form.est.trim() ? Number(form.est.replace(/\D/g, '')) : 0;
    if (!title) { setForm({ ...form, error: 'Ghi tên phim, cuốn sách hoặc bài viết.' }); return; }
    if (apply([watchChange(form.id, { title, kind: form.kind, estMinutes: Math.min(10000, est), priority: form.priority, note: form.note.trim(), doneDate: form.doneDate })], form.id ? 'Đã lưu.' : `Đã thêm “${title}”.`)) setForm(null);
  };
  const list = showDone ? v.done.slice(0, 30) : v.pending;
  return <section className="life-records" aria-label="Chờ xem và đọc">
    <div className="circle-summary"><Clapperboard size={20} aria-hidden="true" /><span><strong>{v.pending.length ? `${v.pending.length} mục đang chờ · khoảng ${minutesText(v.pendingMinutes)}` : 'Danh sách chờ đang trống'}</strong><small>Năm nay đã xem/đọc {v.doneThisYear} mục{v.minutesThisYear ? `, khoảng ${minutesText(v.minutesThisYear)}` : ''}</small></span></div>
    {v.pending.length > 0 && <><span className="life-caption">Có bao nhiêu phút rảnh?</span>
      <div className="life-chips" role="group" aria-label="Thời gian rảnh">{([[15, '15 phút'], [30, '30 phút'], [60, '1 giờ'], [120, '2 giờ'], [null, 'Bất kỳ']] as const).map(([m, label]) => <button type="button" key={label} aria-pressed={free === m} className={free === m ? 'selected' : ''} onClick={() => setFree(m)}><Clock size={14} aria-hidden="true" />{label}</button>)}</div></>}
    {free !== undefined && (pick ? <div className="kb-pick gm-pick"><span>Gợi ý cho {free === null ? 'lúc rảnh' : minutesText(free)}</span><strong>{pick.data.title}</strong><small>{WATCH_KIND_LABELS[pick.data.kind]} · {WATCH_PRIORITY_LABELS[pick.data.priority].toLowerCase()}{pick.data.estMinutes ? ` · khoảng ${minutesText(pick.data.estMinutes)}` : ''}{pick.data.note ? ` · ${pick.data.note}` : ''}</small><button type="button" className="life-secondary" onClick={() => { if (apply([watchDoneChange(pick, today)], `Đã xem/đọc xong “${pick.data.title}”.`)) setFree(undefined); }}>Xem xong rồi</button></div>
      : <p className="life-caption">Chưa có mục nào vừa {free === null ? 'lúc này' : minutesText(free)}. Ghi thời lượng ước tính để app gợi ý đúng hơn.</p>)}
    <div className="life-chips" role="group" aria-label="Lọc"><button type="button" aria-pressed={!showDone} className={!showDone ? 'selected' : ''} onClick={() => setShowDone(false)}>Đang chờ · {v.pending.length}</button><button type="button" aria-pressed={showDone} className={showDone ? 'selected' : ''} onClick={() => setShowDone(true)}>Đã xong · {v.done.length}</button></div>
    <ul className="commit-list">{list.map(r => <li key={r.id} data-done={!!r.data.doneDate || undefined}>
      <button type="button" className="commit-main" onClick={() => open(r)}><span><strong>{r.data.title}<em className="commit-tag">{WATCH_KIND_LABELS[r.data.kind]}</em></strong><small>{[r.data.estMinutes ? minutesText(r.data.estMinutes) : '', r.data.doneDate ? `xong ${shortDate(r.data.doneDate)}` : '', r.data.note].filter(Boolean).join(' · ') || 'Chưa ghi thời lượng'}</small></span>{!r.data.doneDate && r.data.priority === 'cao' && <span className="due-chip" data-tone="soon">Ưu tiên</span>}</button>
      {!r.data.doneDate && <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => apply([watchDoneChange(r, today)], `Đã xong “${r.data.title}”.`)}>Xem xong</button></div>}
    </li>)}</ul>
    {!list.length && <p className="commit-empty">{showDone ? 'Chưa có mục nào xong.' : 'Thấy phim hay, cuốn sách đáng đọc hay bài viết đáng lưu? Ghi vào đây kèm thời lượng và mức ưu tiên, lúc rảnh app gợi ý ngay.'}</p>}
    <button type="button" className="life-secondary commit-add" onClick={() => open()}><Plus size={17} aria-hidden="true" />Thêm mục chờ xem/đọc</button>

    {form && <LifeDialog title={form.id ? 'Sửa mục' : 'Chờ xem/đọc'} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<Actions onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], 'Đã xoá.')) setForm(null); } : undefined} onCancel={() => setForm(null)} onSave={save} />}>
      <label>Tên<input maxLength={120} value={form.title} placeholder="Phim, sách, bài viết, video…" onChange={e => setForm({ ...form, title: e.target.value, error: '' })} /></label>
      <div className="life-chips" role="group" aria-label="Loại">{WATCH_KINDS.map(k => <button type="button" key={k} aria-pressed={form.kind === k} className={form.kind === k ? 'selected' : ''} onClick={() => setForm({ ...form, kind: k })}>{WATCH_KIND_LABELS[k]}</button>)}</div>
      <label>Thời lượng ước tính (phút)<input inputMode="numeric" value={form.est} placeholder="90" onChange={e => setForm({ ...form, est: e.target.value })} /></label>
      <div className="life-chips" role="group" aria-label="Ưu tiên">{WATCH_PRIORITIES.map(p => <button type="button" key={p} aria-pressed={form.priority === p} className={form.priority === p ? 'selected' : ''} onClick={() => setForm({ ...form, priority: p })}>{WATCH_PRIORITY_LABELS[p]}</button>)}</div>
      <label>Ghi chú<textarea rows={2} maxLength={300} value={form.note} placeholder="Ai giới thiệu, xem ở đâu…" onChange={e => setForm({ ...form, note: e.target.value })} /></label>
      {form.id && <label className="commit-check"><input type="checkbox" checked={form.doneDate !== null} onChange={e => setForm({ ...form, doneDate: e.target.checked ? today : null })} />Đã xem/đọc xong</label>}
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
  </section>;
}

// ---- Dự án cá nhân có mốc ----
type ProjectForm = { id: string | null; name: string; description: string; deadline: string; error: string };
export function ProjectsPanel({ space, today, notify }: Props) {
  const apply = useApply(space, notify);
  const views = useMemo(() => projectViews(space.items, today), [space.items, today]);
  const [form, setForm] = useState<ProjectForm | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [milestone, setMilestone] = useState('');
  const p = openId ? views.find(x => x.id === openId) ?? null : null;
  const active = views.filter(v => v.data.status === 'active'), done = views.filter(v => v.data.status === 'done');
  const saveForm = () => {
    if (!form) return;
    const name = form.name.trim();
    if (!name) { setForm({ ...form, error: 'Ghi tên dự án.' }); return; }
    const base = form.id ? views.find(x => x.id === form.id)!.data : { status: 'active' as const, doneDate: null, milestones: [], tasks: [] };
    const change = projectChange(form.id, { ...base, name, description: form.description.trim(), deadline: form.deadline || null });
    if (apply([change], form.id ? 'Đã lưu dự án.' : `Đã tạo dự án “${name}”.`)) { setForm(null); setOpenId(change.id); }
  };
  const addTask = (key: string | null) => { if (!p) return; const k = key ?? '_'; if (apply([projectAddTask(p, draft[k] ?? '', key)], 'Đã thêm việc.')) setDraft({ ...draft, [k]: '' }); };
  const row = (v: typeof views[number]) => <li key={v.id} data-done={v.data.status === 'done' || undefined}>
    <button type="button" className="commit-main" onClick={() => setOpenId(v.id)}><span><strong>{v.data.name}</strong><small>{v.total ? `${v.done}/${v.total} việc` : 'Chưa có việc'}{v.data.milestones.length ? ` · mốc ${v.milestonesDone}/${v.data.milestones.length}` : ''}{v.next && v.data.status === 'active' ? ` · tiếp: ${v.next.title}` : ''}</small></span>{v.data.status === 'done' ? <span className="due-chip" data-tone="done">Xong {v.data.doneDate ? shortDate(v.data.doneDate) : ''}</span> : v.daysLeft !== null ? <span className="due-chip" data-tone={v.overdue ? 'late' : v.daysLeft <= 7 ? 'soon' : undefined}>{v.overdue ? `Quá hạn ${-v.daysLeft} ngày` : `Còn ${v.daysLeft} ngày`}</span> : null}</button>
    {v.total > 0 && <i className="ledger-bar" data-limit><b style={{ width: v.pct + '%' }} /></i>}
  </li>;
  return <section className="life-records" aria-label="Dự án cá nhân">
    <ul className="commit-list">{active.map(row)}</ul>
    {!active.length && <p className="commit-empty">Một việc lớn chia thành mốc, mỗi mốc vài việc nhỏ: học tiếng Anh, làm lại góc làm việc, mở một shop nhỏ…</p>}
    <button type="button" className="life-secondary commit-add" onClick={() => setForm({ id: null, name: '', description: '', deadline: '', error: '' })}><FolderKanban size={17} aria-hidden="true" />Tạo dự án</button>
    <div className="life-chips">{PROJECT_TEMPLATES.filter(t => !views.some(v => v.data.name === t.name)).map(t => <button type="button" key={t.name} onClick={() => { const c = projectChange(null, projectFromTemplate(t)); if (apply([c], `Đã tạo “${t.name}” từ mẫu.`)) setOpenId(c.id); }}><Plus size={14} aria-hidden="true" />Mẫu: {t.name}</button>)}</div>
    {done.length > 0 && <><h4 className="ledger-subhead">Đã xong ({done.length})</h4><ul className="commit-list">{done.map(row)}</ul></>}
    <ArticleLink id="du-an" />

    {form && <LifeDialog title={form.id ? 'Sửa dự án' : 'Dự án mới'} onClose={() => setForm(null)} className="habits-sheet" footer={<Actions onCancel={() => setForm(null)} onSave={saveForm} />}>
      <label>Tên dự án<input maxLength={80} value={form.name} placeholder="Học tiếng Anh giao tiếp" onChange={e => setForm({ ...form, name: e.target.value, error: '' })} /></label>
      <label>Mô tả (tuỳ chọn)<textarea rows={2} maxLength={400} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
      <label>Hạn chót (tuỳ chọn)<input type="date" value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} /></label>
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
    {p && !form && <LifeDialog title={p.data.name} onClose={() => setOpenId(null)} className="habits-sheet gm-project" scrollBody footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => { if (apply([{ id: p.id, deleted: true }], 'Đã xoá dự án.')) setOpenId(null); }}><Trash2 size={15} aria-hidden="true" />Xoá</button><button type="button" className="life-secondary" onClick={() => setForm({ id: p.id, name: p.data.name, description: p.data.description, deadline: p.data.deadline ?? '', error: '' })}>Sửa</button><button type="button" className="life-primary" onClick={() => apply([projectStatusChange(p, p.data.status === 'done' ? 'active' : 'done', today)], p.data.status === 'done' ? 'Đã mở lại dự án.' : `Chúc mừng, xong “${p.data.name}”!`)}>{p.data.status === 'done' ? 'Mở lại' : 'Xong dự án'}</button></div>}>
      <p className="kb-meta">{p.total ? `${p.done}/${p.total} việc · ${p.pct}%` : 'Chưa có việc'}{p.data.deadline ? ` · hạn ${shortDate(p.data.deadline)}/${p.data.deadline.slice(0, 4)}` : ''}{p.weekDone ? ` · tuần này xong ${p.weekDone} việc` : ''}</p>
      {p.data.description && <p className="life-caption">{p.data.description}</p>}
      {p.total > 0 && <i className="ledger-bar" data-limit><b style={{ width: p.pct + '%' }} /></i>}
      {p.groups.map((g, gi) => <div key={g.key ?? '_'} className="gm-milestone" data-complete={g.complete || undefined}>
        <div className="gm-milestone-head"><Flag size={15} aria-hidden="true" /><strong>{g.title}</strong><small>{g.done}/{g.tasks.length}</small>
          {g.key && <span className="gm-tools"><button type="button" aria-label={`Đưa ${g.title} lên`} disabled={gi === 0} onClick={() => apply([projectMoveMilestone(p, g.key!, -1)], 'Đã đổi thứ tự.')}><ArrowUp size={14} /></button><button type="button" aria-label={`Đưa ${g.title} xuống`} disabled={gi >= p.data.milestones.length - 1} onClick={() => apply([projectMoveMilestone(p, g.key!, 1)], 'Đã đổi thứ tự.')}><ArrowDown size={14} /></button><button type="button" aria-label={`Xoá mốc ${g.title}`} onClick={() => apply([projectRemoveMilestone(p, g.key!)], 'Đã xoá mốc, các việc chuyển sang Việc lẻ.')}><Trash2 size={14} /></button></span>}</div>
        <ul className="kb-checks">{g.tasks.map(t => <li key={t.key}><label className="commit-check"><input type="checkbox" checked={t.done} onChange={() => apply([projectToggleTask(p, t.key, today)], t.done ? 'Đã bỏ đánh dấu.' : 'Xong một việc!')} /><span className="gm-task">{t.title}{t.doneDate && <small className="gm-done-date">Xong {shortDate(t.doneDate)}</small>}</span></label><button type="button" className="life-text-button" aria-label={`Xoá ${t.title}`} onClick={() => apply([projectRemoveTask(p, t.key)], 'Đã xoá việc.')}>Xoá</button></li>)}</ul>
        <div className="kb-addcheck"><input aria-label={`Thêm việc vào ${g.title}`} maxLength={120} value={draft[g.key ?? '_'] ?? ''} placeholder="Thêm việc…" onChange={e => setDraft({ ...draft, [g.key ?? '_']: e.target.value })} onKeyDown={e => { if (e.key === 'Enter') addTask(g.key); }} /><button type="button" className="life-secondary" onClick={() => addTask(g.key)}>Thêm</button></div>
      </div>)}
      <div className="kb-addcheck"><input aria-label="Tên mốc mới" maxLength={80} value={milestone} placeholder="Mốc mới, ví dụ Giai đoạn 2" onChange={e => setMilestone(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && apply([projectAddMilestone(p, milestone)], 'Đã thêm mốc.')) setMilestone(''); }} /><button type="button" className="life-secondary" onClick={() => { if (apply([projectAddMilestone(p, milestone)], 'Đã thêm mốc.')) setMilestone(''); }}>Thêm mốc</button></div>
    </LifeDialog>}
  </section>;
}

// ---- Lịch nội dung sáng tạo ----
type ContentForm = { id: string | null; title: string; platform: string; plannedDate: string; status: ContentItem['status']; publishedDate: string | null; note: string; error: string };
export function ContentPanel({ space, today, notify }: Props) {
  const apply = useApply(space, notify);
  const v = useMemo(() => contentViews(space.items, today), [space.items, today]);
  const stats = useMemo(() => contentStats(space.items, today), [space.items, today]);
  const [mode, setMode] = useState<'list' | 'month'>('list');
  const [month, setMonth] = useState(today.slice(0, 7));
  const [day, setDay] = useState<string | null>(null);
  const [form, setForm] = useState<ContentForm | null>(null);
  const cells = useMemo(() => contentMonth(space.items, month), [space.items, month]);
  const open = (r?: typeof v.rows[number], plannedDate = '') => setForm(r ? { id: r.id, ...r.data, plannedDate: r.data.plannedDate ?? '', error: '' } : { id: null, title: '', platform: 'TikTok', plannedDate, status: 'idea', publishedDate: null, note: '', error: '' });
  const save = () => {
    if (!form) return;
    const title = form.title.trim();
    if (!title) { setForm({ ...form, error: 'Ghi tiêu đề ý tưởng.' }); return; }
    const publishedDate = form.status === 'published' ? form.publishedDate ?? today : null;
    if (apply([contentChange(form.id, { title, platform: form.platform.trim() || 'Khác', plannedDate: form.plannedDate || null, status: form.status, publishedDate, note: form.note.trim() })], form.id ? 'Đã lưu.' : `Đã thêm “${title}”.`)) setForm(null);
  };
  const shift = (step: number) => { const [y, m] = month.split('-').map(Number); const d = new Date(Date.UTC(y!, m! - 1 + step, 1)); setMonth(d.toISOString().slice(0, 7)); setDay(null); };
  const item = (r: typeof v.rows[number]) => { const next = nextContentStatus(r.data.status); return <li key={r.id} data-done={r.data.status === 'published' || undefined}>
    <button type="button" className="commit-main" onClick={() => open(r)}><span><strong>{r.data.title}<em className="commit-tag">{r.data.platform}</em></strong><small>{CONTENT_STATUS_LABELS[r.data.status]}{r.data.plannedDate ? ` · dự kiến ${shortDate(r.data.plannedDate)}` : ' · chưa xếp ngày'}{r.data.publishedDate ? ` · đăng ${shortDate(r.data.publishedDate)}` : ''}</small></span>{r.late && <span className="due-chip" data-tone="late">Trễ hẹn</span>}{r.data.plannedDate === today && r.data.status !== 'published' && <span className="due-chip" data-tone="today">Hôm nay</span>}</button>
    {next && <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => apply([contentStatusChange(r, next, today)], `Chuyển sang ${CONTENT_STATUS_LABELS[next].toLowerCase()}.`)}>→ {CONTENT_STATUS_LABELS[next]}</button></div>}
  </li>; };
  const dayItems = day ? cells.find(c => c?.day === day)?.items ?? [] : [];
  return <section className="life-records" aria-label="Lịch nội dung">
    <div className="circle-summary"><Sparkles size={20} aria-hidden="true" /><span><strong>Tháng này đã đăng {stats.thisMonth} bài</strong><small>{[stats.onTimeRate !== null ? `${stats.onTimeRate}% đăng đúng hẹn` : '', stats.byPlatform.slice(0, 3).map(p => `${p.platform} ${p.count}`).join(', ')].filter(Boolean).join(' · ') || 'Ghi ý tưởng, xếp ngày đăng và theo dõi từ ý tưởng tới lúc đăng.'}</small></span></div>
    <div className="gm-pipeline" aria-label="Các bước">{v.counts.map(c => <span key={c.status}><b>{c.count}</b>{CONTENT_STATUS_LABELS[c.status]}</span>)}</div>
    <div className="life-chips" role="group" aria-label="Cách xem"><button type="button" aria-pressed={mode === 'list'} className={mode === 'list' ? 'selected' : ''} onClick={() => setMode('list')}><List size={14} aria-hidden="true" />Danh sách</button><button type="button" aria-pressed={mode === 'month'} className={mode === 'month' ? 'selected' : ''} onClick={() => setMode('month')}><CalendarDays size={14} aria-hidden="true" />Lịch tháng</button></div>
    {mode === 'list' ? <>
      <ul className="commit-list">{v.open.map(item)}</ul>
      {!v.open.length && <p className="commit-empty">Có ý tưởng video, bài viết hay ảnh? Ghi lại, xếp ngày đăng, rồi đẩy dần qua bản nháp, quay chụp và đăng.</p>}
      {v.published.length > 0 && <><h4 className="ledger-subhead">Đã đăng gần đây</h4><ul className="commit-list">{v.published.slice(0, 8).map(item)}</ul></>}
    </> : <>
      <div className="gm-month-head"><button type="button" className="life-secondary" aria-label="Tháng trước" onClick={() => shift(-1)}>‹</button><strong>Tháng {Number(month.slice(5))}/{month.slice(0, 4)}</strong><button type="button" className="life-secondary" aria-label="Tháng sau" onClick={() => shift(1)}>›</button></div>
      <div className="gm-calendar" role="grid" aria-label="Lịch nội dung tháng">{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(d => <span key={d} className="gm-dow">{d}</span>)}{cells.map((c, i) => c ? <button type="button" key={c.day} data-today={c.day === today || undefined} aria-pressed={day === c.day} onClick={() => setDay(c.day)}><b>{Number(c.day.slice(8))}</b>{c.items.slice(0, 3).map(it => <i key={it.id} data-status={it.data.status} />)}</button> : <span key={'x' + i} />)}</div>
      {day && <><h4 className="ledger-subhead">Ngày {shortDate(day)}</h4><ul className="commit-list">{dayItems.map(r => item({ ...r, late: r.data.status !== 'published' && !!r.data.plannedDate && r.data.plannedDate < today, onTime: null }))}</ul>{!dayItems.length && <p className="life-caption">Chưa có bài nào cho ngày này.</p>}<button type="button" className="life-secondary commit-add" onClick={() => open(undefined, day)}><Plus size={17} aria-hidden="true" />Xếp bài vào ngày này</button></>}
    </>}
    <button type="button" className="life-secondary commit-add" onClick={() => open()}><Plus size={17} aria-hidden="true" />Thêm ý tưởng</button>

    {form && <LifeDialog title={form.id ? 'Sửa nội dung' : 'Ý tưởng nội dung'} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<Actions onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], 'Đã xoá.')) setForm(null); } : undefined} onCancel={() => setForm(null)} onSave={save} />}>
      <label>Tiêu đề<input maxLength={120} value={form.title} placeholder="Video dọn phòng 15 phút" onChange={e => setForm({ ...form, title: e.target.value, error: '' })} /></label>
      <div className="life-chips" role="group" aria-label="Nền tảng">{CONTENT_PLATFORMS.map(p => <button type="button" key={p} aria-pressed={form.platform === p} className={form.platform === p ? 'selected' : ''} onClick={() => setForm({ ...form, platform: p })}>{p}</button>)}</div>
      <div className="records-two"><label>Ngày dự kiến đăng<input type="date" value={form.plannedDate} onChange={e => setForm({ ...form, plannedDate: e.target.value })} /></label><label>Bước<select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ContentItem['status'] })}>{CONTENT_STATUSES.map(s => <option key={s} value={s}>{CONTENT_STATUS_LABELS[s]}</option>)}</select></label></div>
      {form.status === 'published' && <label>Ngày đăng thật<input type="date" value={form.publishedDate ?? today} max={today} onChange={e => setForm({ ...form, publishedDate: e.target.value || today })} /></label>}
      <label>Ghi chú<textarea rows={3} maxLength={400} value={form.note} placeholder="Ý chính, nhạc nền, hashtag…" onChange={e => setForm({ ...form, note: e.target.value })} /></label>
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
  </section>;
}

// ---- Bảng tầm nhìn năm ----
type VisionForm = { key: string | null; kind: 'goal' | 'inspiration'; goalId: string | null; title: string; note: string; error: string };
export function VisionPanel({ space, today, notify }: Props) {
  const apply = useApply(space, notify);
  const thisYear = today.slice(0, 4), nextYear = String(Number(thisYear) + 1);
  const [year, setYear] = useState(thisYear);
  const v = useMemo(() => visionViews(space.items, year, today), [space.items, year, today]);
  const [focus, setFocus] = useState<string | null>(null);
  const [mottoEdit, setMottoEdit] = useState<string | null>(null);
  const [form, setForm] = useState<VisionForm | null>(null);
  const text = motto(space.items, year);
  const saveItem = () => {
    if (!form) return;
    const title = form.title.trim();
    if (!title) { setForm({ ...form, error: 'Ghi điều bạn muốn có trong năm.' }); return; }
    const board = form.key ? { ...v.board, items: v.board.items.map(it => it.key === form.key ? { ...it, title, note: form.note.trim() } : it) } : visionAdd(v.board, { kind: form.kind, goalId: form.goalId, title, note: form.note.trim() });
    if (typeof board === 'string') { setForm({ ...form, error: board }); return; }
    if (apply([visionChange(year, board)], 'Đã lưu vào bảng tầm nhìn.')) setForm(null);
  };
  return <section className="life-records" aria-label="Bảng tầm nhìn năm">
    {(Number(today.slice(5, 7)) >= 11 || year === nextYear) && <div className="life-chips" role="group" aria-label="Năm">{[thisYear, nextYear].map(y => <button type="button" key={y} aria-pressed={year === y} className={year === y ? 'selected' : ''} onClick={() => setYear(y)}>Năm {y}</button>)}</div>}
    <div className="gm-vision-hero">
      <span className="habits-kicker">TẦM NHÌN {year}{year === thisYear ? ` · CÒN ${v.daysLeft} NGÀY` : ''}</span>
      <button type="button" className="gm-vision-motto" onClick={() => setMottoEdit(text)}>{text ? `“${text}”` : 'Viết một câu cho năm này'}</button>
      {focus === null ? <button type="button" className="gm-vision-focus" onClick={() => setFocus(v.board.focusNote)}>{v.board.focusNote || 'Điều muốn tập trung trong năm (chạm để viết)'}</button>
        : <div className="gm-vision-edit"><textarea rows={3} maxLength={400} aria-label="Điều muốn tập trung" value={focus} onChange={e => setFocus(e.target.value)} /><div className="life-actions"><button type="button" className="life-secondary" onClick={() => setFocus(null)}>Huỷ</button><button type="button" className="life-primary" onClick={() => { if (apply([visionChange(year, { ...v.board, focusNote: focus.trim() })], 'Đã lưu.')) setFocus(null); }}>Lưu</button></div></div>}
    </div>
    <div className="gm-vision-grid">{v.items.map(it => <button type="button" key={it.key} className="gm-vision-card" data-kind={it.kind} onClick={() => setForm({ key: it.key, kind: it.kind, goalId: it.goalId, title: it.title, note: it.note, error: '' })}>
      <span className="gm-vision-tag">{it.kind === 'goal' ? 'Mục tiêu' : 'Cảm hứng'}</span><strong>{it.title}</strong>{it.note && <small>{it.note}</small>}
      {it.kind === 'goal' && (it.goal ? <><i className="ledger-bar" data-limit><b style={{ width: (it.pct ?? 0) + '%' }} /></i><small>{it.goal.done ? 'Đã đạt' : it.pct !== null ? `${it.pct}%` : 'Chưa có con số'}</small></> : <small>Mục tiêu gốc đã xoá</small>)}
    </button>)}</div>
    {!v.items.length && <p className="commit-empty">Ghim các mục tiêu của năm và những điều truyền cảm hứng: một chuyến đi, một kỹ năng, một người bạn muốn trở thành.</p>}
    <ArticleLink id="tam-nhin" />
    <div className="life-actions gm-vision-add"><button type="button" className="life-secondary" onClick={() => setForm({ key: null, kind: 'inspiration', goalId: null, title: '', note: '', error: '' })}><Sparkles size={15} aria-hidden="true" />Thêm cảm hứng</button>{v.unpinned.length > 0 && <button type="button" className="life-secondary" onClick={() => setForm({ key: null, kind: 'goal', goalId: v.unpinned[0]!.id, title: v.unpinned[0]!.title, note: '', error: '' })}><Flag size={15} aria-hidden="true" />Ghim mục tiêu</button>}</div>

    {mottoEdit !== null && <LifeDialog title={`Câu của năm ${year}`} onClose={() => setMottoEdit(null)} className="habits-sheet" footer={<Actions onCancel={() => setMottoEdit(null)} onSave={() => { if (apply([mottoChange(year, mottoEdit)], 'Đã lưu câu của năm.')) setMottoEdit(null); }} />}><label>Một câu nhắc mình cả năm<input maxLength={160} value={mottoEdit} placeholder="Sống chậm, tiêu ít, học nhiều" onChange={e => setMottoEdit(e.target.value)} /></label></LifeDialog>}
    {form && <LifeDialog title={form.key ? 'Mục trên bảng' : form.kind === 'goal' ? 'Ghim mục tiêu' : 'Thêm cảm hứng'} onClose={() => setForm(null)} className="habits-sheet" footer={<Actions onDelete={form.key ? () => { if (apply([visionChange(year, { ...v.board, items: v.board.items.filter(it => it.key !== form.key) })], 'Đã gỡ khỏi bảng.')) setForm(null); } : undefined} onCancel={() => setForm(null)} onSave={saveItem} />}>
      {form.kind === 'goal' && !form.key && <label>Mục tiêu<select value={form.goalId ?? ''} onChange={e => { const g = v.unpinned.find(x => x.id === e.target.value); setForm({ ...form, goalId: g?.id ?? null, title: g?.title ?? form.title }); }}>{v.unpinned.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}</select></label>}
      <label>Tiêu đề trên bảng<input maxLength={100} value={form.title} placeholder="Chuyến đi Đà Lạt, chạy được 5 km…" onChange={e => setForm({ ...form, title: e.target.value, error: '' })} /></label>
      <label>Ghi chú, cảm hứng<textarea rows={3} maxLength={300} value={form.note} placeholder="Vì sao điều này quan trọng với bạn" onChange={e => setForm({ ...form, note: e.target.value })} /></label>
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
  </section>;
}
