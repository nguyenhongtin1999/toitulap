import test from 'node:test';
import assert from 'node:assert/strict';
import {createAppNavigation,openAppNavigation} from '../lib/app-navigation.ts';
import {wardrobeReturnNavigation} from '../lib/wardrobe-navigation.ts';
const source=(owner='guest')=>({app:'clothing',homePage:0,view:'care',scrollTop:738,clothing:{owner,view:'care',slot:'layer',filter:'Sẵn sàng',query:'áo',panel:null,care:{target:{kind:'garment',id:'shirt-blue'},form:null,query:'xanh',filter:'ready',location:'drawer-one',contextPiece:'',contextLocation:'new',scrollTop:218},storage:null}});
const linked=()=>openAppNavigation({...createAppNavigation('guest'),current:source()},source(),{app:'laundry',homePage:0,view:'home',scrollTop:0});
test('explicit garment return consumes the existing route and retains filters, source panel and scroll',()=>{
 const state=linked(),before=JSON.stringify(state),next=wardrobeReturnNavigation(state,{kind:'garment',id:'shirt-blue'});
 assert.deepEqual(next.current,{...source(),entryView:undefined});assert.equal(next.history.length,0);assert.equal(JSON.stringify(state),before);
});
test('a changed owner, unrelated source or different garment cannot reuse another return context',()=>{
 const state=linked();assert.equal(wardrobeReturnNavigation({...state,owner:'other'},{kind:'garment',id:'shirt-blue'}),null);
 assert.equal(wardrobeReturnNavigation(state,{kind:'garment',id:'tee-cream'}),null);
 assert.equal(wardrobeReturnNavigation({...state,current:{...state.current,app:'homecare'}},{kind:'garment',id:'shirt-blue'}),null);
 assert.equal(wardrobeReturnNavigation({...state,history:[{...source(),app:'tasks'}]},{kind:'garment',id:'shirt-blue'}),null);
});
test('context matching keeps label and draft references while intentional new destinations remain distinct',()=>{
 const state=linked(),route=state.history[0];route.clothing.care={...route.clothing.care,target:{kind:'guide',id:'wardrobe-shirt-parts'},contextPiece:'shirt-blue',form:{kind:'session',id:'session-one',pieceId:'shirt-blue'}};
 assert.equal(wardrobeReturnNavigation(state,{kind:'garment',id:'shirt-blue'}).current.clothing.care.form.id,'session-one');
 assert.equal(wardrobeReturnNavigation(state,{kind:'putaway',id:'shirt-blue'}),null);
});
