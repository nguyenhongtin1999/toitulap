import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultModelDecor,normalizeModelDecor,parseModelDecorLibrary,modelDecorKey,modelColours,modelPatterns,modelPatternPreview} from '../lib/profile-model-decor.ts';
import {MINI_FRIDGE_COLOURS,MINI_FRIDGE_DECORATIONS} from '../lib/mini-fridge-appearance.mjs';
import {LAUNDRY_MACHINE_COLOURS,LAUNDRY_MACHINE_DECORATIONS} from '../lib/laundry-machine-appearance.mjs';
import {PACKING_CASE_COLOURS} from '../lib/packing-case-appearance.mjs';

const models=['fridge','washer','kitchen','wardrobe','suitcase'];
test('each exhibition model reuses its source palette and patterns',()=>{
  for(const [id,source]of [['fridge',MINI_FRIDGE_COLOURS],['washer',LAUNDRY_MACHINE_COLOURS],['suitcase',PACKING_CASE_COLOURS]])assert.deepEqual(modelColours(id).map(x=>[x.id,x.hex]),source.map(x=>[x.id,x.hex||x.l]));
  for(const id of models)assert.deepEqual(modelPatterns(id).map(x=>x.id),(id==='fridge'?MINI_FRIDGE_DECORATIONS:LAUNDRY_MACHINE_DECORATIONS).map(x=>x.id));
  assert.equal(modelColours('kitchen').length,4);assert.equal(modelColours('wardrobe').length,8);
  for(const id of models)for(const pattern of modelPatterns(id)){
    const markup=modelPatternPreview(id,defaultModelDecor(id),pattern.id);assert.match(markup,/<svg/);assert.doesNotMatch(markup,/undefined|NaN|https?:\/\/(?!www\.w3\.org)/);
  }
});
test('allowlists are model-specific and legacy backgrounds survive without pedestal or accent',()=>{
  assert.deepEqual(normalizeModelDecor({background:'lilac',base:'tile',accent:'heart',wardrobe:{shirt:'ready'},colour:'rose',decoration:'lily'}),{background:'lilac',colour:'rose',decoration:'lily'});
  assert.deepEqual(normalizeModelDecor({colour:'mint',decoration:'citrus'},'washer'),{background:'original',colour:'mint',decoration:'plain'});
  assert.deepEqual(normalizeModelDecor({colour:'gold',decoration:'flowers'},'kitchen'),{background:'original',colour:'sage',decoration:'flowers'});
  for(const id of models)for(const value of [null,[],false,'bad',{background:'red',colour:'unknown',decoration:'<svg>'}])assert.deepEqual(normalizeModelDecor(value,id),defaultModelDecor(id));
});
test('persistence reads only known models and recovers invalid data',()=>{
  assert.deepEqual(parseModelDecorLibrary('{broken'),{});assert.deepEqual(parseModelDecorLibrary('[]'),{});
  assert.deepEqual(parseModelDecorLibrary(JSON.stringify({washer:{background:'sage',base:'none',accent:'flower'},suitcase:{colour:'silver',decoration:'checks'},other:{background:'lilac'},clothing:{wardrobe:{}}})),{washer:{background:'sage',colour:'mint',decoration:'plain'},suitcase:{background:'original',colour:'silver',decoration:'checks'}});
});
test('guest, member and original mini-app appearance records remain separate',()=>{
  assert.notEqual(modelDecorKey('guest'),modelDecorKey('member-a'));assert.notEqual(modelDecorKey('member-a'),modelDecorKey('member-b'));
  assert.equal(modelDecorKey('member/a'),'ttl-profile-model-decor-v1:member%2Fa');
});
