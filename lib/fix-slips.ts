// Phiếu kết quả của Gỡ rối nhanh (GĐ11.2): đọc mẫu phiếu thành ô điền, ô tích và lựa chọn;
// lưu phần người dùng điền vào sổ "fixes" (một phiếu cho mỗi bài), chép phiếu ra chữ để gửi hoặc dán.
import { FIX_SLIPS, type FixSlipSource, type FixVariant } from '../content/fix-slips.ts';
import { SLIP_LIMITS, SLIP_STATE_ID, normalizeSlipState, type LifeChange, type LifeItem, type SlipState } from './life-spaces.ts';

export type SlipPart = { text: string } | { blank: number; hint: string };
export type SlipLine =
  | { kind: 'note'; text: string }
  | { kind: 'check'; check: number; text: string }
  | { kind: 'fill'; check: number | null; parts: SlipPart[] }
  | { kind: 'choice'; choice: number; label: string; options: string[] };
export type ParsedSlip = { ref: string; title: string; lines: SlipLine[]; blanks: number; checks: number; choices: number; safety: boolean; variants: FixVariant[] };

const BOX = '□ ';
const CHOICE = /^([^:[\]]{2,60}): (.+)$/;
export function parseSlip(source: FixSlipSource): ParsedSlip {
  let blanks = 0, checks = 0, choices = 0;
  const lines: SlipLine[] = source.lines.map(raw => {
    // "□ …" và dòng đánh số "1. …" (các bước khẩn cấp) đều là ô tích được.
    const boxed = raw.startsWith(BOX) || /^\d+\.\s/.test(raw), text = raw.startsWith(BOX) ? raw.slice(BOX.length).trim() : raw.trim();
    if (/\[[^\]]*\]/.test(text)) {
      const parts: SlipPart[] = [];
      let last = 0;
      for (const m of text.matchAll(/\[([^\]]*)\]/g)) {
        if (m.index! > last) parts.push({ text: text.slice(last, m.index) });
        parts.push({ blank: blanks++, hint: m[1].trim() });
        last = m.index! + m[0].length;
      }
      if (last < text.length) parts.push({ text: text.slice(last) });
      return { kind: 'fill', check: boxed ? checks++ : null, parts };
    }
    if (boxed) return { kind: 'check', check: checks++, text };
    const m = CHOICE.exec(text);
    const options = m ? m[2].replace(/\.$/, '').split(' / ').map(s => s.trim()) : [];
    if (m && options.length >= 2 && options.every(o => o.length >= 2 && o.length <= 40)) return { kind: 'choice', choice: choices++, label: m[1], options };
    return { kind: 'note', text };
  });
  return { ref: source.ref, title: source.title, lines, blanks, checks, choices, safety: source.safety, variants: source.variants };
}

const parsed = new Map<string, ParsedSlip>();
export function slipFor(ref: string): ParsedSlip | null {
  const key = ref.toUpperCase();
  let found = parsed.get(key);
  if (!found) { const source = FIX_SLIPS.find(s => s.ref === key); if (!source) return null; found = parseSlip(source); parsed.set(key, found); }
  return found;
}
export const hasSlip = (ref: string) => FIX_SLIPS.some(s => s.ref === ref.toUpperCase());

export const slipStateId = (ref: string) => 'fs-' + ref.toLowerCase();
export const emptySlip = (slip: ParsedSlip): SlipState => ({ values: Array(slip.blanks).fill(''), checks: [], choices: Array(slip.choices).fill(-1), updatedOn: '' });
export const slipEmpty = (s: SlipState) => !s.values.some(v => v.trim()) && !s.checks.length && !s.choices.some(c => c >= 0);

// A saved slip that no longer fits its template (mẫu đổi) is padded or trimmed rather than dropped.
export function fitSlip(slip: ParsedSlip, state: SlipState | null | undefined): SlipState {
  const base = emptySlip(slip);
  if (!state) return base;
  return {
    values: base.values.map((_, i) => (state.values[i] ?? '').slice(0, SLIP_LIMITS.valueChars)),
    checks: state.checks.filter(c => c < slip.checks),
    choices: base.choices.map((_, i) => { const c = state.choices[i] ?? -1; return c >= 0 && c < choiceOptions(slip, i).length ? c : -1; }),
    updatedOn: state.updatedOn,
  };
}
const choiceOptions = (slip: ParsedSlip, index: number) => (slip.lines.find(l => l.kind === 'choice' && l.choice === index) as Extract<SlipLine, { kind: 'choice' }> | undefined)?.options ?? [];

export function slipStates(items: readonly LifeItem[]) {
  const map = new Map<string, SlipState>();
  for (const item of items) if (item.kind === 'slip' && SLIP_STATE_ID.test(item.id)) {
    const state = normalizeSlipState(item.id, item.day, item.data);
    if (state) map.set(item.id, state);
  }
  return map;
}

export function slipChange(ref: string, state: SlipState, today: string): LifeChange {
  const id = slipStateId(ref);
  if (slipEmpty(state)) return { id, deleted: true };
  const values = state.values.map(v => v.trim().slice(0, SLIP_LIMITS.valueChars));
  return { id, kind: 'slip', day: null, data: { values, checks: [...new Set(state.checks)].sort((a, b) => a - b), choices: [...state.choices], updatedOn: today } };
}

export const setSlipValue = (state: SlipState, blank: number, value: string): SlipState => ({ ...state, values: state.values.map((v, i) => i === blank ? value.slice(0, SLIP_LIMITS.valueChars) : v) });
export const toggleSlipCheck = (state: SlipState, check: number): SlipState => ({ ...state, checks: state.checks.includes(check) ? state.checks.filter(c => c !== check) : [...state.checks, check].sort((a, b) => a - b) });
export const pickSlipChoice = (state: SlipState, choice: number, option: number): SlipState => ({ ...state, choices: state.choices.map((c, i) => i === choice ? (c === option ? -1 : option) : c) });

export function slipProgress(slip: ParsedSlip, state: SlipState) {
  const total = slip.blanks + slip.checks + slip.choices;
  const done = state.values.filter(v => v.trim()).length + state.checks.length + state.choices.filter(c => c >= 0).length;
  return { done, total };
}

// Chữ của phiếu để chép hoặc gửi: ô trống thành "…", ô tích thành ☑/☐.
export function slipText(slip: ParsedSlip, state: SlipState) {
  const out = [slip.title];
  for (const line of slip.lines) {
    if (line.kind === 'note') out.push(line.text);
    else if (line.kind === 'check') out.push((state.checks.includes(line.check) ? '☑ ' : '☐ ') + line.text);
    else if (line.kind === 'choice') { const c = state.choices[line.choice] ?? -1; out.push(`${line.label}: ${c >= 0 ? line.options[c] : line.options.join(' / ')}`); }
    else {
      const body = line.parts.map(p => 'text' in p ? p.text : (state.values[p.blank]?.trim() || '…')).join('');
      out.push(line.check === null ? body : (state.checks.includes(line.check) ? '☑ ' : '☐ ') + body);
    }
  }
  return out.join('\n');
}
