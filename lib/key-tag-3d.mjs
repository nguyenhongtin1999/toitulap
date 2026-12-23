/* Thẻ chìa khoá của trang Đăng nhập, dựng hình và vẽ bằng WebGL ngay trên máy người dùng để xoay được mọi phía.
 * Tệp này kéo theo three.js nên chỉ được nạp động từ components/key-tag.tsx, sau khi trang Đăng nhập đã mở.
 * Trục: x sang phải, y lên trên, z về phía người xem. Gốc là tâm khoen. Một "điểm thẻ" bằng UNIT điểm ảnh CSS.
 * Mặt thẻ phẳng và láng: Cò Vàng và chữ là hình in, nằm dưới lớp men bóng, không có gì nổi lên. */
import * as THREE from 'three';
import { CORD_LENGTH, UNIT } from './key-tag-motion.mjs';

const RAD = Math.PI / 180, TAU = Math.PI * 2;
/** Cỡ thẻ (nửa rộng, nửa cao, bo góc), lỗ treo, mặt sau, bán kính khoen. */
const A = 53, B = 72, CORNER = 23, HOLE_Y = 56.5, HOLE = 8.4, BACK = -4.6, RING = 15.6;
const FAR = 760, CENTER = { x: 15.5, y: -68.5 };
/** Tư thế nghỉ (độ): nghiêng, xoay ngang, ngửa. */
const REST = { ring: 28, tag: [-15, -20, 5], key: [25.5, -20, 7], gap: 14 };
const clamp01 = value => Math.max(0, Math.min(1, value));
const dome = (x, y) => clamp01(1 - (x / A) ** 2) * clamp01(1 - (y / B) ** 2);
const front = (x, y) => 4.4 + 2.3 * dome(x, y);
const steps = (count, from = 0, to = 1) => Array.from({ length: count + 1 }, (_, i) => from + (to - from) * i / count);

/* ---- Hình khối ---- */
/** Bề mặt cong đi qua các hàng điểm. Mỗi hàng là một vòng kín, trừ khi open. */
function skin(rows, { open = false, flip = false, uv } = {}) {
  const across = rows[0].length, position = new Float32Array(rows.length * across * 3), index = [];
  rows.forEach((row, i) => row.forEach((point, j) => position.set(point, (i * across + j) * 3)));
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < across - (open ? 1 : 0); j++) {
    const a = i * across + j, b = i * across + (j + 1) % across, c = a + across, d = b + across;
    index.push(...(flip ? [a, d, b, a, c, d] : [a, b, d, a, d, c]));
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(position, 3)); geometry.setIndex(index);
  if (uv) { const map = new Float32Array(rows.length * across * 2); rows.flat().forEach((point, i) => map.set(uv(point), i * 2)); geometry.setAttribute('uv', new THREE.BufferAttribute(map, 2)); }
  geometry.computeVertexNormals(); return geometry;
}
/** Đường viền chữ nhật bo góc, kèm hướng ra ngoài ở từng điểm. */
function outline(a, b, r) {
  const points = [], corner = steps(12), corners = [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]];
  corners.forEach(([sx, sy, from], i) => {
    for (const t of corner) { const g = (from + 90 * t) * RAD, nx = Math.cos(g), ny = Math.sin(g); points.push({ x: sx * (a - r) + r * nx, y: sy * (b - r) + r * ny, nx, ny }); }
    const [ex, ey, to] = corners[(i + 1) % 4], end = points.at(-1), g = to * RAD, next = { x: ex * (a - r) + r * Math.cos(g), y: ey * (b - r) + r * Math.sin(g) };
    for (const t of steps(9).slice(1, -1)) points.push({ x: end.x + (next.x - end.x) * t, y: end.y + (next.y - end.y) * t, nx: end.nx, ny: end.ny });
  });
  return points;
}
/** Tiện tròn quanh trục y (hoặc z) theo hồ sơ [bán kính, độ cao]. */
const turned = (profile, count = 40, axis = 'y') => skin(profile.map(([r, h]) => steps(count - 1, 0, 1 - 1 / count).map(t => { const c = r * Math.cos(t * TAU), s = r * Math.sin(t * TAU); return axis === 'y' ? [c, h, s] : [c, s, h]; })), { flip: true });
/** Tiết diện bầu dục vuông dần theo n, dùng cho sợi thép dẹt và sợi dây. */
const section = (a, b, n, count) => steps(count - 1, 0, 1 - 1 / count).map(t => { const c = Math.cos(t * TAU), s = Math.sin(t * TAU); return [a * Math.sign(c) * Math.abs(c) ** (2 / n), b * Math.sign(s) * Math.abs(s) ** (2 / n)]; });

function tagFace() {                       // mặt vàng: phồng rất nhẹ, mép lượn tròn
  const R = 3.7, rim = outline(A - 2.4 - R, B - 2.4 - R, CORNER - 2.4 - R), rows = steps(12).map(s => rim.map(p => [p.x * s, p.y * s, front(p.x * s, p.y * s)]));
  for (const t of steps(8).slice(1)) { const g = t * 90 * RAD, out = R * Math.sin(g); rows.push(rim.map(p => [p.x + p.nx * out, p.y + p.ny * out, front(p.x, p.y) - R * (1 - Math.cos(g))])); }
  rows.push(rim.map(p => [p.x + p.nx * R, p.y + p.ny * R, -1.4])); return skin(rows, { flip: true, uv: ([x, y]) => [x / (2 * A) + .5, y / (2 * B) + .5] });
}
function tagRim() {                        // viền trắng ngà
  const R = 2.05, rim = outline(A - R, B - R, CORNER - R), rows = [rim.map(p => [p.x - p.nx * 5, p.y - p.ny * 5, -.2])];
  for (const t of steps(7)) { const g = t * 90 * RAD; rows.push(rim.map(p => [p.x + p.nx * R * Math.sin(g), p.y + p.ny * R * Math.sin(g), -.2 - R * (1 - Math.cos(g))])); }
  for (const t of steps(7)) { const g = (1 - t) * 90 * RAD; rows.push(rim.map(p => [p.x + p.nx * R * Math.sin(g), p.y + p.ny * R * Math.sin(g), BACK + R * (1 - Math.cos(g))])); }
  return skin(rows, { flip: true });
}
function tagBack() { const rim = outline(A - 2.05, B - 2.05, CORNER - 2.05); return skin(steps(12).map(s => rim.map(p => [p.x * s, p.y * s, BACK - 1.1 * (1 - s * s) ** 2])), { uv: ([x, y]) => [.5 - x / (2 * A), y / (2 * B) + .5] }); }
function eyelet() {                        // khoen viền lỗ treo, hai mặt
  const f = front(0, HOLE_Y), b = BACK - .15, lip = (z, side) => steps(10).map(t => { const g = t * Math.PI; return [10.05 - side * 2.3 * Math.cos(g), z + (side > 0 ? 1 : -1) * 1.4 * Math.sin(g)]; });
  return turned([...lip(b, -1), ...lip(f, 1)], 48, 'z').translate(0, HOLE_Y, 0);
}
function splitRing() {                     // một sợi thép dẹt cuốn hai vòng, có chỗ chuyển lớp
  const shape = section(1.35, .975, 2.6, 16), rows = steps(230, 0, 2).map(s => { const g = s * TAU + 118 * RAD, f = clamp01((s - .94) / .12), shift = (f * f * (3 - 2 * f) * 2 - 1) * 1.035, c = Math.cos(g), n = Math.sin(g); return shape.map(([u, w]) => [(RING + u) * c, (RING + u) * n, w + shift]); });
  const cap = row => { const m = row.reduce((sum, p) => p.map((v, i) => sum[i] + v / row.length), [0, 0, 0]); return row.map(() => m); };
  return skin([cap(rows[0]), ...rows, cap(rows.at(-1))]);
}
/* Đầu chìa: đĩa bầu khoét hình ngôi nhà. Mỗi điểm trên khung nhà ứng với một góc trên vành ngoài. */
const HOUSE = [[0, 12.6, 90], [-12, 1.9, 169], [-8.4, 1.9, 183], [-8.4, -9, 227], [8.4, -9, 313], [8.4, 1.9, 357], [12, 1.9, 371], [0, 12.6, 450]];
function toHouse(x, y) { let best = Infinity; for (let i = 1; i < HOUSE.length; i++) { const [ax, ay] = HOUSE[i - 1], [bx, by] = HOUSE[i], ex = bx - ax, ey = by - ay, t = clamp01(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)); best = Math.min(best, Math.hypot(x - ax - ex * t, y - ay - ey * t)); } return best; }
function keyBow() {
  const edge = []; for (let i = 1; i < HOUSE.length; i++) { const [ax, ay, ag] = HOUSE[i - 1], [bx, by, bg] = HOUSE[i], count = Math.max(4, Math.round((bg - ag) / 6)); for (const t of steps(count).slice(0, -1)) edge.push([ax + (bx - ax) * t, ay + (by - ay) * t, (ag + (bg - ag) * t) * RAD]); }
  const layers = [0, .02, .05, .1, .18, .32, .5, .7, .84, .92, .96, .985, 1], R = 23.3;
  const face = sign => layers.map(t => edge.map(([x, y, g]) => { const px = x + (R * Math.cos(g) - x) * t, py = y + (R * Math.sin(g) - y) * t, m = Math.max(0, Math.min(toHouse(px, py), R - Math.hypot(px, py))), round = m >= 1.7 ? 1.95 : .25 + Math.sqrt(1.7 ** 2 - (1.7 - m) ** 2); return [px, py, sign * round * (1 + .62 * (1 - Math.exp(-m * .38)))]; }));
  const top = face(1), under = face(-1).reverse(); return skin([...top, ...under, top[0]]);
}
const keyShaft = () => turned([[0, -127.3], [2.3, -127], [3.7, -126.1], [4.35, -124.3], [4.35, -86], [5.4, -85.5], [5.5, -84.5], [5.4, -83.5], [4.35, -83], [4.35, -33.2], [5.6, -32.9], [5.9, -31.8], [5.6, -30.7], [6.2, -29], [6.9, -28.6], [7.1, -27.4], [6.9, -26.2], [5, -25.6], [4.35, -24], [4.35, -17]], 32);
function keyTeeth() {
  const box = (x, y, a, b, r, notch) => { const s = new THREE.Shape(), l = x - a, k = x + a; s.moveTo(l, y - b); s.lineTo(k - r, y - b); s.quadraticCurveTo(k, y - b, k, y - b + r); if (notch) { s.lineTo(k, y - notch); s.lineTo(k - 5.2, y - notch); s.lineTo(k - 5.2, y + notch); s.lineTo(k, y + notch); } s.lineTo(k, y + b - r); s.quadraticCurveTo(k, y + b, k - r, y + b); s.lineTo(l, y + b); s.closePath(); return s; };
  return new THREE.ExtrudeGeometry([box(11.2, -113.4, 9.6, 7.3, 1.5, 2), box(8.6, -95.4, 7.2, 5.6, 1.4)], { depth: 2.7, bevelEnabled: true, bevelThickness: 1, bevelSize: 1, bevelOffset: -1, bevelSegments: 3, curveSegments: 4 }).translate(0, 0, -1.35);
}
const ferrule = () => turned([[1.6, 5.2], [2.5, 5.5], [3.2, 6.1], [3.55, 6.9], [3.55, 8.2], [3.3, 8.5], [3.3, 9], [3.55, 9.3], [3.55, 14], [3.4, 14.5], [3.05, 14.8], [2.6, 14.8]], 28);
function strand(turn) {                    // một trong ba sợi của dây bện
  const shape = section(1.42, 1.42, 2, 8), top = CORD_LENGTH + 46;
  return skin(steps(Math.round(top * 1.25), 13.6, top).map(y => { const g = (y - 13.6) / 10.5 * TAU + turn * TAU / 3, c = Math.cos(g), s = Math.sin(g), tilt = 1.5 * TAU / 10.5, l = Math.hypot(1, tilt); return shape.map(([u, w]) => [(1.5 + u) * c + w * s / l, y + w * tilt / l, (1.5 + u) * s - w * c / l]); }), { flip: true });
}

/* ---- Hình in ---- */
export const FACE_WIDTH = 740, FACE_HEIGHT = Math.round(FACE_WIDTH * B / A);
/** Vẽ mặt thẻ: nền vàng, ô tròn có Cò Vàng, tên ở dưới, lỗ treo để trống. */
export function paintFace(context, { badge, name, family }, width = FACE_WIDTH) {
  const k = width / (2 * A), at = (x, y) => [(x + A) * k, (B - y) * k], disc = (x, y, r) => { context.beginPath(); context.arc(...at(x, y), r * k, 0, TAU); };
  context.save(); context.globalCompositeOperation = 'source-over'; const gold = context.createLinearGradient(0, 0, 0, 2 * B * k); gold.addColorStop(0, '#ffdb1e'); gold.addColorStop(.5, '#ffd107'); gold.addColorStop(1, '#ffc500');
  context.fillStyle = gold; context.fillRect(0, 0, width, Math.ceil(2 * B * k));
  disc(0, 2, 39.4); context.fillStyle = '#e9b400'; context.fill(); disc(0, 2, 38.9); context.fillStyle = '#fffdf4'; context.fill(); disc(0, 2, 36); context.fillStyle = '#fff1bd'; context.fill();
  if (badge) { context.save(); context.clip(); const [x, y] = at(-36, 38); context.imageSmoothingQuality = 'high'; context.drawImage(badge, x, y, 72 * k, 72 * k); context.restore(); }
  context.fillStyle = '#17120a'; context.textAlign = 'center'; context.textBaseline = 'alphabetic';
  let size = 17.6; const font = () => { context.font = `740 ${size * k}px ${family}`; }, room = 80 * k; font();
  if ('letterSpacing' in context) context.letterSpacing = `${-.02 * size * k}px`;
  let text = name; const wide = context.measureText(text).width; if (wide > room) { size = Math.max(12.4, size * room / wide); font(); }
  while (text.length > 1 && context.measureText(text === name ? text : text + '…').width > room) text = text.slice(0, -1).trimEnd();
  context.fillText(text === name ? text : text + '…', ...at(0, -50.4 - size * .345));
  context.globalCompositeOperation = 'destination-out'; disc(0, HOLE_Y, HOLE); context.fill(); context.restore();
}
/** Mặt sau: huy hiệu lỗ khoá và một dòng chữ, cũng là hình in. */
export function paintBack(context, { family }, width = FACE_WIDTH) {
  const k = width / (2 * A), at = (x, y) => [(x + A) * k, (B - y) * k], disc = (x, y, r) => { context.beginPath(); context.arc(...at(x, y), r * k, 0, TAU); };
  context.save(); context.fillStyle = '#f7f2e4'; context.fillRect(0, 0, width, Math.ceil(2 * B * k));
  disc(0, 9, 20.4); context.fillStyle = '#ffd103'; context.fill(); context.fillStyle = '#17120a'; disc(0, 12.8, 5.4); context.fill();
  context.beginPath(); for (const [x, y] of [[-2, 12], [2, 12], [4.1, -.4], [-4.1, -.4]]) context.lineTo(...at(x, y)); context.closePath(); context.lineJoin = 'round'; context.lineWidth = .9 * k; context.strokeStyle = '#17120a'; context.fill(); context.stroke();
  context.textAlign = 'center'; context.font = `640 ${8.8 * k}px ${family}`; context.fillText('Không gian', ...at(0, -31)); context.fillText('của riêng bạn', ...at(0, -42));
  context.globalCompositeOperation = 'destination-out'; disc(0, HOLE_Y, HOLE); context.fill(); context.restore();
}

/* ---- Ánh sáng ---- */
const PANEL = `varying vec2 at; void main(){ at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
/** Phòng chụp thu nhỏ, chỉ dùng để tạo ảnh phản chiếu: phòng có mảng tối cho kim loại có khối và các tấm hắt sáng cho vệt bóng trên men. */
function studio(renderer) {
  const scene = new THREE.Scene(), trash = [], look = new THREE.Vector3(0, -50, 0);
  const add = (geometry, material) => { trash.push(geometry, material); const mesh = new THREE.Mesh(geometry, material); scene.add(mesh); return mesh; };
  add(new THREE.SphereGeometry(900, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: `varying vec3 way; void main(){ way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec3 way; void main(){ vec3 d = normalize(way); float h = d.y * .5 + .5; vec3 c = mix(vec3(.80,.59,.17), vec3(.07,.075,.085), smoothstep(.02, .10, h)); c = mix(c, vec3(.74,.74,.74), smoothstep(.12, .27, h)); c = mix(c, vec3(.16,.175,.20), smoothstep(.33, .47, h)); c = mix(c, vec3(1.), smoothstep(.54, .72, h)); c = mix(c, vec3(.95,.66,.10), smoothstep(-.12, -.5, d.z) * .85); gl_FragColor = vec4(c, 1.); }` }));
  for (const [x, y, z, w, h, power, colour, turn, soft] of [[-500, 236, 400, 300, 380, 9, '#fffdf6', 28, .2], [360, 30, 150, 84, 460, 8, '#f3f7ff', 0, .6], [90, -40, 700, 420, 300, .3, '#eef2fa', 0, .8], [40, 480, 190, 520, 170, 7, '#ffffff', 0, .5], [-300, -340, 200, 90, 300, 3.2, '#ffe7a8', 38, .7], [-150, 190, 640, 120, 120, 11, '#ffffff', 0, .25]]) {
    const mesh = add(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { tint: { value: new THREE.Color(colour).multiplyScalar(power) }, soft: { value: soft / 2 } }, vertexShader: PANEL,
      fragmentShader: `varying vec2 at; uniform vec3 tint; uniform float soft; void main(){ vec2 e = smoothstep(0., soft, .5 - abs(at - .5)); gl_FragColor = vec4(tint, e.x * e.y); }` }));
    mesh.position.set(x, y, z); mesh.lookAt(look); mesh.rotateZ(turn * RAD);
  }
  const generator = new THREE.PMREMGenerator(renderer), target = generator.fromScene(scene, 0, 1, 2000);
  generator.dispose(); trash.forEach(item => item.dispose()); return target;
}
/* Đường cong sáng: giữ nguyên màu tới mức .82 rồi mới dịu dần, nên màu vàng vẫn tươi và vệt bóng không cháy. */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
  'vec3 CustomToneMapping( vec3 color ) { color = max( color * toneMappingExposure, 0. ); return mix( color, 1. - .18 * exp( ( .82 - color ) / .18 ), step( .82, color ) ); }');

const QUAD = `varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
/**
 * canvas: ô vẽ trong suốt. badge: ảnh Cò Vàng để in lên thẻ. family: phông chữ của app.
 * draw(pose) vẽ một khung hình theo vị trí lấy từ key-tag-motion.mjs.
 */
export function createKeyTag3D(canvas, context, { badge, family = 'sans-serif', name = 'Tôi Tự Lập' }) {
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  renderer.setClearColor(0, 0); renderer.autoClear = false; renderer.toneMapping = THREE.CustomToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const trash = [], keep = item => { trash.push(item); return item; };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), wall = new THREE.PerspectiveCamera(); camera.position.set(CENTER.x, CENTER.y, FAR); camera.updateMatrixWorld(); wall.position.copy(camera.position); wall.updateMatrixWorld();
  const environment = keep(studio(renderer)); scene.environment = environment.texture;
  scene.add(new THREE.HemisphereLight('#fffaf0', '#ffdf9a', .3)); scene.environmentIntensity = .64;
  const sun = new THREE.DirectionalLight('#fffaf1', .6); sun.position.set(-230, 180, 420); sun.target.position.set(0, -70, 0); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 200, far: 900 }); sun.shadow.normalBias = .5; sun.shadow.radius = 5;
  // Đèn phụ bên phải: thẻ xoay đi vẫn giữ màu vàng tươi.
  const fill = new THREE.DirectionalLight('#fff3dc', .5); fill.position.set(330, -60, 420); scene.add(sun, sun.target, fill);

  /* Hai mặt thẻ là hai bức tranh vẽ bằng canvas, nên tên người dùng in được ngay lên thẻ. */
  const paper = () => { const sheet = document.createElement('canvas'); sheet.width = FACE_WIDTH; sheet.height = FACE_HEIGHT; const map = keep(new THREE.CanvasTexture(sheet)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return map; };
  const faceMap = paper(), backMap = paper(), print = text => { paintFace(faceMap.image.getContext('2d'), { badge, name: text, family }); faceMap.needsUpdate = true; };
  print(name); paintBack(backMap.image.getContext('2d'), { family });
  const glossy = { roughness: .42, clearcoat: 1, clearcoatRoughness: .06, specularIntensity: .35 };
  const paint = { face: keep(new THREE.MeshPhysicalMaterial({ ...glossy, map: faceMap, alphaTest: .5 })), back: keep(new THREE.MeshPhysicalMaterial({ ...glossy, map: backMap, alphaTest: .5 })), ivory: keep(new THREE.MeshPhysicalMaterial({ ...glossy, color: '#f7f2e4' })),
    bright: keep(new THREE.MeshStandardMaterial({ color: '#e6e9ee', metalness: 1, roughness: .17 })), steel: keep(new THREE.MeshStandardMaterial({ color: '#d9dde4', metalness: 1, roughness: .15 })), cord: keep(new THREE.MeshStandardMaterial({ color: '#a9740f', roughness: .7 })), thread: keep(new THREE.MeshStandardMaterial({ color: '#d9a22c', roughness: .7 })) };
  /* Đèn chỉ tạo khối và bóng; vệt bóng lấy từ các tấm hắt trong phòng chụp nên mềm và không răng cưa. Lớp men ở mép nhìn nghiêng được ghìm bớt phản chiếu để viền không lốm đốm. */
  for (const material of Object.values(paint)) material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoatF90 = .32;\n#endif')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular = vec3( 0. ); clearcoatSpecularDirect = vec3( 0. );');
  };
  const piece = (parent, geometry, material) => { const mesh = new THREE.Mesh(keep(geometry), material); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; parent.add(mesh); return mesh; };

  /* Khoen, thẻ và chìa lắc riêng quanh tâm khoen; dây đi thẳng từ điểm treo tới khoen. */
  const group = parent => { const item = new THREE.Group(); item.rotation.order = 'ZXY'; parent.add(item); return item; };
  const rope = group(scene), ring = group(scene), tag = group(scene), key = group(scene), body = new THREE.Group();
  const lean = REST.ring * RAD, hang = (parent, arc, [roll, yaw, pitch], reach) => {
    const hook = new THREE.Group(), g = arc / RING, turn = new THREE.Matrix4().makeRotationZ(roll * RAD).multiply(new THREE.Matrix4().makeRotationY(yaw * RAD)).multiply(new THREE.Matrix4().makeRotationX(pitch * RAD));
    hook.matrixAutoUpdate = false; hook.matrix.makeTranslation(Math.cos(lean) * RING * Math.sin(g), -RING * Math.cos(g), -Math.sin(lean) * RING * Math.sin(g)).multiply(turn).multiply(new THREE.Matrix4().makeTranslation(0, -reach, 0)); parent.add(hook); return hook;
  };
  const plate = hang(tag, 0, REST.tag, HOLE_Y + 6.55), blade = hang(key, REST.gap, REST.key, 11.85);
  piece(plate, tagFace(), paint.face); piece(plate, tagRim(), paint.ivory); piece(plate, tagBack(), paint.back); piece(plate, eyelet(), paint.bright);
  piece(blade, keyBow(), paint.steel); piece(blade, keyShaft(), paint.steel); piece(blade, keyTeeth(), paint.steel);
  piece(ring, splitRing(), paint.bright).rotation.y = lean;
  rope.add(body); body.position.y = RING; [0, 1, 2].forEach(turn => piece(body, strand(turn), turn === 1 ? paint.thread : paint.cord)); piece(body, ferrule(), paint.bright);
  const link = piece(body, new THREE.TorusGeometry(4, 1.12, 14, 40), paint.bright); link.position.y = 1.55; link.rotation.y = Math.PI / 2 + lean;

  /* Bóng trên tường: vẽ dáng cả bộ theo hướng đèn vào ảnh nhỏ, làm mờ hai lượt rồi trải ra dưới vật. */
  const flat = keep(new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false })), soft = [0, 1].map(() => keep(new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: false })));
  const plane = keep(new THREE.PlaneGeometry(2, 2)), over = new THREE.Scene(), quad = new THREE.Mesh(plane); quad.frustumCulled = false; over.add(quad);
  const blur = keep(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { source: { value: null }, step: { value: new THREE.Vector2() } }, vertexShader: QUAD,
    fragmentShader: `varying vec2 at; uniform sampler2D source; uniform vec2 step; void main(){ float sum = 0., all = 0.; for (int i = -8; i <= 8; i++) { float w = exp(-float(i * i) / 26.); sum += w * texture2D(source, at + step * float(i)).r; all += w; } gl_FragColor = vec4(vec3(sum / all), 1.); }` }));
  const cast = keep(new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { source: { value: null }, size: { value: new THREE.Vector2(1, 1) }, sheet: { value: new THREE.Vector4(0, 1e4, 1e4, 28) }, strength: { value: .3 } }, vertexShader: QUAD,
    // sheet: mép trái, mép trên, bề rộng và góc bo của tấm trắng. Bóng chỉ đổ lên phần vàng, không lem sang tấm trắng.
    fragmentShader: `varying vec2 at; uniform sampler2D source; uniform vec2 size; uniform vec4 sheet; uniform float strength; void main(){ vec2 p = vec2(at.x, 1. - at.y) * size, q = vec2(abs(p.x - sheet.x - sheet.z * .5) - sheet.z * .5 + sheet.w, sheet.y + sheet.w - p.y); float edge = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - sheet.w; float a = texture2D(source, at).r * strength * clamp(edge + .5, 0., 1.); gl_FragColor = vec4(vec3(.66, .42, .06), a); }` }));
  const WALL = 38, SLANT = [.5, -.66]; let width = 0, height = 0, dead = false;

  return {
    /** Kích thước ô vẽ (điểm CSS), vị trí tâm khoen trong ô, tỉ lệ, và mép tấm trắng để cắt bóng. */
    resize({ w, h, x, y, scale = 1, ratio = 1, sheet, shade = .3 }) {
      if (dead) return; if (w !== width || h !== height || ratio !== renderer.getPixelRatio()) { width = w; height = h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); soft.forEach(target => target.setSize(Math.ceil(w / 2), Math.ceil(h / 2))); }
      const unit = UNIT * scale, near = 300, s = near / FAR; camera.projectionMatrix.makePerspective((-x / unit - CENTER.x) * s, ((w - x) / unit - CENTER.x) * s, (y / unit - CENTER.y) * s, (-(h - y) / unit - CENTER.y) * s, near, 1400); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      // Máy ảnh thứ hai nhìn mọi thứ đã bị ép lên tường theo hướng đèn.
      const press = new THREE.Matrix4().set(1, 0, SLANT[0], SLANT[0] * WALL, 0, 1, SLANT[1], SLANT[1] * WALL, 0, 0, .001, -WALL, 0, 0, 0, 1);
      wall.projectionMatrix.copy(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(press).multiply(camera.matrixWorld); wall.projectionMatrixInverse.copy(wall.projectionMatrix).invert();
      cast.uniforms.size.value.set(w, h); cast.uniforms.strength.value = shade; if (sheet) cast.uniforms.sheet.value.set(sheet.x, sheet.y, sheet.w, sheet.r);
    },
    print,
    /** Đặt mọi thứ theo vị trí của chuyển động rồi vẽ. */
    draw(pose) {
      if (dead || !width) return;
      const x = CORD_LENGTH * Math.sin(pose.swing), y = CORD_LENGTH * (1 - Math.cos(pose.swing)) - pose.drop;
      for (const item of [rope, ring, tag, key]) item.position.set(x, y, 0);
      rope.rotation.set(0, pose.yaw, pose.swing); ring.rotation.set(pose.pitch * .5, pose.yaw, pose.swing + (pose.tag + pose.key) * .3); tag.rotation.set(pose.pitch, pose.yaw, pose.swing + pose.tag); key.rotation.set(pose.pitch, pose.yaw + pose.keyYaw, pose.swing + pose.key);
      scene.updateMatrixWorld();
      renderer.shadowMap.enabled = false; scene.overrideMaterial = flat; renderer.setRenderTarget(soft[0]); renderer.clear(); renderer.render(scene, wall); scene.overrideMaterial = null; quad.material = blur;
      const texel = [1 / soft[0].width, 1 / soft[0].height]; for (const spread of [1, .55]) for (const [from, dx, dy] of [[0, 1, 0], [1, 0, 1]]) { blur.uniforms.source.value = soft[from].texture; blur.uniforms.step.value.set(dx * texel[0] * spread, dy * texel[1] * spread); renderer.setRenderTarget(soft[1 - from]); renderer.clear(); renderer.render(over, camera); }
      renderer.shadowMap.enabled = true; renderer.setRenderTarget(null); renderer.clear(); cast.uniforms.source.value = soft[0].texture; quad.material = cast; renderer.render(over, camera); renderer.render(scene, camera);
    },
    /** Dịch chương trình đồ hoạ trước để khung hình đầu tiên không khựng. */
    ready: () => renderer.compileAsync(scene, camera),
    dispose() { if (dead) return; dead = true; trash.forEach(item => item.dispose()); sun.shadow.map?.dispose(); scene.clear(); renderer.renderLists.dispose(); renderer.dispose(); },
  };
}
