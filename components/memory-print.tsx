'use client';
// Những thứ mang ra khỏi trang Ký ức: thẻ ký ức thành một tấm ảnh để giữ hoặc gửi, bản in dòng thời gian, nhật ký năm để in.
// Tất cả làm ngay trên máy, không gửi đi đâu.
import { useEffect, useState } from 'react';
import { Download, RefreshCw, Share2 } from 'lucide-react';
import { Close, Panel, type Desk } from './memory-parts';
import type { LifeItem, Memory } from '../lib/life-spaces';
import { memoryProfile, tagOf } from '../lib/memories';
import { SCENE_FOCUS, TAG_LOOK, TONE_HEX, sceneOf, sceneSrc, wholeSentences } from '../lib/memory-look';
import { memoryTimelineHtml, yearJournalHtml } from '../lib/print-books';
import { photoUrl } from '../lib/reflect';
import { downloadText } from '../lib/text-download.mjs';
import { memoryCardText } from '../lib/tidy-more';

const HTML = 'text/html;charset=utf-8';
const save = (name: string, make: () => string, done: string, notify: Desk['notify']) => { try { downloadText(name, make(), HTML); notify(done); } catch { notify('Chưa tạo được tệp trên trình duyệt này.'); } };
/** Bản in dòng thời gian ký ức. */
export const printTimeline = ({ items, today, notify }: Pick<Desk, 'items' | 'today' | 'notify'>) => save(`dong-thoi-gian-ky-uc-${today}.html`, () => memoryTimelineHtml(items, memoryProfile(items).birthYear, today), 'Đã tạo bản in. Mở tệp rồi chọn In hoặc Lưu thành PDF.', notify);
/** Nhật ký cả năm để in: nhật ký tối, tâm trạng, giấc mơ, ký ức, tổng kết tuần và quyết định, xếp theo từng tháng. */
export const printYear = (year: string, books: { evening: readonly LifeItem[]; mood: readonly LifeItem[]; reflect: readonly LifeItem[]; health: readonly LifeItem[] }, today: string, notify: Desk['notify']) => save(`nhat-ky-nam-${year}.html`, () => yearJournalHtml(year, books, today), `Đã tạo nhật ký năm ${year}. Mở tệp rồi chọn In hoặc Lưu thành PDF.`, notify);

// ------------------------------------------------------------ Thẻ ký ức
const W = 1080, H = 1350, PAD = 76;
const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => reject(new Error('Ảnh không mở được.')); image.src = src; });
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, most: number) {
  const lines: string[] = []; let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) { const next = line ? `${line} ${word}` : word; if (line && ctx.measureText(next).width > width) { lines.push(line); line = word; } else line = next; }
  if (line) lines.push(line);
  if (lines.length > most) { let last = lines[most - 1]!; while (ctx.measureText(last + '…').width > width && last.includes(' ')) last = last.replace(/\s+\S*$/, ''); lines.length = most; lines[most - 1] = last.replace(/[\s,.;:]+$/, '') + '…'; }
  return lines;
}
/** Ảnh ở trên nhoà dần vào màu của chủ đề, chữ đen ở dưới; chữ dài thì phần ảnh tự thấp lại. */
async function drawCard(id: string, memory: Memory, birthYear: number | null, photo: Blob | null) {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Trình duyệt chưa vẽ được thẻ.');
  canvas.width = W; canvas.height = H;
  const tag = tagOf(memory), scene = sceneOf(tag, id, memory.title), tone = TONE_HEX[TAG_LOOK[tag].tone], words = memoryCardText(memory, birthYear), story = wholeSentences(words.excerpt, 170);
  const family = getComputedStyle(document.querySelector('.iphone-shell') ?? document.body).fontFamily;
  const type = (weight: number, size: number, tight = -.02) => { ctx.font = `${weight} ${size}px ${family}`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(size * tight * 10) / 10}px`; };
  const sample = `${words.band} ${words.title} ${story} ${words.footer}`;
  await Promise.all([830, 680, 520].map(weight => document.fonts?.load(`${weight} 48px ${family}`, sample).catch(() => null)));
  const url = photo ? URL.createObjectURL(photo) : '';
  const image = await loadImage(url || sceneSrc(scene)).finally(() => { if (url) URL.revokeObjectURL(url); });

  type(830, 90, -.045); const title = wrap(ctx, words.title, W - PAD * 2, 3);
  type(520, 43); const body = wrap(ctx, story, W - PAD * 2, 5);
  const text = 40 + 20 + title.length * 97 + (body.length ? 14 + body.length * 61 : 0) + 92 + 56, top = H - text, shown = Math.round(Math.min(H * .76, Math.max(H * .5, top + 130)));
  ctx.fillStyle = tone; ctx.fillRect(0, 0, W, H);
  const scale = Math.max(W / image.naturalWidth, shown / image.naturalHeight), width = image.naturalWidth * scale, height = image.naturalHeight * scale;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, shown); ctx.clip(); ctx.drawImage(image, (W - width) / 2, (shown - height) * (photo ? .5 : SCENE_FOCUS[scene] / 100), width, height); ctx.restore();
  const fade = ctx.createLinearGradient(0, shown - 330, 0, shown); fade.addColorStop(0, `${tone}00`); fade.addColorStop(.86, tone); ctx.fillStyle = fade; ctx.fillRect(0, shown - 330, W, 331);

  ctx.textBaseline = 'alphabetic'; let y = top + 34;
  const line = (value: string, colour: string) => { ctx.fillStyle = colour; ctx.fillText(value, PAD, y, W - PAD * 2); };
  // Chủ đề “Khác” không nói thêm gì nên bỏ khỏi dòng ngày tháng.
  type(680, 39); line(words.band.split(' · ').filter(part => part !== TAG_LOOK.other.name).join(', '), 'rgb(18 18 20 / .78)'); y += 20;
  type(830, 90, -.045); for (const part of title) { y += 97; line(part, '#121214'); } y += 14;
  type(520, 43); for (const part of body) { y += 61; line(part, 'rgb(18 18 20 / .86)'); }
  y = H - 62; type(780, 36); line('Tôi Tự Lập', '#121214');
  if (words.footer) { const brand = ctx.measureText('Tôi Tự Lập').width; type(600, 34); const [who] = wrap(ctx, words.footer.split(' · ').join(', '), W - PAD * 2 - brand - 60, 1); ctx.textAlign = 'right'; ctx.fillStyle = 'rgb(18 18 20 / .74)'; ctx.fillText(who ?? '', W - PAD, y); ctx.textAlign = 'left'; }
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', .92));
  if (!blob) throw new Error('Chưa tạo được ảnh.');
  return blob;
}
const slug = (title: string) => title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'ky-uc';

export function CardPanel({ id, start, desk }: { id: string; start: number; desk: Desk }) {
  const memory = desk.items.find(i => i.id === id && i.kind === 'memory')?.data as unknown as Memory | undefined, { canPhoto, accountId, birthYear } = desk, photos = memory && canPhoto ? memory.photos : [];
  const [at, setAt] = useState(start), [card, setCard] = useState<{ url: string; file: File } | null>(null), [note, setNote] = useState(''), shown = photos.length ? photos[at % photos.length] : undefined;
  useEffect(() => {
    if (!memory) return;
    let alive = true;
    void (async () => {
      try {
        let photo: Blob | null = null, said = '';
        if (shown) {
          // Lỗi tải ảnh thì vẫn vẽ thẻ với cảnh 3D của chủ đề.
          const reply = await fetch(photoUrl(shown), { credentials: 'same-origin', headers: { 'X-TTL-Request': '1', 'X-TTL-Account': accountId } }).catch(() => null);
          if (reply?.ok) photo = await reply.blob(); else said = 'Chưa tải được ảnh của bạn nên thẻ dùng hình theo chủ đề.';
        }
        const blob = await drawCard(id, memory, birthYear, photo);
        if (alive) { setCard({ url: URL.createObjectURL(blob), file: new File([blob], `the-ky-uc-${slug(memory.title)}.jpg`, { type: 'image/jpeg' }) }); setNote(said); }
      } catch (e) { if (alive) setNote(e instanceof Error ? e.message : 'Chưa tạo được thẻ.'); }
    })();
    return () => { alive = false; };
  }, [id, memory, shown, accountId, birthYear]);
  useEffect(() => () => { if (card) URL.revokeObjectURL(card.url); }, [card]);
  if (!memory) return null;
  const canShare = !!card && !!navigator.canShare?.({ files: [card.file] });
  const share = () => { if (card) void navigator.share({ files: [card.file], title: memory.title }).catch(() => { /* Người dùng đóng bảng chia sẻ. */ }); };
  return <Panel title="Thẻ ký ức" onClose={desk.back} footer={card ? <>{canShare ? <><a className="tq-soft" href={card.url} download={card.file.name}><Download size={18} strokeWidth={2.4} aria-hidden="true" />Tải về</a><button type="button" className="tq-main" onClick={share}><Share2 size={18} strokeWidth={2.4} aria-hidden="true" />Gửi thẻ</button></> : <><Close onClick={desk.back} /><a className="tq-main" href={card.url} download={card.file.name}><Download size={18} strokeWidth={2.4} aria-hidden="true" />Tải thẻ</a></>}</> : <Close onClick={desk.back} />}>
    {/* eslint-disable-next-line @next/next/no-img-element -- ảnh vừa vẽ trên máy, không qua bộ tối ưu ảnh */}
    <figure className="hk-card" data-tone={TAG_LOOK[tagOf(memory)].tone}>{card ? <img src={card.url} alt={`Thẻ ký ức ${memory.title}`} /> : <figcaption role="status">{note || 'Đang vẽ thẻ'}</figcaption>}</figure>
    {photos.length > 1 && <button type="button" className="tq-soft tq-full" onClick={() => setAt(at + 1)}><RefreshCw size={18} strokeWidth={2.4} aria-hidden="true" />Dùng ảnh khác</button>}
    {card && note && <p className="tq-note" role="status">{note}</p>}
    <p className="tq-note">Thẻ được vẽ ngay trên máy của bạn, app không gửi đi đâu.</p>
  </Panel>;
}
