import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {emptyHouseOS,validHouseOS,houseAmount,houseCosts,addHouseObjects,searchHouse,houseExport} from '../lib/house-os.mjs';
import {validLifeRecord} from '../lib/life-records.mjs';
import {HOUSE_APPS as apps,HOUSE_SPACES as spaces,HOUSE_LOOKS as looks,HOUSE_OBJECTS as objects,HOUSE_ESSENTIALS as essentials,HOUSE_CLEAN as clean,HOUSE_ORGANIZE as organize,HOUSE_GUIDES as guides} from '../content/house-catalog.ts';
test('old Home records survive, and optional OS data remains in the existing home group',()=>{
 const old={version:1,zone:'desk',light:true,sessions:{desk:{checks:['Gom đồ đang chắn mặt bàn.'],done:false}},updatedAt:1};
 assert.equal(validLifeRecord('ttl-life-home-v1',old),true);
 const next={...old,os:emptyHouseOS()};assert.equal(validLifeRecord('ttl-life-home-v1',next),true);
 assert.deepEqual(next.sessions,old.sessions);assert.equal(next.light,true);assert.equal(next.zone,'desk');
 assert.equal(validLifeRecord('ttl-life-home-v1',{...next,os:{...next.os,version:2}}),false);
});
test('OS validation limits collections and preserves full permitted text',()=>{
 const os=emptyHouseOS();os.project.name='N'.repeat(80);os.project.note='G'.repeat(1500);os.project.items=[{id:'manual-1',name:'Phí giao',quantity:2,price:'',owned:false}];
 assert.ok(validHouseOS(os));
 for(const bad of [{...os,room:'unknown'},{...os,pins:['bed-blue','bed-blue']},{...os,essentials:{torch:'automatically-owned'}},{...os,checks:{'clean-desk':['same','same']}},{...os,project:{...os.project,note:'G'.repeat(1501)}},{...os,project:{...os.project,items:[{...os.project.items[0],quantity:0}]}}])assert.equal(validHouseOS(bad),false);
 assert.equal(validHouseOS({...os,project:{...os.project,items:Array.from({length:31},(_,i)=>({...os.project.items[0],id:'manual-'+i}))}}),false);
});
test('VND input distinguishes blank, explicit zero, valid groupings and invalid values',()=>{
 assert.equal(houseAmount(''),null);assert.equal(houseAmount('  '),null);assert.equal(houseAmount('0'),0);
 for(const value of ['1200000','1.200.000','1,200,000','1 200 000'])assert.equal(houseAmount(value),1200000);
 for(const value of ['-1','1.5','1,5','1.000,000','1e3','1 00','1000000000000'])assert.ok(Number.isNaN(houseAmount(value)),value);
});
test('costs never turn unknown prices into zero or count owned items as new purchases',()=>{
 const project={name:'',note:'',budget:'1000000',items:[{id:'a',name:'Khay',quantity:2,price:'100.000',owned:false},{id:'b',name:'Phí giao',quantity:1,price:'',owned:false},{id:'c',name:'Đèn sẵn có',quantity:1,price:'999999',owned:true}]};
 let c=houseCosts(project);assert.equal(c.subtotal,200000);assert.equal(c.unknown,1);assert.equal(c.owned,1);assert.equal(c.remaining,null);
 c=houseCosts({...project,items:project.items.map(i=>i.id==='b'?{...i,price:'0'}:i)});assert.equal(c.unknown,0);assert.equal(c.remaining,800000);
 assert.equal(houseCosts({...project,items:[{...project.items[0],price:'không biết'}]}).subtotal,null);
 assert.equal(houseCosts({...project,items:[{...project.items[1],quantity:0}]}).invalid,1);
 assert.equal(houseCosts({...project,budget:'-3'}).budgetInvalid,true);
});
test('adding suggested objects preserves entered rows, deduplicates and respects capacity',()=>{
 const items=[{id:'custom-a',name:'Phí giao',quantity:1,price:'25000',owned:false},{id:'object-tray',name:'Khay của mình',quantity:2,price:'50000',owned:true}],before=structuredClone(items);
 const next=addHouseObjects(items,['tray','print','unknown'],objects);assert.ok(next.ok);assert.equal(next.items.length,3);assert.deepEqual(items,before);assert.deepEqual(next.items.slice(0,2),before);assert.equal(next.items[2].price,'');
 assert.deepEqual(addHouseObjects(next.items,['print'],objects).items,next.items);
 const full=Array.from({length:30},(_,i)=>({...items[0],id:'custom-'+i}));const refused=addHouseObjects(full,['lamp'],objects);assert.equal(refused.ok,false);assert.deepEqual(refused.items,full);
});
test('accentless Spotlight searches decor, steps and mini apps with AND semantics',()=>{
 assert.ok(searchHouse('phong ngu xanh',looks,guides,apps).some(r=>r.kind==='decor'&&r.id==='bed-blue'));
 assert.ok(searchHouse('khong tron',looks,guides,apps).some(r=>r.kind==='guide'));
 assert.ok(searchHouse('sap xep',looks,guides,apps).some(r=>r.kind==='app'&&r.id==='organize'));
 assert.equal(searchHouse('khongcoketquanaocan',looks,guides,apps).length,0);
});
test('export retains full notes, real checked steps, inventory and manual cost rows',()=>{
 const os=emptyHouseOS();os.project.name='N'.repeat(80);os.project.note='G'.repeat(1500);os.pins=['bed-blue'];os.objects=['tray'];os.essentials.torch='have';os.checks[clean[0].id]=[clean[0].steps[0]];os.project.items=[{id:'a',name:'Phí lắp đặt',quantity:2,price:'',owned:false},{id:'b',name:'Đèn sẵn có',quantity:1,price:'350000',owned:true}];
 const text=houseExport(os,looks,essentials,objects,[...clean,...organize],spaces);assert.ok(text.includes(os.project.name));assert.ok(text.includes(os.project.note));assert.ok(text.includes('Phí lắp đặt × 2: Chưa biết giá'));assert.ok(text.includes('Đã có, không tính mua mới'));assert.ok(text.includes(clean[0].steps[0]));assert.ok(!text.includes(clean[0].steps[1]));assert.ok(text.includes('Đèn pin khi cần: Đã có'));
});
test('all visible catalog routes, rooms, steps, images and suggested objects resolve',()=>{
 assert.equal(apps.length,8);assert.equal(looks.length,12);assert.equal(essentials.length,35);assert.equal(guides.length,24);
 for(const space of spaces){assert.ok(looks.some(l=>l.space===space.id),space.id);assert.ok(clean.some(p=>p.space===space.id),space.id);assert.ok(organize.some(p=>p.space===space.id),space.id);}
 for(const look of looks){assert.ok(existsSync(new URL('../public'+look.image,import.meta.url)),look.id);for(const id of look.objects)assert.ok(objects.some(o=>o.id===id),id);}
 for(const guide of guides)assert.ok(apps.some(a=>a.id===guide.target),guide.id);
 for(const rows of [looks,essentials,objects,clean,organize,guides])assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
 for(const plan of [...clean,...organize])assert.equal(new Set(plan.steps).size,plan.steps.length);
});
test('integration retains exit protection, global appearance, legacy chores and real live steps',()=>{
 const root=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8'),component=readFileSync(new URL('../components/house-workspace.tsx',import.meta.url),'utf8'),css=readFileSync(new URL('../app/house-os.css',import.meta.url),'utf8');
 assert.match(root,/houseExitGuard\.current\(leave\)/);assert.match(root,/legacy=\{<HomecareWorkspace/);assert.match(root,/isDark=\{isDarkAppearance\}/);assert.match(root,/Về không gian /);
 assert.match(component,/value=\{\.\.\.sharedHome\.current,os:next/);assert.match(component,/beforeunload/);assert.match(component,/checks\.length/);assert.match(component,/createPortal\(footer,host\)/);assert.match(css,/86px minmax\(0,1fr\) 86px/);assert.match(css,/prefers-reduced-motion/);
});
