'use client';
import { useEffect, useMemo, useState } from 'react';
import { BookHeart, CalendarHeart, Download, ImageDown, Printer, RefreshCw, Scale } from 'lucide-react';
import { useLifeSpace } from './use-life-space';
import { downloadText } from '../lib/text-download.mjs';
import type { LifeItem, Memory } from '../lib/life-spaces';
import { memoryProfile } from '../lib/memories';
import { memoryWhen, photoUrl } from '../lib/reflect';
import { memoryTimelineHtml, yearJournalHtml } from '../lib/print-books';
import { comma, decisionTopicStats, onThisDayAll } from '../lib/wellbeing-more';

const HTML = 'text/html;charset=utf-8';

// ------------------------------------------------------------ Ngày này các năm trước (Ký ức)
export function OnThisDayCard({ items, today, onOpen }: { items: readonly LifeItem[]; today: string; onOpen: (id: string) => void }) {
  const evening = useLifeSpace('evening');
  const list = useMemo(() => evening.ready ? onThisDayAll(items, evening.items, today) : [], [items, evening.ready, evening.items, today]);
  if (!list.length) return null;
  return <section className="otd-card" aria-label="Ngày này các năm trước">
    <span className="memory-visit-kicker"><CalendarHeart size={14} aria-hidden="true" />Ngày này các năm trước · {Number(today.slice(8, 10))}/{Number(today.slice(5, 7))}</span>
    <ul>{list.slice(0, 5).map(e => <li key={e.id} data-round={e.round || undefined}>
      {e.kind === 'memory' ? <button type="button" onClick={() => onOpen(e.id)}><b>{e.round ? `Tròn ${e.yearsAgo} năm` : `${e.yearsAgo} năm trước`} · {e.year}</b><strong>{e.title}</strong>{e.text && <small>{e.text}</small>}</button>
        : <div><b>{e.yearsAgo} năm trước · nhật ký tối</b><strong>{e.title}</strong>{e.text && <small>{e.text}</small>}</div>}
    </li>)}</ul>
  </section>;
}

// ------------------------------------------------------------ Bản in dòng thời gian ký ức
export function MemoryPrintButton({ items, today, notify }: { items: readonly LifeItem[]; today: string; notify: (m: string) => void }) {
  const count = items.filter(i => i.kind === 'memory').length;
  if (!count) return null;
  return <button type="button" className="life-secondary commit-add" onClick={() => { try { downloadText(`dong-thoi-gian-ky-uc-${today}.html`, memoryTimelineHtml(items, memoryProfile(items).birthYear, today), HTML); notify('Đã tạo bản in. Mở tệp rồi chọn In hoặc Lưu thành PDF.'); } catch { notify('Chưa tạo được tệp trên trình duyệt này.'); } }}>
    <Printer size={17} aria-hidden="true" />Bản in dòng thời gian ({count} ký ức)
  </button>;
}

// ------------------------------------------------------------ Thẻ ảnh ký ức (chỉ khi lưu vào tài khoản, vì ảnh nằm trong tài khoản)
const CARD_W = 1080, CARD_H = 1350;
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number) {
  const words = text.split(/\s+/), lines: string[] = [];
  let line = '';
  for (const w of words) { const next = line ? `${line} ${w}` : w; if (ctx.measureText(next).width > width && line) { lines.push(line); line = w; } else line = next; }
  if (line) lines.push(line);
  if (lines.length > maxLines) { lines.length = maxLines; let last = lines[maxLines - 1]!; while (ctx.measureText(last + '…').width > width && last.includes(' ')) last = last.replace(/\s+\S*$/, ''); lines[maxLines - 1] = last + '…'; }
  return lines;
}
async function drawCard(memory: Memory, blob: Blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = () => reject(new Error('Ảnh không mở được.')); i.src = url; });
    const canvas = document.createElement('canvas'); canvas.width = CARD_W; canvas.height = CARD_H;
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Trình duyệt chưa vẽ được thẻ ảnh.');
    const scale = Math.max(CARD_W / img.naturalWidth, CARD_H / img.naturalHeight), dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
    ctx.drawImage(img, (CARD_W - dw) / 2, (CARD_H - dh) / 2, dw, dh);
    const shade = ctx.createLinearGradient(0, CARD_H * 0.45, 0, CARD_H); shade.addColorStop(0, 'rgba(12,10,20,0)'); shade.addColorStop(1, 'rgba(12,10,20,.86)');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, CARD_W, CARD_H);
    const font = (weight: number, size: number) => `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    const meta = [memoryWhen(memory), memory.place].filter(Boolean).join(' · ');
    ctx.font = font(800, 72);
    const lines = wrap(ctx, memory.title, CARD_W - 160, 3), first = CARD_H - 200 - (lines.length - 1) * 84;
    ctx.font = font(700, 28); ctx.fillStyle = '#d9c8ff'; ctx.fillText('KÝ ỨC', 80, first - 92);
    ctx.font = font(800, 72); ctx.fillStyle = '#ffffff'; lines.forEach((l, n) => ctx.fillText(l, 80, first + n * 84));
    ctx.font = font(500, 34); ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.fillText(wrap(ctx, meta, CARD_W - 160, 1)[0] ?? '', 80, CARD_H - 124);
    ctx.font = font(600, 24); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillText('Tôi Tự Lập', 80, CARD_H - 60);
    const out = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    if (!out) throw new Error('Chưa tạo được ảnh.');
    return out;
  } finally { URL.revokeObjectURL(url); }
}
export function MemoryPhotoCard({ memory, accountId }: { memory: Memory; accountId: string }) {
  const [index, setIndex] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState(''), [card, setCard] = useState<string | null>(null);
  useEffect(() => () => { if (card) URL.revokeObjectURL(card); }, [card]);
  if (!memory.photos.length) return null;
  const make = async (at: number) => {
    setBusy(true); setError('');
    try {
      const r = await fetch(photoUrl(memory.photos[at % memory.photos.length]!), { credentials: 'same-origin', headers: { 'X-TTL-Request': '1', 'X-TTL-Account': accountId } });
      if (!r.ok) throw new Error('Chưa tải được ảnh. Kiểm tra kết nối rồi thử lại.');
      const blob = await drawCard(memory, await r.blob());
      setCard(URL.createObjectURL(blob)); setIndex(at);
    } catch (e) { setError(e instanceof Error ? e.message : 'Chưa tạo được thẻ ảnh.'); }
    finally { setBusy(false); }
  };
  const slug = memory.title.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'ky-uc';
  return <div className="memory-photo-card">
    {/* eslint-disable-next-line @next/next/no-img-element -- ảnh vừa vẽ trên máy (blob), không qua bộ tối ưu ảnh */}
    {card ? <><img src={card} alt={`Thẻ ảnh ký ức ${memory.title}`} />
      <div className="life-actions"><a className="life-primary" href={card} download={`the-ky-uc-${slug}.jpg`}><Download size={16} aria-hidden="true" />Tải thẻ ảnh</a>{memory.photos.length > 1 && <button type="button" className="life-secondary" disabled={busy} onClick={() => void make(index + 1)}><RefreshCw size={16} aria-hidden="true" />Ảnh khác</button>}</div></>
      : <button type="button" className="life-secondary" disabled={busy} onClick={() => void make(0)}><ImageDown size={16} aria-hidden="true" />{busy ? 'Đang tạo thẻ…' : 'Tạo thẻ ảnh để giữ hoặc gửi'}</button>}
    {error && <p className="habits-error" role="alert">{error}</p>}
    <p className="life-caption">Thẻ được vẽ ngay trên máy từ ảnh trong tài khoản của bạn; app không gửi đi đâu.</p>
  </div>;
}

// ------------------------------------------------------------ Thống kê quyết định theo chủ đề
export function DecisionTopicStats({ items }: { items: readonly LifeItem[] }) {
  const s = useMemo(() => decisionTopicStats(items), [items]);
  if (s.total < 2) return null;
  const top = Math.max(...s.topics.map(t => t.count));
  return <div className="records-card decision-topics">
    <h3><Scale size={18} aria-hidden="true" />Quyết định theo chủ đề</h3>
    <ul className="topic-bars">{s.topics.map(t => <li key={t.key}><span>{t.label}</span><i aria-hidden="true"><b style={{ width: Math.round(t.count / top * 100) + '%' }} /></i><em>{t.count} · {t.reviewed ? `nhìn lại ${t.reviewed}` : 'chưa nhìn lại'}{t.average !== null ? ` · ${comma(t.average)}★` : ''}</em></li>)}</ul>
    <p className="life-caption">{s.best && s.weakest && s.best.key !== s.weakest.key ? `Bạn tự chấm cao nhất các quyết định về ${s.best.label.toLowerCase()} (${comma(s.best.average!)}/5), thấp nhất về ${s.weakest.label.toLowerCase()} (${comma(s.weakest.average!)}/5). Lần tới với chủ đề ${s.weakest.label.toLowerCase()}, thử đọc lại bài học cũ trước khi chọn.` : `${s.total} quyết định ở ${s.topicCount} chủ đề. Nhìn lại và tự chấm từ 2 quyết định mỗi chủ đề để thấy mình quyết khéo ở mảng nào.`}</p>
  </div>;
}

// ------------------------------------------------------------ Nhật ký năm để in (Nhìn lại năm)
export function YearJournalButton({ year, reflect, today, notify }: { year: string; reflect: readonly LifeItem[]; today: string; notify: (m: string) => void }) {
  const evening = useLifeSpace('evening'), mood = useLifeSpace('mood');
  if (!evening.ready || !mood.ready) return null;
  const written = evening.items.filter(i => i.kind === 'entry' && i.day?.startsWith(year + '-')).length + mood.items.filter(i => i.kind === 'entry' && i.day?.startsWith(year + '-')).length;
  return <div className="records-card year-journal">
    <h3><BookHeart size={18} aria-hidden="true" />Nhật ký năm {year} để in</h3>
    <p className="life-caption">Gom nhật ký tối, tâm trạng, ký ức, tổng kết tuần và quyết định của năm {year} thành một tệp theo từng tháng. Mở tệp rồi chọn In hoặc Lưu thành PDF để cất giữ.</p>
    <button type="button" className="life-secondary" disabled={!written && !reflect.some(i => i.kind === 'memory')} onClick={() => { try { downloadText(`nhat-ky-nam-${year}.html`, yearJournalHtml(year, { evening: evening.items, mood: mood.items, reflect }, today), HTML); notify(`Đã tạo nhật ký năm ${year}.`); } catch { notify('Chưa tạo được tệp trên trình duyệt này.'); } }}><Printer size={16} aria-hidden="true" />Tải bản in</button>
  </div>;
}
