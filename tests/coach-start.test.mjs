import test from 'node:test';
import assert from 'node:assert/strict';
import {coachStartSuggestions} from '../lib/coach-start.mjs';

const suggestion=(id,sourceIds=[],icon='sun')=>({id,title:id,note:'Keep the complete explanation',prompt:'Keep this exact prompt: '+id,icon,tone:'yellow',sourceIds});
const ids=list=>list.map(item=>item.id);

test('ordinary suggestions show two first choices while preserving every optional prompt and its order',()=>{
 const suggestions=['first','second','third','fourth'].map(id=>suggestion(id));
 const before=JSON.stringify(suggestions);
 const result=coachStartSuggestions(suggestions,{ready:true,alerts:[]});
 assert.deepEqual(ids(result.primary),['first','second']);assert.deepEqual(ids(result.extra),['third','fourth']);
 assert.strictEqual(result.primary[0],suggestions[0]);assert.strictEqual(result.extra[1],suggestions[3]);
 assert.equal(JSON.stringify(suggestions),before);
});

test('actual recorded concerns remain visible beyond the first two choices',()=>{
 const suggestions=[suggestion('first'),suggestion('second'),suggestion('optional'),suggestion('due-payment',['money'])];
 const result=coachStartSuggestions(suggestions,{ready:true,alerts:[suggestions[3]]});
 assert.deepEqual(ids(result.primary),['first','second','due-payment']);assert.deepEqual(ids(result.extra),['optional']);
 assert.equal(result.primary[2].prompt,suggestions[3].prompt);
});

test('health, incident and shield suggestions are never placed in collapsed extras',()=>{
 const suggestions=[suggestion('first'),suggestion('second'),suggestion('optional'),suggestion('health',['health']),suggestion('incident',['incident']),suggestion('safety',[],'shield')];
 const result=coachStartSuggestions(suggestions,{ready:true,alerts:[]});
 assert.deepEqual(ids(result.primary),['first','second','health','incident','safety']);assert.deepEqual(ids(result.extra),['optional']);
});

test('loading cannot promote a stale recorded concern, and a short list creates no extra content',()=>{
 const suggestions=[suggestion('first'),suggestion('second'),suggestion('old')];
 assert.deepEqual(ids(coachStartSuggestions(suggestions,{ready:false,alerts:[suggestions[2]]}).primary),['first','second']);
 for(const list of [[],suggestions.slice(0,1),suggestions.slice(0,2)]){
  const result=coachStartSuggestions(list,{ready:true,alerts:[]});
  assert.deepEqual(result.primary,list);assert.deepEqual(result.extra,[]);
 }
});
