import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyPaperNote, noteStrokePath, paperNoteHasContent, paperNoteSummary, strokeTouches, validPaperNote } from '../lib/paper-note.mjs';
import { validTaskRecord } from '../lib/task-records.mjs';
import { applyTaskAction } from '../lib/task-board.ts';
import { normalizeRecords } from '../lib/account-data.mjs';
import { parseBackup } from '../lib/backup-records.mjs';

const paper = () => ({ ...emptyPaperNote(), title: 'Một góc sáng tạo', paper: 'mint', font: 'serif', runs: [{ text: 'Thử một ý tưởng mới. ', bold: true, color: '#245a99' }, { text: 'Giữ lại điều hay.', italic: true, underline: true, highlight: '#f3d76a' }], strokes: [{ tool: 'pen', color: '#283443', width: 8, points: [[100, 500], [140, 550], [200, 500]] }, { tool: 'marker', color: '#f0b2cd', width: 46, points: [[150, 200], [650, 200]] }] });
const task = note => ({ id: 'idea-paper', text: paperNoteSummary(note), notes: 'Thử một ý tưởng mới.', createdAt: '20:30', promoted: false, done: false, kind: 'idea', paper: note });

test('rich note survives task edits, account normalization and backup without losing drawing or styles', () => {
  const note = paper(), record = task(note);
  assert.equal(validTaskRecord(record), true);
  const saved = applyTaskAction([], { type: 'save', item: record }).items;
  const normalized = normalizeRecords({ 'ttl-os-quick-captures': JSON.stringify(saved) });
  assert.deepEqual(JSON.parse(normalized['ttl-os-quick-captures'])[0].paper, note);
  const backup = parseBackup(JSON.stringify({ app: 'Tôi Tự Lập', formatVersion: 1, data: normalized }));
  assert.deepEqual(JSON.parse(backup.candidates[0].value)[0].paper, note);
  const restored = applyTaskAction(applyTaskAction(saved, { type: 'trash', id: record.id }).items, { type: 'restore', id: record.id }).items;
  assert.deepEqual(restored[0].paper, note);
});

test('legacy notes remain valid; drawing-only notes get a usable summary', () => {
  assert.equal(validTaskRecord({ id: 'old', text: 'Bản cũ', createdAt: '09:00' }), true);
  assert.equal(paperNoteHasContent(emptyPaperNote()), false);
  const sketch = { ...emptyPaperNote(), strokes: paper().strokes };
  assert.equal(paperNoteHasContent(sketch), true);
  assert.equal(paperNoteSummary(sketch), 'Bản phác thảo');
  assert.equal(validPaperNote(sketch), true);
});

test('import rejects malformed drawings, out-of-range geometry, unsupported style and oversized text', () => {
  for (const broken of [
    { ...paper(), size: 200 }, { ...paper(), title: 'x'.repeat(81) },
    { ...paper(), runs: [{ text: 'x'.repeat(2001) }] },
    { ...paper(), runs: [{ text: 'hello', color: 'url(javascript:alert(1))' }] },
    { ...paper(), strokes: [{ ...paper().strokes[0], points: [[Infinity, 1]] }] },
    { ...paper(), strokes: [{ ...paper().strokes[0], points: [[1001, 1]] }] },
    { ...paper(), strokes: [{ ...paper().strokes[0], points: Array.from({ length: 1601 }, () => [2, 3]) }] },
    { ...paper(), strokes: Array.from({ length: 49 }, () => paper().strokes[0]) },
  ]) {
    assert.equal(validPaperNote(broken), false);
    assert.equal(validTaskRecord(task(broken)), false);
    assert.throws(() => applyTaskAction([], { type: 'save', item: task(broken) }));
    assert.deepEqual(normalizeRecords({ 'ttl-os-quick-captures': JSON.stringify([task(broken)]) }), {});
  }
  const literalText = { ...emptyPaperNote(), runs: [{ text: '<script>alert(1)</script>' }] };
  assert.equal(validPaperNote(literalText), true, 'Plain text is displayed as text, with no HTML document stored');
});

test('eraser intersects line segments, including sparse points, without deleting a distant stroke', () => {
  const stroke = { tool: 'pen', color: '#283443', width: 8, points: [[100, 100], [900, 100]] };
  assert.equal(strokeTouches(stroke, [500, 110]), true);
  assert.equal(strokeTouches(stroke, [500, 300]), false);
  assert.equal(strokeTouches({ ...stroke, points: [[100, 100]] }, [110, 100]), true);
  assert.equal(noteStrokePath([[1, 2]]), 'M1,2l.1,.1');
});
