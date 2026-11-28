import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import postcss from 'postcss';
import {transform} from 'lightningcss';

test('health design is confined to Health and its dialogs and compiles for Safari 16',async()=>{
 const css=await readFile(new URL('../app/health-paper-glass.css',import.meta.url));
 const sheet=postcss.parse(css,{from:'health-paper-glass.css'});
 sheet.walkRules(rule=>{
  for(const selector of rule.selectors)assert.ok(selector.includes('.app-health')||selector.includes('.health-aurora-dialog'),'Health style can escape into another app: '+selector);
 });
 sheet.walkAtRules(rule=>assert.ok(['media','container','supports'].includes(rule.name),'Unexpected global rule: '+rule.name));
 const result=transform({filename:'health-paper-glass.css',code:css,targets:{safari:16<<16},errorRecovery:false});
 assert.equal(result.warnings.length,0);
 transform({filename:'health-paper-emitted.css',code:result.code,errorRecovery:false});
});

test('the Laundry card treatment is confined to the three requested Health home sections',async()=>{
 const css=await readFile(new URL('../app/health-home-cards.css',import.meta.url));
 const sheet=postcss.parse(css,{from:'health-home-cards.css'});
 const section=/\.health-home\s*>\s*(?:\.health-(?:tool|prep|reading)-section\b|:is\(\.health-tool-section,(?:\.health-prep-section,)?\.health-reading-section\))/;
 const paint=new Set(['background','color','border-color','border-left-color','border-left-style','border-radius','box-shadow','filter','backdrop-filter','-webkit-backdrop-filter','outline-color']);
 sheet.walkRules(rule=>{
  for(const selector of rule.selectors){
   assert.match(selector,section,'Style escaped the three selected sections: '+selector);
   assert.doesNotMatch(selector,/health-summary|health-shortcuts|health-widget-stack|health-dock|health-main|health-aurora-dialog|mini-app-header|round-icon-button|system-back/);
  }
 });
 sheet.walkDecls(decl=>assert.ok(paint.has(decl.prop)||decl.prop.startsWith('--hc-'),'Layout or unrelated variable changed: '+decl.prop));
 sheet.walkAtRules(rule=>assert.ok(['media','supports'].includes(rule.name),'No new layout query or animation is needed'));
 assert.doesNotMatch(css.toString(),/\.health-(?:prep-ticket|ticket-)|\.health-quick-panels\s*>\s*button/,'The restored v303 ticket must use its original styles');
 const result=transform({filename:'health-home-cards.css',code:css,targets:{safari:16<<16},errorRecovery:false});
 assert.equal(result.warnings.length,0);transform({filename:'health-home-cards-emitted.css',code:result.code,errorRecovery:false});
});

test('upright shortcut styling stays inside the Health overview and compiles for Safari 16',async()=>{
 const css=await readFile(new URL('../app/health-shortcuts-refresh.css',import.meta.url));
 const sheet=postcss.parse(css,{from:'health-shortcuts-refresh.css'});
 sheet.walkRules(rule=>{
  for(const selector of rule.selectors)assert.match(selector,/\.app-health \.health-os \.health-home>\.health-shortcuts\b/,'Shortcut styling escaped its controls');
 });
 sheet.walkDecls(decl=>{if(decl.prop==='transform')assert.equal(decl.value,'none','Shortcut buttons and icons remain upright');});
 const result=transform({filename:'health-shortcuts-refresh.css',code:css,targets:{safari:16<<16},errorRecovery:false});
 assert.equal(result.warnings.length,0);transform({filename:'health-shortcuts-emitted.css',code:result.code,errorRecovery:false});
});
