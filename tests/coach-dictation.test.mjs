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
test('manual stop accepts the final transcript, then ignores further events',()=>{
 const {events,recognition,session}=fixture();session.start();session.stop();
 const lateResult=recognition.onresult,end=recognition.onend;
 recognition.onresult(result('  Hồ sơ cần mang  '));end();lateResult(result('Lặp lại'));end();
 assert.deepEqual(events,['start','stop','Hồ sơ cần mang','end']);
});
test('a synchronous microphone start failure resets the session without an uncaught error',()=>{
 const {events,recognition,session}=fixture({start(){throw new Error('Microphone unavailable');}});
 session.start();session.start();
 assert.deepEqual(events,['error','end']);assert.equal(recognition.onresult,null);
});
