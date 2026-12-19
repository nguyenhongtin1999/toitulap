"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import {useSystemBack} from './use-system-back';
import { createPortal } from 'react-dom';
import { AlignCenter, AlignLeft, AlignRight, Bold, Check, Eraser, Highlighter, Italic, MoreHorizontal, Paintbrush, Pencil, Redo2, Smile, Type, Underline, Undo2, X } from 'lucide-react';
import { NOTE_HIGHLIGHTS, NOTE_INKS, NOTE_MAX_POINTS, NOTE_MAX_STROKES, NOTE_MAX_TEXT, noteStrokePath, paperNoteHasContent, paperNoteText, strokeTouches, validPaperNote } from '../lib/paper-note.mjs';
import type { NotePoint, NoteRun, NoteStroke, PaperNote } from '../lib/paper-note-types';

const PAPERS = [{ id: 'butter', name: 'Vàng', color: '#f6e59c' }, { id: 'cream', name: 'Kem', color: '#f8f4e8' }, { id: 'rose', name: 'Hồng', color: '#f5d4da' }, { id: 'mint', name: 'Xanh lá', color: '#d9e8cf' }, { id: 'sky', name: 'Xanh trời', color: '#d6e4f1' }] as const;
const FONTS = { sans: 'inherit', serif: 'Georgia, "Times New Roman", serif', hand: '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive' };
const INK_NAMES = ['Mực đen', 'Mực xanh', 'Mực đỏ', 'Mực xanh lá', 'Mực tím'];
const MARKER_NAMES = ['Vàng', 'Xanh lá', 'Hồng'];
const EMOJIS = ['💡', '✨', '⭐', '🌿', '🔥', '❤️'];
const MAX_HISTORY = 35;

function runStyle(run: NoteRun): CSSProperties {
  return { fontWeight: run.bold ? 700 : undefined, fontStyle: run.italic ? 'italic' : undefined, textDecoration: run.underline ? 'underline' : undefined, color: run.color, backgroundColor: run.highlight };
}

// Restore only typed text and allowlisted styling. Neither pasted nor saved HTML is inserted.
function writeRuns(editor: HTMLElement, runs: NoteRun[]) {
  const fragment = document.createDocumentFragment();
  for (const run of runs) {
    const span = document.createElement('span');
    span.textContent = run.text;
    if (run.bold) span.style.fontWeight = '700';
    if (run.italic) span.style.fontStyle = 'italic';
    if (run.underline) span.style.textDecoration = 'underline';
    if (run.color && NOTE_INKS.includes(run.color)) span.style.color = run.color;
    if (run.highlight && NOTE_HIGHLIGHTS.includes(run.highlight)) span.style.backgroundColor = run.highlight;
    fragment.appendChild(span);
  }
  editor.replaceChildren(fragment);
}

function cssColor(value: string, allowed: string[]) {
  if (allowed.includes(value)) return value;
  const rgb = value.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/);
  if (!rgb) return undefined;
  const hex = '#' + rgb.slice(1).map(n => Number(n).toString(16).padStart(2, '0')).join('');
  return allowed.includes(hex) ? hex : undefined;
}

function readRuns(editor: HTMLElement): NoteRun[] {
  const runs: NoteRun[] = [];
  const append = (text: string, style: Omit<NoteRun, 'text'>) => {
    if (!text) return;
    const previous = runs.at(-1);
    if (previous && JSON.stringify({ ...previous, text: '' }) === JSON.stringify({ ...style, text: '' })) previous.text += text;
    else runs.push({ ...style, text });
  };
  const visit = (node: Node, inherited: Omit<NoteRun, 'text'>) => {
    if (node.nodeType === Node.TEXT_NODE) { append((node.textContent || '').replace(/\u00a0/g, ' '), inherited); return; }
    if (!(node instanceof HTMLElement)) return;
    if (node.tagName === 'BR') { append('\n', inherited); return; }
    if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'IMG'].includes(node.tagName)) return;
    const block = ['DIV', 'P', 'LI'].includes(node.tagName);
    if (block && runs.length && !runs.at(-1)!.text.endsWith('\n')) append('\n', {});
    const style = { ...inherited };
    if (['B', 'STRONG'].includes(node.tagName) || Number(node.style.fontWeight) >= 600 || node.style.fontWeight === 'bold') style.bold = true;
    else if (node.style.fontWeight === 'normal' || node.style.fontWeight === '400') delete style.bold;
    if (['I', 'EM'].includes(node.tagName) || node.style.fontStyle === 'italic') style.italic = true;
    else if (node.style.fontStyle === 'normal') delete style.italic;
    if (node.tagName === 'U' || node.style.textDecoration.includes('underline')) style.underline = true;
    else if (node.style.textDecoration === 'none') delete style.underline;
    const color = cssColor(node.style.color || node.getAttribute('color') || '', NOTE_INKS);
    const highlight = cssColor(node.style.backgroundColor, NOTE_HIGHLIGHTS);
    if (color) style.color = color;
    if (highlight) style.highlight = highlight;
    else if (node.style.backgroundColor === 'transparent' || node.style.backgroundColor === 'rgba(0, 0, 0, 0)') delete style.highlight;
    node.childNodes.forEach(child => visit(child, style));
  };
  editor.childNodes.forEach(node => visit(node, {}));
  // A trailing BR is the browser's caret host, rather than another saved empty paragraph.
  if (runs.at(-1)?.text === '\n') runs.pop();
  return runs;
}

export function PaperNotePreview({ note }: { note: PaperNote }) {
  return <div className="pn-preview" data-paper={note.paper}><span>{note.strokes.length ? `${note.strokes.length} nét vẽ · ` : ''}{note.runs.length ? paperNoteText(note).slice(0, 180) : 'Ghi chú có bản phác thảo'}</span></div>;
}

export function PaperNoteDialog({ value, onChange, onSave, onClose, onSaved, onManage, saved = false, appearance, noteKind }: {
  value: PaperNote; onChange: (note: PaperNote) => void; onSave: (note: PaperNote) => boolean;
  onClose: () => void; onSaved?: () => void; onManage?: () => void; saved?: boolean; appearance?: 'notes'; noteKind?: 'note' | 'idea';
}) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [mode, setMode] = useState<'text' | 'draw' | 'paper'>('text');
  const [tool, setTool] = useState<'pen' | 'marker' | 'eraser'>('pen');
  const [ink, setInk] = useState(NOTE_INKS[0]);
  const [marker, setMarker] = useState(NOTE_HIGHLIGHTS[0]);
  const [weight, setWeight] = useState(1);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [historyDepth, setHistoryDepth] = useState({ past: 0, future: 0 });
  const [activeFormats, setActiveFormats] = useState({ bold: false, italic: false, underline: false });
  const [liveStroke, setLiveStroke] = useState<NoteStroke | null>(null);
  const [canvasHeight, setCanvasHeight] = useState(1150);
  const [availableHeight, setAvailableHeight] = useState<number | null>(null);
  const section = useRef<HTMLElement>(null), editor = useRef<HTMLDivElement>(null), writing = useRef<HTMLDivElement>(null);
  const selection = useRef<Range | null>(null), current = useRef(value), initial = useRef(value);
  const history = useRef<{ past: PaperNote[]; future: PaperNote[]; textStart: PaperNote | null }>({ past: [], future: [], textStart: null });
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null), exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gesture = useRef<{ pointer: number; before: PaperNote; stroke: NoteStroke | null } | null>(null);
  const finishPointer = useRef<(pointer: number, cancel?: boolean) => void>(() => {});
  const callbacks = useRef({ onClose, onSaved, onChange, onSave });
  callbacks.current = { onClose, onSaved, onChange, onSave }; current.current = value;
  const headingId = useId(), helpId = useId();

  const showHistory = () => setHistoryDepth({ past: history.current.past.length, future: history.current.future.length });
  const remember = (before: PaperNote) => {
    history.current.past = [...history.current.past, before].slice(-MAX_HISTORY);
    history.current.future = []; showHistory();
  };
  const endTyping = () => {
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = null;
    const before = history.current.textStart;
    history.current.textStart = null;
    if (before && JSON.stringify(before) !== JSON.stringify(current.current)) remember(before);
  };
  const update = (next: PaperNote, type: 'change' | 'text' | 'quiet' = 'change') => {
    if (JSON.stringify(next) === JSON.stringify(current.current)) return;
    if (!validPaperNote(next)) { setError('Nội dung đã đạt giới hạn của một tờ giấy. Hãy lưu rồi tạo thêm ghi chú.'); return; }
    if (type === 'text') {
      history.current.textStart ||= current.current;
      if (typingTimer.current) clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(endTyping, 450);
      setHistoryDepth(h => ({ ...h, past: Math.max(1, h.past) }));
    } else if (type === 'change') { endTyping(); remember(current.current); }
    current.current = next; callbacks.current.onChange(next); setError(''); setStatus('');
  };
  const syncEditor = (type: 'change' | 'text' = 'text') => {
    if (!editor.current) return;
    const next = { ...current.current, runs: readRuns(editor.current) };
    if (!validPaperNote(next)) {
      writeRuns(editor.current, current.current.runs);
      setError(`Tối đa ${NOTE_MAX_TEXT.toLocaleString('vi-VN')} ký tự trên một tờ giấy.`);
      selection.current = null; return;
    }
    update(next, type);
  };
  const restoreSelection = () => {
    const el = editor.current; if (!el) return;
    el.focus({ preventScroll: true });
    const sel = window.getSelection(); if (!sel) return;
    if (selection.current && el.contains(selection.current.commonAncestorContainer)) { sel.removeAllRanges(); sel.addRange(selection.current); }
    else { const range = document.createRange(); range.selectNodeContents(el); range.collapse(false); sel.removeAllRanges(); sel.addRange(range); }
  };
  const command = (name: string, argument?: string) => {
    restoreSelection();
    if (!document.queryCommandSupported(name)) { setStatus('Trình duyệt này chưa hỗ trợ thao tác này.'); return; }
    document.execCommand(name, false, argument);
    syncEditor('change');
    const sel = window.getSelection(); if (sel?.rangeCount) selection.current = sel.getRangeAt(0).cloneRange();
    setActiveFormats({ bold: document.queryCommandState('bold'), italic: document.queryCommandState('italic'), underline: document.queryCommandState('underline') });
  };
  const insertText = (text: string) => {
    restoreSelection();
    const selected = window.getSelection()?.toString().length || 0;
    const room = NOTE_MAX_TEXT - paperNoteText(current.current).length + selected;
    const allowed = text.slice(0, Math.max(0, room));
    if (allowed) command('insertText', allowed);
    if (allowed.length < text.length) setError(`Tối đa ${NOTE_MAX_TEXT.toLocaleString('vi-VN')} ký tự. Phần vượt giới hạn chưa được thêm.`);
  };
  const travelHistory = (direction: 'undo' | 'redo') => {
    endTyping();
    const h = history.current;
    const next = direction === 'undo' ? h.past.pop() : h.future.pop(); if (!next) return;
    if (direction === 'undo') h.future.push(current.current); else h.past.push(current.current);
    current.current = next; callbacks.current.onChange(next);
    if (editor.current) writeRuns(editor.current, next.runs);
    selection.current = null; setError(''); setLiveStroke(null); setStatus(direction === 'undo' ? 'Đã hoàn tác.' : 'Đã làm lại.'); showHistory();
  };
  const close = (afterSave = false) => {
    if (closing) return;
    endTyping(); setClosing(true);
    exitTimer.current = setTimeout(() => { if (afterSave) (callbacks.current.onSaved || callbacks.current.onClose)(); else callbacks.current.onClose(); }, 180);
  };
  useSystemBack(section,()=>close());
  const save = () => {
    if (gesture.current) return;
    endTyping();
    const note = editor.current ? { ...current.current, runs: readRuns(editor.current) } : current.current;
    if (!validPaperNote(note) || !paperNoteHasContent(note)) return;
    if (!callbacks.current.onSave(note)) { setError('Chưa lưu được. Bản nháp vẫn ở đây; hãy kiểm tra dung lượng rồi thử lại.'); return; }
    close(true);
  };

  useEffect(() => { setHost(document.querySelector<HTMLElement>('.iphone-shell')); }, []);
  useEffect(() => {
    if (!host) return;
    const previous = document.activeElement as HTMLElement | null;
    const underlay = host.querySelector<HTMLElement>('.account-underlay');
    const wasInert = underlay?.inert;
    if (underlay) underlay.inert = true;
    const el = section.current;
    el?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    if (editor.current) writeRuns(editor.current, initial.current.runs);
    const resize = () => {
      const viewport = window.visualViewport;
      setAvailableHeight(Math.max(250, Math.min(host.clientHeight, (viewport?.height || window.innerHeight) - Math.max(0, host.getBoundingClientRect().top - (viewport?.offsetTop || 0)))));
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); travelHistory(event.shiftKey ? 'redo' : 'undo'); }
      if (event.key === 'Tab') {
        const targets = Array.from(el?.querySelectorAll<HTMLElement>('button:not([disabled]),input,select,[contenteditable="true"],[tabindex="0"]') || []).filter(t => t.getClientRects().length > 0);
        const first = targets[0], last = targets.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    const rememberSelection = () => {
      const sel = window.getSelection();
      if (!sel?.rangeCount || !editor.current?.contains(sel.getRangeAt(0).commonAncestorContainer)) return;
      selection.current = sel.getRangeAt(0).cloneRange();
      setActiveFormats({ bold: document.queryCommandState('bold'), italic: document.queryCommandState('italic'), underline: document.queryCommandState('underline') });
    };
    const pointerUp = (event: PointerEvent) => finishPointer.current(event.pointerId);
    const pointerCancel = (event: PointerEvent) => finishPointer.current(event.pointerId, true);
    const blur = () => { if (gesture.current) finishPointer.current(gesture.current.pointer, true); };
    resize(); window.visualViewport?.addEventListener('resize', resize); window.addEventListener('resize', resize);
    document.addEventListener('keydown', key); document.addEventListener('selectionchange', rememberSelection);
    document.addEventListener('pointerup', pointerUp, true); document.addEventListener('pointercancel', pointerCancel, true); window.addEventListener('blur', blur);
    return () => {
      document.removeEventListener('keydown', key); document.removeEventListener('selectionchange', rememberSelection);
      document.removeEventListener('pointerup', pointerUp, true); document.removeEventListener('pointercancel', pointerCancel, true); window.removeEventListener('blur', blur);
      window.visualViewport?.removeEventListener('resize', resize); window.removeEventListener('resize', resize);
      if (typingTimer.current) clearTimeout(typingTimer.current); if (exitTimer.current) clearTimeout(exitTimer.current);
      if (underlay) underlay.inert = wasInert || false;
      previous?.focus({ preventScroll: true });
    };
    // The lifecycle is scoped to this portal; callbacks and draft are read from refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host]);
  useEffect(() => {
    if (!host || !writing.current) return;
    // Khi giấy đang đóng, ResizeObserver có thể gọi lại sau khi ô viết đã gỡ khỏi trang: bỏ qua lần đo đó.
    const measure = () => { const el = writing.current; if (!el || !el.clientWidth) return; setCanvasHeight(Math.max(1, el.clientHeight / el.clientWidth * 1000)); };
    const observer = new ResizeObserver(measure); observer.observe(writing.current); measure();
    return () => observer.disconnect();
  }, [host]);

  const point = (event: ReactPointerEvent<SVGSVGElement>): NotePoint => {
    const matrix = event.currentTarget.getScreenCTM();
    const p = matrix ? new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()) : new DOMPoint(0, 0);
    return [Math.round(Math.max(0, Math.min(1000, p.x)) * 10) / 10, Math.round(Math.max(0, Math.min(3200, p.y)) * 10) / 10];
  };
  const startStroke = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (mode !== 'draw' || closing || !event.isPrimary || event.button !== 0) return;
    event.preventDefault(); endTyping();
    const before = current.current;
    if (tool !== 'eraser' && (before.strokes.length >= NOTE_MAX_STROKES || before.strokes.reduce((n, s) => n + s.points.length, 0) >= NOTE_MAX_POINTS)) {
      setError('Tờ giấy đã có nhiều nét vẽ. Bạn có thể tẩy bớt hoặc lưu rồi tạo tờ mới.'); return;
    }
    editor.current?.blur(); event.currentTarget.setPointerCapture(event.pointerId);
    const p = point(event);
    const stroke: NoteStroke | null = tool === 'eraser' ? null : { tool, color: tool === 'marker' ? marker : ink, width: tool === 'marker' ? [28, 46, 68][weight] : [4, 8, 14][weight], points: [p] };
    gesture.current = { pointer: event.pointerId, before, stroke }; setLiveStroke(stroke);
    if (tool === 'eraser') update({ ...before, strokes: before.strokes.filter(s => !strokeTouches(s, p)) }, 'quiet');
  };
  const moveStroke = (event: ReactPointerEvent<SVGSVGElement>) => {
    const run = gesture.current; if (!run || event.pointerId !== run.pointer) return;
    event.preventDefault(); const p = point(event);
    if (!run.stroke) { update({ ...current.current, strokes: current.current.strokes.filter(s => !strokeTouches(s, p)) }, 'quiet'); return; }
    const previous = run.stroke.points.at(-1)!;
    if (Math.hypot(p[0] - previous[0], p[1] - previous[1]) < 3) return;
    if (run.before.strokes.reduce((n, s) => n + s.points.length, 0) + run.stroke.points.length >= NOTE_MAX_POINTS) return;
    run.stroke = { ...run.stroke, points: [...run.stroke.points, p] }; setLiveStroke(run.stroke);
  };
  const finishStroke = (pointer: number, cancel = false) => {
    const run = gesture.current; if (!run || pointer !== run.pointer) return;
    gesture.current = null; setLiveStroke(null);
    const svg = writing.current?.querySelector('svg');
    if (svg?.hasPointerCapture(pointer)) svg.releasePointerCapture(pointer);
    if (cancel) { update(run.before, 'quiet'); return; }
    if (run.stroke) update({ ...run.before, strokes: [...run.before.strokes, run.stroke] });
    else if (JSON.stringify(run.before) !== JSON.stringify(current.current)) remember(run.before);
  };
  finishPointer.current = finishStroke;

  if (!host) return null;
  const count = paperNoteText(value).length;
  const longestStroke = Math.max(0, ...value.strokes.flatMap(s => s.points.map(p => p[1])), ...(liveStroke?.points.map(p => p[1]) || []));
  const paperStyle = { '--pn-font': FONTS[value.font], '--pn-size': `${value.size}px`, '--pn-align': value.align, '--pn-drawing-height': `${(longestStroke + 40) / 10}cqw` } as CSSProperties;
  const colors = mode === 'draw' && tool === 'marker' ? NOTE_HIGHLIGHTS : NOTE_INKS;
  const activeColor = mode === 'draw' && tool === 'marker' ? marker : ink;
  const noFocus = (event: ReactPointerEvent) => event.preventDefault();
  const strokes = [...value.strokes, ...(liveStroke ? [liveStroke] : [])];
  const quickNotes = appearance === 'notes';
  return createPortal(<div className={'pn-backdrop'+(quickNotes?' notes-genz-paper':'')} data-closing={closing} style={availableHeight ? { '--pn-available-height': `${availableHeight}px` } as CSSProperties : undefined}
    onPointerDown={e => e.stopPropagation()} onPointerUp={e => e.stopPropagation()} onClick={() => close()}>
    <section ref={section} className="pn-dialog" role="dialog" aria-modal="true" aria-labelledby={headingId} aria-describedby={helpId} tabIndex={-1} onClick={e => e.stopPropagation()} data-closing={closing} data-compact={availableHeight !== null && availableHeight < 500}>
      <header className="pn-header"><button className="pn-close" onClick={() => close()} aria-label="Đóng giấy ghi chú và giữ bản nháp"><X size={19} /></button><h2 id={headingId}>{saved ? 'Ghi chú của bạn' : quickNotes ? 'Ghi điều cần nhớ' : 'Ghi chú ý tưởng'}</h2>{onManage ? <button className="pn-close" onClick={onManage} aria-label="Chi tiết ghi chú"><MoreHorizontal size={21} /></button> : <span className="pn-header-mark"><Pencil size={18} /></span>}</header>
      <div className="pn-paper-scroll" data-mode={mode}>
        <article className="pn-paper" data-paper={value.paper} data-pattern={value.pattern} style={paperStyle}>
          <span className="pn-tape" aria-hidden="true" /><span className="pn-fold" aria-hidden="true" />
          <div className="pn-paper-meta"><span>{new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date())}</span><span>{quickNotes&&noteKind!=='idea'?'GHI NHANH':'Ý TƯỞNG'}</span></div>
          <input className="pn-title" aria-label="Tiêu đề ghi chú" placeholder={quickNotes?'Tiêu đề · có thể để trống':'Một ý tưởng mới…'} maxLength={80} value={value.title} onChange={e => update({ ...current.current, title: e.target.value }, 'text')} />
          <div className="pn-writing" ref={writing}>
            <div ref={editor} className="pn-editor" role="textbox" aria-label={quickNotes?'Nội dung ghi chú':'Nội dung ý tưởng'} aria-multiline="true" aria-placeholder="Viết điều đang nghĩ…" contentEditable={mode !== 'draw' && !closing} suppressContentEditableWarning spellCheck data-empty={!count}
              onInput={() => syncEditor()} onCompositionEnd={() => syncEditor()}
              onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); command('insertLineBreak'); } }}
              onPaste={e => { e.preventDefault(); insertText(e.clipboardData.getData('text/plain')); }} onDrop={e => { e.preventDefault(); setStatus('Hãy dán chữ hoặc dùng bút để thêm vào giấy.'); }}
              onBeforeInput={e => { const input = e.nativeEvent as InputEvent; if (!input.isComposing && input.inputType?.startsWith('insert') && count - (window.getSelection()?.toString().length || 0) + (input.data?.length || 1) > NOTE_MAX_TEXT) { e.preventDefault(); setError('Tờ giấy đã đủ 2.000 ký tự.'); } }} />
            <svg className="pn-drawing" viewBox={`0 0 1000 ${canvasHeight}`} preserveAspectRatio="xMinYMin meet" role="img" aria-label={mode === 'draw' ? 'Vùng vẽ trên giấy ghi chú' : `${value.strokes.length} nét vẽ trên ghi chú`} data-drawing={mode === 'draw'} data-tool={tool}
              onPointerDown={startStroke} onPointerMove={moveStroke} onPointerUp={e => finishStroke(e.pointerId)} onPointerCancel={e => finishStroke(e.pointerId, true)} onLostPointerCapture={e => { if (gesture.current && !e.buttons) finishStroke(e.pointerId, true); }}>
              {strokes.map((s, index) => <path key={index} d={noteStrokePath(s.points)} fill="none" stroke={s.color} strokeWidth={s.width} strokeLinecap="round" strokeLinejoin="round" opacity={s.tool === 'marker' ? .34 : .94} />)}
            </svg>
          </div>
          <footer className="pn-paper-bottom"><span>{value.strokes.length ? `${value.strokes.length} nét vẽ` : saved ? 'Đang chỉnh sửa' : 'Bản nháp'}</span><span>{count.toLocaleString('vi-VN')}/2.000</span></footer>
        </article>
      </div>
      <div className="pn-toolbox">
        <div className="pn-tool-nav"><div className="pn-tabs" aria-label="Công cụ ghi chú">{([['text', Type, 'Chữ'], ['draw', Paintbrush, 'Vẽ'], ['paper', Smile, 'Giấy']] as const).map(([id, Icon, label]) => <button key={id} aria-pressed={mode === id} onClick={() => { endTyping(); setMode(id); setEmojiOpen(false); setError(''); }}>{<Icon size={17} />}{label}</button>)}</div><div className="pn-history"><button aria-label="Hoàn tác ghi chú" disabled={!historyDepth.past} onPointerDown={noFocus} onClick={() => travelHistory('undo')}><Undo2 size={18} /></button><button aria-label="Làm lại ghi chú" disabled={!historyDepth.future} onPointerDown={noFocus} onClick={() => travelHistory('redo')}><Redo2 size={18} /></button></div></div>
        {mode === 'text' && <div className="pn-tool-content"><div className="pn-format-row" aria-label="Định dạng chữ">{([['bold', Bold, 'In đậm'], ['italic', Italic, 'In nghiêng'], ['underline', Underline, 'Gạch chân']] as const).map(([name, Icon, label]) => <button key={name} aria-label={label} aria-pressed={activeFormats[name]} onPointerDown={noFocus} onClick={() => command(name)}><Icon size={18} /></button>)}<button aria-label="Tô sáng chữ đã chọn" onPointerDown={noFocus} onClick={() => command('hiliteColor', marker)}><Highlighter size={18} /></button><span className="pn-tool-divider" />{([['left', AlignLeft, 'Căn trái'], ['center', AlignCenter, 'Căn giữa'], ['right', AlignRight, 'Căn phải']] as const).map(([align, Icon, label]) => <button key={align} aria-label={label} aria-pressed={value.align === align} onPointerDown={noFocus} onClick={() => update({ ...current.current, align })}><Icon size={17} /></button>)}<button aria-label="Thêm biểu tượng" aria-expanded={emojiOpen} onPointerDown={noFocus} onClick={() => setEmojiOpen(!emojiOpen)}><Smile size={18} /></button></div><div className="pn-type-options"><select aria-label="Phông chữ ghi chú" value={value.font} onChange={e => update({ ...current.current, font: e.target.value as PaperNote['font'] })}><option value="sans">Hiện đại</option><option value="serif">Cổ điển</option><option value="hand">Viết tay</option></select><select aria-label="Cỡ chữ ghi chú" value={value.size} onChange={e => update({ ...current.current, size: Number(e.target.value) as PaperNote['size'] })}><option value={16}>16</option><option value={18}>18</option><option value={21}>21</option></select><div className="pn-inks" aria-label="Màu chữ">{NOTE_INKS.map((color, i) => <button key={color} style={{ '--swatch': color } as CSSProperties} aria-label={INK_NAMES[i]} aria-pressed={ink === color} onPointerDown={noFocus} onClick={() => { setInk(color); command('foreColor', color); }} />)}</div></div>{emojiOpen && <div className="pn-emojis">{EMOJIS.map(emoji => <button key={emoji} aria-label={`Thêm ${emoji}`} onPointerDown={noFocus} onClick={() => { insertText(emoji); setEmojiOpen(false); }}>{emoji}</button>)}</div>}</div>}
        {mode === 'draw' && <div className="pn-tool-content"><div className="pn-draw-tools">{([['pen', Pencil, 'Bút mực'], ['marker', Highlighter, 'Đánh dấu'], ['eraser', Eraser, 'Tẩy nét']] as const).map(([id, Icon, label]) => <button key={id} aria-pressed={tool === id} onClick={() => setTool(id)}><Icon size={17} /><span>{label}</span></button>)}</div><div className="pn-draw-options"><div className="pn-inks" aria-label="Màu nét vẽ">{colors.map((color, i) => <button key={color} style={{ '--swatch': color } as CSSProperties} disabled={tool === 'eraser'} aria-label={'Vẽ bằng ' + (tool === 'marker' ? MARKER_NAMES[i] : INK_NAMES[i])} aria-pressed={activeColor === color} onClick={() => tool === 'marker' ? setMarker(color) : setInk(color)} />)}</div><div className="pn-weights" aria-label="Độ dày nét vẽ">{['Mảnh', 'Vừa', 'Đậm'].map((label, i) => <button key={label} aria-label={`Nét ${label.toLowerCase()}`} aria-pressed={weight === i} disabled={tool === 'eraser'} onClick={() => setWeight(i)}><span style={{ height: [2, 4, 6][i] }} /></button>)}</div></div></div>}
        {mode === 'paper' && <div className="pn-tool-content"><div className="pn-paper-colors" aria-label="Màu giấy">{PAPERS.map(p => <button key={p.id} aria-label={`Giấy ${p.name.toLowerCase()}`} aria-pressed={value.paper === p.id} onClick={() => update({ ...current.current, paper: p.id })}><span style={{ background: p.color }}>{value.paper === p.id && <Check size={16} />}</span><small>{p.name}</small></button>)}</div><div className="pn-patterns" aria-label="Kiểu giấy">{([['ruled', 'Kẻ dòng'], ['plain', 'Giấy trơn'], ['grid', 'Ô vuông']] as const).map(([id, name]) => <button key={id} aria-pressed={value.pattern === id} onClick={() => update({ ...current.current, pattern: id })}>{name}</button>)}</div></div>}
      </div>
      <p id={helpId} className="pn-help" role={error ? 'alert' : 'status'} data-error={!!error}>{error || status || (mode === 'draw' ? tool === 'eraser' ? 'Chạm hoặc kéo qua nét vẽ để tẩy.' : 'Dùng ngón tay, chuột hoặc bút để vẽ trên giấy.' : mode === 'paper' ? 'Chọn màu và kiểu giấy bạn thích.' : 'Chạm vào giấy để viết. Chọn chữ để định dạng.')}</p>
      <footer className="pn-actions"><button className="pn-later" onClick={() => close()} disabled={closing}>{saved ? 'Đóng' : 'Để sau'}</button><button className="pn-save" onClick={save} disabled={closing || !paperNoteHasContent(value)}><Check size={18} />{saved ? 'Lưu thay đổi' : quickNotes ? 'Lưu ghi chú' : 'Lưu ý tưởng'}</button></footer>
    </section>
  </div>, host);
}
