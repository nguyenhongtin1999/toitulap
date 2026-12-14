import {build} from "esbuild";
import {readFile,writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const {outputFiles}=await build({stdin:{resolveDir:root,contents:[
 'export {GUIDES} from "./content/guides.ts";',
 'export {HOUSE_GUIDES,HOUSE_SOURCES} from "./content/house-catalog.ts";',
 'export {CLOTHING_GUIDES,CLOTHING_SOURCES} from "./content/clothing-catalog.ts";',
 'export {MEAL_GUIDES,GUIDE_SOURCES} from "./content/meal-guides.ts";',
 'export {editorialWebCard} from "./lib/editorial-directory.ts";',
 'export {blankCmsGuide,parseCmsGuide} from "./lib/guide-cms.ts";',
].join("\n")},bundle:true,platform:"node",format:"esm",write:false,logLevel:"warning"});
// Cẩm nang guides keep their tips, common mistakes and worked example as CMS sections, so the editor starts from the full text.
const extraSections=g=>[...(g.tips?.length?[{title:"Mẹo hay",text:g.tips.map(t=>"• "+t).join("\n")}]:[]),...(g.mistakes?.length?[{title:"Lỗi hay gặp",text:g.mistakes.map(t=>"• "+t).join("\n")}]:[]),...(g.example?[{title:"Ví dụ mẫu: "+g.example.title,text:g.example.text}]:[])];
const s=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64")),result=[];
for(const [area,list,sources] of [["explore",s.GUIDES,{}],["house",s.HOUSE_GUIDES,s.HOUSE_SOURCES],["clothing",s.CLOTHING_GUIDES,s.CLOTHING_SOURCES],["meal",s.MEAL_GUIDES,s.GUIDE_SOURCES]])for(const g of list){
 const card=s.editorialWebCard(area,g.id),d=s.blankCmsGuide(area,area+":"+g.id,g.title,card.group);
 Object.assign(d,{description:g.note??g.subtitle??g.summary?.[0]??"",duration:g.duration??"",intro:g.summary??[],
  steps:(g.steps??[]).map((text,i)=>({id:"step_"+i,text:g.how?.[i]?text+"\n"+g.how[i]:text})),sections:[...(g.sections??[]),...extraSections(g)].map((r,i)=>({id:"section_"+i,...r})),checklist:(g.checklist??[]).map((text,i)=>({id:"check_"+i,text})),caution:g.caution??"",light:g.light??"",outcome:g.done??"",reviewedAt:g.reviewedAt??"",imageScope:"legacy"});
 const source=g.source&&sources[g.source];d.sources=source?[{title:source.title??source.label,url:source.url,note:""}]:[{title:"Tôi Tự Lập · Nội dung biên soạn",url:"",note:area==="explore"?g.source?.document??"":"Đối chiếu nguồn và ngày rà soát trước khi xuất bản."},...(g.refs??[]).map(r=>({title:r.title,url:r.url,note:""}))];
 const parsed=s.parseCmsGuide(d);if(!parsed)throw new Error("Invalid seed: "+d.id);result.push(parsed);
}
const output='// Generated client baseline. Run node scripts/generate-guide-cms-seeds.mjs.\nimport type {CmsGuide} from "../lib/guide-cms";\nexport const CMS_GUIDE_SEEDS:readonly CmsGuide[] = '+JSON.stringify(result,null,2)+';\n';
const file=new URL("../content/guide-cms-seeds.generated.ts",import.meta.url);
if(process.argv.includes("--check")){if(await readFile(file,"utf8").catch(()=>"")!==output)throw new Error("Run node scripts/generate-guide-cms-seeds.mjs");}else await writeFile(file,output);
