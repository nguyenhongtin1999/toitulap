// Xem nhanh, mặt bàn (Mẫu 62.2 ghép 62.2.2, 62.2.11 và 62.2.18): chạm một đồ vật thì đồ vật được rọi vầng sáng ấm,
// các nút thao tác xoè ra cạnh đồ vật và một tờ phiếu in ra từ khe dưới mặt bàn.
// File này giữ phần không vẽ: vùng chạm của đồ vật, các nút của từng góc và cách xếp nút sao cho không đè lên đồ vật.

/** Khung nhìn của mặt bàn (đơn vị SVG). */
export const DESK_VB = { w: 382, h: 320 } as const;
export type DeskBox = readonly [number, number, number, number];
/** Vùng chạm [x, y, rộng, cao] của từng đồ vật, kể cả nhãn tên bên dưới; vùng chạm không chồng lên nhau và không chạm nhãn của góc khác. */
export const DESK_HIT: Record<string, DeskBox> = {
  day: [12, 8, 140, 126], growth: [198, 240, 68, 78], connect: [176, 10, 56, 112], mood: [282, 141, 90, 89],
  money: [14, 136, 116, 86], care: [146, 136, 122, 78], notes: [262, 10, 108, 116],
  home: [12, 228, 78, 90], travel: [98, 226, 92, 88], fixes: [272, 240, 104, 78],
};

/** Các hàng đồ vật theo thứ tự đọc (trái sang phải, trên xuống dưới) khi bàn đủ mười món. */
export const DESK_ROWS: readonly (readonly string[])[] = [['day', 'connect', 'notes'], ['money', 'care', 'mood'], ['home', 'travel', 'growth', 'fixes']];
/** Tâm nhãn của từng hàng; đồ vật lên hàng trên thì dời theo chênh lệch này nên vẫn cách nhãn như cũ. */
const ROW_LINE = [114, 214, 304] as const;
/** Dải dọc của từng hàng: khi bàn đã xếp lại, vùng chạm cắt theo dải để hai hàng không chồng lên nhau. */
const ROW_BAND = [[8, 134], [136, 226], [228, 318]] as const;
/** Góc không có mục cần để ý (Tâm trạng) nên nhãn không mang số đỏ. */
const NO_BADGE = new Set(['mood']);
/** Khoảng hở tối thiểu (đơn vị SVG) giữa vùng chạm của hai món, và giữa món với mép bàn, khi xếp lại một hàng; vùng chạm đã rộng hơn hình nên hình vẫn cách xa hơn. */
const GAP_MIN = 4;

export type DeskTag = { tag: readonly [number, number]; name: string };
/** Chỗ của một đồ vật: vùng chạm, tâm nhãn và độ dời của hình so với chỗ gốc. */
export type DeskSpot = { hit: DeskBox; tag: readonly [number, number]; dx: number; dy: number };

/**
 * Chỗ của từng đồ vật khi có góc bị ẩn: các món còn lại lần lượt dồn lên lấp chỗ trống theo thứ tự đọc của bàn
 * (hàng trên 3 món, hàng giữa 3 món, hàng dưới 4 món; hàng không đủ bề ngang thì món cuối xuống hàng sau).
 * Bàn đủ mười món giữ nguyên chỗ gốc. Khi đã xếp lại, mỗi hàng dàn đều các món, khoảng hở hai bên bằng khoảng hở giữa các món;
 * đồ vật giữ cỡ thật, chỉ dời, nhãn đi theo đồ vật. Mặt bàn giữ nguyên cỡ: còn hai hàng thì dàn đều theo chiều cao
 * (khoảng trống trên, giữa và dưới bằng nhau), còn một hàng thì đặt giữa bàn.
 * Bề ngang của một món gồm cả nhãn và số đỏ, tính theo bề ngang thật của mặt bàn (px) vì nhãn giữ cỡ chữ cố định.
 */
export function deskLayout(shown: readonly string[], tags: Readonly<Record<string, DeskTag>>, stageW = 378): Record<string, DeskSpot> {
  const unit = DESK_VB.w / stageW, small = stageW <= 360;
  const span = (key: string): readonly [number, number] => {
    const [x, , w] = DESK_HIT[key], { tag: [tx], name } = tags[key];
    const half = (name.length * (small ? 7.1 : 7.4) + (small ? 16 : 20)) * unit / 2, badge = NO_BADGE.has(key) ? 0 : (small ? 11 : 14) * unit;
    return [Math.min(x, tx - half), Math.max(x + w, tx + half + badge)];
  };
  const width = (key: string) => { const [a, b] = span(key); return b - a; };
  const homeRow = (key: string) => DESK_ROWS.findIndex(row => row.includes(key));
  const rows: string[][] = [];
  for (const key of DESK_ROWS.flat()) {
    if (!shown.includes(key) || !tags[key]) continue;
    const row = rows[rows.length - 1], cap = DESK_ROWS[rows.length - 1]?.length ?? 0;
    const room = !!row && [...row, key].reduce((sum, other) => sum + width(other), 0) + (row.length + 2) * GAP_MIN <= DESK_VB.w;
    if (row && row.length < cap && room) row.push(key); else rows.push([key]);
  }
  const same = rows.map((row, r) => row.length === DESK_ROWS[r]?.length && row.every((key, i) => key === DESK_ROWS[r][i]));
  const spots: Record<string, DeskSpot> = {};
  if (rows.length === DESK_ROWS.length && same.every(Boolean)) {
    for (const row of rows) for (const key of row) spots[key] = { hit: DESK_HIT[key], tag: tags[key].tag, dx: 0, dy: 0 };
    return spots;
  }
  rows.forEach((row, r) => {
    const gap = (DESK_VB.w - row.reduce((sum, key) => sum + width(key), 0)) / (row.length + 1), [top, bottom] = ROW_BAND[Math.min(r, ROW_BAND.length - 1)];
    let left = gap;
    for (const key of row) {
      const [x, y, w, h] = DESK_HIT[key], [tx, ty] = tags[key].tag;
      const dx = same[r] ? 0 : left - span(key)[0], dy = ROW_LINE[Math.min(r, ROW_LINE.length - 1)] - ROW_LINE[homeRow(key)];
      left += width(key) + gap;
      const y0 = Math.max(y + dy, top), y1 = Math.min(y + h + dy, bottom);
      spots[key] = { hit: [x + dx, y0, w, y1 - y0], tag: [tx + dx, ty + dy], dx, dy };
    }
  });
  // Ít hàng hơn: hai hàng thì dàn theo chiều cao bàn, khoảng trống trên, giữa các hàng và dưới bằng nhau; một hàng thì đặt
  // lệch lên (trống trên một phần, dưới ba phần) như đồ để sát mép trong của bàn, phía dưới còn chỗ cho nút thao tác.
  if (rows.length < 3) {
    const extent = rows.map(row => { const boxes = row.map(key => spots[key].hit); return [Math.min(...boxes.map(box => box[1])), Math.max(...boxes.map(box => box[1] + box[3]))]; });
    const free = DESK_VB.h - extent.reduce((sum, [top, bottom]) => sum + bottom - top, 0), room = rows.length === 1 ? free / 4 : free / 3;
    let next = room;
    rows.forEach((row, r) => {
      const lift = Math.round(next - extent[r][0]);
      next += extent[r][1] - extent[r][0] + room;
      for (const key of row) { const { hit: [x, y, w, h], tag: [tx, ty], dx, dy } = spots[key]; spots[key] = { hit: [x, y + lift, w, h], tag: [tx, ty + lift], dx, dy: dy + lift }; }
    });
  }
  return spots;
}

export type RingQuick = { app: string; key: string; label: string };
/**
 * Nút quanh đồ vật của từng góc: nút đầu mở ứng dụng chính (ứng dụng đầu tiên có trong máy), tiếp theo là hai việc làm ngay
 * lấy từ tác vụ nhanh sẵn có của ứng dụng, cuối cùng là Cả góc. Bản Google Play vẽ hộp cơm ở góc Chăm sóc nên mở Ăn uống trước.
 */
export const DESK_RING: Record<string, { main: readonly string[]; play?: readonly string[]; quick: readonly RingQuick[] }> = {
  day: { main: ['today', 'tasks', 'calendar'], quick: [{ app: 'calendar', key: 'new', label: 'Thêm lời nhắc' }, { app: 'tasks', key: 'mine', label: 'Việc của tôi' }] },
  growth: { main: ['growth', 'habits'], quick: [{ app: 'growth', key: 'cards', label: 'Ôn thẻ' }, { app: 'growth', key: 'goals', label: 'Mục tiêu' }] },
  connect: { main: ['people', 'explore', 'message'], quick: [{ app: 'people', key: 'new', label: 'Thêm người' }, { app: 'people', key: 'dates', label: 'Ngày quan trọng' }] },
  mood: { main: ['mood'], quick: [{ app: 'mood', key: 'feelings', label: 'Gọi tên cảm xúc' }, { app: 'mood', key: 'relax', label: 'Nghỉ một nhịp' }] },
  money: { main: ['money', 'shopping'], quick: [{ app: 'money', key: 'cash', label: 'Thu chi' }, { app: 'money', key: 'budget', label: 'Ngân sách' }] },
  care: { main: ['health', 'meal', 'clothing'], play: ['meal', 'health', 'clothing'], quick: [{ app: 'meal', key: 'plan', label: 'Lên bữa ăn' }, { app: 'health', key: 'daily', label: 'Chăm mình' }] },
  notes: { main: ['notes', 'journal', 'reflect'], quick: [{ app: 'notes', key: 'new', label: 'Viết ghi chú' }, { app: 'journal', key: 'new', label: 'Viết nhật ký' }] },
  home: { main: ['homecare', 'laundry'], quick: [{ app: 'homecare', key: 'clean', label: 'Dọn một góc' }, { app: 'homecare', key: 'essentials', label: 'Đồ thiết yếu' }] },
  travel: { main: ['transport', 'pack', 'documents'], quick: [{ app: 'transport', key: 'prepare', label: 'Trước khi đi' }, { app: 'documents', key: 'vault', label: 'Tủ giấy tờ' }] },
  fixes: { main: ['fixes', 'incident'], quick: [{ app: 'incident', key: 'search', label: 'Tìm tình huống' }, { app: 'incident', key: 'help', label: 'Danh bạ trợ giúp' }] },
};

/** r, l: nút xếp thành cột hơi cong bên phải hoặc bên trái đồ vật, nhãn quay ra ngoài; a, b: hàng phía trên hoặc phía dưới, nhãn nằm dưới nút. */
export type RingSide = 'r' | 'l' | 'a' | 'b';
/** cell: bề ngang tối đa của nhãn khi nút xếp thành hàng (px). */
export type RingSlot = { x: number; y: number; side: RingSide; cell?: number };
/** Nút tròn 50px; các khoảng cách tính bằng px trên màn hình. */
export const RING = { button: 50, gap: 6, step: 56, bulge: 14, pad: 4, near: 8, rowLabel: 76, line: 17 } as const;
/** Bề ngang ước lượng của nhãn (chữ 12,5px đậm, đệm 9px mỗi bên), lấy rộng tay để nhãn không bị cắt. */
export const ringLabelWidth = (text: string) => Math.ceil(text.length * 7.4 + 18);
/** Số dòng của nhãn khi bị giới hạn bề ngang cell (px): xuống dòng theo từ, mỗi chữ tính rộng tay 8,5px, khoảng trắng 3,5px; dấu cách không ngắt (\u00a0) giữ hai từ trên cùng một dòng. */
export function ringLabelLines(text: string, cell: number) {
  const room = cell - 18; let lines = 1, used = -1;
  for (const word of text.split(' ')) { const width = word.length * 8.5; if (used >= 0 && used + 3.5 + width > room) { lines += 1; used = width; } else used = used < 0 ? width : used + 3.5 + width; }
  return lines;
}

/**
 * Vị trí tâm từng nút (px, tính từ góc trên bên trái mặt bàn) cho mặt bàn rộng stageW px.
 * Ưu tiên cột ở bên còn rộng hơn; hai bên đều chật (đồ vật ở giữa, nhãn dài) thì xếp hàng phía dưới với đồ vật ở nửa trên,
 * phía trên với đồ vật ở nửa dưới; nhãn của hàng tự xuống dòng khi dài.
 */
export function ringLayout(stageW: number, hit: DeskBox, labels: readonly string[]): RingSlot[] {
  const { button, gap, step, bulge, pad, near, rowLabel, line } = RING, r = button / 2, s = stageW / DESK_VB.w, stageH = stageW * DESK_VB.h / DESK_VB.w;
  const [x, y, w, h] = hit.map(v => v * s), n = labels.length, widths = labels.map(ringLabelWidth), round = (p: RingSlot): RingSlot => ({ ...p, x: Math.round(p.x), y: Math.round(p.y) });
  const bend = (i: number) => (i > 0 && i < n - 1 ? bulge : 0);
  const span = (n - 1) * step, top = Math.min(Math.max(y + h / 2 - span / 2, r + pad), stageH - r - pad - span);
  const order: ('r' | 'l')[] = stageW - (x + w) >= x ? ['r', 'l'] : ['l', 'r'];
  for (const side of order) {
    const slots = widths.map((_, i): RingSlot => ({ x: side === 'r' ? x + w + near + r + bend(i) : x - near - r - bend(i), y: top + i * step, side }));
    if (slots.every((p, i) => (side === 'r' ? p.x + r + gap + widths[i] <= stageW - pad : p.x - r - gap - widths[i] >= pad))) return slots.map(round);
  }
  // Hàng: nhãn dưới nút, tự xuống dòng; lấy nhãn rộng nhất còn vừa mặt bàn, màn hẹp thì thu hẹp nhãn và làm phẳng vòng cung.
  let best: RingSlot[] = [], bestTall = 0;
  for (const cellMax of [100, 88, rowLabel, 64, 56]) for (const curve of [bulge, 0]) {
    const cell = widths.map(v => Math.min(v, cellMax)), half = cell.map(v => Math.max(r, v / 2));
    const gaps = cell.slice(1).map((v, i) => Math.max(button + 6, (cell[i] + v) / 2 + 6)), total = gaps.reduce((a, b) => a + b, 0);
    const left = Math.min(Math.max(x + w / 2 - total / 2, pad + half[0]), stageW - pad - half[n - 1] - total);
    const xs = gaps.reduce((list, g) => [...list, list[list.length - 1] + g], [left]);
    const labelH = Math.max(...labels.map(text => ringLabelLines(text, cellMax))) * line + 6, below = y + h + near + r, above = y - near - labelH - 4 - r;
    const fitsBelow = below + curve + r + 4 + labelH <= stageH - pad, fitsAbove = above - curve - r >= pad;
    const side: RingSide = y + h / 2 < stageH / 2 ? (fitsBelow || !fitsAbove ? 'b' : 'a') : (fitsAbove || !fitsBelow ? 'a' : 'b');
    const lift = (i: number) => (i > 0 && i < n - 1 ? curve : 0);
    best = xs.map((cx, i) => round({ x: cx, y: side === 'b' ? below + lift(i) : above - lift(i), side, cell: cellMax })); bestTall = labelH;
    if (xs[0] - half[0] >= pad - 0.5 && xs[n - 1] + half[n - 1] <= stageW - pad + 0.5 && (fitsBelow || fitsAbove)) return best;
  }
  // Không cách nào vừa hẳn (màn quá hẹp, hoặc đồ vật đứng giữa bàn khi chỉ còn vài món): giữ cả nút lẫn nhãn trong mặt bàn,
  // chấp nhận nhãn đè lên một phần đồ vật.
  const lowest = Math.round(stageH - pad - r - 4 - bestTall);
  return best.map(p => ({ ...p, y: Math.max(Math.min(p.y, lowest), r + pad) }));
}
