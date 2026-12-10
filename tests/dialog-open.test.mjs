import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('Mở tấm: tiêu điểm đầu tiên không cuộn trang khi tấm còn đang trượt lên (lỗi giật trang trên iPhone)', () => {
  const dialog = src('components/life-dialog.tsx');
  assert.match(dialog, /\(initial\|\|section\)\?\.focus\(\{preventScroll:true\}\)/, 'mọi tấm đều chặn cuộn khi nhận tiêu điểm');
  assert.doesNotMatch(dialog, /preventScroll:className/, 'không còn danh sách riêng từng tấm');
  assert.match(dialog, /if\(window\.scrollY!==pageY\)window\.scrollTo\(window\.scrollX,pageY\)/, 'trình duyệt cũ vẫn cuộn thì trả trang về chỗ cũ');
  assert.match(dialog, /kept\.forEach\(\(\[element,top\]\)=>\{if\(element&&element\.scrollTop!==top\)element\.scrollTop=top;\}\)/);
  // Hiệu ứng trượt lên của Motionary vẫn giữ.
  assert.match(src('app/motion.css'), /\.life-editor:not\(\[data-closing\]\)\) \{\n\s*animation: mo-sheet-in/);
});
