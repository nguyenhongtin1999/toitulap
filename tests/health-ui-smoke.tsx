import {cloneElement,isValidElement,type ReactElement} from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {HealthWorkspace} from '../components/health-workspace';
import {HEALTH_TOOL_ILLUSTRATIONS,healthGuideIllustration} from '../content/health-illustrations';
import {HEALTH_APPS,HEALTH_GUIDES,HEALTH_SOURCES,VISIT_CONTEXTS,type HealthView} from '../content/health-catalog';
import {localDay} from '../lib/task-board';

// Controller tests isolate callbacks; SSR renders the actual illustration references. Browser layout and focus are outside this test.
type Harness={state:number;ref:number;values:Record<number,any>;refs:Record<number,any>;updates:{index:number;value:any}[];life:any};
let frame:Harness,renders=0,actions=0;
const text=(tree:any):string=>tree==null||typeof tree==='boolean'?'':Array.isArray(tree)?tree.map(text).join(''):typeof tree==='object'?text(tree.props?.children):String(tree);
const expand=(tree:any):any=>{
 if(tree==null||typeof tree!=='object')return tree;
 if(Array.isArray(tree))return tree.map(expand);
 if(typeof tree.type==='function')return expand(tree.type(tree.props));
 if(!isValidElement(tree))return tree;
 const element=tree as ReactElement<any>,children=expand(element.props?.children);
 return cloneElement(element,{},...(Array.isArray(children)?children:[children]));
};
const nodes=(tree:any):any[]=>tree==null||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(nodes):[tree,...nodes(tree.props?.children)];
const button=(tree:any,label:string)=>{const n=nodes(tree).find(n=>n.type==='button'&&(text(n).startsWith(label)||n.props['aria-label']===label));assert.ok(n,label);return n;};
const click=(tree:any,label:string)=>{button(tree,label).props.onClick();actions++;};
const updated=(index:number)=>{const found=frame.updates.findLast(item=>item.index===index);assert.ok(found,'state update '+index);return found.value;};
const events:{views:HealthView[];apps:string[];meals:string[];appearance:number}={views:[],apps:[],meals:[],appearance:0};
const render=(view:HealthView='home',values:Record<number,any>={},dark=false,life:any={},refs:Record<number,any>={})=>{
 frame={state:0,ref:0,values,refs,updates:[],life:{ready:true,conflicts:{},values:{pantry:{}},...life}};(globalThis as any).__healthHarness=frame;
 const raw=HealthWorkspace({view,isDark:dark,onViewChange:v=>events.views.push(v),onOpen:v=>events.apps.push(v),onMeal:v=>events.meals.push(v),onAppearance:()=>{events.appearance++;},onExitGuardChange:()=>{}}),tree=expand(raw);
 const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}>{raw}</div>);renders++;
 assert.doesNotMatch(html,/NaN|undefined|dangerouslySetInnerHTML/);
 assert.doesNotMatch(html,/\/health-art\/[^\" ]+(?:-paper-v2|-card-v4)\.webp/,'No old tool illustration remains in any view or panel');
 const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'unique SVG gradient IDs');
 return {tree,html};
};

for(const dark of [false,true]){
 for(const view of ['home',...HEALTH_APPS.map(a=>a.id)] as HealthView[]){
  const {tree,html}=render(view,{},dark);assert.match(html,/Công cụ chăm sóc/);assert.equal(nodes(tree).filter(n=>n.type==='nav').length,1);
  const dock=nodes(tree).find(n=>n.type==='nav'),current=nodes(dock).filter(n=>n.type==='button'&&n.props['aria-current']==='page');
  assert.equal(current.length,['home','visit','learn','emergency'].includes(view)?1:0,'one current dock destination');
  if(current.length)assert.equal(text(current[0]),({home:'Tổng quan',visit:'Đi khám',learn:'Đọc',emergency:'Khẩn cấp'} as Record<string,string>)[view]);
  if(view==='home'){
   assert.doesNotMatch(html,/health-emergency-strip|Mở hướng dẫn cấp cứu 115|Cần cấp cứu\? Đừng chờ tư vấn online/);
   const cards=nodes(tree).filter(n=>n.props?.['data-health-tool']);assert.equal(cards.length,8);
   for(const card of cards){const image=nodes(card).find(n=>n.type==='img');assert.ok(image);assert.equal(image.props.src,HEALTH_TOOL_ILLUSTRATIONS[card.props['data-health-tool'] as keyof typeof HEALTH_TOOL_ILLUSTRATIONS]);assert.equal(image.props.alt,'');}
   const cover=nodes(tree).find(n=>n.props?.className==='health-hero-visual');assert.equal(nodes(cover).find(n=>n.type==='img').props.src,'/health-art/care-your-way-v1.webp');
   const sleepCard=nodes(tree).find(n=>n.props?.['data-guide-id']==='sleep');assert.equal(nodes(sleepCard).find(n=>n.type==='img').props.src,'/health-art/quiet-night-v1.webp');
  }
  else{const app=HEALTH_APPS.find(a=>a.id===view)!;assert.ok(text(tree).includes(app.title));assert.match(html,new RegExp('data-health-art="'+view+'"'));}
  if(view!=='home')assert.match(html,/Mở hướng dẫn cấp cứu 115/);
  if(view==='learn'){
   const strip=nodes(tree).find(n=>n.props?.['aria-label']==='Chủ đề sức khoẻ'),buttons=nodes(strip).filter(n=>n.type==='button');
   assert.equal(buttons.length,6);assert.equal(buttons.filter(n=>n.props['aria-pressed']).length,1);
   for(const item of buttons){const [icon,label]=item.props.children;assert.equal(icon.props['aria-hidden'],'true');assert.equal(label.type,'span');item.props.onClick();actions++;assert.equal(updated(3),text(label));}
  }
 }
 for(const panel of ['search','control','switcher','note','sources','leave']){
  const {tree,html}=render('home',{0:panel},dark),dialog=nodes(tree).find(n=>n.props?.role==='dialog');assert.ok(dialog);
  assert.equal(dialog.props['data-scroll-body'],true);assert.equal(dialog.props.className,'health-aurora-dialog');
  assert.equal(dialog.props['data-initial-focus'],panel==='search'||panel==='note'?'field':'first-control');
  if(panel==='note'){
   assert.equal(nodes(tree).filter(n=>n.type==='textarea').length,5);
   const snapshot=nodes(tree).find(n=>n.props?.['data-test-collection-snapshot']==='Phiếu chuẩn bị đi khám');
   assert.ok(snapshot,'The temporary note offers an explicit collection snapshot');
   assert.equal(snapshot.props['data-privacy-notice'],'health','Saving the sensitive copy requires the health disclosure');
   assert.equal(snapshot.props['data-snapshot-text'],nodes(tree).find(n=>n.props?.['data-test-export']).props.children,'Collection retains the same complete text as the existing export');
  }
  if(panel==='sources')for(const source of Object.values(HEALTH_SOURCES))assert.ok(html.includes(source.url.replaceAll('&','&amp;')));
 }
 for(const guide of HEALTH_GUIDES){
  const {tree,html}=render('learn',{1:guide},dark);for(const paragraph of guide.paragraphs)assert.ok(text(tree).includes(paragraph),guide.id);
  assert.match(html,/role="dialog"/);const dialog=nodes(tree).find(n=>n.props?.role==='dialog');const art=nodes(dialog).find(n=>n.props?.['data-health-guide-art']===guide.id);assert.ok(art,guide.id+' has article art');assert.equal(art.props.src,healthGuideIllustration(guide));click(tree,'Mở '+HEALTH_APPS.find(a=>a.id===guide.tool)!.title);assert.equal(events.views.at(-1),guide.tool);assert.equal(updated(1),null);
 }
}
const home=render().tree;for(const app of HEALTH_APPS){nodes(home).find(n=>n.props?.['data-health-tool']===app.id)!.props.onClick();actions++;assert.equal(events.views.at(-1),app.id);}
assert.equal(events.apps.length,0);assert.equal(events.meals.length,0);
for(const [label,panel] of [['Tìm kiếm Sức khoẻ','search'],['Trung tâm điều khiển Sức khoẻ','control'],['Đang mở','switcher']]){click(home,label);assert.equal(updated(0),panel);}
click(render('emergency').tree,'Mở hướng dẫn cấp cứu 115');assert.equal(events.views.at(-1),'emergency');

// Water is user-recorded data; empty, unreadable and conflict states do not become invented values.
const waterLife={ready:true,conflicts:{},values:{pantry:{os:{water:[{id:'a',day:localDay(),ml:250},{id:'b',day:localDay(),ml:150},{id:'old',day:'2000-01-01',ml:900}]}}}};
assert.match(render('home',{5:1},false,waterLife).html,/400/);assert.match(render('home',{5:1},false,waterLife).html,/2 lần bạn ghi/);
assert.match(render('home',{5:1}).html,/Chưa có lần ghi hôm nay/);
for(const patch of [{ready:false},{conflicts:{pantry:true}}])assert.match(render('home',{5:1},false,{...waterLife,...patch}).html,/Chưa đọc được dữ liệu/);
assert.match(render('home',{5:2}).html,new RegExp(HEALTH_GUIDES.length+'<small> bài'));
const daily=render('daily').tree;for(const label of ['Uống nước','Dinh dưỡng','Bữa ăn','Tâm trạng','Ghi một mốc'])click(daily,label);
assert.deepEqual(events.meals,['water','nutrition','plan']);assert.deepEqual(events.apps,['mood','calendar']);

for(const context of Object.keys(VISIT_CONTEXTS) as (keyof typeof VISIT_CONTEXTS)[]){
 const tree=render('visit',{6:context}).tree,checks=nodes(tree).filter(n=>n.type==='input'&&n.props.type==='checkbox');assert.equal(checks.length,VISIT_CONTEXTS[context].checks.length);
 checks[0].props.onChange();actions++;assert.deepEqual(updated(7)[context],[VISIT_CONTEXTS[context].checks[0]]);
}
let tree=render('medicine').tree;nodes(tree).find(n=>n.type==='input'&&n.props.type==='checkbox')!.props.onChange();actions++;assert.equal(updated(8).length,1);
tree=render('learn',{2:'không-có-từ-khoá-này'}).tree;assert.ok(text(tree).includes('Chưa tìm thấy nội dung'));click(tree,'Xoá bộ lọc');assert.equal(updated(2),'');assert.equal(updated(3),'Tất cả');
tree=render('learn',{3:'BHYT'}).tree;const guides=nodes(tree).filter(n=>n.type==='button'&&n.props.className?.startsWith('health-guide '));assert.equal(guides.length,HEALTH_GUIDES.filter(g=>g.category==='BHYT').length);
tree=render('home',{0:'search',2:'không-có-từ-khoá-này'}).tree;assert.ok(text(tree).includes('Không thấy kết quả'));
const note={reason:'Điều tôi muốn hỏi',since:'Hôm qua',medicines:'Theo đơn',allergies:'Chưa rõ',questions:'Cần chuẩn bị gì?'};
tree=render('visit',{0:'note',9:note,7:{first:[],followup:['Mang phiếu hẹn'],remote:[]},8:['Hỏi dược sĩ']}).tree;
assert.equal(nodes(tree).filter(n=>n.type==='textarea').length,5);assert.ok(text(tree).includes('Mang phiếu hẹn'));assert.ok(text(tree).includes('Hỏi dược sĩ'));
nodes(tree).find(n=>n.type==='textarea')!.props.onChange({target:{value:'Câu hỏi đã sửa'}});actions++;assert.deepEqual(updated(9),{...note,reason:'Câu hỏi đã sửa'});
click(tree,'Xoá nội dung phiếu');assert.equal(updated(10),true);
tree=render('visit',{0:'note',9:note,10:true}).tree;click(tree,'Xoá phiếu tạm');assert.ok(Object.values(updated(9)).every(v=>v===''));
let left=0;tree=render('visit',{0:'leave',9:note},false,{}, {1:()=>{left++;}}).tree;click(tree,'Ở lại Sức khoẻ');assert.equal(left,0);assert.equal(updated(0),null);
tree=render('visit',{0:'leave',9:note},false,{}, {1:()=>{left++;}}).tree;click(tree,'Rời trang và bỏ nội dung tạm');assert.equal(left,1);
tree=render('home',{0:'control'}).tree;click(tree,'Chuyển giao diện tối');assert.equal(events.appearance,1);click(tree,'Đổi widget');assert.equal(updated(5),1);assert.equal(events.views.at(-1),'home');
tree=render('home',{0:'switcher',4:['visit','medicine']}).tree;click(tree,'Thuốc');assert.equal(events.views.at(-1),'medicine');
const emergency=render('emergency').tree;assert.equal(nodes(emergency).filter(n=>n.type==='a'&&n.props.href==='tel:115').length,1);
// Explicit shortcuts and the featured article preserve the existing navigation callbacks.
tree=render().tree;const mealsBefore=events.meals.length;click(tree,'Ghi nước');assert.equal(events.meals.length,mealsBefore+1);assert.equal(events.meals.at(-1),'water');
click(tree,'Phiếu khám');assert.equal(events.views.at(-1),'visit');assert.equal(updated(0),'note');
click(tree,'Đọc nhanh');assert.equal(events.views.at(-1),'learn');
const sleep=nodes(tree).find(n=>n.props?.['data-guide-id']==='sleep');assert.ok(sleep);sleep.props.onClick();actions++;assert.equal(updated(1).id,'sleep');
console.log(`PASS: ${renders} SSR/controller renders and ${actions} explicit actions across 9 health views, all panels, all guides and both themes. Browser layout, focus and actual phone/download actions are not exercised.`);
