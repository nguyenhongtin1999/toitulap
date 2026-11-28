import type {Guide} from "../content/guides";
import type {HouseGuide} from "../content/house-catalog";
import type {ClothingGuide} from "../content/clothing-catalog";
import type {MealGuide} from "../content/meal-guides";
import {cmsImagePath,cmsRaw,type CmsChannel,type CmsGuide,type CmsGuideRelease,type CmsVisibility,type GuideArea} from "./guide-cms.ts";
import {readEditorialOrigin} from "./editorial-client.ts";
export type CmsPresentation={cmsDocument?:CmsGuide;cmsVisibility?:CmsVisibility;editorialImage?:string;editorialHint?:string;editorialTerms?:string[]};
export function cmsGuideRecord(channel:CmsChannel|null,id:string){return channel?.records.find((r):r is CmsGuideRelease=>r.kind==="guide"&&r.id===channel.area+":"+id);}
export function cmsProject<T extends {id:string;title:string}>(guide:T,record:CmsGuideRelease|undefined):T&CmsPresentation{
 if(!record)return guide;const d=record.document;if(!d)return {...guide,cmsVisibility:"withdrawn",cmsDocument:undefined,editorialImage:undefined};
 const origin=readEditorialOrigin(),image=d.imageId&&origin?new URL(cmsImagePath(record.area,record.id,d.imageId),origin).href:undefined;
 return {...guide,title:d.title,category:d.category,note:d.description,subtitle:d.description,duration:d.duration,summary:d.intro.length?d.intro:[d.description],steps:d.steps.map(s=>s.text),
  sections:d.sections.map(s=>({title:s.title,text:s.text})),checklist:d.checklist.map(s=>s.text),light:d.light,done:d.outcome,caution:d.caution,reviewedAt:d.reviewedAt,cmsDocument:d,cmsVisibility:record.visibility,editorialHint:d.description,editorialImage:image};
}
export const cmsListed=(g:CmsPresentation)=>!g.cmsVisibility||g.cmsVisibility==="visible";
export function cmsGuideCollection<T extends {id:string;title:string}>(area:GuideArea,bundled:readonly T[],channel:CmsChannel|null,factory:(doc:CmsGuide)=>T):(T&CmsPresentation)[]{
 const ids=new Set(bundled.map(g=>g.id)),all=bundled.map(g=>cmsProject(g,cmsGuideRecord(channel,g.id)));
 for(const r of channel?.records??[])if(r.kind==="guide"&&r.area===area&&r.document&&!ids.has(cmsRaw(r.id)))all.push(cmsProject(factory(r.document),r));
 return all;
}
export const newExploreGuide=(d:CmsGuide):Guide=>({id:cmsRaw(d.id),sourceId:"CMS",version:1,title:d.title,category:d.category,duration:d.duration,target:"notes",variant:"notes",cta:"Mở Ghi nhanh",summary:d.intro,steps:d.steps.map(s=>s.text),light:d.light,done:d.outcome,caution:d.caution,status:"published",reviewedAt:d.reviewedAt,source:{document:d.sources[0]?.title??"Tôi Tự Lập",line:0}});
export const newHouseGuide=(d:CmsGuide):HouseGuide=>({id:cmsRaw(d.id),title:d.title,category:d.category,note:d.description,steps:d.steps.map(s=>s.text),target:"guides"});
export const newClothingGuide=(d:CmsGuide):ClothingGuide=>({id:cmsRaw(d.id),title:d.title,category:d.category,note:d.description,steps:d.steps.map(s=>s.text),target:"care"});
const mealGroups:Record<string,MealGuide["app"]>={"Công thức":"recipes","Lên thực đơn":"plan","Nguyên liệu":"pantry","Dinh dưỡng":"nutrition","Nước uống":"water","Đi chợ":"shopping","Món đã lưu":"saved"};
export const newMealGuide=(d:CmsGuide):MealGuide=>({id:cmsRaw(d.id),app:mealGroups[d.category]??"recipes",title:d.title,subtitle:d.description,emoji:"📖",sections:d.sections,checklist:d.checklist.map(s=>s.text)});
