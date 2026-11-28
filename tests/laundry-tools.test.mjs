import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {build} from 'esbuild';
const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});
const dir=await mkdtemp(new URL('laundry-logic-',runtime));
await build({stdin:{contents:"export * from './lib/laundry-tools.ts';export * from './content/laundry-catalog.ts';",resolveDir:new URL('../',import.meta.url).pathname},outfile:dir+'/logic.mjs',bundle:true,platform:'node',format:'esm',logLevel:'warning'});
const m=await import(dir+'/logic.mjs');
test.after(()=>rm(dir,{recursive:true,force:true}));
const base={fabric:'daily',label:'machine',color:'light',machine:'front'};
test('care labels gate every load plan; hand labels override any selected machine',()=>{
 let count=0;
 for(const [fabric] of m.LAUNDRY_FABRICS)for(const [label] of m.LAUNDRY_LABELS)for(const [color] of m.LAUNDRY_COLORS)for(const [machine] of m.LAUNDRY_MACHINES){
  const result=m.buildLaundryPlan({fabric,label,color,machine});count++;
  assert.ok(result);assert.ok(result.steps.length>=2);assert.ok(result.sources.every(id=>m.LAUNDRY_SOURCES[id]));
  assert.equal(result.blocked,label==='unknown'||label==='no-water');
  if(!result.blocked){
   if(label==='hand'||machine==='hand')assert.match(result.title,/giặt tay/);
   if(color==='new')assert.match(result.steps.join(' '),/Tách món mới/);
   if(machine==='shared'&&label!=='hand')assert.match(result.steps[0],/Máy chung/);
   if(fabric==='wool')assert.match(result.steps.join(' '),/phơi nằm ngang/);
  }
 }
 assert.equal(count,384);
 for(const key of Object.keys(base))for(const value of ['',null,undefined,'unrecognized'])assert.equal(m.buildLaundryPlan({...base,[key]:value}),null);
 const wool=m.buildLaundryPlan({...base,fabric:'wool'});assert.match(wool.steps.join(' '),/chất giặt dành cho len/);
 const unknown=m.buildLaundryPlan({...base,label:'unknown'});assert.doesNotMatch(unknown.steps.join(' '),/Chọn chương trình|Giặt tay theo/);
});
test('drying adapts to available space, weather observations and label permission',()=>{
 for(const place of ['room','balcony'])for(const weather of ['wet','dry'])for(const fabric of ['normal','wool'])for(const dryer of ['allowed','forbidden','none','unknown']){
  const result=m.buildLaundryDryPlan({place,weather,fabric,dryer});assert.ok(result);
  const useDryer=dryer==='allowed'&&weather==='wet';
  assert.equal(result.title.includes('ưu tiên sấy'),useDryer);
  if(!useDryer&&fabric==='wool')assert.match(result.steps.join(' '),/phơi nằm ngang/);
  if(dryer==='unknown')assert.match(result.steps[0],/Chưa rõ nhãn sấy/);
  if(place==='room')assert.match(result.steps.join(' '),/luồng khí/);
  assert.match(result.avoid,/không đo thời tiết/);
 }
 const input={place:'room',weather:'wet',fabric:'normal',dryer:'none'};
 for(const key of Object.keys(input))assert.equal(m.buildLaundryDryPlan({...input,[key]:''}),null);
});
const quote={kg:'1,25',minimum:'3',rate:'20000',extra:'15000',rounding:'exact'};
test('shop estimates distinguish unknown price, explicit zero and minimum billable weight',()=>{
 assert.deepEqual(m.laundryServiceQuote(quote),{billedKg:3,base:60000,extra:15000,total:75000,minimumApplied:true,roundingApplied:false});
 assert.equal(m.laundryServiceQuote({...quote,kg:'3.10',minimum:'0',extra:''}).total,62000);
 assert.equal(m.laundryServiceQuote({...quote,rate:'0',extra:''}).total,0);
 assert.equal(m.laundryServiceQuote({...quote,rate:''}),null);
 assert.equal(m.laundryServiceQuote({...quote,minimum:''}),null);
 assert.equal(m.laundryServiceQuote({...quote,rounding:''}),null);
 assert.equal(m.laundryServiceQuote({...quote,kg:'0.29',minimum:'0',rate:'100'}).base,29);
 assert.equal(m.laundryServiceQuote({...quote,kg:'0.01',minimum:'0',rate:'1',extra:''}).total,1);
});
test('shop rounding uses whole hundredths after applying the minimum',()=>{
 assert.equal(m.laundryServiceQuote({...quote,kg:'3.01',rounding:'half'}).billedKg,3.5);
 assert.equal(m.laundryServiceQuote({...quote,kg:'3.50',rounding:'half'}).billedKg,3.5);
 assert.equal(m.laundryServiceQuote({...quote,kg:'3.51',rounding:'whole'}).billedKg,4);
 const minimum=m.laundryServiceQuote({...quote,kg:'1',minimum:'3.1',rounding:'half'});
 assert.equal(minimum.billedKg,3.5);assert.equal(minimum.minimumApplied,true);assert.equal(minimum.roundingApplied,true);
 for(let scaled=1;scaled<=600;scaled++){
  const kg=(scaled/100).toFixed(2),result=m.laundryServiceQuote({...quote,kg,minimum:'0',rate:'19000',extra:'0',rounding:'half'});
  assert.equal(result.billedKg,Math.ceil(scaled/50)/2);
  assert.equal(result.total,Math.ceil(scaled/50)*9500);
 }
});
test('malformed, negative, exponential and excessive quote inputs stay unpriced',()=>{
 for(const key of ['kg','minimum','rate','extra'])for(const value of ['-1','1e2','Infinity','NaN','1.2.3','1,2,3','abc','1000000001'])assert.equal(m.laundryServiceQuote({...quote,[key]:value}),null,`${key}=${value}`);
 for(const kg of ['0','0.00','1000.01','1.001'])assert.equal(m.laundryServiceQuote({...quote,kg}),null);
 for(const rate of ['1.5','20,000','20.000'])assert.equal(m.laundryServiceQuote({...quote,rate}),null);
 const boundary=m.laundryServiceQuote({...quote,kg:'1000',minimum:'1000',rate:'1000000000',extra:'1000000000'});
 assert.equal(boundary.total,1001000000000);assert.ok(Number.isSafeInteger(boundary.total));
});
test('timer validates 1–240 minutes and computes elapsed time rather than callback count',()=>{
 for(const value of [1,15,35,90,240])assert.equal(m.validLaundryMinutes(value),true);
 for(const value of [0,-1,241,1.1,NaN,Infinity,'35',null,undefined])assert.equal(m.validLaundryMinutes(value),false);
 assert.equal(m.laundryRemainingSeconds(10000,1),10);
 assert.equal(m.laundryRemainingSeconds(10000,9999),1);
 assert.equal(m.laundryRemainingSeconds(10000,10000),0);
 assert.equal(m.laundryRemainingSeconds(10000,9999999),0);
 assert.equal(m.laundryRemainingSeconds(NaN,0),0);
});
test('the actual page timer catches up on focus/visibility and cleans up event listeners',async()=>{
 const source=await readFile(new URL('../app/page.tsx',import.meta.url),'utf8');
 const body=source.match(/useEffect\(\(\) => \{\n    if \(!legacyLaundryRunning\|\|flowTimer\) return;([\s\S]*?)\n  \}, \[legacyLaundryRunning,flowTimer\?\.id\]\);/);assert.ok(body);
 const effect=new Function('window','document','Date','legacyLaundryRunning','legacyLaundrySeconds','setLaundrySeconds','setLaundryRunning','setToast','laundryRemainingSeconds',`if(!legacyLaundryRunning)return;${body[1]}`);
 const listeners={},history=[],running=[],messages=[];let now=1000,interval;
 const win={setInterval:fn=>{interval=fn;return 7;},clearInterval:id=>history.push(['clear',id]),addEventListener:(name,fn)=>listeners['w:'+name]=fn,removeEventListener:(name,fn)=>{assert.equal(listeners['w:'+name],fn);delete listeners['w:'+name];}};
 const doc={addEventListener:(name,fn)=>listeners['d:'+name]=fn,removeEventListener:(name,fn)=>{assert.equal(listeners['d:'+name],fn);delete listeners['d:'+name];}};
 const run=value=>effect(win,doc,{now:()=>now},value,90,n=>history.push(n),v=>running.push(v),s=>messages.push(s),m.laundryRemainingSeconds);
 assert.equal(run(false),undefined);assert.equal(interval,undefined);
 const cleanup=run(true);now=12000;interval();assert.equal(history.at(-1),79);
 now=61000;listeners['w:focus']();assert.equal(history.at(-1),30);
 now=151000;listeners['d:visibilitychange']();assert.equal(history.at(-1),0);assert.equal(running.at(-1),false);assert.match(messages.at(-1),/kiểm tra máy/);
 cleanup();assert.deepEqual(listeners,{});assert.deepEqual(history.at(-1),['clear',7]);
});
test('each published guide points to maintained primary sources and includes a stopping point',()=>{
 assert.equal(new Set(m.LAUNDRY_STAINS.map(g=>g.id)).size,14);assert.equal(m.LAUNDRY_SYMBOLS.length,14);
 for(const guide of m.LAUNDRY_STAINS){assert.ok(guide.steps.length>=2);assert.ok(guide.avoid);assert.ok(guide.stop);for(const id of guide.sources)assert.ok(m.LAUNDRY_SOURCES[id]);}
 const domains=new Set(['www.bosch-home.co.uk','www.cdc.gov','www.ginetex.net','www.lg.com','www.cleaninginstitute.org','tide.com','www.electrolux.vn','www.woolmark.com','www.uniqlo.com','faq-eu.uniqlo.com','www.nike.com','help.levi.com','visualprint.nl','www.samsung.com','producthelp.whirlpool.com','www.whirlpool.com']);
 for(const source of Object.values(m.LAUNDRY_SOURCES)){const url=new URL(source.url);assert.equal(url.protocol,'https:');assert.ok(domains.has(url.hostname));}
});

test('item counts produce a handover list without guessing billable weight',()=>{
 const empty=m.emptyLaundryInventory();assert.deepEqual(m.laundryInventory(empty),{status:'empty',total:0,items:[]});
 const input=Object.freeze({...empty,shirts:'2',bottoms:'1',towels:'0',bedding:'3'}),result=m.laundryInventory(input);
 assert.equal(result.status,'ready');assert.equal(result.total,6);assert.deepEqual(result.items.map(i=>[i.id,i.count]),[['shirts',2],['bottoms',1],['bedding',3]]);
 assert.equal(input.shirts,'2');assert.equal('kg' in result,false);
 assert.equal(m.laundryInventory({...empty,shirts:' 2 '}).total,2);
 const maximum=Object.fromEntries(m.LAUNDRY_ITEM_TYPES.map(([id])=>[id,'99']));assert.equal(m.laundryInventory(maximum).total,495);
 const zero=Object.fromEntries(m.LAUNDRY_ITEM_TYPES.map(([id])=>[id,'00']));assert.equal(m.laundryInventory(zero).status,'empty');
});
test('a malformed item count suppresses the whole receipt total, not just that row',()=>{
 const empty=m.emptyLaundryInventory();
 for(const [id] of m.LAUNDRY_ITEM_TYPES)for(const value of ['-1','1.5','1,5','1e2','100','NaN','Infinity','abc']){
  const result=m.laundryInventory({...empty,shirts:'2',[id]:value});assert.equal(result.status,'invalid');assert.equal(result.total,null);assert.deepEqual(result.items,[]);
 }
});
test('individual guide exports keep stopping conditions and the relevant source links',()=>{
 for(const guide of m.LAUNDRY_STAINS){const text=m.laundryGuideText(guide);assert.ok(text.includes(guide.title));assert.ok(text.includes('Đừng làm: '+guide.avoid));assert.ok(text.includes('Dừng khi: '+guide.stop));assert.match(text,/Không áp dụng bước của đồ thường cho len \/ lụa/);for(const source of guide.sources)assert.ok(text.includes(m.LAUNDRY_SOURCES[source].url));}
});

test('restarting uses the selected duration, with a compatible 35-minute fallback',()=>{
 assert.equal(m.laundryRestartSeconds(90),5400);assert.equal(m.laundryRestartSeconds(1),60);assert.equal(m.laundryRestartSeconds(240),14400);
 for(const value of [undefined,null,0,-1,241,1.5,'90',NaN])assert.equal(m.laundryRestartSeconds(value),2100);
});
test('every stain leads to an appropriate existing tool rather than a dead end',()=>{
 for(const id of ['oil','coffee','blood','mud','sauce','collar'])assert.equal(m.laundryNextTool(id).panel,'dry');
 for(const id of ['odor','residue','tissue','lint'])assert.equal(m.laundryNextTool(id).panel,'machine');
 for(const id of ['ink','transfer','mildew'])assert.equal(m.laundryNextTool(id).panel,'service');
 assert.equal(m.laundryNextTool('shrink').panel,'labels');assert.equal(m.laundryNextTool('unrecognized').panel,'labels');
 assert.match(m.laundryNextTool('coffee').label,/khi vết đã hết/);
});
test('the actual page applies, restores and restarts the chosen time without replacing paused remaining time',async()=>{
 const source=await readFile(new URL('../app/page.tsx',import.meta.url),'utf8');
 const apply=source.match(/onDurationChange=\{minutes=>\{([\s\S]*?)\}\} onTask=/);assert.ok(apply);
 const duration=[],seconds=[],toasts=[];
 const runApply=new Function('minutes','legacyLaundryRunning','validLaundryMinutes','setLaundryDurationMinutes','setLaundrySeconds','setToast','flowTimer',apply[1]);
 const call=(minutes,running)=>runApply(minutes,running,m.validLaundryMinutes,v=>duration.push(v),v=>seconds.push(v),v=>toasts.push(v),null);
 runApply(60,false,m.validLaundryMinutes,v=>duration.push(v),v=>seconds.push(v),()=>{},{id:'real-run'});assert.equal(duration.length,0);
 call(90,false);assert.deepEqual(duration,[90]);assert.deepEqual(seconds,[5400]);
 call(60,true);call(0,false);assert.equal(duration.length,1);assert.equal(seconds.length,1);
 const restore=source.match(/if \(validLaundryMinutes\(tool\.laundryDurationMinutes\)\) setLaundryDurationMinutes\(tool\.laundryDurationMinutes\);/);assert.ok(restore);
 let restored=35;const restoreActual=new Function('tool','validLaundryMinutes','setLaundryDurationMinutes',restore[0]);
 for(const tool of [{},{laundryDurationMinutes:0},{laundryDurationMinutes:'90'}])restoreActual(tool,m.validLaundryMinutes,v=>restored=v);assert.equal(restored,35);
 restoreActual({laundryDurationMinutes:90},m.validLaundryMinutes,v=>restored=v);assert.equal(restored,90);
 const toggle=source.match(/const toggleLaundryTimer = \(\) => \{([\s\S]*?)\n  \};/);assert.ok(toggle);
 const runToggle=new Function('laundrySeconds','laundryDurationMinutes','laundryRunning','laundryRestartSeconds','setLaundrySeconds','setLaundryRunning','setToast','flowTimer','openMiniApp',toggle[1]);
 let running=false;seconds.length=0;
 runToggle(0,90,false,m.laundryRestartSeconds,v=>seconds.push(v),fn=>running=fn(false),()=>{},null,()=>{});assert.deepEqual(seconds,[5400]);assert.equal(running,true);
 seconds.length=0;runToggle(320,90,false,m.laundryRestartSeconds,v=>seconds.push(v),fn=>running=fn(false),()=>{},null,()=>{});assert.deepEqual(seconds,[]);assert.equal(running,true);
 runToggle(320,90,true,m.laundryRestartSeconds,v=>seconds.push(v),fn=>running=fn(true),()=>{},null,()=>{});assert.equal(running,false);assert.deepEqual(seconds,[]);
 assert.match(source,/JSON\.stringify\(\{energy[^\n]*laundryDurationMinutes/);
});
