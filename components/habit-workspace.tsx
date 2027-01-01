'use client';
// Trang Thói quen theo kiểu trang Học tập (ScreenBench · Color Bento, MIT © 2026 ScreenBench): tờ lịch 3D sáng dần theo từng việc,
// danh sách hôm nay, nhìn lại 7 và 30 ngày. Hai phần Cai thói quen và Màn hình ở quit-workspace.tsx.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import type { QuickViewLaunch } from '../lib/app-quick-actions';
import { Ban, Check, ChevronDown, ChevronLeft, ChevronRight, FlagTriangleRight, Pencil, Plus, Repeat, Smartphone, Star, Target, Trash2, Undo2 } from 'lucide-react';
import { BentoDock } from './bento-dock';
import { LifeSyncCard } from './life-sync-card';
import { HabitCalendar, HabitDisc, HabitHead, HabitHero, HabitPanel, HabitSyncPanel, HabitTile, HeroPicture, calmMotion } from './habit-parts';
import { QuitPanel, ScreenPanel } from './quit-workspace';
import { useLifeSpace } from './use-life-space';
import { HABIT_TONES, type HabitTone } from '../lib/life-spaces';
import { HABIT_SUGGESTIONS, HABIT_TONE_LABELS, WEEKDAY_SHORT, dayKey, habitChange, habitViews, monthGrid, newHabitId, removeHabit, shiftDay, toggleCheck, type Habit, type HabitView } from '../lib/habits';
import { stampCard } from '../lib/card-stacks';
import { habitArt } from '../lib/habit-art';
import { freshTone, habitWeek, inSentence, joinUnits, namedDay, recentDays, suggestionTone, weekdayIndex } from '../lib/habit-bento';
import { playHabitMark, type HabitMark } from '../lib/habit-motion';

type Form = { name: string; note: string; tone: HabitTone; weeklyTarget: string; ifTrigger: string; ifAction: string; dailyTarget: string; dailyUnit: string };
type Editor = { id: string | null; form: Form; error: string };
const blank = (name = '', tone: HabitTone = 'mint'): Form => ({ name, note: '', tone, weeklyTarget: '', ifTrigger: '', ifAction: '', dailyTarget: '', dailyUnit: '' });
const WEEKLY = [7, 6, 5, 4, 3, 2, 1];
const unitText = (habit: Habit, value: number | null) => value === null ? '' : `${value.toLocaleString('vi-VN')}${habit.dailyUnit ? ' ' + habit.dailyUnit : ''}`;
const order = (i: number) => ({ ['--i' as string]: i }) as CSSProperties;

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

function BuildHabits({ notify, initialQuick, dock }: { notify: (message: string) => void; initialQuick?: QuickViewLaunch | null; dock: (add: { label: string; onClick: () => void }) => ReactNode }) {
  const space = useLifeSpace('habits');
  const today = useToday();
  const views = useMemo(() => habitViews(space.items, today), [space.items, today]);
  // A shortcut from the home screen (“Thêm thói quen”) opens the empty form once.
  const [editor, setEditor] = useState<Editor | null>(() => initialQuick?.view === 'new' ? { id: null, form: blank(), error: '' } : null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<HabitView | null>(null);
  const [mark, setMark] = useState<HabitMark | null>(null);
  const page = useRef<HTMLDivElement>(null);
  const open = views.find(view => view.id === openId) ?? null;
  const done = views.filter(view => view.doneToday).length;
  const nextUp = views.find(view => !view.doneToday) ?? null, week = habitWeek(views);
  useLayoutEffect(() => { if (mark && page.current && !calmMotion()) playHabitMark(page.current, mark); }, [mark]);

  const apply = (changes: Parameters<typeof space.apply>[0]) => {
    const result = space.apply(changes);
    if (!result.ok) notify(result.reason);
    return result.ok;
  };
  const toggle = (view: HabitView, day: string) => {
    if (day > today) return;
    const on = !view.dates.has(day);
    if (!apply([toggleCheck(view.id, day, !on)]) || day !== today) return;
    setMark({ id: view.id, on, all: on && views.every(other => other.id === view.id || other.doneToday) });
    if (on) notify(`Đã đánh dấu “${view.habit.name}” hôm nay.`);
  };
  const startEdit = (view: HabitView | null, name = '') => setEditor(view ? {
    id: view.id, error: '',
    form: { name: view.habit.name, note: view.habit.note, tone: view.habit.tone, weeklyTarget: view.habit.weeklyTarget ? String(view.habit.weeklyTarget) : '', ifTrigger: view.habit.ifTrigger, ifAction: view.habit.ifAction, dailyTarget: view.habit.dailyTarget === null ? '' : String(view.habit.dailyTarget), dailyUnit: view.habit.dailyUnit },
  } : { id: null, form: blank(name, suggestionTone(name) ?? freshTone(views.map(item => item.habit.tone))), error: '' });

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

  if (!space.ready) return <div className="mini-app-content life-app habits-app tq"><p role="status">Đang mở thói quen…</p></div>;
  return <div className="mini-app-content life-app habits-app tq">
    <div className="tq-page" ref={page}>
      <HabitHead note={views.length ? `Tuần này ${week.done}/${week.target} lần` : 'Mỗi ngày một chút'} title="Thói quen" />
      {!views.length
        ? <HabitHero tag="Bắt đầu" title="Bắt đầu một thói quen nhỏ" text="Nhỏ tới mức ngày bận nhất vẫn làm được." art={<HeroPicture name="calendar-empty" />}
          action={<button type="button" className="tq-main" onClick={() => startEdit(null)}><Plus size={19} strokeWidth={2.6} aria-hidden="true" />Thêm thói quen</button>} />
        : <HabitHero state={nextUp ? undefined : 'done'} tag={nextUp ? namedDay(today) : `${done}/${views.length} đã xong`}
          big={nextUp ? <><b>{done}/{views.length}</b> <small>đã xong</small></> : undefined} digits={`${done}/${views.length}`.length} title="Đã xong hết hôm nay"
          text={nextUp ? <>Tiếp theo là <strong>{inSentence(nextUp.habit.name)}</strong></> : 'Giữ nhịp như vậy nhé!'}
          art={<HabitCalendar habits={views.map(view => ({ id: view.id, tone: view.habit.tone, done: view.doneToday }))} />} />}

      {!views.length ? <>
        <h3 className="tq-title" id="habits-suggest-title">Gợi ý để bắt đầu</h3>
        <ul className="tq-list" aria-labelledby="habits-suggest-title">{HABIT_SUGGESTIONS.map((name, i) => <li key={name} className="tq-row" data-tone={suggestionTone(name) ?? 'mint'} style={order(i)}>
          <button type="button" className="tq-idea" aria-label={`Thêm ${name}`} onClick={() => startEdit(null, name)}><HabitTile name={habitArt(name)} /><strong>{joinUnits(name)}</strong><span className="tq-mark"><Plus size={17} strokeWidth={3} aria-hidden="true" />Thêm</span></button>
        </li>)}</ul>
      </> : <>
        <ul className="tq-list" aria-label="Thói quen hôm nay">{views.map((view, i) => <HabitRow key={view.id} view={view} index={i} onOpen={() => setOpenId(view.id)} onToggle={() => toggle(view, today)} />)}</ul>
        <LookBack views={views} today={today} />
      </>}
      <LifeSyncCard space={space} what="thói quen" stored="Tên thói quen, ghi chú và những ngày đã đánh dấu" notify={notify} Panel={HabitSyncPanel} />
    </div>

    {editor && <HabitEditor editor={editor} taken={views.map(view => view.habit.name)} onChange={setEditor} onClose={() => setEditor(null)} onSave={saveEditor} />}
    {open && !editor && !removing && <HabitDetail view={open} today={today} onClose={() => setOpenId(null)} onToggle={day => toggle(open, day)} onEdit={() => startEdit(open)} onRemove={() => setRemoving(open)} onAdapt={accept => adapt(open, accept)} />}
    {removing && <HabitPanel title="Xoá thói quen?" tone={removing.habit.tone} picture={habitArt(removing.habit.name)} onClose={() => setRemoving(null)} footer={<><button type="button" className="tq-soft" onClick={() => setRemoving(null)}>Giữ lại</button><button type="button" className="tq-main" onClick={remove}>Xoá</button></>}>
      <p className="tq-say">“{removing.habit.name}” và {removing.total} ngày đã đánh dấu sẽ bị xoá{space.mode === 'account' ? ' khỏi máy này và tài khoản' : ' khỏi máy này'}. Không hoàn tác được.</p>
    </HabitPanel>}

    {dock({ label: 'Thêm thói quen', onClick: () => startEdit(null) })}
  </div>;
}

// ---------------------------------------------------------------- Một dòng thói quen
const REACH = 84;
/** Kéo dòng sang phải để đánh dấu, sang trái để bỏ dấu. Nút bên phải vẫn là cách làm chính, kéo chỉ là lối tắt. */
function useSwipe(direction: 1 | -1, onPass: () => void) {
  const row = useRef<HTMLLIElement>(null), drag = useRef<{ id: number; x: number; y: number; zoom: number; on: boolean; past: boolean } | null>(null), swallow = useRef(false);
  const parts = () => ({ face: row.current?.querySelector<HTMLElement>('.tq-row-face'), icon: row.current?.querySelector<SVGElement>('.tq-row-back svg') });
  const end = (event: PointerEvent, keep: boolean) => {
    const now = drag.current;
    if (!now || now.id !== event.pointerId) return;
    drag.current = null;
    if (!now.on) return;
    const { face, icon } = parts(), from = face?.style.transform || 'none', rest = () => { if (!drag.current?.on) row.current?.removeAttribute('data-drag'); icon?.removeAttribute('style'); };
    if (face) face.style.transform = '';
    if (face && typeof face.animate === 'function' && !calmMotion()) face.animate([{ transform: from }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = rest; else rest();
    if (keep && now.past) window.setTimeout(onPass, 90);
  };
  return {
    ref: row,
    onPointerDown: (event: PointerEvent) => {
      swallow.current = false;
      if (!event.isPrimary || event.button !== 0 || !row.current) return;
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, zoom: row.current.getBoundingClientRect().width / row.current.offsetWidth || 1, on: false, past: false };
    },
    onPointerMove: (event: PointerEvent) => {
      const now = drag.current;
      if (!now || now.id !== event.pointerId) return;
      const dx = event.clientX - now.x, dy = event.clientY - now.y;
      if (!now.on) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag.current = null; return; }
        if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
        now.on = true; swallow.current = true; row.current?.setAttribute('data-drag', '');
        try { row.current?.setPointerCapture(event.pointerId); } catch { /* Ngón tay vừa rời màn hình. */ }
      }
      const { face, icon } = parts(), raw = Math.max(0, dx * direction) / now.zoom, moved = raw > REACH ? REACH + (raw - REACH) * .35 : raw, part = Math.min(1, raw / REACH);
      if (face) face.style.transform = `translateX(${moved * direction}px)`;
      if (icon) { icon.style.transform = `scale(${.5 + part * .5})`; icon.style.opacity = String(part); }
      if (part >= 1 !== now.past) { now.past = part >= 1; if (now.past) try { navigator.vibrate?.(8); } catch { /* Máy không rung. */ } }
    },
    onPointerUp: (event: PointerEvent) => end(event, true),
    onPointerCancel: (event: PointerEvent) => end(event, false),
    // Kéo xong nhả tay trên nút thì không tính là bấm nút.
    onClickCapture: (event: { preventDefault: () => void; stopPropagation: () => void }) => { if (swallow.current) { swallow.current = false; event.preventDefault(); event.stopPropagation(); } },
  };
}

function HabitRow({ view, index, onOpen, onToggle }: { view: HabitView; index: number; onOpen: () => void; onToggle: () => void }) {
  const swipe = useSwipe(view.doneToday ? -1 : 1, onToggle), habit = view.habit;
  const streak = view.streak ? `Chuỗi ${view.streak} ngày` : 'Chưa có chuỗi';
  return <li className="tq-row" data-habit={view.id} data-tone={habit.tone} data-done={view.doneToday || undefined} style={order(index)} {...swipe}>
    <span className="tq-row-back" aria-hidden="true">{view.doneToday ? <Undo2 size={25} strokeWidth={2.6} /> : <Check size={25} strokeWidth={3.4} />}</span>
    <div className="tq-row-face">
      <button type="button" className="tq-row-open" onClick={onOpen}><HabitTile name={habitArt(habit.name)} /><span><strong>{joinUnits(habit.name)}</strong>
        {habit.dailyTarget !== null && !view.doneToday ? <><small className="tq-wide">{unitText(habit, habit.dailyTarget)} · {inSentence(streak)}</small><small className="tq-narrow">{streak}</small></> : <small>{streak}</small>}</span></button>
      <button type="button" className="tq-mark" aria-pressed={view.doneToday} aria-label={`${view.doneToday ? 'Bỏ đánh dấu' : 'Đánh dấu đã làm'} ${habit.name} hôm nay`} onClick={onToggle}>{view.doneToday ? <><Check size={17} strokeWidth={3.4} aria-hidden="true" />Xong</> : 'Đánh dấu'}</button>
    </div>
  </li>;
}

// ---------------------------------------------------------------- Nhìn lại 7 và 30 ngày
function LookBack({ views, today }: { views: HabitView[]; today: string }) {
  const [span, setSpan] = useState<7 | 30>(7), [picked, setPicked] = useState<string | null>(null);
  const days = useMemo(() => recentDays(views, today, span), [views, today, span]), all = views.length;
  const day = days.some(item => item.day === picked) ? picked! : today, did = views.filter(view => view.dates.has(day)).length;
  const times = days.reduce((sum, item) => sum + item.count, 0), full = days.filter(item => item.level === 'all').length;
  // Rê ngón tay ngang trên các cột hoặc các ô thì ngày đang xem đổi theo.
  const finger = useRef<number | null>(null), board = useRef<HTMLDivElement>(null);
  const scrub = (event: PointerEvent) => {
    if (finger.current !== event.pointerId) return;
    let best: string | null = null, gap = Infinity;
    board.current?.querySelectorAll<HTMLElement>('[data-day]').forEach(cell => {
      const box = cell.getBoundingClientRect(), far = Math.hypot(box.left + box.width / 2 - event.clientX, span === 30 ? box.top + box.height / 2 - event.clientY : 0);
      if (far < gap) { gap = far; best = cell.dataset.day!; }
    });
    if (best) setPicked(best);
  };
  const leave = () => { finger.current = null; };
  const label = (item: typeof days[number]) => `${namedDay(item.day)}: làm ${item.count} trên ${all}`;
  const gap = all > 12 ? 0 : all > 8 ? 2 : 3;
  return <section className="tq-card" aria-labelledby="habits-recent-title">
    <header><div><h3 id="habits-recent-title">{span} ngày gần đây</h3><p>{!times ? 'Chưa làm lần nào' : full && all > 1 ? `${times} lần, ${full} ngày đủ cả ${all}` : `${times} lần đã làm`}</p></div>
      <div className="tq-switch" role="group" aria-label="Khoảng thời gian">{([7, 30] as const).map(n => <button type="button" key={n} aria-pressed={span === n} onClick={() => setSpan(n)}>{n} ngày</button>)}</div></header>
    <div key={span} ref={board} className={span === 7 ? 'tq-towers' : 'tq-month30'} role="group" aria-label={`${span} ngày gần đây, chạm một ngày để xem`} onPointerDown={event => { finger.current = event.pointerId; }} onPointerMove={scrub} onPointerUp={leave} onPointerCancel={leave} onPointerLeave={leave}>
      {span === 7 ? days.map((item, i) => <button type="button" key={item.day} data-day={item.day} aria-pressed={item.day === day} aria-label={label(item)} style={order(i)} onClick={() => setPicked(item.day)}>
        <span>{views.filter(view => view.dates.has(item.day)).map(view => <i key={view.id} data-tone={view.habit.tone} style={{ height: `calc((100% - ${(all - 1) * gap}px) / ${all})`, marginTop: gap }} />)}</span><small>{item.today ? 'Nay' : WEEKDAY_SHORT[weekdayIndex(item.day)]}</small>
      </button>) : <>
        {WEEKDAY_SHORT.map(name => <small key={name} aria-hidden="true">{name}</small>)}
        {days.map((item, i) => <button type="button" key={item.day} data-day={item.day} data-level={item.level} aria-pressed={item.day === day} aria-label={label(item)} onClick={() => setPicked(item.day)}
          style={{ ['--k' as string]: (.12 + .88 * item.count / all).toFixed(2), gridColumnStart: i ? undefined : weekdayIndex(item.day) + 1 } as CSSProperties}>{item.level === 'all' && <Check size={17} strokeWidth={3.4} aria-hidden="true" />}</button>)}
      </>}
    </div>
    <div className="tq-day" data-many={all > 6 || undefined}><p aria-live="polite"><strong>{day === today ? 'Hôm nay' : namedDay(day)}</strong> {all === 1 ? did ? 'đã làm' : 'chưa làm' : did === all ? `đủ cả ${all}` : did ? `làm ${did} trên ${all}` : 'chưa làm thói quen nào'}</p>
      <ul>{views.map(view => <li key={view.id} data-tone={view.habit.tone} data-on={view.dates.has(day) || undefined}><HabitTile name={habitArt(view.habit.name)} size={39} /><span className="life-sr-only">{view.habit.name}: {view.dates.has(day) ? 'đã làm' : 'chưa làm'}</span></li>)}</ul></div>
  </section>;
}

// ---------------------------------------------------------------- Thêm, sửa
function HabitEditor({ editor, taken, onChange, onClose, onSave }: { editor: Editor; taken: string[]; onChange: (next: Editor) => void; onClose: () => void; onSave: () => void }) {
  const f = editor.form, edit = (part: Partial<Form>) => onChange({ ...editor, error: '', form: { ...f, ...part } });
  const amount = f.dailyTarget.trim() ? `${f.dailyTarget.trim()} ${f.dailyUnit.trim()}`.trim() : '', weekly = f.weeklyTarget === '7' ? 'mỗi ngày' : f.weeklyTarget ? `${f.weeklyTarget} ngày mỗi tuần` : '';
  return <HabitPanel title={editor.id ? 'Sửa thói quen' : 'Thêm thói quen'} onClose={onClose} footer={<><button type="button" className="tq-soft" onClick={onClose}>Huỷ</button><button type="button" className="tq-main" onClick={onSave}>Lưu</button></>}>
    {/* Đúng dòng sẽ hiện trong danh sách: hình tự đổi theo tên đang gõ. */}
    <div className="tq-preview" data-tone={f.tone}><HabitTile key={habitArt(f.name)} name={habitArt(f.name)} size={84} large /><div><strong>{f.name.trim() || 'Tên thói quen'}</strong><small>{[amount, weekly].filter(Boolean).join(', ') || 'Hình tự đổi theo tên bạn đặt'}</small></div></div>
    <label className="tq-field tq-field-name">Tên thói quen<input maxLength={80} value={f.name} placeholder="Ví dụ: Đọc sách 15 phút" autoComplete="off" aria-invalid={!!editor.error && !f.name.trim() || undefined} onChange={e => edit({ name: e.target.value })} /></label>
    {editor.error && <p className="tq-error" role="alert">{editor.error}</p>}
    {!editor.id && !f.name && <div className="tq-quick">{HABIT_SUGGESTIONS.filter(name => !taken.includes(name)).map(name => <button type="button" key={name} onClick={() => edit({ name, tone: suggestionTone(name) ?? f.tone })}><HabitTile name={habitArt(name)} size={36} />{name}</button>)}</div>}
    <fieldset className="tq-tones"><legend>Màu</legend>{HABIT_TONES.map(tone => <button type="button" key={tone} data-tone={tone} aria-pressed={f.tone === tone} aria-label={HABIT_TONE_LABELS[tone]} onClick={() => edit({ tone })}>{f.tone === tone && <Check size={20} strokeWidth={3.2} aria-hidden="true" />}</button>)}</fieldset>
    <label className="tq-field">Mục tiêu mỗi tuần<span className="tq-select"><select value={f.weeklyTarget} onChange={e => edit({ weeklyTarget: e.target.value })}><option value="">Không đặt</option>{WEEKLY.map(n => <option key={n} value={n}>{n === 7 ? 'Mỗi ngày' : `${n} ngày mỗi tuần`}</option>)}</select><ChevronDown size={19} strokeWidth={2.4} aria-hidden="true" /></span></label>
    <div className="tq-pair"><label className="tq-field">Số lượng mỗi ngày<input inputMode="decimal" maxLength={8} value={f.dailyTarget} placeholder="15" onChange={e => edit({ dailyTarget: e.target.value })} /></label><label className="tq-field">Đơn vị<input maxLength={20} value={f.dailyUnit} placeholder="trang, phút, ly" onChange={e => edit({ dailyUnit: e.target.value })} /></label></div>
    <fieldset className="tq-plan"><legend>Kế hoạch “nếu, thì” (tuỳ chọn)</legend><p>Gắn thói quen với một việc bạn vẫn làm, ví dụ: Nếu đánh răng tối xong, thì đọc 2 trang sách.</p>
      <label className="tq-field">Nếu<input maxLength={120} value={f.ifTrigger} placeholder="đánh răng tối xong" onChange={e => edit({ ifTrigger: e.target.value })} /></label>
      <label className="tq-field">thì tôi sẽ<input maxLength={120} value={f.ifAction} placeholder="đọc 2 trang sách" onChange={e => edit({ ifAction: e.target.value })} /></label></fieldset>
    <label className="tq-field">Ghi chú<textarea maxLength={200} rows={2} value={f.note} placeholder="Tuỳ chọn" onChange={e => edit({ note: e.target.value })} /></label>
  </HabitPanel>;
}

// ---------------------------------------------------------------- Chi tiết một thói quen
function HabitDetail({ view, today, onClose, onToggle, onEdit, onRemove, onAdapt }: { view: HabitView; today: string; onClose: () => void; onToggle: (day: string) => void; onEdit: () => void; onRemove: () => void; onAdapt: (accept: boolean) => void }) {
  const [month, setMonth] = useState(() => { const [y, m] = today.split('-').map(Number); return { y: y!, m: m! - 1 }; });
  const cells = monthGrid(month.y, month.m), h = view.habit, s = view.adapt;
  const move = (step: number) => setMonth(({ y, m }) => { const d = new Date(y, m + step, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const last7 = Array.from({ length: 7 }, (_, i) => shiftDay(today, -i)).filter(day => view.dates.has(day)).length;
  const isCurrent = `${month.y}-${String(month.m + 1).padStart(2, '0')}` >= today.slice(0, 7);
  const stamp = stampCard(view.dates, today), turn = stamp.fresh ? stamp.chapter + 1 : stamp.chapter, left = stamp.size - stamp.filled;
  return <HabitPanel title={h.name} tone={h.tone} onClose={onClose} cover={{ art: habitArt(h.name), tag: view.doneToday ? 'Đã xong hôm nay' : 'Chưa làm hôm nay', note: view.streak ? `Chuỗi ${view.streak} ngày` : 'Chưa có chuỗi' }}
    footer={<><button type="button" className="tq-soft" onClick={onRemove}><Trash2 size={18} aria-hidden="true" />Xoá</button><button type="button" className="tq-soft tq-wider" onClick={onEdit}><Pencil size={18} aria-hidden="true" />Sửa</button></>}>
    {h.ifTrigger && h.ifAction && <p className="tq-line"><FlagTriangleRight size={20} aria-hidden="true" /><span>Nếu {joinUnits(h.ifTrigger)}, thì {joinUnits(h.ifAction)}</span></p>}
    <button type="button" className="tq-main tq-full" aria-pressed={view.doneToday} onClick={() => onToggle(today)}><Check size={21} strokeWidth={3.2} aria-hidden="true" />{view.doneToday ? 'Đã xong hôm nay' : 'Đánh dấu xong hôm nay'}</button>
    <section className="tq-box"><header><h4>Thẻ chuỗi ngày{turn > 1 ? ` thứ ${turn}` : ''}</h4><b>{stamp.filled}/{stamp.size}</b></header>
      <div className="tq-stamps" role="img" aria-label={`${stamp.filled} trên ${stamp.size} ngày liền`}>{stamp.slots.map((slot, i) => <i key={slot.day} data-on={slot.stamped || undefined} data-today={slot.today || undefined}><HabitDisc tone={h.tone} />{i === stamp.size - 1 && !slot.stamped && <Star size={15} strokeWidth={2.5} aria-hidden="true" />}</i>)}</div>
      <p>{!left ? 'Đầy thẻ rồi, mai bắt đầu thẻ mới.' : stamp.filled ? `Thêm ${left} ngày nữa là đầy thẻ.` : 'Làm hôm nay là có viên đầu tiên.'}</p></section>
    <dl className="tq-stats"><div><dt>ngày, dài nhất</dt><dd>{view.best}</dd></div><div><dt>ngày tuần này</dt><dd>{view.weekDone}{h.weeklyTarget ? <small>/{h.weeklyTarget}</small> : ''}</dd></div><div><dt>lần, tổng cộng</dt><dd>{view.total}</dd></div></dl>
    {h.dailyTarget !== null && <p className="tq-line"><Target size={20} aria-hidden="true" /><span>Mục tiêu mỗi ngày: <strong>{unitText(h, h.dailyTarget)}</strong>{h.adaptReduced && h.origDailyTarget !== null ? `, đang tạm hạ từ ${unitText(h, h.origDailyTarget)}` : ''}</span></p>}
    {s && <div className="tq-box tq-adapt" role="status">
      <p>{s.kind === 'shrink' ? `7 ngày qua bạn làm được ${last7}/7 ngày${s.reason === 'streak' ? ' và chuỗi vừa bị ngắt' : ''}. Thử hạ mục tiêu xuống ${unitText(h, s.suggestedTarget)} để giữ nhịp?` : `Bạn đã giữ nhịp tốt (${last7}/7 ngày). Quay lại mục tiêu ${unitText(h, s.suggestedTarget)}?`}</p>
      <div><button type="button" className="tq-plain" onClick={() => onAdapt(false)}>Để sau</button><button type="button" className="tq-main" onClick={() => onAdapt(true)}>{s.kind === 'shrink' ? `Hạ xuống ${unitText(h, s.suggestedTarget)}` : 'Quay lại mục tiêu cũ'}</button></div>
    </div>}
    <section className="tq-box tq-calendar-box" data-tone={h.tone}>
      <header><button type="button" aria-label="Tháng trước" onClick={() => move(-1)}><ChevronLeft size={21} /></button><h4>Tháng {month.m + 1}/{month.y}</h4><button type="button" aria-label="Tháng sau" disabled={isCurrent} onClick={() => move(1)}><ChevronRight size={21} /></button></header>
      <div className="tq-grid" role="group" aria-label="Lịch đánh dấu">{WEEKDAY_SHORT.map(d => <span key={d} aria-hidden="true">{d}</span>)}
        {cells.map((day, i) => day ? <button type="button" key={day} disabled={day > today} data-today={day === today || undefined} aria-pressed={view.dates.has(day)} aria-label={`${new Date(day + 'T12:00:00').toLocaleDateString('vi-VN', { day: 'numeric', month: 'long' })}${view.dates.has(day) ? ', đã làm' : ''}`} onClick={() => onToggle(day)}>{Number(day.slice(8))}</button> : <i key={'pad' + i} />)}
      </div>
      <p>Quên đánh dấu hôm trước? Chạm vào ngày đó để thêm hoặc bỏ.</p>
    </section>
    {h.note && <p className="tq-say">Ghi chú: {h.note}</p>}
  </HabitPanel>;
}

type Section = 'build' | 'quit' | 'screen';
const SECTIONS: [Section, string, typeof Repeat][] = [['build', 'Thói quen', Repeat], ['quit', 'Cai thói quen', Ban], ['screen', 'Màn hình', Smartphone]];
// Thói quen tốt, thói quen muốn bỏ và giờ dùng điện thoại nằm chung một chỗ.
export function HabitWorkspace({ notify, initialQuick }: { notify: (message: string) => void; initialQuick?: QuickViewLaunch | null }) {
  const [section, setSection] = useState<Section>(() => initialQuick?.view === 'quit' || initialQuick?.view === 'screen' ? initialQuick.view : 'build');
  const shown = useRef(section), dockRef = useRef<HTMLDivElement>(null);
  // Sang phần khác thì xem từ đầu trang.
  useLayoutEffect(() => { if (shown.current === section) return; shown.current = section; dockRef.current?.closest('.mini-app-scroll')?.scrollTo({ top: 0 }); }, [section]);
  const dock = (add: { label: string; onClick: () => void } | null) => <div className="tq-dock" ref={dockRef}><BentoDock label="Phần" accent="lime" current={section} onPick={id => setSection(id as Section)} items={SECTIONS.map(([id, label, Icon]) => ({ id, label, icon: Icon }))} add={add} /></div>;
  return section === 'build' ? <BuildHabits notify={notify} initialQuick={initialQuick} dock={dock} />
    : <div className="mini-app-content life-app habits-app tq">{section === 'quit' ? <QuitPanel notify={notify} /> : <ScreenPanel notify={notify} />}{dock(null)}</div>;
}
