import test from 'node:test';
import assert from 'node:assert/strict';
import {indexedDB} from 'fake-indexeddb';
import {clearOwnedDeviceData,ownedDeviceKey} from '../lib/account-device-cleanup.ts';
import {saveMusic,listMusic,saveCollections,listCollections} from '../lib/music-library.ts';
function storage(){const store={};Object.defineProperties(store,{getItem:{value:k=>store[k]??null},setItem:{value:(k,v)=>store[k]=v},removeItem:{value:k=>delete store[k]}});return store;}
test('device deletion removes only the selected owner, including binary music, while keeping guest and another owner',async()=>{
 Object.assign(globalThis,{indexedDB,localStorage:storage(),sessionStorage:storage()});
 for(const owner of ['a','aa','guest']){localStorage.setItem('ttl-life-device-v1:'+owner,'private');localStorage.setItem('ttl-pending-v1:'+owner+':tab','pending');}
 localStorage.setItem('unrelated:a','keep');sessionStorage.setItem('ttl-screen-pin-v1:a','salted verifier');
 await saveMusic(['a','aa','guest'].map(owner=>({id:'song-'+owner,owner,title:'Test',artist:'',blob:new Blob(['audio']),addedAt:1})));
 await saveCollections(['a','aa','guest'].map(owner=>({id:'list-'+owner,owner,type:'playlist',name:'Test',trackIds:['song-'+owner],createdAt:1})));
 await clearOwnedDeviceData('a');
 assert.equal(localStorage.getItem('ttl-life-device-v1:a'),null);assert.equal(localStorage.getItem('ttl-pending-v1:a:tab'),null);assert.equal(sessionStorage.getItem('ttl-screen-pin-v1:a'),null);
 for(const owner of ['aa','guest']){assert.equal(localStorage.getItem('ttl-life-device-v1:'+owner),'private');assert.equal((await listMusic(owner)).length,1);assert.equal((await listCollections(owner)).length,1);}
 assert.equal((await listMusic('a')).length,0);assert.equal((await listCollections('a')).length,0);assert.equal(localStorage.getItem('unrelated:a'),'keep');
 assert.equal(ownedDeviceKey('ttl-life-device-v1:aa','a'),false);assert.equal(ownedDeviceKey('ttl-life-device-v1:guest','guest'),false);
});
