// Thẻ chìa khoá ở trang Đăng nhập: chuyển động rơi, đung đưa, kéo, xoay (thuần toán), hình khối, phần in tên và bộ vẽ.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createKeyTag3D } from '../lib/key-tag-3d.mjs';
import { FALL_TIME, createKeyTagMotion } from '../lib/key-tag-motion.mjs';
import { PERSON } from '../lib/key-tag-person.mjs';
import { BLADE, BRIGHT, FACE, FACE_WIDTH, HALF_HEIGHT, HALF_WIDTH, PLATE, REAR, buildKeyTag, paintBack, paintFace } from '../lib/key-tag-shape.mjs';

/** Chạy tới khi đứng yên. Trả về thời gian và mọi vị trí đã qua. */
function settle(motion, { fps = 60, most = 30 } = {}) { const path = []; let time = 0, more = true; while (more && time < most) { more = motion.step(1 / fps); time += 1 / fps; path.push(motion.pose()); } assert.equal(more, false, 'thẻ phải dừng hẳn'); return { time, path }; }
const crossings = values => values.reduce((count, value, i) => i && Math.sign(value) !== Math.sign(values[i - 1]) && value ? count + 1 : count, 0);
const REST = { drop: 0, swing: 0, tag: 0, key: 0, pitch: 0, yaw: 0, keyYaw: 0 };
const pull = (motion, dx, dy, time) => { motion.grab(); const count = Math.round(time * 60); for (let i = 1; i <= count; i++) { motion.drag(dx * i / count, dy * i / count); motion.step(1 / 60); } };

test('mở trang: thẻ rơi đúng nửa giây từ trên mép màn hình, nảy khẽ, đung đưa hai bên rồi dừng đúng chỗ', () => {
  const motion = createKeyTagMotion(); assert.equal(motion.step(1), false, 'chưa rơi thì đứng yên'); motion.drop(); assert.ok(motion.pose().drop < -300 && motion.awake);
  const { time, path } = settle(motion), landing = path.findIndex(pose => pose.drop >= 0) / 60;
  assert.ok(Math.abs(landing - FALL_TIME) < .035, `chạm dây sau ${landing.toFixed(2)} giây`); assert.ok(time > 3 && time < 11, `đứng yên sau ${time.toFixed(1)} giây`);
  assert.ok(Math.max(...path.map(pose => pose.drop)) < 30, 'dây không giãn quá'); assert.ok(crossings(path.slice(20).map(pose => pose.drop)) >= 2, 'có nảy');
  const swing = path.map(pose => pose.swing); assert.ok(crossings(swing) >= 4, 'lắc qua lắc lại'); assert.ok(Math.max(...swing) > .1 && Math.max(...swing.map(Math.abs)) < .4, 'lắc vừa phải');
  assert.deepEqual(motion.pose(), REST); assert.equal(motion.awake, false); assert.equal(motion.step(1 / 60), false);
  // Điện thoại thường: thẻ bắt đầu sát mép màn hình (khoảng -213). Có tai thỏ thì xa hơn (khoảng -276). Rơi vẫn đúng nửa giây, tốc độ đều tay chứ không lao xuống.
  assert.equal(FALL_TIME, .5);
  for (const from of [-120, -213, -276]) {
    motion.drop(from); assert.equal(motion.pose().drop, from); let time = 0, before = from, fastest = 0; while (motion.pose().drop < 0) { motion.step(1 / 240); time += 1 / 240; fastest = Math.max(fastest, (motion.pose().drop - before) * 240); before = motion.pose().drop; }
    assert.ok(Math.abs(time - .5) < .01, `từ ${from}: ${time.toFixed(3)} giây`); assert.ok(fastest < 1.3 * -from / .5, `từ ${from}: nhanh nhất ${fastest.toFixed(0)}`); assert.ok(Math.max(...settle(motion).path.map(pose => pose.drop)) < 26, 'dây chỉ giãn nhẹ'); assert.deepEqual(motion.pose(), REST);
  }
});

test('kéo thì thẻ đi theo tay trong giới hạn; vuốt mạnh thì quay nhiều vòng rồi luôn trở về mặt trước', () => {
  const motion = createKeyTagMotion(); pull(motion, -120, 0, .5); let pose = motion.pose(); assert.ok(pose.swing < -.25 && pose.yaw < -1, JSON.stringify(pose)); assert.ok(motion.held); motion.release(); assert.equal(motion.held, false); settle(motion); assert.deepEqual(motion.pose(), REST);
  motion.grab(); for (let i = 0; i < 120; i++) { motion.drag(-4000, 4000); motion.step(1 / 60); } pose = motion.pose(); assert.ok(Math.abs(pose.swing) <= .63 && pose.drop <= 31 && Math.abs(pose.pitch) <= .43, 'kéo quá xa vẫn có giới hạn'); motion.release(); settle(motion); assert.deepEqual(motion.pose(), REST);
  pull(motion, 170, 0, .1); motion.release(); const { path } = settle(motion); assert.ok(Math.max(...path.map(item => Math.abs(item.yaw))) > Math.PI * 2, 'vuốt mạnh quay được hơn một vòng'); assert.ok(Math.max(...path.map(item => item.swing)) < .45, 'lắc sang phải không khuất khỏi màn hình');
  pull(motion, -220, 0, .12); motion.release(); assert.ok(Math.max(...settle(motion).path.map(item => Math.abs(item.swing))) < .75, 'vuốt mạnh mấy cũng không hất thẻ lên quá cao'); assert.deepEqual(motion.pose(), REST);
  motion.poke(1); motion.step(.15); assert.ok(motion.pose().swing > .05); settle(motion); motion.drag(50, 50); assert.equal(motion.awake, false, 'chưa cầm thì kéo không có tác dụng');
});

test('đang rơi vẫn bắt được thẻ; máy chậm, máy nhanh hay tạm dừng lâu đều không làm thẻ văng đi', () => {
  const motion = createKeyTagMotion(); motion.drop(); for (let i = 0; i < 18; i++) motion.step(1 / 60); motion.grab(); for (let i = 0; i < 30; i++) motion.step(1 / 60); assert.ok(Math.abs(motion.pose().drop) < 25, 'giữ tay thì thẻ ở lại chỗ cầm'); motion.release(); settle(motion);
  const after = fps => { const item = createKeyTagMotion(); item.drop(); for (let i = 0; i < fps; i++) item.step(1 / fps); return item.pose(); }, slow = after(30), fast = after(120); for (const part of ['swing', 'yaw', 'pitch']) assert.ok(Math.abs(slow[part] - fast[part]) < .06, part);
  motion.drop(); motion.step(60); motion.step(-5); assert.ok(Object.values(motion.pose()).every(value => Number.isFinite(value) && Math.abs(value) < 400));
});

test('Giảm chuyển động: thẻ không tự rơi hay đung đưa, kéo vẫn theo tay, thả ra về thẳng chỗ cũ', () => {
  const motion = createKeyTagMotion({ calm: true }); motion.drop(); assert.deepEqual(motion.pose(), REST); motion.poke(1); assert.equal(motion.awake, false);
  pull(motion, -120, 40, .5); const pose = motion.pose(); assert.ok(pose.swing < -.25 && pose.yaw < -1 && pose.drop > 5); motion.release(); const { time, path } = settle(motion);
  assert.ok(time < 2, `về chỗ sau ${time.toFixed(1)} giây`); for (const part of ['swing', 'drop', 'pitch']) assert.ok(crossings(path.map(item => Math.abs(item[part]) < .004 ? 0 : item[part])) === 0, part + ' không lắc qua lại'); assert.deepEqual(motion.pose(), REST);
});

/** Bút vẽ giả: ghi lại chữ, màu và nét được vẽ lên mặt thẻ. */
function pen() {
  const words = [], pictures = [], colours = [], arcs = []; let font = '';
  const context = new Proxy({ measureText: value => ({ width: value.length * parseFloat(font.match(/([\d.]+)px/)[1]) * .56 }), fillText: (value, x, y) => words.push({ value, font, x, y }), drawImage: (...args) => pictures.push(args), arc: (...args) => arcs.push(args), createLinearGradient: () => ({ addColorStop() {} }) }, { get: (target, name) => name === 'font' ? font : name in target ? target[name] : () => {}, set: (target, name, value) => { if (name === 'font') font = value; if (name === 'fillStyle' && typeof value === 'string') colours.push(value); return true; }, has: () => false });
  return { context, words, pictures, colours, arcs };
}
test('mặt thẻ là hình in phẳng: mặt cười vừa khít ô tròn viền trắng, tên ở dưới; tên dài tự nhỏ lại rồi mới rút gọn', () => {
  const print = name => { const { context, words } = pen(); paintFace(context, { name, family: 'Geist' }); assert.equal(words.length, 1); return { ...words[0], size: parseFloat(words[0].font.match(/([\d.]+)px/)[1]) * 106 / FACE_WIDTH }; };
  const brand = print('Minh An'), long = print('Phương Thảo'), huge = print('Alexandrina Montgomery');
  assert.equal(brand.value, 'Minh An'); assert.match(brand.font, /^740 [\d.]+px Geist$/); assert.ok(Math.abs(brand.size - 17.6) < .01); assert.ok(Math.abs(brand.x - FACE_WIDTH / 2) < .01);
  assert.equal(long.value, 'Phương Thảo'); assert.ok(long.size < brand.size && long.size > 12.39); assert.match(huge.value, /^Alexand\S*…$/); assert.ok(huge.size > 12.39);
  // Viền trắng và nền kem của ô tròn luôn có; hình chỉ in khi đã mở xong, tâm và bề rộng trùng với ô tròn.
  const person = {}, face = pen(), early = pen(); paintFace(early.context, { name: 'Thành viên', family: 'Geist', person: null }); assert.equal(early.pictures.length, 0); paintFace(face.context, { name: 'Thành viên', family: 'Geist', person });
  for (const { colours } of [face, early]) assert.ok(colours.includes('#fffdf4') && colours.includes('#ffeca0')); assert.equal(face.pictures.length, 1);
  const [image, x, y, w, h] = face.pictures[0], disc = face.arcs.at(-1); assert.equal(image, person); for (const [value, wanted] of [[x + w / 2, disc[0]], [y + h / 2, disc[1]], [w, disc[2] * 2], [h, disc[2] * 2]]) assert.ok(Math.abs(value - wanted) < .01, `${value} khác ${wanted}`);
  const { context, words } = pen(); paintBack(context, { family: 'Geist' }); assert.deepEqual(words.map(word => word.value), ['Không gian', 'của riêng bạn']);
});

test('hình mặt cười nằm sẵn trong mã, nhẹ và đủ nét cho mặt thẻ', () => {
  const [kind, body] = PERSON.split(','), data = Buffer.from(body, 'base64'); assert.equal(kind, 'data:image/webp;base64'); assert.equal(data.toString('latin1', 0, 4) + data.toString('latin1', 8, 16), 'RIFFWEBPVP8 ');
  const side = [26, 28].map(at => data.readUInt16LE(at) & 0x3fff); assert.equal(side[0], side[1], 'ảnh vuông'); assert.ok(side[0] >= FACE_WIDTH * 72 / 106 - 1, `${side[0]} điểm ảnh`); assert.ok(data.length < 8 * 1024, `${(data.length / 1024).toFixed(1)} KB`);
});

test('hình khối: cả bộ là một lưới gọn, pháp tuyến đúng chiều, mặt thẻ phẳng và láng, chìa nằm sau thẻ', () => {
  const { data, index } = buildKeyTag(), count = data.length / 7; assert.equal(buildKeyTag().data, data, 'dựng một lần rồi dùng lại'); assert.ok(Number.isInteger(count) && count < 65536);
  assert.ok(index.length / 3 < 18000, `${index.length / 3} tam giác`); assert.ok(index.every(at => at < count)); assert.ok(data.every(Number.isFinite));
  const codes = new Set(); for (let at = 0; at < data.length; at += 7) { const code = data[at + 6]; codes.add(code); assert.ok(code % 8 < 7 && code < 32); const length = Math.hypot(data[at + 3], data[at + 4], data[at + 5]); assert.ok(length > .99 && length < 1.01 || length === 0, 'pháp tuyến dài một đơn vị'); }
  assert.equal(new Set([...codes].map(code => code >> 3)).size, 4, 'dây, khoen, thẻ, chìa lắc riêng');
  // Mỗi tam giác quay cùng phía với pháp tuyến của nó, nên máy bỏ đúng những mặt khuất.
  let wrong = 0; for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => index[i + k] * 7), u = [0, 1, 2].map(k => data[b + k] - data[a + k]), v = [0, 1, 2].map(k => data[c + k] - data[a + k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if ([0, 1, 2].reduce((sum, k) => sum + n[k] * (data[a + 3 + k] + data[b + 3 + k] + data[c + 3 + k]), 0) < 0) wrong++; }
  assert.ok(wrong / (index.length / 3) < .002, wrong + ' tam giác ngược');
  const points = code => { const list = []; for (let at = 0; at < data.length; at += 7) if (data[at + 6] === code) list.push([...data.subarray(at, at + 6)]); return list; };
  const face = points(PLATE * 8 + FACE), inner = face.filter(([x, y]) => Math.abs(x) < 38 && Math.abs(y) < 56); assert.ok(inner.length > 200);
  assert.ok(Math.max(...inner.map(p => p[2])) - Math.min(...inner.map(p => p[2])) < 2.4, 'mặt thẻ chỉ phồng rất nhẹ'); assert.ok(inner.every(p => p[5] > .97), 'không có gì nổi hay lõm trên mặt thẻ');
  assert.ok(face.every(([x, y]) => Math.abs(x) < HALF_WIDTH && Math.abs(y) < HALF_HEIGHT)); assert.ok(points(PLATE * 8 + REAR).every(p => p[2] < -4.5 && p[5] < -.97)); assert.ok(points(PLATE * 8 + BRIGHT).length && [...codes].some(code => code >> 3 === BLADE));
});

test('bộ vẽ: không cần thư viện 3D, mỗi khung hình chỉ năm lệnh vẽ, in lại tên không dựng lại gì, đóng thì dọn sạch', () => {
  const source = ['key-tag-3d', 'key-tag-shape', 'key-tag-motion'].map(name => readFileSync(new URL(`../lib/${name}.mjs`, import.meta.url), 'utf8')); for (const code of source) for (const [, from] of code.matchAll(/^import [^'\n]*'([^']+)'/gm)) assert.match(from, /^\.\/key-tag-(?:motion|shape)\.mjs$/);
  assert.ok(source.join('').length < 44000, `${source.join('').length} ký tự`);
  const calls = {}, made = [], gone = [], sent = {}, fake = new Proxy({}, { get: (_, name) => /^[A-Z]/.test(name) ? name : (...args) => { calls[name] = (calls[name] || 0) + 1; if (/^uniform/.test(name)) sent[args[0]] = args; if (/^create/.test(name)) { const item = { name }; if (name !== 'createShader') made.push(item); return item; } if (/^delete/.test(name) && name !== 'deleteShader') gone.push(args[0]); if (name === 'getProgramParameter') return true; if (name === 'getUniformLocation') return args[1]; if (name === 'getExtension') return null; } });
  const previous = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => pen().context }) };
  try {
    const canvas = { width: 0, height: 0 }, drawing = createKeyTag3D(canvas, fake, { family: 'Geist' }), pose = createKeyTagMotion().pose(); drawing.draw(pose); assert.equal(calls.drawElements, undefined, 'chưa biết cỡ thì chưa vẽ');
    drawing.resize({ w: 414, h: 330, x: 325, y: 50, ratio: 3, sheet: { x: 0, y: 274, w: 414, r: 28 }, tab: { x: 207, y: 218, w: 207, r: 28 } }); assert.deepEqual([canvas.width, canvas.height], [1242, 990]); drawing.draw(pose); assert.deepEqual([calls.drawElements, calls.drawArrays], [2, 3]);
    assert.equal(sent.panel[1].length, 96); assert.equal(sent.tint[1].length, 21); assert.equal(sent.rough[1].length, 7); assert.equal(sent.body[2].length, 64); assert.ok(Object.values(sent).every(args => args.slice(1).flat().every(value => typeof value === 'boolean' || typeof value !== 'number' || Number.isFinite(value))));
    assert.deepEqual([sent.sheet.slice(1), sent.tab.slice(1)], [[0, 274, 414, 28], [207, 218, 207, 28]], 'bóng dừng ở mép tấm trắng và mép thẻ đang chọn');
    // Bóng nâu vàng trên nền vàng; giao diện tối gửi màu đen đậm hơn. Đổi màu không làm ô vẽ dựng lại gì.
    assert.deepEqual(sent.shadow.slice(1), [.66, .42, .06, .3]); const painted = calls.texImage2D; drawing.resize({ w: 414, h: 330, x: 325, y: 50, ratio: 3, shadow: [0, 0, 0, .57] }); drawing.draw(pose); assert.deepEqual(sent.shadow.slice(1), [0, 0, 0, .57]); assert.equal(calls.texImage2D, painted);
    const before = { ...calls }; drawing.print('Minh An'); drawing.draw(pose); assert.equal(calls.texImage2D, before.texImage2D + 1, 'chỉ gửi lại mặt trước'); assert.equal(calls.linkProgram, 4); assert.equal(calls.bufferData, 3); assert.equal(calls.getProgramParameter, 4);
    drawing.dispose(); drawing.dispose(); drawing.draw(pose); assert.equal(calls.drawElements, 6); assert.deepEqual(new Set(gone), new Set(made)); assert.equal(gone.length, made.length);
  } finally { globalThis.document = previous; }
});
