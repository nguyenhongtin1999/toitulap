/* Chuyển động của thẻ chìa khoá ở trang Đăng nhập: rơi xuống, dây căng thì nảy, đung đưa rồi đứng yên; kéo để lắc, vuốt để xoay.
 * Chỉ là toán, không đụng tới màn hình, nên kiểm tra được bằng bài kiểm tra thường.
 * Đơn vị dài là "điểm thẻ" (thẻ rộng 106), góc tính bằng radian, thời gian bằng giây.
 * drop: cách chỗ nghỉ bao xa (âm là còn ở trên). swing: dây lắc sang bên. tag, key: thẻ và chìa lắc thêm quanh khoen.
 * pitch: ngửa ra trước sau. yaw: xoay quanh dây. keyYaw: chìa xoay lệch so với thẻ. */
/** Một điểm thẻ bằng bao nhiêu điểm ảnh CSS; độ dài dây tính từ chỗ treo tới tâm khoen (điểm thẻ). */
export const UNIT = .94, CORD_LENGTH = 118;
/** Mở trang: từ lúc thẻ ló ra khỏi mép trên tới lúc dây căng luôn đúng bấy nhiêu giây, dù chỗ treo cao hay thấp (máy có tai thỏ thì đường rơi dài hơn). */
export const FALL_TIME = .5;
/* Rơi như có không khí đỡ: càng nhanh càng bị cản (AIR), nên thẻ xuống đều tay chứ không lao xuống. RUN: lúc ló ra đã có sẵn bấy nhiêu phần tốc độ trung bình. */
const STEP = 1 / 240, GRAVITY = 1000, AIR = 2.4, RUN = .7, COAST = (1 - Math.exp(-AIR * FALL_TIME)) / AIR;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
/** Kéo xa bao nhiêu cũng không vượt giới hạn, càng gần giới hạn càng nặng tay. */
const soft = (value, limit) => limit * Math.tanh(value / limit);

/* Mỗi phần là một con lắc: w là nhịp riêng, z là độ tắt dần. Thẻ và chìa treo riêng trên khoen nên mỗi thứ lắc theo một nhịp. */
const SWING = { w: 3.9, z: .1 }, TAG = { w: 8.4, z: .24 }, KEY = { w: 6.6, z: .16 }, PITCH = { w: 6, z: .22 }, YAW = { w: 2.7, z: .34 }, KEY_YAW = { w: 5.6, z: .17 }, CORD = { w: 15, z: .46 };
const START = { drop: -330, swing: -.18, tag: .04, key: -.09, pitch: .07, yaw: -2.2 }, PUSH = { yaw: 2.4 };
const EDGE = .17, FLICK = 2.3;
const PARTS = ['drop', 'swing', 'tag', 'key', 'pitch', 'yaw', 'keyYaw'], ANGLES = ['swing', 'tag', 'key', 'pitch', 'keyYaw'];
const zero = () => Object.fromEntries(PARTS.map(part => [part, 0]));

/** calm: người dùng đã chọn Giảm chuyển động. Thẻ không tự rơi hay đung đưa; kéo thì thẻ đi theo tay, thả ra thì về chỗ ngay. */
export function createKeyTagMotion({ calm = false } = {}) {
  const s = zero(), v = zero();
  let hold = null, left = 0, quiet = 0, awake = false, weight = GRAVITY;
  const wake = () => { awake = true; quiet = 0; };
  /** Lực kéo về và lực cản của một con lắc. Biên độ đã nhỏ thì cản nhiều hơn, để thẻ dừng hẳn thay vì rung li ti mãi. */
  const back = ({ w, z }, part, pull = 1, reach = Math.sin(s[part])) => calm ? hold ? 0 : -(w * w * 9) * reach - 6 * w * v[part] : -w * w * pull * reach - 2 * z * (1 + 1.6 * Math.exp(-Math.hypot(reach, v[part] / w) / .035)) * w * v[part];
  // Nảy rất nhẹ thì coi như dây vẫn căng, để thẻ không rung quanh chỗ nghỉ.
  const slack = () => !calm && s.drop < 0 && (s.drop < -1.4 || Math.abs(v.drop) > 24);
  function advance(dt) {
    // Dây chùng thì rơi tự do; dây căng thì kéo lại như lò xo. pull là sức nặng thẻ cảm thấy: gần như không có khi đang rơi, rất lớn lúc dây giật.
    let fall;
    if (hold) fall = 420 * (hold.drop - s.drop) - 30 * v.drop;
    else if (slack()) fall = weight - AIR * v.drop;
    else fall = -CORD.w * CORD.w * s.drop - 2 * (calm ? 1 : CORD.z * (Math.abs(v.drop) < 24 ? 2.4 : 1)) * CORD.w * v.drop;
    if (hold || !slack()) weight = GRAVITY;
    const pull = hold ? 1 : slack() ? .02 : clamp(1 - fall / GRAVITY, 0, 2.2);
    let swing = back(SWING, 'swing', pull), pitch = back(PITCH, 'pitch', pull);
    // Thẻ treo sát mép phải màn hình: lắc sang phải quá đà thì bị ghìm dần để không khuất hẳn.
    if (!hold && s.swing > EDGE) swing -= 95 * (s.swing - EDGE) + 3 * v.swing;
    if (hold) { swing += 300 * (hold.swing - s.swing) - 26 * v.swing; pitch += 160 * (hold.pitch - s.pitch) - 14 * v.pitch; }
    const lag = calm ? 0 : swing, tag = back(TAG, 'tag', pull) - .42 * lag, key = back(KEY, 'key', pull) - .72 * lag;
    // Xoay quanh dây: vuốt mạnh thì quay nhiều vòng, chậm lại thì luôn về mặt trước.
    const yaw = hold ? 620 * (hold.yaw - s.yaw) - 46 * v.yaw : back(YAW, 'yaw'), keyYaw = clamp(back(KEY_YAW, 'keyYaw') - (calm ? 0 : .4 * yaw), -400, 400);
    for (const [part, push] of Object.entries({ drop: fall, swing, tag, key, pitch, yaw, keyYaw })) v[part] += push * dt;
    v.yaw = clamp(v.yaw, -30, 30);
    for (const part of PARTS) s[part] += v[part] * dt;
    for (const [part, most] of [['swing', 1.1], ['tag', 1], ['key', 1.1], ['pitch', .9], ['keyYaw', .8]]) if (Math.abs(s[part]) > most) { s[part] = clamp(s[part], -most, most); v[part] = 0; }
  }
  const still = () => Math.abs(s.drop) < .05 && Math.abs(v.drop) < .6 && ANGLES.every(part => Math.abs(s[part]) < .0022 && Math.abs(v[part]) < .016) && Math.abs(Math.sin(s.yaw / 2)) < .002 && Math.abs(v.yaw) < .016;
  const rest = () => { Object.assign(s, zero()); Object.assign(v, zero()); hold = null; awake = false; left = 0; };
  return {
    get awake() { return awake; }, get held() { return !!hold; },
    /** Vị trí hiện tại, đủ để vẽ một khung hình. */
    pose: () => ({ ...s }),
    rest,
    /** Rơi từ trên mép màn hình xuống. from: chỗ thẻ vừa ló ra khỏi mép (âm, điểm thẻ). */
    drop(from = START.drop) {
      rest(); if (calm) return; const far = Math.max(-from, 60), push = RUN * far / FALL_TIME;
      weight = (far - push * COAST) * AIR / (FALL_TIME - COAST); Object.assign(s, START, { drop: -far }); Object.assign(v, PUSH, { drop: push }); wake();
    },
    /** Bắt đầu cầm thẻ. */
    grab() { hold = { swing: s.swing, drop: Math.max(s.drop, -20), pitch: s.pitch, yaw: s.yaw, from: { swing: s.swing, yaw: s.yaw } }; wake(); },
    /** Ngón tay đã đi dx, dy (điểm thẻ, dy dương là xuống) kể từ lúc cầm. */
    drag(dx, dy) {
      if (!hold) return;
      hold.swing = clamp(hold.from.swing + soft(dx * .0052, .56), -.62, .62); hold.yaw = hold.from.yaw + dx * .0145;
      hold.drop = dy > 0 ? soft(dy * .5, 30) : soft(dy * .35, 14); hold.pitch = soft(-dy * .006, .42); wake();
    },
    /** Buông tay: giữ đà đang có, nhưng vuốt mạnh mấy cũng không hất thẻ lên quá cao. */
    release() { if (!hold) return; hold = null; v.swing = clamp(v.swing, -FLICK, FLICK); v.pitch = clamp(v.pitch, -FLICK, FLICK); wake(); },
    /** Chạm nhẹ một cái: thẻ giật mình lắc sang bên. side: -1 hoặc 1. */
    poke(side) { if (calm) return; hold = null; v.swing += 1.15 * side; v.yaw += 4.4 * side; v.pitch += 1.2; v.tag -= 1.4 * side; wake(); },
    /** Chạy thêm dt giây. Trả về true nếu còn chuyển động. */
    step(dt) {
      if (!awake) return false;
      left = Math.min(left + Math.max(0, dt), .1);
      while (left >= STEP) { advance(STEP); left -= STEP; }
      if (!hold && still()) { quiet += dt; if (quiet > .12) { rest(); return false; } } else quiet = 0;
      return true;
    },
  };
}
