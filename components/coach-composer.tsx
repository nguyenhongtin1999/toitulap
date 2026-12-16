'use client';
import {useEffect,type RefObject} from 'react';
import {ArrowUp,Mic,Square} from 'lucide-react';
import type {ReactNode} from 'react';

type Props={value:string;onChange:(value:string)=>void;onSend:(value:string)=>void;onVoice:()=>void;listening:boolean;ready:boolean;inputRef:RefObject<HTMLTextAreaElement|null>;contextHostRef?:(host:HTMLDivElement|null)=>void;suggestHostRef?:(host:HTMLDivElement|null)=>void;floatHostRef?:(host:HTMLDivElement|null)=>void;banner?:ReactNode;placeholder?:string;variant?:'start'|'chat';attachments?:ReactNode;hasAttachments?:boolean};
export function CoachComposer({value,onChange,onSend,onVoice,listening,ready,inputRef,contextHostRef,suggestHostRef,floatHostRef,banner,placeholder='Nhắn chuyện bạn muốn gỡ…',variant='chat',attachments,hasAttachments=false}:Props){
 const canSend=ready&&(!!value.trim()||hasAttachments),showCount=value.length>=400;
 const submit=()=>{if(canSend)onSend(value);};
 useEffect(()=>{
  const input=inputRef.current;if(!input)return;
  const resize=()=>{input.style.height='auto';const maximum=parseFloat(getComputedStyle(input).maxHeight)||160;input.style.height=Math.min(input.scrollHeight,maximum)+'px';};
  resize();window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize);
 },[value,inputRef]);
 return <form className="coach-chat-composer" data-variant={variant} onSubmit={event=>{event.preventDefault();submit();}} aria-label="Nhắn Cò Vàng">
  <label htmlFor="coach-chat-input" className="coach-input-label">Nhắn Cò Vàng</label>
  {floatHostRef&&<div className="coach-float-host" ref={floatHostRef}/>}
  {listening&&<div className="coach-voice-status" role="status"><span className="coach-voice-dot" aria-hidden="true"/><strong>Đang nghe…</strong><span className="coach-voice-wave" aria-hidden="true"><i/><i/><i/><i/><i/></span><small>Chạm mic để dừng</small></div>}
  {banner}
  {suggestHostRef&&<div className="coach-suggest-host" ref={suggestHostRef}/>}
  {attachments}
  <div className="coach-composer-input"><textarea id="coach-chat-input" ref={inputRef} rows={1} maxLength={500} value={value} onChange={event=>onChange(event.target.value)} aria-describedby={showCount?'coach-character-count':undefined} onKeyDown={event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing&&event.nativeEvent.keyCode!==229&&!window.matchMedia('(pointer: coarse)').matches){event.preventDefault();submit();}}} enterKeyHint="enter" placeholder={placeholder} autoComplete="off"/>{contextHostRef&&<div className="coach-context-host" ref={contextHostRef}/>}<button type="button" className="coach-voice-button" aria-label={listening?'Dừng nhập giọng nói':'Nhập bằng giọng nói'} aria-pressed={listening} onClick={onVoice}>{listening?<Square size={15} fill="currentColor" strokeWidth={0} aria-hidden="true"/>:<Mic size={20} strokeWidth={2.1} aria-hidden="true"/>}</button><button type="submit" className="coach-send-button" aria-label="Gửi cho Cò Vàng" disabled={!canSend}><ArrowUp size={21} strokeWidth={2.4} aria-hidden="true"/></button></div>
  {showCount&&<p id="coach-character-count" className="coach-character-count" data-limit={value.length>=500||undefined}><span>{value.length>=500?'Đã chạm giới hạn ký tự':'Còn '+(500-value.length)+' ký tự'}</span><span>{value.length}/500</span></p>}
 </form>;
}
