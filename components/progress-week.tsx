'use client';
// Phần “Tuần này” của trang Tiến độ: năm vòng nhỏ cho năm mảng, chồng thẻ kể lại tuần (vuốt ngang để sang thẻ khác),
// việc của tuần (thử thách Cò gợi ý và điều mình tự hứa), tám tuần gần đây.
import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Lightbulb } from 'lucide-react';
import { ArticleLink } from './life-article';
import { HabitArticlePanel, calmMotion } from './habit-parts';
import { Bar, Head, Layer, Panel, PastWeeks, Picture, RingPicture, Tile, order } from './progress-parts';
import type { OpenApp } from './progress-road';
import { useScoreCardShown } from './progress-today';
import type { useLifeSpace } from './use-life-space';
import { WEEKLY_DEFS, WEEKLY_TARGET, weeklyChange, weeklyView } from '../lib/coach';
import { shortDay } from '../lib/habit-bento';
import { WEEKLY_AREAS, type WeekCommitment } from '../lib/life-spaces';
import { AREA_LOOK } from '../lib/progress-art';
import { deckPlace, held, playDeck, settleCard, type DeckMove } from '../lib/progress-motion';
import { areaDelta, areaInSentence, justStarted, keepUnits, promiseTitle, rankText, storyCards, weekSpan, weekStack, type StoryCard } from '../lib/progress-story';
import { AREAS, type AreaKey, type ScoreBooks, type SelfScore } from '../lib/self-score';
import { COMMIT_EXAMPLES, COMMIT_TARGETS, commitChange, commitDelete, commitView } from '../lib/week-commit';

type Space = ReturnType<typeof useLifeSpace>;
type Open = (area: AreaKey) => void;

export function WeekPart({ goals, books, score, story, today, notify, onOpenArea, onOpenApp }: { goals: Space; books: ScoreBooks; score: SelfScore; story: Omit<Parameters<typeof storyCards>[0], 'score' | 'today'>; today: string; notify: (message: string) => void; onOpenArea?: Open; onOpenApp?: OpenApp }) {
  const [area, setArea] = useState<AreaKey | null>(null), [shown, setShown] = useScoreCardShown();
  const cards = useMemo(() => storyCards({ score, today, ...story }), [score, today, story]);
  const before = score.trend.slice(0, -1).some(week => week.total !== null), fresh = score.total === null;
  return <>
    <Head note={weekSpan(score.weekStart, score.weekEnd)} title="Tiến độ" />
    <div className="td-rings" role="group" aria-label="Năm mảng tuần này">{score.areas.map((item, i) => { const look = AREA_LOOK[item.key]; return <button type="button" key={item.key} data-tone={look.tone} data-empty={item.score === null || undefined} style={order(i)} aria-label={`${look.name}: ${item.score === null ? 'chưa tính tuần này' : `${item.score} điểm`}`} onClick={() => setArea(item.key)}>
      <RingPicture name={look.art} percent={item.score ?? 0} /><b>{item.score ?? '–'}</b><small>{look.short}</small>
    </button>; })}</div>
    <StoryDeck key={fresh ? 'fresh' : 'scored'} cards={cards} onOpenArea={onOpenArea} />
    {fresh && <StartList onOpenArea={onOpenArea} onOpenApp={onOpenApp} />}
    {(!fresh || before || (goals.items.some(item => item.kind === 'commit'))) && <WeekTasks goals={goals} books={books} today={today} notify={notify} onOpenArea={onOpenArea} />}
    {(!fresh || before) && <EightWeeks score={score} today={today} />}
    <ArticleLink id="diem-tu-lap" Panel={HabitArticlePanel} />
    <button type="button" className="td-toggle" role="switch" aria-checked={shown} onClick={() => setShown(!shown)}><strong>Hiện điểm ở trang Hôm nay</strong><i aria-hidden="true" /></button>
    <p className="tq-note">Điểm chỉ nhìn nhịp sinh hoạt trong tuần, không đánh giá con người bạn. Mảng chưa dùng thì không bị tính, trọng số chia lại cho các mảng còn lại. Mọi phép tính làm ngay trên máy này.</p>
    {area && <AreaPanel area={area} score={score} early={justStarted(score, today)} onClose={() => setArea(null)} onOpenArea={onOpenArea} />}
  </>;
}

// ---------------------------------------------------------------- Chồng thẻ
const REACH = 70;
function StoryDeck({ cards, onOpenArea }: { cards: readonly StoryCard[]; onOpenArea?: Open }) {
  const [at, setAt] = useState(0), [told, setTold] = useState(false), deck = useRef<HTMLDivElement>(null), move = useRef<DeckMove | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; zoom: number; on: boolean; moved: number; since: number } | null>(null), swallow = useRef(false);
  const count = cards.length, front = Math.min(at, count - 1);
  useLayoutEffect(() => { const now = move.current; move.current = null; if (now && deck.current && !calmMotion()) playDeck(deck.current, now); }, [front]);
  const flip = (step: 1 | -1, x = 0) => { if (count < 2) return; move.current = { front, step, x }; setAt((front + step + count) % count); setTold(true); };
  const card = () => deck.current?.children[front] as HTMLElement | undefined;
  const end = (event: PointerEvent, keep: boolean) => {
    const now = drag.current;
    if (!now || now.id !== event.pointerId) return;
    drag.current = null;
    if (!now.on) return;
    const face = card(), speed = now.moved / Math.max(1, event.timeStamp - now.since);
    face?.removeAttribute('style');
    if (keep && (now.moved < -REACH || speed < -.45)) flip(1, now.moved);
    else if (keep && (now.moved > REACH || speed > .45)) flip(-1, now.moved * .45);
    else if (face && !calmMotion()) settleCard(face, now.moved > 0 ? now.moved * .45 : now.moved);
  };
  const handlers = {
    onPointerDown: (event: PointerEvent) => {
      swallow.current = false;
      if (!event.isPrimary || event.button !== 0 || !deck.current || count < 2) return;
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, zoom: deck.current.getBoundingClientRect().width / deck.current.offsetWidth || 1, on: false, moved: 0, since: event.timeStamp };
    },
    onPointerMove: (event: PointerEvent) => {
      const now = drag.current;
      if (!now || now.id !== event.pointerId) return;
      const dx = event.clientX - now.x, dy = event.clientY - now.y;
      if (!now.on) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag.current = null; return; }
        if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
        now.on = true; swallow.current = true;
        try { deck.current?.setPointerCapture(event.pointerId); } catch { /* Ngón tay vừa rời màn hình. */ }
      }
      now.moved = dx / now.zoom;
      const face = card();
      // Kéo sang phải là về thẻ trước, thẻ đó bay vào từ bên trái; thẻ đang cầm chỉ nhích theo một phần.
      if (face) face.style.transform = held(now.moved > 0 ? now.moved * .45 : now.moved);
    },
    onPointerUp: (event: PointerEvent) => end(event, true),
    onPointerCancel: (event: PointerEvent) => end(event, false),
    // Kéo xong nhả tay trên nút thì không tính là bấm nút.
    onClickCapture: (event: { preventDefault: () => void; stopPropagation: () => void }) => { if (swallow.current) { swallow.current = false; event.preventDefault(); event.stopPropagation(); } },
  };
  return <section className="td-story" aria-roledescription="chồng thẻ" aria-label="Bản tin tuần">
    <div className="td-deck" ref={deck} {...handlers}>{cards.map((item, i) => { const place = deckPlace(i, front, count); return <article key={item.id} className="td-card" data-at={Math.min(place, 3)} data-tone={item.tone} data-art={'digits' in item.art ? 'digits' : 'level' in item.art ? 'plant' : item.open ? 'small' : undefined} data-scored={item.score !== undefined || undefined} inert={place !== 0}>
      <span className="tq-tag">{item.tag}</span><h3>{item.title}</h3>
      {item.score !== undefined && <p className="td-big"><b>{item.score}</b> <small>điểm</small></p>}
      <p className="td-say">{keepUnits(item.text)}</p>
      {item.open && onOpenArea && <button type="button" className="tq-main" onClick={() => onOpenArea(item.open!)}><ArrowUpRight size={19} strokeWidth={2.6} aria-hidden="true" />{AREA_LOOK[item.open].open}</button>}
      {/* Chỉ nạp hình của thẻ đang xem và hai thẻ liền kề. */}
      <span className="td-card-art">{(place < 2 || place === count - 1) && <CardArt art={item.art} />}</span>
    </article>; })}</div>
    {count > 1 && <div className="td-flip"><button type="button" aria-label="Thẻ trước" onClick={() => flip(-1)}><ChevronLeft size={22} strokeWidth={2.5} aria-hidden="true" /></button><span aria-hidden="true">{cards.map((item, i) => <i key={item.id} data-now={i === front || undefined} />)}</span><button type="button" aria-label="Thẻ sau" onClick={() => flip(1)}><ChevronRight size={22} strokeWidth={2.5} aria-hidden="true" /></button></div>}
    <p className="day-visually-hidden" aria-live="polite">{told ? `Thẻ ${front + 1} trên ${count}: ${cards[front]!.title}` : ''}</p>
  </section>;
}
function CardArt({ art }: { art: StoryCard['art'] }) {
  if ('picture' in art) return <Picture name={art.picture} size={224} />;
  if ('level' in art) return <Layer name={`level-${art.level + 1}`} />;
  const digits = String(art.digits);
  return <><span className="day-visually-hidden">{art.digits} điểm</span><span className="td-digits" data-count={digits.length} aria-hidden="true">{[...digits].map((digit, i) => <Layer key={i} name={`digit-${Number(digit)}`} />)}</span></>;
}

// ---------------------------------------------------------------- Chưa có điểm
function StartList({ onOpenArea, onOpenApp }: { onOpenArea?: Open; onOpenApp?: OpenApp }) {
  const rows = [
    ['Điểm danh một thói quen', 'Mảng Thói quen có điểm ngay', 'calendar', 'violet', () => onOpenArea?.('habits')],
    ['Ghi một khoản chi', 'Đặt thêm ngân sách để được chấm điểm', 'savings', 'yellow', () => onOpenArea?.('money')],
    ['Ghi giờ ngủ đêm qua', 'Mảng Sức khoẻ bắt đầu có điểm', 'sleep', 'coral', () => onOpenApp ? onOpenApp('health', 'sleep') : onOpenArea?.('health')],
    ['Đọc 10 phút rồi ghi lại', 'Mảng Học & đọc có điểm ngay', 'book', 'mint', () => onOpenArea?.('learning')],
  ] as const;
  return <><h3 className="tq-title" id="progress-start">Chọn một việc để bắt đầu</h3>
    <ul className="tq-list" aria-labelledby="progress-start">{rows.map(([title, note, art, tone, go], i) => <li key={title} className="tq-row" data-tone={tone} style={order(i)}><button type="button" className="tq-idea" onClick={go}><Tile name={art} /><span><strong>{keepUnits(title)}</strong><small>{note}</small></span><span className="tq-mark">Mở</span></button></li>)}</ul></>;
}

// ---------------------------------------------------------------- Việc của tuần
function WeekTasks({ goals, books, today, notify, onOpenArea }: { goals: Space; books: ScoreBooks; today: string; notify: (message: string) => void; onOpenArea?: Open }) {
  const mine = useMemo(() => ({ ...books, goals: goals.items }), [books, goals.items]);
  const week = useMemo(() => weeklyView(mine, today), [mine, today]), promise = useMemo(() => commitView(mine, today), [mine, today]);
  const [panel, setPanel] = useState<'challenge' | null>(null), [form, setForm] = useState<(WeekCommitment & { error: string }) | null>(null);
  const apply = (change: Parameters<typeof goals.apply>[0][number], done: string) => { const result = goals.apply([change]); notify(result.ok ? done : result.reason); return result.ok; };
  const respond = (accept: boolean) => { if (apply(weeklyChange(week.monday, { ...week.challenge!, status: accept ? 'accepted' : 'declined' }), accept ? 'Đã nhận thử thách tuần này. Cố lên!' : 'Đã bỏ qua tuần này.')) setPanel(null); };
  const save = () => {
    if (!form) return;
    if (!form.text.trim()) { setForm({ ...form, error: 'Viết một câu cụ thể, ví dụ như dòng gợi ý.' }); return; }
    const result = goals.apply([commitChange(promise.monday, { text: form.text.trim(), area: form.area, target: form.target })]);
    if (result.ok) { setForm(null); notify('Đã ghi lời hứa tuần này.'); } else setForm({ ...form, error: result.reason });
  };
  const c = promise.current, area = week.challenge && AREA_LOOK[week.challenge.area], taken = week.challenge?.status === 'accepted';
  return <section className="tq-card" aria-labelledby="progress-tasks">
    <header><div><h3 id="progress-tasks">Việc của tuần</h3><p>{week.daysLeft ? keepUnits(`Còn ${week.daysLeft} ngày nữa là hết tuần`) : 'Hôm nay là ngày cuối tuần'}</p></div></header>
    <ul className="td-tasks">
      <li>{!week.challenge || !area ? <div className="td-task"><Tile name="target" tone="coral" /><span><strong>Thử thách tuần</strong><small>Ghi thêm dữ liệu vài ngày, Cò sẽ gợi ý thử thách cho mảng còn yếu.</small></span></div> : <>
        <button type="button" className="td-task" onClick={() => setPanel('challenge')}><Tile name="target" tone="coral" /><span><small>{taken ? 'Thử thách tuần' : 'Cò gợi ý thử thách'}</small><strong>{WEEKLY_DEFS[week.challenge.area].title}</strong>
          {taken && <Bar percent={week.score ?? 0} mark={WEEKLY_TARGET} tone={area.tone} />}
          <small>{keepUnits(taken ? week.done ? `Xong rồi, ${areaInSentence(week.challenge.area)} đang ${week.score} điểm` : `${area.name} đang ${week.score ?? 0}, cần ${WEEKLY_TARGET} điểm` : week.challenge.status === 'declined' ? 'Bạn đã để qua tuần này' : `Đưa ${areaInSentence(week.challenge.area)} lên ${WEEKLY_TARGET} điểm${week.challenge.basedOn === 'last' ? ', mảng thấp nhất tuần trước' : ''}`)}</small></span></button>
        {!taken && <div className="td-duo">{week.challenge.status === 'suggested' && <button type="button" className="tq-soft" onClick={() => respond(false)}>Để tuần sau</button>}<button type="button" className="tq-main" onClick={() => respond(true)}>Nhận thử thách</button></div>}</>}</li>
      <li><button type="button" className="td-task" onClick={() => setForm(c ? { text: c.text, area: c.area, target: c.target, error: '' } : { text: '', area: 'habits', target: 70, error: '' })}><Tile name="promise" tone="yellow" />{c ? <span><small>Mình tự hứa</small><strong>{keepUnits(promiseTitle(c.text))}</strong>
        <Bar percent={c.score ?? 0} mark={c.target} tone={AREA_LOOK[c.area].tone} />
        <small>{keepUnits(c.score === null ? `${AREA_LOOK[c.area].name} chưa có điểm tuần này, cần ${c.target} điểm` : c.met ? `${AREA_LOOK[c.area].name} ${c.score} điểm, đã giữ lời` : `${AREA_LOOK[c.area].name} đang ${c.score}, cần ${c.target} điểm`)}</small></span>
        : <span><strong>Tự hứa một điều cho tuần này</strong><small>Cuối tuần, điểm của mảng bạn chọn cho biết đã giữ lời chưa.</small></span>}{!c && <ChevronRight size={20} strokeWidth={2.3} aria-hidden="true" />}</button></li>
    </ul>

    {panel === 'challenge' && week.challenge && area && <Panel title={WEEKLY_DEFS[week.challenge.area].title} tone="coral" onClose={() => setPanel(null)} cover={{ art: 'target', tag: week.daysLeft ? `Còn ${week.daysLeft} ngày` : 'Ngày cuối tuần', note: keepUnits(`${area.name} ${week.score === null ? 'chưa có điểm' : `đang ${week.score}`}, cần ${WEEKLY_TARGET} điểm`) }}
      footer={taken ? <button type="button" className="tq-main" onClick={() => onOpenArea?.(week.challenge!.area)}><ArrowUpRight size={19} strokeWidth={2.6} aria-hidden="true" />{area.open}</button> : <>{week.challenge.status === 'suggested' && <button type="button" className="tq-soft" onClick={() => respond(false)}>Để tuần sau</button>}<button type="button" className="tq-main" onClick={() => respond(true)}>Nhận thử thách</button></>}>
      <p className="tq-say">{WEEKLY_DEFS[week.challenge.area].text}</p>
      <div className="td-wide"><Bar percent={week.score ?? 0} mark={WEEKLY_TARGET} tone={area.tone} /></div>
      <PastWeeks rows={week.history.map(row => ({ id: row.monday, label: `Tuần ${shortDay(row.monday)}, ${areaInSentence(row.area)}`, value: row.final === null ? 'Chưa có điểm' : `${row.final} điểm`, met: row.completed }))} />
    </Panel>}
    {form && <Panel title="Điều mình tự hứa tuần này" picture="promise" tone="yellow" onClose={() => setForm(null)} footer={<><button type="button" className="tq-soft" onClick={() => { if (!c) setForm(null); else if (apply(commitDelete(promise.monday), 'Đã xoá lời hứa tuần này.')) setForm(null); }}>{c ? 'Xoá' : 'Huỷ'}</button><button type="button" className="tq-main" onClick={save}>Lưu lời hứa</button></>}>
      <label className="tq-field">Lời hứa<textarea rows={2} maxLength={200} value={form.text} placeholder={COMMIT_EXAMPLES[form.area]} aria-invalid={!!form.error && !form.text.trim() || undefined} onChange={e => setForm({ ...form, text: e.target.value, error: '' })} /></label>
      {form.error && <p className="tq-error" role="alert">{form.error}</p>}
      <fieldset className="td-pick"><legend>Mảng muốn giữ</legend><div>{WEEKLY_AREAS.map(key => <button type="button" key={key} aria-pressed={form.area === key} onClick={() => setForm({ ...form, area: key })}><Tile name={AREA_LOOK[key].art} tone={AREA_LOOK[key].tone} />{AREA_LOOK[key].name}</button>)}</div></fieldset>
      <fieldset className="td-marks"><legend>Mốc điểm cuối tuần</legend><div>{COMMIT_TARGETS.map(target => <button type="button" key={target} aria-pressed={form.target === target} aria-label={`${target} điểm`} onClick={() => setForm({ ...form, target })}>{target}</button>)}</div></fieldset>
      <PastWeeks rows={promise.history.map(row => ({ id: row.monday, label: `Tuần ${shortDay(row.monday)}, ${areaInSentence(row.c.area)}`, value: row.final === null ? 'Chưa có điểm' : `${row.final}/${row.c.target}`, met: row.met }))} />
    </Panel>}
  </section>;
}

// ---------------------------------------------------------------- Tám tuần gần đây
function EightWeeks({ score, today }: { score: SelfScore; today: string }) {
  const [picked, setPicked] = useState<string | null>(null), last = score.weeks.length - 1;
  const week = score.weeks.find(item => item.weekStart === picked) ?? score.weeks[last]!, now = week.weekStart === score.weekStart;
  return <section className="tq-card" aria-labelledby="progress-weeks">
    <header><div><h3 id="progress-weeks">8 tuần gần đây</h3><p>{now ? !justStarted(score, today) && rankText(score.total, score.trend) || 'Chạm một tuần để xem' : weekSpan(week.weekStart, week.weekEnd)}</p></div></header>
    <div className="td-weeks" role="group" aria-label="Chạm một tuần để xem">{score.weeks.map((item, i) => <button type="button" key={item.weekStart} aria-pressed={item === week} aria-label={`${weekSpan(item.weekStart, item.weekEnd)}: ${item.total === null ? 'chưa có điểm' : `${item.total} điểm`}`} style={order(i)} onClick={() => setPicked(item.weekStart)}>
      <span>{weekStack(item).map(part => <i key={part.key} data-tone={part.tone} style={{ height: `${part.height.toFixed(1)}%` }} />)}</span><small>{i === last ? 'Nay' : shortDay(item.weekStart)}</small>
    </button>)}</div>
    <div className="td-sum"><p aria-live="polite"><strong>{week.total ?? '–'}</strong> điểm</p><ul>{week.areas.map(item => { const look = AREA_LOOK[item.key]; return <li key={item.key} data-empty={item.score === null || undefined}><Tile name={look.art} tone={look.tone} size={36} /><b>{item.score ?? '–'}</b><span className="day-visually-hidden">{look.name}</span></li>; })}</ul></div>
  </section>;
}

// ---------------------------------------------------------------- Bảng của một mảng
function AreaPanel({ area, score, early, onClose, onOpenArea }: { area: AreaKey; score: SelfScore; early: boolean; onClose: () => void; onOpenArea?: Open }) {
  const look = AREA_LOOK[area], of = (week: SelfScore['weeks'][number] | undefined) => week?.areas.find(item => item.key === area) ?? null;
  const now = of(score)!, last = score.weeks.length - 1;
  return <Panel title={look.name} tone={look.tone} onClose={onClose} cover={{ art: look.art, tag: `Chiếm ${now.weight}% điểm tuần`, note: keepUnits(areaDelta(now.score, early ? null : of(score.weeks[last - 1])?.score ?? null)) }}
    footer={<button type="button" className="tq-main" onClick={() => onOpenArea?.(area)}><ArrowUpRight size={19} strokeWidth={2.6} aria-hidden="true" />{look.open}</button>}>
    <section className="tq-box"><h4>{now.score === null ? 'Vì sao chưa có điểm' : 'Vì sao có điểm này'}</h4><p>{keepUnits(now.detail)}</p></section>
    <section className="tq-box"><h4>Tám tuần của mảng này</h4><ul className="td-cols" data-tone={look.tone}>{score.weeks.map((week, i) => { const value = of(week)?.score ?? null; return <li key={week.weekStart} data-now={i === last || undefined}><span><i style={{ height: value === null ? 0 : `${Math.max(6, value)}%` }} /></span><small aria-hidden="true">{i === last ? 'Nay' : shortDay(week.weekStart)}</small><span className="day-visually-hidden">{weekSpan(week.weekStart, week.weekEnd)}: {value === null ? 'chưa tính' : `${value} điểm`}</span></li>; })}</ul></section>
    <p className="tq-line"><Lightbulb size={21} aria-hidden="true" /><span>{keepUnits(AREAS.find(item => item.key === area)!.tip)}</span></p>
  </Panel>;
}
