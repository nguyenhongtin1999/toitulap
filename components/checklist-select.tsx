'use client';
import {useEffect,useId,useRef,useState,type KeyboardEvent} from 'react';
import {Check,ChevronDown,Search} from 'lucide-react';

export type ChecklistSelectOption={value:string;label:string;description?:string;disabled?:boolean};
const normalize=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLocaleLowerCase('vi-VN').trim();
export function filterChecklistOptions(options:ChecklistSelectOption[],query:string){
 const words=normalize(query).split(/\s+/).filter(Boolean);
 return options.filter(option=>words.every(word=>normalize(option.label+' '+(option.description||'')).includes(word)));
}
export function moveChecklistSelectFocus(options:ChecklistSelectOption[],current:string|undefined,key:string){
 const enabled=options.filter(option=>!option.disabled);if(!enabled.length)return undefined;
 const index=enabled.findIndex(option=>option.value===current);
 if(key==='Home')return enabled[0].value;
 if(key==='End')return enabled.at(-1)!.value;
 return enabled[Math.max(0,Math.min(enabled.length-1,index+(key==='ArrowUp'?-1:1)))].value;
}

export function ChecklistSelect({label,value,options,onChange,required=false,disabled=false,searchPlaceholder='Tìm trong danh sách',className=''}:{label:string;value:string;options:ChecklistSelectOption[];onChange:(value:string)=>void;required?:boolean;disabled?:boolean;searchPlaceholder?:string;className?:string}){
 const id=useId(),root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),list=useRef<HTMLDivElement>(null),panel=useRef<HTMLDivElement>(null),native=useRef<HTMLSelectElement>(null);
 const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[focused,setFocused]=useState<string|undefined>(),[invalid,setInvalid]=useState(false);
 const typed=useRef({text:'',at:0});
 const missing=!!value&&!options.some(option=>option.value===value);
 const choices=missing?[{value,label:'Mục đã chọn không còn trong danh sách',disabled:true},...options]:options;
 const selected=choices.find(option=>option.value===value),filtered=filterChecklistOptions(choices,query);
 const active=filtered.find(option=>option.value===focused&&!option.disabled)||filtered.find(option=>!option.disabled);
 const activeIndex=active?filtered.indexOf(active):-1,searchable=options.length>7||!!query;
 const close=(restore=false)=>{setOpen(false);setQuery('');typed.current={text:'',at:0};if(restore)trigger.current?.focus({preventScroll:true});};
 const show=(edge?:'Home'|'End')=>{if(disabled)return;setQuery('');typed.current={text:'',at:0};setFocused(edge?moveChecklistSelectFocus(choices,value,edge):selected&&!selected.disabled?value:choices.find(option=>!option.disabled)?.value);setOpen(true);};
 const choose=(next:string)=>{if(disabled||!choices.some(option=>option.value===next&&!option.disabled))return;setInvalid(false);close(true);if(next!==value)onChange(next);};

 useEffect(()=>{native.current?.setCustomValidity(required&&selected?.disabled?'Chọn một mục đang có trong danh sách.':'');},[required,selected?.disabled,value]);
 useEffect(()=>{
  if(!open)return;
  list.current?.focus({preventScroll:true});panel.current?.scrollIntoView({block:'nearest',behavior:'auto'});
  const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(false);};
  document.addEventListener('pointerdown',outside,true);
  return()=>document.removeEventListener('pointerdown',outside,true);
 },[open]);
 useEffect(()=>{
  if(!open||!list.current)return;
  const box=list.current,row=box.querySelector<HTMLElement>('[data-focused="true"]');if(!row)return;
  const bottom=row.offsetTop+row.offsetHeight;
  if(row.offsetTop<box.scrollTop)box.scrollTop=row.offsetTop;
  else if(bottom>box.scrollTop+box.clientHeight)box.scrollTop=bottom-box.clientHeight;
 },[open,active?.value,activeIndex,query]);

 const keys=(event:KeyboardEvent<HTMLElement>,search=false)=>{
  if(event.nativeEvent.isComposing||event.keyCode===229)return;
  if(event.key==='ArrowDown'||event.key==='ArrowUp'||!search&&(event.key==='Home'||event.key==='End')){
   event.preventDefault();setFocused(moveChecklistSelectFocus(filtered,active?.value,event.key));if(!search)list.current?.focus({preventScroll:true});return;
  }
  if(event.key==='Enter'||!search&&event.key===' '){event.preventDefault();if(active)choose(active.value);return;}
  if(!search&&event.key.length===1&&!event.altKey&&!event.ctrlKey&&!event.metaKey){
   event.preventDefault();const now=Date.now(),character=normalize(event.key);
   typed.current={text:now-typed.current.at<700?typed.current.text+character:character,at:now};
   const enabled=filtered.filter(option=>!option.disabled),at=enabled.findIndex(option=>option.value===active?.value);
   const ordered=[...enabled.slice(at+1),...enabled.slice(0,at+1)];
   const found=ordered.find(option=>normalize(option.label).startsWith(typed.current.text))||ordered.find(option=>normalize(option.label).startsWith(character));
   if(found){setFocused(found.value);list.current?.focus({preventScroll:true});}
  }
 };
 return <div ref={root} className={'ck-select-field '+className} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))close();}} onKeyDown={event=>{if(open&&event.key==='Escape'&&!event.nativeEvent.isComposing&&event.keyCode!==229){event.preventDefault();event.stopPropagation();close(true);}}}>
  <span id={id+'-label'} className="ck-select-label-text">{label}</span>
  {/* Keep form constraint validation, without exposing a native popup. */}
  <select ref={native} className="ck-select-native" hidden aria-hidden="true" tabIndex={-1} value={value} required={required} disabled={disabled} onChange={event=>choose(event.target.value)} onInvalid={event=>{event.preventDefault();setInvalid(true);show();}}>{choices.map(option=><option key={option.value} value={option.value} disabled={option.disabled}>{option.label}{option.description?' · '+option.description:''}</option>)}</select>
  <button ref={trigger} type="button" className="ck-select-trigger" disabled={disabled} aria-labelledby={id+'-label '+id+'-value'} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?id+'-list':undefined} aria-invalid={invalid||undefined} aria-describedby={required?id+'-required':undefined} onClick={()=>open?close():show()} onKeyDown={event=>{if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();show(event.key==='ArrowUp'||event.key==='End'?'End':event.key==='Home'?'Home':undefined);}}}>
   <span className="ck-select-current"><span id={id+'-value'} title={selected?.label}>{selected?.label||'Chọn một mục'}</span>{selected?.description&&<small>{selected.description}</small>}</span><ChevronDown size={18} aria-hidden="true"/>
  </button>
  {required&&<span id={id+'-required'} className="ck-select-sr">Bắt buộc chọn một mục.</span>}
  {invalid&&<small className="ck-select-error" role="alert">Chọn một mục để tiếp tục.</small>}
  {missing&&<small role="status">Mục đã chọn không còn trong danh sách. Chọn lại để tiếp tục; nội dung đang nhập vẫn được giữ.</small>}
  {open&&<div ref={panel} className="ck-select-panel">
   {searchable&&<div className="ck-select-search"><Search size={17} aria-hidden="true"/><input type="search" value={query} maxLength={120} autoComplete="off" aria-label={'Tìm trong '+label.toLocaleLowerCase('vi-VN')} placeholder={searchPlaceholder} onChange={event=>{setQuery(event.target.value);setFocused(undefined);}} onKeyDown={event=>{keys(event,true);if(event.key==='ArrowDown'||event.key==='ArrowUp')list.current?.focus({preventScroll:true});}}/></div>}
   <div ref={list} id={id+'-list'} className="ck-select-options" role="listbox" tabIndex={0} aria-labelledby={id+'-label'} aria-activedescendant={activeIndex>=0?id+'-option-'+activeIndex:undefined} onKeyDown={event=>keys(event)}>
    {filtered.map((option,index)=><div id={id+'-option-'+index} key={option.value} className="ck-select-option" role="option" tabIndex={-1} aria-selected={option.value===value} aria-disabled={option.disabled||undefined} data-focused={option===active||undefined} title={option.label} onFocus={()=>{if(!option.disabled)setFocused(option.value);}} onMouseDown={event=>event.preventDefault()} onMouseEnter={()=>{if(!option.disabled)setFocused(option.value);}} onClick={()=>choose(option.value)}><span><span>{option.label}</span>{option.description&&<small>{option.description}</small>}</span>{option.value===value&&<Check size={18} aria-hidden="true"/>}</div>)}
    {!filtered.length&&<p className="ck-select-empty" role="status">Không tìm thấy mục phù hợp.</p>}
   </div>
  </div>}
 </div>;
}
