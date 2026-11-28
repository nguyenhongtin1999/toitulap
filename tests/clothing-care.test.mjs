import test from 'node:test';
import assert from 'node:assert/strict';
import {changeClothingCare,undoClothingCare} from '../lib/clothing-care.mjs';
import {CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {emptyClothing,validClothing} from '../lib/clothing-records.mjs';

test('care changes one garment, preserves the wardrobe and uses the existing record format',()=>{
 const wardrobe={'tee-white':'laundry','shirt-blue':'ready'},before=structuredClone(wardrobe);
 const result=changeClothingCare(wardrobe,'tee-white','laundry','ready',CLOTHING_PIECES);
 assert.equal(result.ok,true);assert.deepEqual(wardrobe,before);assert.notEqual(result.wardrobe,wardrobe);
 assert.deepEqual(result.wardrobe,{'tee-white':'ready','shirt-blue':'ready'});
 assert.deepEqual(result.change,{id:'tee-white',before:'laundry',after:'ready'});
 assert.ok(validClothing({...emptyClothing(),wardrobe:result.wardrobe}));
 for(const status of ['ready','laundry']){const added=changeClothingCare({},'tee-white','unrecorded',status,CLOTHING_PIECES);assert.equal(added.ok,true);assert.ok(validClothing({...emptyClothing(),wardrobe:added.wardrobe}));assert.deepEqual(undoClothingCare(added.wardrobe,added.change,CLOTHING_PIECES).wardrobe,{});}
});

test('care rejects stale, nonexistent, optional empty and invalid changes',()=>{
 const wardrobe={'tee-white':'ready'};
 for(const [id,expected,next,reason] of [['tee-white','laundry','ready','changed'],['missing','unrecorded','ready','missing'],['layer-none','unrecorded','ready','missing'],['tee-white','ready','ready','unchanged'],['tee-white','unknown','ready','invalid'],['tee-white','ready','unrecorded','invalid']])assert.deepEqual(changeClothingCare(wardrobe,id,expected,next,CLOTHING_PIECES),{ok:false,reason});
 assert.deepEqual(wardrobe,{'tee-white':'ready'});
});

test('care undo preserves later changes and cannot resurrect a removed personal garment',()=>{
 const piece={id:'own-shirt',slot:'top',name:'Áo của tôi',hex:'#fff',color:'Trắng',note:''},catalog=[...CLOTHING_PIECES,piece];
 const update=changeClothingCare({[piece.id]:'laundry'},piece.id,'laundry','ready',catalog);
 const current={...update.wardrobe,'tee-white':'ready'};
 const undone=undoClothingCare(current,update.change,catalog);assert.deepEqual(undone.wardrobe,{[piece.id]:'laundry','tee-white':'ready'});assert.equal(current[piece.id],'ready');
 assert.deepEqual(undoClothingCare({...current,[piece.id]:'laundry'},update.change,catalog),{ok:false,reason:'changed'});
 assert.deepEqual(undoClothingCare(current,update.change,CLOTHING_PIECES),{ok:false,reason:'missing'});
 assert.deepEqual(undoClothingCare(current,{...update.change,before:'unknown'},catalog),{ok:false,reason:'invalid'});
 assert.deepEqual(undoClothingCare(current,null,catalog),{ok:false,reason:'missing'});
});
