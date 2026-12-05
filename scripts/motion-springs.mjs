#!/usr/bin/env node
// Sinh app/motion-springs.css: các đường cong lò xo kiểu SwiftUI dưới dạng CSS linear().
// Công thức lò xo giống Motionary (MIT, © 2026 Feiyu (Alan) Chang, web/src/kit/spring.ts):
// spring(response, dampingFraction) là lò xo khối lượng 1, độ cứng (2π/response)², giảm chấn 4π·damping/response.
// Chạy: node scripts/motion-springs.mjs  (ghi đè app/motion-springs.css)
import { writeFileSync } from 'node:fs';

export function springAt(t, response, damping) {
  if (t <= 0) return 0;
  const w0 = (2 * Math.PI) / Math.max(response, 0.01), z = damping;
  if (z < 1) {
    const wd = w0 * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t));
  }
  if (z === 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  const s = Math.sqrt(z * z - 1), r1 = -w0 * (z - s), r2 = -w0 * (z + s);
  return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
}

// Thời gian lắng: lúc biên độ dao động còn dưới 0,2% và không vượt lại nữa.
export function settleTime(response, damping, tolerance = 0.002) {
  let last = 0;
  for (let t = 0; t < 4; t += 0.001) if (Math.abs(1 - springAt(t, response, damping)) > tolerance) last = t;
  return Math.ceil((last + 0.001) * 100) / 100;
}

export function springLinear(response, damping, points = 32) {
  const d = settleTime(response, damping), out = [];
  for (let i = 0; i <= points; i++) {
    const v = i === points ? 1 : springAt((d * i) / points, response, damping);
    out.push(String(Math.round(v * 1000) / 1000));
  }
  return { duration: Math.round(d * 1000), linear: `linear(${out.join(', ')})` };
}

// Mỗi đường cong lấy đúng thông số của hiệu ứng Motionary tương ứng; fallback là cubic-bezier gần đúng.
export const SPRINGS = [
  ['press', 0.35, 0.6, 'buttons.press-scale: nhả nút, nảy quá ~103% rồi về', 'cubic-bezier(.34,1.56,.64,1)'],
  ['toast', 0.45, 0.72, 'feedback.toast: thông báo trượt vào, rõ dần từ mờ', 'cubic-bezier(.3,1.35,.6,1)'],
  ['sheet', 0.42, 0.82, 'navigation.bottom-sheet: tấm trượt lên và dừng đúng chỗ', 'cubic-bezier(.25,1.15,.5,1)'],
  ['stagger', 0.5, 0.82, 'morph.staggered-transition: thẻ lần lượt hiện', 'cubic-bezier(.25,1.12,.5,1)'],
  ['digits', 0.6, 0.85, 'text.numeric-counter: con số cuộn khi đổi (bounce 0.15)', 'cubic-bezier(.25,1.08,.5,1)'],
  ['fill', 0.35, 0.75, 'inputs.todo-check: vòng tròn đổ đầy', 'cubic-bezier(.3,1.3,.6,1)'],
  ['stamp', 0.4, 0.7, 'inputs.todo-check: dấu tích đóng xuống 180% → 100%', 'cubic-bezier(.3,1.4,.6,1)'],
  ['bouncy', 0.5, 0.7, 'inputs.checkbox-draw, feedback.success-check: nén rồi bật lại', 'cubic-bezier(.3,1.45,.6,1)'],
  ['pill', 0.4, 0.8, 'showcase.finance-card: viên chọn khoảng thời gian trượt', 'cubic-bezier(.25,1.2,.5,1)'],
  ['flip', 0.6, 0.78, 'showcase.finance-card: lật thẻ 180°', 'cubic-bezier(.3,1.25,.55,1)'],
  ['agenda', 0.45, 0.78, 'showcase.calendar-agenda: khung giờ giãn ra, khung khác co lại', 'cubic-bezier(.3,1.25,.55,1)'],
  ['cardflip', 0.7, 0.78, 'cards.flip: thẻ ghi nhớ lật 180°, luôn quay cùng một chiều', 'cubic-bezier(.3,1.22,.55,1)'],
  ['wallet', 0.5, 0.8, 'cards.wallet-stack: thẻ trượt lên đầu, thẻ khác xếp gọn xuống đáy', 'cubic-bezier(.25,1.2,.5,1)'],
  ['notify', 0.5, 0.78, 'cards.notification-stack: chồng thông báo xoè thành danh sách', 'cubic-bezier(.3,1.25,.55,1)'],
  ['reward', 0.62, 0.7, 'cards.stamp-card: thẻ đủ dấu lật sang mặt thưởng', 'cubic-bezier(.3,1.4,.6,1)'],
  ['accordion', 0.5, 0.82, 'cards.accordion: thẻ giãn ra, thẻ khác nhường chỗ', 'cubic-bezier(.25,1.12,.5,1)'],
  ['bento', 0.5, 0.8, 'cards.bento-expand: ô chọn lớn lên, ô khác thu thành dải', 'cubic-bezier(.25,1.2,.5,1)'],
];

export function css() {
  const rows = SPRINGS.map(([name, r, z, note, fallback]) => ({ name, r, z, note, fallback, ...springLinear(r, z) }));
  return `/* Sinh tự động bởi scripts/motion-springs.mjs, không sửa tay.
   Lò xo kiểu SwiftUI theo thông số của Motionary (https://github.com/alanfeiyuchang/motionary-ios-animations),
   MIT License, Copyright (c) 2026 Feiyu (Alan) Chang. Trình duyệt chưa có linear() dùng cubic-bezier gần đúng. */
:root {
${rows.map(x => `  /* ${x.note} · spring(${x.r}, ${x.z}) */\n  --mo-${x.name}: ${x.fallback};\n  --mo-${x.name}-dur: ${x.duration}ms;`).join('\n')}
}
@supports (transition-timing-function: linear(0, 1)) {
  :root {
${rows.map(x => `    --mo-${x.name}: ${x.linear};`).join('\n')}
  }
}
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync(new URL('../app/motion-springs.css', import.meta.url), css());
  for (const [name, r, z] of SPRINGS) console.log(name, springLinear(r, z).duration + 'ms');
}
