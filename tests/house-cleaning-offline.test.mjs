import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {offlineKit} from '../lib/offline-kit.mjs';
import {emptyCleaning,applyCleaningCommand} from '../lib/house-cleaning.mjs';
import {parseBackup} from '../lib/backup-records.mjs';

test('selected offline Home safely shows new runs, labels and cloth counts and exports the unchanged Home record',async()=>{
 let s=emptyCleaning(),seq=0;const command=(type,p={})=>{s=applyCleaningCommand(s,{type,operationId:'offline-'+(++seq),at:1700000000000+seq,expectedRevision:s.revision,...p});};
 command('start',{kind:'table',runId:'run-1'});let r=s.runs[0];command('work',{runId:r.id,expectedRunRevision:r.revision,show:true,day:'2026-10-28',clock:'08:30'});command('cloth-set',{value:{clean:0,used:null}});command('profile-save',{confirmed:true,profile:{id:'label-1',kind:'ready',name:'Chai thử </script><img src=x>',bottle:'500 ml',purpose:'Bàn thử',notes:'Ghi chú riêng',unit:'ml',product:'',capMl:'',basis:'',base:'',baseUnit:'ml'}});
 const home={version:1,zone:'desk',light:false,sessions:{desk:{checks:['Bước cũ'],done:false}},cleaning:s,updatedAt:5},html=offlineKit({home});assert.doesNotMatch(html,/<img src=x>/);assert.match(html,/connect-src 'none'/);const payload=html.match(/<script id="ttl-data" type="application\/json">(.*?)<\/script>/s)[1],runtime=html.match(/<script>(.*?)<\/script>/s)[1];
 const elements=[];const el=tag=>{const n={tag,children:[],textContent:'',append(...nodes){this.children.push(...nodes);},click(){}};elements.push(n);return n;};const selectors={'#ttl-data':{textContent:payload},'#tools':el('div'),'#message':el('p'),'#export':el('button')};let exported;
 vm.runInNewContext(runtime,{document:{querySelector:key=>selectors[key],createElement:el},Date,Intl,JSON,Number,Blob,URL:{createObjectURL(blob){exported=blob;return 'blob:test';},revokeObjectURL(){}},setTimeout(){}});const visible=elements.map(e=>e.textContent).join('\n');for(const label of ['Nhà ở','Lượt dọn có hướng dẫn','Một vùng bàn','08:30','Khăn sạch: 0 · đã dùng: chưa ghi','Hồ sơ nhãn bạn đã lưu','Chai thử </script><img src=x>'])assert.ok(visible.includes(label),label);selectors['#export'].onclick();const restored=parseBackup(await exported.text()),candidate=restored.candidates.find(c=>c.group==='home');assert.ok(candidate);assert.deepEqual(JSON.parse(candidate.value),home);
});
