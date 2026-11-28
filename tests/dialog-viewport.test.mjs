import test from 'node:test';
import assert from 'node:assert/strict';
import {focusedFieldScroll} from '../lib/dialog-viewport.ts';
test('a keyboard-obscured field scrolls above the available body edge while a visible field stays put',()=>{
 assert.equal(focusedFieldScroll(100,420,390,446),34);
 assert.equal(focusedFieldScroll(100,420,160,216),0);
 assert.equal(focusedFieldScroll(100,420,84,140),-24);
});
test('large text areas align at their start and invalid viewport measurements never move the body',()=>{
 assert.equal(focusedFieldScroll(120,300,150,410),22);
 assert.equal(focusedFieldScroll(120,120,150,180),0);
 assert.equal(focusedFieldScroll(120,300,NaN,180),0);
});
