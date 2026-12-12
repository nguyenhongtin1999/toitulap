'use client';
import {useRef} from 'react';
import {ArrowDown,CalendarClock,ChevronRight,ClipboardCheck,HeartPulse,House,LayoutGrid,Route,Search,SearchX,ShieldAlert} from 'lucide-react';
import {incidentArt} from '../lib/incident-art';
import type {LucideIcon} from 'lucide-react';
import {IncidentSOSCard} from './incident-sos-card';
import {IncidentTicketShelf} from './incident-ticket-shelf';
import {incidentTicketCounts,incidentTicketEntries,type IncidentTicketFilter} from '../lib/incident-tickets';
import type {Incident,IncidentCategory,IncidentTab,IncidentTicket} from '../lib/incident-types';

type Props={
 incidents:readonly Incident[];filters:readonly ('Tất cả'|IncidentCategory)[];filter:'Tất cả'|IncidentCategory;
 ticketIds:readonly string[];tickets:Record<string,IncidentTicket>;
 onFilter:(filter:'Tất cả'|IncidentCategory)=>void;onOpen:(incident:Incident,tab?:IncidentTab)=>void;
 onHelp:()=>void;onSearch:()=>void;ready:boolean;ticketFilter:IncidentTicketFilter;onTicketFilter:(filter:IncidentTicketFilter)=>void;
};

const FILTER_ICONS:Record<'Tất cả'|IncidentCategory,LucideIcon>={
 'Tất cả':LayoutGrid,'An toàn':ShieldAlert,'Mất mát':SearchX,'Tiền & nhà':House,'Việc & lịch':CalendarClock,'Sức khỏe':HeartPulse,'Di chuyển':Route,
};

export function IncidentCatalogPage({incidents,filters,filter,ticketIds,tickets,onFilter,onOpen,onHelp,onSearch,ready,ticketFilter,onTicketFilter}:Props){
 const libraryTitle=useRef<HTMLHeadingElement>(null),ticketTitle=useRef<HTMLHeadingElement>(null),counts=incidentTicketCounts(incidentTicketEntries(ticketIds,tickets));
 const chooseIncident=()=>{if(!ready)return;onFilter('Tất cả');libraryTitle.current?.focus({preventScroll:true});libraryTitle.current?.scrollIntoView({block:'start',behavior:'auto'});};
 return <div className="mini-app-content incident-app">
  <IncidentSOSCard onHelp={onHelp}/>
  {ready&&counts.all>0&&<button type="button" className="it-shelf-jump" onClick={()=>{onTicketFilter('all');ticketTitle.current?.focus({preventScroll:true});ticketTitle.current?.scrollIntoView({block:'start',behavior:'auto'});}}><ClipboardCheck size={20} aria-hidden="true"/><span><strong>Xem {counts.all} phiếu của bạn</strong><small>{counts.active>0?`${counts.active} việc còn theo dõi`:'Xem lại những việc bạn đã ghi'}</small></span><ArrowDown size={17} aria-hidden="true"/></button>}
  <div className="section-title"><div><span>12 CHỦ ĐỀ · 36 VƯỚNG MẮC THỰC TẾ</span><h3 ref={libraryTitle} tabIndex={-1}>Việc gì vừa xảy ra?</h3></div><button type="button" aria-label="Tìm trong Sự Cố" aria-haspopup="dialog" onClick={onSearch}><Search size={16} aria-hidden="true"/>Tìm</button></div>
  <nav className="incident-filters" aria-label="Lọc nhóm sự cố">{filters.map(value=>{const Icon=FILTER_ICONS[value];return <button type="button" key={value} className={filter===value?'active':''} data-filter={value} aria-pressed={filter===value} onClick={()=>onFilter(value)}><span className="incident-filter-glyph" aria-hidden="true"><Icon size={17} aria-hidden="true" focusable="false"/></span><span className="incident-filter-label">{value}</span></button>;})}</nav>
  <section className="incident-grid" aria-label="Chọn tình huống cần xử lý">{incidents.map(item=>{const Icon=item.Icon;return <button type="button" key={item.id} className={`incident-tile tone-card-${item.tone}`} data-tone={item.tone} data-incident-id={item.id} onClick={()=>onOpen(item)}>
   <span className="incident-tile-picture" aria-hidden="true"><img src={incidentArt(item.id)} alt="" width={112} height={112} loading="lazy" decoding="async"/><i><Icon size={14}/></i></span>
   <em>{item.category}</em><strong>{item.title}</strong><small>{item.first}</small><ChevronRight size={16} aria-hidden="true"/>
  </button>;})}</section>
  <IncidentTicketShelf headingRef={ticketTitle} ticketIds={ticketIds} tickets={tickets} filter={ticketFilter} ready={ready} onFilter={onTicketFilter} onOpen={onOpen} onChooseIncident={chooseIncident}/>
 </div>;
}
