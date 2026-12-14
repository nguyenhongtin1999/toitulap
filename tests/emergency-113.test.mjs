import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Thông tư 42/2026/TT-BYT (hiệu lực 01/11/2026): 113 tiếp nhận cấp cứu y tế, 115 vẫn dùng được trong giai đoạn chuyển tiếp.
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const files = ['content/quick-fixes.ts', 'content/incident-life-cases.ts', 'content/incident-obstacles.ts', 'content/incident-catalog.ts', 'content/library-articles.ts', 'content/library/tai-chinh.ts', 'content/library/suc-khoe.ts', 'content/library/nha-cua.ts', 'content/library/nau-an.ts', 'content/library/nang-suat.ts', 'content/library/ky-nang.ts', 'content/guides.ts', 'content/health-catalog.ts', 'lib/fix-tools.ts', 'components/health-more.tsx', 'components/health-records.tsx', 'components/health-workspace.tsx', 'components/incident-safety-panel.tsx'];

test('lời khuyên gọi cấp cứu nêu cả 113 và 115', () => {
  for (const file of files) {
    const text = read(file);
    assert.doesNotMatch(text, /[Gg]ọi (?:thêm )?115(?!\d| vẫn được|')/, file);
  }
  assert.match(read('content/quick-fixes.ts'), /gọi 113 hoặc 115/);
});

test('nút gọi và nhãn số khẩn cấp đã cập nhật', () => {
  assert.match(read('components/health-workspace.tsx'), /href="tel:115"[^]*href="tel:113"/);
  assert.match(read('components/incident-detail-page.tsx'), /'113':'công an, cấp cứu y tế'/);
  assert.match(read('components/fixes-workspace.tsx'), /113 công an và cấp cứu y tế/);
  assert.match(read('content/mood-catalog.ts'), /Từ 01\/11\/2026 cũng có thể gọi 113/);
  assert.match(read('components/incident-safety-panel.tsx'), /Thông tư 42\/2026\/TT-BYT/);
});
