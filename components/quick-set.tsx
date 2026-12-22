'use client';

import {useMemo,useRef,useState,type ReactNode} from 'react';
import {ArrowLeftRight,Check,Minus,Plus,Search,X} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {normalizeLibraryQuery} from '../lib/app-library';

/** Bộ nhanh giữ tối đa bốn công cụ, đúng số chỗ dành cho nó trong Xem nhanh. */
export const QUICK_SET_LIMIT = 4;
/** short là tên ngắn dùng trên Màn hình chính và Xem nhanh; title, note và words (từ khoá) chỉ để tìm. */
export type QuickTool = { id: string; title: string; short: string; note: string; words: string };
export type QuickToolGroup = { title: string; apps: QuickTool[] };

const plain = (value: string) => value.normalize('NFC').toLocaleLowerCase('vi').trim();
/** Lọc công cụ theo tên, mô tả và tên nhóm. Gõ có dấu thì tìm đúng dấu trước ("nhà" không ra "nhanh"); không thấy, hoặc gõ không dấu, thì bỏ qua dấu.
 * Vẫn không thấy thì mới tìm theo từ khoá của app ("xe" ra Đi lại). */
export function searchQuickTools(tools: QuickToolGroup[], query: string): QuickToolGroup[] {
  const exact = plain(query), loose = normalizeLibraryQuery(query);
  if (!loose) return tools;
  const pick = (matches: (tool: QuickTool, group: QuickToolGroup) => boolean) => tools.map(group => ({ ...group, apps: group.apps.filter(tool => matches(tool, group)) })).filter(group => group.apps.length);
  const label = (tool: QuickTool, group: QuickToolGroup) => `${tool.title} ${tool.short} ${tool.note} ${group.title}`;
  const strict = exact === loose ? [] : pick((tool, group) => plain(label(tool, group)).includes(exact));
  if (strict.length) return strict;
  const folded = pick((tool, group) => normalizeLibraryQuery(label(tool, group)).includes(loose));
  return folded.length ? folded : pick(tool => normalizeLibraryQuery(tool.words).includes(loose));
}

/** Phần chọn công cụ của trang Bộ nhanh: thẻ Đang chọn ở trên cùng, ô tìm, rồi mọi công cụ theo nhóm của Thư viện ứng dụng.
 * Đã đủ bốn thì chạm công cụ khác sẽ hỏi muốn thay công cụ nào, không khoá các nút còn lại. */
export function QuickSet({tools,picked,onToggle,onReplace,renderAppIcon}:{
  tools: QuickToolGroup[]; picked: string[]; onToggle: (id: string) => void; onReplace: (from: string, to: string) => void; renderAppIcon?: (id: string) => ReactNode;
}) {
  const [query, setQuery] = useState('');
  const [incoming, setIncoming] = useState<QuickTool | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const byId = useMemo(() => new Map(tools.flatMap(group => group.apps).map(tool => [tool.id, tool])), [tools]);
  const chosen = picked.flatMap(id => byId.get(id) ?? []);
  const full = picked.length >= QUICK_SET_LIMIT, free = QUICK_SET_LIMIT - picked.length;
  const groups = searchQuickTools(tools, query);
  const found = groups.reduce((count, group) => count + group.apps.length, 0);
  const choose = (tool: QuickTool) => { if (full && !picked.includes(tool.id)) setIncoming(tool); else onToggle(tool.id); };
  // Bỏ một ô thì nút của ô đó biến mất: đưa tiêu điểm về tiêu đề thẻ để bàn phím và trình đọc màn hình không bị rơi ra ngoài.
  const remove = (tool: QuickTool) => { onToggle(tool.id); heading.current?.focus({ preventScroll: true }); };

  return <div className="quick-set">
    <section className="quick-set-now" aria-labelledby="quick-set-now-title">
      <header><h3 id="quick-set-now-title" ref={heading} tabIndex={-1}>Đang chọn</h3><span className="quick-set-count" role="status"><span aria-hidden="true">{picked.length}/{QUICK_SET_LIMIT}</span><span className="quick-set-hidden">Đã chọn {picked.length} trên {QUICK_SET_LIMIT} công cụ</span></span></header>
      <ul className="quick-set-slots">
        {chosen.map(tool => <li key={tool.id}><button type="button" aria-label={`Bỏ ${tool.short} khỏi Bộ nhanh`} onClick={() => remove(tool)}><span className="quick-set-icon">{renderAppIcon?.(tool.id)}<span className="quick-set-badge" aria-hidden="true"><Minus size={13} strokeWidth={2.6}/></span></span><span className="quick-set-name">{tool.short}</span></button></li>)}
        {Array.from({ length: Math.max(0, free) }, (_, index) => <li key={`trong-${index}`} className="is-empty"><span className="quick-set-icon" aria-hidden="true"><Plus size={20}/></span><span className="quick-set-name">Còn trống</span></li>)}
      </ul>
      <p>{full ? 'Đã đủ bốn. Chạm công cụ khác bên dưới để đổi.' : `Còn ${free} chỗ trống. Chạm công cụ bên dưới để thêm.`}</p>
    </section>
    <label className="personal-search settings-search"><Search size={19} aria-hidden="true"/><input type="search" aria-label="Tìm công cụ" placeholder="Tìm công cụ" value={query} onChange={event => setQuery(event.target.value)}/>{query && <button type="button" onClick={() => setQuery('')} aria-label="Xoá tìm công cụ"><X size={17}/></button>}</label>
    {query.trim() && <p className="settings-search-count" role="status">{found} công cụ phù hợp</p>}
    {groups.map(group => <section key={group.title} className="personal-section"><h3>{group.title}</h3><div className="personal-group quick-set-tools">
      {group.apps.map(tool => { const on = picked.includes(tool.id); return <button key={tool.id} type="button" className="quick-set-tool" aria-pressed={on} onClick={() => choose(tool)}>
        <span className="quick-set-icon">{renderAppIcon?.(tool.id)}<span className="quick-set-tick" aria-hidden="true"><Check size={13} strokeWidth={3}/></span></span>
        <span className="quick-set-name">{tool.short}</span></button>; })}
    </div></section>)}
    {!found && <section className="personal-empty"><Search size={28} aria-hidden="true"/><h3>Chưa tìm thấy công cụ</h3><p>Thử tên khác, ví dụ “lịch”, “ví” hoặc “giặt đồ”.</p><button type="button" className="personal-primary" onClick={() => setQuery('')}>Xem tất cả công cụ</button></section>}
    {incoming && <LifeDialog title="Thay công cụ nào?" className="quick-set-swap" onClose={() => setIncoming(null)}>
      <p>Bộ nhanh đã đủ bốn. Chạm công cụ bạn muốn đổi lấy <b>{incoming.short}</b>.</p>
      <ul className="quick-set-slots">{chosen.map(tool => <li key={tool.id}><button type="button" aria-label={`Thay ${tool.short} bằng ${incoming.short}`} onClick={() => { onReplace(tool.id, incoming.id); setIncoming(null); }}><span className="quick-set-icon">{renderAppIcon?.(tool.id)}<span className="quick-set-badge" aria-hidden="true"><ArrowLeftRight size={12} strokeWidth={2.4}/></span></span><span className="quick-set-name">{tool.short}</span></button></li>)}</ul>
      <button type="button" className="life-secondary full" onClick={() => setIncoming(null)}>Để sau</button>
    </LifeDialog>}
  </div>;
}
