'use client';
import { useEffect, useMemo, useState } from 'react';
import type { QuickViewLaunch } from '../lib/app-quick-actions';
import { Check, ChevronLeft, ChevronRight, Cloud, CloudOff, Flame, Pencil, Plus, Smartphone, Trash2 } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { useLifeSpace } from './use-life-space';
import { HABIT_TONES, type HabitTone } from '../lib/life-spaces';
import { HABIT_SUGGESTIONS, HABIT_TONE_LABELS, dayKey, habitChange, habitViews, monthGrid, newHabitId, removeHabit, shiftDay, toggleCheck, type Habit, type HabitView } from '../lib/habits';

type Form = { name: string; note: string; tone: HabitTone; weeklyTarget: string; ifTrigger: string; ifAction: string; dailyTarget: string; dailyUnit: string };
const blank = (name = ''): Form => ({ name, note: '', tone: 'mint', weeklyTarget: '', ifTrigger: '', ifAction: '', dailyTarget: '', dailyUnit: '' });
const WEEKLY = [7, 6, 5, 4, 3, 2, 1];
const dateLabel = (day: string) => new Date(day + 'T12:00:00').toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' });
const unitText = (habit: Habit, value: number | null) => value === null ? '' : `${value.toLocaleString('vi-VN')}${habit.dailyUnit ? ' ' + habit.dailyUnit : ''}`;

function useToday() {
  const [today, setToday] = useState(() => dayKey(new Date()));
  useEffect(() => {
    const check = () => setToday(dayKey(new Date()));
    const timer = setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, []);
  return today;
}

export function HabitWorkspace({ notify, initialQuick }: { notify: (message: string) => void; initialQuick?: QuickViewLaunch | null }) {
  const space = useLifeSpace('habits');
  const today = useToday();
  const views = useMemo(() => habitViews(space.items, today), [space.items, today]);
  // A shortcut from the home screen (“Thêm thói quen”) opens the empty form once.
  const [editor, setEditor] = useState<{ id: string | null; form: Form; error: string } | null>(() => initialQuick?.view === 'new' ? { id: null, form: blank(), error: '' } : null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<HabitView | null>(null);
  const [syncAsk, setSyncAsk] = useState<'on' | 'off' | null>(null);
  const open = views.find(view => view.id === openId) ?? null;
  const done = views.filter(view => view.doneToday).length;

  const apply = (changes: Parameters<typeof space.apply>[0]) => {
    const result = space.apply(changes);
    if (!result.ok) notify(result.reason);
    return result.ok;
  };
  const toggle = (view: HabitView, day: string) => {
    if (day > today) return;
    if (apply([toggleCheck(view.id, day, view.dates.has(day))]) && day === today && !view.doneToday) notify(`Đã đánh dấu “${view.habit.name}” hôm nay.`);
  };
  const startEdit = (view: HabitView | null, name = '') => setEditor(view ? {
    id: view.id, error: '',
    form: { name: view.habit.name, note: view.habit.note, tone: view.habit.tone, weeklyTarget: view.habit.weeklyTarget ? String(view.habit.weeklyTarget) : '', ifTrigger: view.habit.ifTrigger, ifAction: view.habit.ifAction, dailyTarget: view.habit.dailyTarget === null ? '' : String(view.habit.dailyTarget), dailyUnit: view.habit.dailyUnit },
  } : { id: null, form: blank(name), error: '' });

  const saveEditor = () => {
    if (!editor) return;
    const f = editor.form, name = f.name.trim();
    if (!name) { setEditor({ ...editor, error: 'Hãy đặt tên cho thói quen.' }); return; }
    const target = f.dailyTarget.trim() ? Number(f.dailyTarget.replace(',', '.')) : null;
    if (target !== null && (!Number.isFinite(target) || target < 0.5 || target > 100000)) { setEditor({ ...editor, error: 'Mục tiêu mỗi ngày cần là số từ 0,5 trở lên.' }); return; }
    const before = editor.id ? views.find(view => view.id === editor.id)?.habit : null;
    const targetChanged = (before?.dailyTarget ?? null) !== target;
    const habit: Habit = {
      name, note: f.note.trim(), tone: f.tone, weeklyTarget: f.weeklyTarget ? Number(f.weeklyTarget) : null,
      ifTrigger: f.ifTrigger.trim(), ifAction: f.ifAction.trim(), dailyTarget: target, dailyUnit: target === null ? '' : f.dailyUnit.trim(),
      adaptReduced: !targetChanged && !!before?.adaptReduced, origDailyTarget: !targetChanged ? before?.origDailyTarget ?? null : null,
      adaptDismissedUntil: before?.adaptDismissedUntil ?? null, createdDay: before?.createdDay ?? today,
      order: before?.order ?? (views.length ? Math.max(...views.map(view => view.habit.order)) + 1 : 0),
    };
    if (apply([habitChange(editor.id ?? newHabitId(), habit)])) { notify(editor.id ? 'Đã lưu thay đổi.' : `Đã thêm “${name}”.`); setEditor(null); }
  };
  const adapt = (view: HabitView, accept: boolean) => {
    const s = view.adapt; if (!s) return;
    const habit: Habit = accept
      ? s.kind === 'shrink'
        ? { ...view.habit, dailyTarget: s.suggestedTarget, origDailyTarget: view.habit.dailyTarget, adaptReduced: true, adaptDismissedUntil: null }
        : { ...view.habit, dailyTarget: s.suggestedTarget, origDailyTarget: null, adaptReduced: false, adaptDismissedUntil: null }
      : { ...view.habit, adaptDismissedUntil: shiftDay(today, 7) };
    if (apply([habitChange(view.id, habit)])) notify(accept ? (s.kind === 'shrink' ? 'Đã hạ mục tiêu để giữ nhịp.' : 'Đã quay lại mục tiêu cũ.') : 'Sẽ không nhắc lại trong 7 ngày.');
  };
  const remove = () => {
    if (!removing) return;
    if (apply(removeHabit(removing.id, removing.dates))) { notify(`Đã xoá “${removing.habit.name}”.`); setRemoving(null); setOpenId(null); }
  };

  if (!space.ready) return <div className="mini-app-content life-app habits-app"><p role="status">Đang mở thói quen…</p></div>;
  return <div className="mini-app-content life-app habits-app">
    <section className="habits-today" aria-labelledby="habits-today-title">
      <span className="habits-kicker">HÔM NAY · {dateLabel(today)}</span>
      <h2 id="habits-today-title">{views.length ? `${done}/${views.length} thói quen` : 'Bắt đầu một thói quen nhỏ'}</h2>
      <div className="habits-progress" role="progressbar" aria-label="Thói quen đã làm hôm nay" aria-valuemin={0} aria-valuemax={views.length || 1} aria-valuenow={done}><i style={{ width: `${views.length ? Math.round(done / views.length * 100) : 0}%` }} /></div>
      <p>{!views.length ? 'Chọn một việc nhỏ làm được mỗi ngày. Chạm vào vòng tròn khi đã làm.' : done === views.length ? 'Đã xong hết hôm nay. Giữ nhịp như vậy nhé!' : 'Chạm vào vòng tròn khi đã làm. Chạm vào tên để xem lịch và sửa.'}</p>
    </section>

    {views.length === 0 ? <section className="life-card habits-empty" aria-labelledby="habits-suggest-title">
      <h3 id="habits-suggest-title">Gợi ý để bắt đầu</h3>
      <div className="life-chips">{HABIT_SUGGESTIONS.map(name => <button type="button" key={name} onClick={() => startEdit(null, name)}>{name}</button>)}</div>
    </section> : <ul className="habits-list">{views.map(view => <li key={view.id} className={`habit-row tone-${view.habit.tone}`} data-done={view.doneToday || undefined}>
      <button type="button" className="habit-check" aria-pressed={view.doneToday} aria-label={`${view.doneToday ? 'Bỏ đánh dấu' : 'Đánh dấu đã làm'} ${view.habit.name} hôm nay`} onClick={() => toggle(view, today)}>{view.doneToday && <Check size={22} strokeWidth={3} aria-hidden="true" />}</button>
      <button type="button" className="habit-main" onClick={() => setOpenId(view.id)}>
        <strong>{view.habit.name}</strong>
        <span className="habit-meta"><Flame size={14} aria-hidden="true" />{view.streak ? `${view.streak} ngày liên tiếp` : 'Chưa có chuỗi'}{view.habit.weeklyTarget ? ` · ${view.weekDone}/${view.habit.weeklyTarget} ngày tuần này` : ''}{view.habit.dailyTarget !== null ? ` · ${unitText(view.habit, view.habit.dailyTarget)}/ngày` : ''}</span>
        {view.habit.ifTrigger && view.habit.ifAction && <span className="habit-plan">Nếu {view.habit.ifTrigger}, thì {view.habit.ifAction}</span>}
        <span className="habit-week" aria-label={`Tuần này: ${view.weekDone} ngày đã làm`}>{view.week.map(d => <i key={d.day} data-done={d.done || undefined} data-today={d.day === today || undefined} data-future={d.future || undefined}>{d.label}</i>)}</span>
      </button>
    </li>)}</ul>}

    <button type="button" className="life-primary full habits-add" onClick={() => startEdit(null)}><Plus size={18} aria-hidden="true" />Thêm thói quen</button>
    <SyncCard space={space} onAsk={setSyncAsk} />

    {editor && <LifeDialog title={editor.id ? 'Sửa thói quen' : 'Thêm thói quen'} onClose={() => setEditor(null)} className="habits-sheet" scrollBody footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setEditor(null)}>Huỷ</button><button type="button" className="life-primary" onClick={saveEditor}>Lưu</button></div>}>
      <label>Tên thói quen<input maxLength={80} value={editor.form.name} placeholder="Ví dụ: Đọc sách 15 phút" onChange={e => setEditor({ ...editor, error: '', form: { ...editor.form, name: e.target.value } })} /></label>
      {!editor.id && !editor.form.name && <div className="life-chips habits-suggest">{HABIT_SUGGESTIONS.slice(0, 6).map(name => <button type="button" key={name} onClick={() => setEditor({ ...editor, form: { ...editor.form, name } })}>{name}</button>)}</div>}
      <fieldset className="habits-tones"><legend>Màu</legend>{HABIT_TONES.map(tone => <button type="button" key={tone} className={`tone-${tone}`} aria-pressed={editor.form.tone === tone} aria-label={HABIT_TONE_LABELS[tone]} onClick={() => setEditor({ ...editor, form: { ...editor.form, tone } })}>{editor.form.tone === tone && <Check size={16} strokeWidth={3} aria-hidden="true" />}</button>)}</fieldset>
      <label>Mục tiêu mỗi tuần<select value={editor.form.weeklyTarget} onChange={e => setEditor({ ...editor, form: { ...editor.form, weeklyTarget: e.target.value } })}><option value="">Không đặt</option>{WEEKLY.map(n => <option key={n} value={n}>{n === 7 ? 'Mỗi ngày' : `${n} ngày mỗi tuần`}</option>)}</select></label>
      <fieldset className="habits-plan-fields"><legend>Kế hoạch “nếu – thì” (tuỳ chọn)</legend><p className="life-caption">Gắn thói quen với một việc bạn vẫn làm, ví dụ: Nếu đánh răng tối xong, thì đọc 2 trang sách.</p>
        <label>Nếu…<input maxLength={120} value={editor.form.ifTrigger} placeholder="đánh răng tối xong" onChange={e => setEditor({ ...editor, form: { ...editor.form, ifTrigger: e.target.value } })} /></label>
        <label>thì tôi sẽ…<input maxLength={120} value={editor.form.ifAction} placeholder="đọc 2 trang sách" onChange={e => setEditor({ ...editor, form: { ...editor.form, ifAction: e.target.value } })} /></label></fieldset>
      <div className="habits-target"><label>Số lượng mỗi ngày<input inputMode="decimal" maxLength={8} value={editor.form.dailyTarget} placeholder="15" onChange={e => setEditor({ ...editor, error: '', form: { ...editor.form, dailyTarget: e.target.value } })} /></label><label>Đơn vị<input maxLength={20} value={editor.form.dailyUnit} placeholder="trang, phút, ly…" onChange={e => setEditor({ ...editor, form: { ...editor.form, dailyUnit: e.target.value } })} /></label></div>
      <label>Ghi chú<textarea maxLength={200} rows={2} value={editor.form.note} onChange={e => setEditor({ ...editor, form: { ...editor.form, note: e.target.value } })} /></label>
      {editor.error && <p className="habits-error" role="alert">{editor.error}</p>}
    </LifeDialog>}

    {open && !editor && !removing && <HabitDetail view={open} today={today} onClose={() => setOpenId(null)} onToggle={day => toggle(open, day)} onEdit={() => startEdit(open)} onRemove={() => setRemoving(open)} onAdapt={accept => adapt(open, accept)} />}

    {removing && <LifeDialog title="Xoá thói quen?" onClose={() => setRemoving(null)} footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setRemoving(null)}>Giữ lại</button><button type="button" className="life-primary habits-danger" onClick={remove}>Xoá</button></div>}>
      <p>“{removing.habit.name}” và {removing.total} ngày đã đánh dấu sẽ bị xoá{space.mode === 'account' ? ' khỏi máy này và tài khoản' : ' khỏi máy này'}. Không hoàn tác được.</p>
    </LifeDialog>}

    {syncAsk && <LifeDialog title={syncAsk === 'on' ? 'Lưu thói quen vào tài khoản?' : 'Ngừng lưu vào tài khoản?'} onClose={() => setSyncAsk(null)} footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setSyncAsk(null)}>Để sau</button><button type="button" className="life-primary" onClick={() => { const ask = syncAsk; setSyncAsk(null); void (ask === 'on' ? space.enableAccount() : space.disableAccount()).then(() => notify(ask === 'on' ? 'Đã bật lưu vào tài khoản.' : 'Đã xoá bản trong tài khoản. Máy này vẫn giữ thói quen.')); }}>{syncAsk === 'on' ? 'Lưu vào tài khoản' : 'Ngừng và xoá bản tài khoản'}</button></div>}>
      {syncAsk === 'on'
        ? <p>Tên thói quen, ghi chú và những ngày đã đánh dấu sẽ được lưu vào tài khoản, để mở được trên điện thoại hoặc máy khác. Bạn có thể tắt và xoá bản trong tài khoản bất cứ lúc nào.</p>
        : <p>Bản thói quen trong tài khoản sẽ bị xoá. Máy này vẫn giữ đủ thói quen và lịch sử; các máy khác sẽ không cập nhật nữa.</p>}
    </LifeDialog>}
  </div>;
}

function SyncCard({ space, onAsk }: { space: ReturnType<typeof useLifeSpace>; onAsk: (ask: 'on' | 'off') => void }) {
  if (!space.member) return <section className="habits-sync"><Smartphone size={20} aria-hidden="true" /><div><strong>Đang lưu trên trình duyệt này</strong><p>Đăng nhập để giữ thói quen khi đổi máy.</p></div></section>;
  if (space.mode !== 'account') return <section className="habits-sync"><Smartphone size={20} aria-hidden="true" /><div><strong>Đang lưu trên máy này</strong><p>{space.message || 'Chỉ máy này thấy thói quen của bạn.'}</p><button type="button" className="life-secondary" disabled={space.mode === 'unknown'} onClick={() => onAsk('on')}>Lưu vào tài khoản</button></div></section>;
  const offline = space.status === 'offline' || space.status === 'error';
  return <section className="habits-sync" data-state={space.status}>{offline ? <CloudOff size={20} aria-hidden="true" /> : <Cloud size={20} aria-hidden="true" />}<div>
    <strong>{space.status === 'saving' ? 'Đang lưu vào tài khoản…' : offline ? 'Chưa gửi được lên tài khoản' : 'Đã lưu vào tài khoản'}</strong>
    <p role={offline ? 'alert' : undefined}>{space.message || (space.pending ? `${space.pending} thay đổi đang chờ gửi.` : 'Mở trên máy khác cũng thấy cùng thói quen.')}</p>
    <div className="life-actions">{offline && <button type="button" className="life-secondary" onClick={() => void space.retry()}>Thử lại</button>}<button type="button" className="life-text-button" onClick={() => onAsk('off')}>Ngừng lưu vào tài khoản</button></div>
  </div></section>;
}

function HabitDetail({ view, today, onClose, onToggle, onEdit, onRemove, onAdapt }: { view: HabitView; today: string; onClose: () => void; onToggle: (day: string) => void; onEdit: () => void; onRemove: () => void; onAdapt: (accept: boolean) => void }) {
  const [month, setMonth] = useState(() => { const [y, m] = today.split('-').map(Number); return { y: y!, m: m! - 1 }; });
  const cells = monthGrid(month.y, month.m), h = view.habit, s = view.adapt;
  const move = (step: number) => setMonth(({ y, m }) => { const d = new Date(y, m + step, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const last7 = Array.from({ length: 7 }, (_, i) => shiftDay(today, -i)).filter(day => view.dates.has(day)).length;
  const isCurrent = `${month.y}-${String(month.m + 1).padStart(2, '0')}` >= today.slice(0, 7);
  return <LifeDialog title={h.name} onClose={onClose} className={`habits-sheet tone-${h.tone}`} scrollBody footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={onRemove}><Trash2 size={16} aria-hidden="true" />Xoá</button><button type="button" className="life-primary" onClick={onEdit}><Pencil size={16} aria-hidden="true" />Sửa</button></div>}>
    <dl className="habits-stats">
      <div><dt>Chuỗi hiện tại</dt><dd>{view.streak} ngày</dd></div>
      <div><dt>Dài nhất</dt><dd>{view.best} ngày</dd></div>
      <div><dt>Tuần này</dt><dd>{view.weekDone}{h.weeklyTarget ? `/${h.weeklyTarget}` : ''} ngày</dd></div>
      <div><dt>Tổng cộng</dt><dd>{view.total} lần</dd></div>
    </dl>
    {h.ifTrigger && h.ifAction && <p className="habit-plan">Nếu {h.ifTrigger}, thì {h.ifAction}</p>}
    {h.dailyTarget !== null && <p className="life-caption">Mục tiêu mỗi ngày: {unitText(h, h.dailyTarget)}{h.adaptReduced && h.origDailyTarget !== null ? ` (đang tạm hạ từ ${unitText(h, h.origDailyTarget)})` : ''}.</p>}
    {s && <div className="habits-adapt" role="status">
      <p>{s.kind === 'shrink' ? `7 ngày qua bạn làm được ${last7}/7 ngày${s.reason === 'streak' ? ' và chuỗi vừa bị ngắt' : ''}. Thử hạ mục tiêu xuống ${unitText(h, s.suggestedTarget)} để giữ nhịp?` : `Bạn đã giữ nhịp tốt (${last7}/7 ngày). Quay lại mục tiêu ${unitText(h, s.suggestedTarget)}?`}</p>
      <div className="life-actions"><button type="button" className="life-secondary" onClick={() => onAdapt(false)}>Để sau</button><button type="button" className="life-primary" onClick={() => onAdapt(true)}>{s.kind === 'shrink' ? `Hạ xuống ${unitText(h, s.suggestedTarget)}` : 'Quay lại mục tiêu cũ'}</button></div>
    </div>}
    <div className="habits-month">
      <header><button type="button" aria-label="Tháng trước" onClick={() => move(-1)}><ChevronLeft size={20} /></button><strong>Tháng {month.m + 1}/{month.y}</strong><button type="button" aria-label="Tháng sau" disabled={isCurrent} onClick={() => move(1)}><ChevronRight size={20} /></button></header>
      <div className="habits-grid" role="grid" aria-label="Lịch đánh dấu">{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(d => <span key={d} className="habits-dow" aria-hidden="true">{d}</span>)}
        {cells.map((day, i) => day ? <button type="button" key={day} disabled={day > today} data-done={view.dates.has(day) || undefined} data-today={day === today || undefined} aria-pressed={view.dates.has(day)} aria-label={`${new Date(day + 'T12:00:00').toLocaleDateString('vi-VN', { day: 'numeric', month: 'long' })}${view.dates.has(day) ? ', đã làm' : ''}`} onClick={() => onToggle(day)}>{Number(day.slice(8))}</button> : <span key={'pad' + i} aria-hidden="true" />)}
      </div>
      <p className="life-caption">Quên đánh dấu hôm trước? Chạm vào ngày đó để thêm hoặc bỏ.</p>
    </div>
    {h.note && <p className="life-caption">Ghi chú: {h.note}</p>}
  </LifeDialog>;
}
