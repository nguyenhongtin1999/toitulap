import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('Mở tấm: trang không bị kéo lên rồi giật về khi tấm đang trượt lên (lỗi trên iPhone)', () => {
  const dialog = src('components/life-dialog.tsx');
  assert.match(dialog, /\(initial\|\|section\)\?\.focus\(\{preventScroll:true\}\)/, 'mọi tấm đều chặn cuộn khi nhận tiêu điểm');
  assert.doesNotMatch(dialog, /preventScroll:className/, 'không còn danh sách riêng từng tấm');
  assert.match(dialog, /if\(window\.scrollY!==pageY\)window\.scrollTo\(window\.scrollX,pageY\)/, 'trình duyệt cũ vẫn cuộn thì trả trang về chỗ cũ');
  assert.match(dialog, /kept\.forEach\(\(\[element,top\]\)=>\{if\(element&&element\.scrollTop!==top\)element\.scrollTop=top;\}\)/);
  assert.match(dialog, /host\.addEventListener\('scroll',hold,\{passive:true\}\)/, 'giữ khung đứng yên trong lúc tấm trượt lên');
  assert.match(dialog, /host\.removeEventListener\('scroll',hold\)/);
  assert.match(dialog, /previous\.focus\(\{preventScroll:true\}\)/, 'đóng tấm cũng không kéo trang');
  // Tấm đang trượt bị cắt gọn trong lớp nền; khung app không cuộn được nên không có gì để kéo lên.
  assert.match(src('app/life-tools.css'), /\.life-editor-backdrop\{[^}]*overflow:clip;contain:paint;/);
  const globals = src('app/globals.css');
  assert.match(globals, /\.iphone-shell \{\n  position: relative;[^}]*overflow: hidden;[^}]*overflow: clip;/, 'khung app: clip sau hidden cho trình duyệt cũ');
  assert.match(globals, /\.sheet-backdrop \{\n  position: absolute;\n  z-index: 260;\n  inset: 0;\n  overflow: clip;\n  contain: paint;/);
  assert.match(src('app/screen-lock.css'), /\.secure-pin-help-backdrop \{[^}]*overflow: clip; contain: paint;/);
  // Hiệu ứng trượt lên của Motionary vẫn giữ.
  assert.match(src('app/motion.css'), /\.life-editor:not\(\[data-closing\]\)\) \{\n\s*animation: mo-sheet-in/);
});
