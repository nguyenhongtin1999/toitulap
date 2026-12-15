import test from 'node:test';
import assert from 'node:assert/strict';
import {ASSISTANT_MODES} from '../lib/assistant-catalog.mjs';
import {buildAssistantContext,assistantSuggestions} from '../lib/assistant-context.mjs';
import {COACH_DEFAULT_MODE_IDS,COACH_MODE_ABOUT,coachDefaultMode,coachModeExamples,validCoachDefaultMode} from '../lib/coach-mode-guide.mjs';
import {restoreCoachHistory,validCoachHistoryRecord} from '../lib/coach-history.mjs';

const at=Date.parse('2026-12-15T12:00:00Z');

test('every support mode has a longer description (mẫu 142)', ()=>{
 assert.deepEqual(Object.keys(COACH_MODE_ABOUT).sort(),ASSISTANT_MODES.map(mode=>mode.id).sort());
 for(const [id,text] of Object.entries(COACH_MODE_ABOUT)){
  assert.ok(text.length>40&&text.length<160,id);
  assert.match(text,/^Cò Vàng /,id);
 }
 assert.match(COACH_MODE_ABOUT.incident,/113 hoặc 115/,'Emergency advice names both numbers');
 assert.match(COACH_MODE_ABOUT.write,/tự gửi/,'Soạn lời never sends on the user\'s behalf');
});

test('examples are the mode\'s own start prompts, two at most', ()=>{
 for(const ready of [false,true]){
  const context=buildAssistantContext({at,ready,values:{}});
  for(const mode of ASSISTANT_MODES){
   const suggestions=assistantSuggestions(context,mode.id);
   const examples=coachModeExamples(suggestions);
   assert.equal(examples.length,2,mode.id);
   for(const question of examples)assert.ok(suggestions.some(item=>item.prompt===question),mode.id+': '+question);
  }
 }
 assert.deepEqual(coachModeExamples([{prompt:'A'},{prompt:'A'},{prompt:'B'},{prompt:'C'}]),['A','B'],'No duplicate example');
});

test('Sự cố is never a default; anything unknown falls back to Gỡ rối', ()=>{
 assert.equal(COACH_DEFAULT_MODE_IDS.length,ASSISTANT_MODES.length-1);
 assert.ok(!COACH_DEFAULT_MODE_IDS.includes('incident'));
 assert.equal(coachDefaultMode('check'),'check');
 for(const value of ['incident','xyz',undefined,null,3])assert.equal(coachDefaultMode(value),'help');
 assert.equal(validCoachDefaultMode('incident'),false);
});

test('the default mode is kept with the coach history and checked on restore', ()=>{
 const base={conversations:[],activeId:null,drafts:{}};
 assert.ok(validCoachHistoryRecord({...base,defaultMode:'check'}));
 assert.equal(validCoachHistoryRecord({...base,defaultMode:'incident'}),false);
 assert.equal(restoreCoachHistory(JSON.stringify({...base,defaultMode:'prepare'})).defaultMode,'prepare');
 for(const value of ['incident','khác',5])assert.equal('defaultMode' in restoreCoachHistory(JSON.stringify({...base,defaultMode:value})),false);
});
