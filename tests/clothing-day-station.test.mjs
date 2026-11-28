import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {CLOTHING_OCCASIONS,CLOTHING_GUIDES,CLOTHING_PREPARE} from '../content/clothing-catalog.ts';
import {CLOTHING_DAY_STATION_FINISHES,CLOTHING_OCCASION_MINUTES,CLOTHING_PREPARE_MINUTES,clothingDayStationFinish,clothingOccasionMinute,clothingStationDay,clothingDepartureStep,clothingDeparturePending} from '../lib/clothing-day-station.mjs';

test('six occasion minutes have 18 real tips, resolve exact guides and clamp only their local tip cursor',()=>{
 const before=JSON.stringify(CLOTHING_OCCASION_MINUTES);
 assert.deepEqual(CLOTHING_OCCASION_MINUTES.map(entry=>entry.id),CLOTHING_OCCASIONS.map(entry=>entry.id));
 assert.equal(CLOTHING_OCCASION_MINUTES.flatMap(entry=>entry.tips).length,18);
 for(const occasion of CLOTHING_OCCASIONS){
  const entry=clothingOccasionMinute(occasion.id);assert.ok(CLOTHING_GUIDES.some(guide=>guide.id===entry.guide));assert.equal(entry.tip,entry.tips[0]);
  assert.equal(clothingOccasionMinute(occasion.id,999).index,2);assert.equal(clothingOccasionMinute(occasion.id,-1).index,0);assert.equal(clothingOccasionMinute(occasion.id,1.9).index,1);
  for(const invalid of [NaN,Infinity,'1'])assert.equal(clothingOccasionMinute(occasion.id,invalid).index,0);
 }
 assert.equal(clothingOccasionMinute('removed'),null);assert.equal(JSON.stringify(CLOTHING_OCCASION_MINUTES),before);
 assert.deepEqual(Object.keys(CLOTHING_PREPARE_MINUTES),CLOTHING_PREPARE);
});
test('the board displays only a valid explicit date, including leap days, without inferring today',()=>{
 assert.equal(clothingStationDay('2026-10-14'),'14/10/2026');assert.equal(clothingStationDay('2024-02-29'),'29/02/2024');
 for(const invalid of ['',null,undefined,'2026-02-29','2026-13-01','2026-10-14T00:00:00Z','14/10/2026'])assert.equal(clothingStationDay(invalid),'Chưa chọn ngày');
});
test('departure navigation retains actual IDs after checking, wraps and ignores unknown or duplicate checks',()=>{
 const items=['a','b','b','c'],checked=['removed','a','a'],before=JSON.stringify({items,checked});
 assert.deepEqual(clothingDepartureStep(items,checked,'removed'),{id:'b',index:1,count:1,total:3,done:false,pending:['b','c']});
 const marked=clothingDepartureStep(items,[...checked,'b'],'b');assert.equal(marked.id,'b');assert.equal(marked.done,true);assert.equal(marked.count,2);
 assert.equal(clothingDepartureStep(items,checked,'a',-1).id,'c');assert.equal(clothingDepartureStep(items,checked,'c',1).id,'a');
 for(const invalid of [NaN,Infinity,'1'])assert.equal(clothingDepartureStep(items,checked,'b',invalid).id,'b');
 assert.equal(clothingDepartureStep(items,checked,'b',500).id,'c');assert.equal(JSON.stringify({items,checked}),before);
 assert.deepEqual(clothingDepartureStep([],checked,'removed'),{id:'',index:-1,count:0,total:0,done:false,pending:[]});
 assert.equal(clothingDepartureStep(['a'],[],'a',-1).id,'a');assert.equal(clothingDepartureStep(items,['a','b','c'],'removed').id,'a');
});
test('next-pending navigation skips checked IDs, wraps to a remaining current item and never changes records',()=>{
 const items=['a','b','c'],checked=['a','c'],before=JSON.stringify({items,checked});
 assert.equal(clothingDeparturePending(items,checked,'a'),'b');assert.equal(clothingDeparturePending(items,checked,'c'),'b');
 assert.equal(clothingDeparturePending(items,checked,'b'),'b','Only one pending item is the current item');
 assert.equal(clothingDeparturePending(items,['b'],'b'),'c');assert.equal(clothingDeparturePending(items,['a','b','c'],'b'),'');
 assert.equal(clothingDeparturePending([],checked,''),'');assert.equal(JSON.stringify({items,checked}),before);
});
test('pastel finishes keep dark labels readable, solid board depth intact and native controls usable without motion',async()=>{
 assert.equal(new Set(CLOTHING_DAY_STATION_FINISHES.map(finish=>finish.id)).size,4);assert.equal(clothingDayStationFinish('removed').id,'cobalt');
 const luminance=hex=>{const c=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
 for(const finish of CLOTHING_DAY_STATION_FINISHES)for(const color of [finish.shell,finish.liner])for(const ink of ['#202227','#414553'])assert.ok((luminance(color)+.05)/(luminance(ink)+.05)>=4.5,ink+' on '+color);
 const css=await readFile(new URL('../app/clothing-os.css',import.meta.url),'utf8'),rules=[];postcss.parse(css).walkRules(rule=>rules.push(rule));
 const value=(selector,prop)=>rules.find(rule=>rule.selector===selector)?.nodes.find(node=>node.type==='decl'&&node.prop===prop)?.value;
 assert.equal(value('.clothing-station-board','transform-style'),'preserve-3d');for(const property of ['opacity','filter','overflow','isolation'])assert.equal(value('.clothing-station-board',property),undefined);
 assert.equal(value('.clothing-station-board>.clothing-solid-card','--solid-depth'),'12px');assert.equal(value('.clothing-station-board>.clothing-solid-card','--solid-half'),'6px');
 assert.equal(value('.clothing-focus-switch','min-height'),'60px');assert.equal(value('.clothing-station-tip-buttons>button','min-height'),'44px');
 assert.equal(value('.clothing-focus-navigation','grid-template-columns'),'44px minmax(0,1fr) 44px');assert.equal(value('.clothing-focus-switch:focus-within','outline'),'2px solid #2a2e39');
 assert.match(value('.clothing-os:not(.clothing-still) .clothing-station-flap:not(.is-space)','animation'),/\.3s/);
 const source=await readFile(new URL('../components/clothing-day-station.tsx',import.meta.url),'utf8');assert.doesNotMatch(source,/setInterval|setTimeout|localStorage|sessionStorage|fetch\(/);
 assert.match(source,/useState\(\(\)=>clothingDepartureStep\(props\.items,props\.checked,''\)\.id\)/);assert.match(source,/onCheck=\{id=>\{choose\(id\);props\.onCheck\(id\);\}\}/);
});
test('station and focus views render all contexts, finishes and modes, dispatching the real item and guide IDs',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-day-station-test-',runtime));
 try{const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./clothing-day-station-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},jsx:'automatic',logLevel:'warning'});const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());}
 finally{await rm(dir,{recursive:true,force:true});}
});
