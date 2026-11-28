import {cmsStepKey,type CmsGuide} from "../lib/guide-cms";
export function CmsGuideContent({document:d,checked,onCheck}:{document:CmsGuide;checked?:string[];onCheck?:(key:string)=>void}){
 return <article className="ttl-cms-body" style={{lineHeight:1.7,overflowWrap:"anywhere",minWidth:0}}>
 {d.intro.map((text,i)=><p style={{whiteSpace:"pre-line"}} key={i}>{text}</p>)}
 {d.sections.map(s=><section key={s.id}><h3>{s.title}</h3><p style={{whiteSpace:"pre-line"}}>{s.text}</p></section>)}
 {!!d.steps.length&&<section><h3>Từng bước thực hiện</h3><ol>{d.steps.map(s=><li style={{whiteSpace:"pre-line",marginBottom:12}} key={s.id}>{onCheck?<label style={{display:"flex",alignItems:"flex-start",gap:12}}><input type="checkbox" checked={checked?.includes(cmsStepKey(s.id,s.text))??false} onChange={()=>onCheck(cmsStepKey(s.id,s.text))}/><span>{s.text}</span></label>:s.text}</li>)}</ol></section>}
 {!!d.checklist.length&&<section><h3>Kiểm tra lại</h3><ul>{d.checklist.map(s=><li key={s.id}>{s.text}</li>)}</ul></section>}
 {d.light&&<section><h3>Bắt đầu nhẹ hơn</h3><p style={{whiteSpace:"pre-line"}}>{d.light}</p></section>}
 {d.caution&&<aside style={{padding:16,border:"1px solid currentColor",borderRadius:16,marginBlock:18}}><strong>Điều cần lưu ý</strong><p style={{whiteSpace:"pre-line"}}>{d.caution}</p></aside>}
 {d.outcome&&<section><h3>Kết quả có thể ghi nhận</h3><p>{d.outcome}</p></section>}
 {!!d.sources.length&&<footer style={{borderTop:"1px solid #c9c8c4",paddingTop:12,fontSize:".88em"}}><strong>Nguồn & biên soạn</strong>{d.sources.map((s,i)=><p key={i}>{s.url?<a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>:s.title}{s.note&&<><br/>{s.note}</>}</p>)}{d.reviewedAt&&<p>Rà soát: {d.reviewedAt.split("-").reverse().join("/")}</p>}</footer>}
 </article>;
}
export function CmsGuideUnavailable(){return <div role="status" style={{padding:20,lineHeight:1.6}}><strong>Nội dung đang được rà soát</strong><p>Bài này đã được thu hồi. Ghi chú và các mục bạn đã lưu vẫn được giữ nguyên.</p></div>;}
