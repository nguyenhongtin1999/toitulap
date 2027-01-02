// Tấm quy ước của nhà, vẽ ngay trên máy thành một ảnh để gửi vào nhóm chat hoặc in ra dán ở bếp. Ảnh chỉ rời máy khi người dùng tự bấm gửi.
import { ruleLine, ruleLook, homeArt } from './shared-home-look.ts';
import type { RuleView } from './shared-home.ts';

const W = 1080, PAD = 84, FONT = 'Geist', INK = '#121214', GROUND = '#FFD54F';
type Ctx = CanvasRenderingContext2D;
const font = (ctx: Ctx, weight: number, size: number) => { ctx.font = `${weight} ${size}px ${FONT}, system-ui, sans-serif`; if ('letterSpacing' in ctx) (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${(-size * .035).toFixed(2)}px`; };
/** Ngắt dòng theo bề ngang; chữ nối bằng khoảng trắng không ngắt thì đi liền nhau. */
function wrap(ctx: Ctx, text: string, width: number) {
  const lines: string[] = []; let line = '';
  for (const word of text.split(' ')) { const next = line ? `${line} ${word}` : word; if (line && ctx.measureText(next).width > width) { lines.push(line); line = word; } else line = next; }
  if (line) lines.push(line);
  return lines;
}
/** Chia đều các dòng, để dòng cuối không còn một chữ lẻ. */
function even(ctx: Ctx, text: string, width: number) {
  let best = wrap(ctx, text, width);
  for (let narrow = width - 20; narrow > width / 2; narrow -= 20) { const next = wrap(ctx, text, narrow); if (next.length > best.length) break; best = next; }
  return best;
}
/** Vẽ cả tấm, cao bao nhiêu tuỳ số điều. */
export async function drawHouseCard(rules: readonly RuleView[], people: readonly string[]): Promise<File> {
  const agreed = rules.filter(rule => rule.agreed), rows = agreed.map(ruleLine), names = people.join(', '), said = [...rows, names, 'Nhà mình chốt', 'Tôi Tự Lập'].join(' ');
  // Chữ và hình phải tải xong rồi mới vẽ, không thì canvas dùng phông của máy.
  const [pictures] = await Promise.all([
    Promise.all(agreed.map(async rule => { const image = new Image(); image.src = homeArt(ruleLook(rule).art).small; return image.decode().then(() => image, () => null); })),
    ...[640, 680, 840].map(weight => document.fonts?.load(`${weight} 60px ${FONT}`, said).catch(() => [])),
  ]);
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  const ICON = 112, TEXT = 46, STEP = TEXT * 1.3, left = PAD + ICON + 34, room = W - left - PAD;
  font(ctx, 640, TEXT); const wrapped = rows.map(row => even(ctx, row, room)), heights = wrapped.map(lines => Math.max(ICON, lines.length * STEP) + 30);
  font(ctx, 640, 36); const crowd = wrap(ctx, names, W - PAD * 2 - 260), top = 300, foot = 90 + crowd.length * 48;
  [canvas.width, canvas.height] = [W, Math.max(1080, Math.round(top + heights.reduce((sum, h) => sum + h, 0) + foot + 60))];
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, W, canvas.height); ctx.fillStyle = INK; ctx.textBaseline = 'alphabetic';
  font(ctx, 840, 118); ctx.fillText('Nhà mình chốt', PAD - 4, 200);
  let y = top;
  wrapped.forEach((lines, i) => {
    const height = heights[i]! - 30, picture = pictures[i];
    if (picture) ctx.drawImage(picture, PAD - 6, y + (height - ICON) / 2, ICON, ICON);
    font(ctx, 640, TEXT); ctx.fillStyle = INK; lines.forEach((line, at) => ctx.fillText(line, left, y + (height - lines.length * STEP) / 2 + STEP * at + TEXT * .98));
    y += heights[i]!;
  });
  const end = canvas.height - 84;
  font(ctx, 640, 36); ctx.fillStyle = 'rgba(18,18,20,.74)'; crowd.forEach((line, at) => ctx.fillText(line, PAD, end - (crowd.length - 1 - at) * 48));
  ctx.textAlign = 'right'; font(ctx, 680, 36); ctx.fillText('Tôi Tự Lập', W - PAD, end);
  const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg', .92));
  if (!blob) throw new Error('canvas');
  return new File([blob], 'quy-uoc-nha-minh.jpg', { type: 'image/jpeg' });
}
