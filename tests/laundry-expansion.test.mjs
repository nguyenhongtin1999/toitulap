import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {build} from 'esbuild';
import {LAUNDRY_RECEIPTS_KEY,emptyLaundryReceipts,validLaundryDate,validLaundryReceipts,restoreLaundryReceipts,addLaundryReceipt,reviewLaundryReceipt,removeLaundryReceipt,laundryReceiptDifference,laundryReceiptText,laundryMissingMessage} from '../lib/laundry-records.mjs';
import {normalizeRecords,ACCOUNT_KEYS} from '../lib/account-data.mjs';
const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('laundry-extra-logic-',runtime));
await build({stdin:{contents:"export * from './lib/laundry-extras.ts';export * from './content/laundry-care.ts';export * from './content/laundry-catalog.ts';",resolveDir:new URL('../',import.meta.url).pathname},outfile:dir+'/logic.mjs',bundle:true,platform:'node',format:'esm',logLevel:'warning'});
const m=await import(dir+'/logic.mjs');test.after(()=>rm(dir,{recursive:true,force:true}));
const a={fabric:'daily',color:'white',label:'machine'};

test('pair checker blocks unknown labels, new colors and incompatible washing methods',()=>{
 assert.equal(m.checkLaundryPair(a,a,false).blocked,true);
 assert.equal(m.checkLaundryPair(a,a,true).blocked,false);
 for(const label of ['unknown','no-water','hand'])for(const side of ['a','b']){
  const args=side==='a'?[{...a,label},a]:[a,{...a,label}];assert.equal(m.checkLaundryPair(...args,true).blocked,true);
 }
 for(const color of ['light','dark','new'])assert.equal(m.checkLaundryPair(a,{...a,color},true).blocked,true);
 const fresh={...a,color:'new'};assert.equal(m.checkLaundryPair(fresh,fresh,true).blocked,true);
 const hand={...a,label:'hand'};assert.match(m.checkLaundryPair(hand,hand,true).title,/giặt tay/);
 for(const key of ['fabric','color','label'])for(const value of ['',undefined,null,'other'])assert.equal(m.checkLaundryPair({...a,[key]:value},a,true),null);
});
test('fabric mixing decisions are symmetric and keep lint, heavy fabrics and delicate care separate',()=>{
 for(const [fabric1] of m.MIX_FABRICS)for(const [fabric2] of m.MIX_FABRICS){
  const first=m.checkLaundryPair({...a,fabric:fabric1},{...a,fabric:fabric2},true),reverse=m.checkLaundryPair({...a,fabric:fabric2},{...a,fabric:fabric1},true);
  assert.equal(first.blocked,reverse.blocked);assert.equal(first.blocked,fabric1!==fabric2);
  assert.ok(first.sources.every(id=>m.LAUNDRY_SOURCES[id]));
 }
});
const dose={dose:'40',cap:'30',volume:'3000',price:'120000'};
test('dose calculator converts the entered label dose without inventing a dose or a cap size',()=>{
 const r=m.laundryDose(dose);assert.equal(r.status,'ready');assert.equal(r.fullCaps,1);assert.equal(r.remainderMl,10);assert.equal(r.loads,75);assert.equal(r.cost,1600);
 const decimal=m.laundryDose({...dose,dose:'25,5',cap:'15'});assert.equal(decimal.fullCaps,1);assert.equal(decimal.remainderMl,10.5);assert.equal(decimal.doseMl,25.5);
 const noCap=m.laundryDose({...dose,cap:''});assert.equal(noCap.capMl,null);assert.equal(noCap.fullCaps,null);assert.equal(noCap.doseMl,40);
 assert.equal(m.laundryDose({...dose,dose:'60'}).fullCaps,2);
 assert.equal(m.laundryDose({...dose,dose:'10',cap:'100'}).remainderMl,10);
});
test('unknown price differs from zero and bottle volume is never inferred from kg',()=>{
 assert.equal(m.laundryDose({...dose,price:''}).cost,null);
 assert.equal(m.laundryDose({...dose,price:'0'}).cost,0);
 assert.equal(m.laundryDose({...dose,volume:''}).cost,null);
 assert.equal(m.laundryDose({...dose,volume:'20'}).loads,0);
 for(const key of ['dose','cap','volume','price'])for(const value of ['-1','1e2','NaN','abc','3 kg','1.2.3'])assert.equal(m.laundryDose({...dose,[key]:value}).status,'invalid');
 for(const key of ['dose','cap','volume'])for(const value of ['0','0.0','1.23','1000000'])assert.equal(m.laundryDose({...dose,[key]:value}).status,'invalid');
 assert.equal(m.laundryDose({...dose,price:'20.000'}).status,'invalid');
 assert.equal(m.laundryDose({...dose,dose:'0.1',cap:'0.1',volume:'0.3'}).loads,3);
});
test('eight care routes offer specific next tools and primary sources',()=>{
 assert.equal(m.LAUNDRY_CARE_GUIDES.length,8);assert.equal(new Set(m.LAUNDRY_CARE_GUIDES.map(g=>g.id)).size,8);
 for(const guide of m.LAUNDRY_CARE_GUIDES){assert.equal(guide.steps.length,3);assert.ok(guide.avoid.length>20);assert.ok(m.LAUNDRY_TOOLS.some(t=>t.id===guide.next));assert.ok(guide.sources.every(id=>m.LAUNDRY_SOURCES[id]));}
 assert.match(m.LAUNDRY_CARE_GUIDES.find(g=>g.id==='sport').avoid,/nước xả/);
 assert.match(m.LAUNDRY_CARE_GUIDES.find(g=>g.id==='silk').steps.join(' '),/không đoán/);
});
const at='2026-10-17T11:00:00.000Z',id='laundry-receipt-001',draft={shop:'Tiệm ở trọ',pickupDate:'2026-10-20',note:'1 áo trắng cần giặt riêng',estimatedTotal:70000,items:[{id:'shirts',count:2},{id:'bottoms',count:1}]};
const create=()=>addLaundryReceipt(emptyLaundryReceipts(),draft,id,at);
test('receipts preserve sent counts, estimate and notes through account export/import',()=>{
 const book=create();assert.ok(validLaundryReceipts(book));assert.ok(ACCOUNT_KEYS.has(LAUNDRY_RECEIPTS_KEY));
 const receipt=book.receipts[0];assert.deepEqual(receipt.received,{shirts:0,bottoms:0});assert.equal(receipt.status,'waiting');assert.equal(receipt.qualityChecked,false);
 const normalized=normalizeRecords({[LAUNDRY_RECEIPTS_KEY]:JSON.stringify(book)});assert.deepEqual(restoreLaundryReceipts(normalized[LAUNDRY_RECEIPTS_KEY]),book);
 assert.match(laundryReceiptText(receipt),/Đã gửi: 3 món/);assert.match(laundryReceiptText(receipt),/70\.000/);assert.match(laundryReceiptText(receipt),/Chưa xác nhận/);
 assert.equal(book.receipts[0].note,draft.note);assert.equal(book.receipts[0].pickupDate,draft.pickupDate);
});
test('receiving some items cannot close a receipt, including equal totals with swapped categories',()=>{
 const book=create();const partial=reviewLaundryReceipt(book,id,{shirts:1,bottoms:1},true,'Còn 1 áo',false);assert.ok(partial);assert.equal(partial.receipts[0].status,'waiting');assert.equal(laundryReceiptDifference(partial.receipts[0]).missing,1);
 assert.equal(reviewLaundryReceipt(book,id,{shirts:1,bottoms:1},true,'',true),null);
 const swapped=reviewLaundryReceipt(book,id,{shirts:1,bottoms:2},true,'',false);const d=laundryReceiptDifference(swapped.receipts[0]);assert.equal(d.total,d.received);assert.equal(d.missing,1);assert.equal(d.extra,1);assert.equal(d.matched,false);
 assert.equal(reviewLaundryReceipt(book,id,{shirts:1,bottoms:2},true,'',true),null);
 const msg=laundryMissingMessage(swapped.receipts[0]);assert.match(msg,/áo các loại: gửi 2, nhận 1/);assert.match(msg,/quần \/ váy: gửi 1, nhận 2/);assert.match(msg,/Nhờ tiệm kiểm tra/);
 assert.equal(book.receipts[0].received.shirts,0,'Operations do not mutate the sent snapshot');
});
test('completion requires exact counts and an explicit quality check, never just saving counts',()=>{
 const book=create();assert.equal(reviewLaundryReceipt(book,id,{shirts:2,bottoms:1},false,'',true),null);
 const saved=reviewLaundryReceipt(book,id,{shirts:2,bottoms:1},true,'',false);assert.equal(saved.receipts[0].status,'waiting');
 const done=reviewLaundryReceipt(saved,id,{shirts:2,bottoms:1},true,'',true);assert.equal(done.receipts[0].status,'done');assert.ok(validLaundryReceipts(done));
 assert.equal(reviewLaundryReceipt(done,id,{shirts:1,bottoms:1},false,'',false),null);
 assert.match(laundryReceiptText(done.receipts[0]),/Đã xác nhận nhận đủ/);
 assert.equal(removeLaundryReceipt(done,id).receipts.length,0);
});
test('malformed, oversized, duplicate and falsely completed receipts are rejected during import',()=>{
 for(const patch of [{shop:'x'.repeat(81)},{note:'x'.repeat(601)},{createdAt:'bad'},{pickupDate:'2026-02-30'},{estimatedTotal:-1},{estimatedTotal:NaN},{status:'done'},{qualityChecked:'true'},{items:[]},{items:[{id:'other',count:100}]},{received:{shirts:2,bottoms:1,other:1}},{injected:'data'}]){
  const book=create();Object.assign(book.receipts[0],patch);assert.equal(validLaundryReceipts(book),false,JSON.stringify(patch));if(Number.isNaN(patch.estimatedTotal))continue;assert.deepEqual(normalizeRecords({[LAUNDRY_RECEIPTS_KEY]:JSON.stringify(book)}),{});
 }
 const duplicate=create();duplicate.receipts.push(structuredClone(duplicate.receipts[0]));assert.equal(validLaundryReceipts(duplicate),false);
 assert.deepEqual(restoreLaundryReceipts('{broken'),emptyLaundryReceipts());
 assert.equal(addLaundryReceipt(create(),draft,id,at),null);assert.equal(addLaundryReceipt(emptyLaundryReceipts(),null,id,at),null);
 for(const received of [{shirts:'2',bottoms:1},{shirts:2},{shirts:100,bottoms:1},{shirts:NaN,bottoms:1},{shirts:2.1,bottoms:1}])assert.equal(reviewLaundryReceipt(create(),id,received,true,'',false),null);
});
test('calendar dates are validated without a timezone shift; twenty receipts never silently evict an old one',()=>{
 for(const value of ['', '2026-10-17','2028-02-29'])assert.equal(validLaundryDate(value),true);
 for(const value of [undefined,null,'17/10/2026','2026-02-29','2026-13-01','2026-04-31'])assert.equal(validLaundryDate(value),false);
 let book=emptyLaundryReceipts();for(let i=0;i<20;i++)book=addLaundryReceipt(book,draft,`receipt-${String(i).padStart(8,'0')}`,at);
 assert.ok(validLaundryReceipts(book));assert.equal(book.receipts.length,20);assert.equal(addLaundryReceipt(book,draft,'another-receipt',at),null);
});
