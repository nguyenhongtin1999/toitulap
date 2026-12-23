/* Bộ vẽ thẻ chìa khoá của trang Đăng nhập bằng WebGL2. Viết riêng cho thẻ, không dùng thư viện 3D nên chỉ nặng vài KB và hiện ra gần như ngay:
 * cả bộ là một lưới vẽ một lượt (key-tag-shape.mjs), còn phản chiếu của phòng chụp thì tính thẳng bằng công thức thay vì dựng ảnh môi trường.
 * Mặt thẻ là hình in dưới lớp men; khoen và chìa là thép; bóng đổ trên tường là dáng cả bộ vẽ nhỏ rồi làm mờ. */
import { CORD_LENGTH, UNIT } from './key-tag-motion.mjs';
import { BLADE, FACE_HEIGHT, FACE_WIDTH, HALF_HEIGHT, HALF_WIDTH, HOLE, HOLE_Y, PLATE, RING, RING_LEAN, buildKeyTag, paintBack, paintFace } from './key-tag-shape.mjs';

const RAD = Math.PI / 180, FAR = 760, CENTER = [15.5, -68.5];

/* ---- Ma trận 4×4 theo cột ---- */
const times = (a, b) => { const out = new Float32Array(16); for (let c = 0; c < 16; c += 4) for (let r = 0; r < 4; r++) out[c + r] = a[r] * b[c] + a[4 + r] * b[c + 1] + a[8 + r] * b[c + 2] + a[12 + r] * b[c + 3]; return out; };
const chain = (...list) => list.reduce(times);
const shift = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
/** Xoay quanh trục số axis (0 là x, 1 là y, 2 là z). */
const spin = (axis, g) => { const m = shift(0, 0, 0), i = (axis + 1) % 3, j = (axis + 2) % 3; m[i * 5] = m[j * 5] = Math.cos(g); m[i * 4 + j] = Math.sin(g); m[j * 4 + i] = -Math.sin(g); return m; };
/** Đảo ma trận chỉ gồm xoay và dời chỗ. */
const undo = m => { const out = shift(0, 0, 0); for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) out[c * 4 + r] = m[r * 4 + c]; out[12 + r] = -(m[r * 4] * m[12] + m[r * 4 + 1] * m[13] + m[r * 4 + 2] * m[14]); } return out; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = v => v.map(value => value / Math.hypot(...v)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Chỗ móc trên khoen, cách đáy khoen một cung arc; tư thế nghỉ là nghiêng, xoay ngang, ngửa (độ). */
const hang = (arc, [roll, yaw, pitch], reach) => { const g = arc / RING, lean = RING_LEAN * RAD; return chain(shift(Math.cos(lean) * RING * Math.sin(g), -RING * Math.cos(g), -Math.sin(lean) * RING * Math.sin(g)), spin(2, roll * RAD), spin(1, yaw * RAD), spin(0, pitch * RAD), shift(0, -reach, 0)); };
const PLATE_HOOK = hang(0, [-15, -20, 5], HOLE_Y + 6.55), BLADE_HOOK = hang(14, [25.5, -20, 7], 11.85);

/* ---- Ánh sáng: phòng chụp có mảng tối cho kim loại có khối và sáu tấm hắt sáng cho vệt bóng trên men ---- */
const linear = hex => [1, 3, 5].map(i => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
/* x, y, z, rộng, cao, độ sáng, màu, nghiêng, độ mềm của mép. Đổi thành: mặt phẳng, hai trục đã chia theo cỡ, màu và độ mềm. */
const PANELS = [[-500, 236, 400, 300, 380, 9, '#fffdf6', 28, .2], [360, 30, 150, 84, 460, 8, '#f3f7ff', 0, .6], [90, -40, 700, 420, 300, .3, '#eef2fa', 0, .8], [40, 480, 190, 520, 170, 7, '#ffffff', 0, .5], [-300, -340, 200, 90, 300, 3.2, '#ffe7a8', 38, .7], [-150, 190, 640, 120, 120, 11, '#ffffff', 0, .25]].flatMap(([x, y, z, w, h, power, colour, turn, soft]) => {
  const c = [x, y, z], n = unit([-x, -50 - y, -z]), u = unit(cross([0, 1, 0], n)), v = cross(n, u), cos = Math.cos(turn * RAD), sin = Math.sin(turn * RAD), across = u.map((value, i) => (value * cos + v[i] * sin) / w), up = v.map((value, i) => (value * cos - u[i] * sin) / h);
  return [...n, dot(c, n), ...across, -dot(c, across), ...up, -dot(c, up), ...linear(colour).map(value => value * power), soft / 2];
});
const SUN = unit([-230, 250, 420]), FILL = unit([330, -60, 420]), glsl = v => `vec3(${v.map(value => value.toFixed(5))})`;
/* Màu và độ nhám của bảy vật liệu, theo thứ tự trong key-tag-shape.mjs. */
const TINT = ['#ffffff', '#ffffff', '#f7f2e4', '#e6e9ee', '#d9dde4', '#a9740f', '#d9a22c'].flatMap(linear), ROUGH = [.06, .06, .06, .17, .15, 1, 1];

const SOLID = [`#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float code; uniform mat4 body[4], view; out vec3 P, N, L; flat out int paint;
void main() { int c = int(code + .5); mat4 m = body[c / 8]; vec4 w = m * vec4(p, 1.); paint = c % 8; L = p; P = w.xyz; N = mat3(m) * n; gl_Position = view * w; }`, `#version 300 es
precision highp float; precision highp int;
in vec3 P, N, L; flat in int paint; out vec4 colour;
uniform sampler2D front, rear; uniform vec4 panel[24]; uniform vec3 eye, tint[7], sunKey; uniform float rough[7]; uniform mat4 toKey;
/* Phòng chụp nhìn theo hướng d; soft là độ nhoè của bề mặt nhám. */
vec3 room(vec3 d, float soft) {
  float h = d.y * .5 + .5, s = soft * .6; vec3 c = mix(vec3(.80, .59, .17), vec3(.07, .075, .085), smoothstep(.02 - s, .10 + s, h));
  c = mix(c, vec3(.74), smoothstep(.12 - s, .27 + s, h)); c = mix(c, vec3(.16, .175, .20), smoothstep(.33 - s, .47 + s, h)); c = mix(c, vec3(1.), smoothstep(.54 - s, .72 + s, h));
  c = mix(c, vec3(.95, .66, .10), .85 - .85 * smoothstep(-.5 - s, -.12 + s, d.z));
  for (int i = 0; i < 24; i += 4) {
    vec4 n = panel[i], u = panel[i + 1], v = panel[i + 2], t = panel[i + 3]; float m = dot(d, n.xyz); if (m > -.02) continue;
    vec3 q = d * (n.w / m); vec2 blur = soft * 2. * length(q) * vec2(length(u.xyz), length(v.xyz)), e = smoothstep(-blur, vec2(t.w) + blur, .5 - abs(vec2(dot(q, u.xyz) + u.w, dot(q, v.xyz) + v.w))); c = mix(c, t.rgb, e.x * e.y);
  }
  return c * .64;
}
/* Ánh sáng khuếch tán của cùng căn phòng, tính sẵn thành đa thức của pháp tuyến, cộng ánh sáng trời. */
vec3 ambient(vec3 n) {
  return .64 * (vec3(1.0174, .9215, .7316) - vec3(.0792, .0687, .0423) * n.x + vec3(.4139, .4362, .4785) * n.y + vec3(.1488, .2572, .462) * n.z - vec3(.0604, .061, .0591) * n.x * n.y + vec3(.2704, .2729, .2753) * n.y * n.z
    - vec3(.1329, .1241, .101) * n.x * n.z + vec3(-.0108, -.0003, .0191) * (n.x * n.x - n.y * n.y) - vec3(.0161, .0236, .0381) * (3. * n.z * n.z - 1.)) + mix(vec3(.0955, .0704, .0308), vec3(.0955, .0913, .0832), n.y * .5 + .5);
}
/* Bóng của chìa trên lưng thẻ: đi từ điểm đang vẽ về phía đèn tới mặt phẳng của chìa rồi đo khoảng cách tới hình chìa. */
float shade() {
  vec3 q = (toKey * vec4(L, 1.)).xyz; float t = -q.z / sunKey.z; if (t < 0.) return 0.; vec2 k = q.xy + sunKey.xy * t;
  float bow = max(length(k) - 23.3, 9. - length(k)), shaft = length(k - vec2(0., clamp(k.y, -124., -20.))) - 4.35, teeth = max(abs(k.x - 9.) - 11., min(abs(k.y + 113.4) - 7.3, abs(k.y + 95.4) - 5.6)); return 1. - smoothstep(-2.6, 2.6, min(bow, min(shaft, teeth)));
}
vec3 decode(vec3 c) { return c * (c * (c * .305306011 + .682171111) + .012522878); }
void main() {
  vec2 uv = vec2(L.x / ${2 * HALF_WIDTH}., -L.y / ${2 * HALF_HEIGHT}.); vec3 ahead = texture(front, uv + .5).rgb, behind = texture(rear, uv * vec2(-1., 1.) + .5).rgb, n = normalize(N), v = normalize(eye - P), bend = max(abs(dFdx(n)), abs(dFdy(n)));
  if (paint < 2 && length(L.xy - vec2(0., ${HOLE_Y})) < ${HOLE}) discard;
  float graze = pow(1. - clamp(dot(n, v), 0., 1.), 5.), r = rough[paint] + max(bend.x, max(bend.y, bend.z)); vec3 base = paint == 0 ? decode(ahead) : paint == 1 ? decode(behind) : tint[paint], c = vec3(0.);
  if (paint < 5) c = room(reflect(-v, n), min(1.35 * r * r, .5));
  if (paint == 3 || paint == 4) c *= mix(base, vec3(1.), graze);
  else {
    float dark = paint == 1 || paint == 2 && L.z < -2. ? shade() : 0., gloss = paint < 3 ? .04 + .28 * graze : 0.;
    vec3 light = ambient(n) * (1. - .12 * dark) + vec3(.191, .1826, .1681) * max(dot(n, ${glsl(SUN)}), 0.) * (1. - dark) + vec3(.159, .1425, .1138) * max(dot(n, ${glsl(FILL)}), 0.);
    c = mix(base * light, c, gloss);
  }
  // Giữ nguyên màu tới mức .82 rồi mới dịu dần, nên màu vàng vẫn tươi và vệt bóng không cháy.
  c = mix(c, 1. - .18 * exp((.82 - c) / .18), step(.82, c)); colour = vec4(mix(c * 12.92, 1.055 * pow(max(c, vec3(.0001)), vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.);
}`];
const SILHOUETTE = [`#version 300 es
layout(location=0) in vec3 p; layout(location=2) in float code; uniform mat4 body[4], view; void main() { gl_Position = view * body[int(code + .5) / 8] * vec4(p, 1.); }`, `#version 300 es
precision mediump float; out vec4 colour; void main() { colour = vec4(1.); }`];
/* Một tam giác lớn phủ kín ô vẽ, dùng cho các lượt làm mờ và trải bóng. */
const WHOLE = `#version 300 es
layout(location=0) in vec2 p; out vec2 at; void main() { at = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const BLUR = [WHOLE, `#version 300 es
precision highp float; in vec2 at; out vec4 colour; uniform sampler2D source; uniform vec2 pace;
void main() { float sum = 0., all = 0.; for (int i = -7; i <= 7; i++) { float w = exp(-float(i * i) / 15.); sum += w * texture(source, at + pace * float(i)).r; all += w; } colour = vec4(sum / all); }`];
/* sheet, tab: mép trái, mép trên, bề rộng và góc bo của tấm trắng và của phần nhô lên thành thẻ đang chọn. Bóng chỉ đổ lên phần vàng, không lem sang hai phần trắng này. */
const CAST = [WHOLE, `#version 300 es
precision highp float; in vec2 at; out vec4 colour; uniform sampler2D source; uniform vec2 size; uniform vec4 sheet, tab; uniform float strength;
float outside(vec2 p, vec4 b) { vec2 q = vec2(abs(p.x - b.x - b.z * .5) - b.z * .5 + b.w, b.y + b.w - p.y); return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - b.w; }
void main() { vec2 p = vec2(at.x, 1. - at.y) * size; float a = texture(source, at).r * strength * clamp(min(outside(p, sheet), outside(p, tab)) + .5, 0., 1.); colour = vec4(vec3(.66, .42, .06) * a, a); }`];
/** Khoảng cách tới tường và hướng bóng ngả. */
const WALL = 38, SLANT = [.5, -.66];

/**
 * canvas: ô vẽ trong suốt; gl: ngữ cảnh WebGL2 của ô đó. badge: ảnh Cò Vàng để in lên thẻ (có thể đưa sau). family: phông chữ của app.
 * draw(pose) vẽ một khung hình theo vị trí lấy từ key-tag-motion.mjs.
 * @param {HTMLCanvasElement} canvas
 * @param {WebGL2RenderingContext} gl
 * @param {{badge?: CanvasImageSource | null, family?: string, name?: string}} [options]
 */
export function createKeyTag3D(canvas, gl, { badge = null, family = 'sans-serif', name = 'Tôi Tự Lập' } = {}) {
  // Giao cả bốn chương trình cho máy dịch trước, rồi mới dựng hình trong lúc chờ.
  const build = codes => { const item = gl.createProgram(); codes.forEach((code, i) => { const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(shader, code); gl.compileShader(shader); gl.attachShader(item, shader); gl.deleteShader(shader); }); gl.linkProgram(item); return { item, spots: {} }; };
  const programs = [SOLID, SILHOUETTE, BLUR, CAST].map(build), [solid, silhouette, blur, cast] = programs, { data, index } = buildKeyTag();
  const spot = (program, title) => title in program.spots ? program.spots[title] : program.spots[title] = gl.getUniformLocation(program.item, title);
  const mesh = gl.createVertexArray(), whole = gl.createVertexArray(), buffers = Array.from({ length: 3 }, () => gl.createBuffer());
  const fill = (list, target, buffer, values, slots, stride) => { gl.bindVertexArray(list); gl.bindBuffer(target, buffer); gl.bufferData(target, values, gl.STATIC_DRAW); slots.forEach(([size, offset], slot) => { gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, size, gl.FLOAT, false, stride, offset); }); };
  fill(mesh, gl.ARRAY_BUFFER, buffers[0], data, [[3, 0], [3, 12], [1, 24]], 28); fill(mesh, gl.ELEMENT_ARRAY_BUFFER, buffers[1], index, []); fill(whole, gl.ARRAY_BUFFER, buffers[2], new Float32Array([-1, -1, 3, -1, -1, 3]), [[2, 0]], 8);

  /* Hai mặt thẻ là hai bức tranh vẽ bằng canvas, nên tên người dùng in được ngay lên thẻ. */
  const picture = document.createElement('canvas'); picture.width = FACE_WIDTH; picture.height = FACE_HEIGHT;
  const pen = picture.getContext('2d'), sharp = gl.getExtension('EXT_texture_filter_anisotropic'), textures = Array.from({ length: 4 }, () => gl.createTexture()), frames = [gl.createFramebuffer(), gl.createFramebuffer()];
  const setup = (slot, filter) => { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, textures[slot]); for (const [key, value] of [['MIN_FILTER', filter], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + key], value); };
  const upload = slot => { gl.activeTexture(gl.TEXTURE0 + slot); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture); gl.generateMipmap(gl.TEXTURE_2D); };
  [gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.LINEAR].forEach((filter, slot) => { setup(slot, filter); if (sharp && slot < 2) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4); });
  let art = badge; /** @type {(text: string, next?: CanvasImageSource | null) => void} */ const print = (text, next = art) => { art = next; paintFace(pen, { badge: art, name: text, family }); upload(0); };
  paintBack(pen, { family }); upload(1); print(name);

  let size = [0, 0], small = [0, 0], view = null, wall = null, dead = false, checked = false, areas = [], strength = .3;
  function check() {                       // chỉ hỏi kết quả dịch một lần, ngay trước khung hình đầu
    for (const { item } of programs) if (!gl.getProgramParameter(item, gl.LINK_STATUS)) throw new Error('Không dịch được chương trình vẽ thẻ: ' + (gl.getProgramInfoLog(item) || ''));
    gl.useProgram(solid.item); gl.uniform1i(spot(solid, 'front'), 0); gl.uniform1i(spot(solid, 'rear'), 1); gl.uniform4fv(spot(solid, 'panel'), PANELS); gl.uniform3f(spot(solid, 'eye'), ...CENTER, FAR); gl.uniform3fv(spot(solid, 'tint'), TINT); gl.uniform1fv(spot(solid, 'rough'), ROUGH); checked = true;
  }
  /** Khoen, thẻ và chìa lắc riêng quanh tâm khoen; dây đi thẳng từ điểm treo tới khoen. */
  function bodies(pose) {
    const x = CORD_LENGTH * Math.sin(pose.swing), y = CORD_LENGTH * (1 - Math.cos(pose.swing)) - pose.drop, place = (roll, pitch, yaw, ...rest) => chain(shift(x, y, 0), spin(2, roll), spin(0, pitch), spin(1, yaw), ...rest);
    return [place(pose.swing, 0, pose.yaw, shift(0, RING, 0)), place(pose.swing + (pose.tag + pose.key) * .3, pose.pitch * .5, pose.yaw + RING_LEAN * RAD), place(pose.swing + pose.tag, pose.pitch, pose.yaw, PLATE_HOOK), place(pose.swing + pose.key, pose.pitch, pose.yaw + pose.keyYaw, BLADE_HOOK)];
  }
  return {
    /** Kích thước ô vẽ (điểm CSS), vị trí tâm khoen trong ô, tỉ lệ, và mép hai phần trắng để cắt bóng. */
    resize({ w, h, x, y, scale = 1, ratio = 1, sheet, tab, shade = .3 }) {
      if (dead) return; const wide = Math.round(w * ratio), tall = Math.round(h * ratio); size = [w, h]; strength = shade; areas = [sheet, tab].map(area => area ? [area.x, area.y, area.w, area.r] : [0, 1e4, 1e4, 0]);
      if (canvas.width !== wide || canvas.height !== tall || !view) {
        canvas.width = wide; canvas.height = tall; small = [Math.ceil(w / 2.5), Math.ceil(h / 2.5)];
        frames.forEach((frame, i) => { gl.activeTexture(gl.TEXTURE2 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ...small, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textures[2 + i], 0); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      const near = 300, far = 1400, k = near / FAR, u = UNIT * scale, l = (-x / u - CENTER[0]) * k, r = ((w - x) / u - CENTER[0]) * k, t = (y / u - CENTER[1]) * k, b = ((y - h) / u - CENTER[1]) * k;
      view = times(new Float32Array([2 * near / (r - l), 0, 0, 0, 0, 2 * near / (t - b), 0, 0, (r + l) / (r - l), (t + b) / (t - b), (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]), shift(-CENTER[0], -CENTER[1], -FAR));
      // Cùng góc nhìn đó, nhưng mọi thứ đã bị ép lên tường theo hướng đèn.
      wall = times(view, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, ...SLANT, .001, 0, SLANT[0] * WALL, SLANT[1] * WALL, -WALL, 1]));
    },
    /** In tên mới lên mặt thẻ; ảnh Cò Vàng tới sau thì đưa thêm vào đây. */
    print,
    /** Đặt mọi thứ theo vị trí của chuyển động rồi vẽ. */
    draw(pose) {
      if (dead || !view) return; if (!checked) check(); const body = bodies(pose), all = new Float32Array(64); body.forEach((matrix, i) => all.set(matrix, i * 16));
      const begin = (program, frame, box) => { gl.useProgram(program.item); if (frame !== undefined) { gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, ...box); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); } };
      const everything = (program, matrix) => { gl.uniformMatrix4fv(spot(program, 'body'), false, all); gl.uniformMatrix4fv(spot(program, 'view'), false, matrix); gl.bindVertexArray(mesh); gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(whole); };
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0);
      begin(silhouette, frames[0], small); everything(silhouette, wall);
      for (const i of [0, 1]) { begin(blur, frames[1 - i], small); gl.uniform1i(spot(blur, 'source'), 2 + i); gl.uniform2f(spot(blur, 'pace'), i ? 0 : 1 / small[0], i ? 1 / small[1] : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      begin(cast, null, [canvas.width, canvas.height]); gl.uniform1i(spot(cast, 'source'), 2); gl.uniform2f(spot(cast, 'size'), ...size); gl.uniform4f(spot(cast, 'sheet'), ...areas[0]); gl.uniform4f(spot(cast, 'tab'), ...areas[1]); gl.uniform1f(spot(cast, 'strength'), strength); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); begin(solid); const home = undo(body[BLADE]); gl.uniformMatrix4fv(spot(solid, 'toKey'), false, times(home, body[PLATE])); gl.uniform3f(spot(solid, 'sunKey'), ...[0, 1, 2].map(i => home[i] * SUN[0] + home[4 + i] * SUN[1] + home[8 + i] * SUN[2])); everything(solid, view);
    },
    dispose() { if (dead) return; dead = true; programs.forEach(({ item }) => gl.deleteProgram(item)); buffers.forEach(item => gl.deleteBuffer(item)); [mesh, whole].forEach(item => gl.deleteVertexArray(item)); textures.forEach(item => gl.deleteTexture(item)); frames.forEach(item => gl.deleteFramebuffer(item)); },
  };
}
