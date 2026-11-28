import { editorialCardsFor, editorialWebCard } from "./editorial-directory.ts";
import { isEditorialImageId, isEditorialRevision, parseCardEntry, type EditorialArea, type EditorialEntry, type EditorialSnapshot } from "./laundry-editorial.ts";
export const GUIDE_AREAS = ["explore","house","clothing","meal"] as const;
export type GuideArea = typeof GUIDE_AREAS[number];
export const CMS_ADMIN="/api/admin/guide-content",CMS_READ="/api/content/v2/editorial",CMS_PUSH="/api/internal/content/v2/publish",CMS_CARD_ADMIN="/api/admin/card-delivery";
export const CMS_MAX_BYTES=3*1024*1024,CMS_MAX_DOCUMENT_BYTES=16*1024;
export type CmsVisibility="visible"|"hidden"|"withdrawn";
export type CmsGuide={
 id:string;area:GuideArea;title:string;category:string;description:string;duration:string;intro:string[];
 sections:{id:string;title:string;text:string}[];steps:{id:string;text:string}[];checklist:{id:string;text:string}[];
 caution:string;light:string;outcome:string;sources:{title:string;url:string;note:string}[];reviewedAt:string;imageId:string|null;imageScope:"cms"|"legacy";
};
export type CmsGuideRelease={kind:"guide";id:string;area:GuideArea;revision:number;visibility:CmsVisibility;publishedAt:number;document:CmsGuide|null};
export type CmsCardRelease={kind:"card";id:string;area:EditorialArea;revision:number;snapshot:EditorialSnapshot;publishedAt:number};
export type CmsRecord=CmsGuideRelease|CmsCardRelease;
export type CmsChannel={schemaVersion:2;area:EditorialArea;records:CmsRecord[]};
export type CmsSummary={id:string;title:string;category:string;custom:boolean;draftRevision:number;liveRevision:number;visibility:CmsVisibility|"bundled";updatedAt:number|null};
export type CmsAdmin={id:string;area:GuideArea;custom:boolean;draft:{revision:number;document:CmsGuide;updatedAt:number}|null;live:CmsGuideRelease|null;
 history:{revision:number;title:string;visibility:CmsVisibility;publishedAt:number;actor:string;restoredFrom:number|null}[];authenticator:"setup"|"enabled";nativeConfigured:boolean;legacy:{draft:EditorialEntry|null;live:EditorialEntry|null}|null};
export const guideArea=(v:unknown):v is GuideArea=>GUIDE_AREAS.some(a=>a===v);
export const cmsArea=(v:unknown):v is EditorialArea=>v==="apps"||v==="laundry"||guideArea(v);
const uuid=/^cms_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const cmsRaw=(id:string)=>id.slice(id.indexOf(":")+1);
export function isCmsGuideId(area:unknown,id:unknown):id is string{return guideArea(area)&&typeof id==="string"&&id.startsWith(area+":")&&(uuid.test(cmsRaw(id))||!!editorialWebCard(area,cmsRaw(id)));}
export function cmsText(v:unknown,max:number,required=false):string|null{if(typeof v!=="string"||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(v))return null;const text=v.normalize("NFC").trim();return required&&!text||text.length>max?null:text;}
export function cmsDay(v:unknown){if(v==="")return true;if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const t=Date.parse(v+"T00:00:00Z");return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===v;}
function rows(v:unknown,section=false){
 if(!Array.isArray(v)||v.length>30)return null;
 const seen=new Set<string>(),result:{id:string;title:string;text:string}[]=[];
 for(const row of v){if(!row||typeof row!=="object"||Array.isArray(row)||typeof row.id!=="string"||!/^[a-zA-Z0-9_-]{1,64}$/.test(row.id)||seen.has(row.id))return null;
  const text=cmsText(row.text,2400),title=section?cmsText(row.title,120):"";if(text===null||title===null)return null;seen.add(row.id);result.push({id:row.id,title,text});}
 return result;
}
export function parseCmsGuide(v:unknown):CmsGuide|null{
 if(!v||typeof v!=="object"||Array.isArray(v))return null;const d=v as Record<string,any>;
 if(!isCmsGuideId(d.area,d.id)||!Array.isArray(d.intro)||d.intro.length>12||!Array.isArray(d.sources)||d.sources.length>12||!cmsDay(d.reviewedAt)||!(d.imageId===null||isEditorialImageId(d.imageId))||!["cms","legacy"].includes(d.imageScope)||d.imageScope==="legacy"&&!editorialWebCard(d.area,cmsRaw(d.id)))return null;
 const title=cmsText(d.title,96,true),category=cmsText(d.category,64,true),description=cmsText(d.description,300),duration=cmsText(d.duration,48),caution=cmsText(d.caution,3000),light=cmsText(d.light,2000),outcome=cmsText(d.outcome,1200);
 const intro=d.intro.map((x:unknown)=>cmsText(x,2400)),sections=rows(d.sections,true),steps=rows(d.steps),checklist=rows(d.checklist);
 if([title,category,description,duration,caution,light,outcome,...intro].includes(null)||!sections||!steps||!checklist)return null;
 const sources:CmsGuide["sources"]=[];
 for(const s of d.sources){if(!s||typeof s!=="object"||Array.isArray(s))return null;const title=cmsText(s.title,180,true),url=cmsText(s.url,1000),note=cmsText(s.note,600);if(title===null||url===null||note===null)return null;
  if(url){try{const u=new URL(url);if(u.protocol!=="https:"||u.username||u.password)return null;}catch{return null;}}sources.push({title,url,note});}
 const result={id:d.id,area:d.area,title:title!,category:category!,description:description!,duration:duration!,intro:intro as string[],sections,steps:steps.map(({id,text})=>({id,text})),checklist:checklist.map(({id,text})=>({id,text})),caution:caution!,light:light!,outcome:outcome!,sources,reviewedAt:d.reviewedAt,imageId:d.imageId,imageScope:d.imageScope} as CmsGuide;
 return new TextEncoder().encode(JSON.stringify(result)).length<=CMS_MAX_DOCUMENT_BYTES?result:null;
}
const reviewDay = new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"2-digit",day:"2-digit"});
export function cmsReviewDay(now = Date.now()) {
 const parts = reviewDay.formatToParts(now);
 return ["year","month","day"].map(type=>parts.find(part=>part.type===type)?.value).join("-");
}
export function cmsPublishIssues(doc:CmsGuide,today:string){
 const issues:string[]=[];
 if(!doc.intro.some(t=>t.trim())&&!doc.description.trim())issues.push("Bổ sung phần giới thiệu.");
 if(!doc.steps.some(r=>r.text.trim())&&!doc.sections.some(r=>r.text.trim()))issues.push("Bổ sung ít nhất một bước hoặc một phần nội dung.");
 if(doc.steps.some(r=>!r.text)||doc.checklist.some(r=>!r.text)||doc.sections.some(r=>!r.title||!r.text))issues.push("Hoàn thiện hoặc bỏ các dòng đang để trống.");
 if(!doc.sources.length)issues.push("Ghi nguồn hoặc ghi chú biên soạn.");
 if(!doc.reviewedAt||doc.reviewedAt>today)issues.push("Chọn ngày rà soát hợp lệ, không ở tương lai.");
 return issues;
}
export function blankCmsGuide(area:GuideArea,id:string,title:string,category:string):CmsGuide{return {id,area,title,category,description:"",duration:"",intro:[],sections:[],steps:[],checklist:[],caution:"",light:"",outcome:"",sources:[],reviewedAt:"",imageId:null,imageScope:"cms"};}
export function parseCmsRecord(v:unknown):CmsRecord|null{
 if(!v||typeof v!=="object"||Array.isArray(v))return null;const d=v as Record<string,any>;
 if(!cmsArea(d.area)||!isEditorialRevision(d.revision)||!d.revision||!Number.isSafeInteger(d.publishedAt)||d.publishedAt<0)return null;
 if(d.kind==="guide"){if(!isCmsGuideId(d.area,d.id)||!["visible","hidden","withdrawn"].includes(d.visibility))return null;
  const document=d.visibility==="withdrawn"?d.document===null?null:undefined:parseCmsGuide(d.document);
  if(document===undefined||d.visibility!=="withdrawn"&&(!document||document.id!==d.id||document.area!==d.area))return null;
  return {kind:"guide",id:d.id,area:d.area as GuideArea,revision:d.revision,visibility:d.visibility,publishedAt:d.publishedAt,document:document??null};}
 if(d.kind==="card"){const card=editorialCardsFor(d.area).find(c=>c.id===d.id),entry=card&&parseCardEntry(d.snapshot?.entry,card);
  if(!card||!entry||d.snapshot.schemaVersion!==1||d.snapshot.revision!==d.revision)return null;return {kind:"card",id:d.id,area:d.area,revision:d.revision,publishedAt:d.publishedAt,snapshot:{schemaVersion:1,revision:d.revision,entry}};}
 return null;
}
export function parseCmsChannel(area:EditorialArea,v:unknown):CmsChannel|null{
 if(!v||typeof v!=="object"||Array.isArray(v))return null;const d=v as Record<string,any>;if(d.schemaVersion!==2||d.area!==area||!Array.isArray(d.records)||d.records.length>256)return null;
 const records:CmsRecord[]=[],seen=new Set<string>();for(const row of d.records){const r=parseCmsRecord(row);if(!r||r.area!==area)return null;const k=r.kind+":"+r.id;if(seen.has(k))return null;seen.add(k);records.push(r);}return {schemaVersion:2,area,records};
}
export function mergeCmsChannel(previous:CmsChannel,next:CmsChannel):CmsChannel{if(previous.area!==next.area)return previous;const map=new Map(previous.records.map(r=>[r.kind+":"+r.id,r]));for(const r of next.records){const k=r.kind+":"+r.id;if(r.revision>(map.get(k)?.revision??0))map.set(k,r);}return {...previous,records:[...map.values()]};}
export const cmsRecordImage=(r:CmsRecord)=>r.kind==="card"?r.snapshot.entry.imageId:r.document?.imageId??null;
export const cmsImagePath=(area:EditorialArea,id:string,imageId:string)=>CMS_READ+"/"+area+"/images/"+encodeURIComponent(id)+"/"+imageId;
export function cmsStepKey(id:string,text:string){let hash=2166136261;for(const c of text)hash=Math.imul(hash^c.codePointAt(0)!,16777619);return "cms:"+id.slice(0,24)+":"+(hash>>>0).toString(36);}
