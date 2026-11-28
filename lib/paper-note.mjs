export const NOTE_INKS = ['#283443', '#245a99', '#b84d4b', '#397653', '#8954a0'];
export const NOTE_HIGHLIGHTS = ['#f3d76a', '#acdcb6', '#f0b2cd'];
export const NOTE_MAX_TEXT = 2000;
export const NOTE_MAX_POINTS = 1600;
export const NOTE_MAX_STROKES = 48;
/** @returns {import('./paper-note-types').PaperNote} */
export function emptyPaperNote() {
  return { version: 1, title: '', runs: [], strokes: [], paper: 'butter', pattern: 'ruled', font: 'sans', size: 18, align: 'left' };
}
const object = v => !!v && typeof v === 'object' && !Array.isArray(v);
const finite = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
export function validPaperNote(v) {
  if (!object(v) || v.version !== 1 || typeof v.title !== 'string' || v.title.length > 80 ||
      !['butter', 'cream', 'rose', 'mint', 'sky'].includes(v.paper) || !['ruled', 'plain', 'grid'].includes(v.pattern) ||
      !['sans', 'serif', 'hand'].includes(v.font) || ![16, 18, 21].includes(v.size) || !['left', 'center', 'right'].includes(v.align) ||
      !Array.isArray(v.runs) || v.runs.length > 300 || !Array.isArray(v.strokes) || v.strokes.length > NOTE_MAX_STROKES) return false;
  if (!v.runs.every(r => object(r) && typeof r.text === 'string' && ['bold', 'italic', 'underline'].every(k => r[k] === undefined || typeof r[k] === 'boolean') &&
      (r.color === undefined || NOTE_INKS.includes(r.color)) && (r.highlight === undefined || NOTE_HIGHLIGHTS.includes(r.highlight))) ||
      v.runs.reduce((n, r) => n + r.text.length, 0) > NOTE_MAX_TEXT) return false;
  if (!v.strokes.every(s => object(s) && ['pen', 'marker'].includes(s.tool) && [...NOTE_INKS, ...NOTE_HIGHLIGHTS].includes(s.color) && finite(s.width, 2, 80) &&
      Array.isArray(s.points) && s.points.length > 0 && s.points.length <= NOTE_MAX_POINTS && s.points.every(p => Array.isArray(p) && p.length === 2 && finite(p[0], 0, 1000) && finite(p[1], 0, 3200))) ||
      v.strokes.reduce((n, s) => n + s.points.length, 0) > NOTE_MAX_POINTS) return false;
  return JSON.stringify(v).length <= 48000;
}
export const paperNoteText = note => note.runs.map(r => r.text).join('');
// Preserve a complete handoff in a paper draft; reject oversized input rather than clipping it.
export function paperNoteCapture(title,body){
 if(typeof title!=='string'||!title.trim()||typeof body!=='string'||!body.trim())return null;
 const note={...emptyPaperNote(),title,runs:[{text:body}]};return validPaperNote(note)?note:null;
}
export const paperNoteSummary = note => note.title.trim() || paperNoteText(note).trim().split('\n')[0].slice(0, 120) || 'Bản phác thảo';
export const paperNoteHasContent = note => !!(note.title.trim() || paperNoteText(note).trim() || note.strokes.length);
export function noteStrokePath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M${points[0][0]},${points[0][1]}l.1,.1`;
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 1; i < points.length - 1; i++) d += `Q${points[i][0]},${points[i][1]} ${(points[i][0] + points[i + 1][0]) / 2},${(points[i][1] + points[i + 1][1]) / 2}`;
  return d + `L${points.at(-1)[0]},${points.at(-1)[1]}`;
}
/** @param {import('./paper-note-types').NoteStroke} stroke @param {import('./paper-note-types').NotePoint} point */
export function strokeTouches(stroke, point, radius = 24) {
  const distance = (a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], length = dx * dx + dy * dy;
    const t = length ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / length)) : 0;
    return Math.hypot(point[0] - a[0] - t * dx, point[1] - a[1] - t * dy);
  };
  return stroke.points.some((p, i) => distance(p, stroke.points[Math.min(i + 1, stroke.points.length - 1)]) <= radius + stroke.width / 2);
}
