// Ảnh hiện ra khi gửi link, biểu tượng khi thêm app ra màn hình iPhone và biểu tượng trên thẻ trình duyệt: có tệp, đúng cỡ, cả hai bản cùng dùng.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const at = path => new URL('../' + path, import.meta.url), read = path => readFileSync(at(path), 'utf8');
const layout = read('app/layout.tsx'), guest = read('web-pages/index.html');
/** Rộng, cao của ảnh JPEG: đọc khung SOF. */
function jpegSize(file) { for (let i = 2; i < file.length;) { const mark = file[i + 1]; if (mark >= 0xc0 && mark <= 0xc3) return [file.readUInt16BE(i + 7), file.readUInt16BE(i + 5)]; i += 2 + file.readUInt16BE(i + 2); } return []; }

test('ảnh gửi link: 1200×630, nhẹ, hai bản cùng một phiên bản', () => {
  const file = readFileSync(at('public/og.jpg')); assert.deepEqual(jpegSize(file), [1200, 630]); assert.ok(file.length < 160_000, `${file.length} byte`);
  const versions = [...layout.matchAll(/"\/og\.jpg\?v=(\d+)"/g)].map(match => match[1]); assert.equal(versions.length, 2); assert.equal(new Set(versions).size, 1);
  assert.ok(guest.includes(`/toitulap/og.jpg?v=${versions[0]}"`)); assert.match(layout, /width: 1200, height: 630/); assert.doesNotMatch(layout + guest, /og\.jpg"/, 'phải kèm số phiên bản để Zalo và Messenger lấy ảnh mới');
});

test('biểu tượng iPhone: PNG 180×180 kín nền, khai báo ở app chính và bản khách, không trỏ vào tệp không có', () => {
  const file = readFileSync(at('public/apple-touch-icon.png')); assert.equal(file.toString('latin1', 1, 4), 'PNG'); assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20)], [180, 180]);
  // Kiểu màu 2 là RGB không trong suốt: iPhone tô đen phần trong suốt của biểu tượng.
  assert.equal(file[25], 2); assert.ok(file.length < 60_000);
  assert.match(layout, /apple: \[\{ url: "\/apple-touch-icon\.png", sizes: "180x180", type: "image\/png" \}\]/); assert.match(guest, /<link rel="apple-touch-icon" sizes="180x180" href="%BASE_URL%apple-touch-icon\.png" \/>/);
  for (const [, path] of guest.matchAll(/(?:href)="%BASE_URL%([^"]+)"/g)) assert.ok(existsSync(at('public/' + path)), path);
});

test('biểu tượng thẻ trình duyệt: Cò Vàng cỡ 32 và 96, góc bo trong suốt, không còn hình ô vuông xanh', () => {
  for (const size of [32, 96]) {
    const file = readFileSync(at(`public/favicon-${size}.png`)); assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20), file[25]], [size, size, 6]); assert.ok(file.length < 24_000);
    assert.ok(layout.includes(`{ url: "/favicon-${size}.png", sizes: "${size}x${size}", type: "image/png" }`)); assert.ok(guest.includes(`<link rel="icon" type="image/png" sizes="${size}x${size}" href="%BASE_URL%favicon-${size}.png" />`));
  }
  assert.match(layout, /shortcut: "\/favicon-32\.png"/); assert.doesNotMatch(layout + guest, /favicon\.svg/); assert.equal(existsSync(at('public/favicon.svg')), false);
});
