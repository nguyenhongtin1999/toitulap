'use client';
// Gỡ rối nhanh (GĐ11.2): công cụ tính/biểu mẫu/chọn tình huống và phiếu kết quả của một bài.
import { useMemo, useState } from 'react';
import { ArrowRightLeft, Check, ClipboardCopy, Eraser, MessageSquareText, Save, ShieldAlert, X } from 'lucide-react';
import { runTool, toolResultText, type FixTool, type ToolHandoff } from '../lib/fix-tools';
import { fitSlip, pickSlipChoice, setSlipValue, slipEmpty, slipProgress, slipText, toggleSlipCheck, type ParsedSlip } from '../lib/fix-slips';
import type { SlipState } from '../lib/life-spaces';

async function copy(text: string, notify: (message: string) => void, done: string) {
  try { if (!navigator.clipboard?.writeText) throw new Error('no clipboard'); await navigator.clipboard.writeText(text); notify(done); }
  catch { notify('Chưa sao chép được. Bạn có thể chạm giữ để chọn chữ.'); }
}

// Dữ liệu điền sẵn từ bài khác chỉ nằm trong bộ nhớ của màn hình này; người dùng kiểm tra rồi giữ hoặc bỏ.
export type ToolPrefill = { from: string; values: Record<string, string>; note: string };
export function FixToolPanel({ tool, today, notify, prefill, onHandoff, onDraft, onDropPrefill }: { tool: FixTool; today: string; notify: (message: string) => void; prefill?: ToolPrefill | null; onHandoff?: (handoff: ToolHandoff) => void; onDraft?: (draft: { scenario: string; text: string }) => void; onDropPrefill?: () => void }) {
  const known = tool.kind === 'calc' ? new Set(tool.fields.map(f => f.key)) : new Set<string>();
  const seed = prefill ? Object.fromEntries(Object.entries(prefill.values).filter(([k, v]) => known.has(k) && v.trim())) : {};
  const [values, setValues] = useState<Record<string, string>>(seed);
  const [filled, setFilled] = useState<string[]>(Object.keys(seed));
  const [pick, setPick] = useState<number | null>(null);
  const result = useMemo(() => tool.kind === 'calc' ? runTool(tool, values, today) : null, [tool, values, today]);
  if (tool.kind === 'select') return <section className="fix-tool" aria-label="Chọn tình huống">
    <h3>{tool.question}</h3>
    <div className="fix-tool-options" role="group" aria-label={tool.question}>{tool.options.map((option, i) => <button type="button" key={option} aria-pressed={pick === i} onClick={() => setPick(pick === i ? null : i)}>{pick === i && <Check size={15} aria-hidden="true" />}{option}</button>)}</div>
    {pick !== null ? <div className="fix-tool-result" role="status"><p>{tool.outcomes[pick]}</p><small>{tool.note}</small></div> : <p className="fix-tool-wait">Chọn một dòng gần với bạn nhất để xem cách làm.</p>}
  </section>;
  const unfill = () => { setValues(v => Object.fromEntries(Object.entries(v).filter(([k]) => !filled.includes(k)))); setFilled([]); onDropPrefill?.(); notify('Đã bỏ phần điền sẵn.'); };
  return <section className="fix-tool" aria-label="Công cụ">
    {prefill && filled.length > 0 && <div className="fix-prefill" role="status"><ArrowRightLeft size={16} aria-hidden="true" /><p><strong>Điền sẵn từ “{prefill.from}”</strong>{prefill.note} Kiểm tra lại trước khi dùng.</p><button type="button" className="life-text-button" onClick={unfill}><X size={15} aria-hidden="true" />Bỏ điền sẵn</button></div>}
    <div className="fix-tool-fields">{tool.fields.map(field => <label key={field.key} className={field.type === 'textarea' ? 'wide' : undefined}>
      <span>{field.label}{field.optional ? ' (tuỳ chọn)' : ''}</span>
      <span className="fix-tool-input">{field.type === 'textarea'
        ? <textarea rows={field.rows ?? 2} maxLength={field.max ?? 300} placeholder={field.hint} value={values[field.key] ?? ''} onChange={e => setValues(v => ({ ...v, [field.key]: e.target.value }))} />
        : <input inputMode={field.type === 'number' ? 'decimal' : undefined} maxLength={field.type === 'number' ? 16 : 120} placeholder={field.hint} value={values[field.key] ?? ''} onChange={e => setValues(v => ({ ...v, [field.key]: e.target.value }))} />}
        {field.unit && <em>{field.unit}</em>}</span>
    </label>)}</div>
    {result ? <div className="fix-tool-result" data-tone={result.tone} role="status">
      <strong key={result.headline} className="fix-tool-headline">{result.headline}</strong>
      {result.rows && <dl>{result.rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      {result.body && <pre>{result.body}</pre>}
      <small>{result.details}</small>
      <div className="fix-tool-actions">
        <button type="button" className="life-text-button" onClick={() => void copy(toolResultText(result), notify, 'Đã sao chép kết quả.')}><ClipboardCopy size={15} aria-hidden="true" />Sao chép kết quả</button>
        {result.draft && onDraft && <button type="button" className="life-text-button" onClick={() => onDraft(result.draft!)}><MessageSquareText size={15} aria-hidden="true" />Sửa trong Soạn lời</button>}
      </div>
      {result.handoff && onHandoff && <button type="button" className="life-secondary full fix-handoff" onClick={() => onHandoff(result.handoff!)}><ArrowRightLeft size={16} aria-hidden="true" />{result.handoff.label}</button>}
    </div> : <p className="fix-tool-wait">Nhập đủ các ô để xem kết quả. Số mờ trong ô chỉ là ví dụ.</p>}
    <p className="fix-tool-note">{tool.note} Số liệu chỉ dùng trên máy này, không được lưu.</p>
  </section>;
}

export function FixSlipPanel({ slip, saved, onSave, notify }: { slip: ParsedSlip; saved: SlipState | null; onSave: (state: SlipState) => boolean; notify: (message: string) => void }) {
  const [draft, setDraft] = useState<SlipState>(() => fitSlip(slip, saved));
  const [variant, setVariant] = useState<number | null>(null);
  const key = (st: SlipState) => JSON.stringify([st.values.map(v => v.trim()), st.checks, st.choices]);
  const dirty = key(draft) !== key(fitSlip(slip, saved));
  const progress = slipProgress(slip, draft);
  const field = (blank: number, hint: string) => <input key={'b' + blank} className="fix-slip-blank" aria-label={hint || `Ô điền ${blank + 1}`} placeholder={hint || 'điền…'} maxLength={160} value={draft.values[blank] ?? ''} onChange={e => setDraft(d => setSlipValue(d, blank, e.target.value))} />;
  const box = (check: number, label: string) => <button type="button" className="fix-slip-box" role="checkbox" aria-checked={draft.checks.includes(check)} aria-label={label} onClick={() => setDraft(d => toggleSlipCheck(d, check))}>{draft.checks.includes(check) && <Check size={14} aria-hidden="true" />}</button>;
  return <section className="fix-slip-panel" aria-label="Phiếu kết quả">
    {slip.variants.length > 0 && <div className="fix-variants">
      <h3>Bạn đang ở tình huống nào?</h3>
      <div className="fix-tool-options" role="group" aria-label="Tình huống">{slip.variants.map((v, i) => <button type="button" key={v.label} aria-pressed={variant === i} onClick={() => setVariant(variant === i ? null : i)}>{v.label}</button>)}</div>
      {variant !== null && <dl className="fix-variant" role="status"><div><dt>Làm trước</dt><dd>{slip.variants[variant].first}</dd></div><div><dt>Cách làm</dt><dd>{slip.variants[variant].do}</dd></div><div><dt>Xong khi</dt><dd>{slip.variants[variant].out}</dd></div></dl>}
    </div>}
    <article className="fix-slip">
      <header><strong>{slip.title}</strong><small>{progress.done}/{progress.total}</small></header>
      {slip.lines.map((line, i) => {
        if (line.kind === 'note') return <p key={i} className="fix-slip-note">{line.text}</p>;
        if (line.kind === 'check') return <div key={i} className="fix-slip-line">{box(line.check, line.text)}<span>{line.text}</span></div>;
        if (line.kind === 'choice') return <div key={i} className="fix-slip-choice"><span>{line.label}</span><div role="group" aria-label={line.label}>{line.options.map((o, k) => <button type="button" key={o} aria-pressed={draft.choices[line.choice] === k} onClick={() => setDraft(d => pickSlipChoice(d, line.choice, k))}>{o}</button>)}</div></div>;
        const label = line.parts.map(p => 'text' in p ? p.text : '…').join('');
        return <div key={i} className="fix-slip-line fill">{line.check !== null && box(line.check, label)}<span className="fix-slip-parts">{line.parts.map((p, k) => 'text' in p ? <span key={k}>{p.text}</span> : field(p.blank, p.hint))}</span></div>;
      })}
    </article>
    <p className="fix-slip-privacy">{slip.safety && <><ShieldAlert size={14} aria-hidden="true" />Phiếu chỉ giúp ghi lại, không xác nhận điều gì là an toàn. </>}Đừng ghi mật khẩu, mã OTP hay số thẻ vào phiếu.</p>
    <div className="life-actions fix-slip-actions">
      <button type="button" className="life-secondary" onClick={() => void copy(slipText(slip, draft), notify, 'Đã sao chép phiếu.')}><ClipboardCopy size={16} aria-hidden="true" />Sao chép</button>
      {saved && <button type="button" className="life-secondary" onClick={() => { const empty = fitSlip(slip, null); if (onSave(empty)) { setDraft(empty); notify('Đã xoá phiếu.'); } }}><Eraser size={16} aria-hidden="true" />Xoá phiếu</button>}
      <button type="button" className="life-primary" disabled={!dirty || (slipEmpty(draft) && !saved)} onClick={() => { if (onSave(draft)) notify(slipEmpty(draft) ? 'Đã xoá phiếu.' : 'Đã lưu phiếu.'); }}><Save size={16} aria-hidden="true" />{dirty ? 'Lưu phiếu' : saved ? 'Đã lưu' : 'Lưu phiếu'}</button>
    </div>
  </section>;
}
