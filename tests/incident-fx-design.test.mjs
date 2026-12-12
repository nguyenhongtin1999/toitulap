import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import postcss from 'postcss';
import {transform} from 'lightningcss';

test('Sự Cố detail article layer stays on the detail page and compiles for Safari 16',async()=>{
 const css=await readFile(new URL('../app/incident-fx.css',import.meta.url));
 const sheet=postcss.parse(css,{from:'incident-fx.css'});
 sheet.walkRules(rule=>{
  for(const selector of rule.selectors)assert.ok(selector.includes('.app-incident .incident-detail.icx-page.fx-article[data-look=fx][data-tone'),'Selector can escape the detail page: '+selector);
 });
 sheet.walkAtRules(rule=>assert.ok(['media','supports'].includes(rule.name),'Unexpected global at-rule: '+rule.name));
 const compiled=transform({filename:'incident-fx.css',code:css,targets:{safari:16<<16},errorRecovery:false});
 assert.equal(compiled.warnings.length,0);
});

test('Gỡ rối article rules are shared with the Sự Cố detail page only through the article classes',async()=>{
 const css=String(await readFile(new URL('../app/fixes-aurora.css',import.meta.url)));
 const sheet=postcss.parse(css,{from:'fixes-aurora.css'});
 sheet.walkRules(rule=>{
  for(const selector of rule.selectors)if(selector.includes('.app-incident'))assert.match(selector,/\.mini-app-screen:is\(\.app-fixes,\.app-incident\) .*\.(fx-|fix-step)/,'Shared selector without article class: '+selector);
 });
});
