'use client';
// Phần Quy ước của trang Ở ghép: mỗi điều đã chốt là một câu chữ lớn, điều chưa bàn là một câu hỏi; cùng bảng chốt, bảng thêm điều riêng
// và tấm gửi cả nhà. Kiểu dáng ở app/roommate-bento.css (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
import { useEffect, useState } from 'react';
import { Check, Download, MessageCircle, Send, Share2 } from 'lucide-react';
import { Close, Feet, Field, Head, Hero, Options, Row, Title, order } from './bento-parts';
import { Art, ArtTile, CopyButton, Go, Panel, type Desk } from './roommate-parts';
import { OwnBook, ShareRules } from './roommate-home';
import { agreeRule, dropRule, ownRule, type RuleView } from '../lib/shared-home';
import { readRuleForm, ruleForm, type RuleForm } from '../lib/shared-home-forms';
import { drawHouseCard } from '../lib/shared-home-card';
import { TOPICS, dayMonth, houseText, lower, ruleLine, ruleLook, ruleSay, ruleTitle, units } from '../lib/shared-home-look';

/** Câu tự viết có thể dài tới 160 chữ cái nên chữ nhỏ dần theo độ dài. */
const sizeOf = (say: string) => say.length > 92 ? 's' : say.length > 46 ? 'm' : undefined;
const Say = ({ rule, desk, i }: { rule: RuleView; desk: Desk; i: number }) => { const look = ruleLook(rule), say = ruleSay(rule); return <li style={order(i)}><button type="button" className="og-say" data-tone={look.tone} data-size={sizeOf(say)} aria-label={`${ruleTitle(rule)}: ${say}`} onClick={() => desk.open({ kind: 'rule', id: rule.id })}><strong>{say}</strong><Art name={look.art} size={128} /></button></li>; };

export function RulesPart({ desk }: { desk: Desk }) {
  const agreed = desk.rules.filter(rule => rule.agreed), open = desk.rules.filter(rule => !rule.agreed), head = <Head note={units(`${agreed.length} trên ${desk.rules.length} điều đã chốt`)} title="Quy ước" side={<ShareRules desk={desk} />} />;
  if (!agreed.length) return <>
    {head}
    <Hero tone="violet" tag="Bắt đầu" title="Chốt sớm, lúc chưa ai giận ai" text="Ngồi chung một buổi là xong. Điều nào chưa thống nhất thì để lại." art={<Art name="promise" size={172} />} action={<button type="button" className="tq-main" onClick={() => desk.open({ kind: 'rule', id: open[0]!.id })}><Check size={19} strokeWidth={2.5} aria-hidden="true" />Chốt điều đầu tiên</button>} />
    <ul className="tq-list">{open.map((rule, i) => <Row key={rule.id} i={i} picture={<ArtTile name={ruleLook(rule).art} tone={ruleLook(rule).tone} />} title={ruleTitle(rule)} note={rule.topic === 'custom' ? '' : TOPICS[rule.topic].ask} onClick={() => desk.open({ kind: 'rule', id: rule.id })} />)}</ul>
  </>;
  return <>
    {head}
    <ul className="og-says">{agreed.map((rule, i) => <Say key={rule.id} rule={rule} desk={desk} i={i} />)}</ul>
    {open.length > 0 && <><Title>Nhà mình tính sao?</Title><ul className="og-asks">{open.map((rule, i) => <li key={rule.id} style={order(i)}><button type="button" onClick={() => desk.open({ kind: 'rule', id: rule.id })}><span><small>{ruleTitle(rule)}</small><strong>{rule.topic === 'custom' ? rule.text : TOPICS[rule.topic].ask}</strong></span><Art name={ruleLook(rule).art} size={76} /></button></li>)}</ul></>}
    <button type="button" className="tq-plain hk-wide" onClick={() => desk.open({ kind: 'card' })}><Share2 size={19} strokeWidth={2.3} aria-hidden="true" />Gửi cả nhà một tấm</button>
    <OwnBook />
  </>;
}

// ---------------------------------------------------------------- Chốt, đổi, bỏ chốt một điều
export function RulePanel({ id, desk }: { id: string; desk: Desk }) {
  const rule = desk.rules.find(row => row.id === id), topic = rule && rule.topic !== 'custom' ? TOPICS[rule.topic] : null;
  const [value, setValue] = useState(() => rule?.value || (rule?.legacy ? '' : topic?.options[0]![0] ?? '')), [text, setText] = useState(rule?.text ?? '');
  if (!rule) return null;
  const look = ruleLook(rule), title = ruleTitle(rule), line = text.trim() || (topic && value ? topic.line(value) : '');
  // Chọn một cách có sẵn thì bỏ câu tự viết, để câu trên đầu luôn đúng với điều sắp lưu.
  const pick = (next: string) => { setValue(next); setText(''); };
  const save = () => { const own = text.trim() === (topic && value ? topic.line(value) : '') ? '' : text; if (desk.save(agreeRule(rule, value, own, desk.today), rule.agreed ? 'Đã lưu.' : `Đã chốt: ${lower(title)}.`)) desk.back(); };
  const drop = () => { if (desk.save(dropRule(rule), rule.topic === 'custom' ? `Đã xoá ${lower(title)}.` : `${title} chuyển về chưa bàn.`)) desk.back(); };
  return <Panel title={title} tone={look.tone} cover={{ tag: rule.agreed ? rule.agreedOn ? `Chốt ${dayMonth(rule.agreedOn)}` : 'Đã ghi nhận' : 'Chưa bàn', art: <Art name={look.art} size={124} /> }} onClose={desk.back}
    footer={rule.topic === 'custom' ? <Feet ask="Xoá điều này?" onRemove={drop}><button type="button" className="tq-main" onClick={() => desk.swap({ kind: 'rule-form', id })}>Sửa</button></Feet>
      : <>{rule.agreed ? <button type="button" className="tq-soft" onClick={drop}>Bỏ chốt</button> : <Close onClick={desk.back}>Để sau</Close>}<button type="button" className="tq-main" disabled={!line} onClick={save}><Check size={19} strokeWidth={2.5} aria-hidden="true" />{rule.agreed ? 'Lưu' : 'Cả nhà chốt'}</button></>}>
    <p className="og-line" data-long={line.length > 80 || undefined}>{line ? units(`${line.replace(/[\s.]+$/, '')}.`) : 'Chọn một cách, hoặc viết theo ý nhà mình.'}</p>
    {topic && <><Options label={topic.ask} options={topic.options} value={text.trim() ? '' : value} onPick={pick} />
      <Field label="Hoặc viết theo cách của nhà mình"><textarea rows={2} maxLength={160} value={text} placeholder={value ? topic.line(value) : 'Ghi câu cả nhà đã thống nhất'} onChange={event => setText(event.target.value)} /></Field></>}
    {topic?.talk && <Go Icon={MessageCircle} title="Mở lời về chuyện này" note="Có sẵn câu nhẹ, câu thẳng" onClick={() => desk.talkAbout(topic.talk!)} />}
  </Panel>;
}
export function RuleFormPanel({ id, desk }: { id: string | null; desk: Desk }) {
  const rule = desk.rules.find(row => row.id === id), [form, setForm] = useState<RuleForm>(() => ruleForm(rule)), [error, setError] = useState('');
  const set = (part: Partial<RuleForm>) => { setForm(now => ({ ...now, ...part })); setError(''); };
  const save = () => { const read = readRuleForm(form); if ('error' in read) { setError(read.error); return; } if (desk.save({ home: [ownRule(read.title, read.text, rule?.agreedOn ?? desk.today, id)] }, id ? 'Đã lưu.' : `Đã chốt: ${lower(read.title)}.`)) { desk.show('rules'); desk.back(); } };
  return <Panel title={id ? 'Sửa điều này' : 'Thêm một điều'} className="hk-form" error={error} onClose={desk.back} footer={<><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}><Check size={19} strokeWidth={2.5} aria-hidden="true" />{id ? 'Lưu' : 'Cả nhà chốt'}</button></>}>
    <Field label="Chuyện gì" className="tq-field-name"><input maxLength={40} value={form.title} placeholder="Máy giặt, chỗ để xe, thú cưng" onChange={event => set({ title: event.target.value })} /></Field>
    <Field label="Cả nhà thống nhất thế nào"><textarea rows={3} maxLength={160} value={form.text} placeholder="Giặt đồ trước 21:00, giặt xong lấy đồ ra liền" onChange={event => set({ text: event.target.value })} /></Field>
  </Panel>;
}

// ---------------------------------------------------------------- Tấm gửi cả nhà
export function CardPanel({ desk }: { desk: Desk }) {
  const agreed = desk.rules.filter(rule => rule.agreed), { people } = desk.house, key = JSON.stringify([agreed.map(ruleLine), people]), [card, setCard] = useState<{ key: string; file: File; url: string } | null>(null), [failed, setFailed] = useState(false);
  // Vẽ sẵn lúc mở bảng: iPhone chỉ cho gửi ảnh ngay trong cú chạm, không chờ vẽ xong được.
  useEffect(() => { let live = true, url = ''; setFailed(false); drawHouseCard(agreed, people).then(file => { if (!live) return; url = URL.createObjectURL(file); setCard({ key, file, url }); }, () => { if (live) setFailed(true); }); return () => { live = false; if (url) URL.revokeObjectURL(url); }; }, [key]);
  if (!agreed.length) return null;
  const ready = card?.key === key ? card : null, sends = !!ready && !!navigator.canShare?.({ files: [ready.file] });
  const send = async () => { try { await navigator.share({ files: [ready!.file], title: 'Nhà mình chốt' }); } catch (error) { if ((error as Error)?.name !== 'AbortError') desk.notify('Máy chưa mở được bảng gửi. Chép chữ rồi dán vào nhóm nhé.'); } };
  return <Panel title="Gửi cho cả nhà" className="hk-form" onClose={desk.back} footer={<><CopyButton text={houseText(desk.rules)} desk={desk}>Chép chữ</CopyButton>{sends
    ? <button type="button" className="tq-main" onClick={() => void send()}><Send size={18} strokeWidth={2.4} aria-hidden="true" />Gửi ảnh</button>
    : <a className="tq-main" href={ready?.url} download={ready?.file.name} aria-disabled={!ready || undefined} onClick={event => { if (!ready) event.preventDefault(); else desk.notify('Ảnh nằm trong mục Tải về của máy.'); }}><Download size={19} strokeWidth={2.3} aria-hidden="true" />Tải ảnh</a>}</>}>
    <figure className="og-card" data-tone="sun"><figcaption>Nhà mình chốt</figcaption><ol>{agreed.map(rule => <li key={rule.id}><Art name={ruleLook(rule).art} size={38} /><span>{units(ruleLine(rule))}</span></li>)}</ol>{people.length > 1 && <small>{people.join(', ')}</small>}</figure>
    <p className="tq-note">{failed ? 'Máy chưa vẽ được ảnh. Bạn chép chữ rồi dán vào nhóm nhé.' : 'Gửi vào nhóm chat, hoặc in ra dán ở bếp. Đây là bản ghi của bạn, người ở cùng xem lại rồi hãy coi là chốt.'}</p>
  </Panel>;
}
