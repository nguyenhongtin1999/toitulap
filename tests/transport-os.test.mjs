import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FUEL_SNAPSHOT,liveFuelView,formatDong,localDateVN,maintenanceStatus,moneyValue,numberValue,repairCost,searchTransport,snapshotAge,transportFold,transportView,tripCost} from '../lib/transport-os.mjs';
const trip={mode:'fuel',distance:'20',rate:'2',price:'25000',roundTrip:false,extras:'5000',reserve:'10',days:'22',budget:'15000'};
test('Vietnamese decimal input has strict bounded semantics, including unknown blank',()=>{
 for(const x of ['',null,undefined,'-1','NaN','Infinity','1e3','1,000,000','1.2345','<b>2</b>','2 000'])assert.equal(numberValue(x),null);
 assert.equal(numberValue('1,5'),1.5);assert.equal(numberValue(' 2.25 '),2.25);assert.equal(numberValue('0'),0);assert.equal(numberValue('101',100),null);assert.equal(numberValue('1.5',31,true),null);
});
test('monetary entries reject signs, ambiguous separators and pasted labels without rewriting the quote',()=>{
 for(const raw of ['-25000','25.000','25,000','25000đ','1e3','2.5'])assert.equal(moneyValue(raw),null);
 assert.equal(moneyValue('25000'),25000);assert.equal(moneyValue('0'),0);
 assert.equal(tripCost({...trip,price:'-25000'}).ready,false);
 assert.equal(tripCost({...trip,extras:'5.000'}).ready,false);
 assert.equal(repairCost([{name:'Phụ tùng',qty:'1',price:'25.000'}]).ready,false);
});
test('snapshot labels actual official grade, unit and dates; no fake refresh',()=>{
 assert.match(FUEL_SNAPSHOT.url,/^https:\/\/moit.gov.vn\//);assert.equal(FUEL_SNAPSHOT.effectiveAt,'2026-12-17T15:00:00+07:00');assert.equal(FUEL_SNAPSHOT.checkedAt,'23/12/2026');assert.equal(FUEL_SNAPSHOT.period,'17/12/2026');
 assert.deepEqual(FUEL_SNAPSHOT.prices.map(x=>[x.name,x.price,x.change]),[['E5 RON92',17342,-586],['E10 RON95-III',18044,-689],['Điêzen 0,05S',22188,-1617]]);
});
test('price snapshot cannot claim fresh before its date and warns after seven days',()=>{
 assert.equal(snapshotAge('bad'),'unknown');assert.equal(snapshotAge('2026-12-16'),'unknown');assert.equal(snapshotAge('2026-12-18T00:00:00Z'),'dated');assert.equal(snapshotAge('2026-12-24T09:00:00Z'),'stale');assert.equal(snapshotAge('2026-12-24T09:00:00Z','2026-12-24T15:00:00+07:00'),'dated');
});
test('fuel calculation separates expenditure, reserve, month and budget',()=>{
 const t=tripCost(trip);assert.equal(t.ready,true);assert.equal(t.units,.4);assert.equal(t.travel,10000);assert.equal(t.base,15000);assert.equal(t.buffer,1500);assert.equal(t.total,16500);assert.equal(t.monthly,363000);assert.equal(t.shortfall,1500);
});
test('round trip doubles travel, not once-per-trip extras',()=>{
 const t=tripCost({...trip,roundTrip:true});assert.equal(t.km,40);assert.equal(t.travel,20000);assert.equal(t.extras,5000);assert.equal(t.total,27500);
});
test('electric calculation uses kWh input rather than invented consumption',()=>{
 const t=tripCost({...trip,mode:'electric',distance:'100',rate:'15',price:'3000',extras:'',reserve:'',days:'',budget:''});assert.equal(t.travel,45000);assert.equal(t.units,15);assert.equal(t.total,45000);assert.equal(t.monthly,null);assert.equal(t.shortfall,null);
});
test('fare calculation does not depend on unused fuel fields; supports verified zero fare',()=>{
 const t=tripCost({mode:'fare',fare:'7000',roundTrip:true,extras:'10000'});assert.equal(t.travel,14000);assert.equal(t.total,24000);assert.equal(t.units,null);
 assert.equal(tripCost({mode:'fare',fare:'0'}).total,0);assert.equal(tripCost({mode:'fare',fare:''}).ready,false);
});
test('missing or invalid required inputs never create believable totals',()=>{
 for(const patch of [{distance:''},{distance:'0'},{rate:'-2'},{price:''},{price:'0'},{mode:'other'},{extras:'x'},{days:'0'},{days:'32'},{days:'2.5'},{reserve:'101'},{budget:'-1'}])assert.equal(tripCost({...trip,...patch}).ready,false,JSON.stringify(patch));
});
test('monthly and single trip results reject unsafe overflow',()=>{
 assert.equal(tripCost({...trip,distance:'100000',rate:'100',price:'2000000000'}).ready,false);
 assert.equal(tripCost({mode:'fare',fare:'1000000000',days:'31'}).ready,false);
});
const rows=[{name:'Phụ tùng',qty:'2',price:'100000'},{name:'Công',qty:'1',price:'50000'}];
test('repair sums quantities and labor, applies only explicitly entered additional tax',()=>{
 const r=repairCost(rows,'20000','10','8');assert.equal(r.subtotal,250000);assert.equal(r.tax,20000);assert.equal(r.extra,20000);assert.equal(r.base,290000);assert.equal(r.buffer,29000);assert.equal(r.total,319000);
 assert.equal(repairCost(rows).total,250000);
});
test('repair rejects missing lines or quotes, preserves known zero',()=>{
 for(const invalid of [[],[{name:'',qty:'1',price:'1'}],[{name:'X',qty:'0',price:'1'}],[{name:'X',qty:'1.5',price:'1'}],[{name:'X',qty:'1',price:''}],[{name:'X',qty:'1',price:'-1'}]])assert.equal(repairCost(invalid).ready,false);
 assert.equal(repairCost([{name:'Kiểm tra miễn phí',qty:'1',price:'0'}]).total,0);
});
test('repair reserve/tax validation and overflow are independent of market pricing',()=>{
 for(const args of [['-1','',''],['','101',''],['','','101']])assert.equal(repairCost(rows,...args).ready,false);
 assert.equal(repairCost([{name:'X',qty:'100',price:'2000000000'}]).ready,false);
});
test('maintenance is a user milestone, with exact dates and no default manufacturer schedule',()=>{
 assert.deepEqual(maintenanceStatus('1000','2000','2026-10-02','2026-10-02'),{km:1000,dueDate:true,validDate:true});
 assert.equal(maintenanceStatus('2001','2000','','2026-10-02').km,-1);assert.equal(maintenanceStatus('','','2026-02-30','2026-10-02').validDate,false);
 assert.equal(maintenanceStatus('','','2026-10-04','2026-10-02').dueDate,false);assert.equal(maintenanceStatus('','','','').km,null);
});
const apps=[{id:'fuel',title:'Giá xăng',note:'Nhiên liệu'},{id:'incident',title:'Sự cố',note:'Phương tiện'}],guides=[{title:'Xe ngập nước',note:'An toàn',category:'An toàn',paragraphs:['Không cố khởi động lại.']},{title:'Báo giá',note:'Tiền công',category:'Sửa chữa',paragraphs:['Phụ tùng và tiền công.']}];
test('maintenance dates use Vietnam midnight and stable ISO parts regardless of locale date separators',()=>{
 assert.equal(localDateVN('2026-10-01T16:59:59Z'),'2026-10-01');assert.equal(localDateVN('2026-10-01T17:00:00Z'),'2026-10-02');assert.equal(localDateVN('invalid'),'');
 assert.equal(maintenanceStatus('','','2026-10-02',localDateVN('2026-10-02T06:00:00Z')).dueDate,true);
});
test('Spotlight finds Vietnamese without diacritics, searches guide body and handles no results',()=>{
 assert.equal(transportFold('ĐI LẠI'),'di lai');assert.equal(searchTransport(apps,guides,'GIA XANG').apps.length,1);assert.equal(searchTransport(apps,guides,'khoi dong').guides[0].title,'Xe ngập nước');assert.equal(searchTransport(apps,guides,'','Sửa chữa').guides.length,1);assert.equal(searchTransport(apps,guides,'zzzzz').guides.length,0);assert.equal(transportView('wrong',apps),'home');assert.equal(transportView('fuel',apps),'fuel');assert.equal(formatDong(null),'Chưa tính');
});
test('transport owns eight functional mini apps and reuses the existing shell and accessible sheets',()=>{
 const source=readFileSync(new URL('../components/transport-workspace.tsx',import.meta.url),'utf8'),catalog=readFileSync(new URL('../content/transport-catalog.ts',import.meta.url),'utf8'),root=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
 for(const id of ['fuel','trip','repair','incident','garage','transit','prepare','learn']){assert.match(catalog,new RegExp(`id:'${id}'`));assert.match(source,new RegExp(`view==='${id}'`));}
 assert.match(source,/LifeDialog/);assert.match(source,/tripCost\(/);assert.match(source,/repairCost\(rows/);assert.match(source,/onExitGuardChange\(draft/);assert.match(source,/TextExport/);assert.match(source,/tel:112/);assert.match(source,/không phải giá tại cây xăng/);assert.match(source,/const fuel=useLatestFuel\(\)/);
 assert.doesNotMatch(source,/className="(?:iphone-shell|status-bar|dynamic-island)"/);assert.doesNotMatch(source,/localStorage|fetch\(|navigator\.geolocation/);assert.match(root,/transportExitGuard.current\(leave\)/);assert.match(root,/Về tổng quan Đi lại/);
});
test('transport styling supports shared dark tokens, fixed center header, readable text and reduced motion',()=>{
 const css=readFileSync(new URL('../app/transport-os.css',import.meta.url),'utf8');assert.match(css,/data-theme="dark"/);assert.match(css,/grid-template-columns:86px minmax\(0,1fr\) 86px/);assert.match(css,/font-size:1rem/);assert.match(css,/prefers-reduced-motion/);
});

test('Đi lại uses the latest complete Bộ Công Thương reading and keeps the bundled copy otherwise',()=>{
 const live={status:'live',effectiveAt:'2026-12-24T15:00:00+07:00',checkedAt:Date.parse('2026-12-24T09:05:00Z'),url:'https://moit.gov.vn/tin-tuc/ky-24-12.html',prices:[{id:'e5',price:18100},{id:'e10',price:18800},{id:'diesel',price:24500}]};
 const v=liveFuelView(live);
 assert.equal(v.period,'24/12/2026');assert.equal(v.periodTime,'15:00');assert.equal(v.checkedAt,'24/12/2026');assert.equal(v.url,live.url);
 assert.equal(v.live,true);assert.equal(liveFuelView({...live,status:'cached'}).live,false,'bản chưa kiểm tra được kỳ mới phải hiện là tham khảo');
 assert.deepEqual(v.prices.map(p=>[p.name,p.price,p.change]),[['E5 RON92',18100,null],['E10 RON95-III',18800,null],['Điêzen 0,05S',24500,null]]);
 const same=liveFuelView({...live,effectiveAt:FUEL_SNAPSHOT.effectiveAt,prices:FUEL_SNAPSHOT.prices});
 assert.deepEqual(same.prices.map(p=>p.change),FUEL_SNAPSHOT.prices.map(p=>p.change));
 for(const bad of [null,{...live,status:'reference'},{...live,effectiveAt:'2026-10-01T15:00:00+07:00'},{...live,effectiveAt:'x'},{...live,prices:live.prices.slice(0,2)},{...live,prices:[{id:'e5',price:-1},{id:'e10',price:18800},{id:'diesel',price:24500}]}])assert.equal(liveFuelView(bad),null);
 assert.equal(liveFuelView({...live,url:'https://evil.example/x'}).url,FUEL_SNAPSHOT.url);
});
