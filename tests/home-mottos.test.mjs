import test from 'node:test';
import assert from 'node:assert/strict';
import { HOME_MOTTOS } from '../content/home-mottos.mjs';
import { mottoAtEnd, mottoOnVisibility, nextMottoIndex } from '../lib/home-mottos.mjs';

test('each reveal selects a fresh quote without changing it on repeated resize/scroll observations', () => {
  assert.equal(mottoOnVisibility(0,false,true),1);
  assert.equal(mottoOnVisibility(1,true,true),1);
  assert.equal(mottoOnVisibility(1,true,false),1);
  assert.equal(mottoOnVisibility(1,false,false),1);
  assert.equal(mottoOnVisibility(1,false,true),2);
});
test('manual changes cycle without immediate repeats', () => {
  const all=new Set(), start=0; let index=start;
  for (let i=0;i<HOME_MOTTOS.length;i++) { all.add(index); const next=nextMottoIndex(index); assert.notEqual(index,next); index=next; }
  assert.equal(all.size,HOME_MOTTOS.length); assert.equal(index,start);
  for (const q of HOME_MOTTOS) { assert.ok(q.author&&q.work&&q.text&&q.original); assert.equal(new URL(q.source).hostname,'www.gutenberg.org'); }
});
test('the card is hidden initially, reveals at the end, and hides when leaving the end', () => {
  const page={scrollHeight:1200,clientHeight:800,hasScrolled:false};
  assert.equal(mottoAtEnd({...page,scrollTop:0}),false);
  assert.equal(mottoAtEnd({...page,scrollTop:400}),false);
  assert.equal(mottoAtEnd({...page,hasScrolled:true,scrollTop:380}),false);
  assert.equal(mottoAtEnd({...page,hasScrolled:true,scrollTop:391}),true);
  assert.equal(mottoAtEnd({...page,hasScrolled:true,wasVisible:true,scrollTop:379}),true);
  assert.equal(mottoAtEnd({...page,hasScrolled:true,wasVisible:true,scrollTop:350}),false);
  assert.equal(mottoAtEnd({scrollTop:0,scrollHeight:800,clientHeight:800,hasScrolled:false}),false);
  assert.equal(mottoAtEnd({scrollTop:0,scrollHeight:800,clientHeight:800,hasScrolled:true}),true);
});
