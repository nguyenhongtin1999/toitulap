'use client';
import {homeAppSourceLabel} from '../lib/app-names.mjs';
import {useEffect,useRef,useState} from 'react';
import {CollectionSaveButton} from './collection-save';
import {GuideShareButton} from './guide-share';
import {WorkspaceAlert,WorkspaceFooter} from './everyday-shared';
import {ShoppingHandoff} from './shopping-handoff';
import {ArrowUpRight,Bookmark,Download,Check,ChevronRight,Circle,CircleCheck,Clock,Copy,Flag,Search,Sparkles,X} from 'lucide-react';
import {GUIDES,type Guide} from '../content/guides';
import {LifeSaveStatus,useLife} from './life-workspace';
import {ProjectPlanner,ChorePlanner} from './guide-plans';
import {GuideNote,guideSticker,guideTone} from './guide-note';
import {offlineBooklet} from '../lib/personal-library.mjs';
import {useWebEditorial} from './use-web-editorial';
import {useCmsChannel} from './use-cms-channel';
import {cmsGuideCollection,cmsListed,cmsGuideRecord,newExploreGuide} from '../lib/cms-guide-presentation';
import {CmsGuideContent,CmsGuideUnavailable} from './cms-guide-content';
import type {CmsChannel} from '../lib/guide-cms';
import {orderWebEditorialItems,presentGuide} from '../lib/editorial-presentation';
import type {EditorialWebReleases} from '../lib/editorial-directory';
export function foldGuide(value:string){return value.toLocaleLowerCase('vi-VN').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');}
const noReleases: EditorialWebReleases = new Map();
export function findGuides(query:string,releases:EditorialWebReleases=noReleases,channel:CmsChannel|null=null){
 const terms=foldGuide(query.trim()).split(/\s+/).filter(Boolean);
 return cmsGuideCollection('explore',orderWebEditorialItems('explore',GUIDES,g=>g.id,releases).map(g=>presentGuide('explore',g,releases)),channel,newExploreGuide).filter(cmsListed)
  .filter(g=>terms.every(t=>foldGuide([g.title,g.category,g.editorialHint,...(g.editorialTerms??[]),...g.summary,...g.steps].join(' ')).includes(t)));
}
export function shoppingCheckId(line:string){let hash=2166136261;for(const char of line.trim())hash=Math.imul(hash^char.codePointAt(0)!,16777619);return `item:${(hash>>>0).toString(36)}:${line.trim().length}`;}
type Props={selected:string|null;onSelect:(id:string|null)=>void;onTool:(target:string,variant?:string)=>void;onTasks:(titles:string[],source:string)=>void};
export function GuideLibrary({selected,onSelect,onTool,onTasks}:Props){
 const life=useLife(),r=life.values.guides,[query,setQuery]=useState(''),[category,setCategory]=useState('Tất cả'),[onlySaved,setOnlySaved]=useState(false);
 // Opening a guide starts at its top; going back returns to the same spot in the notebook.
 const rootRef=useRef<HTMLDivElement>(null),listScroll=useRef<number|null>(null),searchBox=useRef<HTMLInputElement>(null);
 const scroller=()=>rootRef.current?.closest<HTMLElement>('.mini-app-scroll')??null;
 const openGuide=(id:string)=>{listScroll.current=scroller()?.scrollTop??0;onSelect(id);};
 useEffect(()=>{const box=scroller();if(!box)return;if(selected)box.scrollTop=0;else if(listScroll.current!=null){box.scrollTop=listScroll.current;listScroll.current=null;}},[selected]);
 // "Ví dụ mẫu" can be copied; the label resets when another guide opens.
 const [copied,setCopied]=useState<'ok'|'fail'|null>(null);
 useEffect(()=>setCopied(null),[selected]);
 const copyExample=async(text:string)=>{try{if(!navigator.clipboard?.writeText)throw new Error('no clipboard');await navigator.clipboard.writeText(text);setCopied('ok');}catch{setCopied('fail');}};
 const releases=useWebEditorial('explore');
 const cms=useCmsChannel('explore');
 const allGuides=cmsGuideCollection('explore',orderWebEditorialItems('explore',GUIDES,g=>g.id,releases).map(g=>presentGuide('explore',g,releases)),cms,newExploreGuide);
 const guide=allGuides.find(g=>g.id===selected);
 const save=(patch:Partial<typeof r>)=>life.set('guides',{...r,...patch,updatedAt:Date.now()});
 const toggleSaved=(g:Guide)=>save({saved:r.saved.includes(g.id)?r.saved.filter(id=>id!==g.id):[...r.saved,g.id]});
 const checks=guide?r.checks[guide.id]||[]:[];
 const note=guide?r.notes[guide.id]||'':'';
 const setNote=(value:string,clearChecks:string[]=[])=>{if(!guide)return;const active=new Set(value.split('\n').filter(x=>x.trim()).slice(0,guide.variant==='recurring'?5:30).map(shoppingCheckId));save({notes:{...r.notes,[guide.id]:value},checks:{...r.checks,[guide.id]:checks.filter(id=>!clearChecks.includes(id)&&(guide.target!=='list'||!id.startsWith('item:')||active.has(id)))}});};
 const toggleCheck=(id:string)=>guide&&save({checks:{...r.checks,[guide.id]:checks.includes(id)?checks.filter(s=>s!==id):[...checks,id]}});
 const categories=['Tất cả',...new Set(allGuides.filter(cmsListed).map(g=>g.category))];

 const filtered=findGuides(query,releases,cms).filter(g=>(category==='Tất cả'||g.category===category)&&(!onlySaved||r.saved.includes(g.id))).sort((a,b)=>Number((r.interests||[]).map(homeAppSourceLabel).includes(b.category))-Number((r.interests||[]).map(homeAppSourceLabel).includes(a.category)));
 const lead=category==='Tất cả'&&!onlySaved&&!query.trim();
 if(!life.ready)return <div className="mini-app-content life-app">Đang mở hướng dẫn…</div>;
 if(life.conflicts.guides)return <div className="mini-app-content life-app"><h2>Hướng dẫn đã lưu</h2><LifeSaveStatus group="guides"/></div>;
 if(selected&&cmsGuideRecord(cms,selected)?.visibility==='withdrawn')return <div className="mini-app-content life-app"><CmsGuideUnavailable/><button className="life-secondary" onClick={()=>onSelect(null)}>Xem các cẩm nang</button></div>;
 if(guide){const tone=guideTone(guide.category),saved=r.saved.includes(guide.id),doneSteps=guide.steps.filter((_,n)=>checks.includes(String(n))).length;
 // Cẩm nang guide page (mẫu 19 "Cờ xanh, cờ đỏ"): bold title with a 3D sticker, a dark "Tóm lại là" card, a tickable to-do card,
 // the worked example, then green flags (tips) and red flags (common mistakes).
 return <div ref={rootRef} className={`mini-app-content life-app life-guide-detail workspace-v69 gd-page gn-tone-${tone}`}>
  <header className="gd-head"><div className="gd-meta"><span className="gd-tag">{guide.category}</span><span className="gd-time"><Clock size={15} aria-hidden="true"/>{guide.duration}</span><span className="gd-actions"><GuideShareButton guide={guide}/><CollectionSaveButton compact source={{kind:"guide",refId:guide.id,title:guide.title}}/><button type="button" className={`life-icon gd-save ${saved?'is-saved':''}`} aria-pressed={saved} aria-label={saved?'Bỏ lưu hướng dẫn':'Lưu hướng dẫn'} onClick={()=>toggleSaved(guide)}><Bookmark size={19} fill={saved?'currentColor':'none'}/></button></span></div><div className="gd-head-main"><div><h2>{guide.title}</h2><p>{guide.done}</p></div><img className="gd-sticker" src={guideSticker(guide)} alt="" width={92} height={92} decoding="async"/></div></header>
  <WorkspaceAlert/>
  {guide.cmsDocument?<section className="life-card"><CmsGuideContent document={guide.cmsDocument} checked={checks} onCheck={toggleCheck}/></section>:<><section className="gd-tldr" aria-labelledby="gd-tldr-title"><h3 id="gd-tldr-title">Tóm lại là</h3><ul>{guide.summary.map(line=><li key={line}>{line}</li>)}</ul></section>
  <section className="gd-todo" aria-labelledby="gd-steps-title"><div className="gd-todo-head"><h3 id="gd-steps-title">Việc cần làm</h3><span>{doneSteps}/{guide.steps.length} xong</span></div><div className="gd-todo-list">{guide.steps.map((step,n)=>{const on=checks.includes(String(n));return <button key={step} type="button" className="gd-todo-item" aria-pressed={on} onClick={()=>toggleCheck(String(n))}><span className="gd-todo-mark" aria-hidden="true">{on?<CircleCheck size={24}/>:<Circle size={24}/>}</span><span className="gd-todo-body"><span className="gd-step">{step}</span>{guide.how?.[n]&&<span className="gd-how">{guide.how[n]}</span>}</span></button>;})}</div><p className="life-caption">Chạm vào từng việc để tích khi xong. Dấu tích giúp bạn tiếp tục, không tự tạo việc hoặc tính thành tích.</p></section>
  {guide.example&&<section className="gd-example" aria-labelledby="gd-example-title"><div className="gd-example-head"><h3 id="gd-example-title">Ví dụ mẫu</h3><button type="button" className="gd-copy" onClick={()=>void copyExample(guide.example!.text)}>{copied==='ok'?<Check size={15} aria-hidden="true"/>:<Copy size={15} aria-hidden="true"/>}{copied==='ok'?'Đã chép':'Sao chép'}</button></div><p className="gd-example-name">{guide.example.title}</p><p className="gd-example-text">{guide.example.text}</p><p className="gd-copy-note" role="status" aria-live="polite">{copied==='fail'?'Chưa chép được. Giữ ngón tay lên chữ để chọn.':''}</p></section>}
  {!!guide.tips?.length&&<section className="gd-flag gd-flag-green" aria-labelledby="gd-green-title"><h3 id="gd-green-title"><Flag size={18} fill="currentColor" aria-hidden="true"/>Cờ xanh: nên làm</h3><ul>{guide.tips.map(t=><li key={t}><Check size={16} aria-hidden="true"/><span>{t}</span></li>)}</ul></section>}
  {!!guide.mistakes?.length&&<section className="gd-flag gd-flag-red" aria-labelledby="gd-red-title"><h3 id="gd-red-title"><Flag size={18} fill="currentColor" aria-hidden="true"/>Cờ đỏ: tránh nha</h3><ul>{guide.mistakes.map(t=><li key={t}><X size={16} aria-hidden="true"/><span>{t}</span></li>)}</ul></section>}
  <section className="life-light-note gd-light"><Sparkles size={20}/><div><strong>Cách nhẹ hơn</strong><p>{guide.light}</p></div></section></>}
  {guide.variant==='project'?<ProjectPlanner note={note} onNote={setNote} checks={checks} onCheck={toggleCheck} onTasks={titles=>onTasks(titles,guide.title)}/>:guide.variant==='chores'?<ChorePlanner note={note} onNote={setNote} checks={checks} onCheck={toggleCheck} onTasks={titles=>onTasks(titles,guide.title)}/>:guide.target==='tasks'?<section className="life-card"><h3>{guide.variant==='learning'?'Một bước học có thể thử':'Các việc của bạn'}</h3><label>{guide.variant==='learning'?'Viết một bước dưới 10 phút và thế nào là đủ xong':'Mỗi dòng một việc, tối đa ba việc; ghi thêm thế nào là đủ xong'}<textarea rows={4} maxLength={900} value={note} onChange={e=>setNote(e.target.value)} placeholder={guide.variant==='learning'?'Ví dụ: thử dựng đoạn video 20 giây từ 3 ảnh':'Ví dụ: soạn phần mở đầu, đủ 3 ý cần trình bày'}/></label><button className="life-primary full" disabled={!note.trim()} onClick={()=>onTasks(note.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,guide.variant==='learning'?1:3),guide.title)}>{guide.cta}<ArrowUpRight size={16}/></button><p className="life-caption">Bạn sẽ xem và xác nhận trước. Chưa có hạn hoặc lời nhắc nào được đặt.</p></section>:guide.target==='list'?<section className="life-card"><h3>{guide.variant==='recurring'?'Các khoản cần kiểm tra':guide.variant==='kit'?'Danh sách cần chuẩn bị':'Danh sách cần mua'}</h3><label>{guide.variant==='recurring'?'Tối đa 5 dòng: dịch vụ — ngày gia hạn — quyết định':guide.variant==='kit'?'Mỗi dòng một món; tích khi đã có trong hộp':'Mỗi dòng một món và lượng bạn cần'}<textarea rows={5} maxLength={2000} value={note} onChange={e=>setNote(e.target.value)} placeholder={guide.variant==='recurring'?'Ví dụ: nghe nhạc — 15/10 — kiểm tra trước khi quyết định':guide.variant==='kit'?'Ví dụ:\nBăng cá nhân các cỡ\nNước muối sinh lý\nNhiệt kế điện tử':'Ví dụ:\nTrứng — lượng cho các bữa đã chọn\nRau — dùng trong 1–3 ngày\nMón dự phòng'}/></label>{note.trim()&&<div className="life-checklist">{note.split('\n').filter(x=>x.trim()).slice(0,guide.variant==='recurring'?5:30).map((line,i)=><button key={`${i}-${line}`} aria-pressed={checks.includes(shoppingCheckId(line))} className={checks.includes(shoppingCheckId(line))?'done':''} onClick={()=>toggleCheck(shoppingCheckId(line))}><span>{checks.includes(shoppingCheckId(line))?<Check size={17}/>:i+1}</span><strong>{line}</strong></button>)}</div>}{guide.variant!=='recurring'&&<ShoppingHandoff titles={note.split('\n').filter(line=>!checks.includes(shoppingCheckId(line)))} source={guide.title}/>}<p className="life-caption">{guide.variant==='recurring'?'Dấu tích nghĩa là bạn đã kiểm tra; không có dịch vụ nào được hủy qua app.':guide.variant==='kit'?'Tự lưu cùng hướng dẫn này. Dấu tích chỉ ghi nhận món bạn đã có.':'Tự lưu cùng hướng dẫn này. Bạn có thể sửa lại trước khi đi mua.'}</p></section>:<button className="life-primary full" onClick={()=>onTool(guide.target,guide.variant)}>{guide.cta}<ChevronRight size={17}/></button>}
  {!guide.cmsDocument&&<details className="life-details life-caution"><summary>Điều cần lưu ý</summary><p>{guide.caution}</p>{['FOOD-02','TALK-01','TALK-02','MIND-02'].includes(guide.sourceId)&&<button className="life-text-button" onClick={()=>onTool('incident')}>Mở Trung tâm Sự Cố <ArrowUpRight size={15}/></button>}</details>}{!guide.cmsDocument&&!!guide.refs?.length&&<details className="life-details gd-refs"><summary>Nguồn tham khảo</summary><ul>{guide.refs.map(r=><li key={r.url}><a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}<ArrowUpRight size={14} aria-hidden="true"/></a></li>)}</ul></details>}<button className="life-text-button" onClick={()=>{const html=offlineBooklet([{id:guide.id,title:guide.title,category:guide.category,first:[...guide.summary,...(guide.cmsDocument?.sections.map(s=>s.title+": "+s.text)??[])].join(" "),steps:[...(guide.cmsDocument?guide.steps:guide.steps.map((s,n)=>guide.how?.[n]?s+': '+guide.how[n]:s)),...(guide.cmsDocument?.checklist.map(s=>s.text)??[])],avoid:guide.caution,light:guide.light,done:guide.done,...(guide.cmsDocument?{}:{tips:guide.tips,mistakes:guide.mistakes,example:guide.example})}],new Date().toISOString());const url=URL.createObjectURL(new Blob([html],{type:"text/html;charset=utf-8"}));const link=document.createElement("a");link.href=url;link.download=`toi-tu-lap-${guide.sourceId.toLowerCase()}.html`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}><Download size={16}/> Tải bản đọc ngoại tuyến</button><p className="life-caption">Bản đọc chứa hướng dẫn, không gồm ghi chú hoặc kế hoạch bạn đã nhập.</p><p className="life-caption">Nội dung Tôi Tự Lập · Cập nhật {guide.reviewedAt}</p><WorkspaceFooter group="guides"/>
 </div>;}
 return <div ref={rootRef} className="mini-app-content life-app life-discovery workspace-v69">
  <WorkspaceAlert/>
  <div className="gn-searchrow"><label className="life-search explore-search"><Search size={21} strokeWidth={2.2} aria-hidden="true"/><input ref={searchBox} aria-label="Tìm trong các hướng dẫn" placeholder="Tìm hướng dẫn…" enterKeyHint="search" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/>{query&&<button type="button" className="gn-clear" aria-label="Xoá chữ đang tìm" onClick={()=>{setQuery('');searchBox.current?.focus();}}><X size={18} strokeWidth={2.4} aria-hidden="true"/></button>}</label><button type="button" className="life-icon" aria-label={onlySaved?'Xem tất cả hướng dẫn':'Xem hướng dẫn đã lưu'} aria-pressed={onlySaved} onClick={()=>setOnlySaved(!onlySaved)}><Bookmark size={21} strokeWidth={2.2} fill={onlySaved?'currentColor':'none'} aria-hidden="true"/></button></div>
  <section className="explore-catalog" aria-label="Các hướng dẫn">
   <div className="gn-tabs" role="group" aria-label="Lọc theo chủ đề">{categories.map(c=><button key={c} className={'gn-tab gn-tone-'+(c==='Tất cả'?'all':guideTone(c))} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div>
   <div className="gn-page">
    <img className={'gn-sticker'+(lead?'':' gn-sticker-small')} src="/guide-art/card-box-v1.webp" alt="" width={74} height={74} loading="lazy"/>
    <div className="gn-head"><h3>{onlySaved?'Hướng dẫn đã lưu':category==='Tất cả'?'Sổ tay cẩm nang':category}</h3><small role="status">{filtered.length} bài</small></div>
    {lead&&<p className="gn-lead">Mỗi tờ là một việc nhỏ, làm trong vài phút. Chạm để mở từng bước.</p>}
    <div className="gn-board">{filtered.map((g,i)=><GuideNote key={g.id} guide={g} index={i} onOpen={()=>openGuide(g.id)} onSave={()=>toggleSaved(g)} saved={r.saved.includes(g.id)}/>)}</div>
    {filtered.length===0&&<section className="gn-empty"><Search size={26}/><h3>{onlySaved?'Chưa có bài đã lưu phù hợp':'Chưa tìm thấy hướng dẫn'}</h3><p>Thử “dọn bếp”, “báo trễ” hoặc “mua đồ”.</p><button className="life-secondary" onClick={()=>{setQuery('');setCategory('Tất cả');setOnlySaved(false);}}>Xem tất cả</button></section>}
   </div>
   <details className="life-details explore-interests"><summary>Chủ đề bạn quan tâm</summary><p className="life-caption">Các chủ đề đã chọn sẽ được xếp trước.</p><div className="life-chips">{categories.filter(c=>c!=='Tất cả').map(c=><button key={c} aria-pressed={(r.interests||[]).map(homeAppSourceLabel).includes(c)} onClick={()=>save({interests:(r.interests||[]).map(homeAppSourceLabel).includes(c)?r.interests!.filter(x=>homeAppSourceLabel(x)!==c):[...(r.interests||[]),c]})}>{c}</button>)}</div></details>
  </section>
  <WorkspaceFooter group="guides"/>
 </div>;
}
