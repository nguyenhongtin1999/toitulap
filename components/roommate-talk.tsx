'use client';
// Phần Mở lời của trang Ở ghép: năm chuyện hay vướng, mỗi chuyện ba bước từ nhắc nhẹ tới hẹn ngồi lại; cùng bảng sửa câu rồi chép hay gửi.
// Câu viết sẵn chỉ để gợi ý, gửi hay không là do người dùng bấm. Kiểu dáng ở app/roommate-bento.css (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
import { useEffect, useRef, useState } from 'react';
import { Pencil, Send } from 'lucide-react';
import { Close, Head, order } from './bento-parts';
import { Art, CopyButton, Panel, type Desk } from './roommate-parts';
import { TALK_STEPS, TALK_TONES, talks, type TalkId } from '../lib/shared-home-look';

export function TalkPart({ desk, topic, onTopic }: { desk: Desk; topic: TalkId; onTopic: (topic: TalkId) => void }) {
  const list = talks(desk.bills, desk.house), talk = list.find(row => row.id === topic) ?? list[0]!, strip = useRef<HTMLDivElement>(null);
  // Chuyện được chọn từ phần khác thì kéo hàng hình tới đúng chỗ để thấy nó.
  useEffect(() => { const row = strip.current, on = row?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (row && on) row.scrollLeft = Math.max(0, on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2); }, [topic]);
  return <>
    <Head note="Năm chuyện hay vướng nhất" title="Mở lời" />
    <div className="og-topics" ref={strip} role="group" aria-label="Chuyện gì">{list.map((row, i) => <button type="button" key={row.id} aria-pressed={row.id === talk.id} style={order(i)} onClick={() => onTopic(row.id)}><i data-tone={row.tone}><Art name={row.art} size={66} /></i><small>{row.title}</small></button>)}</div>
    <ol className="og-steps" key={talk.id}>{talk.lines.map((line, i) => <li key={line} data-tone={TALK_TONES[i]} style={order(i)}><small>{TALK_STEPS[i]}</small><button type="button" onClick={() => desk.open({ kind: 'write', title: talk.title, text: line, talk: talk.id })}><strong>{line}</strong><span><Pencil size={16} strokeWidth={2.4} aria-hidden="true" />Sửa rồi gửi</span></button></li>)}</ol>
    <section className="tq-card og-three"><h3>Ba câu là đủ</h3><ol><li>Chuyện gì đang xảy ra, nói bằng việc và con số.</li><li>Nó ảnh hưởng tới mình thế nào.</li><li>Từ giờ mình muốn gì, và hỏi lại ý của bạn ấy.</li></ol></section>
  </>;
}
export function WritePanel({ title, text: start, talk, desk }: { title: string; text: string; talk?: TalkId; desk: Desk }) {
  const [text, setText] = useState(start), lines = talk ? talks(desk.bills, desk.house).find(row => row.id === talk)!.lines : [], others = lines.filter(line => line !== text), ready = text.trim(), shares = typeof navigator.share === 'function';
  const send = () => { navigator.share({ text: ready.replace(/\u00a0/g, ' ') }).then(desk.back, () => {}); };
  return <Panel title={title} className="hk-form" onClose={desk.back} footer={shares
    ? <><CopyButton text={text} desk={desk} /><button type="button" className="tq-main" disabled={!ready} onClick={send}><Send size={18} strokeWidth={2.4} aria-hidden="true" />Gửi qua app khác</button></>
    : <><Close onClick={desk.back} /><CopyButton text={text} desk={desk} className="tq-main">Chép để gửi</CopyButton></>}>
    <label className="px-draft"><span>Sửa lại theo ý bạn</span><textarea rows={4} maxLength={500} value={text} placeholder="Chuyện gì đang xảy ra, ảnh hưởng tới mình thế nào, từ giờ mình muốn gì." onChange={event => setText(event.target.value)} /></label>
    {others.length > 0 && others.length < lines.length && <div className="hk-fill"><p className="hk-label">Đổi mức khác</p><div className="px-lines" role="group" aria-label="Đổi mức khác">{others.map(line => <button type="button" key={line} onClick={() => setText(line)}><span>{line}</span></button>)}</div></div>}
    <p className="tq-note">App không tự gửi. Câu này chỉ đi khi bạn chép hoặc bấm gửi.</p>
  </Panel>;
}
