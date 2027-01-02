'use client';
// Trang Ký ức theo kiểu trang Học tập, Thói quen và Tiến độ (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
// Bốn phần ở thanh đáy: Ký ức, Thư, Bài học, Nhìn lại. Tệp này giữ sổ, phần đang mở và chồng bảng; mỗi phần có tệp riêng
// (memory-wall, memory-letters, memory-lessons, review-panels), các bảng của ký ức ở memory-panels.
import { useLayoutEffect, useRef, useState } from 'react';
import { BookHeart, CalendarHeart, Lightbulb, Mail, type LucideIcon } from 'lucide-react';
import { useAccount } from './account-provider';
import { BentoDock } from './bento-dock';
import { HabitSyncPanel } from './habit-parts';
import { LifeSyncCard } from './life-sync-card';
import { DecisionFormPanel, DecisionPanel, LessonsPart, TopicsPanel, WeekPanel, WeeksPanel } from './memory-lessons';
import { LetterFormPanel, LetterPanel, LettersPart, SealedPanel } from './memory-letters';
import { AlbumPanel, BirthPanel, InterviewPanel, JournalPanel, MemoryFormPanel, MemoryPanel, PersonPanel, PlacePanel, SearchPanel, TagPanel } from './memory-panels';
import { PhotosOn, type Desk, type Sheet } from './memory-parts';
import { CardPanel } from './memory-print';
import { WallPart, type Fresh } from './memory-wall';
import { ReviewPart, type OpenApp } from './review-panels';
import { useLifeSpace } from './use-life-space';
import type { QuickViewLaunch } from '../lib/app-quick-actions';
import { dayKey } from '../lib/habits';
import { memoryProfile } from '../lib/memories';
import { memoryForm, type AlbumBy } from '../lib/memory-look';
import { allPhotoIds, letters, photoUrl, withoutPhotos } from '../lib/reflect';

type Part = 'keep' | 'letters' | 'learn' | 'review';
const PARTS: [Part, string, LucideIcon][] = [['keep', 'Ký ức', BookHeart], ['letters', 'Thư', Mail], ['learn', 'Bài học', Lightbulb], ['review', 'Nhìn lại', CalendarHeart]];
/** Lối tắt ở màn hình chính, Cò Vàng, lời nhắc và Lộ trình gọi theo tên mục cũ: mỗi tên mở đúng phần. */
const ENTRY: Record<string, Part> = { memories: 'keep', new: 'keep', letters: 'letters', decisions: 'learn', weeks: 'learn', month: 'review', year: 'review' };

export function ReflectWorkspace({ notify, initialQuick, onOpenApp }: { notify: (message: string) => void; initialQuick?: QuickViewLaunch | null; onOpenApp?: OpenApp }) {
  const space = useLifeSpace('reflect'), evening = useLifeSpace('evening'), account = useAccount(), today = dayKey(new Date()), view = initialQuick?.view ?? '';
  const [part, setPart] = useState<Part>(ENTRY[view] ?? 'keep'), [review, setReview] = useState<'month' | 'year'>(view === 'year' ? 'year' : 'month'), [by, setBy] = useState<AlbumBy>('year'), [fresh, setFresh] = useState<Fresh>(null);
  const [sheets, setSheets] = useState<Sheet[]>(() => view === 'new' ? [{ kind: 'form', start: memoryForm() }] : []);
  const page = useRef<HTMLDivElement>(null), shown = useRef(part), toTop = () => page.current?.closest('.mini-app-scroll')?.scrollTo({ top: 0 });
  // Sang phần khác thì xem từ đầu trang.
  useLayoutEffect(() => { if (shown.current === part) return; shown.current = part; toTop(); }, [part]);
  if (!space.ready) return <div className="mini-app-content life-app reflect-app tq hk"><p role="status">Đang mở…</p></div>;

  const { items } = space, canPhoto = space.member && space.mode === 'account', accountId = account.session.account?.id ?? '';
  // Bảng nói về thứ vừa bị xoá thì tự đóng theo.
  const open = sheets.filter(sheet => !('id' in sheet) || sheet.id === null || items.some(item => item.id === sheet.id));
  const desk: Desk = {
    items, today, birthYear: memoryProfile(items).birthYear, member: space.member, canPhoto, accountId, notify,
    apply: (changes, message) => { const r = space.apply(changes); if (!r.ok) notify(r.reason); else if (message) notify(message); return r.ok; },
    api: (method, url, body) => fetch(url, { method, credentials: 'same-origin', headers: { 'X-TTL-Request': '1', 'X-TTL-Account': accountId }, body }),
    // Mở lại thứ đang nằm sẵn bên dưới thì quay về đó, không chồng thêm.
    open: sheet => setSheets(list => { const key = JSON.stringify(sheet), at = list.findIndex(other => JSON.stringify(other) === key); return at < 0 ? [...list, sheet] : list.slice(0, at + 1); }),
    back: () => setSheets(open.slice(0, -1)),
  };
  const removePhotos = async (ids: string[]) => { for (const id of ids) { const r = await desk.api('DELETE', photoUrl(id)); if (!r.ok && r.status !== 404) throw new Error('delete'); } };
  const saved = (id: string) => { if (part === 'keep' && open.length === 1) { setFresh(last => ({ id, n: (last?.n ?? 0) + 1 })); toTop(); } };
  const ADD: Partial<Record<Part, { label: string; onClick: () => void }>> = {
    keep: { label: 'Cất một ký ức', onClick: () => desk.open({ kind: 'form', start: memoryForm({ year: today.slice(0, 4) }) }) },
    letters: { label: 'Viết thư cho tương lai', onClick: () => desk.open({ kind: 'letter-form' }) },
    learn: { label: 'Ghi một quyết định', onClick: () => desk.open({ kind: 'decision-form', id: null }) },
  };
  const waiting = letters(items, today).ready.length > 0;

  return <PhotosOn.Provider value={canPhoto}><div className="mini-app-content life-app reflect-app tq hk">
    <div className="tq-page" ref={page} key={part}>
      {part === 'keep' && <WallPart desk={desk} evening={evening.ready ? evening.items : []} fresh={fresh} by={by} onBy={setBy} />}
      {part === 'letters' && <LettersPart desk={desk} />}
      {part === 'learn' && <LessonsPart desk={desk} weekFirst={view === 'weeks'} />}
      {part === 'review' && <ReviewPart desk={desk} view={review} onView={setReview} onOpenApp={onOpenApp} />}
      <LifeSyncCard space={space} what="ký ức và bài học" stored="Ký ức, thư gửi tương lai, quyết định, tổng kết tuần, nghi thức đầu tháng và tổng kết cuối năm" notify={notify} offNote="Ảnh ký ức chỉ có trong tài khoản nên cũng sẽ bị xoá." Panel={HabitSyncPanel} beforeDisable={async () => { const ids = allPhotoIds(items); if (!ids.length) return; await removePhotos(ids); const r = space.apply(withoutPhotos(items)); if (!r.ok) throw new Error(r.reason); }} />
    </div>
    <div className="tq-dock"><BentoDock label="Phần" accent="peach" current={part} onPick={id => setPart(id as Part)} items={PARTS.map(([id, label, icon]) => ({ id, label, icon, dot: id === 'letters' && waiting && part !== 'letters' ? 'có thư tới ngày mở' : undefined }))} add={ADD[part] ?? null} /></div>
    {open.map((sheet, i) => <SheetPanel key={`${i}:${sheet.kind}:${'id' in sheet ? sheet.id : 'key' in sheet ? sheet.key : 'name' in sheet ? sheet.name : ''}`} sheet={sheet} desk={desk} onSaved={saved} removePhotos={removePhotos} />)}
  </div></PhotosOn.Provider>;
}

function SheetPanel({ sheet, desk, onSaved, removePhotos }: { sheet: Sheet; desk: Desk; onSaved: (id: string) => void; removePhotos: (ids: string[]) => Promise<void> }) {
  switch (sheet.kind) {
    case 'memory': return <MemoryPanel id={sheet.id} desk={desk} />;
    case 'card': return <CardPanel id={sheet.id} start={sheet.photo} desk={desk} />;
    case 'form': return <MemoryFormPanel start={sheet.start} desk={desk} onSaved={onSaved} removePhotos={removePhotos} />;
    case 'journal': return <JournalPanel entry={sheet.entry} desk={desk} />;
    case 'album': return <AlbumPanel by={sheet.by} name={sheet.key} desk={desk} />;
    case 'person': return <PersonPanel name={sheet.name} desk={desk} />;
    case 'place': return <PlacePanel name={sheet.name} desk={desk} />;
    case 'tag': return <TagPanel tag={sheet.tag} desk={desk} />;
    case 'search': return <SearchPanel desk={desk} />;
    case 'interview': return <InterviewPanel desk={desk} />;
    case 'birth': return <BirthPanel desk={desk} />;
    case 'letter': return <LetterPanel id={sheet.id} desk={desk} />;
    case 'sealed': return <SealedPanel id={sheet.id} desk={desk} />;
    case 'letter-form': return <LetterFormPanel desk={desk} />;
    case 'decision': return <DecisionPanel id={sheet.id} desk={desk} />;
    case 'decision-form': return <DecisionFormPanel id={sheet.id} desk={desk} />;
    case 'topics': return <TopicsPanel desk={desk} />;
    case 'week': return <WeekPanel monday={sheet.monday} desk={desk} />;
    case 'weeks': return <WeeksPanel desk={desk} />;
  }
}
