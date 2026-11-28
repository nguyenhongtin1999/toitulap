import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';

test('approved hero, live shortcuts and mix preview/save behavior remain connected to real selections',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-bold-check-',runtime));
 try{const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./clothing-bold-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},jsx:'automatic',logLevel:'warning'});const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());}finally{await rm(dir,{recursive:true,force:true});}
});
test('bold surfaces keep readable text pairs in light/dark and do not repaint sticker artwork',async()=>{
 const css=await readFile(new URL('../app/clothing-bold.css',import.meta.url),'utf8'),sheet=postcss.parse(css),themes=[];
 sheet.walkRules(rule=>{if(rule.nodes.some(node=>node.type==='decl'&&node.prop==='--bold-paper'))themes.push(Object.fromEntries(rule.nodes.filter(node=>node.type==='decl').map(node=>[node.prop,node.value])));});
 const luminance=hex=>{const values=hex.slice(1).match(/.{2}/g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return values[0]*.2126+values[1]*.7152+values[2]*.0722;};
 const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 assert.equal(themes.length,2);
 for(const theme of themes){const palette={...themes[0],...theme};for(const [text,surface] of [['--bold-ink','--bold-paper'],['--bold-muted','--bold-mint'],['--bold-muted','--bold-coral'],['--bold-blue-label','--bold-blue-soft'],['--bold-blue-ink','--bold-blue']])assert.ok(contrast(palette[text],palette[surface])>=4.5,text+' on '+surface);}
 for(const theme of themes){const palette={...themes[0],...theme};assert.ok(contrast(palette['--c-dark'],palette['--bold-yellow'])>=4.5,'Selected controls');assert.ok(contrast(palette['--bold-muted'],palette['--bold-paper'])>=4.5,'Cover metadata');assert.ok(contrast(palette['--bold-muted'],palette['--bold-violet'])>=4.5,'Muted text on lilac');}
 for(const theme of themes){const palette={...themes[0],...theme};for(const surface of ['--bold-pop-lime','--bold-pop-lilac','--bold-pop-peach','--bold-pop-blue'])for(const text of ['--bold-pop-ink','--bold-pop-muted'])assert.ok(contrast(palette[text],palette[surface])>=4.5,text+' on '+surface+' in both themes');}
 assert.doesNotMatch(css,/--sticker-(?:bg|ink|angle)\s*:/,'Sticker colors and geometry stay intact; caller sizing may change.');
 sheet.walkRules(rule=>assert.match(rule.selector,/clothing-bold/));
 const art=await readFile(new URL('../components/clothing-stickers.tsx',import.meta.url),'utf8');assert.equal((art.match(/\{id:'/g)||[]).length,12);
});
