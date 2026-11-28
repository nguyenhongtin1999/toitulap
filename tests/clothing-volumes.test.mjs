import test from 'node:test';
import assert from 'node:assert/strict';
import {clothingVolumeCursor,clothingVolumeDate} from '../lib/clothing-volumes.mjs';

test('album cursor retains the selected record after a sort and falls back safely after removal',()=>{
 const items=[{id:'first',name:'Tên trùng'},{id:'second',name:'Tên trùng'},{id:'last',name:'Khác'}],before=structuredClone(items);
 assert.deepEqual(clothingVolumeCursor(items,'second'),{id:'second',index:1,count:3});
 assert.deepEqual(clothingVolumeCursor([...items].reverse(),'second'),{id:'second',index:1,count:3});
 assert.deepEqual(clothingVolumeCursor([items[1],items[0]],'second'),{id:'second',index:0,count:2});
 assert.deepEqual(clothingVolumeCursor([items[0],items[2]],'second'),{id:'first',index:0,count:2});
 assert.deepEqual(items,before);
});

test('page turns wrap over actual available records, including a single page or an empty filter',()=>{
 const items=Array.from({length:40},(_,index)=>({id:'board-'+index}));
 assert.equal(clothingVolumeCursor(items,'board-39',1).id,'board-0');
 assert.equal(clothingVolumeCursor(items,'board-0',-1).id,'board-39');
 assert.equal(clothingVolumeCursor(items,'board-10',800).id,'board-11');
 assert.equal(clothingVolumeCursor(items,'board-10',NaN).id,'board-10');
 assert.deepEqual(clothingVolumeCursor([items[0]],'board-0',1),{id:'board-0',index:0,count:1});
 assert.deepEqual(clothingVolumeCursor([],'missing',-1),{id:'',index:-1,count:0});
});

test('volume dates show only an explicit saved date and never infer a plan for an undated outfit',()=>{
 assert.equal(clothingVolumeDate('2026-10-19'),'19/10/2026');
 assert.equal(clothingVolumeDate(''),'Chưa chọn ngày');
 assert.equal(clothingVolumeDate(undefined),'Chưa chọn ngày');
});
