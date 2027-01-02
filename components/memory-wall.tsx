'use client';
// Phần “Ký ức”: máy ảnh lấy liền nhả ra từng ký ức, tường ảnh lọc theo chủ đề, câu hỏi ôn chuyện, album theo năm hoặc chặng đời,
// những người có mặt. Thứ tự các tấm, màu và cảnh 3D tính ở lib/memory-look.ts.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, ChevronDown, Pencil, Plus, Search, Shuffle } from 'lucide-react';
import { calmMotion } from './habit-parts';
import { Art, ArtTile, Cover, Head, More, Row, Scene, Title, order, type Desk } from './memory-parts';
import { printTimeline } from './memory-print';
import type { LifeItem, MemoryTag } from '../lib/life-spaces';
import { interviewState, memoryTagCounts, peopleIndex, promptOfDay, tagOf } from '../lib/memories';
import { TAG_LOOK, albumsOf, cameraShots, memoryForm, memoryRows, personTone, sceneOf, units, whenWhere, type AlbumBy, type MemoryForm, type MemoryRow, type Shot } from '../lib/memory-look';
import { memoryWhen } from '../lib/reflect';

const WALL = 10, MORE = 12, CIRCLES = 12;
const IDEAS: [MemoryTag, string][] = [['milestone', 'Lần đầu tự kiếm được tiền'], ['friends', 'Chuyến đi với bạn thân'], ['family', 'Bữa cơm ở nhà ngoại'], ['school', 'Ngày đầu tiên đi học']];

/** Ký ức vừa cất: máy ảnh nhả ra đúng tấm đó. `n` tăng mỗi lần cất. */
export type Fresh = { id: string; n: number } | null;

export function WallPart({ desk, evening, fresh, by, onBy }: { desk: Desk; evening: readonly LifeItem[]; fresh: Fresh; by: AlbumBy; onBy: (by: AlbumBy) => void }) {
  const { items, today, birthYear, open } = desk;
  const rows = useMemo(() => memoryRows(items), [items]), shots = useMemo(() => cameraShots(items, evening, today, birthYear), [items, evening, today, birthYear]), people = useMemo(() => peopleIndex(items), [items]);
  const byId = useMemo(() => new Map(rows.map(row => [row.id, row])), [rows]), years = rows.flatMap(row => row.data.year ?? []);
  const add = (start: Partial<MemoryForm>) => open({ kind: 'form', start: memoryForm(start) }), addNow = () => add({ year: today.slice(0, 4) });
  const question = <Question today={today} onTell={add} />, extras = <Extras desk={desk} count={rows.length} />;

  if (!rows.length) return <>
    <Head note="Chưa có ký ức nào" title="Ký ức" />
    <section className="hk-camera" aria-label="Cuộn phim còn trống"><span className="tq-tag">Cuộn phim còn trống</span>
      <div className="hk-slot"><span className="hk-print" data-phase="first"><i><Scene scene="childhood" size={170} /></i><strong>Tấm đầu tiên của bạn</strong><small>Vài dòng chữ cũng được</small></span></div>
      <span className="hk-camera-body" aria-hidden="true"><Art name="camera" size={216} /></span>
      <div className="hk-camera-acts"><button type="button" className="tq-main" onClick={addNow}><Plus size={20} strokeWidth={2.5} aria-hidden="true" />Cất ký ức đầu tiên</button></div>
    </section>
    <Title>Chưa biết bắt đầu từ đâu?</Title>
    <ul className="tq-list">{IDEAS.map(([tag, title], i) => <Row key={tag} i={i} picture={<span className="hk-thumb" aria-hidden="true"><Scene scene={sceneOf(tag)} size={60} /></span>} title={title} note={TAG_LOOK[tag].name} side={<span className="tq-mark">Kể</span>} onClick={() => add({ title, tag })} />)}</ul>
    {question}{extras}
  </>;
  return <>
    <Head note={units(`${rows.length} ký ức`) + (years.length ? `, từ năm ${Math.min(...years)}` : '')} title="Ký ức" side={<button type="button" className="hk-round" aria-label="Tìm ký ức" onClick={() => open({ kind: 'search' })}><Search size={21} strokeWidth={2.3} aria-hidden="true" /></button>} />
    <InstantCamera key={fresh?.n ?? 0} shots={shots} fresh={fresh ? byId.get(fresh.id) : undefined} desk={desk} onAdd={addNow} />
    <Wall items={items} rows={rows} onOpen={id => open({ kind: 'memory', id })} onAdd={addNow} />
    {question}
    <Albums desk={desk} by={by} onBy={onBy} />
    {people.length > 0 && <section aria-labelledby="hk-who"><Title id="hk-who" side={people.length > CIRCLES && <More onClick={() => open({ kind: 'search' })}>Xem hết</More>}>Người trong ký ức</Title>
      <ul className="hk-people">{people.slice(0, CIRCLES).map((person, i) => { const cover = byId.get(person.last.id); return <li key={person.name} style={order(i)}><button type="button" data-tone={personTone(i)} onClick={() => open({ kind: 'person', name: person.name })}><i aria-hidden="true">{cover && <Cover id={cover.id} data={cover.data} size={66} lazy />}</i><b>{person.name}</b><small>{units(`${person.count} ký ức`)}</small></button></li>; })}</ul></section>}
    {extras}
    {!desk.canPhoto && <p className="tq-note">{desk.member ? 'Muốn thêm ảnh của bạn, bật “Lưu vào tài khoản” ở dưới. Ảnh được cất trong tài khoản của bạn.' : 'Đăng nhập và bật lưu vào tài khoản để thêm ảnh của bạn cho ký ức.'}</p>}
  </>;
}

// ---------------------------------------------------------------- Máy ảnh lấy liền
/** Mỗi lần chạm, tấm cũ rơi xuống rồi máy nhả ra tấm kế tiếp; chạm vào tấm ảnh để đọc. */
function InstantCamera({ shots, fresh, desk, onAdd }: { shots: readonly Shot[]; fresh?: MemoryRow; desk: Desk; onAdd: () => void }) {
  const [at, setAt] = useState(0), [phase, setPhase] = useState<'first' | 'drop' | 'print'>(fresh ? 'print' : 'first'), [flash, setFlash] = useState(fresh ? 1 : 0), timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const list: readonly Shot[] = fresh ? [{ key: fresh.id, label: 'Vừa cất', memory: fresh }, ...shots.filter(shot => shot.key !== fresh.id)] : shots;
  const { key, label, memory, journal } = list[at % list.length]!, many = list.length > 1;
  const next = () => {
    clearTimeout(timer.current); setFlash(flash + 1);
    try { navigator.vibrate?.(10); } catch { /* Máy không rung. */ }
    if (calmMotion()) { setAt(at + 1); return; }
    setPhase('drop'); timer.current = window.setTimeout(() => { setAt(n => n + 1); setPhase('print'); }, 260);
  };
  const read = () => desk.open(memory ? { kind: 'memory', id: memory.id } : { kind: 'journal', entry: journal! });
  return <section className="hk-camera" aria-label="Máy ảnh ký ức">
    <span className="tq-tag">{label}</span>
    <div className="hk-slot" aria-live="polite"><button type="button" key={key} className="hk-print" data-phase={phase} onClick={read}>
      <i>{memory ? <Cover id={memory.id} data={memory.data} size={170} /> : <span className="hk-print-note"><Art name="journal" size={112} /></span>}</i><strong>{memory ? memory.data.title : journal!.title}</strong><small>{memory ? whenWhere(memory.data, true) : `Nhật ký tối, năm ${journal!.year}`}</small>
    </button></div>
    <span className="hk-camera-body"><Art name="camera" size={216} />{many && <button type="button" tabIndex={-1} aria-hidden="true" onClick={next} />}</span>
    {flash > 0 && <i key={flash} className="hk-flash" aria-hidden="true" />}
    <div className="hk-camera-acts">{many ? <button type="button" className="tq-main" onClick={next}><Camera size={19} strokeWidth={2.4} aria-hidden="true" />Ký ức khác</button> : <button type="button" className="tq-main" onClick={onAdd}><Plus size={20} strokeWidth={2.5} aria-hidden="true" />Cất thêm</button>}<button type="button" className="tq-soft" onClick={read}>Đọc lại</button></div>
  </section>;
}

// ---------------------------------------------------------------- Tường ảnh
function Wall({ items, rows, onOpen, onAdd }: { items: readonly LifeItem[]; rows: readonly MemoryRow[]; onOpen: (id: string) => void; onAdd: () => void }) {
  const counts = memoryTagCounts(items), [picked, setPicked] = useState<MemoryTag | null>(null), [limit, setLimit] = useState(WALL);
  const tag = counts.some(c => c.tag === picked) ? picked : null, list = tag ? rows.filter(row => tagOf(row.data) === tag) : rows, left = Math.max(0, list.length - limit);
  const choose = (next: MemoryTag | null) => { setPicked(next); setLimit(WALL); };
  return <section aria-labelledby="hk-wall">
    <Title id="hk-wall">Tường ảnh</Title>
    {counts.length > 1 && <div className="hk-filter" role="group" aria-label="Lọc theo chủ đề"><button type="button" aria-pressed={tag === null} onClick={() => choose(null)}>Tất cả</button>{counts.map(({ tag: key, count }) => <button type="button" key={key} aria-pressed={tag === key} aria-label={`${TAG_LOOK[key].name}, ${count} ký ức`} onClick={() => choose(tag === key ? null : key)}><i aria-hidden="true"><Scene scene={sceneOf(key)} size={34} /></i>{TAG_LOOK[key].name}</button>)}</div>}
    <div className="hk-wall">{[0, 1].map(column => <ul key={column}>{list.slice(0, limit).map((row, i) => i % 2 === column && <li key={row.id}><button type="button" className="hk-snap" data-tall={(Math.floor(i / 2) + column) % 3 === 1 || undefined} data-tilt={i % 6} onClick={() => onOpen(row.id)}><i><Cover id={row.id} data={row.data} size={168} lazy={i > 3} /></i><strong>{row.data.title}</strong><small>{memoryWhen(row.data)}</small></button></li>)}{column === 1 && rows.length === 1 && <li><button type="button" className="hk-snap hk-snap-add" data-tilt={1} onClick={onAdd}><i><Plus size={34} strokeWidth={2} aria-hidden="true" /></i><strong>Thêm một tấm nữa</strong></button></li>}</ul>)}</div>
    {left > 0 && <button type="button" className="tq-plain hk-wide" onClick={() => setLimit(limit + MORE)}><ChevronDown size={19} strokeWidth={2.4} aria-hidden="true" />{units(`Xem thêm ${Math.min(left, MORE)} ký ức`)}</button>}
  </section>;
}

// ---------------------------------------------------------------- Ôn lại một chuyện
function Question({ today, onTell }: { today: string; onTell: (start: Partial<MemoryForm>) => void }) {
  const [skip, setSkip] = useState(0), prompt = promptOfDay(today, skip)!;
  return <section className="hk-question" aria-label="Ôn lại một chuyện"><span className="tq-tag">Ôn lại một chuyện</span><p aria-live="polite">{prompt.q}</p><div><button type="button" className="tq-main" onClick={() => onTell({ title: prompt.title, tag: prompt.tag })}><Pencil size={19} strokeWidth={2.4} aria-hidden="true" />Kể chuyện này</button><button type="button" className="hk-round" aria-label="Đổi câu khác" onClick={() => setSkip(skip + 1)}><Shuffle size={20} strokeWidth={2.3} aria-hidden="true" /></button></div><span className="hk-question-art" aria-hidden="true"><Art name="microphone" size={126} /></span></section>;
}

// ---------------------------------------------------------------- Album theo năm, theo chặng đời
function Albums({ desk, by, onBy }: { desk: Desk; by: AlbumBy; onBy: (by: AlbumBy) => void }) {
  const { items, birthYear, open } = desk, bags = useMemo(() => albumsOf(items, by, birthYear), [items, by, birthYear]), strip = useRef<HTMLUListElement>(null);
  const change = (next: AlbumBy) => { onBy(next); strip.current?.scrollTo({ left: 0 }); };
  return <section aria-labelledby="hk-album">
    <Title id="hk-album" side={<div className="tq-switch" role="group" aria-label="Chia album theo"><button type="button" aria-pressed={by === 'year'} onClick={() => change('year')}>Năm</button><button type="button" aria-pressed={by === 'stage'} onClick={() => change('stage')}>Chặng đời</button></div>}>{by === 'year' ? 'Album theo năm' : 'Album chặng đời'}</Title>
    <ul className="hk-bags" ref={strip}>{bags.map((bag, i) => <li key={bag.key} style={order(Math.min(i, 8))}><button type="button" className="hk-bag" data-tone={bag.tone} onClick={() => open({ kind: 'album', by, key: bag.key })}>
      <Stack rows={by === 'year' ? bag.rows : [...bag.rows].reverse()} /><span className="hk-bag-face" data-word={/^\d{4}$/.test(bag.label) ? undefined : bag.label.length > 12 ? 'long' : 'short'}><strong>{bag.label}</strong><small>{units(`${bag.rows.length} ký ức`)}</small></span>
    </button></li>)}</ul>
    {by === 'stage' && <p className="hk-birth"><span>{birthYear ? `Chia theo năm sinh ${birthYear} của bạn.` : 'Chưa có năm sinh nên đang chia theo thập niên.'}</span><button type="button" onClick={() => open({ kind: 'birth' })}>{birthYear ? 'Đổi' : 'Nhập năm sinh'}</button></p>}
  </section>;
}
/** Tối đa ba tấm ảnh thò ra khỏi miệng túi, tấm mới nhất nằm trên. */
export const Stack = ({ rows }: { rows: readonly MemoryRow[] }) => <span className="hk-stack" data-count={Math.min(3, rows.length)} aria-hidden="true">{rows.slice(0, 3).reverse().map(row => <i key={row.id}><Cover id={row.id} data={row.data} size={108} lazy /></i>)}</span>;

// ---------------------------------------------------------------- Phỏng vấn, bản in
function Extras({ desk, count }: { desk: Desk; count: number }) {
  const { drafts, topic } = interviewState(desk.items);
  return <ul className="tq-list"><Row picture={<ArtTile name="microphone" tone="coral" />} title="Phỏng vấn ký ức cùng Cò" note={topic ? 'Đang dở, chạm để trả lời tiếp' : drafts.length ? units(`${drafts.length} ký ức`) + ' nháp chờ bổ sung' : 'Cò hỏi, bạn kể, xong thành ký ức'} onClick={() => desk.open({ kind: 'interview' })} />
    {count > 0 && <Row i={1} picture={<ArtTile name="book" tone="blue" />} title="Bản in dòng thời gian" note={units(`${count} ký ức`) + ' thành một tập để in'} onClick={() => printTimeline(desk)} />}</ul>;
}
