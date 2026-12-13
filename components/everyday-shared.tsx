'use client';
import {type ReactNode,useEffect,useState} from 'react';
import {Download,Plus} from 'lucide-react';
import {LifeSaveStatus,useLife} from './life-workspace';
import {TOOL_EVIDENCE} from '../lib/action-boundaries.mjs';
import type {LifeGroup} from '../lib/life-tools';
import {downloadText} from '../lib/text-download.mjs';
export {downloadText} from '../lib/text-download.mjs';
export function WorkspaceFooter({group}:{group:LifeGroup}){return <footer className="workspace-footer"><LifeSaveStatus group={group}/>{group in TOOL_EVIDENCE&&<details className="life-details workspace-explanation"><summary>Về công cụ này</summary><p>{TOOL_EVIDENCE[group as keyof typeof TOOL_EVIDENCE]}</p></details>}</footer>;}
export function WorkspaceAlert(){const life=useLife();return life.localError?<p className="workspace-alert" role="alert">{life.localError}</p>:life.activityError?<p className="workspace-alert" role="status">{life.activityError}</p>:null;}
export function EverydayShell({title,note,group,variant,children,allowConflictedView=false,className='',saveAtEnd=false,heading}:{title:string;note:string;group:LifeGroup;variant?:'day'|'calendar'|'wallet';children:ReactNode;allowConflictedView?:boolean;className?:string;saveAtEnd?:boolean;heading?:ReactNode}){const life=useLife();return <div className={`mini-app-content life-app everyday-app ${variant?`workspace-v69 life-${variant}-page`:''}${className?` ${className}`:''}`}>
 {variant?<WorkspaceAlert/>:heading??<header className="everyday-heading"><h2>{title}</h2><p>{note}</p></header>}
 {life.ready&&(!life.conflicts[group]||allowConflictedView)?<>{!variant&&!saveAtEnd&&<LifeSaveStatus group={group}/>}<div className="workspace-body">{children}</div>{!variant&&saveAtEnd&&<LifeSaveStatus group={group} quiet/>}{variant?<WorkspaceFooter group={group}/>:group in TOOL_EVIDENCE&&<p className="life-caption tool-evidence">{TOOL_EVIDENCE[group as keyof typeof TOOL_EVIDENCE]}</p>}</>:<><LifeSaveStatus group={group} quiet={saveAtEnd}/><p>{life.ready?'Hãy mở bản lưu muốn tiếp tục.':'Đang mở dữ liệu…'}</p></>}
 </div>;}
export function ToolTabs({tabs,value,onChange}:{tabs:[string,string][];value:string;onChange:(v:string)=>void}){return <nav className="everyday-tabs" aria-label="Công cụ"><div>{tabs.map(([id,label])=><button key={id} onClick={()=>onChange(id)} aria-pressed={id===value}>{label}</button>)}</div></nav>;}
/** `max`: giới hạn trên (đ). Vượt giới hạn thì hiện lời nhắc; nơi gọi tự chặn nút lưu bằng `amountOverMax`. */
export const amountOverMax=(value:string,max:number)=>/^\d+$/.test(value)&&Number(value)>max;
export function AmountInput({label,value,onChange,max}:{label:string;value:string;onChange:(v:string)=>void;max?:number}){const over=max!==undefined&&amountOverMax(value,max),hint=max!==undefined?`Tối đa ${max.toLocaleString('vi-VN')} đ`:'';return <label>{label}<div className="everyday-amount-input" data-invalid={over||undefined}><input aria-label={label} aria-invalid={over||undefined} inputMode="numeric" pattern="[0-9]*" maxLength={max!==undefined?String(max).length:11} value={value} placeholder="Chưa nhập" onChange={e=>onChange(e.target.value.replace(/\D/g,''))}/><span>đ</span></div>{max!==undefined&&<small className="everyday-amount-limit" role={over?'alert':undefined} data-over={over||undefined}>{over?`Số dư nhập tối đa ${max.toLocaleString('vi-VN')} đ.`:hint}</small>}</label>;}
export function Empty({children}:{children:ReactNode}){return <div className="everyday-empty">{children}</div>;}
export function Metric({label,value,detail,warning=false}:{label:string;value:string;detail?:string;warning?:boolean}){return <section className={`everyday-result ${warning?'has-warning':''}`} aria-live="polite"><span>{label}</span><strong>{value}</strong>{detail&&<p>{detail}</p>}</section>;}
export function TextExport({title,text}:{title:string;text:string}){
 const [preview,setPreview]=useState(false),[feedback,setFeedback]=useState('');
 useEffect(()=>setFeedback(''),[text]);
 return <details className="life-details" onToggle={e=>setPreview(e.currentTarget.open)}><summary>Xem bản để sao chép / tải</summary>{preview&&<><pre className="everyday-export-preview">{text}</pre><div className="life-actions"><button type="button" className="life-secondary" onClick={async()=>{try{await navigator.clipboard.writeText(text);setFeedback('Đã sao chép');}catch{setFeedback('Chưa sao chép được. Hãy chọn văn bản trong bản xem trước để sao chép.');}}}>Sao chép</button><button type="button" className="life-secondary" onClick={()=>{try{downloadText('toi-tu-lap-'+title+'.txt',text);setFeedback('Đã yêu cầu tải tệp .txt. Kiểm tra mục Tải xuống của trình duyệt; nếu chưa thấy tệp, dùng Sao chép.');}catch{setFeedback('Chưa tạo được tệp tải xuống. Giữ trang mở và dùng Sao chép.');}}}><Download size={16}/>Tải văn bản</button></div><p role="status" aria-live="polite">{feedback}</p></>}</details>;
}
export function AddRow({onClick,label='Thêm khoản'}:{onClick:()=>void;label?:string}){return <button className="life-add" onClick={onClick}><Plus size={17}/>{label}</button>;}
