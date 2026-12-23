'use client';
import {ArrowUpRight,BadgePercent,Check,ChevronRight,Plus,ShieldCheck} from 'lucide-react';
import {currentPaperLines,paperDayText,paperFees} from '../lib/papers-os.mjs';
import type {DossierRecord} from '../lib/papers';
import type {PaperSource,PaperTemplate} from '../content/papers-catalog';

export function PaperSourceList({sources}:{sources:readonly PaperSource[]}){
 return <>{sources.map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer"><span>{s.label}<small>Đọc ngày {s.read}</small></span><ArrowUpRight size={17}/></a>)}</>;
}

/** Nơi làm, thời gian, lệ phí. Giá giảm và diện miễn phí tự ẩn sau ngày cuối. */
export function DossierFacts({template,today,onGuide}:{template:PaperTemplate;today:string;onGuide:(id:string)=>void}){
 const facts=currentPaperLines(template.facts,today),fees=paperFees(template.fees,today),free=template.free&&today<=template.free.until?template.free:undefined,sale=fees.find(f=>f.until)?.until;
 if(!facts.length&&!fees.length&&!free)return null;
 return <section className="papers-facts" aria-label="Thông tin nhanh">
  {facts.length>0&&<dl>{facts.map(f=><div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>}
  {fees.length>0&&<div className="papers-fees"><h4>Lệ phí</h4><ul>{fees.map(f=><li key={f.what}><span>{f.what}</span><span className="papers-price">{f.was&&<><s><span className="papers-sr">Giá thường </span>{f.was}</s><span className="papers-sr">, giảm còn </span></>}<strong>{f.price}</strong></span></li>)}</ul>{sale&&<p>Giá đang giảm, nộp đến hết {paperDayText(sale)}.</p>}</div>}
  {free&&<button type="button" className="papers-free" onClick={()=>onGuide(free.guide)}><BadgePercent size={21}/><span>{free.text}<small>Đến hết {paperDayText(free.until)} · Xem 5 thông tin đó là gì</small></span><ChevronRight size={17}/></button>}
 </section>;
}

/** Việc chung hiện sẵn; giấy chỉ một số người cần thì hỏi trường hợp trước, đúng mới mở ra. */
export function DossierChecklist({template,record,onApply,onCheck}:{template:PaperTemplate;record:DossierRecord;onApply:(id:string)=>void;onCheck:(id:string)=>void}){
 const always=template.items.filter(i=>!i.when),extra=template.items.filter(i=>i.when);
 const row=(i:PaperTemplate['items'][number])=><label className="papers-check-label"><input type="checkbox" checked={record.checks.includes(i.id)} onChange={()=>onCheck(i.id)}/><span><strong>{i.title}</strong><small>{i.note}</small></span></label>;
 return <>
  <div className="papers-checklist">{always.map(i=><div className="papers-check-item" key={i.id}>{row(i)}</div>)}</div>
  {extra.length>0&&<section className="papers-extra"><h4>Bạn có thuộc trường hợp này không?</h4><div className="papers-checklist">{extra.map(i=>{const on=record.applies.includes(i.id);return <div className={`papers-check-item papers-case${on?' on':''}`} key={i.id}><button type="button" className="papers-condition" aria-pressed={on} onClick={()=>onApply(i.id)}><span>{on?<Check size={16}/>:<Plus size={16}/>}</span>{i.when}</button>{on&&row(i)}</div>;})}</div></section>}
 </>;
}

export function DossierStuck({template}:{template:PaperTemplate}){
 return <section className="papers-stuck"><h4>{template.stuckTitle||'Hay vướng'}</h4><ul>{template.stuck.map(line=><li key={line}>{line}</li>)}</ul><p><ShieldCheck size={18}/><span>{template.caution}</span></p></section>;
}
