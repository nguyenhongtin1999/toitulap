import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeRecord,recordLabels} from '../lib/merge-records.mjs';
import {recoverPending} from '../lib/pending-records.mjs';
import {emptyChecklists,CHECKLIST_KEY} from '../lib/checklists.mjs';

const TASKS='ttl-os-quick-captures',task=(id,text=id,extra={})=>({id,text,createdAt:'2026-12-28',...extra}),raw=value=>JSON.stringify(value);
const merged=(key,b,l,r,prefer)=>{const result=mergeRecord(key,b===null?null:raw(b),l===null?null:raw(l),r===null?null:raw(r),prefer);return {...result,value:result.value===null?null:JSON.parse(result.value)};};

test('hai máy thêm việc khác nhau: giữ đủ, không nhân đôi, không hỏi',()=>{
 const base=[task('a')],result=merged(TASKS,base,[task('a'),task('may1')],[task('a'),task('may2')]);
 assert.equal(result.conflict,false);assert.deepEqual(result.value.map(t=>t.id),['a','may2','may1']);
 // Gộp lại lần nữa với chính kết quả thì không đổi gì.
 assert.deepEqual(merged(TASKS,base,result.value,result.value).value,result.value);
 assert.deepEqual(merged(TASKS,base,[task('moi'),task('a')],[task('a'),task('may2')]).value.map(t=>t.id),['moi','a','may2']);
});
test('sửa hai trường khác nhau của cùng một việc thì gộp, sửa cùng một chữ thì hỏi',()=>{
 const base=[task('a','Mua sữa')];
 const apart=merged(TASKS,base,[task('a','Mua sữa',{done:true})],[task('a','Mua sữa tươi')]);
 assert.equal(apart.conflict,false);assert.equal(apart.value[0].text,'Mua sữa tươi');assert.equal(apart.value[0].done,true);
 const both=[base,[task('a','Mua sữa chua'),task('b')],[task('a','Mua sữa tươi'),task('c')]];
 assert.equal(merged(TASKS,...both).conflict,true);
 assert.deepEqual(merged(TASKS,...both,'local').value.map(t=>[t.id,t.text]),[['a','Mua sữa chua'],['c','c'],['b','b']]);
 assert.deepEqual(merged(TASKS,...both,'remote').value.map(t=>[t.id,t.text]),[['a','Mua sữa tươi'],['c','c'],['b','b']]);
});
test('xoá ở một máy vẫn là xoá; xoá mục máy kia vừa sửa thì hỏi',()=>{
 const base=[task('a'),task('b')];
 assert.deepEqual(merged(TASKS,base,[task('b')],[task('a'),task('b'),task('c')]).value.map(t=>t.id),['b','c']);
 assert.deepEqual(merged(TASKS,base,[task('a'),task('b'),task('d')],[task('a')]).value.map(t=>t.id),['a','d']);
 assert.equal(merged(TASKS,base,[task('b')],[task('a','đã sửa'),task('b')]).conflict,true);
});
test('dấu tích là danh sách chữ: gộp cả thêm lẫn bỏ',()=>{
 const result=merged('ttl-os-completed',['x','y'],['y','m1'],['x','y','m2']);
 assert.equal(result.conflict,false);assert.deepEqual(result.value,['y','m2','m1']);
 assert.deepEqual(merged('ttl-os-pack-checks',{'Du lịch':['a']},{'Du lịch':['a','b']},{'Du lịch':['a'],'Công tác':['c']}).value,{'Du lịch':['a','b'],'Công tác':['c']});
});
test('tuỳ chọn giao diện lấy lần chỉnh sau, không hỏi',()=>{
 assert.deepEqual(mergeRecord('ttl-os-appearance','light','dark','auto'),{value:'dark',conflict:false});
 const tool=merged('ttl-os-tool-state',{recents:['a'],energy:50},{recents:['b','a'],energy:50},{recents:['c','a'],energy:70});
 assert.equal(tool.conflict,false);assert.deepEqual(tool.value,{recents:['b','a'],energy:70});
});
test('công cụ có bản riêng trên máy và bản gộp quá giới hạn thì không tự gộp',()=>{
 const life='ttl-life-finance-v1',result=mergeRecord(life,'{"a":1}','{"a":2}','{"a":3}');
 assert.deepEqual(result,{value:'{"a":2}',conflict:true});
 const many=n=>Array.from({length:600},(_,i)=>n+i);
 assert.equal(merged('ttl-os-completed',[],many('a'),many('b')).conflict,true);
});
test('checklist: hai máy tích hai lượt khác nhau thì giữ cả hai',()=>{
 const base=emptyChecklists(),a={...base,updatedAt:5,saved:['x1']},b={...base,updatedAt:9,saved:['x2']};
 const result=merged(CHECKLIST_KEY,base,a,b);assert.equal(result.conflict,false);assert.equal(result.value.updatedAt,9);assert.deepEqual(result.value.saved,['x2','x1']);
});
test('bản chờ lưu đặt lên bản mới hơn: chỉ nhóm bị sửa trùng mới nằm lại để hỏi',()=>{
 const base={[TASKS]:raw([task('a')]),'ttl-os-user-profile':raw({name:'Tính',bio:''})},remote={[TASKS]:raw([task('a'),task('r')]),'ttl-os-user-profile':raw({name:'Tính',bio:'máy kia'})};
 const draft={base,changes:{[TASKS]:raw([task('a'),task('l')]),'ttl-os-user-profile':raw({name:'Tính',bio:'máy này'})}},first=recoverPending(remote,draft);
 assert.deepEqual(first.conflicts,['ttl-os-user-profile']);assert.deepEqual(JSON.parse(first.changes[TASKS]).map(t=>t.id),['a','r','l']);assert.equal(first.changes['ttl-os-user-profile'],draft.changes['ttl-os-user-profile']);
 const theirs=recoverPending(remote,draft,'remote');assert.equal(JSON.parse(theirs.data['ttl-os-user-profile']).bio,'máy kia');assert.deepEqual(JSON.parse(theirs.data[TASKS]).map(t=>t.id),['a','r','l']);assert.deepEqual(theirs.conflicts,[]);
 const mine=recoverPending(remote,draft,'local');assert.equal(JSON.parse(mine.data['ttl-os-user-profile']).bio,'máy này');
 assert.equal(recordLabels(['ttl-os-user-profile','ttl-life-finance-v1']),'Hồ sơ, Ví tự lập');
});

test('danh sách mua sắm: hai máy thêm món khác nhau thì gộp đủ, cùng sửa một món mới hỏi',()=>{
 const key='ttl-life-shopping-v1',item=(id,title,extra={})=>({id,title,quantity:1,unit:'',price:'',need:'soon',bought:false,source:'',...extra});
 const list=(at,...items)=>JSON.stringify({version:1,updatedAt:at,items}),rice=item('gao','Gạo'),egg=item('trung','Trứng'),milk=item('sua','Sữa');
 const joined=mergeRecord(key,list(1,rice),list(2,rice,egg),list(3,rice,milk));
 assert.equal(joined.conflict,false);const value=JSON.parse(joined.value);assert.deepEqual(value.items.map(i=>i.id).sort(),['gao','sua','trung']);assert.equal(value.updatedAt,3);
 assert.equal(mergeRecord(key,list(1,rice),list(2,{...rice,quantity:2}),list(3,{...rice,quantity:5})).conflict,true);
 const ticked=JSON.parse(mergeRecord(key,list(1,rice),list(2,{...rice,bought:true}),list(3,{...rice,quantity:5})).value).items[0];assert.deepEqual([ticked.bought,ticked.quantity],[true,5]);
});
