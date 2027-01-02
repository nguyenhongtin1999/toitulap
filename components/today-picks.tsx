'use client';
// Trang Hôm nay: gợi ý theo khung giờ, bám Giờ sinh hoạt. Mỗi lúc hỏi đúng một điều hay phân vân, đưa một gợi ý kèm lý do, rồi tới lựa chọn khác.
// Không điểm danh, không tự thêm việc; chỉ nhắc khi người dùng đặt. Cách tính ở lib/today-picks.ts, nội dung ở content/today-picks.ts.
import { useEffect, useMemo, useRef, useState } from 'react';
import { BedDouble, BellPlus, Bell, CalendarClock, Check, ChevronRight, Clock3, Hourglass, Lightbulb, ListTodo, MapPin, Moon, RefreshCw, Settings2, Shuffle, Sun, Sunrise, Sunset, Wallet, X } from 'lucide-react';
import '../app/today-picks.css';
import { dayRhythm, emptyDayRhythm, RHYTHM_PHASES, rhythmContext, saveRhythmSettings } from '../lib/day-rhythm.mjs';
import type { DayRhythm, RhythmContext, RhythmSettings } from '../lib/day-rhythm-types';
import { actionText, costText, fillText, findPick, nextSlot, pickArt, pickReason, priceText, timeText, tonesOf, type PickQuestion, type PickSlot, type TodayPick } from '../lib/today-picks';
import { todayReminders } from '../lib/today-view.mjs';
import type { Reminder } from '../lib/everyday';
import { uid } from '../lib/everyday';
import type { PersonalTask } from '../lib/task-board';
import { useAccount } from './account-provider';
import { RecurringRunner } from './cash-plan-panels';
import { openRecurringTab, useDueSoon, type DueTarget } from './commitments-workspace';
import type { DayAction } from './day-action-view';
import { useLife } from './life-workspace';
import { RhythmMusicDialog, RhythmSettingsDialog } from './today-rhythm';
import { AfterPick, Art, artUrl, BookSheet, copyText, ListSheet, PickSheet, RemindSheet, shortName, type BookPart } from './today-picks-sheets';
import { isNightScene, TodayWindow } from './today-window';
import { useTodayPicks } from './use-today-picks';

export type TodayPicksProps = {
  items: readonly PersonalTask[]; now: Date; ready: boolean; useHistory: boolean;
  notify: (text: string, undo?: () => void) => void; onOpen: (action: DayAction) => void;
  /** Mở trang ghi chú với câu mở đầu có sẵn. */ onNote: (text: string) => void;
  /** Mở bảng lời nhắc đầy đủ: ngày, giờ, lặp lại. */ onReminder: (draft: Reminder) => void;
  /** Tấm “Sổ ghi của bạn” mở từ nút ba chấm trên hàng thẻ. */ more: boolean; onMore: (open: boolean) => void;
  onBook: (part: BookPart) => void; onGoal: () => void; onReview: () => void;
};
type Open = { kind: 'list' } | { kind: 'pick'; pick: string; pool?: string[]; fromList?: boolean } | { kind: 'remind'; text: string } | null;
const PHASE_ICON = { overnight: Moon, early: Sunrise, homeward: Sunset, evening: Moon, winddown: BedDouble } as Partial<Record<string, typeof Sun>>;
const dateText = (day: string) => { const text = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`)); return `${text} ${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`; };
const act = (appId: string, kind: string, title: string, recordId?: string): DayAction => ({ id: `today-picks:${recordId ?? kind}`, kind, title, reason: '', label: `Mở ${title}`, appId, source: 'Hôm nay', ...(recordId ? { recordId } : {}) });
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.reduceMotion === 'true';
/** Kéo nút đang chọn vào giữa hàng cuộn ngang. */
function useCentered(key: string) {
  const ref = useRef<HTMLDivElement>(null), first = useRef(true);
  useEffect(() => { const row = ref.current, chosen = row?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (row && chosen) row.scrollTo({ left: Math.max(0, chosen.offsetLeft - row.clientWidth / 2 + chosen.offsetWidth / 2), behavior: first.current || calm() ? 'auto' : 'smooth' }); first.current = false; }, [key]);
  return ref;
}

/* ---------------------------------------------------------------- phần trên */
function Top({ context, scene, slot, preview, turn, onPreview, onSettings, onShuffle }: { context: RhythmContext; scene: PickSlot; slot: PickSlot; preview: string | null; turn: number; onPreview: (slot: string | null) => void; onSettings: () => void; onShuffle: () => void }) {
  const shown = preview ?? slot, rail = useCentered(shown);
  return <section className="tp-top" aria-label="Gợi ý theo nhịp 24 giờ">
    <div className="tp-clock"><p><b><Clock3 size={21} strokeWidth={2.3} aria-hidden="true" /><time dateTime={`${context.day}T${context.time}:00+07:00`}>{context.time}</time></b><span>Giờ Việt Nam, {dateText(context.day)}</span></p><button type="button" onClick={onSettings}><Settings2 size={19} strokeWidth={2.2} aria-hidden="true" />Giờ sinh hoạt</button></div>
    <div className="tp-hero"><TodayWindow slot={scene} /><small>{preview && 'Xem thử: '}{context.label}</small><h2>Theo nhịp<br /><em>của bạn.</em></h2>
      <p>{context.quiet ? <><span>Nhạc nhẹ, góc yên.</span> <span>Chọn một khoảng hợp mình.</span></> : <><span>Ăn gì, nghỉ sao, làm gì cho tiện?</span> <span>Chọn theo ý mình.</span></>}</p>
      <footer><span>{preview ? `Hiện tại ${context.time}` : context.personal ? context.range : 'Gợi ý theo giờ Việt Nam'}</span><button type="button" onClick={onShuffle}><RefreshCw size={18} strokeWidth={2.4} key={turn} data-turn={turn > 0 || undefined} aria-hidden="true" />Đổi gợi ý</button></footer></div>
    <div className="tp-rail" ref={rail} role="group" aria-label="Xem gợi ý theo khung giờ">{RHYTHM_PHASES.map(part => { const Icon = PHASE_ICON[part.id] ?? Sun; return <button type="button" key={part.id} aria-pressed={part.id === shown} onClick={() => onPreview(part.id === slot ? null : part.id)}><span><Icon size={17} strokeWidth={2.2} aria-hidden="true" />{part.short}</span><b>{part.sample}</b>{preview && part.id === slot && <i aria-label="Khung giờ hiện tại" />}</button>; })}</div>
    {preview && <button type="button" className="tp-now" onClick={() => onPreview(null)}><Clock3 size={18} strokeWidth={2.3} aria-hidden="true" />Về khung hiện tại</button>}
  </section>;
}

/* ---------------------------------------------------------------- lời nhắc và mốc của người dùng */
type Kept = { key: string; icon: 'bell' | 'task' | 'due'; when: string; title: string; onOpen: () => void; onSkip?: () => void };
const KEPT_ICON = { bell: Bell, task: ListTodo, due: CalendarClock };
/** Chỉ hiện khi hôm nay có lời nhắc đã đặt, việc đã ghi ngày, hay khoản sắp đến hạn. */
function KeptToday({ rows, rest, onAll }: { rows: Kept[]; rest: number; onAll: () => void }) {
  if (!rows.length) return null;
  return <section className="tp-kept" aria-labelledby="tp-kept-title"><h3 id="tp-kept-title">Hôm nay cần nhớ</h3><ul>{rows.map(row => { const Icon = KEPT_ICON[row.icon]; return <li key={row.key}><button type="button" onClick={row.onOpen}><Icon size={19} strokeWidth={2.2} aria-hidden="true" /><b>{row.when}</b><span>{row.title}</span>{!row.onSkip && <ChevronRight size={19} strokeWidth={2.3} aria-hidden="true" />}</button>{row.onSkip && <button type="button" className="tp-skip" aria-label={`Bỏ nhắc ${row.title}`} onClick={row.onSkip}><X size={19} strokeWidth={2.4} aria-hidden="true" /></button>}</li>; })}</ul>{rest > 0 && <button type="button" className="tp-text" onClick={onAll}>Còn {rest} mốc khác<ChevronRight size={17} strokeWidth={2.6} aria-hidden="true" /></button>}</section>;
}

/** Ba lựa chọn đứng sau gợi ý đang xem, ưu tiên những thứ không trùng hình nhau. */
function nextThree(rows: readonly TodayPick[], index: number, pick: TodayPick) {
  const after = [...rows.slice(index + 1), ...rows.slice(0, index + 1)].filter(row => row.id !== pick.id), arts = new Set([pickArt(pick)]), out: TodayPick[] = [];
  for (const row of after) if (out.length < 3 && !arts.has(pickArt(row))) { arts.add(pickArt(row)); out.push(row); }
  for (const row of after) if (out.length < 3 && !out.includes(row)) out.push(row);
  return out;
}

/* ---------------------------------------------------------------- trang */
/** Đổi người dùng thì mở lại trang từ đầu: câu đang xem, tấm đang mở và khung đang xem thử không theo sang người khác. */
export function TodayPicks(props: TodayPicksProps) { const owner = useAccount().session.account?.id || 'guest'; return <PicksPage key={owner} owner={owner} {...props} />; }
function PicksPage(props: TodayPicksProps & { owner: string }) {
  const { owner, items, now, ready, useHistory, notify, onOpen } = props, life = useLife(), { isMember } = useAccount(), at = now.getTime(), locked = !life.ready || !!life.conflicts.diary;
  const stored = life.values.diary.rhythm, rhythm: DayRhythm = useMemo(() => life.conflicts.diary ? emptyDayRhythm() : dayRhythm(stored), [life.conflicts.diary, stored]);
  const [preview, setPreview] = useState<string | null>(null), [asked, setAsked] = useState<Record<string, string>>({}), [turns, setTurns] = useState<Record<string, number>>({}), [spin, setSpin] = useState(0), [open, setOpen] = useState<Open>(null), [listed, setListed] = useState(false), [panel, setPanel] = useState<'settings' | 'music' | null>(null);
  const picks = useTodayPicks({ owner, now: at, rhythm, preview, cityFallback: life.values.clothing?.cityId, remember: useHistory }), { clock, settings, questions, chosen } = picks;
  const context = rhythmContext(at, rhythm, preview) as RhythmContext, due = useDueSoon(clock.day, 3, 'all'), page = useRef<HTMLDivElement>(null);
  const slotKey = `${clock.day}:${clock.slot}`, question: PickQuestion | undefined = questions.find(row => row.id === asked[slotKey]) ?? questions[0], turnKey = question ? `${slotKey}:${question.id}` : '', turn = turns[turnKey] ?? 0;
  const pills = useCentered(turnKey), picked = question && chosen[question.id] ? findPick(chosen[question.id]!) : undefined, fit = question ? question.picks.slice(0, question.fit) : [], index = fit.length ? turn % fit.length : 0, pick = picked ?? fit[index];
  const others = pick ? nextThree(fit, index, pick) : [], next = nextSlot(clock);
  // Mở một tấm thì cất lời báo của việc trước, để không nằm đè lên nút của tấm.
  const covered = !!open || props.more || !!panel;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- notify là hàm mới ở mỗi lần vẽ; chỉ cất khi vừa mở tấm
  useEffect(() => { if (covered) notify(''); }, [covered, open?.kind]);
  // Tải sẵn hình của gợi ý kế tiếp để bấm “Cái khác” là thấy ngay.
  const upcoming = fit.length > 1 ? pickArt(fit[(index + 1) % fit.length]!) : ''; useEffect(() => { if (upcoming) new Image().src = artUrl(upcoming); }, [upcoming]);
  if (!ready || !life.ready || !question || !pick) return <p className="tp-wait" role="status">Đang mở Hôm nay…</p>;

  const show = (slot: string | null) => { setPreview(slot); setOpen(null); setListed(false); };
  const shuffle = () => { setSpin(spin + 1); if (!picked) setTurns({ ...turns, [turnKey]: turn + 1 }); else { const open = questions.filter(row => !chosen[row.id]); if (open.length) setAsked({ ...asked, [slotKey]: open[0]!.id }); else setTurns({ ...turns, [turnKey]: turn + 1 }); } };
  const openApp = (row: TodayPick) => { if (!row.open) return; setOpen(null); setListed(false); if (row.open.app === 'music') setPanel('music'); else onOpen(act(row.open.app, row.open.kind, row.name, row.open.ref)); };
  const copied = (done: boolean, what: string) => notify(done ? what === 'tin nhắn' ? 'Đã chép. Mở tin nhắn rồi dán vào.' : `Đã chép ${what}.` : 'Chưa chép được. Chạm giữ vào chữ để chép tay.');
  const take = (row: TodayPick, line?: string) => {
    if (line === undefined && (row.messages || row.opener)) { setOpen({ kind: 'pick', pick: row.id }); return; }
    const undo = picks.choose(question.id, row.id); setOpen(null); setListed(false);
    if (row.opener && line) props.onNote(line); else if (row.messages && line) void copyText(line).then(done => copied(done, 'tin nhắn')); else notify(`${question.done}: ${row.name}.`, undo);
  };
  const random = (pool: string[], not?: string) => { const rest = pool.filter(id => id !== not), id = rest[Math.floor(Math.random() * rest.length)] ?? pool[0]; if (id) setOpen({ kind: 'pick', pick: id, pool, fromList: true }); };
  const hide = (row: TodayPick) => { const undo = picks.hide(row.id); setOpen(null); notify(`Không gợi ý “${shortName(row)}” nữa.`, undo); };
  const saveReminders = (reminders: Reminder[]) => !locked && life.set('diary', { ...life.values.diary, reminders, updatedAt: Date.now() });
  const remind = (title: string, day: string, time: string) => {
    const row: Reminder = { id: uid(), title, day, time, repeat: 'none', active: true, ack: '' };
    if (!saveReminders([row, ...life.values.diary.reminders])) { notify('Chưa lưu được lời nhắc. Thử lại sau một chút.'); return; }
    setOpen(null); notify(`Sẽ nhắc “${title}” lúc ${time.replace(/^0/, '')}${day === clock.day ? '' : ' ngày mai'}.`);
  };
  const skip = (row: Reminder & { occurrence: string }) => { const mark = (ack: string) => saveReminders(life.values.diary.reminders.map(item => item.id === row.id ? { ...item, ack } : item)); if (mark(row.occurrence)) notify(`Đã bỏ nhắc “${row.title}” hôm nay.`, () => { void mark(row.ack); }); else notify('Chưa lưu được. Thử lại sau một chút.'); };
  const openDue = (target: DueTarget) => onOpen(target === 'garage' ? act('transport', 'transport:garage', 'Xe của tôi') : target === 'home' ? act('homecare', 'house:homebook', 'Sổ nhà') : target === 'papers' ? act('documents', 'papers:warranty', 'Bảo hành và thẻ') : act('money', `wallet:${target}`, 'Ví'));
  const kept: Kept[] = [
    ...(locked ? [] : (todayReminders(life.values.diary.reminders, at) as (Reminder & { occurrence: string })[]).filter(row => row.occurrence === clock.day).map(row => ({ key: `r:${row.id}`, icon: 'bell' as const, when: row.time.replace(/^0/, ''), title: row.title, onOpen: () => props.onReminder(row), onSkip: () => skip(row) }))),
    ...items.filter(row => row.promoted && !row.done && !row.deletedAt && !row.archivedAt && row.dueOn === clock.day).map(row => ({ key: `t:${row.id}`, icon: 'task' as const, when: 'Hôm nay', title: row.text, onOpen: () => onOpen(act('tasks', 'task', 'Việc', row.id)) })),
    ...due.map(row => ({ key: `d:${row.key}`, icon: 'due' as const, when: row.due.daysLeft < 0 ? 'Trễ hạn' : row.due.daysLeft === 0 ? 'Hôm nay' : row.due.daysLeft === 1 ? 'Mai' : `${row.due.daysLeft} ngày`, title: row.title, onOpen: () => { if (row.card) openRecurringTab('card'); openDue(row.target); } })),
  ];
  const saveSettings = (value: RhythmSettings, baseline: string) => { try { return !locked && life.set('diary', { ...life.values.diary, rhythm: saveRhythmSettings(dayRhythm(life.values.diary.rhythm), value, baseline), updatedAt: Date.now() }); } catch { return false; } };

  const tones = tonesOf([pick, ...others]), cost = costText(pick, question.id), CostIcon = priceText(pick) || cost.startsWith('Không') ? Wallet : Hourglass, reason = pickReason(clock, question.id, pick, settings), sheet = open?.kind === 'pick' ? findPick(open.pick) : undefined;
  // Ca đêm tính khung theo giờ vào ca, nên cảnh ngoài cửa sổ và dải giờ vẫn đi theo đồng hồ.
  const current = (clock.plan === 'night' ? context.clockPhase : clock.live ? clock.slot : pickSlotNow(at, rhythm)) as PickSlot, scene = (preview ?? current) as PickSlot, unset = !Object.values(rhythm.settings).some(value => typeof value === 'string' && /^\d/.test(value));
  return <div className="tp" ref={page} data-slot={scene} data-night={isNightScene(scene) || undefined}>
    <RecurringRunner />
    <Top context={context} scene={scene} slot={current} preview={preview} turn={spin} onPreview={show} onSettings={() => setPanel('settings')} onShuffle={shuffle} />
    <h2 className="tp-question">{question.ask}</h2>
    <div className="tp-pills" ref={pills} role="group" aria-label="Đang phân vân gì">{questions.map(row => <button type="button" key={row.id} aria-pressed={row.id === question.id} onClick={() => setAsked({ ...asked, [slotKey]: row.id })}><Art name={row.art} eager />{row.label}{chosen[row.id] && <Check size={16} strokeWidth={3.4} aria-label="đã chọn" />}</button>)}</div>
    <section className="tp-card" data-tone={tones[0]} key={`${turnKey}:${pick.id}`} aria-label={question.ask}>
      <button type="button" className="tp-face" onClick={() => setOpen({ kind: 'pick', pick: pick.id })} aria-label={`Xem kỹ ${pick.name}`}><span><strong>{pick.name}</strong><span>{fillText(pick.line, clock.day, settings.city)}</span></span><Art name={pickArt(pick)} eager /></button>
      <ul><li><i data-v="1"><Clock3 size={17} strokeWidth={2.4} aria-hidden="true" /></i>{reason}</li>{cost && <li><i data-v="2"><CostIcon size={17} strokeWidth={2.4} aria-hidden="true" /></i>{cost}</li>}{pick.place && <li><i data-v="3"><MapPin size={17} strokeWidth={2.4} aria-hidden="true" /></i>{pick.place}</li>}{pick.tip && <li><i data-v="4"><Lightbulb size={17} strokeWidth={2.4} aria-hidden="true" /></i>{pick.tip}</li>}</ul>
      {picked ? <AfterPick question={question} pick={pick} onOpen={() => setOpen({ kind: 'pick', pick: pick.id })} onApp={openApp} onRemind={() => setOpen({ kind: 'remind', text: pick.name })} onUndo={() => { picks.choose(question.id, null); }} />
        : <div className="tp-do"><button type="button" className="tp-main" onClick={() => take(pick)}>{actionText(question, pick)}</button>{fit.length > 1 && <button type="button" className="tp-side" onClick={() => setTurns({ ...turns, [turnKey]: turn + 1 })}><Shuffle size={19} strokeWidth={2.3} aria-hidden="true" />Cái khác</button>}</div>}
    </section>
    <span className="day-visually-hidden" role="status" aria-live="polite">{picked ? 'Bạn đã chọn' : 'Gợi ý'}: {pick.name}</span>
    {others.length > 0 && <section className="tp-others" aria-labelledby="tp-others-title"><header><h3 id="tp-others-title">Hoặc chọn</h3><button type="button" className="tp-text" onClick={() => { setListed(true); setOpen({ kind: 'list' }); }}>Xem cả {question.picks.length}<ChevronRight size={17} strokeWidth={2.6} aria-hidden="true" /></button></header>
      <div>{others.map((row, i) => <button type="button" key={row.id} data-tone={tones[i + 1]} onClick={() => setOpen({ kind: 'pick', pick: row.id })}><Art name={pickArt(row)} eager /><b>{shortName(row)}</b><span>{priceText(row) || timeText(row)}</span></button>)}</div></section>}
    <KeptToday rows={kept.slice(0, 4)} rest={kept.length - 4} onAll={() => onOpen(act('calendar', 'app', 'Lịch'))} />
    <button type="button" className="tp-next" onClick={() => { show(next.slot === current ? null : next.slot); page.current?.closest('.mini-app-scroll')?.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); }}><span><small>{next.when}</small><b>{next.title}</b></span><em aria-hidden="true">{next.rows.map((row, i) => <i key={row[0]} data-tone={(['yellow', 'sky', 'pink'] as const)[i]}><Art name={row[2]} /></i>)}</em></button>
    <button type="button" className="tp-row" onClick={() => setOpen({ kind: 'remind', text: '' })}><i><BellPlus size={21} strokeWidth={2.2} aria-hidden="true" /></i><span><b>Nhắc tôi một việc</b>Chỉ nhắc khi bạn đặt</span><ChevronRight size={20} strokeWidth={2.3} aria-hidden="true" /></button>
    {unset && !locked && <button type="button" className="tp-row" onClick={() => setPanel('settings')}><i><Settings2 size={21} strokeWidth={2.2} aria-hidden="true" /></i><span><b>Đặt Giờ sinh hoạt</b>Biết giờ giấc thì gợi ý sát hơn</span><ChevronRight size={20} strokeWidth={2.3} aria-hidden="true" /></button>}

    {listed && <ListSheet picks={picks} question={question} tone={tones[0]!} seen={chosen[question.id] ?? ''} onPick={row => setOpen({ kind: 'pick', pick: row.id, fromList: true })} onRandom={pool => random(pool.map(row => row.id))} onClose={() => { setListed(false); setOpen(null); }} />}
    {sheet && open?.kind === 'pick' && <PickSheet picks={picks} question={question} pick={sheet} again={open.pool && open.pool.length > 1 ? () => random(open.pool!, sheet.id) : undefined} onTake={line => take(sheet, line ?? '')} onApp={openApp} onRemind={() => setOpen({ kind: 'remind', text: sheet.name })} onUndo={() => { picks.choose(question.id, null); }} onHide={() => hide(sheet)} onCopied={copied} onClose={() => setOpen(listed ? { kind: 'list' } : null)} />}
    {open?.kind === 'remind' && <RemindSheet picks={picks} text={open.text} disabled={locked} onSave={remind} onMore={(title, day, time) => { setOpen(null); setListed(false); props.onReminder({ id: uid(), title, day, time, repeat: 'none', active: true, ack: '' }); }} onClose={() => setOpen(listed ? { kind: 'list' } : null)} />}
    {props.more && <BookSheet onPart={part => { props.onMore(false); if (part === 'habits') onOpen(act('habits', 'app', 'Thói quen')); else if (part === 'chores') onOpen(act('homecare', 'house-chores', 'Việc nhà')); else props.onBook(part); }} onGoal={() => { props.onMore(false); props.onGoal(); }} onReview={() => { props.onMore(false); props.onReview(); }} onClose={() => props.onMore(false)} />}
    {panel === 'settings' && <RhythmSettingsDialog value={rhythm.settings} onSave={saveSettings} onClose={() => setPanel(null)} storageLabel={isMember && life.consent.diary ? 'Lưu cùng Nhật ký theo lựa chọn đồng bộ hiện tại.' : 'Lưu riêng trên trình duyệt này, theo bản Nhật ký của bạn.'} />}
    {panel === 'music' && <RhythmMusicDialog onClose={() => setPanel(null)} />}
  </div>;
}
/** Khung đang diễn ra thật khi người dùng xem thử khung khác. */
const pickSlotNow = (at: number, rhythm: DayRhythm): PickSlot => { const context = rhythmContext(at, rhythm, null) as RhythmContext; return (RHYTHM_PHASES.some(row => row.id === context.phase) ? context.phase : context.clockPhase) as PickSlot; };
