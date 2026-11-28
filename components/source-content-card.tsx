'use client';
import type {ReactNode} from 'react';
/** Shared read-only surface: native source artwork and data are supplied by the caller. */
export function SourceContentCard({kind,label,status,title,note,lead,children,footer,onOpen,ariaLabel,entryId,app,stage}:{kind:string;label:string;status?:string;title:string;note?:string;lead?:ReactNode;children?:ReactNode;footer?:ReactNode;onOpen:()=>void;ariaLabel?:string;entryId?:string;app?:string;stage?:string}){
 return <article className={'th-record th-record--'+kind} data-source-card={kind} data-entry-id={entryId} data-app={app} data-stage={stage}><button type="button" className="th-record-open" onClick={onOpen} aria-label={ariaLabel||'Mở '+title}><span className="th-record-top"><span>{label}</span>{status&&<span className="th-record-stage">{status}</span>}</span>{lead}<h5 className="th-record-title">{title}</h5>{children}{note&&<span className="th-record-note">{note}</span>}{footer}</button></article>;
}
