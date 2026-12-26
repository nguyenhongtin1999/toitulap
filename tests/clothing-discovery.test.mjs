import test from 'node:test';
import assert from 'node:assert/strict';
import {toggleClothingCompare,compareClothingLooks,findClothingRewear,filterClothingBoards,holdClothingPiece} from '../lib/clothing-discovery.mjs';
import {CLOTHING_LOOKS as looks,CLOTHING_PIECES as catalog} from '../content/clothing-catalog.ts';
import {emptyClothing,validClothing} from '../lib/clothing-records.mjs';
import {clothingReady,effectiveClothing} from '../lib/clothing-os.mjs';

test('comparison selection toggles two known references and rejects a third without losing the pair',()=>{
 const ids=[looks[0].id],before=[...ids];
 assert.deepEqual(toggleClothingCompare(ids,looks[1].id,looks),{ok:true,ids:[looks[0].id,looks[1].id]});assert.deepEqual(ids,before);
 assert.deepEqual(toggleClothingCompare([looks[0].id,looks[1].id],looks[2].id,looks),{ok:false,reason:'full',ids:[looks[0].id,looks[1].id]});
 assert.deepEqual(toggleClothingCompare(ids,looks[0].id,looks),{ok:true,ids:[]});
 assert.deepEqual(toggleClothingCompare(ids,'unknown',looks),{ok:false,reason:'missing',ids});
});

test('side by side uses actual worn parts, shared garments and user-recorded readiness',()=>{
 const wardrobe={'tee-white':'ready','denim-indigo':'laundry'},before=structuredClone(wardrobe);
 const result=compareClothingLooks([looks[2],looks[7]],catalog,wardrobe);
 assert.deepEqual(result.common.map(piece=>piece.id),['tee-white']);assert.equal(result.entries[0].ready.length,1);assert.equal(result.entries[0].laundry.length,1);assert.equal(result.entries[0].unrecorded.length,3);
 assert.deepEqual(wardrobe,before);assert.equal(compareClothingLooks([looks[0]],catalog),null);assert.equal(compareClothingLooks([looks[0],looks[0]],catalog),null);
 const dresses=compareClothingLooks([looks[5],looks[6]],catalog);assert.equal(dresses.common.length,0);assert.ok(dresses.entries.every(entry=>entry.pieces.length===3&&!entry.pieces.some(piece=>piece.slot==='bottom')));
});

test('rewear finds the same declared piece in references and personal boards without matching colors or guessing photos',()=>{
 const own={id:'own-shirt',slot:'top',name:'Áo riêng',hex:'#fafafa',color:'Trắng',note:''},pieces=[...catalog,own];
 const boards=[{id:'mine',name:'Mặc lại áo mình',occasion:'Đi chơi',note:'',day:'',selection:{...looks[0].selection,top:own.id}},{id:'reference',name:'Bộ mẫu',occasion:'Đi chơi',note:'',day:'',selection:looks[2].selection}],before=structuredClone(boards);
 const result=findClothingRewear(own.id,looks,boards,pieces);assert.equal(result.piece.id,own.id);assert.equal(result.looks.length,0);assert.deepEqual(result.boards.map(board=>board.id),['mine']);
 assert.deepEqual(findClothingRewear('tee-white',looks,boards,pieces).looks.map(look=>look.id),looks.filter(look=>look.selection.top==='tee-white').map(look=>look.id));assert.deepEqual(findClothingRewear('tee-white',looks.slice(0,8),boards,pieces).looks.map(look=>look.id),['denim','utility']);assert.deepEqual(boards,before);
 assert.deepEqual(findClothingRewear('layer-none',looks,boards,pieces),{piece:null,looks:[],boards:[]});assert.deepEqual(findClothingRewear('missing',looks,boards,pieces),{piece:null,looks:[],boards:[]});
});

test('album searches Vietnamese names, notes and explicit dates and sorts a copy with undated boards last',()=>{
 const boards=[{id:'z',name:'Đi làm',occasion:'Đi làm',note:'Mang lớp mỏng',day:''},{id:'b',name:'Cà phê cuối tuần',occasion:'Đi chơi',note:'Ngoài trời',day:'2026-10-20'},{id:'a',name:'Buổi hẹn',occasion:'Hẹn gặp',note:'Mở quán quen',day:'2026-10-19'}],before=structuredClone(boards);
 assert.deepEqual(filterClothingBoards(boards,{query:'ca phe ngoai'}).map(board=>board.id),['b']);
 for(const query of ['2026-10-19','19/10/2026','mo quan'])assert.deepEqual(filterClothingBoards(boards,{query}).map(board=>board.id),['a']);
 assert.equal(filterClothingBoards(boards,{occasion:'Đi làm',query:'ca phe'}).length,0);
 assert.deepEqual(filterClothingBoards(boards,{sort:'planned'}).map(board=>board.id),['a','b','z']);assert.deepEqual(filterClothingBoards(boards,{sort:'name'}).map(board=>board.id),['a','b','z']);
 assert.deepEqual(filterClothingBoards(boards).map(board=>board.id),['z','b','a']);assert.deepEqual(boards,before);
});

test('holding any actual catalog piece makes a complete valid outfit and retains the requested piece',()=>{
 for(const look of looks)for(const piece of catalog.filter(piece=>piece.kind!=='none')){
  const before=structuredClone(look.selection),result=holdClothingPiece(look.selection,[],piece.id,catalog);
  assert.equal(result.ok,true,look.id+' '+piece.id);assert.ok(clothingReady(result.selection,catalog));assert.ok(effectiveClothing(result.selection,catalog).some(part=>part.id===piece.id));assert.ok(result.locked.includes(piece.slot));assert.deepEqual(look.selection,before);
  assert.ok(validClothing({...emptyClothing(),selection:result.selection,locked:result.locked}));
 }
});

test('rewear honors other locks and readiness, and does not invent an owned counterpart when replacing a dress',()=>{
 const dress=looks[5].selection,locked=['top'];
 assert.deepEqual(holdClothingPiece(dress,locked,'trouser-navy',catalog),{ok:false,reason:'locked-pair'});assert.deepEqual(locked,['top']);
 assert.deepEqual(holdClothingPiece(dress,[],'trouser-navy',catalog,{onlyOwned:true,wardrobe:{'trouser-navy':'ready'}}),{ok:false,reason:'missing-pair'});
 assert.deepEqual(holdClothingPiece(looks[0].selection,[],'tee-white',catalog,{onlyOwned:true,wardrobe:{'tee-white':'laundry'}}),{ok:false,reason:'unavailable'});
 const result=holdClothingPiece(dress,['bag'],'trouser-navy',catalog,{onlyOwned:true,wardrobe:{'trouser-navy':'ready','shirt-blue':'ready'}});assert.equal(result.selection.top,'shirt-blue');assert.equal(result.selection.bottom,'trouser-navy');assert.deepEqual(result.locked,['bag','bottom']);assert.equal(result.adjusted,true);
 const toDress=holdClothingPiece(looks[0].selection,['bottom','bag'],'dress-blue',catalog);assert.equal(toDress.selection.bottom,'bottom-none');assert.deepEqual(toDress.locked,['bag','top']);
 for(const id of ['missing','layer-none'])assert.deepEqual(holdClothingPiece(dress,[],id,catalog),{ok:false,reason:'missing'});
});
