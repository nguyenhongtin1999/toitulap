'use client';
// Các bảng của phần “Ký ức”: đọc một ký ức, cất và sửa, tìm, album của một năm hay một chặng đời, theo người, nơi chốn, chủ đề,
// phỏng vấn cùng Cò, năm sinh. Kiểm tra dữ liệu và câu chữ ngắn ở lib/memory-look.ts, lib/memories.ts.
import { useContext, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { ArrowRight, CalendarDays, Camera, Check, MapPin, Pencil, Plus, Search, Share2, X } from 'lucide-react';
import { Art, Chips, Close, Cover, Feet, Field, MemoryList, Panel, PhotosOn, Progress, Scene, long, order, type Desk } from './memory-parts';
import { Stack } from './memory-wall';
import { MEMORY_TAGS, type Memory, type MemoryTag } from '../lib/life-spaces';
import { INTERVIEW_TOPICS, draftDone, interviewAnswer, interviewCancel, interviewStart, interviewState, interviewStop, interviewView, memoryProfileChange, memoryTagCounts, peopleIndex, placeIndex, stageOf, tagOf, usedPeople, usedPlaces } from '../lib/memories';
import { TAG_LOOK, ageNote, albumsOf, hasPerson, lower, memoryForm, memoryFormOf, memoryRows, personTone, readMemoryForm, sceneOf, searchMemories, togglePerson, units, wholeSentences, type AlbumBy, type MemoryForm, type MemoryRow } from '../lib/memory-look';
import { memoryChange, memoryWhen, photoUrl } from '../lib/reflect';
import type { OnThisDayEntry } from '../lib/wellbeing-more';

const rowOf = (desk: Desk, id: string): MemoryRow | null => { const item = desk.items.find(i => i.id === id && i.kind === 'memory'); return item ? { id, data: item.data as unknown as Memory } : null; };
const Missing = ({ title, desk }: { title: string; desk: Desk }) => <Panel title={title} onClose={desk.back} footer={<Close onClick={desk.back} />}><p className="tq-say">Chưa có ký ức nào ở đây.</p></Panel>;

// ---------------------------------------------------------------- Đọc một ký ức
export function MemoryPanel({ id, desk }: { id: string; desk: Desk }) {
  const row = rowOf(desk, id), on = useContext(PhotosOn), [at, setAt] = useState(0), strip = useRef<HTMLDivElement>(null);
  if (!row) return null;
  const { data } = row, tag = tagOf(data), photos = on ? data.photos.length : 0, { stage } = stageOf(data.year, desk.birthYear), age = ageNote(data.year, desk.birthYear);
  const people = peopleIndex(desk.items).map((person, i) => ({ ...person, tone: personTone(i) })).filter(person => person.ids.includes(id)), place = placeIndex(desk.items).find(p => p.ids.includes(id));
  return <Panel title={data.title} className="hk-view" onClose={desk.back} footer={<><button type="button" className="tq-soft" onClick={() => desk.open({ kind: 'form', start: memoryFormOf(row) })}><Pencil size={18} strokeWidth={2.3} aria-hidden="true" />Sửa</button><button type="button" className="tq-main" onClick={() => desk.open({ kind: 'card', id, photo: at })}><Share2 size={18} strokeWidth={2.4} aria-hidden="true" />Tạo thẻ để gửi</button></>}>
    <div className="hk-view-photo" data-tone={TAG_LOOK[tag].tone}>
      <div ref={strip} onScroll={event => { const box = event.currentTarget; setAt(Math.round(box.scrollLeft / Math.max(1, box.clientWidth))); }}>{Array.from({ length: Math.max(1, photos) }, (_, i) => <span key={i}><Cover id={id} data={data} photo={i} size={430} lazy={i > 0} /></span>)}</div>
      {photos > 1 && <nav aria-label="Ảnh">{Array.from({ length: photos }, (_, i) => <button type="button" key={i} aria-label={`Ảnh ${i + 1}`} aria-pressed={i === at} onClick={() => strip.current?.scrollTo({ left: i * strip.current.clientWidth, behavior: 'smooth' })} />)}</nav>}
    </div>
    <article className="hk-read">
      <p className="hk-when"><span><CalendarDays size={17} aria-hidden="true" />{memoryWhen(data)}</span>{data.place && <span><MapPin size={17} aria-hidden="true" />{data.place}</span>}</p>
      <h4 data-long={long(data.title)}>{data.title}</h4>
      <p className="hk-story" data-empty={!data.story || undefined}>{data.story || 'Chưa kể câu chuyện. Chạm Sửa để viết thêm.'}</p>
      {people.length > 0 && <div className="hk-with"><small>Có mặt hôm đó</small><div>{people.map(person => <button type="button" key={person.name} onClick={() => desk.open({ kind: 'person', name: person.name })}><i data-tone={person.tone} aria-hidden="true">{person.name.split(' ').at(-1)!.charAt(0).toLocaleUpperCase('vi')}</i>{person.name}</button>)}</div></div>}
      <div className="hk-facts"><button type="button" data-tone={TAG_LOOK[tag].tone} onClick={() => desk.open({ kind: 'tag', tag })}>{TAG_LOOK[tag].name}</button>{age ? <span>{age}</span> : stage === 'prebirth' && <span>Trước khi bạn ra đời</span>}{place && place.count > 1 && <button type="button" onClick={() => desk.open({ kind: 'place', name: place.name })}>{units(`${place.count - 1} ký ức`)} khác ở đây</button>}</div>
    </article>
  </Panel>;
}
/** Nhật ký tối đúng ngày này năm trước: chỉ đọc, sửa thì vào trang nhật ký. */
export const JournalPanel = ({ entry, desk }: { entry: OnThisDayEntry; desk: Desk }) => <Panel title={entry.title} tone="violet" cover={{ tag: units(`${entry.yearsAgo} năm trước`), note: `Nhật ký tối ${Number(desk.today.slice(8))}/${Number(desk.today.slice(5, 7))}/${entry.year}`, art: <Art name="journal" size={116} /> }} onClose={desk.back} footer={<Close onClick={desk.back} />}><p className="hk-story">{entry.text}</p></Panel>;

// ---------------------------------------------------------------- Cất và sửa
/** Thu nhỏ ảnh ngay trên máy trước khi gửi: cạnh dài tối đa 1600 px, JPEG, dưới 1 MB. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file), scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height)), canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  for (const q of [0.85, 0.75, 0.62, 0.5]) {
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', q));
    if (blob && blob.size <= 1_000_000) return blob;
  }
  throw new Error('Ảnh quá lớn, chọn ảnh khác.');
}
const onlyDigits = (text: string, length: number) => text.replace(/\D/g, '').slice(0, length);

export function MemoryFormPanel({ start, desk, onSaved, removePhotos }: { start: MemoryForm; desk: Desk; onSaved: (id: string) => void; removePhotos: (ids: string[]) => Promise<void> }) {
  const [form, setForm] = useState(start), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const set = (part: Partial<MemoryForm>) => { setForm(f => ({ ...f, ...part })); setError(''); };
  const people = usedPeople(desk.items).slice(0, 8), places = usedPlaces(desk.items).slice(0, 6), editing = form.id !== null;
  const addPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    if (form.photos.length >= 6) { setError('Mỗi ký ức tối đa 6 ảnh.'); return; }
    setBusy(true); setError('');
    try {
      const body = new FormData(); body.append('file', new File([await shrink(file)], 'ky-uc.jpg', { type: 'image/jpeg' }));
      const reply = await desk.api('POST', '/api/account/memory-photo', body), answer = await reply.json().catch(() => ({})) as { id?: string; error?: string };
      if (!reply.ok || !answer.id) throw new Error(answer.error || 'Chưa tải ảnh lên được.');
      setForm(f => ({ ...f, photos: [...f.photos, answer.id!] }));
    } catch (e) { setError(e instanceof Error ? e.message : 'Chưa tải ảnh lên được.'); }
    finally { setBusy(false); }
  };
  const save = () => {
    const read = readMemoryForm(form);
    if ('error' in read) { setError(read.error); return; }
    const change = memoryChange(form.id, read.memory), fromDraft = form.draftId && !editing ? [draftDone(interviewState(desk.items), form.draftId, true)] : [];
    if (!desk.apply([change, ...fromDraft], editing ? 'Đã lưu ký ức.' : `Đã cất ký ức “${read.memory.title}”.`)) return;
    desk.back(); if (!editing) onSaved(change.id);
  };
  const remove = async () => {
    setBusy(true);
    try { if (form.photos.length) await removePhotos(form.photos); if (desk.apply([{ id: form.id!, deleted: true }], form.photos.length ? 'Đã xoá ký ức và ảnh.' : 'Đã xoá ký ức.')) desk.back(); }
    catch { setError('Chưa xoá được ảnh. Kiểm tra kết nối rồi thử lại.'); }
    finally { setBusy(false); }
  };
  const keep = <button type="button" className="tq-main" disabled={busy} onClick={save}>{editing ? 'Lưu' : 'Cất ký ức'}</button>;
  return <Panel title={editing ? 'Sửa ký ức' : 'Cất một ký ức'} className="hk-form" error={error} onClose={desk.back} footer={editing ? <Feet ask={form.photos.length ? 'Xoá ký ức này cùng ảnh? Xoá rồi không lấy lại được.' : 'Xoá ký ức này? Xoá rồi không lấy lại được.'} busy={busy} onRemove={() => void remove()}>{keep}</Feet> : <><Close onClick={desk.back}>Huỷ</Close>{keep}</>}>
    {desk.canPhoto && form.photos.length > 0 && <ul className="hk-covers" aria-label="Ảnh của bạn">{form.photos.map(photo => <li key={photo}>{/* eslint-disable-next-line @next/next/no-img-element -- ảnh riêng trong tài khoản */}<i><img className="hk-scene" src={photoUrl(photo)} alt="" /></i><button type="button" className="hk-drop" aria-label="Bỏ ảnh này" onClick={() => set({ photos: form.photos.filter(x => x !== photo) })}><X size={17} strokeWidth={2.6} aria-hidden="true" /></button></li>)}</ul>}
    <div className="hk-covers" role="group" aria-label="Thêm ảnh hoặc chọn chủ đề">
      {desk.canPhoto ? form.photos.length < 6 && <label className="hk-add"><Camera size={24} aria-hidden="true" /><small>{busy ? 'Đang tải' : 'Thêm ảnh'}</small><input type="file" accept="image/*" disabled={busy} onChange={event => void addPhoto(event)} /></label>
        : <button type="button" className="hk-add" onClick={() => desk.notify(desk.member ? 'Bật “Lưu vào tài khoản” ở cuối trang Ký ức để thêm ảnh của bạn.' : 'Đăng nhập và bật lưu vào tài khoản để thêm ảnh của bạn.')}><Camera size={24} aria-hidden="true" /><small>Thêm ảnh</small></button>}
      {[...MEMORY_TAGS].sort((a, b) => Number(b === start.tag) - Number(a === start.tag)).map(tag => <button type="button" key={tag} aria-pressed={form.tag === tag} onClick={() => set({ tag })}><i aria-hidden="true"><Scene scene={sceneOf(tag)} size={84} /></i><small>{TAG_LOOK[tag].name}</small></button>)}
    </div>
    <Field label="Tên ký ức" className="tq-field-name"><input maxLength={100} value={form.title} placeholder="Lần đầu tự nấu Tết xa nhà" onChange={event => set({ title: event.target.value })} /></Field>
    <Field label="Kể lại"><textarea rows={4} maxLength={4000} value={form.story} placeholder="Chuyện gì đã xảy ra, mình đã cảm thấy thế nào" onChange={event => set({ story: event.target.value })} /></Field>
    <fieldset className="hk-date"><legend>Khi nào, bỏ trống phần không nhớ</legend><div>{([['day', 'Ngày', 2], ['month', 'Tháng', 2], ['year', 'Năm', 4]] as const).map(([key, label, length]) => <label className="tq-field" key={key}><input aria-label={label} inputMode="numeric" placeholder={label} value={form[key]} onChange={event => set({ [key]: onlyDigits(event.target.value, length) })} /></label>)}</div>
      <button type="button" className="hk-toggle" role="switch" aria-checked={form.approx} onClick={() => set({ approx: !form.approx })}>Chỉ nhớ khoảng năm<i aria-hidden="true" /></button></fieldset>
    <div className="hk-fill"><Field label="Cùng ai"><input maxLength={120} value={form.people} placeholder="Bà ngoại, Linh" onChange={event => set({ people: event.target.value })} /></Field>
      {people.length > 0 && <Chips label="Người đã ghi, chạm để thêm">{people.map(name => <button type="button" key={name} aria-pressed={hasPerson(form.people, name)} onClick={() => set({ people: togglePerson(form.people, name).slice(0, 120) })}>{name}</button>)}</Chips>}</div>
    <div className="hk-fill"><Field label="Ở đâu"><input maxLength={120} value={form.place} placeholder="Nhà ngoại, Bến Tre" onChange={event => set({ place: event.target.value })} /></Field>
      {places.length > 0 && !form.place.trim() && <Chips label="Nơi chốn đã ghi, chạm để điền">{places.map(name => <button type="button" key={name} onClick={() => set({ place: name })}>{name}</button>)}</Chips>}</div>
  </Panel>;
}

// ---------------------------------------------------------------- Album của một năm, một chặng đời
/** Ô ảnh trong album: ảnh nhoà dần vào màu của chủ đề, chữ đen nằm ở phần màu. */
const Shot = ({ row, wide, i, onOpen }: { row: MemoryRow; wide: boolean; i: number; onOpen: () => void }) => <li data-wide={wide || undefined} style={order(Math.min(i, 9))}><button type="button" className="hk-shot" data-tone={TAG_LOOK[tagOf(row.data)].tone} onClick={onOpen}><Cover id={row.id} data={row.data} size={wide ? 390 : 175} lazy={i > 3} /><span><strong>{row.data.title}</strong><small>{memoryWhen(row.data)}</small></span></button></li>;
export function AlbumPanel({ by, name, desk }: { by: AlbumBy; name: string; desk: Desk }) {
  const albums = useMemo(() => albumsOf(desk.items, by, desk.birthYear), [desk.items, by, desk.birthYear]), album = albums.find(a => a.key === name);
  if (!album) return <Missing title={name} desk={desk} />;
  const { rows, year } = album, last = rows.length - 1;
  return <Panel title={year ? `Năm ${year}` : album.label === 'Chưa rõ' ? 'Chưa rõ năm' : album.label} tone={album.tone} cover={{ tag: units(`${rows.length} ký ức`), note: album.note, art: <Stack rows={by === 'year' ? rows : [...rows].reverse()} />, photo: true }} className="hk-album" onClose={desk.back} footer={<button type="button" className="tq-main" onClick={() => desk.open({ kind: 'form', start: memoryForm({ year: year ? String(year) : '' }) })}><Plus size={19} strokeWidth={2.5} aria-hidden="true" />{year ? 'Thêm ký ức cho năm này' : 'Cất một ký ức'}</button>}>
    <ul className="hk-shots">{rows.map((row, i) => <Shot key={row.id} row={row} i={i} wide={i % 3 === 0 || (i % 3 === 1 && i === last)} onOpen={() => desk.open({ kind: 'memory', id: row.id })} />)}</ul>
  </Panel>;
}

// ---------------------------------------------------------------- Theo người, nơi chốn, chủ đề
const span = (rows: readonly { data: Memory }[]) => { const dated = rows.filter(r => r.data.year !== null), first = dated[0], last = dated.at(-1); return !first ? '' : first === last ? memoryWhen(first.data) : `Từ ${lower(memoryWhen(first.data))} tới ${lower(memoryWhen(last!.data))}`; };
function GroupPanel({ title, tag, tone, art, rows, desk }: { title: string; tag: string; tone: MemoryToneName; art: ReactNode; rows: readonly MemoryRow[]; desk: Desk }) {
  return <Panel title={title} tone={tone} cover={{ tag, note: units(span([...rows].reverse())), art, photo: true }} onClose={desk.back} footer={<Close onClick={desk.back} />}><MemoryList rows={rows} label={title} onOpen={id => desk.open({ kind: 'memory', id })} /></Panel>;
}
type MemoryToneName = (typeof TAG_LOOK)[MemoryTag]['tone'];
const pickRows = (desk: Desk, ids: readonly string[]) => { const wanted = new Set(ids); return memoryRows(desk.items).filter(row => wanted.has(row.id)); };
const coverOf = (rows: readonly MemoryRow[], id: string) => { const row = rows.find(r => r.id === id) ?? rows[0]; return row ? <Cover id={row.id} data={row.data} size={134} /> : null; };
export function PersonPanel({ name, desk }: { name: string; desk: Desk }) {
  const people = peopleIndex(desk.items), at = people.findIndex(p => p.name === name), person = people[at];
  if (!person) return <Missing title={name} desk={desk} />;
  const rows = pickRows(desk, person.ids);
  return <GroupPanel title={person.name} tag={units(`${person.count} ký ức`)} tone={personTone(at)} art={coverOf(rows, person.last.id)} rows={rows} desk={desk} />;
}
export function PlacePanel({ name, desk }: { name: string; desk: Desk }) {
  const place = placeIndex(desk.items).find(p => p.name === name);
  if (!place) return <Missing title={name} desk={desk} />;
  const rows = pickRows(desk, place.ids);
  return <GroupPanel title={place.name} tag={units(`${place.count} ký ức`) + ' ở đây'} tone="green" art={coverOf(rows, place.last.id)} rows={rows} desk={desk} />;
}
export function TagPanel({ tag, desk }: { tag: MemoryTag; desk: Desk }) {
  const rows = memoryRows(desk.items).filter(row => tagOf(row.data) === tag), look = TAG_LOOK[tag];
  return rows.length ? <GroupPanel title={look.name} tag={units(`${rows.length} ký ức`)} tone={look.tone} art={<Scene scene={sceneOf(tag)} size={134} />} rows={rows} desk={desk} /> : <Missing title={look.name} desk={desk} />;
}

// ---------------------------------------------------------------- Tìm
export function SearchPanel({ desk }: { desk: Desk }) {
  const [query, setQuery] = useState(''), { items, open } = desk, found = useMemo(() => searchMemories(items, query), [items, query]);
  const people = useMemo(() => peopleIndex(items), [items]), places = useMemo(() => placeIndex(items), [items]), counts = memoryTagCounts(items);
  return <Panel title="Tìm ký ức" className="hk-search" focus="field" onClose={desk.back} top={<label className="hk-find"><Search size={21} strokeWidth={2.3} aria-hidden="true" /><input aria-label="Tìm ký ức" enterKeyHint="search" autoComplete="off" value={query} placeholder="Tên, người, nơi chốn, năm" onChange={event => setQuery(event.target.value)} /></label>}>
    {query.trim() ? <><p className="tq-note" role="status">{found.length ? units(`${found.length} ký ức`) : 'Không thấy ký ức nào khớp.'}</p>{found.length > 0 && <MemoryList rows={found} onOpen={id => open({ kind: 'memory', id })} />}</> : <>
      {people.length > 0 && <section><h4 className="hk-sub">Theo người</h4><Chips label="Theo người">{people.slice(0, 24).map(p => <button type="button" key={p.name} onClick={() => open({ kind: 'person', name: p.name })}>{p.name}<small>{p.count}</small></button>)}</Chips></section>}
      {places.length > 0 && <section><h4 className="hk-sub">Theo nơi chốn</h4><Chips label="Theo nơi chốn">{places.slice(0, 24).map(p => <button type="button" key={p.name} onClick={() => open({ kind: 'place', name: p.name })}>{p.name}<small>{p.count}</small></button>)}</Chips></section>}
      <section><h4 className="hk-sub">Theo chủ đề</h4><ul className="hk-tags">{counts.map(({ tag, count }) => <li key={tag}><button type="button" onClick={() => open({ kind: 'tag', tag })}><i aria-hidden="true"><Scene scene={sceneOf(tag)} size={80} /></i><b>{TAG_LOOK[tag].name}</b><small>{units(`${count} ký ức`)}</small></button></li>)}</ul></section></>}
  </Panel>;
}

// ---------------------------------------------------------------- Năm sinh
export function BirthPanel({ desk }: { desk: Desk }) {
  const [value, setValue] = useState(desk.birthYear ? String(desk.birthYear) : ''), [error, setError] = useState(''), now = Number(desk.today.slice(0, 4));
  const save = () => {
    const year = value ? Number(value) : null;
    if (year !== null && (year < 1900 || year > now)) { setError(`Năm sinh từ 1900 đến ${now}.`); return; }
    if (desk.apply([memoryProfileChange({ birthYear: year })], year ? 'Đã lưu năm sinh.' : 'Đã bỏ năm sinh.')) desk.back();
  };
  return <Panel title="Năm sinh của bạn" error={error} focus="field" onClose={desk.back} footer={<><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}>Lưu</button></>}>
    <Field label="Năm sinh" className="tq-field-big"><input inputMode="numeric" maxLength={4} value={value} placeholder="2003" onChange={event => { setValue(onlyDigits(event.target.value, 4)); setError(''); }} /></Field>
    <p className="tq-note">Chỉ dùng để chia chặng đời và tính năm đó bạn bao nhiêu tuổi. Để trống rồi lưu là bỏ năm sinh.</p>
  </Panel>;
}

// ---------------------------------------------------------------- Phỏng vấn cùng Cò
export function InterviewPanel({ desk }: { desk: Desk }) {
  const state = interviewState(desk.items), { topic, next, index, total } = interviewView(state), [answer, setAnswer] = useState(''), [sure, setSure] = useState(false);
  const reply = (text: string) => {
    const r = interviewAnswer(state, text);
    if (desk.apply([r.change], r.finished ? r.drafts ? `Xong buổi phỏng vấn. Có ${r.drafts} ký ức nháp chờ bạn bổ sung.` : 'Xong buổi phỏng vấn. Bạn đã bỏ qua mọi câu nên không có nháp nào.' : undefined)) setAnswer('');
  };
  if (topic && next) return <Panel key={topic.key} title={`Phỏng vấn: ${topic.label}`} className="hk-form hk-ask-panel" onClose={desk.back} top={<div className="hk-steps"><span className="tq-tag">{topic.label}</span><Progress percent={index / total * 100} tone="mint" /><small>Câu {index + 1} trên {total}</small></div>}
    footer={sure ? <><p className="hk-ask" role="alert">Huỷ buổi này? Các câu đã trả lời trong buổi sẽ bị bỏ, nháp của buổi trước vẫn giữ.</p><button type="button" className="tq-soft" onClick={() => setSure(false)}>Không</button><button type="button" className="tq-main" onClick={() => { if (desk.apply([interviewCancel(state)], 'Đã huỷ buổi phỏng vấn.')) { setSure(false); setAnswer(''); } }}>Huỷ buổi này</button></>
      : <><button type="button" className="tq-soft" onClick={() => reply('')}>Bỏ qua</button><button type="button" className="tq-main" disabled={!answer.trim()} onClick={() => reply(answer)}>{index + 1 === total ? 'Xong' : <>Câu tiếp<ArrowRight size={19} strokeWidth={2.4} aria-hidden="true" /></>}</button></>}>
    {/* eslint-disable-next-line @next/next/no-img-element -- hình nhỏ có sẵn trong app */}
    <div className="hk-asking"><img src="/co-vang-head-v1.webp" alt="" width={52} height={52} draggable={false} /><p aria-live="polite">{next.q}</p></div>
    <Field label="Kể tự nhiên, vài dòng là đủ"><textarea rows={6} maxLength={2000} value={answer} placeholder="Mình nhớ là" onChange={event => setAnswer(event.target.value)} /></Field>
    <p className="tq-note">Mỗi câu được lưu ngay. Đóng app giữa chừng thì lần sau Cò hỏi tiếp đúng câu này.</p>
    <div className="hk-links"><button type="button" onClick={() => { const r = interviewStop(state); desk.apply([r.change], r.drafts ? `Đã dừng. ${r.drafts} câu đã trả lời thành ký ức nháp.` : 'Đã dừng buổi phỏng vấn.'); setAnswer(''); }}>Dừng, giữ các câu đã trả lời</button><button type="button" onClick={() => setSure(true)}>Huỷ buổi này</button></div>
  </Panel>;
  return <Panel key="topics" title="Cò hỏi, bạn kể" tone="coral" cover={{ tag: state.sessions ? `${state.sessions} buổi đã xong` : 'Phỏng vấn ký ức', note: state.created ? units(`${state.created} ký ức`) + ' đã cất từ các buổi kể' : 'Mỗi câu trả lời thành một ký ức nháp', art: <Art name="microphone" size={116} /> }} onClose={desk.back} footer={<Close onClick={desk.back} />}>
    {state.drafts.length > 0 && <section><h4 className="hk-sub">Nháp chờ bổ sung</h4><ul className="hk-drafts">{state.drafts.map(draft => <li key={draft.id}><strong>{draft.title}</strong>{draft.story && <p>{wholeSentences(draft.story, 110)}</p>}<div><button type="button" className="tq-plain" aria-label={`Bỏ nháp ${draft.title}`} onClick={() => desk.apply([draftDone(state, draft.id, false)], 'Đã bỏ nháp.')}>Bỏ</button><button type="button" className="tq-main" onClick={() => desk.open({ kind: 'form', start: memoryForm({ title: draft.title, story: draft.story, tag: draft.tag, draftId: draft.id }) })}>Bổ sung và cất</button></div></li>)}</ul></section>}
    <section><h4 className="hk-sub">Chọn chủ đề để bắt đầu</h4><ul className="hk-tags" data-three>{INTERVIEW_TOPICS.map(t => <li key={t.key}><button type="button" onClick={() => desk.apply([interviewStart(state, t.key)])}><i aria-hidden="true"><Scene scene={sceneOf(t.tag)} size={110} /></i><b>{t.label}</b><small>{state.topicsDone.includes(t.key) ? <><Check size={14} strokeWidth={3} aria-hidden="true" />Đã kể</> : `${t.questions.length} câu hỏi`}</small></button></li>)}</ul></section>
    <p className="tq-note">Trả lời hoặc bỏ qua tuỳ bạn. Xong buổi, mỗi câu đã trả lời thành một ký ức nháp để bổ sung năm, người, nơi rồi cất lại.</p>
  </Panel>;
}
