import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {build} from 'esbuild';
const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('laundry-situations-',runtime));
await build({stdin:{contents:"export * from './lib/laundry-situations.ts';export * from './lib/laundry-search.ts';export * from './content/laundry-catalog.ts';",resolveDir:new URL('../',import.meta.url).pathname},outfile:dir+'/logic.mjs',bundle:true,platform:'node',format:'esm',logLevel:'warning'});
const m=await import(dir+'/logic.mjs');test.after(()=>rm(dir,{recursive:true,force:true}));

test('a changed quick card can be found by new and original phrases and still opens the original tool',()=>{
 const entry={id:'rescue',label:'Lồng giặt đứng yên',hint:'Chọn tình trạng máy.',keywords:['lồng chưa quay'],position:0,imageId:null};
 const suggestions=m.laundrySuggestions(entry);
 assert.equal(suggestions.length,m.LAUNDRY_SEARCH_SUGGESTIONS.length);
 assert.deepEqual(suggestions[0],{...m.LAUNDRY_SEARCH_SUGGESTIONS.find(item=>item.id==='rescue'),label:entry.label,imageId:null,editorialId:'rescue'});
 for(const text of ['long giat dung yen','lồng chưa quay','máy không vắt',suggestions[0].query]){
  const [hit]=m.searchLaundry(text,entry);
  assert.equal(hit?.panel,'rescue',text);assert.equal(hit?.hint,entry.hint);
 }
 assert.equal(m.searchLaundry('cà phê',entry)[0]?.id,'coffee');
});

test('multiple edited suggestions keep their original routes even when labels or positions overlap',()=>{
 const rescue={id:'rescue',label:'Máy không vắt',hint:'',keywords:[],position:1,imageId:null};
 const dose={id:'dose',label:'Khăn giấy',hint:'Xem bảng đong trên chai.',keywords:['đong bằng nắp nhỏ'],position:0,imageId:null};
 const tissue={id:'tissue',label:'Gỡ vụn giấy',hint:'Đọc phần chọn cách xử lý.',keywords:['xơ giấy trắng'],position:0,imageId:null};
 const edits={dose,tissue};
 const suggestions=m.laundrySuggestions(rescue,edits);
 assert.deepEqual(suggestions.slice(0,2).map(card=>card.id),['tissue','dose']);
 assert.equal(new Set(suggestions.map(card=>card.id)).size,m.LAUNDRY_SEARCH_SUGGESTIONS.length);
 assert.deepEqual(suggestions.filter(card=>!['tissue','dose'].includes(card.id)).map(card=>card.id),
   m.LAUNDRY_SEARCH_SUGGESTIONS.filter(card=>!['tissue','dose'].includes(card.id)).map(card=>card.id));
 assert.equal(m.searchLaundry('khăn giấy',rescue,edits)[0]?.id,'tissue');
 assert.equal(m.searchLaundry('xơ giấy trắng',rescue,edits)[0]?.hint,tissue.hint);
 assert.equal(m.searchLaundry('đong bằng nắp nhỏ',rescue,edits)[0]?.panel,'dose');
});

test('urgent routes treat stains and odors before heat and do not need irrelevant questions',()=>{
 for(const condition of ['dry','stain','odor']){
  const r=m.urgentLaundryPlan({condition,deadline:'',route:''});assert.ok(r);assert.ok(r.sources.every(id=>m.LAUNDRY_SOURCES[id]));
  if(condition==='dry'){assert.equal(r.backup,false);assert.match(r.steps.join(' '),/Sờ lại cạp/);}
  if(condition==='stain'){assert.equal(r.next,'stains');assert.equal(r.backup,true);assert.match(r.avoid,/Nhiệt/);}
  if(condition==='odor'){assert.equal(r.next,'plan');assert.equal(r.backup,true);assert.match(r.steps.join(' '),/Giặt lại theo nhãn/);}
 }
 assert.equal(m.urgentLaundryPlan({condition:'',deadline:'today',route:'dryer'}),null);
});
test('all wet/damp options respect dryer permission and keep a realistic backup',()=>{
 for(const condition of ['damp','soaked'])for(const [deadline] of m.URGENT_DEADLINES)for(const [route] of m.URGENT_ROUTES){
  const r=m.urgentLaundryPlan({condition,deadline,route});assert.ok(r);assert.ok(r.sources.every(id=>m.LAUNDRY_SOURCES[id]));
  if(route==='unknown')assert.equal(r.next,'labels');
  if(route==='forbidden'||route==='none')assert.doesNotMatch(r.steps.join(' '),/Sấy đúng/);
  if(deadline==='soon')assert.equal(r.backup,true);
  if(condition==='soaked')assert.match(r.steps[0],/Chưa cho đồ còn nhỏ nước/);
 }
 for(const key of ['deadline','route'])assert.equal(m.urgentLaundryPlan({condition:'damp',deadline:'today',route:'dryer',[key]:''}),null);
});
const rescue={...m.emptyLaundryRescue(),symptom:'locked',risk:'normal',owner:'shared',water:'water'};
test('unsafe or uncertain observations stop before ownership/water questions or mechanical actions',()=>{
 for(const risk of ['hazard','unsure']){
  const r=m.laundryRescuePlan({...rescue,risk,owner:'',water:''});assert.ok(r);assert.equal(r.tone,'stop');assert.match(r.avoid,/Không cố mở cửa/);assert.doesNotMatch(r.steps.join(' '),/tháo bộ lọc|bật lại máy/);
 }
 assert.equal(m.laundryRescuePlan({...rescue,risk:''}),null);
});
test('five machine symptoms adapt to shared ownership and observable water without decoding random codes',()=>{
 for(const [symptom] of m.RESCUE_SYMPTOMS)for(const [owner] of m.RESCUE_OWNERS)for(const [water] of m.RESCUE_WATER){
  const r=m.laundryRescuePlan({...rescue,symptom,owner,water});assert.ok(r);assert.equal(r.tone,'hint');assert.ok(r.sources.every(id=>m.LAUNDRY_SOURCES[id]));assert.match(r.avoid,/Mã lỗi tuỳ hãng/);
  if(owner==='shared')assert.match(r.steps.at(-1),/báo quản lý/);
  if(symptom==='spin'&&water!=='empty')assert.match(r.steps[0],/xả nước trước/);
  if(symptom==='power')assert.match(r.steps.join(' '),/không mặc định máy đã giặt xong/);
 }
 for(const key of ['owner','water','symptom'])assert.equal(m.laundryRescuePlan({...rescue,[key]:''}),null);
});
test('machine report preserves only user-supplied observations and never claims a completed repair or sent message',()=>{
 const report=m.laundryRescueMessage({...rescue,model:'  Máy số 2  ',code:'5C',notes:'Đã thấy ống bị đè, chưa chạm vào.'});
 assert.match(report,/Máy số 2/);assert.match(report,/Mã hiển thị mình đọc được: 5C/);assert.match(report,/Đã thấy ống bị đè/);assert.doesNotMatch(report,/đã (gửi|sửa|khắc phục)|chắc chắn.*hỏng/i);
 assert.ok(m.laundryRescueMessage({...rescue,model:'',code:'',notes:''}).includes('Nhờ hướng dẫn theo đúng mã máy'));
});
const costs={...m.emptyLaundryComparison(),cycles:'2',washRate:'20000',dryTotal:'15000',detergent:'3000',sharedOther:'5000',shopTotal:'70000',shopOther:'10000',matched:true};
test('cost comparison includes all wash cycles, drying, detergent and fees exactly once',()=>{
 const r=m.laundryComparison(costs);assert.equal(r.ready,true);assert.equal(r.sharedTotal,63000);assert.equal(r.shopTotal,80000);assert.equal(r.cheaper,'shared');assert.equal(r.difference,17000);
 assert.equal(m.laundryComparison({...costs,shopTotal:'30000',shopOther:'0'}).cheaper,'shop');
 assert.equal(m.laundryComparison({...costs,shopTotal:'63000',shopOther:'0'}).cheaper,'same');
 assert.equal(m.laundryComparison({...costs,matched:false}).ready,false);
});
test('missing prices are unknown; explicit zero is free and malformed totals stay uncomputed',()=>{
 const free={...costs,cycles:'1',washRate:'0',dryTotal:'0',detergent:'0',sharedOther:'0',shopTotal:'0',shopOther:'0'};assert.equal(m.laundryComparison(free).difference,0);
 for(const key of ['cycles','washRate','dryTotal','detergent','sharedOther','shopTotal','shopOther'])for(const value of ['','-1','1e2','NaN','20.000','1,5','1000000001'])assert.equal(m.laundryComparison({...costs,[key]:value}).ready,false,key+'='+value);
 for(const cycles of ['0','21','1.5'])assert.equal(m.laundryComparison({...costs,cycles}).sharedTotal,null);
 const large=m.laundryComparison({...costs,cycles:'20',washRate:'1000000000',dryTotal:'1000000000',detergent:'1000000000',sharedOther:'1000000000'});assert.equal(large.sharedTotal,23000000000);assert.ok(Number.isSafeInteger(large.sharedTotal));
});
test('optional hands-on time is separate from fees and never treated as a promised turnaround',()=>{
 const r=m.laundryComparison({...costs,sharedMinutes:'45',shopMinutes:'15'});assert.equal(r.timeDifference,30);assert.equal(r.sharedTotal,63000);
 assert.equal(m.laundryComparison({...costs,sharedMinutes:'0',shopMinutes:'0'}).timeDifference,0);
 assert.equal(m.laundryComparison({...costs,sharedMinutes:'45',shopMinutes:''}).timeDifference,null);
 const bad=m.laundryComparison({...costs,sharedMinutes:'1e2',shopMinutes:'15'});assert.equal(bad.ready,true);assert.equal(bad.timeInvalid,true);assert.equal(bad.timeDifference,null);
});
test('Vietnamese search finds actual situations and tools without bypassing care labels',()=>{
 for(const [query,id,kind] of [['CA PHE','coffee','stain'],['khong vat','rescue','tool'],['sáng mai','urgent','tool'],['khăn giấy','tissue','stain'],['xù lông','lint','stain'],['đồ tập','sport','care'],['phiếu','receipts','tool']]){
  const hits=m.searchLaundry(query);assert.equal(hits[0].id,id,query);assert.equal(hits[0].kind,kind);assert.ok(hits.every(h=>m.LAUNDRY_TOOLS.some(t=>t.id===h.panel)));
 }
 assert.deepEqual(m.searchLaundry('   '),[]);assert.deepEqual(m.searchLaundry('<script>'),[]);assert.deepEqual(m.searchLaundry('không có hướng dẫn xyz'),[]);
 const hits=m.searchLaundry('giặt');assert.equal(new Set(hits.map(h=>h.kind+':'+h.id)).size,hits.length);
});
test('quick suggestions and familiar Vietnamese wording find the intended existing content',()=>{
 assert.equal(m.LAUNDRY_SEARCH_SUGGESTIONS.length,24);assert.equal(new Set(m.LAUNDRY_SEARCH_SUGGESTIONS.map(item=>item.id)).size,24);
 for(const item of m.LAUNDRY_SEARCH_SUGGESTIONS){
  const [first]=m.searchLaundry(item.query);assert.equal(first?.id,item.id,item.query);
 }
 for(const [query,id] of [['Tìm giúp mình đồ có mùi!','odor'],['Máy giặt không vắt','rescue'],['áo bị dính cà phê','coffee'],['làm sao để giặt quần bò','denim'],['cafe','coffee'],['   NHAN GIAT   ','labels'],['cách phơi đồ không khô','dry'],['cặn xà phòng','residue']])assert.equal(m.searchLaundry(query)[0]?.id,id,query);
 for(const query of ['tìm giúp mình','<script>','đồ không có loại xyz','không vắt xyz'])assert.deepEqual(m.searchLaundry(query),[]);
});
