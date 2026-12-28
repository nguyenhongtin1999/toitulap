import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyShopping} from '../lib/everyday.ts';
import {LIFE_KEYS} from '../lib/life-tools.ts';
import {clearLifeDevice,coverLifeDevice,pickLifeCopy,rememberLifeSync,writeLifeDeviceGroup} from '../lib/life-device.ts';

const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const list=(...names)=>({...emptyShopping(),items:names.map((name,i)=>({id:'i'+i,name}))});
const cloud=value=>({[LIFE_KEYS.shopping]:JSON.stringify(value)});

test('công cụ chỉ đổi ở một bên thì lấy bên đó, cả hai cùng đổi mới hỏi',()=>{
 store.clear();const a=list('Gạo'),b=list('Gạo','Trứng'),c=list('Gạo','Sữa');
 assert.equal(pickLifeCopy('u','shopping',a,b),'ask','chưa từng lưu chung thì hỏi');
 writeLifeDeviceGroup('u','shopping',a);rememberLifeSync('u',cloud(a));
 assert.equal(pickLifeCopy('u','shopping',a,b),'cloud','máy kia thêm');
 assert.equal(pickLifeCopy('u','shopping',c,a),'device','máy này thêm');
 assert.equal(pickLifeCopy('u','shopping',c,b),'ask','cả hai cùng đổi');
 assert.equal(pickLifeCopy('khac','shopping',a,b),'ask','dấu tách theo người dùng');
});
test('dấu giữ nguyên khi máy đang có phần chưa lưu, đổi khi chính máy này lưu xong, và mất khi tắt lưu tài khoản',()=>{
 store.clear();const a=list('Gạo'),b=list('Gạo','Trứng'),c=list('Gạo','Sữa');
 writeLifeDeviceGroup('u','shopping',a);rememberLifeSync('u',cloud(a));
 writeLifeDeviceGroup('u','shopping',c);rememberLifeSync('u',cloud(b));assert.equal(pickLifeCopy('u','shopping',c,b),'ask');
 rememberLifeSync('u',cloud(b),[LIFE_KEYS.shopping]);assert.equal(pickLifeCopy('u','shopping',c,b),'device');
 rememberLifeSync('u',{});assert.equal(pickLifeCopy('u','shopping',c,b),'ask');
 rememberLifeSync('u',cloud(b),[LIFE_KEYS.shopping]);clearLifeDevice('u');assert.equal(store.size,0);
});
test('phần chờ lưu đã gộp vào bản tài khoản thì máy lấy bản gộp, không hỏi',()=>{
 store.clear();const a=list('Gạo'),mine=list('Gạo','Sữa'),joined=list('Gạo','Trứng','Sữa');
 writeLifeDeviceGroup('u','shopping',a);rememberLifeSync('u',cloud(a));writeLifeDeviceGroup('u','shopping',mine);
 assert.equal(pickLifeCopy('u','shopping',mine,joined),'ask');coverLifeDevice('u',cloud(mine));assert.equal(pickLifeCopy('u','shopping',mine,joined),'cloud');
});
