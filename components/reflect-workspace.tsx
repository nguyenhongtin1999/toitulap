'use client';
import { useState, type ChangeEvent } from 'react';
import { BookHeart, Camera, ChevronRight, Lock, Mail, Plus, Scale, Search, Sparkles, X } from 'lucide-react';
import type { QuickViewLaunch } from '../lib/app-quick-actions';
import { LifeDialog } from './life-dialog';
import { monthlyRitual, ritualDue, yearEndGuide } from '../lib/review';
import { MonthRitualPanel, YearPanel, type OpenApp } from './review-panels';
import { LifeSyncCard } from './life-sync-card';
import { useAccount } from './account-provider';
import { useLifeSpace } from './use-life-space';
import { TodayTileCard, type TodayTile } from './motion-expand';
import type { LifeChange, Memory, MemoryTag } from '../lib/life-spaces';
import { DecisionTopicStats, MemoryCard, MemoryPrintButton, OnThisDayCard } from './memory-print';
import { MEMORY_TAG_OPTIONS, MemoryInterviewPanel, MemoryModes, MemoryPeoplePlaces, MemoryPromptCard, MemoryStages, MemoryTagFilter, MemoryVisitCard, type MemoryMode, type MemoryPrefill } from './memory-more';
import { MEMORY_TAG_LABELS, draftDone, interviewState, memoryProfile, stageOf, tagOf, usedPeople, usedPlaces, MEMORY_STAGES } from '../lib/memories';
import { DECISION_TOPICS, allPhotoIds, decisionChange, decisions, letterChange, letters, memoryChange, memoryWhen, memoryYears, mondayOf, photoUrl, reflectToday, topicLabel, weekChange, weekToReview, weeks, withoutPhotos } from '../lib/reflect';
import { addDays } from '../lib/health-records';
import { dayKey } from '../lib/habits';

type Tab = 'memories' | 'letters' | 'decisions' | 'weeks' | 'month' | 'year';
const TABS: [Tab, string][] = [['memories', 'Ký ức'], ['letters', 'Thư tương lai'], ['decisions', 'Quyết định'], ['weeks', 'Tổng kết tuần'], ['month', 'Đầu tháng'], ['year', 'Nhìn lại năm']];
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}/${day.slice(0, 4)}`;
const intOr = (raw: string) => raw.trim() ? Number(raw) : null;
type MemoryForm = { id: string | null; title: string; story: string; year: string; month: string; day: string; approx: boolean; people: string; place: string; photos: string[]; tag: MemoryTag; draftId: string | null; error: string };
const blankMemory = (year: string, p?: Partial<MemoryPrefill>): MemoryForm => ({ id: null, title: p?.title ?? '', story: p?.story ?? '', year, month: '', day: '', approx: false, people: '', place: '', photos: [], tag: p?.tag ?? 'other', draftId: p?.draftId ?? null, error: '' });
type LetterForm = { title: string; body: string; openOn: string; error: string };
type DecisionForm = { id: string | null; decidedOn: string; title: string; topic: string; decision: string; reason: string; expected: string; reviewOn: string; reviewedOn: string | null; outcome: string; rating: number | null; lesson: string; error: string };
type WeekForm = { monday: string; good: string[]; notGood: string; lesson: string; nextFocus: string };

// Shrinks a photo on the phone before it leaves: longest side 1600 px, JPEG, under 1 MB.
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  for (const q of [0.85, 0.75, 0.62, 0.5]) {
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', q));
    if (blob && blob.size <= 1_000_000) return blob;
  }
  throw new Error('Ảnh quá lớn, chọn ảnh khác.');
}

export function ReflectWorkspace({ notify, initialQuick, onOpenApp }: { notify: (message: string) => void; initialQuick?: QuickViewLaunch | null; onOpenApp?: OpenApp }) {
  const space = useLifeSpace('reflect');
  const account = useAccount();
  const accountId = account.session.account?.id ?? '';
  const today = dayKey(new Date());
  const [tab, setTab] = useState<Tab>(() => (TABS.some(([id]) => id === initialQuick?.view) ? initialQuick!.view as Tab : 'memories'));
  const [query, setQuery] = useState('');
  const [memory, setMemory] = useState<MemoryForm | null>(() => initialQuick?.view === 'new' ? blankMemory('') : null);
  const [mode, setMode] = useState<MemoryMode>('years');
  const [tagFilter, setTagFilter] = useState<MemoryTag | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [letter, setLetter] = useState<LetterForm | null>(null);
  const [reading, setReading] = useState<string | null>(null);
  const [decision, setDecision] = useState<DecisionForm | null>(null);
  const [week, setWeek] = useState<WeekForm | null>(null);
  const [busy, setBusy] = useState(false);
  if (!space.ready) return <div className="mini-app-content life-app reflect-app"><p role="status">Đang mở…</p></div>;
  const items = space.items;
  const years = memoryYears(items, query), mail = letters(items, today), dec = decisions(items, today), reviews = weeks(items), todays = reflectToday(items, today);
  const canPhoto = space.member && space.mode === 'account';
  const apply = (changes: LifeChange[], message: string) => { const r = space.apply(changes); notify(r.ok ? message : r.reason); return r.ok; };
  const api = (method: string, url: string, body?: FormData) => fetch(url, { method, credentials: 'same-origin', headers: { 'X-TTL-Request': '1', 'X-TTL-Account': accountId }, body });
  const removePhotos = async (ids: string[]) => { for (const id of ids) { const r = await api('DELETE', photoUrl(id)); if (!r.ok && r.status !== 404) throw new Error('delete'); } };
  const addPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file || !memory) return;
    if (memory.photos.length >= 6) { setMemory({ ...memory, error: 'Mỗi ký ức tối đa 6 ảnh.' }); return; }
    setBusy(true);
    try {
      const blob = await shrink(file), form = new FormData();
      form.append('file', new File([blob], 'ky-uc.jpg', { type: 'image/jpeg' }));
      const r = await api('POST', '/api/account/memory-photo', form);
      const body = await r.json().catch(() => ({})) as { id?: string; error?: string };
      if (!r.ok || !body.id) throw new Error(body.error || 'Chưa tải ảnh lên được.');
      setMemory(m => m ? { ...m, photos: [...m.photos, body.id!], error: '' } : m);
    } catch (error) { setMemory(m => m ? { ...m, error: error instanceof Error ? error.message : 'Chưa tải ảnh lên được.' } : m); }
    finally { setBusy(false); }
  };
  const saveMemory = () => {
    if (!memory) return;
    const title = memory.title.trim(), year = intOr(memory.year), month = intOr(memory.month), dom = intOr(memory.day);
    if (!title) { setMemory({ ...memory, error: 'Đặt tên cho ký ức.' }); return; }
    if ((month !== null && year === null) || (dom !== null && month === null)) { setMemory({ ...memory, error: 'Ghi năm trước, rồi tháng, rồi ngày (có thể bỏ trống phần chưa nhớ).' }); return; }
    const data: Memory = { title, story: memory.story.trim(), year, month, dayOfMonth: dom, approx: memory.approx, people: memory.people.trim(), place: memory.place.trim(), photos: memory.photos, tag: memory.tag };
    const fromDraft = memory.draftId && !memory.id ? [draftDone(interviewState(items), memory.draftId, true)] : [];
    if (!apply([memoryChange(memory.id, data), ...fromDraft], memory.id ? 'Đã lưu ký ức.' : `Đã cất ký ức “${title}”.`)) { setMemory({ ...memory, error: 'Ngày tháng chưa đúng hoặc năm ngoài 1900–2100.' }); return; }
    setMemory(null);
  };
  const deleteMemory = async (id: string, photos: string[]) => {
    try { setBusy(true); if (photos.length) await removePhotos(photos); if (apply([{ id, deleted: true }], 'Đã xoá ký ức' + (photos.length ? ' và ảnh.' : '.'))) { setMemory(null); setViewing(null); } }
    catch { notify('Chưa xoá được ảnh. Kiểm tra kết nối rồi thử lại.'); } finally { setBusy(false); }
  };
  const saveDecision = () => {
    if (!decision) return;
    const title = decision.title.trim(), text = decision.decision.trim();
    if (!title || !text) { setDecision({ ...decision, error: 'Ghi vấn đề và lựa chọn của bạn.' }); return; }
    if (decision.reviewOn && decision.reviewOn <= decision.decidedOn) { setDecision({ ...decision, error: 'Ngày nhìn lại phải sau ngày quyết định.' }); return; }
    if (apply([decisionChange(decision.id, decision.decidedOn, { title, topic: decision.topic, decision: text, reason: decision.reason.trim(), expected: decision.expected.trim(), reviewOn: decision.reviewOn || null, reviewedOn: decision.reviewedOn, outcome: decision.outcome.trim(), rating: decision.rating, lesson: decision.lesson.trim() })], 'Đã lưu quyết định.')) setDecision(null);
  };
  const shownYears = tagFilter ? years.map(g => ({ ...g, list: g.list.filter(m => tagOf(m.data) === tagFilter) })).filter(g => g.list.length) : years;
  const openItem = viewing ? items.find(i => i.id === viewing && i.kind === 'memory') : undefined;
  const open = openItem ? { id: openItem.id, data: openItem.data as unknown as Memory } : null;
  const birthYear = memoryProfile(items).birthYear, openStage = open ? stageOf(open.data.year, birthYear) : null;
  const places = usedPlaces(items).slice(0, 8), people = usedPeople(items).slice(0, 8);
  const reviewWeek = weekToReview(items, today);
  const openWeek = (monday: string) => { const w = reviews.find(r => r.monday === monday)?.review; setWeek({ monday, good: [...(w?.good ?? []), '', '', ''].slice(0, 3), notGood: w?.notGood ?? '', lesson: w?.lesson ?? '', nextFocus: w?.nextFocus ?? '' }); };
  const readLetter = reading ? [...mail.ready, ...mail.opened].find(l => l.id === reading) ?? null : null;

  return <div className="mini-app-content life-app reflect-app">
    <section className="reflect-hero">
      <span className="habits-kicker">KÝ ỨC & BÀI HỌC</span>
      <h2>{todays.memories.length ? `Ngày này năm ${todays.memories[0].data.year}` : 'Giữ lại điều đáng nhớ'}</h2>
      <p>{todays.memories.length ? todays.memories[0].data.title : todays.letters.length ? `Có ${todays.letters.length} lá thư đã đến ngày mở.` : todays.decisions.length ? `${todays.decisions.length} quyết định đến hẹn nhìn lại.` : 'Ký ức, thư gửi chính mình, quyết định và bài học mỗi tuần.'}</p>
    </section>
    <div className="commit-tabs records-tabs" role="tablist" aria-label="Phần">{TABS.map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} onClick={() => setTab(id)}>{label}{id === 'letters' && mail.ready.length > 0 && <small>{mail.ready.length}</small>}{id === 'decisions' && dec.due.length > 0 && <small>{dec.due.length}</small>}</button>)}</div>

    {tab === 'memories' && <section className="life-records" aria-label="Ký ức">
      <MemoryModes mode={mode} onMode={setMode} badge={interviewState(items).drafts.length} />
      {mode === 'years' && items.some(i => i.kind === 'memory') && <label className="life-search price-search"><Search size={17} aria-hidden="true" /><input aria-label="Tìm ký ức" value={query} placeholder="Tên, người, nơi chốn…" onChange={e => setQuery(e.target.value)} /></label>}
      {mode === 'years' && <>
      <MemoryTagFilter items={items} tag={tagFilter} onTag={setTagFilter} />
      {!query && !tagFilter && <OnThisDayCard items={items} today={today} onOpen={setViewing} />}
      {!query && !tagFilter && <MemoryVisitCard items={items} today={today} onOpen={setViewing} />}
      {shownYears.map(g => <div key={g.year}><h3 className="records-subhead">{g.year}</h3><ul className="memory-grid">{g.list.map(m => <li key={m.id}><button type="button" onClick={() => setViewing(m.id)}>
        {m.data.photos[0] && canPhoto ? <img src={photoUrl(m.data.photos[0])} alt="" loading="lazy" /> : <span className="memory-placeholder" aria-hidden="true"><BookHeart size={22} /></span>}
        <span><strong>{m.data.title}</strong><small>{memoryWhen(m.data)}{m.data.place ? ` · ${m.data.place}` : ''}</small></span></button></li>)}</ul></div>)}
      {!shownYears.length && <p className="commit-empty">{query || tagFilter ? 'Không thấy ký ức nào khớp.' : 'Lần đầu đi làm, chuyến đi với bạn thân, bữa cơm ở nhà ngoại… Ghi lại khi còn nhớ rõ.'}</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setMemory(blankMemory(today.slice(0, 4)))}><Plus size={17} aria-hidden="true" />Cất một ký ức</button>
      <MemoryPromptCard today={today} onWrite={p => setMemory(blankMemory('', p))} />
      <MemoryPrintButton items={items} today={today} notify={notify} />
      </>}
      {mode === 'stages' && <><MemoryTagFilter items={items} tag={tagFilter} onTag={setTagFilter} /><MemoryStages items={items} apply={apply} onOpen={setViewing} tag={tagFilter} /></>}
      {mode === 'people' && <MemoryPeoplePlaces items={items} onOpen={setViewing} />}
      {mode === 'interview' && <MemoryInterviewPanel items={items} apply={apply} onDraft={p => setMemory(blankMemory('', p))} />}
      {!canPhoto && <p className="life-caption">{space.member ? 'Muốn thêm ảnh, bật “Lưu vào tài khoản” bên dưới: ảnh được cất trong tài khoản của bạn trên Cloudflare.' : 'Đăng nhập và bật lưu vào tài khoản để thêm ảnh cho ký ức.'}</p>}
    </section>}

    {tab === 'letters' && <section className="life-records" aria-label="Thư tương lai">
      {mail.ready.map(l => <button type="button" key={l.id} className="letter-ready" onClick={() => { setReading(l.id); apply([letterChange(l.id, l.writtenOn, { ...l.letter, opened: true })], 'Đã mở thư.'); }}><Mail size={22} aria-hidden="true" /><span><strong>{l.letter.title}</strong><small>Viết ngày {shortDate(l.writtenOn)} · đã đến ngày mở</small></span><ChevronRight size={18} aria-hidden="true" /></button>)}
      <ul className="commit-list">{mail.sealed.map(l => <li key={l.id}><div className="commit-main"><span><strong><Lock size={14} aria-hidden="true" /> {l.letter.title}</strong><small>Viết {shortDate(l.writtenOn)} · mở ngày {shortDate(l.letter.openOn)}</small></span><span className="due-chip" data-tone="later">Còn {l.daysLeft} ngày</span></div></li>)}</ul>
      {mail.opened.length > 0 && <><h3 className="records-subhead">Đã mở</h3><ul className="records-plain">{mail.opened.map(l => <li key={l.id}><button type="button" onClick={() => setReading(l.id)}><span><strong>{l.letter.title}</strong><small>Viết {shortDate(l.writtenOn)} · mở {shortDate(l.letter.openOn)}</small></span><ChevronRight size={16} aria-hidden="true" /></button></li>)}</ul></>}
      {!mail.sealed.length && !mail.ready.length && !mail.opened.length && <p className="commit-empty">Viết cho chính mình của một năm sau: điều đang lo, điều đang mong. Thư khoá lại tới đúng ngày mới đọc được.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setLetter({ title: '', body: '', openOn: addDays(today, 365), error: '' })}><Plus size={17} aria-hidden="true" />Viết thư cho tương lai</button>
      <p className="life-caption">Thư được khoá trong app tới ngày mở. Đây là thư cho chính bạn, không gửi cho ai.</p>
    </section>}

    {tab === 'decisions' && <section className="life-records" aria-label="Quyết định">
      <DecisionTopicStats items={items} />
      {dec.average !== null && <p className="life-caption">Bạn tự chấm các quyết định đã nhìn lại: trung bình {String(dec.average).replace('.', ',')}/5.</p>}
      <ul className="commit-list">{dec.rows.map(r => <li key={r.id}><button type="button" className="commit-main" onClick={() => setDecision({ id: r.id, decidedOn: r.decidedOn, ...r.d, reviewOn: r.d.reviewOn ?? '', error: '' })}>
        <span><strong>{r.d.title}</strong><small>{topicLabel(r.d.topic)} · {shortDate(r.decidedOn)} · {r.d.decision}</small>{r.d.reviewedOn && <small>Nhìn lại {shortDate(r.d.reviewedOn)}{r.d.rating ? ` · ${'★'.repeat(r.d.rating)}` : ''}{r.d.lesson ? ` · ${r.d.lesson}` : ''}</small>}</span>
        {r.due ? <span className="due-chip" data-tone="today">Đến hẹn nhìn lại</span> : r.d.reviewOn && !r.d.reviewedOn ? <span className="due-chip" data-tone="later">Hẹn {shortDate(r.d.reviewOn)}</span> : null}</button></li>)}</ul>
      {!dec.rows.length && <p className="commit-empty">Ghi lại một quyết định lớn: chọn gì, vì sao, mong điều gì. Hẹn ngày nhìn lại để biết mình đã đoán đúng đến đâu.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setDecision({ id: null, decidedOn: today, title: '', topic: 'work', decision: '', reason: '', expected: '', reviewOn: addDays(today, 90), reviewedOn: null, outcome: '', rating: null, lesson: '', error: '' })}><Scale size={17} aria-hidden="true" />Ghi một quyết định</button>
    </section>}

    {tab === 'weeks' && <section className="life-records" aria-label="Tổng kết tuần">
      {reviewWeek && <button type="button" className="letter-ready" onClick={() => openWeek(reviewWeek)}><Sparkles size={22} aria-hidden="true" /><span><strong>Tổng kết tuần {shortDate(reviewWeek)}</strong><small>3 điều tốt, 1 điều chưa tốt, 1 bài học</small></span><ChevronRight size={18} aria-hidden="true" /></button>}
      <ul className="commit-list">{reviews.map(w => <li key={w.id}><button type="button" className="commit-main" onClick={() => openWeek(w.monday)}><span><strong>Tuần {shortDate(w.monday)} – {shortDate(addDays(w.monday, 6))}</strong>{w.review.good.length > 0 && <small>Tốt: {w.review.good.join(' · ')}</small>}{w.review.lesson && <small>Bài học: {w.review.lesson}</small>}{w.review.nextFocus && <small>Tuần sau: {w.review.nextFocus}</small>}</span></button></li>)}</ul>
      {!reviews.length && !reviewWeek && <p className="commit-empty">Cuối tuần dành 5 phút: 3 điều làm tốt, 1 điều chưa tốt, 1 bài học và trọng tâm tuần sau.</p>}
      {!reviewWeek && <button type="button" className="life-secondary commit-add" onClick={() => openWeek(mondayOf(today))}><Plus size={17} aria-hidden="true" />Tổng kết tuần này</button>}
    </section>}

    {tab === 'month' && <MonthRitualPanel reflect={space} today={today} notify={notify} onOpenApp={onOpenApp} />}
    {tab === 'year' && <YearPanel reflect={space} today={today} notify={notify} onOpenApp={onOpenApp} />}

    <LifeSyncCard space={space} what="ký ức và bài học" stored="Ký ức, thư gửi tương lai, quyết định, tổng kết tuần, nghi thức đầu tháng và tổng kết cuối năm" notify={notify} offNote="Ảnh ký ức chỉ có trong tài khoản nên cũng sẽ bị xoá." beforeDisable={async () => { const ids = allPhotoIds(items); if (!ids.length) return; await removePhotos(ids); const r = space.apply(withoutPhotos(items)); if (!r.ok) throw new Error(r.reason); }} />

    {open && <LifeDialog title={open.data.title} onClose={() => setViewing(null)} className="habits-sheet" scrollBody footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setViewing(null)}>Đóng</button><button type="button" className="life-primary" onClick={() => { setViewing(null); setMemory({ id: open.id, title: open.data.title, story: open.data.story, year: open.data.year === null ? '' : String(open.data.year), month: open.data.month === null ? '' : String(open.data.month), day: open.data.dayOfMonth === null ? '' : String(open.data.dayOfMonth), approx: open.data.approx, people: open.data.people, place: open.data.place, photos: open.data.photos, tag: tagOf(open.data), draftId: null, error: '' }); }}>Sửa</button></div>}>
      <p className="life-caption">{memoryWhen(open.data)}{open.data.place ? ` · ${open.data.place}` : ''}{open.data.people ? ` · cùng ${open.data.people}` : ''}</p>
      <p className="memory-meta"><span>{MEMORY_TAG_LABELS[tagOf(open.data)]}</span>{birthYear && openStage && openStage.stage !== 'unknown' && <span>{MEMORY_STAGES.find(x => x.key === openStage.stage)!.label}{openStage.age !== null ? ` · năm bạn ${openStage.age} tuổi` : ''}</span>}</p>
      {canPhoto && open.data.photos.length > 0 && <div className="memory-photos">{open.data.photos.map(id => <img key={id} src={photoUrl(id)} alt="" loading="lazy" />)}</div>}
      {open.data.story ? <p className="memory-story">{open.data.story}</p> : <p className="life-caption">Chưa kể câu chuyện.</p>}
      <MemoryCard key={open.id} memory={open.data} accountId={canPhoto ? accountId : null} birthYear={birthYear} />
    </LifeDialog>}

    {memory && <LifeDialog title={memory.id ? 'Sửa ký ức' : 'Cất một ký ức'} onClose={() => setMemory(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{memory.id ? <button type="button" className="life-secondary" disabled={busy} onClick={() => void deleteMemory(memory.id!, memory.photos)}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setMemory(null)}>Huỷ</button>}<button type="button" className="life-primary" disabled={busy} onClick={saveMemory}>Lưu</button></div>}>
      <label>Tên ký ức<input maxLength={100} value={memory.title} placeholder="Lần đầu tự nấu Tết xa nhà" onChange={e => setMemory({ ...memory, title: e.target.value, error: '' })} /></label>
      <fieldset className="life-scale"><legend>Khi nào (bỏ trống phần không nhớ)</legend><div className="people-date"><input aria-label="Ngày" inputMode="numeric" placeholder="Ngày" value={memory.day} onChange={e => setMemory({ ...memory, day: e.target.value.replace(/\D/g, '').slice(0, 2), error: '' })} /><input aria-label="Tháng" inputMode="numeric" placeholder="Tháng" value={memory.month} onChange={e => setMemory({ ...memory, month: e.target.value.replace(/\D/g, '').slice(0, 2), error: '' })} /><input aria-label="Năm" inputMode="numeric" placeholder="Năm" value={memory.year} onChange={e => setMemory({ ...memory, year: e.target.value.replace(/\D/g, '').slice(0, 4), error: '' })} /></div></fieldset>
      <label className="commit-check"><input type="checkbox" checked={memory.approx} onChange={e => setMemory({ ...memory, approx: e.target.checked })} />Chỉ nhớ khoảng năm</label>
      <fieldset className="life-scale"><legend>Chủ đề</legend><div className="life-chips">{MEMORY_TAG_OPTIONS.map(([t, label]) => <button type="button" key={t} aria-pressed={memory.tag === t} className={memory.tag === t ? 'selected' : ''} onClick={() => setMemory({ ...memory, tag: t })}>{label}</button>)}</div></fieldset>
      <label>Kể lại<textarea rows={6} maxLength={4000} value={memory.story} placeholder="Chuyện gì đã xảy ra, mình đã cảm thấy thế nào…" onChange={e => setMemory({ ...memory, story: e.target.value })} /></label>
      <div className="records-two"><label>Cùng ai<input maxLength={120} value={memory.people} onChange={e => setMemory({ ...memory, people: e.target.value })} /></label><label>Ở đâu<input maxLength={120} value={memory.place} onChange={e => setMemory({ ...memory, place: e.target.value })} /></label></div>
      {people.length > 0 && <div className="memory-quick"><small>Người đã ghi, chạm để thêm:</small><div className="life-chips">{people.filter(n => !memory.people.toLocaleLowerCase('vi').includes(n.toLocaleLowerCase('vi'))).map(n => <button type="button" key={n} onClick={() => setMemory({ ...memory, people: memory.people.trim() ? `${memory.people.trim().replace(/,$/, '')}, ${n}` : n })}>{n}</button>)}</div></div>}
      {places.length > 0 && !memory.place.trim() && <div className="memory-quick"><small>Nơi chốn đã dùng, chạm để điền đúng cách viết cũ:</small><div className="life-chips">{places.map(n => <button type="button" key={n} onClick={() => setMemory({ ...memory, place: n })}>{n}</button>)}</div></div>}
      {canPhoto ? <div className="memory-edit-photos">{memory.photos.map(id => <span key={id}><img src={photoUrl(id)} alt="" /><button type="button" aria-label="Bỏ ảnh này" onClick={() => setMemory({ ...memory, photos: memory.photos.filter(p => p !== id) })}><X size={14} /></button></span>)}
        {memory.photos.length < 6 && <label className="memory-add-photo"><Camera size={20} aria-hidden="true" /><span>{busy ? 'Đang tải…' : 'Thêm ảnh'}</span><input type="file" accept="image/*" disabled={busy} onChange={e => void addPhoto(e)} /></label>}</div>
        : <p className="life-caption">Thêm ảnh khi đã bật lưu vào tài khoản.</p>}
      {memory.error && <p className="habits-error" role="alert">{memory.error}</p>}
    </LifeDialog>}

    {letter && <LifeDialog title="Thư cho tương lai" onClose={() => setLetter(null)} className="habits-sheet" scrollBody footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setLetter(null)}>Huỷ</button><button type="button" className="life-primary" onClick={() => { const title = letter.title.trim(), body = letter.body.trim(); if (!title || !body) { setLetter({ ...letter, error: 'Đặt tiêu đề và viết vài dòng.' }); return; } if (letter.openOn <= today) { setLetter({ ...letter, error: 'Ngày mở phải sau hôm nay.' }); return; } if (apply([letterChange(null, today, { title, body, openOn: letter.openOn, opened: false })], `Đã khoá thư tới ngày ${shortDate(letter.openOn)}.`)) setLetter(null); }}>Khoá thư</button></div>}>
      <label>Tiêu đề (hiện khi thư còn khoá)<input maxLength={100} value={letter.title} placeholder="Gửi mình năm 25 tuổi" onChange={e => setLetter({ ...letter, title: e.target.value, error: '' })} /></label>
      <label>Thư<textarea rows={8} maxLength={6000} value={letter.body} placeholder="Bây giờ mình đang…" onChange={e => setLetter({ ...letter, body: e.target.value, error: '' })} /></label>
      <div className="life-chips">{[[30, '1 tháng'], [180, '6 tháng'], [365, '1 năm'], [1095, '3 năm']].map(([d, l]) => <button type="button" key={d} aria-pressed={letter.openOn === addDays(today, d as number)} className={letter.openOn === addDays(today, d as number) ? 'selected' : ''} onClick={() => setLetter({ ...letter, openOn: addDays(today, d as number) })}>{l}</button>)}</div>
      <label>Mở vào ngày<input type="date" min={addDays(today, 1)} value={letter.openOn} onChange={e => setLetter({ ...letter, openOn: e.target.value, error: '' })} /></label>
      <p className="life-caption">Sau khi khoá, bạn không đọc lại được cho tới ngày mở.</p>
      {letter.error && <p className="habits-error" role="alert">{letter.error}</p>}
    </LifeDialog>}
    {readLetter && <LifeDialog title={readLetter.letter.title} onClose={() => setReading(null)} className="habits-sheet" scrollBody><p className="life-caption">Bạn viết ngày {shortDate(readLetter.writtenOn)}.</p><p className="memory-story">{readLetter.letter.body}</p><button type="button" className="life-text-button" onClick={() => { if (apply([{ id: readLetter.id, deleted: true }], 'Đã xoá thư.')) setReading(null); }}>Xoá thư này</button></LifeDialog>}

    {decision && <LifeDialog title={decision.id ? decision.title || 'Quyết định' : 'Ghi một quyết định'} onClose={() => setDecision(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{decision.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: decision.id!, deleted: true }], 'Đã xoá.')) setDecision(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setDecision(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={saveDecision}>Lưu</button></div>}>
      <label>Vấn đề<input maxLength={100} value={decision.title} placeholder="Có nên chuyển việc không" onChange={e => setDecision({ ...decision, title: e.target.value, error: '' })} /></label>
      <label>Chủ đề<select value={decision.topic} onChange={e => setDecision({ ...decision, topic: e.target.value })}>{DECISION_TOPICS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <label>Mình chọn<textarea rows={2} maxLength={600} value={decision.decision} onChange={e => setDecision({ ...decision, decision: e.target.value, error: '' })} /></label>
      <label>Vì sao<textarea rows={2} maxLength={600} value={decision.reason} onChange={e => setDecision({ ...decision, reason: e.target.value })} /></label>
      <label>Mình mong điều gì sẽ xảy ra<textarea rows={2} maxLength={400} value={decision.expected} onChange={e => setDecision({ ...decision, expected: e.target.value })} /></label>
      <div className="records-two"><label>Ngày quyết định<input type="date" max={today} value={decision.decidedOn} onChange={e => setDecision({ ...decision, decidedOn: e.target.value || today })} /></label><label>Hẹn nhìn lại<input type="date" value={decision.reviewOn} onChange={e => setDecision({ ...decision, reviewOn: e.target.value, error: '' })} /></label></div>
      {decision.id && <details className="commit-form-more" open={!!decision.reviewedOn || (!!decision.reviewOn && decision.reviewOn <= today)}><summary>Nhìn lại</summary>
        <label>Thực tế đã ra sao<textarea rows={2} maxLength={600} value={decision.outcome} onChange={e => setDecision({ ...decision, outcome: e.target.value, reviewedOn: decision.reviewedOn ?? today })} /></label>
        <fieldset className="life-scale"><legend>Quyết định này đúng đến đâu</legend><div>{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-pressed={decision.rating === n} className={decision.rating === n ? 'selected' : ''} onClick={() => setDecision({ ...decision, rating: decision.rating === n ? null : n, reviewedOn: decision.reviewedOn ?? today })}>{n}</button>)}</div><small><span>Sai</span><span>Rất đúng</span></small></fieldset>
        <label>Bài học<input maxLength={400} value={decision.lesson} onChange={e => setDecision({ ...decision, lesson: e.target.value, reviewedOn: decision.reviewedOn ?? today })} /></label>
      </details>}
      {decision.error && <p className="habits-error" role="alert">{decision.error}</p>}
    </LifeDialog>}

    {week && <LifeDialog title={`Tuần ${shortDate(week.monday)} – ${shortDate(addDays(week.monday, 6))}`} onClose={() => setWeek(null)} className="habits-sheet" scrollBody footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setWeek(null)}>Huỷ</button><button type="button" className="life-primary" onClick={() => { const review = { good: week.good.map(g => g.trim()).filter(Boolean), notGood: week.notGood.trim(), lesson: week.lesson.trim(), nextFocus: week.nextFocus.trim() }; if (!review.good.length && !review.notGood && !review.lesson && !review.nextFocus) { notify('Ghi ít nhất một dòng.'); return; } if (apply([weekChange(week.monday, review)], 'Đã lưu tổng kết tuần.')) setWeek(null); }}>Lưu</button></div>}>
      {week.good.map((g, i) => <label key={i}>Điều làm tốt {i + 1}<input maxLength={200} value={g} onChange={e => setWeek({ ...week, good: week.good.map((x, j) => j === i ? e.target.value : x) })} /></label>)}
      <label>Một điều chưa tốt<input maxLength={300} value={week.notGood} onChange={e => setWeek({ ...week, notGood: e.target.value })} /></label>
      <label>Bài học<input maxLength={300} value={week.lesson} onChange={e => setWeek({ ...week, lesson: e.target.value })} /></label>
      <label>Trọng tâm tuần sau<input maxLength={300} value={week.nextFocus} onChange={e => setWeek({ ...week, nextFocus: e.target.value })} /></label>
    </LifeDialog>}
  </div>;
}

// Hôm nay: letters to open, decisions to look back on, the weekly review, "ngày này năm xưa".
// Góc Nhìn lại trên Hôm nay: dùng chung cho thẻ đứng riêng và ô trong lưới bento.
export function useReflectTodayTile(today: string, onOpen: (view?: 'month' | 'year') => void): TodayTile | null {
  const space = useLifeSpace('reflect'), money = useLifeSpace('money'), habits = useLifeSpace('habits'), goals = useLifeSpace('goals');
  if (!space.ready || !money.ready || !habits.ready || !goals.ready) return null;
  const view = reflectToday(space.items, today);
  // Đầu tháng trong tuần đầu; tổng kết cuối năm từ 15/12 tới 10/1.
  const md = today.slice(5), yearEndYear = md >= '12-15' ? today.slice(0, 4) : md <= '01-10' ? String(Number(today.slice(0, 4)) - 1) : null;
  const guide = yearEndYear ? yearEndGuide({ reflect: space.items, goals: goals.items }, yearEndYear) : null;
  const rows: { key: string; title: string; detail: string; view?: 'month' | 'year' }[] = [
    ...(ritualDue({ money: money.items, habits: habits.items, reflect: space.items }, today) ? [{ key: 'ritual', title: 'Nghi thức đầu tháng', detail: `${monthlyRitual({ money: money.items, habits: habits.items, reflect: space.items }, today.slice(0, 7), today).done}/4 bước · nhìn lại, ngân sách, hoá đơn, trọng tâm`, view: 'month' as const }] : []),
    ...(guide && guide.pct < 100 ? [{ key: 'yearend', title: `Tổng kết năm ${guide.year}`, detail: `Đã xong ${guide.pct}% · tiền bạc, dọn nhà, quà Tết, tầm nhìn ${guide.next}`, view: 'year' as const }] : []),
    ...view.memories.slice(0, 1).map(m => ({ key: m.id, title: `Ngày này năm ${m.data.year}: ${m.data.title}`, detail: '' })),
    ...view.letters.map(l => ({ key: l.id, title: `Thư đã đến ngày mở: ${l.letter.title}`, detail: '' })),
    ...view.decisions.slice(0, 2).map(d => ({ key: d.id, title: `Nhìn lại: ${d.d.title}`, detail: 'Quyết định đến hẹn' })),
    ...(view.week ? [{ key: 'week', title: 'Tổng kết tuần', detail: '5 phút: điều tốt, bài học, tuần sau' }] : []),
  ];
  if (!rows.length) return null;
  return {
    id: 'reflect', className: 'people-today', title: 'Nhìn lại', short: 'Nhìn lại', icon: BookHeart, colors: ['#7C8BFF', '#B07BFF'],
    line: rows[0]!.title + (rows.length > 1 ? ` · thêm ${rows.length - 1}` : ''),
    body: <>
    <ul>{rows.map(r => <li key={r.key}><button type="button" onClick={() => onOpen(r.view)}><span className="due-soon-text"><strong>{r.title}</strong>{r.detail && <small>{r.detail}</small>}</span><ChevronRight size={16} aria-hidden="true" /></button></li>)}</ul>
    </>,
    openLabel: 'Mở Nhìn lại', onOpen: () => onOpen(rows[0]!.view),
  };
}
export function ReflectTodayCard({ today, onOpen }: { today: string; onOpen: (view?: 'month' | 'year') => void }) {
  const tile = useReflectTodayTile(today, onOpen);
  return tile ? <TodayTileCard tile={tile} /> : null;
}
