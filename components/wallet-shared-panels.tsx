'use client';
// Ví · Bốn bảng vốn dùng chung với trang khác (đọc một bài, giữ vào bộ sưu tập, lưu vào tài khoản, thêm vào Việc), trình bày theo tấm vé khi mở từ Ví.
// Trang khác vẫn dùng hộp thoại chung và không phải tải mã của tấm vé: nơi gọi trong Ví tự đưa bảng ở đây vào.
import { useState } from 'react';
import { BookOpen, Check, Clock3, Cloud, CloudOff, ExternalLink, Folder, FolderPlus, ListTodo, NotebookPen, Plus, Smartphone } from 'lucide-react';
import { RowIcon, type RowTone } from './wallet-ticket';
import { TicketFound } from './wallet-ticket-parts';
import { TicketForm } from './wallet-ticket-form';
import { useSaveToCollection, type SaveToCollectionProps } from './collection-save';
import type { ArticlePanelProps } from './life-article';
import type { SyncPanelProps } from './life-sync-card';
import type { TaskPanelProps } from './life-dialog';
import { useAccount } from './account-provider';
import { normalizeTaskText, proposalSelections } from '../lib/task-records.mjs';
import type { PictureId } from '../lib/wallet-picture';

const ARTICLE_PICTURES: Partial<Record<string, PictureId>> = { 'tra-no': 'friends' };
/** Một bài đọc ngắn của trang đang mở (mẫu 275). */
export function ArticleTicket({ article, onClose }: ArticlePanelProps) {
  return <TicketForm title={article.title} tag={`Đọc ${article.minutes} phút`} Icon={BookOpen} tone="lilac" className="wt-guide" picture={ARTICLE_PICTURES[article.id] ?? 'study'} frame={[128, 122]} onClose={onClose} big={article.title}
    before={<><div className="wt-paper">{article.paras.map(p => <p key={p}>{p}</p>)}</div>
      <h4>Nhớ nhanh</h4><div className="wt-tips">{article.tips.map(tip => <p key={tip}><i aria-hidden="true"><Check size={15} strokeWidth={3.2} /></i><span>{tip}</span></p>)}</div>
      {article.source && <div className="wt-list"><a className="wt-row wt-link" href={article.source.url} target="_blank" rel="noreferrer"><RowIcon tone="sky" Icon={BookOpen} /><span>{article.source.label}</span><ExternalLink size={17} strokeWidth={2.3} aria-hidden="true" /></a></div>}</>}
    save="Đã đọc" onSave={onClose} />;
}

const FOLDER_TONES: readonly RowTone[] = ['yellow', 'mint', 'sky', 'violet', 'pink', 'late'];
/** Giữ một kế hoạch, tài liệu vào bộ sưu tập (mẫu 274): chọn bộ đã có, hoặc gõ tên để tạo bộ mới. */
export function CollectionTicket({ source, onClose, onSaved }: SaveToCollectionProps) {
  const { folders, selected, setSelected, creating, setCreating, name, setName, error, blocked, ready, save } = useSaveToCollection(source, onClose, onSaved), chosen = folders.find(f => f.id === selected), fresh = creating || name.trim() !== '';
  return <TicketForm title="Lưu vào bộ sưu tập" tag="Bộ sưu tập" Icon={FolderPlus} tone="green" className="wt-ask" picture="files" onClose={onClose} error={error} big="Giữ vào bộ nào?" sub={source.title} long={folders.length > 4}
    before={folders.length > 0 && <TicketFound label="Chọn bộ sưu tập" items={folders.map((f, i) => { const why = blocked(f); return { key: f.id, art: <RowIcon tone={FOLDER_TONES[i % FOLDER_TONES.length]!} Icon={Folder} />, title: f.name, detail: why || `${f.items.length} mục`, on: !fresh && f.id === selected, onClick: () => { setCreating(false); setName(''); setSelected(f.id); } }; })} />}
    rows={[{ kind: 'text', name: 'name', tone: 'mint', Icon: Plus, label: 'Bộ mới', value: name, max: 48, placeholder: 'đặt tên để tạo…', onChange: next => { setName(next); setCreating(next.trim() !== '' || !folders.length); } }]}
    notes={[source.kind === 'note' && !source.refId ? 'Lưu một bản ghi chú tại thời điểm này. Bản đang mở vẫn giữ nguyên.' : 'Giữ liên kết về nội dung gốc để xem lại và tiếp tục trong Ví.']}
    checks={[{ bad: !ready, text: 'Đang mở bộ sưu tập, thử lại sau một chút.' }, { bad: creating && !name.trim(), text: 'Đặt tên cho bộ mới trước khi lưu.', at: 'name' }, { bad: !creating && !chosen, text: 'Chọn một bộ để lưu.' }, { bad: !creating && !!chosen && !!blocked(chosen), text: chosen ? `${chosen.name}: ${blocked(chosen).toLocaleLowerCase('vi')}. Chọn bộ khác nhé.` : '' }]}
    save={fresh ? 'Tạo và lưu' : 'Lưu vào bộ này'} onSave={save} />;
}

/** Hỏi lại trước khi bật hoặc ngừng lưu vào tài khoản (mẫu 277). */
export function SyncTicket({ on, what, title, text, confirm, onConfirm, onClose }: SyncPanelProps) {
  return <TicketForm title={title} tag={on ? 'Lưu vào tài khoản' : 'Ngừng lưu'} Icon={on ? Cloud : CloudOff} tone={on ? 'green' : 'yellow'} className="wt-ask" picture={on ? 'phone' : 'notes'} onClose={onClose} big={title}
    before={<div className="wt-paper"><p>{text}</p></div>}
    rows={[{ kind: 'fact', name: 'here', tone: 'mint', Icon: Smartphone, label: 'Máy này', value: 'Vẫn giữ đủ' }, { kind: 'fact', name: 'there', tone: on ? 'sky' : 'late', Icon: on ? Cloud : CloudOff, label: 'Máy khác của bạn', value: on ? `Mở được ${what}` : 'Không cập nhật nữa' }]}
    save={on ? confirm : 'Ngừng và xoá'} onSave={onConfirm} side={{ label: 'Để sau', Icon: Clock3, onClick: onClose }} />;
}

/** Xem và sửa trước khi thêm vào Việc (mẫu 277). */
export function TaskTicket({ titles, source, existingTitles = [], onClose, onConfirm }: TaskPanelProps) {
  const account = useAccount(), [rows, setRows] = useState(() => proposalSelections(titles, existingTitles) as { title: string; selected: boolean; duplicate: boolean }[]), chosen = rows.filter(r => r.selected && r.title.trim()).map(r => r.title.trim()), one = rows.length === 1, again = rows.some(r => existingTitles.some(t => normalizeTaskText(t) === normalizeTaskText(r.title)));
  const patch = (i: number, next: Partial<(typeof rows)[number]>) => setRows(rows.map((r, k) => k === i ? { ...r, ...next } : r));
  return <TicketForm title="Thêm vào Việc?" tag="Thêm vào Việc" Icon={ListTodo} tone="yellow" className="wt-ask" picture="due" onClose={onClose} big={one ? 'Thêm việc này?' : `Thêm ${rows.length} việc này?`} sub={`Từ ${source}, chưa đặt hạn hay lời nhắc`}
    rows={rows.flatMap((r, i) => [
      { kind: 'text', name: `viec-${i}`, tone: 'yellow', Icon: NotebookPen, label: one ? 'Việc' : `Việc ${i + 1}`, value: r.title, max: 500, placeholder: 'việc cần làm…', onChange: (title: string) => patch(i, { title }) } as const,
      !one && { kind: 'switch', name: `chon-${i}`, tone: 'mint', Icon: Check, label: 'Thêm việc này', checked: r.selected, onChange: (selected: boolean) => patch(i, { selected }) } as const,
    ])}
    notes={[again && { warn: 'Đã có việc cùng nội dung. Chỉ thêm nếu bạn muốn có hai bản.' }, account.isMember ? 'Việc được lưu vào tài khoản của bạn.' : 'Việc được lưu trên trình duyệt này.']}
    checks={[{ bad: !chosen.length, text: one ? 'Ghi việc cần làm trước khi thêm.' : 'Chọn ít nhất một việc.', at: 'viec-0' }]} save={one ? 'Thêm vào Việc' : `Thêm ${chosen.length} việc`} onSave={() => onConfirm(chosen)} side={{ label: 'Để sau', Icon: Clock3, onClick: onClose }} />;
}
