import {foldText} from './everyday-math.mjs';

export const PAPERS_VIEWS=['home','forms','vault','dossiers','expiry','warranty','digital','copies','study','work','housing','learn'];
export const papersView=v=>PAPERS_VIEWS.includes(v)?v:'home';
export const PAPER_CATEGORIES=['identity','travel','health','education','work','housing','civil','other'];
export const DOSSIER_STAGES={preparing:'Đang chuẩn bị',submitted:'Bạn ghi đã nộp',supplement:'Bạn ghi cần bổ sung',received:'Bạn ghi đã nhận kết quả'};
export function emptyDossierTracking(){return {stage:'preparing',followUp:'',recipient:'',note:''};}
export function emptyPapers(){return {version:1,updatedAt:0,items:[],dossiers:{}};}
export function validPaperDay(v){
 if(typeof v!=='string')return false;
 if(v==='')return true;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||v<'1900-01-01'||v>'2200-12-31')return false;
 const d=new Date(v+'T12:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;
}
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const str=(x,n)=>typeof x==='string'&&x.length<=n;
const ids=x=>Array.isArray(x)&&x.length<=40&&new Set(x).size===x.length&&x.every(v=>str(v,80)&&/^[a-z0-9-]+$/.test(v));
export function validDossierTracking(v){return obj(v)&&typeof v.stage==='string'&&Object.hasOwn(DOSSIER_STAGES,v.stage)&&validPaperDay(v.followUp)&&str(v.recipient,100)&&str(v.note,300);}
export function validPapers(v){
 return obj(v)&&v.version===1&&Number.isFinite(v.updatedAt)&&v.updatedAt>=0&&Array.isArray(v.items)&&v.items.length<=40&&new Set(v.items.map(i=>i?.id)).size===v.items.length&&v.items.every(i=>obj(i)&&str(i.id,120)&&!!i.id.trim()&&str(i.title,80)&&!!i.title.trim()&&PAPER_CATEGORIES.includes(i.category)&&['original','copy','digital','unknown'].includes(i.format)&&['have','prepare','lost'].includes(i.state)&&str(i.place,100)&&str(i.note,300)&&validPaperDay(i.expiry)&&typeof i.archived==='boolean')&&obj(v.dossiers)&&Object.keys(v.dossiers).length<=16&&Object.entries(v.dossiers).every(([k,d])=>/^[a-z0-9-]{1,80}$/.test(k)&&obj(d)&&ids(d.checks)&&ids(d.applies)&&typeof d.saved==='boolean'&&(d.tracking===undefined||validDossierTracking(d.tracking)))&&JSON.stringify(v).length<=50000;
}
export function expiryState(day,today){
 if(!validPaperDay(day)||!day||!validPaperDay(today)||!today)return {kind:'unknown',days:null,label:'Chưa ghi ngày'};
 const days=Math.round((Date.parse(day+'T12:00:00Z')-Date.parse(today+'T12:00:00Z'))/86400000);
 return {kind:days<0?'past':days<=30?'soon':'later',days,label:days<0?'Qua ngày đã ghi':days===0?'Đến ngày đã ghi':days<=30?`Còn ${days} ngày`:'Theo ngày bạn ghi'};
}
/** @param {any} template @param {{checks:string[],applies:string[]}} record */
export function dossierProgress(template,record={checks:[],applies:[]}){
 const active=template.items.filter(i=>!i.when||record.applies.includes(i.id));
 const checked=active.filter(i=>record.checks.includes(i.id)).length;
 return {active,checked,total:active.length,percent:active.length?Math.floor(checked/active.length*100):0};
}
export function paperInsights(papers,today){
 const active=papers.items.filter(i=>!i.archived),dated=active.filter(i=>i.expiry).slice().sort((a,b)=>a.expiry.localeCompare(b.expiry)||a.id.localeCompare(b.id));
 return {active,dated,review:active.filter(i=>i.state!=='have'),soon:dated.filter(i=>['soon','past'].includes(expiryState(i.expiry,today).kind)),undated:active.filter(i=>!i.expiry)};
}
export function dossierTrackingInsights(papers,templates,today){
 const rows=templates.flatMap(template=>{const tracking=papers.dossiers[template.id]?.tracking;return validDossierTracking(tracking)?[{template,tracking}]:[];});
 const active=rows.filter(row=>row.tracking.stage!=='received');
 const dated=active.filter(row=>row.tracking.followUp).sort((a,b)=>a.tracking.followUp.localeCompare(b.tracking.followUp)||a.template.id.localeCompare(b.template.id));
 return {rows,active,dated,received:rows.filter(row=>row.tracking.stage==='received'),soon:dated.filter(row=>['soon','past'].includes(expiryState(row.tracking.followUp,today).kind))};
}
export function searchPapers(papers,apps,templates,guides,query){
 const q=foldText(query.trim()),matches=(...v)=>foldText(v.join(' ')).includes(q);
 return {apps:apps.filter(a=>matches(a.title,a.note)),templates:templates.filter(t=>matches(t.title,t.note,t.group,t.keywords??'',...t.items.map(i=>i.title),papers.dossiers[t.id]?.tracking?.recipient??'',papers.dossiers[t.id]?.tracking?.note??'')),items:q?papers.items.filter(i=>!i.archived&&matches(i.title,i.place,i.note)).slice(0,20):[],guides:guides.filter(g=>matches(g.title,g.note,...g.steps)).slice(0,8)};
}
/* Nội dung có ngày: dòng nào hết hạn hoặc chưa tới ngày thì không hiện, nên mức phí tự đổi đúng ngày. */
const dmy=day=>day.split('-').reverse().map(part=>String(Number(part))).join('/');
export const paperDayText=dmy;
/** @template {{from?:string,until?:string}} T @param {readonly T[]|undefined} rows @param {string} day @returns {T[]} */
export function currentPaperLines(rows,day){return (rows??[]).filter(row=>(!row.from||day>=row.from)&&(!row.until||day<=row.until));}
/** @param {readonly {what:string,price:string,sale?:string,saleUntil?:string}[]|undefined} fees @param {string} day @returns {{what:string,price:string,was:string,until:string}[]} */
export function paperFees(fees,day){return (fees??[]).map(fee=>fee.sale&&fee.saleUntil&&day<=fee.saleUntil?{what:fee.what,price:fee.sale,was:fee.price,until:fee.saleUntil}:{what:fee.what,price:fee.price,was:'',until:''});}
/** @param {{brief:readonly {value:string,from?:string,until?:string}[]}} template @param {string} day */
export const paperBrief=(template,day)=>currentPaperLines(template.brief,day)[0]?.value??'';
/** @param {any} template @param {any} record @param {string} day */
export function dossierText(template,record,day){
 const p=dossierProgress(template,record),facts=currentPaperLines(template.facts,day),fees=paperFees(template.fees,day),free=template.free&&day<=template.free.until?template.free:null;
 const t=record.tracking,tracking=validDossierTracking(t)?['','THEO DÕI DO BẠN GHI',`Tiến độ: ${DOSSIER_STAGES[t.stage]}`,`Ngày xem lại: ${t.followUp?t.followUp.split('-').reverse().join('/'):'Chưa ghi'}`,`Nơi liên hệ: ${t.recipient||'Chưa ghi'}`,`Việc tiếp theo: ${t.note||'Chưa ghi'}`,'Không kết nối cơ quan xử lý; trạng thái này không phải xác nhận tiếp nhận hoặc phê duyệt.']:[];
 return [template.title,template.scope,
  ...(facts.length?['',...facts.map(f=>`${f.label}: ${f.value}`)]:[]),
  ...(fees.length?['','LỆ PHÍ',...fees.map(f=>`- ${f.what}: ${f.price}${f.was?` (nộp đến hết ${dmy(f.until)}, sau đó ${f.was})`:''}`)]:[]),
  ...(free?[`${free.text} Áp dụng đến hết ${dmy(free.until)}.`]:[]),
  '','VIỆC CẦN LÀM',...p.active.map(i=>`${record.checks.includes(i.id)?'[x]':'[ ]'} ${i.title}${i.when?' · Trường hợp: '+i.when:''} — ${i.note}`),
  'Dấu tích do bạn ghi nhận; không xác nhận hồ sơ đã được tiếp nhận hoặc duyệt.',...tracking,
  '',(template.stuckTitle||'Hay vướng').toLocaleUpperCase('vi'),...template.stuck.map(line=>'- '+line),'',template.caution,
  ...(template.sources.length?['','NGUỒN',...template.sources.map(s=>`${s.label} (đọc ngày ${s.read}): ${s.url}`)]:[]),...(template.fees||template.free?['Lệ phí và mẫu đơn có thể đổi. Xem lại trên VNeID hoặc Cổng Dịch vụ công trước khi nộp.']:[])].join('\n');
}
