import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';

// Bước đóng gói (lightningcss) bỏ mất `backdrop-filter` khi nó đứng trước bản `-webkit-`, làm Chrome và Android mất lớp kính mờ.
test('bản -webkit- của backdrop-filter luôn đứng trước bản chuẩn',()=>{
 const wrong=[];
 for(const root of ['app','components'])for(const file of readdirSync(root,{recursive:true}).filter(name=>name.endsWith('.css'))){
  for(const [rule] of readFileSync(`${root}/${file}`,'utf8').matchAll(/\{[^{}]*\}/g)){
   const web=rule.indexOf('-webkit-backdrop-filter'),plain=rule.search(/(?<![-\w])backdrop-filter/);
   if(web>=0&&plain>=0&&plain<web)wrong.push(file+': '+rule.slice(0,80).replace(/\s+/g,' '));
  }
 }
 assert.deepEqual(wrong,[]);
});
