import test from 'node:test';
import assert from 'node:assert/strict';
import {downloadText} from '../lib/text-download.mjs';

function browserStub(fail=false){
 const events=[];
 const anchor={click(){events.push('click');if(fail)throw new Error('Download unavailable');},remove(){events.push('remove');}};
 const runtime={Blob,document:{createElement(tag){assert.equal(tag,'a');return anchor;},body:{appendChild(value){assert.equal(value,anchor);events.push('attach');}}},URL:{createObjectURL(blob){events.push('create');runtime.blob=blob;return 'blob:test';},revokeObjectURL(url){assert.equal(url,'blob:test');events.push('revoke');}},setTimeout(fn,delay){runtime.cleanup=fn;runtime.delay=delay;}};
 return {runtime,anchor,events};
}
test('text downloads attach before click, preserve UTF-8 and clean up the URL later',async()=>{
 const {runtime,anchor,events}=browserStub();downloadText('phieu.txt','Sức khoẻ · câu hỏi thử',undefined,runtime);
 assert.deepEqual(events,['create','attach','click','remove']);assert.equal(anchor.href,'blob:test');assert.equal(anchor.download,'phieu.txt');assert.equal(anchor.hidden,true);
 assert.equal(runtime.blob.type,'text/plain;charset=utf-8');assert.equal(await runtime.blob.text(),'Sức khoẻ · câu hỏi thử');assert.equal(runtime.delay,60000);
 runtime.cleanup();assert.equal(events.at(-1),'revoke');
});
test('download failures are propagated for UI fallback and still release their resources',()=>{
 const {runtime,events}=browserStub(true);assert.throws(()=>downloadText('phieu.txt','',undefined,runtime),/unavailable/);
 assert.equal(events.at(-1),'remove');runtime.cleanup();assert.equal(events.at(-1),'revoke');
});
