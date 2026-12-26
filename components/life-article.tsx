'use client';
import { useState, type ComponentType } from 'react';
import { BookOpen, ExternalLink } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { articleById, type LifeArticle } from '../content/life-articles';

export type ArticlePanelProps = { article: LifeArticle; onClose: () => void };
// A short read that belongs to the screen it explains; opens in place.
// `Panel`: bảng đọc riêng của trang đang mở (Ví dùng tấm vé); để trống thì dùng hộp thoại chung.
export function ArticleLink({ id, compact = false, Panel }: { id: string; compact?: boolean; Panel?: ComponentType<ArticlePanelProps> }) {
  const [open, setOpen] = useState(false);
  const a = articleById(id);
  if (!a) return null;
  return <>
    <button type="button" className={'article-link' + (compact ? ' is-compact' : '')} onClick={() => setOpen(true)}><BookOpen size={16} aria-hidden="true" /><span><strong>{a.title}</strong>{!compact && <small>Đọc {a.minutes} phút</small>}</span></button>
    {open && (Panel ? <Panel article={a} onClose={() => setOpen(false)} /> : <LifeDialog title={a.title} onClose={() => setOpen(false)} className="habits-sheet article-sheet" scrollBody footer={<div className="life-actions"><button type="button" className="life-primary" onClick={() => setOpen(false)}>Đã đọc</button></div>}>
      {a.paras.map((p, i) => <p key={i} className="article-para">{p}</p>)}
      <h4 className="ledger-subhead">Nhớ nhanh</h4>
      <ul className="article-tips">{a.tips.map(t => <li key={t}>{t}</li>)}</ul>
      {a.source && <a className="article-source" href={a.source.url} target="_blank" rel="noreferrer"><ExternalLink size={14} aria-hidden="true" />{a.source.label}</a>}
    </LifeDialog>)}
  </>;
}
