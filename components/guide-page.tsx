'use client';
// Cẩm nang · Trang đọc một bài: tên bài cạnh nhân vật, khung “Tóm lại là” cắm cờ vàng, việc cần làm, ví dụ mẫu, cờ xanh và cờ đỏ, cách nhẹ hơn,
// rồi sơ đồ che chữ để tự nhớ lại. Khung nhập hay nút mở công cụ của từng bài do GuideLibrary đưa vào. Kiểu dáng ở app/guide-page.css.
import {useState,type CSSProperties,type ReactNode,type Ref} from 'react';
import {ArrowUpRight,BookOpen,Bookmark,Check,ChevronDown,Copy,Download,Eye,EyeOff,Feather,Flag,Info,X} from 'lucide-react';
import type {Guide} from '../content/guides';
import type {EditorialGuidePresentation} from '../lib/editorial-presentation';
import {BRANCH,branchPaths,exampleBlocks,guidePage,titleWidth,type ExampleBlock} from '../lib/guide-page';
import {CmsGuideContent} from './cms-guide-content';
import {CollectionSaveButton} from './collection-save';
import {WorkspaceAlert,WorkspaceFooter} from './everyday-shared';
import {guideSticker,guideTone} from './guide-note';
import {GuideShareButton} from './guide-share';

/** Những bài mà phần lưu ý có kèm lối sang Trung tâm Sự Cố. */
const URGENT=['FOOD-02','TALK-01','TALK-02','MIND-02'];

type Props={guide:Guide&EditorialGuidePresentation;saved:boolean;onSave:()=>void;checks:readonly string[];onCheck:(id:string)=>void;onUrgent:()=>void;onDownload:()=>void;rootRef:Ref<HTMLDivElement>;children:ReactNode};
export function GuidePage({guide,saved,onSave,checks,onCheck,onUrgent,onDownload,rootRef,children}:Props){
 const {lines,art,recall,example}=guidePage(guide),document=guide.cmsDocument,total=guide.steps.length,done=guide.steps.filter((_,n)=>checks.includes(String(n))).length;
 return <div ref={rootRef} className={`mini-app-content life-app life-guide-detail workspace-v69 gd-page gn-tone-${guideTone(guide.category)}`}>
  <header className="gd-head">
   <div className="gd-meta"><span className="gd-topic"><span className="gd-tag">{guide.category}</span><span className="gd-time">{guide.duration}</span></span><span className="gd-actions"><GuideShareButton guide={guide}/><CollectionSaveButton compact source={{kind:"guide",refId:guide.id,title:guide.title}}/><button type="button" className={`life-icon gd-save ${saved?'is-saved':''}`} aria-pressed={saved} aria-label={saved?'Bỏ lưu hướng dẫn':'Lưu hướng dẫn'} onClick={onSave}><Bookmark size={20} fill={saved?'currentColor':'none'} aria-hidden="true"/></button></span></div>
   <div className="gd-hero"><div className="gd-hero-row"><div>{lines?<h2 style={{'--wide':Math.max(...lines.map(titleWidth)).toFixed(2)} as CSSProperties}>{lines.map((line,n)=><span key={line}>{line}{n<lines.length-1?' ':''}</span>)}</h2>:<h2 className="is-plain">{guide.title}</h2>}<p>{guide.done}</p></div><img className="gd-art" src={art??guideSticker(guide)} alt="" width={122} height={122} decoding="async"/></div></div>
  </header>
  <WorkspaceAlert/>
  {document?<section className="life-card"><CmsGuideContent document={document} checked={[...checks]} onCheck={onCheck}/></section>:<>
   <section className="gd-tldr" aria-labelledby="gd-tldr-title"><i className="gd-pole" aria-hidden="true"/><h3 id="gd-tldr-title"><svg viewBox="0 0 220 48" preserveAspectRatio="none" aria-hidden="true"><path d="M0 5C24-3 50 1 82 6S158 11 184 6C198 3.5 208 3 220 5L205 25L220 45C206 42 196 43 182 45.5C156 50 118 48 84 43.5S22 38 0 45Z"/></svg><span>Tóm lại là</span></h3><ul>{guide.summary.map(line=><li key={line}>{line}</li>)}</ul></section>
   <section className="gd-todo" aria-labelledby="gd-steps-title">
    <div className="gd-todo-head"><h3 id="gd-steps-title">Việc cần làm</h3><span className="gd-count" data-full={done===total||undefined}>{done===total?<Check size={16} strokeWidth={3.6} aria-hidden="true"/>:<i aria-hidden="true">{guide.steps.map((step,n)=><b key={step} data-on={checks.includes(String(n))||undefined}/>)}</i>}{done}/{total} xong</span></div>
    <ol className="gd-todo-list">{guide.steps.map((step,n)=><li key={step}><button type="button" className="gd-todo-item" aria-pressed={checks.includes(String(n))} onClick={()=>onCheck(String(n))}><b aria-hidden="true">{n+1}</b><span className="gd-step">{step}</span><span className="gd-todo-mark" aria-hidden="true"><Check size={18} strokeWidth={3.4}/></span>{guide.how?.[n]&&<span className="gd-how">{guide.how[n]}</span>}</button></li>)}</ol>
    <p className="life-caption">Chạm vào từng việc để tích khi xong. Dấu tích giúp bạn tiếp tục, không tự tạo việc hoặc tính thành tích.</p>
   </section>
   {guide.example&&<GuideExample title={guide.example.title} text={guide.example.text} blocks={exampleBlocks(guide.example.text,example)}/>}
   {!!guide.tips?.length&&<section className="gd-flag gd-flag-green" aria-labelledby="gd-green-title"><h3 id="gd-green-title"><i aria-hidden="true"><Flag size={17} fill="currentColor"/></i>Cờ xanh: nên làm</h3><ul>{guide.tips.map(tip=><li key={tip}><Check size={20} strokeWidth={3} aria-hidden="true"/><span>{tip}</span></li>)}</ul></section>}
   {!!guide.mistakes?.length&&<section className="gd-flag gd-flag-red" aria-labelledby="gd-red-title"><h3 id="gd-red-title"><i aria-hidden="true"><Flag size={17} fill="currentColor"/></i>Cờ đỏ: tránh nha</h3><ul>{guide.mistakes.map(slip=><li key={slip}><X size={20} strokeWidth={3} aria-hidden="true"/><span>{slip}</span></li>)}</ul></section>}
   <section className="gd-light"><i aria-hidden="true"><Feather size={19} strokeWidth={2.2}/></i><div><strong>Cách nhẹ hơn</strong><p>{guide.light}</p></div></section>
   {recall&&<GuideRecall name={recall.name} keys={recall.keys} art={art!}/>}
  </>}
  {children}
  <div className="gd-more">
   {!document&&<details className="life-details life-caution"><summary><Info size={20} aria-hidden="true"/><span>Điều cần lưu ý</span><ChevronDown size={20} aria-hidden="true"/></summary><p>{guide.caution}</p>{URGENT.includes(guide.sourceId)&&<button type="button" className="life-text-button" onClick={onUrgent}>Mở Trung tâm Sự Cố <ArrowUpRight size={15} aria-hidden="true"/></button>}</details>}
   {!document&&!!guide.refs?.length&&<details className="life-details gd-refs"><summary><BookOpen size={20} aria-hidden="true"/><span>Nguồn tham khảo</span><small>{guide.refs.length}</small><ChevronDown size={20} aria-hidden="true"/></summary><ul>{guide.refs.map(r=><li key={r.url}><a href={r.url} target="_blank" rel="noopener noreferrer"><span>{r.title}</span><ArrowUpRight size={16} aria-hidden="true"/></a></li>)}</ul></details>}
   <button type="button" className="gd-download" onClick={onDownload}><Download size={20} aria-hidden="true"/>Tải bản đọc ngoại tuyến</button>
  </div>
  <p className="life-caption gd-fine">Bản đọc chứa hướng dẫn, không gồm ghi chú hoặc kế hoạch bạn đã nhập.</p>
  <p className="life-caption gd-fine">Nội dung Tôi Tự Lập{guide.reviewedAt&&`, cập nhật ${guide.reviewedAt.split('-').reverse().join('/')}`}</p>
  <WorkspaceFooter group="guides"/>
 </div>;
}

function ExampleRows({type,rows}:ExampleBlock){
 if(type==='steps')return <ol className="gd-steps">{rows.map(([text])=><li key={text}>{text}</li>)}</ol>;
 if(type==='points')return <ul className="gd-points">{rows.map(([text])=><li key={text}>{text}</li>)}</ul>;
 if(type==='tags')return <ul className="gd-tags">{rows.map(([tag,text])=><li key={text}><b>{tag}</b><span>{text}</span></li>)}</ul>;
 if(type==='pairs')return <dl className="gd-pairs">{rows.map(([label,text])=><div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl>;
 if(type==='table')return <table className="gd-table"><tbody>{rows.map(cells=><tr key={cells[0]}>{cells.map((cell,n)=>n?<td key={n}>{cell}</td>:<th key={n} scope="row">{cell}</th>)}</tr>)}</tbody></table>;
 if(type==='head')return <h4>{rows[0][0]}</h4>;
 return <>{rows.map(([text])=><p key={text} className={`gd-${type}`}>{text}</p>)}</>;
}
/** Ví dụ mẫu bày theo đúng cấu trúc của nó: các bước, bảng, lời nhắn. Nút Sao chép lấy nguyên văn bản gốc. */
function GuideExample({title,text,blocks}:{title:string;text:string;blocks:ExampleBlock[]}){
 const [copied,setCopied]=useState<'ok'|'fail'|null>(null);
 const copy=async()=>{try{if(!navigator.clipboard?.writeText)throw new Error('no clipboard');await navigator.clipboard.writeText(text);setCopied('ok');}catch{setCopied('fail');}};
 return <section className="gd-example" aria-labelledby="gd-example-title"><div className="gd-example-head"><h3 id="gd-example-title">Ví dụ mẫu</h3><button type="button" className="gd-copy" onClick={()=>void copy()}>{copied==='ok'?<Check size={17} aria-hidden="true"/>:<Copy size={17} aria-hidden="true"/>}{copied==='ok'?'Đã chép':'Sao chép'}</button></div><p className="gd-example-name">{title}</p><div className="gd-example-text">{blocks.map((block,n)=><ExampleRows key={n} {...block}/>)}</div><p className="gd-copy-note" role="status" aria-live="polite">{copied==='fail'?'Chưa chép được. Giữ ngón tay lên chữ để chọn.':''}</p></section>;
}

/** Nhớ lại cả bài: mỗi bước là một nhánh đang che chữ. Tự nhớ trước, rồi chạm từng nhánh để xem đúng chưa. */
function GuideRecall({name,keys,art}:{name:string;keys:readonly string[];art:string}){
 const [open,setOpen]=useState<readonly number[]>([]),all=open.length===keys.length,paths=branchPaths(keys.length);
 return <section className="gd-recall" aria-labelledby="gd-recall-title">
  <div className="gd-example-head"><h3 id="gd-recall-title">Nhớ lại cả bài</h3><button type="button" className="gd-copy" onClick={()=>setOpen(all?[]:keys.map((_,n)=>n))}>{all?<EyeOff size={18} aria-hidden="true"/>:<Eye size={18} aria-hidden="true"/>}{all?'Che lại':'Mở hết'}</button></div>
  <p>Tự nhớ trước, rồi chạm từng nhánh để xem.</p>
  <div className="gd-map"><div className="gd-map-row">
   <svg className="gd-branches" viewBox={`0 0 ${BRANCH.width} ${BRANCH.row*keys.length}`} preserveAspectRatio="none" aria-hidden="true">{paths.map((path,n)=><path key={n} d={path}/>)}{paths.map((path,n)=><path key={n} className="is-lit" d={path} data-on={open.includes(n)||undefined}/>)}</svg>
   <div className="gd-root"><img src={art} alt="" width={68} height={68} loading="lazy" decoding="async"/><strong>{name}</strong></div>
   <ol>{keys.map((key,n)=>{const on=open.includes(n);return <li key={key}><button type="button" aria-expanded={on} aria-label={on?`Bước ${n+1}: ${key}`:`Bước ${n+1}, đang che`} onClick={()=>setOpen(on?open.filter(m=>m!==n):[...open,n])}><span><i>{n+1}</i><b>{key}</b></span></button></li>;})}</ol>
  </div></div>
  <p className="life-sr-only" role="status">{all?keys.map((key,n)=>`${n+1}. ${key}`).join('. '):open.length?`Bước ${open[open.length-1]+1}: ${keys[open[open.length-1]]}`:''}</p>
 </section>;
}
