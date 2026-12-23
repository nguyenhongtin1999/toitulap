/* Hình khối và hình in của thẻ chìa khoá ở trang Đăng nhập. Chỉ là toán và nét vẽ, không đụng tới WebGL.
 * Trục: x sang phải, y lên trên, z về phía người xem. Đơn vị là "điểm thẻ" (thẻ rộng 106, cao 144).
 * Mặt thẻ phẳng và láng: hình người dùng và chữ là hình in, nằm dưới lớp men bóng, không có gì nổi lên. */
import { CORD_LENGTH } from './key-tag-motion.mjs';

const RAD = Math.PI / 180, TAU = Math.PI * 2;
/** Nửa rộng, nửa cao và bo góc của thẻ; tâm và bán kính lỗ treo; bán kính khoen. */
export const HALF_WIDTH = 53, HALF_HEIGHT = 72, HOLE_Y = 56.5, HOLE = 8.4, RING = 15.6;
/** Khoen lúc nghỉ xoay ngang bao nhiêu độ. */
export const RING_LEAN = 28;
const A = HALF_WIDTH, B = HALF_HEIGHT, CORNER = 23, BACK = -4.6;
const clamp01 = value => Math.max(0, Math.min(1, value));
const front = (x, y) => 4.4 + 2.3 * clamp01(1 - (x / A) ** 2) * clamp01(1 - (y / B) ** 2);
const steps = (count, from = 0, to = 1) => Array.from({ length: count + 1 }, (_, i) => from + (to - from) * i / count);
const quarter = count => steps(count, 0, 90 * RAD);

/* ---- Mỗi mặt là các hàng điểm, mỗi hàng là một vòng kín ---- */
/** Đường viền chữ nhật bo góc, kèm hướng ra ngoài ở từng điểm. */
function outline(a, b, r, round = 9, side = 5) {
  const points = [], corners = [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]];
  const spot = ([sx, sy], g) => ({ x: sx * (a - r) + r * Math.cos(g), y: sy * (b - r) + r * Math.sin(g), nx: Math.cos(g), ny: Math.sin(g) });
  corners.forEach((corner, i) => {
    for (const t of steps(round)) points.push(spot(corner, (corner[2] + 90 * t) * RAD));
    const next = corners[(i + 1) % 4], end = points.at(-1), to = spot(next, next[2] * RAD);
    for (const t of steps(side).slice(1, -1)) points.push({ ...end, x: end.x + (to.x - end.x) * t, y: end.y + (to.y - end.y) * t });
  });
  return points;
}
/** Tiện tròn quanh trục y (hoặc z) theo hồ sơ [bán kính, độ cao]. */
const turned = (profile, count, axis = 'y') => profile.map(([r, h]) => steps(count - 1, 0, 1 - 1 / count).map(t => { const c = r * Math.cos(t * TAU), s = r * Math.sin(t * TAU); return axis === 'y' ? [c, h, s] : [c, s, h]; }));
/** Tiết diện bầu dục vuông dần theo n, dùng cho sợi thép dẹt và sợi dây. */
const section = (a, b, n, count) => steps(count - 1, 0, 1 - 1 / count).map(t => { const c = Math.cos(t * TAU), s = Math.sin(t * TAU); return [a * Math.sign(c) * Math.abs(c) ** (2 / n), b * Math.sign(s) * Math.abs(s) ** (2 / n)]; });
const move = (rows, x, y, z) => rows.map(row => row.map(p => [p[0] + x, p[1] + y, p[2] + z]));

function tagFace() {                       // mặt vàng: phồng rất nhẹ, mép lượn tròn
  const R = 3.7, rim = outline(A - 2.4 - R, B - 2.4 - R, CORNER - 2.4 - R), out = (p, by, z) => [p.x + p.nx * by, p.y + p.ny * by, z];
  return [...steps(8).map(s => rim.map(p => [p.x * s, p.y * s, front(p.x * s, p.y * s)])), ...quarter(6).slice(1).map(g => rim.map(p => out(p, R * Math.sin(g), front(p.x, p.y) - R * (1 - Math.cos(g))))), rim.map(p => out(p, R, -1.4))];
}
function tagRim() {                        // viền trắng ngà
  const R = 2.05, rim = outline(A - R, B - R, CORNER - R), at = (g, z) => rim.map(p => [p.x + p.nx * R * Math.sin(g), p.y + p.ny * R * Math.sin(g), z]);
  return [rim.map(p => [p.x - p.nx * 5, p.y - p.ny * 5, -.2]), ...quarter(5).map(g => at(g, -.2 - R * (1 - Math.cos(g)))), ...quarter(5).reverse().map(g => at(g, BACK + R * (1 - Math.cos(g))))];
}
const tagBack = () => { const rim = outline(A - 2.05, B - 2.05, CORNER - 2.05); return steps(7).map(s => rim.map(p => [p.x * s, p.y * s, BACK - 1.1 * (1 - s * s) ** 2])); };
function eyelet() {                        // khoen viền lỗ treo, hai mặt
  const lip = (z, side) => steps(7, 0, Math.PI).map(g => [10.05 - side * 2.3 * Math.cos(g), z + side * 1.4 * Math.sin(g)]);
  return move(turned([...lip(BACK - .15, -1), ...lip(front(0, HOLE_Y), 1)], 36, 'z'), 0, HOLE_Y, 0);
}
function splitRing() {                     // một sợi thép dẹt cuốn hai vòng, có chỗ chuyển lớp
  const shape = section(1.35, .975, 2.6, 10), rows = steps(132, 0, 2).map(s => { const g = s * TAU + 118 * RAD, f = clamp01((s - .94) / .12), shift = (f * f * (3 - 2 * f) * 2 - 1) * 1.035; return shape.map(([u, w]) => [(RING + u) * Math.cos(g), (RING + u) * Math.sin(g), w + shift]); });
  const cap = row => { const middle = [0, 1, 2].map(i => row.reduce((sum, p) => sum + p[i], 0) / row.length); return row.map(() => middle); };
  return [cap(rows[0]), ...rows, cap(rows.at(-1))];
}
/* Đầu chìa: đĩa bầu khoét hình ngôi nhà. Mỗi điểm trên khung nhà ứng với một góc trên vành ngoài. */
const HOUSE = [[0, 12.6, 90], [-12, 1.9, 169], [-8.4, 1.9, 183], [-8.4, -9, 227], [8.4, -9, 313], [8.4, 1.9, 357], [12, 1.9, 371], [0, 12.6, 450]], WALLS = HOUSE.slice(1).map((end, i) => [HOUSE[i], end]);
const toHouse = (x, y) => Math.min(...WALLS.map(([[ax, ay], [bx, by]]) => { const ex = bx - ax, ey = by - ay, t = clamp01(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)); return Math.hypot(x - ax - ex * t, y - ay - ey * t); }));
function keyBow() {
  const R = 23.3, edge = WALLS.flatMap(([[ax, ay, ag], [bx, by, bg]]) => steps(Math.max(3, Math.round((bg - ag) / 8))).slice(0, -1).map(t => [ax + (bx - ax) * t, ay + (by - ay) * t, (ag + (bg - ag) * t) * RAD]));
  const face = sign => [0, .03, .09, .2, .5, .8, .91, .97, 1].map(t => edge.map(([x, y, g]) => { const px = x + (R * Math.cos(g) - x) * t, py = y + (R * Math.sin(g) - y) * t, m = Math.max(0, Math.min(toHouse(px, py), R - Math.hypot(px, py))), thick = m >= 1.7 ? 1.95 : .25 + Math.sqrt(1.7 ** 2 - (1.7 - m) ** 2); return [px, py, sign * thick * (1 + .62 * (1 - Math.exp(-m * .38)))]; }));
  const top = face(1); return [...top, ...face(-1).reverse(), top[0]];
}
const keyShaft = () => turned([[0, -127.3], [2.3, -127], [3.7, -126.1], [4.35, -124.3], [4.35, -86], [5.4, -85.5], [5.5, -84.5], [5.4, -83.5], [4.35, -83], [4.35, -33.2], [5.6, -32.9], [5.9, -31.8], [5.6, -30.7], [6.2, -29], [6.9, -28.6], [7.1, -27.4], [6.9, -26.2], [5, -25.6], [4.35, -24], [4.35, -17]], 20);
/** Răng chìa ghép từ bốn tấm bo mép: tâm x, tâm y, nửa rộng, nửa cao. */
const TEETH = [[8.4, -113.4, 6.8, 7.3], [16.2, -108.75, 4.6, 2.65], [16.2, -118.05, 4.6, 2.65], [8.6, -95.4, 7.2, 5.6]];
function tooth([x, y, a, b]) { const thick = 2.35, rim = outline(a - 1, b - 1, .5, 2, 1), at = (g, z) => rim.map(p => [p.x + p.nx * Math.sin(g), p.y + p.ny * Math.sin(g), z]), end = z => rim.map(() => [0, 0, z]); return move([end(thick), ...quarter(3).map(g => at(g, thick - 1 + Math.cos(g))), ...quarter(3).reverse().map(g => at(g, 1 - thick - Math.cos(g))), end(-thick)], x, y, 0); }
const ferrule = () => turned([[1.6, 5.2], [2.5, 5.5], [3.2, 6.1], [3.55, 6.9], [3.55, 8.2], [3.3, 8.5], [3.3, 9], [3.55, 9.3], [3.55, 14], [3.4, 14.5], [3.05, 14.8], [2.6, 14.8]], 20);
function link() { const g = Math.PI / 2 + RING_LEAN * RAD, c = Math.cos(g), s = Math.sin(g); return steps(26).map(t => steps(7, 0, 7 / 8).map(u => { const r = 4 + 1.12 * Math.cos(u * TAU), x = r * Math.cos(t * TAU), z = 1.12 * Math.sin(u * TAU); return [x * c + z * s, r * Math.sin(t * TAU) + 1.55, z * c - x * s]; })); }
function strand(turn) {                    // một trong ba sợi của dây bện
  const shape = section(1.42, 1.42, 2, 6), top = CORD_LENGTH + 46, tilt = 1.5 * TAU / 10.5, l = Math.hypot(1, tilt);
  return steps(Math.round(top * .85), 13.6, top).map(y => { const g = (y - 13.6) / 10.5 * TAU + turn * TAU / 3, c = Math.cos(g), s = Math.sin(g); return shape.map(([u, w]) => [(1.5 + u) * c + w * s / l, y + w * tilt / l, (1.5 + u) * s - w * c / l]); });
}

/** Mã vật liệu và mã phần lắc riêng (dây, khoen, thẻ, chìa). Bộ vẽ dùng đúng thứ tự này. */
export const [FACE, REAR, IVORY, BRIGHT, STEEL, CORD, THREAD] = [0, 1, 2, 3, 4, 5, 6], [ROPE, HOOP, PLATE, BLADE] = [0, 1, 2, 3];
let ready;                                 // dựng một lần, lần mở trang sau dùng lại
/** Cả bộ gộp thành một lưới để vẽ một lượt. Mỗi đỉnh: vị trí, pháp tuyến, mã (phần × 8 + vật liệu). */
export function buildKeyTag() {
  if (ready) return ready; const vertices = [], index = []; let base = 0;
  const add = (part, paint, rows, flip = true) => {
    const across = rows[0].length, count = rows.length * across, block = new Float32Array(count * 7);
    for (let i = 0, k = 0; i < rows.length; i++) for (let j = 0; j < across; j++, k += 7) { const p = rows[i][j]; block[k] = p[0]; block[k + 1] = p[1]; block[k + 2] = p[2]; block[k + 6] = part * 8 + paint; }
    // Pháp tuyến của đỉnh là tổng pháp tuyến các tam giác quanh nó, tam giác lớn góp nhiều hơn.
    const triangle = (p, q, r) => {
      const a = p * 7, b = q * 7, c = r * 7, ux = block[b] - block[a], uy = block[b + 1] - block[a + 1], uz = block[b + 2] - block[a + 2], vx = block[c] - block[a], vy = block[c + 1] - block[a + 1], vz = block[c + 2] - block[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      if (x * x + y * y + z * z < 1e-12) return; index.push(base + p, base + q, base + r);
      for (let i = 0, k = a; i < 3; i++, k = i === 1 ? b : c) { block[k + 3] += x; block[k + 4] += y; block[k + 5] += z; }
    };
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < across; j++) { const p = i * across + j, q = i * across + (j + 1) % across, r = p + across, t = q + across; if (flip) { triangle(p, t, q); triangle(p, r, t); } else { triangle(p, q, t); triangle(p, t, r); } }
    for (let k = 0; k < block.length; k += 7) { const l = Math.sqrt(block[k + 3] ** 2 + block[k + 4] ** 2 + block[k + 5] ** 2) || 1; block[k + 3] /= l; block[k + 4] /= l; block[k + 5] /= l; }
    vertices.push(block); base += count;
  };
  add(PLATE, FACE, tagFace()); add(PLATE, IVORY, tagRim()); add(PLATE, REAR, tagBack(), false); add(PLATE, BRIGHT, eyelet());
  add(BLADE, STEEL, keyBow(), false); add(BLADE, STEEL, keyShaft()); TEETH.forEach(item => add(BLADE, STEEL, tooth(item)));
  add(HOOP, BRIGHT, splitRing(), false); [CORD, THREAD, CORD].forEach((paint, turn) => add(ROPE, paint, strand(turn))); add(ROPE, BRIGHT, ferrule()); add(ROPE, BRIGHT, link(), false);
  const data = new Float32Array(base * 7); let at = 0; for (const block of vertices) { data.set(block, at); at += block.length; }
  return ready = { data, index: new Uint16Array(index) };
}

/* ---- Hình in ---- */
export const FACE_WIDTH = 600, FACE_HEIGHT = Math.round(FACE_WIDTH * B / A);
function paper(context, width) { const k = width / (2 * A), at = (x, y) => [(x + A) * k, (B - y) * k]; return { k, at, disc(x, y, r, colour) { context.beginPath(); context.arc(...at(x, y), r * k, 0, TAU); context.fillStyle = colour; context.fill(); } }; }
/* Hình người dùng: đầu tròn và vai bo tròn. Toạ độ tính từ tâm ô tròn bán kính 36, y xuống dưới. */
const HEAD = pen => { pen.moveTo(13.8, -9.4); pen.arc(0, -9.4, 13.8, 0, TAU); };
const SHOULDERS = pen => { pen.moveTo(-28, 40); pen.bezierCurveTo(-28, 20, -18.5, 8.4, 0, 8.4); pen.bezierCurveTo(18.5, 8.4, 28, 20, 28, 40); pen.closePath(); };
/** Tô khối bằng chuyển màu: vàng sáng ở phía đèn, sẫm dần ra mép, thêm vệt bóng. Trông nổi nhưng vẫn chỉ là hình in. */
function paintPerson(pen, k) {
  const trace = shape => { pen.beginPath(); shape(pen); }, blend = (from, to, r, stops) => { const g = pen.createRadialGradient(...from, 0, ...to, r); for (const [at, colour] of stops) g.addColorStop(at, colour); return g; };
  // Bóng đổ không theo tỉ lệ của bút vẽ nên phải nhân sẵn với k.
  const shade = (colour, blur, x, y) => { pen.shadowColor = colour; pen.shadowBlur = blur * k; pen.shadowOffsetX = x * k; pen.shadowOffsetY = y * k; };
  const spot = (x, y, r, flat, turn, colour, strong) => { pen.save(); pen.translate(x, y); pen.rotate(turn); pen.scale(1, flat); pen.beginPath(); pen.arc(0, 0, r, 0, TAU); pen.fillStyle = blend([0, 0], [0, 0], r, [[0, `rgba(${colour},${strong})`], [.45, `rgba(${colour},${strong * .7})`], [1, `rgba(${colour},0)`]]); pen.fill(); pen.restore(); };
  const edge = (shape, x, y) => { pen.save(); trace(shape); pen.clip(); shade('rgba(232,144,0,.62)', 7, x, y); pen.beginPath(); pen.rect(-60, -60, 120, 120); shape(pen); pen.fillStyle = '#f2a400'; pen.fill('evenodd'); pen.restore(); };
  pen.save(); shade('rgba(160,98,0,.34)', 7, 0, 1.8); pen.fillStyle = '#ffc414'; trace(SHOULDERS); pen.fill(); trace(HEAD); pen.fill(); pen.restore();
  trace(SHOULDERS); pen.fillStyle = blend([-7, 18], [0, 25], 33, [[0, '#ffea66'], [.3, '#ffdc3c'], [.62, '#ffcc1e'], [1, '#fab30b']]); pen.fill(); edge(SHOULDERS, -1.4, .6);
  pen.save(); trace(SHOULDERS); pen.clip(); spot(0, 8.2, 14, .36, 0, '190,104,0', .42); spot(-14.4, 18.2, 8.4, .34, -.84, '255,255,255', .92); pen.restore();
  trace(HEAD); pen.fillStyle = blend([-4, -14], [0, -9.4], 14.4, [[0, '#fff08a'], [.3, '#ffe04a'], [.66, '#ffcc1e'], [1, '#f9ae08']]); pen.fill(); edge(HEAD, -1.5, -1.7); spot(-5, -15.4, 5.4, .56, -.64, '255,255,255', 1);
}
/** Vẽ mặt thẻ: nền vàng, ô tròn viền trắng có hình người dùng, tên ở dưới. Lỗ treo do bộ vẽ khoét. */
export function paintFace(context, { name, family }, width = FACE_WIDTH) {
  const { k, at, disc } = paper(context, width), gold = context.createLinearGradient(0, 0, 0, 2 * B * k); gold.addColorStop(0, '#ffdb1e'); gold.addColorStop(.5, '#ffd107'); gold.addColorStop(1, '#ffc500');
  context.save(); context.fillStyle = gold; context.fillRect(0, 0, width, Math.ceil(2 * B * k)); disc(0, 2, 39.4, '#e9b400'); disc(0, 2, 38.9, '#fffdf4'); disc(0, 2, 36, '#ffeca0');
  context.save(); context.clip(); context.translate(...at(0, 2)); context.scale(k, k); paintPerson(context, k); context.restore();
  context.fillStyle = '#17120a'; context.textAlign = 'center'; context.textBaseline = 'alphabetic';
  let size = 17.6; const font = () => { context.font = `740 ${size * k}px ${family}`; }, room = 80 * k; font();
  if ('letterSpacing' in context) context.letterSpacing = `${-.02 * size * k}px`;
  let text = name; const wide = context.measureText(text).width; if (wide > room) { size = Math.max(12.4, size * room / wide); font(); }
  while (text.length > 1 && context.measureText(text === name ? text : text + '…').width > room) text = text.slice(0, -1).trimEnd();
  context.fillText(text === name ? text : text + '…', ...at(0, -50.4 - size * .345)); context.restore();
}
/** Mặt sau: huy hiệu lỗ khoá và một dòng chữ, cũng là hình in. */
export function paintBack(context, { family }, width = FACE_WIDTH) {
  const { k, at, disc } = paper(context, width);
  context.save(); context.fillStyle = '#f7f2e4'; context.fillRect(0, 0, width, Math.ceil(2 * B * k)); disc(0, 9, 20.4, '#ffd103'); disc(0, 12.8, 5.4, '#17120a');
  context.beginPath(); for (const [x, y] of [[-2, 12], [2, 12], [4.1, -.4], [-4.1, -.4]]) context.lineTo(...at(x, y)); context.closePath(); context.lineJoin = 'round'; context.lineWidth = .9 * k; context.strokeStyle = '#17120a'; context.fill(); context.stroke();
  context.textAlign = 'center'; context.font = `640 ${8.8 * k}px ${family}`; context.fillText('Không gian', ...at(0, -31)); context.fillText('của riêng bạn', ...at(0, -42)); context.restore();
}
