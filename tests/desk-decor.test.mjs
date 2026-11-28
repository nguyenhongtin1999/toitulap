import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm,readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {transform} from 'lightningcss';
import {emptyDeskDecor,validDeskDecor,reduceDeskDecor,DESK_DECOR_STYLES,DESK_DECOR_PALETTES,DESK_DECOR_LIGHTS,DESK_DECOR_LAYOUTS,DESK_DECOR_SETTINGS,deskDecorTitle,deskDecorDescription,deskDecorChanged,deskDecorPlan,deskDecorExport} from '../lib/desk-decor.mjs';
import {emptyDesk,reduceDesk} from '../lib/desk-workspace.mjs';
import {validLifeRecord} from '../lib/life-records.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup} from '../lib/backup-records.mjs';
const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('desk-decor-',runtime));after(()=>rm(dir,{recursive:true,force:true}));
await build({stdin:{contents:"export * from './components/house-desk-decor.tsx';export * from './lib/collection-native.ts';export * from './lib/task-hub.ts';export * from './lib/task-hub-navigation.ts';",loader:'tsx',resolveDir:new URL('../',import.meta.url).pathname},outfile:dir+'/test.mjs',bundle:true,platform:'node',format:'esm',jsx:'automatic',packages:'external',logLevel:'warning'});
const {HouseDeskDecor,DeskDecorScene,DeskDecorPlanContent,collectCollectionNative,collectTaskHub,resolveHubDestination}=await import(pathToFileURL(dir+'/test.mjs').href);
const home=(deskDecor=emptyDeskDecor())=>({version:1,zone:'desk',light:false,sessions:{},deskDecor,updatedAt:10});

test('every decor preset is valid, independent and keeps the user’s own title and note',()=>{
 const initial=reduceDeskDecor(emptyDeskDecor(),{type:'patch',patch:{name:'Góc của mình',note:'Khung ảnh sẵn có'}},1),before=JSON.stringify(initial);
 for(const style of DESK_DECOR_STYLES){const s=reduceDeskDecor(initial,{type:'preset',id:style.id},2);assert.ok(validDeskDecor(s));assert.equal(s.draft.style,style.id);assert.equal(s.draft.name,'Góc của mình');assert.equal(s.draft.note,'Khung ảnh sẵn có');assert.equal(s.saved,null);}
 assert.equal(JSON.stringify(initial),before);
});
test('draft changes never replace the saved design until the user explicitly saves',()=>{
 let s=reduceDeskDecor(emptyDeskDecor(),{type:'save'},100),saved=JSON.stringify(s.saved);
 s=reduceDeskDecor(s,{type:'patch',patch:{palette:'lilac',lighting:'soft',name:'Bản đang thử'}},200);
 assert.equal(JSON.stringify(s.saved),saved);assert.equal(s.savedAt,100);assert.equal(s.updatedAt,200);
 const restored=reduceDeskDecor(s,{type:'restore'},300);assert.deepEqual(restored.draft,restored.saved);assert.equal(restored.savedAt,100);
 const next=reduceDeskDecor(s,{type:'save'},400);assert.equal(next.saved.palette,'lilac');assert.equal(next.saved.name,'Bản đang thử');assert.equal(next.savedAt,400);assert.equal(JSON.stringify(s.saved),saved);
});
test('invalid or oversized selections cannot replace a valid draft',()=>{
 const s=emptyDeskDecor(),before=JSON.stringify(s);
 for(const patch of [{palette:'unknown'},{surface:'<script>'},{accents:['lamp','lamp']},{name:'a'.repeat(81)},{note:'a'.repeat(1001)},{unknown:'extra'},{conditions:['other']},{conditions:['small','small']},{owned:['lamp','lamp']},{owned:'all'}])assert.throws(()=>reduceDeskDecor(s,{type:'patch',patch},1));
 assert.throws(()=>reduceDeskDecor(s,{type:'preset',id:'unknown'},1));assert.equal(JSON.stringify(s),before);
});
test('new decor and all legacy preparation records survive the same account backup',()=>{
 const workspace=reduceDesk(emptyDesk(),{type:'create',revision:0,id:'legacy'},1);workspace.profiles[0].steps[0].note='Ghi chú cũ không được mất';
 const h={...home(reduceDeskDecor(emptyDeskDecor(),{type:'save'},10)),workspace};
 assert.ok(validLifeRecord('ttl-life-home-v1',h));const raw=normalizeRecords({'ttl-life-home-v1':JSON.stringify(h)}),result=parseBackup(JSON.stringify({app:'Tôi Tự Lập',data:raw}));assert.deepEqual(JSON.parse(result.candidates.find(c=>c.group==='home').value),h);
 assert.ok(validLifeRecord('ttl-life-home-v1',{version:1,zone:'desk',light:false,sessions:{},workspace,updatedAt:1}));
});
test('only explicit saves appear as native decor content; drafts never create tasks or purchases',()=>{
 let s=emptyDeskDecor();assert.ok(!collectCollectionNative({values:{home:home(s)}}).some(r=>r.refId==='desk-decor'));
 s=reduceDeskDecor(s,{type:'patch',patch:{name:'Góc có ảnh',note:'Ảnh ở bên phải'}},10);s=reduceDeskDecor(s,{type:'save'},20);
 const h=home(s),before=JSON.stringify(h),records=collectCollectionNative({values:{home:h}}),r=records.find(r=>r.refId==='desk-decor');assert.ok(r);assert.equal(r.runId,'current');assert.equal(r.app,'homecare');assert.equal(r.group,'cards');assert.equal(r.title,'Góc có ảnh');assert.equal(r.body,deskDecorDescription(s.saved));assert.equal(r.updatedAt,20);assert.deepEqual(collectTaskHub({items:[],values:{home:h},at:30}),[]);assert.equal(JSON.stringify(h),before);
 const newer=reduceDeskDecor(s,{type:'patch',patch:{note:'Nháp mới'}},40),kept=collectCollectionNative({values:{home:home(newer)}}).find(r=>r.refId==='desk-decor');assert.equal(kept.body,r.body);assert.equal(kept.updatedAt,r.updatedAt);
 assert.deepEqual(resolveHubDestination({app:'homecare',kind:'desk-decor',recordId:'current'}).launch.houseTask,{kind:'desk-decor'});
});
test('real decor UI presents visual choices without work-session or progress controls',()=>{
 const s=emptyDeskDecor(),html=renderToStaticMarkup(createElement(HouseDeskDecor,{state:s,onCommand:()=>true}));
 for(const text of ['BÀN LÀM VIỆC · DECOR','Chọn một cảm giác','Màu &amp; chất','Ánh sáng','Bố trí','Đồ bày','Mang về góc thật','Lưu bản decor'])assert.ok(html.includes(text),text);
 assert.doesNotMatch(html,/Về các góc sống|Chuẩn bị chỗ làm|Focus|BƯỚC|Bạn tự ghi nhận|Chọn việc|Thời lượng/);
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size,'each rendered scene has unique gradient IDs');
 for(const p of DESK_DECOR_PALETTES)for(const l of DESK_DECOR_LIGHTS)for(const layout of DESK_DECOR_LAYOUTS)for(const setting of DESK_DECOR_SETTINGS){const design={...s.draft,palette:p.id,lighting:l.id,layout:layout.id,setting:setting.id};const svg=renderToStaticMarkup(createElement(DeskDecorScene,{design}));assert.match(svg,/<svg/);assert.doesNotMatch(svg,/undefined|NaN/);}
});
test('decor styling compiles for mobile Safari',async()=>{const css=await readFile(new URL('../app/desk-decor.css',import.meta.url));assert.ok(transform({filename:'desk-decor.css',code:css,targets:{safari:17<<16},errorRecovery:false}).code.length);});

test('v505 designs keep their exact data and optional context survives save, presets and backups',()=>{
 const legacy=emptyDeskDecor();delete legacy.draft.owned;delete legacy.draft.conditions;assert.ok(validDeskDecor(legacy));
 const kept=reduceDeskDecor(legacy,{type:'save'},5),same=reduceDeskDecor(kept,{type:'patch',patch:{owned:[],conditions:[]}},6);assert.equal(deskDecorChanged(same),false);
 const contextual=reduceDeskDecor(kept,{type:'patch',patch:{conditions:['small','rental','shared'],owned:['lamp','frame']}},10),next=reduceDeskDecor(contextual,{type:'preset',id:'pastel'},11);
 assert.deepEqual(next.draft.conditions,['small','rental','shared']);assert.deepEqual(next.draft.owned,['lamp','frame']);assert.notEqual(next.draft.owned,contextual.draft.owned);
 const saved=reduceDeskDecor(next,{type:'save'},12),h=home(saved),raw=normalizeRecords({'ttl-life-home-v1':JSON.stringify(h)}),backup=parseBackup(JSON.stringify({app:'Tôi Tự Lập',data:raw}));assert.deepEqual(JSON.parse(backup.candidates.find(c=>c.group==='home').value),h);
});
test('practical suggestions use real selections and never treat unrecorded items as purchases or owned',()=>{
 let d=emptyDeskDecor().draft;assert.ok(deskDecorPlan(d).items.every(i=>!i.owned));
 d={...d,layout:'left',lighting:'day',setting:'window',conditions:['small','rental','shared','lowlight'],owned:['lamp']};
 const plan=deskDecorPlan(d);assert.equal(plan.points.length,3);assert.ok(plan.points.find(p=>p.id==='arrange').text.includes('bên trái'));assert.ok(plan.points.find(p=>p.id==='light').text.includes('kéo rèm'));assert.equal(plan.notes.length,4);assert.deepEqual(plan.items.filter(i=>i.owned).map(i=>i.id),['lamp']);
 const text=deskDecorExport(d);for(const label of ['Đèn bàn · Đã có','Ảnh kỷ niệm · Chưa ghi sẵn có','Không khoan tường','Bàn dùng chung'])assert.ok(text.includes(label));assert.doesNotMatch(text,/Focus|hoàn thành|₫/);
 const withoutLamp=deskDecorPlan({...d,lighting:'warm',accents:[]});assert.match(withoutLamp.points.find(p=>p.id==='light').text,/chưa bày đèn bàn/);assert.equal(withoutLamp.items.length,0);
 const html=renderToStaticMarkup(createElement(DeskDecorPlanContent,{design:d}));assert.ok(html.includes('Cách')||html.includes('Lấy món đang có'));assert.ok(html.includes('Chưa ghi sẵn có'));assert.ok(html.includes('Xem bản để sao chép / tải'));
});
