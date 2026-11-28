import test from 'node:test';
import assert from 'node:assert/strict';
import {curateExplore,normalizeExplorePreferences,vietnamDay,mediaDuration} from '../lib/explore-preferences.mjs';
test('curation honors selected topics, hides content and moves unwanted topics down',()=>{
 const items=[{id:'editorial:a',topic:'Nhà cửa'},{id:'video:b',topic:'Tiền bạc'},{id:'editorial:c',topic:'Bữa ăn'},{id:'editorial:d',topic:'Nhà cửa'}];
 const prefs={topics:['Bữa ăn'],lessTopics:['Tiền bạc'],hidden:['editorial:a']};
 const result=curateExplore(items,prefs,'2026-10-04');assert.equal(result[0].id,'editorial:c');assert.equal(result.at(-1).id,'video:b');assert.ok(!result.some(i=>i.id==='editorial:a'));
 assert.deepEqual(result,curateExplore(items,prefs,'2026-10-04'));assert.equal(items.length,4);
});
test('preferences recover from malformed data and keep a bounded set of valid topics',()=>{
 assert.deepEqual(normalizeExplorePreferences(null),{topics:[],lessTopics:[],hidden:[]});
 const p=normalizeExplorePreferences({topics:['Bữa ăn','Bữa ăn','Nhà cửa','Tiền bạc','Tâm trạng','Invalid'],hidden:['bad','editorial:a','editorial:a']});
 assert.deepEqual(p.topics,['Bữa ăn','Nhà cửa','Tiền bạc']);assert.deepEqual(p.hidden,['editorial:a']);
});
test('daily selection changes at midnight in Vietnam and media durations use real seconds',()=>{
 assert.equal(vietnamDay(Date.parse('2026-10-03T16:59:59Z')),'2026-10-03');assert.equal(vietnamDay(Date.parse('2026-10-03T17:00:00Z')),'2026-10-04');
 assert.equal(mediaDuration(0),'');assert.equal(mediaDuration(NaN),'');assert.equal(mediaDuration(65),'1:05');assert.equal(mediaDuration(3601),'60:01');
});
