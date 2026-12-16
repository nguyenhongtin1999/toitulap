import test from 'node:test';
import assert from 'node:assert/strict';
import {createCoachDictationSession} from '../lib/coach-dictation.mjs';

const result=text=>({results:[[{transcript:text}]]});
function fixture(overrides={}){
 const events=[],recognition={start(){events.push('start');},stop(){events.push('stop');},...overrides};
 const session=createCoachDictationSession(recognition,{onText:text=>events.push(text),onError:()=>events.push('error'),onEnd:()=>events.push('end')});
 return {events,recognition,session};
}
test('switching chats cancels even already-queued results and does not end another microphone session',()=>{
 const {events,recognition,session}=fixture();session.start();
 const lateResult=recognition.onresult,lateError=recognition.onerror,lateEnd=recognition.onend;
 session.cancel();lateResult(result('Văn bản của cuộc cũ'));lateError();lateEnd();session.cancel();
 assert.deepEqual(events,['start','stop']);assert.equal(recognition.onresult,null);
});
test('manual stop ends listening at once, still accepts the final transcript, then ignores further events',()=>{
 const {events,recognition,session}=fixture();session.start();session.stop();
 const lateResult=recognition.onresult,end=recognition.onend,lateError=recognition.onerror;
 lateError();recognition.onresult(result('  Hồ sơ cần mang  '));end();lateResult(result('Lặp lại'));end();session.stop();
 assert.deepEqual(events,['start','end','stop','Hồ sơ cần mang'],'No error toast after the user stopped, and end is reported once');
});
test('if the browser never reports the end after stop, the session closes by itself',async()=>{
 const events=[],recognition={start(){events.push('start');},stop(){events.push('stop');},abort(){events.push('abort');}};
 const session=createCoachDictationSession(recognition,{onText:text=>events.push(text),onError:()=>events.push('error'),onEnd:()=>events.push('end')},{settleMs:20});
 session.start();session.stop();
 await new Promise(resolve=>setTimeout(resolve,60));
 assert.deepEqual(events,['start','end','stop','abort']);assert.equal(recognition.onresult,null);assert.equal(recognition.onend,null);
});
test('a synchronous microphone start failure resets the session without an uncaught error',()=>{
 const {events,recognition,session}=fixture({start(){throw new Error('Microphone unavailable');}});
 session.start();session.start();
 assert.deepEqual(events,['error','end']);assert.equal(recognition.onresult,null);
});
