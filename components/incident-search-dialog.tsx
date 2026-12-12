'use client';
import {useEffect,useRef,useState,type Ref} from 'react';
import {ChevronRight,ClipboardCheck,LayoutGrid,Search,SearchX,ShieldAlert,Wrench,X} from 'lucide-react';
import {incidentArt} from '../lib/incident-art';
import {LifeDialog} from './life-dialog';
import {normalizeIncidentQuery,searchIncidentLibrary,type IncidentSearchFilter,type IncidentSearchResult,type IncidentSearchTool} from '../lib/incident-search';
import type {Incident,IncidentTab,IncidentTicket} from '../lib/incident-types';
import type {IncidentGuideTarget} from '../lib/incident-guide-target';

type Actions={onIncident:(incident:Incident,tab:IncidentTab,branchId?:string,guideTarget?:IncidentGuideTarget)=>void;onTool:(tool:IncidentSearchTool)=>void};
type Props=Actions&{tickets:Readonly<Record<string,IncidentTicket>>;onClose:()=>void};
const FILTERS=[['all','Tất cả',LayoutGrid],['incidents','Sự cố',ShieldAlert],['tools','Công cụ',Wrench],['tickets','Phiếu',ClipboardCheck]] as const;
const SUGGESTIONS=['Hoàn cọc','Tiền trừ chưa nhận','BHYT','Sửa xe vẫn lỗi'];
const SHORTCUT_LABELS:Record<string,string>={help:'Trợ giúp',followup:'Phiếu',message:'Soạn lời',notes:'Ghi nhanh'};

export function IncidentSearchDialog({tickets,onClose,onIncident,onTool}:Props){
 const [query,setQuery]=useState(''),[filter,setFilter]=useState<IncidentSearchFilter>('all'),input=useRef<HTMLInputElement>(null),list=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(list.current)list.current.scrollTop=0;},[query,filter]);
 return <LifeDialog title="Tìm trong Sự Cố" className="incident-search-dialog" initialFocus="field" onClose={onClose}>
  <IncidentSearchContent query={query} filter={filter} tickets={tickets} onQuery={setQuery} onFilter={setFilter} onClear={()=>{setQuery('');input.current?.focus();}} onIncident={onIncident} onTool={onTool} inputRef={input} listRef={list}/>
 </LifeDialog>;
}

export function IncidentSearchContent({query,filter,tickets,onQuery,onFilter,onClear,onIncident,onTool,inputRef,listRef}:Actions&{
 query:string;filter:IncidentSearchFilter;tickets:Readonly<Record<string,IncidentTicket>>;onQuery:(value:string)=>void;onFilter:(value:IncidentSearchFilter)=>void;onClear:()=>void;inputRef?:Ref<HTMLInputElement>;listRef?:Ref<HTMLDivElement>;
}){
 const hasQuery=!!normalizeIncidentQuery(query),results=searchIncidentLibrary(query,filter,tickets);
 const choose=(result:IncidentSearchResult)=>{
  if(result.kind==='tool'){if(result.tool.target.kind==='tickets'){onFilter('tickets');onQuery('');}else onTool(result.tool);}
  else if(result.kind==='incident'&&result.guideTarget)onIncident(result.incident,result.tab,result.branchId,result.guideTarget);
  else onIncident(result.incident,result.tab,result.kind==='incident'?result.branchId:undefined);
 };
 const groups=['incident','tool','ticket'] as const;
 const summary=hasQuery?`${results.length} kết quả phù hợp`:filter==='all'?`${results.filter(result=>result.kind==='incident').length} sự cố · ${results.filter(result=>result.kind==='tool').length} công cụ liên quan`:filter==='incidents'?`${results.length} tình huống trong thư viện`:filter==='tools'?`${results.length} công cụ và tính năng liên quan`:`${results.length} trang phiếu theo dõi`;
 return <div className="incident-search-layout">
  <div className="incident-search-controls">
   <form className="incident-search-form" role="search" aria-label="Tìm trong thư viện Sự Cố" onSubmit={event=>event.preventDefault()}>
    <label className="incident-search-field"><Search size={19} aria-hidden="true"/><input ref={inputRef} type="search" value={query} maxLength={160} onChange={event=>onQuery(event.target.value)} placeholder="Tìm sự cố hoặc công cụ…" aria-label="Từ khoá trong thư viện Sự Cố" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search"/></label>
    {query&&<button type="button" className="incident-search-clear" aria-label="Xoá từ khoá" onClick={onClear}><X size={17} aria-hidden="true"/></button>}
   </form>
   <nav className="incident-search-filters" aria-label="Loại kết quả">{FILTERS.map(([id,label,Icon])=><button key={id} type="button" aria-pressed={filter===id} onClick={()=>onFilter(id)}><Icon size={15} aria-hidden="true"/>{label}</button>)}</nav>
   <p className="incident-search-summary" role="status" aria-live="polite" aria-atomic="true">{summary}</p>
  </div>
  <div className="incident-search-results" ref={listRef} tabIndex={0} role="region" aria-label="Kết quả tìm kiếm Sự Cố">
   {!hasQuery&&filter==='all'&&<section className="incident-search-suggestions" aria-label="Gợi ý từ khoá"><span>GỢI Ý TỪ KHOÁ</span><div>{SUGGESTIONS.map(value=><button key={value} type="button" onClick={()=>{onFilter('all');onQuery(value);}}>{value}<Search size={12} aria-hidden="true"/></button>)}</div></section>}
   {groups.map(kind=>{
    const found=results.filter(result=>result.kind===kind);if(!found.length)return null;
    const preview=!hasQuery&&filter==='all',shown=preview?found.slice(0,kind==='incident'?2:4):found;
    const layout=!hasQuery&&kind==='incident'?'cards':preview&&kind==='tool'?'shortcuts':'rows';
    const title=kind==='incident'?'Thư viện sự cố':kind==='tool'?'Công cụ liên quan':'Phiếu theo dõi';
    const nextFilter:IncidentSearchFilter=kind==='incident'?'incidents':kind==='tool'?'tools':'tickets';
    return <section key={kind} className="incident-search-group" aria-labelledby={'incident-search-'+kind}>
     <div className="incident-search-group-heading"><h4 id={'incident-search-'+kind}>{title}</h4>{shown.length<found.length?<button type="button" className="incident-search-more" aria-label={`Xem đủ ${found.length} ${kind==='incident'?'sự cố':kind==='tool'?'công cụ':'phiếu'}`} onClick={()=>onFilter(nextFilter)}>Xem đủ {found.length}<ChevronRight size={14} aria-hidden="true"/></button>:<span>{found.length} mục</span>}</div>
     <div className="incident-search-rows" data-layout={layout}>{shown.map(result=>{const Icon=result.Icon,shortcut=layout==='shortcuts',showLabel=!shortcut&&(result.kind!=='tool'||result.label!=='Công cụ hỗ trợ');return <button key={result.id} type="button" data-search-id={result.id} data-search-kind={result.kind} data-tool-id={result.kind==='tool'?result.tool.id:undefined} data-tone={result.kind==='incident'?result.incident.tone:undefined} aria-label={shortcut?result.title:undefined} onClick={()=>choose(result)}>
      <span className="incident-search-result-icon" aria-hidden="true">{result.kind==='incident'?<img src={incidentArt(result.incident.id)} alt="" width={64} height={64} decoding="async" loading="lazy"/>:<Icon size={20}/>}</span>
      <span className="incident-search-result-copy">{showLabel&&<small>{result.label}</small>}<strong>{shortcut&&result.kind==='tool'?SHORTCUT_LABELS[result.tool.id]||result.title:result.title}</strong><span>{result.description}</span></span>{layout==='rows'&&<ChevronRight size={16} aria-hidden="true"/>}
     </button>;})}</div>
    </section>;
   })}
   {!results.length&&<section className="incident-search-empty"><span aria-hidden="true"><SearchX size={28}/></span><h4>Chưa tìm thấy nội dung phù hợp</h4><p>Thử từ ngắn hơn như “mất giấy tờ”, “tiền trọ” hoặc “nhờ giúp”.</p><div><button type="button" onClick={()=>{onFilter('all');onQuery('Mất giấy tờ');}}>Mất giấy tờ</button><button type="button" onClick={()=>{onFilter('all');onQuery('Nhờ giúp');}}>Nhờ giúp</button></div></section>}
   {!hasQuery&&filter==='tickets'&&<p className="incident-search-note">Chọn một sự cố để xem phiếu. Phiếu mới chỉ được tạo khi bạn nhấn “Tạo phiếu theo dõi” trên trang đó.</p>}
  </div>
 </div>;
}
