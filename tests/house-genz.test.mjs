import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';

test('House presentation keeps real destinations, selected rooms, saved checks and legacy records',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('house-genz-check-',runtime));
 try{
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./house-genz-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},jsx:'automatic',logLevel:'warning',plugins:[{name:'house-saved-state',setup(builder){builder.onResolve({filter:/^\.\/(life-workspace|account-provider)$/},()=>({path:new URL('./house-ui-fixture.tsx',import.meta.url).pathname}));}}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('House colors have readable light/dark pairs and the new stylesheet stays scoped',async()=>{
 const css=await readFile(new URL('../app/house-genz.css',import.meta.url),'utf8'),sheet=postcss.parse(css),themes=[];
 sheet.walkRules(rule=>{
  if(rule.parent.type==='atrule'&&rule.parent.name==='keyframes')return;
  assert.match(rule.selector,/house-genz/,'No styling leaks: '+rule.selector);
  if(rule.nodes.some(node=>node.type==='decl'&&node.prop==='--hg-paper'))themes.push(Object.fromEntries(rule.nodes.filter(node=>node.type==='decl').map(node=>[node.prop,node.value])));
 });
 const luminance=hex=>{const c=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
 const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 assert.equal(themes.length,2);
 for(const theme of themes){
  const palette={...themes[0],...theme};
  for(const [ink,surface] of [['--hg-ink','--hg-paper'],['--hg-muted','--hg-paper'],['--hg-blue-label','--hg-blue-soft']])assert.ok(contrast(palette[ink],palette[surface])>=4.5,ink+' on '+surface);
  for(const surface of ['--hg-yellow','--hg-lime','--hg-lilac','--hg-peach','--hg-sky'])for(const ink of ['--hg-pop-ink','--hg-pop-muted'])assert.ok(contrast(palette[ink],palette[surface])>=4.5,ink+' on '+surface);
  assert.ok(contrast('#ffffff',palette['--hg-blue'])>=4.5,'Primary action');
 }
 assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/\.house-genz\.house-still \*/);assert.doesNotMatch(css,/\binfinite\b/);
});
