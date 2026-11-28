import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOTHING_WALLET_GEOMETRY,clothingWalletCardPose,clothingNextPreparation} from '../lib/clothing-departure.mjs';
import {CLOTHING_PREPARE} from '../content/clothing-catalog.ts';
import {emptyClothing,validClothing} from '../lib/clothing-records.mjs';

test('wallet cards retain their selected depth, fit a bounded fan and retract when folded',()=>{
 for(let selected=0;selected<6;selected++)for(let index=0;index<6;index++){
  const spread=clothingWalletCardPose(index,selected,true),closed=clothingWalletCardPose(index,selected,false);
  assert.ok(Math.abs(spread.x)<=18);assert.ok(Math.abs(spread.roll)<=4.5);assert.ok(closed.y>=96);assert.ok(spread.y<=41);
  assert.equal(spread.order===20,index===selected);assert.ok(closed.y>spread.y);assert.ok(spread.z>0);
 }
 for(const value of [NaN,Infinity,-Infinity,1e20,-1e20])for(const open of [false,true])for(const pose of [clothingWalletCardPose(value,0,open),clothingWalletCardPose(0,value,open)])for(const number of Object.values(pose))assert.ok(Number.isFinite(number));
});

test('selected cards remain inserted and a closed flap covers every visible card above the mouth',()=>{
 const geometry=CLOTHING_WALLET_GEOMETRY;
 for(let selected=0;selected<6;selected++){
  const front=clothingWalletCardPose(selected,selected,true),top=geometry.slotTop+geometry.cardTop+front.y,bottom=top+geometry.cardHeight;
  assert.ok(top<geometry.mouth);assert.ok(bottom>=geometry.mouth+20,'At least 20 px of the selected card stays inside the front pocket');assert.ok(bottom<geometry.bottom);
  for(let index=0;index<6;index++){
   const pose=clothingWalletCardPose(index,selected,false),center=geometry.slotTop+geometry.cardTop+pose.y+geometry.cardHeight/2,radians=pose.roll*Math.PI/180;
   const rotatedTop=center-(geometry.cardHeight*Math.abs(Math.cos(radians))+168*Math.abs(Math.sin(radians)))/2;
   assert.ok(rotatedTop>geometry.flapTop,'A closed card cannot peek above the flap');assert.ok(geometry.flapTop+geometry.flapHeight>geometry.mouth);
   if(index!==selected)assert.ok(clothingWalletCardPose(index,selected,true).order<front.order,'The selected paper is always in front');
  }
 }
 assert.ok(geometry.slotTop+geometry.slotHeight<=geometry.bottom,'Hidden card bottoms cannot escape the wallet');
});

test('check-next finds the first actual unchecked label and ignores unknown, duplicate or reordered checks',()=>{
 const items=[...CLOTHING_PREPARE],checked=[items[2],items[0],'a made-up check',items[0]],before=structuredClone({items,checked});
 assert.deepEqual(clothingNextPreparation(items,checked),{index:1,item:items[1]});
 assert.deepEqual(clothingNextPreparation(items,items.slice(0,5)),{index:5,item:items[5]});
 assert.equal(clothingNextPreparation(items,[...items].reverse()),null);assert.equal(clothingNextPreparation([],[]),null);
 assert.deepEqual({items,checked},before);
});

test('preparation state retains the existing record shape and does not change a garment, board or occasion',()=>{
 const state=emptyClothing(),before=structuredClone(state);state.checks.prepare=[...CLOTHING_PREPARE];
 assert.ok(validClothing(state));assert.equal(state.version,1);assert.equal(clothingNextPreparation(CLOTHING_PREPARE,state.checks.prepare),null);
 assert.deepEqual({...state,checks:before.checks},before);
 assert.equal(validClothing({...state,checks:{prepare:[...CLOTHING_PREPARE,'packed by the animation']}}),false);
});
