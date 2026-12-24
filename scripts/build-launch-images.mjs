/* Ảnh mở app của iPhone (public/launch): đúng khung hình đầu của màn hình khởi động, để máy hiện ảnh rồi trang vẽ tiếp mà không thấy chỗ nối.
 * Màu đọc thẳng từ app/launch-screen.css, cỡ máy từ lib/launch-theme.ts. Đổi màu hoặc thêm máy thì chạy lại: node scripts/build-launch-images.mjs
 * Thêm --check để chỉ kiểm tra các ảnh đang có còn khớp hay không. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { crc32, deflateSync, inflateSync } from 'node:zlib';
import { LAUNCH_SCREENS } from '../lib/launch-theme.ts';

const css = await readFile(new URL('../app/launch-screen.css', import.meta.url), 'utf8');
const rule = start => css.slice(css.indexOf(start), css.indexOf('}', css.indexOf(start)));
const colour = (block, name) => { const hex = block.match(new RegExp(`--${name}:#([0-9a-f]{6})`))[1]; return [0, 2, 4].map(at => parseInt(hex.slice(at, at + 2), 16)); };
/** Trùng với lớp .is-top: quầng sáng tròn ở giữa, bán kính tính bằng điểm, ba mốc màu. */
const [, RADIUS, MIDDLE, EDGE] = css.match(/\.is-top \{[^}]*radial-gradient\(circle (\d+)px at 50% 50%,var\(--glow-1\),var\(--glow-2\) (\d+)%,var\(--launch-base\) (\d+)%\)/).map(Number);
const THEMES = { light: rule('.launch { --launch-base'), dark: rule('html:is([data-launch~=dark],[data-theme=dark]:not([data-launch])) .launch { --launch-base') };

/** Vị trí 0..1 trên dải màu của từng điểm ảnh, quy ra số thứ tự trong bảng màu. */
export function launchPixels(width, height, ratio, theme) {
  const stops = ['glow-1', 'glow-2', 'launch-base'].map(name => colour(THEMES[theme], name)), mix = (a, b, t) => a.map((value, i) => Math.round(value + (b[i] - value) * t));
  const palette = [], numbers = new Map(), wide = width * ratio, high = height * ratio, pixels = Buffer.alloc(wide * high), steps = 4096, table = new Uint8Array(steps + 1);
  for (let i = 0; i <= steps; i++) {
    const at = i / steps * EDGE / 100, half = MIDDLE / 100, tone = at < half ? mix(stops[0], stops[1], at / half) : mix(stops[1], stops[2], (at - half) / (EDGE / 100 - half)), key = tone.join();
    if (!numbers.has(key)) { numbers.set(key, palette.length); palette.push(tone); }
    table[i] = numbers.get(key);
  }
  for (let y = 0; y < Math.ceil(high / 2); y++) for (let x = 0; x < Math.ceil(wide / 2); x++) {
    const far = Math.hypot((x + .5) / ratio - width / 2, (y + .5) / ratio - height / 2) / (RADIUS * EDGE / 100), value = table[Math.min(steps, Math.round(far * steps))];
    for (const row of [y, high - 1 - y]) pixels[row * wide + x] = pixels[row * wide + wide - 1 - x] = value;
  }
  return { wide, high, palette, pixels };
}

const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), size = Buffer.alloc(4), sum = Buffer.alloc(4); size.writeUInt32BE(data.length); sum.writeUInt32BE(crc32(body)); return Buffer.concat([size, body, sum]); };
function png({ wide, high, palette, pixels }) {
  // Mỗi hàng chỉ ghi phần khác hàng trên, nên ảnh cỡ thật vẫn nhẹ.
  const rows = Buffer.alloc((wide + 1) * high);
  for (let y = 0; y < high; y++) { rows[y * (wide + 1)] = 2; for (let x = 0; x < wide; x++) rows[y * (wide + 1) + 1 + x] = pixels[y * wide + x] - (y ? pixels[(y - 1) * wide + x] : 0); }
  const head = Buffer.alloc(13); head.writeUInt32BE(wide, 0); head.writeUInt32BE(high, 4); head.set([8, 3, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Buffer.from(palette.flat())), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
/** Đọc lại ảnh do chính tệp này ghi ra. */
export function readPng(file) {
  const parts = {}; for (let at = 8; at < file.length;) { const size = file.readUInt32BE(at), type = file.toString('latin1', at + 4, at + 8); (parts[type] ||= []).push(file.subarray(at + 8, at + 8 + size)); at += 12 + size; }
  const wide = parts.IHDR[0].readUInt32BE(0), high = parts.IHDR[0].readUInt32BE(4), rows = inflateSync(Buffer.concat(parts.IDAT)), pixels = Buffer.alloc(wide * high);
  for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) pixels[y * wide + x] = rows[y * (wide + 1) + 1 + x] + (y ? pixels[(y - 1) * wide + x] : 0);
  return { wide, high, palette: Array.from({ length: parts.PLTE[0].length / 3 }, (_, i) => [...parts.PLTE[0].subarray(i * 3, i * 3 + 3)]), pixels };
}

if (import.meta.main) {
  const folder = new URL('../public/launch/', import.meta.url), checking = process.argv.includes('--check'); let total = 0;
  await mkdir(folder, { recursive: true });
  for (const theme of ['light', 'dark']) for (const [width, height, ratio] of LAUNCH_SCREENS) {
    const image = launchPixels(width, height, ratio, theme), name = `${theme}-${image.wide}x${image.high}.png`;
    if (checking) { const saved = readPng(await readFile(new URL(name, folder))); if (!saved.pixels.equals(image.pixels) || String(saved.palette) !== String(image.palette)) { console.error(`${name} chưa khớp, hãy chạy lại scripts/build-launch-images.mjs`); process.exit(1); } } else { const file = png(image); total += file.length; await writeFile(new URL(name, folder), file); }
  }
  console.log(checking ? 'Ảnh mở app còn khớp.' : `Đã ghi ${LAUNCH_SCREENS.length * 2} ảnh, ${Math.round(total / 1024)} KB.`);
}
