'use client';
// Gỡ rối nhanh (GĐ11.2): công cụ tính/biểu mẫu/chọn tình huống và phiếu kết quả của một bài.
import { useMemo, useState } from 'react';
import { Check, ClipboardCopy, Eraser, Save, ShieldAlert } from 'lucide-react';
import { runTool, toolResultText, type FixTool } from '../lib/fix-tools';
import { fitSlip, pickSlipChoice, setSlipValue, slipEmpty, slipProgress, slipText, toggleSlipCheck, type ParsedSlip } from '../lib/fix-slips';
import type { SlipState } from '../lib/life-spaces';

async function copy(text: string, notify: (message: string) => void, done: string) {
  try { if (!navigator.clipboard?.writeText) throw new Error('no clipboard'); await navigator.clipboard.writeText(text); notify(done); }
  catch { notify('Chưa sao chép được. Bạn có thể chạm giữ để chọn chữ.'); }
}

export function FixToolPanel({ tool, today, notify }: { tool: FixTool; today: string; notify: (message: string) => void }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [pick, setPick] = useState<number | null>(null);
  const result = useMemo(() => tool.kind === 'calc' ? runTool(tool, values, today) : null, [tool, values, today]);
  if (tool.kind === 'select') return <section className="fix-tool" aria-label="Chọn tình huống">
    <h3>{tool.question}</h3>
    <div className="fix-tool-options" role="group" aria-label={tool.question}>{tool.options.map((option, i) => <button type="button" key={option} aria-pressed={pick === i} onClick={() => setPick(pick === i ? null : i)}>{pick === i && <Check size={15} aria-hidden="true" />}{option}</button>)}</div>
    {pick !== null ? <div className="fix-tool-result" role="status"><p>{tool.outcomes[pick]}</p><small>{tool.note}</small></div> : <p className="fix-tool-wait">Chọn một dòng gần với bạn nhất để xem cách làm.</p>}
  </section>;
  return <section className="fix-tool" aria-label="Công cụ">
    <div className="fix-tool-fields">{tool.fields.map(field => <label key={field.key} className={field.type === 'textarea' ? 'wide' : undefined}>
      <span>{field.label}{field.optional ? ' (tuỳ chọn)' : ''}</span>
      <span className="fix-tool-input">{field.type === 'textarea'
        ? <textarea rows={field.rows ?? 2} maxLength={field.max ?? 300} placeholder={field.hint} value={values[field.key] ?? ''} onChange={e => setValues(v => ({ ...v, [field.key]: e.target.value }))} />
        : <input inputMode={field.type === 'number' ? 'decimal' : undefined} maxLength={field.type === 'number' ? 16 : 120} placeholder={field.hint} value={values[field.key] ?? ''} onChange={e => setValues(v => ({ ...v, [field.key]: e.target.value }))} />}
        {field.unit && <em>{field.unit}</em>}</span>
    </label>)}</div>
    {result ? <div className="fix-tool-result" data-tone={result.tone} role="status">
      <strong>{result.headline}</strong>
      {result.rows && <dl>{result.rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      {result.body && <pre>{result.body}</pre>}
      <small>{result.details}</small>
      <button type="button" className="life-text-button" onClick={() => void copy(toolResultText(result), notify, 'Đã sao chép kết quả.')}><ClipboardCopy size={15} aria-hidden="true" />Sao chép kết quả</button>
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
