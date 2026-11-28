import test from 'node:test';
import assert from 'node:assert/strict';
import {buyingShoppingDraft} from '../lib/buying-handoff.ts';
import {BUYING_DISHES} from '../content/today-buying.ts';
import {rhythmGuide} from '../content/today-rhythm.ts';

const launch=(dishId,owner='guest',nonce=1)=>({dishId,owner,nonce});
test('every named buying suggestion opens an exact, editable shopping draft without saving or marking a meal',()=>{
 for(const dish of BUYING_DISHES){
  const guide=rhythmGuide('rhythm-guide:buy-'+dish.id);assert.ok(guide);assert.equal(guide.action.kind,'shopping-pick');
  const items=Object.freeze([]),draft=buyingShoppingDraft(launch(guide.action.recordId),'guest',items,()=>dish.id);
  assert.equal(draft.title,dish.title);assert.equal(draft.quantity,1);assert.equal(draft.price,'');assert.equal(draft.bought,false);assert.match(draft.source,/Hôm nay/);assert.equal(items.length,0);
 }
});
test('an existing unbought dish is edited as a copy, retaining private quantity, price, shop and source',()=>{
 const item=Object.freeze({id:'mine',title:'bánh mì trứng',quantity:2,unit:'ổ',price:'20000',shop:'Quán riêng',need:'soon',bought:false,source:'Tự ghi'}),items=Object.freeze([item]);
 const draft=buyingShoppingDraft(launch('banh-mi-trung','a'),'a',items,()=>{throw Error('No new ID expected');});
 assert.deepEqual(draft,item);assert.notEqual(draft,item);draft.quantity=3;assert.equal(item.quantity,2);
});
test('bought or deleted dishes do not get silently revived, while unknown and other-owner launches do not open a draft',()=>{
 const items=[{id:'bought',title:'Bánh mì trứng',quantity:1,unit:'ổ',price:'',need:'now',bought:true},{id:'deleted',title:'Bánh mì trứng',quantity:1,unit:'ổ',price:'',need:'now',bought:false,deletedAt:100}];
 const before=JSON.stringify(items);const draft=buyingShoppingDraft(launch('banh-mi-trung'),'guest',items,()=> 'new');assert.equal(draft.id,'new');assert.equal(JSON.stringify(items),before);
 for(const value of [null,launch('unknown'),launch('banh-mi-trung','other'),launch('banh-mi-trung','guest',0),launch('banh-mi-trung','guest',NaN)])assert.equal(buyingShoppingDraft(value,'guest',items,()=>{throw Error('No ID expected');}),null);
});
