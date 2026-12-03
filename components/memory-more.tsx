'use client';
import { useMemo, useState } from 'react';
import { BookHeart, ChevronRight, MapPin, MessageCircleHeart, Shuffle, Sparkles, Trash2, Users } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { MEMORY_TAGS, type LifeChange, type LifeItem, type Memory, type MemoryTag } from '../lib/life-spaces';
import { memoryWhen } from '../lib/reflect';
import { INTERVIEW_TOPICS, MEMORY_TAG_LABELS, draftDone, interviewAnswer, interviewCancel, interviewStart, interviewState, interviewStop, interviewView, memoryProfile, memoryProfileChange, memoryTagCounts, memoryTimeline, peopleIndex, placeIndex, promptOfDay, tagOf, visitMemory, type TopicKey } from '../lib/memories';

export type MemoryPrefill = { title: string; story: string; tag: MemoryTag; draftId: string | null };
export type MemoryMode = 'years' | 'stages' | 'people' | 'interview';
type Apply = (changes: LifeChange[], message: string) => boolean;
const MODES: [MemoryMode, string][] = [['years', 'Theo năm'], ['stages', 'Chặng đời'], ['people', 'Người & nơi'], ['interview', 'Phỏng vấn']];

export function MemoryModes({ mode, onMode, badge }: { mode: MemoryMode; onMode: (m: MemoryMode) => void; badge: number }) {
  return <div className="memory-modes" role="group" aria-label="Cách xem ký ức">{MODES.map(([id, label]) => <button type="button" key={id} aria-pressed={mode === id} onClick={() => onMode(id)}>{label}{id === 'interview' && badge > 0 && <small>{badge}</small>}</button>)}</div>;
}

export function MemoryTagFilter({ items, tag, onTag }: { items: readonly LifeItem[]; tag: MemoryTag | null; onTag: (t: MemoryTag | null) => void }) {
  const counts = memoryTagCounts(items);
  if (counts.length < 2) return null;
  return <div className="life-chips memory-tags" role="group" aria-label="Lọc theo chủ đề"><button type="button" aria-pressed={tag === null} className={tag === null ? 'selected' : ''} onClick={() => onTag(null)}>Tất cả</button>{counts.map(c => <button type="button" key={c.tag} aria-pressed={tag === c.tag} className={tag === c.tag ? 'selected' : ''} onClick={() => onTag(tag === c.tag ? null : c.tag)}>{MEMORY_TAG_LABELS[c.tag]} · {c.count}</button>)}</div>;
}

export function MemoryVisitCard({ items, today, onOpen }: { items: readonly LifeItem[]; today: string; onOpen: (id: string) => void }) {
  const v = visitMemory(items, today);
  if (!v) return null;
  return <button type="button" className="memory-visit" onClick={() => onOpen(v.id)}>
    <span className="memory-visit-kicker"><Sparkles size={14} aria-hidden="true" />Ký ức ghé thăm</span>
    <strong>{v.data.title}</strong>
    <small>{memoryWhen(v.data)} · {MEMORY_TAG_LABELS[tagOf(v.data)]}{v.data.place ? ` · ${v.data.place}` : ''}</small>
    {v.data.story && <span className="memory-visit-story">{v.data.story.slice(0, 140)}{v.data.story.length > 140 ? '…' : ''}</span>}
    <span className="memory-visit-open">Đọc lại ký ức này<ChevronRight size={15} aria-hidden="true" /></span>
  </button>;
}

export function MemoryPromptCard({ today, onWrite }: { today: string; onWrite: (p: MemoryPrefill) => void }) {
  const [skip, setSkip] = useState(0);
  const p = promptOfDay(today, skip);
  return <div className="memory-prompt">
    <span className="memory-visit-kicker"><MessageCircleHeart size={14} aria-hidden="true" />Hôm nay mình ôn lại chuyện gì?</span>
    <p>{p.q}</p>
    <div className="life-actions"><button type="button" className="life-text-button" onClick={() => setSkip(skip + 1)}><Shuffle size={14} aria-hidden="true" />Câu khác</button><button type="button" className="life-secondary" onClick={() => onWrite({ title: p.title, story: '', tag: p.tag, draftId: null })}>Kể chuyện này</button></div>
  </div>;
}

// ---------------------------------------------------------------- Chặng đời
export function MemoryStages({ items, apply, onOpen, tag }: { items: readonly LifeItem[]; apply: Apply; onOpen: (id: string) => void; tag: MemoryTag | null }) {
  const birthYear = memoryProfile(items).birthYear;
  const groups = useMemo(() => memoryTimeline(items, birthYear, tag), [items, birthYear, tag]);
  const [edit, setEdit] = useState<{ value: string; error: string } | null>(null);
  const thisYear = new Date().getFullYear();
  const save = () => {
    if (!edit) return;
    const v = edit.value.trim(), year = v ? Number(v) : null;
    if (year !== null && (!Number.isInteger(year) || year < 1900 || year > thisYear)) { setEdit({ ...edit, error: `Năm sinh từ 1900 đến ${thisYear}.` }); return; }
    if (apply([memoryProfileChange({ birthYear: year })], year ? 'Đã lưu năm sinh.' : 'Đã bỏ năm sinh.')) setEdit(null);
  };
  return <section aria-label="Chặng đời" className="memory-stages">
    <div className="memory-birth"><span>{birthYear ? <>Năm sinh <b>{birthYear}</b>: ký ức được chia theo chặng đời và tuổi của bạn lúc đó.</> : 'Chưa có năm sinh nên ký ức được chia theo thập kỷ. Nhập năm sinh để chia theo chặng đời.'}</span><button type="button" className="life-text-button" onClick={() => setEdit({ value: birthYear ? String(birthYear) : '', error: '' })}>{birthYear ? 'Đổi' : 'Nhập năm sinh'}</button></div>
    {groups.map(g => <div key={g.key} className="memory-stage">
      <header><h3>{g.label}</h3><small>{g.hint} · {g.list.length} ký ức</small></header>
      <ol>{g.list.map(r => <li key={r.id}><button type="button" onClick={() => onOpen(r.id)}><span className="memory-dot" aria-hidden="true" /><span><strong>{r.data.title}</strong><small>{memoryWhen(r.data)}{r.age !== null ? ` · năm bạn ${r.age} tuổi` : ''} · {MEMORY_TAG_LABELS[tagOf(r.data)]}</small></span><ChevronRight size={16} aria-hidden="true" /></button></li>)}</ol>
    </div>)}
    {!groups.length && <p className="commit-empty">{tag ? 'Chưa có ký ức nào ở chủ đề này.' : 'Cất vài ký ức có năm để thấy dòng đời hiện ra ở đây.'}</p>}
    {edit && <LifeDialog title="Năm sinh của bạn" onClose={() => setEdit(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-primary" onClick={save}>Lưu</button></div>}>
      <label>Năm sinh<input inputMode="numeric" maxLength={4} value={edit.value} placeholder="Để trống để bỏ" onChange={e => setEdit({ value: e.target.value.replace(/\D/g, ''), error: '' })} /></label>
      <p className="life-caption">Chỉ dùng để chia chặng đời và tính “năm bạn bao nhiêu tuổi” trong ký ức. Lưu cùng sổ Ký ức.</p>
      {edit.error && <p className="habits-error" role="alert">{edit.error}</p>}
    </LifeDialog>}
  </section>;
}

// ---------------------------------------------------------------- Người & nơi chốn
export function MemoryPeoplePlaces({ items, onOpen }: { items: readonly LifeItem[]; onOpen: (id: string) => void }) {
  const people = useMemo(() => peopleIndex(items), [items]), places = useMemo(() => placeIndex(items), [items]);
  const [pick, setPick] = useState<{ kind: 'people' | 'place'; name: string } | null>(null);
  const memos = new Map(items.filter(i => i.kind === 'memory').map(i => [i.id, i.data as unknown as Memory]));
  const chosen = pick ? (pick.kind === 'people' ? people : places).find(p => p.name === pick.name) ?? null : null;
  const block = (kind: 'people' | 'place', list: typeof people, Icon: typeof Users, title: string, empty: string) => <div className="records-card memory-index">
    <h3><Icon size={17} aria-hidden="true" />{title}</h3>
    {list.length ? <div className="life-chips">{list.slice(0, 24).map(p => <button type="button" key={p.name} aria-pressed={pick?.kind === kind && pick.name === p.name} className={pick?.kind === kind && pick.name === p.name ? 'selected' : ''} onClick={() => setPick(pick?.kind === kind && pick.name === p.name ? null : { kind, name: p.name })}>{p.name} · {p.count}</button>)}</div> : <p className="life-caption">{empty}</p>}
    {chosen && pick?.kind === kind && <div className="memory-index-detail">
      <p className="life-caption">Ký ức đầu tiên: <b>{chosen.first.data.title}</b> ({memoryWhen(chosen.first.data)}){chosen.count > 1 ? <> · gần nhất: <b>{chosen.last.data.title}</b> ({memoryWhen(chosen.last.data)})</> : null}</p>
      <ul className="commit-list">{chosen.ids.map(id => { const m = memos.get(id)!; return <li key={id}><button type="button" className="commit-main" onClick={() => onOpen(id)}><span><strong>{m.title}</strong><small>{memoryWhen(m)} · {MEMORY_TAG_LABELS[tagOf(m)]}</small></span><ChevronRight size={16} aria-hidden="true" /></button></li>; })}</ul>
    </div>}
  </div>;
  return <section aria-label="Người và nơi chốn trong ký ức">
    {block('people', people, Users, 'Những người trong ký ức', 'Ghi “Cùng ai” khi cất ký ức để thấy những người đã đi cùng bạn.')}
    {block('place', places, MapPin, 'Những nơi chốn trong ký ức', 'Ghi “Ở đâu” khi cất ký ức để gom ký ức theo nơi chốn.')}
  </section>;
}

// ---------------------------------------------------------------- Phỏng vấn ký ức cùng Cò
export function MemoryInterviewPanel({ items, apply, onDraft }: { items: readonly LifeItem[]; apply: Apply; onDraft: (p: MemoryPrefill) => void }) {
  const s = interviewState(items), v = interviewView(s);
  const [topic, setTopic] = useState<TopicKey>(() => (INTERVIEW_TOPICS.find(t => !s.topicsDone.includes(t.key)) ?? INTERVIEW_TOPICS[0]).key);
  const [answer, setAnswer] = useState('');
  const [confirm, setConfirm] = useState(false);
  const pickTopic = INTERVIEW_TOPICS.find(t => t.key === topic)!;
  const reply = (text: string) => { const r = interviewAnswer(s, text); if (apply([r.change], r.finished ? (r.drafts ? `Xong buổi phỏng vấn. Có ${r.drafts} ký ức nháp chờ bạn bổ sung.` : 'Xong buổi phỏng vấn. Bạn đã bỏ qua mọi câu nên không có nháp nào.') : text.trim() ? 'Đã giữ câu trả lời.' : 'Đã bỏ qua câu này.')) setAnswer(''); };
  return <section aria-label="Phỏng vấn ký ức cùng Cò" className="memory-interview">
    {v.topic && v.next ? <div className="records-card interview-card">
      <header className="body-head"><span className="memory-visit-kicker"><MessageCircleHeart size={14} aria-hidden="true" />{v.topic.label} · câu {v.index + 1}/{v.total}</span></header>
      <i className="ledger-bar" aria-hidden="true"><b style={{ width: Math.round(v.index / v.total * 100) + '%' }} /></i>
      <p className="interview-q">{v.next.q}</p>
      <label>Câu trả lời của bạn<textarea rows={5} maxLength={2000} value={answer} placeholder="Kể tự nhiên như đang nói chuyện. Vài dòng là đủ." onChange={e => setAnswer(e.target.value)} /></label>
      <div className="life-actions"><button type="button" className="life-secondary" onClick={() => reply('')}>Bỏ qua</button><button type="button" className="life-primary" disabled={!answer.trim()} onClick={() => reply(answer)}>{v.index + 1 === v.total ? 'Trả lời & kết thúc' : 'Trả lời & tiếp'}</button></div>
      <div className="interview-more"><button type="button" className="life-text-button" onClick={() => { const r = interviewStop(s); apply([r.change], r.drafts ? `Đã dừng. ${r.drafts} câu đã trả lời thành ký ức nháp.` : 'Đã dừng buổi phỏng vấn.'); setAnswer(''); }}>Dừng, giữ các câu đã trả lời</button><button type="button" className="life-text-button" onClick={() => setConfirm(true)}>Huỷ buổi này</button></div>
      <p className="life-caption">Mỗi câu được lưu ngay. Đóng app giữa chừng thì lần sau Cò hỏi tiếp đúng câu đang dở.</p>
    </div> : <div className="records-card interview-card">
      <h3><MessageCircleHeart size={18} aria-hidden="true" />Phỏng vấn ký ức cùng Cò</h3>
      <p className="life-caption">Cò hỏi từng câu một theo chủ đề. Trả lời hoặc bỏ qua tuỳ bạn; xong buổi, mỗi câu đã trả lời thành một ký ức nháp để bổ sung năm, người, nơi rồi cất lại.</p>
      <div className="life-chips">{INTERVIEW_TOPICS.map(t => <button type="button" key={t.key} aria-pressed={topic === t.key} className={topic === t.key ? 'selected' : ''} onClick={() => setTopic(t.key)}>{t.label}{s.topicsDone.includes(t.key) ? ' ✓' : ''}</button>)}</div>
      <p className="life-caption">{pickTopic.hint} · {pickTopic.questions.length} câu hỏi</p>
      <button type="button" className="life-primary commit-add" onClick={() => apply([interviewStart(s, topic)], `Bắt đầu chủ đề “${pickTopic.label}”.`)}>Bắt đầu phỏng vấn</button>
      {s.sessions > 0 && <p className="life-caption">Đã xong {s.sessions} buổi · {s.created} ký ức được cất từ nháp.</p>}
    </div>}
    {s.drafts.length > 0 && <div className="records-card">
      <h3><BookHeart size={17} aria-hidden="true" />Ký ức nháp chờ bổ sung · {s.drafts.length}</h3>
      <ul className="memory-drafts">{s.drafts.map(d => <li key={d.id}>
        <span><strong>{d.title}</strong><small>{MEMORY_TAG_LABELS[d.tag]}</small>{d.story && <em>{d.story.slice(0, 120)}{d.story.length > 120 ? '…' : ''}</em>}</span>
        <div className="life-actions"><button type="button" className="coach-dismiss" aria-label={`Bỏ nháp ${d.title}`} onClick={() => apply([draftDone(s, d.id, false)], 'Đã bỏ nháp.')}><Trash2 size={15} /></button><button type="button" className="life-secondary" onClick={() => onDraft({ title: d.title, story: d.story, tag: d.tag, draftId: d.id })}>Bổ sung & cất</button></div>
      </li>)}</ul>
    </div>}
    {confirm && <LifeDialog title="Huỷ buổi phỏng vấn?" onClose={() => setConfirm(false)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setConfirm(false)}>Không</button><button type="button" className="life-primary" onClick={() => { if (apply([interviewCancel(s)], 'Đã huỷ buổi phỏng vấn.')) { setConfirm(false); setAnswer(''); } }}>Huỷ buổi, bỏ câu trả lời</button></div>}>
      <p>Các câu đã trả lời trong buổi này sẽ bị bỏ, không thành nháp. Nháp từ những buổi trước vẫn giữ nguyên.</p>
    </LifeDialog>}
  </section>;
}

export const MEMORY_TAG_OPTIONS = MEMORY_TAGS.map(t => [t, MEMORY_TAG_LABELS[t]] as const);
