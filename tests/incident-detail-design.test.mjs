import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import postcss from 'postcss';
import {transform} from 'lightningcss';

test('detail design stays inside its own page and compiles for Safari 16',async()=>{
 const css=await readFile(new URL('../app/incident-detail-refresh.css',import.meta.url));
 const sheet=postcss.parse(css,{from:'incident-detail-refresh.css'});
 sheet.walkRules(rule=>{
  for(const selector of rule.selectors)assert.ok(selector.includes('.incident-detail.icx-page'),'Selector can escape the detail page: '+selector);
 });
 sheet.walkAtRules(rule=>assert.ok(['media','container','supports'].includes(rule.name),'Unexpected global at-rule: '+rule.name));
 const compiled=transform({filename:'incident-detail-refresh.css',code:css,targets:{safari:16<<16},errorRecovery:false});
 assert.equal(compiled.warnings.length,0);
 transform({filename:'incident-detail-emitted.css',code:compiled.code,errorRecovery:false});
});
