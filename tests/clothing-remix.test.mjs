import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOTHING_PIECES,CLOTHING_LOOKS} from '../content/clothing-catalog.ts';
import {clothingReady} from '../lib/clothing-os.mjs';
import {emptyClothing,validClothing} from '../lib/clothing-records.mjs';
import {remixClothingPiece,undoClothingRemix,setClothingBoardDay,sameClothingSelection} from '../lib/clothing-remix.mjs';

test('one-piece remix changes exactly the requested slot and keeps a complete declared outfit',()=>{
 for(const look of CLOTHING_LOOKS)for(const slot of ['shoes','bag','layer'])for(const random of [0,.25,.999,1,NaN,Infinity]){
  const before=structuredClone(look.selection),result=remixClothingPiece(before,slot,CLOTHING_PIECES,{random:()=>random});
  assert.equal(result.ok,true);assert.equal(result.piece.slot,slot);assert.notEqual(result.selection[slot],before[slot]);
  assert.equal(Object.keys(before).filter(key=>before[key]!==result.selection[key]).length,1);assert.ok(clothingReady(result.selection,CLOTHING_PIECES));assert.deepEqual(before,look.selection);
 }
});
test('remix does not unlock a held piece, change unsupported slots, or repair invalid input silently',()=>{
 const selection=CLOTHING_LOOKS[0].selection;
 for(const slot of ['shoes','bag','layer']){const result=remixClothingPiece(selection,slot,CLOTHING_PIECES,{locked:[slot]});assert.equal(result.ok,false);assert.equal(result.reason,'locked');assert.deepEqual(result.selection,selection);}
 assert.equal(remixClothingPiece(selection,'top',CLOTHING_PIECES).reason,'unsupported');
 assert.equal(remixClothingPiece({...selection,shoes:'unknown'},'bag',CLOTHING_PIECES).reason,'incomplete');
});
test('wardrobe restriction applies to the replacement without treating laundry or unrecorded items as owned',()=>{
 const selection=CLOTHING_LOOKS[0].selection,wardrobe={'loafer-black':'ready','sneaker-black':'laundry'};
 for(const random of [0,.999,1]){const result=remixClothingPiece(selection,'shoes',CLOTHING_PIECES,{onlyOwned:true,wardrobe,random:()=>random});assert.equal(result.ok,true);assert.equal(result.selection.shoes,'loafer-black');}
 const none=remixClothingPiece(selection,'shoes',CLOTHING_PIECES,{onlyOwned:true,wardrobe:{}});assert.equal(none.reason,'no-alternative');assert.deepEqual(none.selection,selection);
 const bag=remixClothingPiece(selection,'bag',CLOTHING_PIECES,{onlyOwned:true,wardrobe:{}});assert.equal(bag.selection.bag,'bag-none');
 assert.deepEqual(wardrobe,{'loafer-black':'ready','sneaker-black':'laundry'});
});
test('personal garments are valid replacements and remix snapshots retain v188-compatible records',()=>{
 const state=emptyClothing(),piece={id:'own-my-shoes',slot:'shoes',name:'Giày của mình',color:'Trắng',hex:'#fafafa',note:'Đồ của mình'};
 state.personal=[piece];state.wardrobe[piece.id]='ready';
 const result=remixClothingPiece(state.selection,'shoes',[...CLOTHING_PIECES,piece],{onlyOwned:true,wardrobe:state.wardrobe});
 const next={...state,selection:result.selection,mixEntered:true};assert.equal(result.selection.shoes,piece.id);assert.ok(validClothing(next));assert.ok(validClothing(state));
 assert.notEqual(state.selection.shoes,piece.id);
});
test('undo preserves later edits and refuses to restore a removed personal garment',()=>{
 const before={...CLOTHING_LOOKS[0].selection},after=remixClothingPiece(before,'bag',CLOTHING_PIECES,{random:()=>0}).selection;
 const change={before,after},restored=undoClothingRemix(after,change,CLOTHING_PIECES);assert.equal(restored.ok,true);assert.deepEqual(restored.selection,before);assert.notEqual(restored.selection,before);
 const later={...after,top:'shirt-blue'};assert.equal(undoClothingRemix(later,change,CLOTHING_PIECES).reason,'changed');assert.equal(undoClothingRemix(after,{before:{...before,shoes:'own-removed'},after},CLOTHING_PIECES).reason,'unavailable');
 assert.equal(sameClothingSelection(after,later),false);assert.equal(sameClothingSelection(null,after),false);
});
test('choosing a wearing date modifies only that board and does not create events or reminders',()=>{
 const state=emptyClothing();state.boards=[{id:'first',name:'Bộ A',note:'Ghi chú',occasion:'Đi học',selection:{...CLOTHING_LOOKS[0].selection},day:''},{id:'second',name:'Bộ B',note:'Giữ nguyên',occasion:'Đi làm',selection:{...CLOTHING_LOOKS[1].selection},day:'2026-10-20'}];
 const before=structuredClone(state),result=setClothingBoardDay(state.boards,'first','','2026-10-19');assert.equal(result.ok,true);assert.equal(result.boards[0].day,'2026-10-19');assert.equal(result.boards[1],state.boards[1]);assert.ok(validClothing({...state,boards:result.boards}));assert.deepEqual(state,before);
 assert.deepEqual(Object.keys(result.boards[0]).sort(),Object.keys(state.boards[0]).sort());
 const cleared=setClothingBoardDay(result.boards,'first','2026-10-19','');assert.equal(cleared.ok,true);assert.equal(cleared.boards[0].day,'');
});
test('wearing date rejects invalid dates, missing boards and a changed baseline instead of overwriting',()=>{
 const board={id:'one',name:'Bộ A',note:'',occasion:'Đi học',selection:CLOTHING_LOOKS[0].selection,day:'2026-10-19'};
 for(const day of ['2026-02-29','2026-02-31','19/10/2026','garbage',null])assert.equal(setClothingBoardDay([board],'one',board.day,day).reason,'invalid');
 assert.equal(setClothingBoardDay([board],'missing','','2026-10-20').reason,'missing');assert.equal(setClothingBoardDay([board],'one','','2026-10-20').reason,'changed');
 assert.equal(setClothingBoardDay([board],'one',board.day,'2024-02-29').ok,true);
});
