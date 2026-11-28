import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {CLOTHING_PIECES as pieces,CLOTHING_LOOKS as looks,CLOTHING_GUIDES as guides,CLOTHING_APPS as apps,CLOTHING_SLOTS as slots} from '../content/clothing-catalog.ts';
import {shuffleClothing,effectiveClothing,clothingReady,capsuleCombinations,clothingMixText,searchClothing} from '../lib/clothing-os.mjs';
test('shuffle preserves locked choices and its inputs while producing complete outfits',()=>{
 for(const look of looks)for(const r of [0,.2,.65,.999,1]){
  const before={...look.selection},locked=['shoes','bag'];
  const next=shuffleClothing(before,locked,pieces,()=>r);
  assert.deepEqual(before,look.selection);assert.equal(next.shoes,before.shoes);assert.equal(next.bag,before.bag);assert.ok(clothingReady(next,pieces));
  const top=pieces.find(p=>p.id===next.top);assert.equal(next.bottom==='bottom-none',top.kind==='dress');
 }
 assert.deepEqual(shuffleClothing(looks[0].selection,slots.map(s=>s.id),pieces),looks[0].selection);
});
test('a locked separate bottom cannot be erased by selecting a random dress',()=>{
 for(const r of [0,.6,.999]){const next=shuffleClothing(looks[0].selection,['bottom'],pieces,()=>r);assert.equal(next.bottom,looks[0].selection.bottom);assert.notEqual(pieces.find(p=>p.id===next.top).kind,'dress');}
 const next=shuffleClothing(looks.find(l=>l.id==='soft').selection,['bottom'],pieces,()=>0);assert.equal(pieces.find(p=>p.id===next.top).kind,'dress');assert.equal(next.bottom,'bottom-none');
});
test('a full-body dress exports only worn parts and does not double-count a separate bottom',()=>{
 const dress=looks.find(l=>l.id==='soft').selection,entered={...dress,bottom:'trouser-navy'};
 assert.equal(effectiveClothing(entered,pieces).length,3);assert.ok(!clothingMixText(entered,pieces).includes('Quần suông xanh navy'));
 assert.ok(!effectiveClothing(looks[0].selection,pieces).some(p=>p.kind==='none'));
});
test('combinations count declared distinct basic pieces, without ownership or accessory inference',()=>{
 assert.equal(capsuleCombinations([],pieces).total,0);
 const ids=['tee-white','tee-white','dress-blue','trouser-navy','trouser-cream','sneaker-white','sneaker-black','bag-silver','layer-none','unknown'];
 assert.deepEqual(capsuleCombinations(ids,pieces),{tops:1,dresses:1,bottoms:2,shoes:2,total:6});
});
test('accentless search reaches relevant outfits and guide steps with all terms required',()=>{
 assert.ok(searchClothing('di lam xanh',looks,guides,apps).some(r=>r.kind==='look'&&r.id==='office'));
 assert.ok(searchClothing('phoi phang',looks,guides,apps).some(r=>r.kind==='guide'&&r.id==='knit'));
 assert.equal(searchClothing('khongcoketqua',looks,guides,apps).length,0);
});
test('export keeps full allowed text and reports incomplete invalid selections honestly',()=>{
 const name='Đ'.repeat(60),note='X'.repeat(500),text=clothingMixText(looks[0].selection,pieces,name,note,'Đi làm');
 assert.ok(text.includes(name));assert.ok(text.includes(note));assert.match(text,/Đi làm/);
 const invalid={...looks[0].selection,shoes:'tee-white'};assert.equal(clothingReady(invalid,pieces),false);assert.match(clothingMixText(invalid,pieces),/Chưa chọn đủ/);
});
test('every advertised preset and contextual shortcut resolves to usable catalog content',()=>{
 for(const l of looks){assert.ok(clothingReady(l.selection,pieces),l.id);assert.ok(existsSync(new URL('../public'+l.image,import.meta.url)),l.id);if(l.editorialImage)assert.ok(existsSync(new URL('../public'+l.editorialImage,import.meta.url)),l.id+' editorial cover');}
 for(const g of guides)assert.ok(apps.some(a=>a.id===g.target),g.id);
 assert.equal(new Set(pieces.map(p=>p.id)).size,pieces.length);
});
