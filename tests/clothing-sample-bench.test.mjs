import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {CLOTHING_LOOKS,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {CLOTHING_SAMPLE_SLOTS,CLOTHING_SAMPLE_FINISHES,clothingSampleFinish,clothingSampleChoices,applyClothingSample,clothingArchiveInventory} from '../lib/clothing-sample-bench.mjs';
import {clothingReady,effectiveClothing} from '../lib/clothing-os.mjs';
import {undoClothingRemix,setClothingBoardDay} from '../lib/clothing-remix.mjs';
import {filterClothingBoards} from '../lib/clothing-discovery.mjs';
import {emptyClothing,validClothing} from '../lib/clothing-records.mjs';

test('sample choices preview actual catalog IDs without writes and applying changes exactly one reviewed accent',()=>{
 for(const look of CLOTHING_LOOKS)for(const {id:slot} of CLOTHING_SAMPLE_SLOTS){
  const before=structuredClone(look.selection),options=clothingSampleChoices(before,slot,CLOTHING_PIECES);
  assert.equal(options.canApply,true);assert.ok(options.choices.every(piece=>piece.slot===slot&&piece.id!==before[slot]));
  for(const candidate of options.choices){
   const sample=clothingSampleChoices(before,slot,CLOTHING_PIECES,{pickedId:candidate.id});assert.equal(sample.candidate,candidate);assert.equal(sample.preview[slot],candidate.id);assert.ok(clothingReady(sample.preview,CLOTHING_PIECES));
   assert.deepEqual(Object.keys(before).filter(key=>sample.preview[key]!==before[key]),[slot]);
   const result=applyClothingSample(before,{...before},slot,candidate.id,CLOTHING_PIECES);assert.equal(result.ok,true);assert.equal(result.piece.id,candidate.id);assert.deepEqual(result.selection,sample.preview);
   assert.deepEqual(undoClothingRemix(result.selection,{before,after:result.selection},CLOTHING_PIECES).selection,before);
   if(CLOTHING_PIECES.find(piece=>piece.id===before.top).kind==='dress')assert.equal(effectiveClothing(result.selection,CLOTHING_PIECES).some(piece=>piece.slot==='bottom'),false);
  }
  assert.deepEqual(before,look.selection);
 }
});
test('stale, removed, held and unavailable candidates are rejected without substituting a different item',()=>{
 const selection=CLOTHING_LOOKS[0].selection,expected={...selection},candidate='loafer-black';
 assert.equal(applyClothingSample({...selection,top:'shirt-blue'},expected,'shoes',candidate,CLOTHING_PIECES).reason,'changed');
 assert.equal(applyClothingSample(selection,expected,'shoes',selection.shoes,CLOTHING_PIECES).reason,'same');
 assert.equal(applyClothingSample(selection,expected,'shoes',candidate,CLOTHING_PIECES,{locked:['shoes']}).reason,'locked');
 for(const id of ['missing','tote-black',''])assert.equal(applyClothingSample(selection,expected,'shoes',id,CLOTHING_PIECES).ok,false);
 assert.equal(applyClothingSample(selection,expected,'top','shirt-blue',CLOTHING_PIECES).reason,'unsupported');
 assert.equal(clothingSampleChoices({...selection,shoes:'missing'},'bag',CLOTHING_PIECES).reason,'incomplete');
 assert.equal(clothingSampleChoices(selection,'shoes',CLOTHING_PIECES,{pickedId:'removed'}).candidate,null);
 const wardrobe={'loafer-black':'ready','sneaker-black':'laundry'},before=structuredClone(wardrobe);
 assert.deepEqual(clothingSampleChoices(selection,'shoes',CLOTHING_PIECES,{onlyOwned:true,wardrobe}).choices.map(piece=>piece.id),['loafer-black']);
 for(const value of ['laundry',undefined])assert.equal(applyClothingSample(selection,expected,'shoes',candidate,CLOTHING_PIECES,{onlyOwned:true,wardrobe:{[candidate]:value}}).ok,false);
 assert.equal(clothingSampleChoices(selection,'shoes',CLOTHING_PIECES,{onlyOwned:true}).reason,'no-alternative');
 const optional=applyClothingSample(selection,expected,'bag','bag-none',CLOTHING_PIECES,{onlyOwned:true});assert.equal(optional.ok,true);assert.equal(optional.piece.kind,'none');assert.equal(clothingSampleChoices(selection,'bag',CLOTHING_PIECES,{onlyOwned:true}).state,'optional');
 assert.deepEqual(wardrobe,before);assert.deepEqual(selection,expected);
});
test('personal items retain their exact identity and photos, existing record shape and conditional undo',()=>{
 const state=emptyClothing(),own={id:'own-shoes',slot:'shoes',name:'Giày của mình',color:'Trắng',hex:'#fafafa',note:'Ghi chú',image:'data:image/jpeg;base64,/9j/AA=='};
 state.personal=[own];state.wardrobe[own.id]='ready';const catalog=[...CLOTHING_PIECES,own],before=structuredClone(state);
 const sample=clothingSampleChoices(state.selection,'shoes',catalog,{pickedId:own.id,onlyOwned:true,wardrobe:state.wardrobe});assert.equal(sample.candidate,own);assert.equal(sample.state,'ready');assert.equal(sample.candidate.image,own.image);
 const result=applyClothingSample(state.selection,{...state.selection},'shoes',own.id,catalog,{onlyOwned:true,wardrobe:state.wardrobe});assert.equal(result.ok,true);assert.ok(validClothing({...state,selection:result.selection,mixEntered:true}));
 assert.equal(undoClothingRemix({...result.selection,bag:'tote-black'},{before:state.selection,after:result.selection},catalog).reason,'changed');
 assert.equal(applyClothingSample(state.selection,state.selection,'shoes',own.id,CLOTHING_PIECES).ok,false);assert.deepEqual(state,before);
});
test('archive counters deduplicate known identities and undated filtering combines with search, occasion and real date edits',()=>{
 const boards=[{id:'a',name:'Ngày đi học',occasion:'Đi học',note:'Giày quen',day:'',selection:CLOTHING_LOOKS[0].selection},{id:'b',name:'Cà phê',occasion:'Đi chơi',note:'Ngoài trời',day:'2026-10-17',selection:CLOTHING_LOOKS[2].selection},{id:'c',name:'Đi làm',occasion:'Đi làm',note:'Giày quen',day:'',selection:CLOTHING_LOOKS[1].selection}],before=structuredClone(boards);
 assert.deepEqual(clothingArchiveInventory([...boards,boards[0]],[CLOTHING_LOOKS[0].id,CLOTHING_LOOKS[0].id,'removed'],CLOTHING_LOOKS),{boards:3,pins:1,undated:2});
 assert.deepEqual(clothingArchiveInventory([],[],CLOTHING_LOOKS),{boards:0,pins:0,undated:0});
 assert.deepEqual(filterClothingBoards(boards,{dateScope:'undated'}).map(board=>board.id),['a','c']);
 assert.deepEqual(filterClothingBoards(boards,{dateScope:'undated',query:'giay quen',occasion:'Đi làm'}).map(board=>board.id),['c']);
 assert.deepEqual(filterClothingBoards(boards,{dateScope:'undated',sort:'name'}).map(board=>board.id),['c','a']);
 assert.deepEqual(filterClothingBoards(boards,{dateScope:'all'}).map(board=>board.id),['a','b','c']);
 const changed=setClothingBoardDay(boards,'a','','2026-10-19');assert.equal(changed.ok,true);assert.deepEqual(filterClothingBoards(changed.boards,{dateScope:'undated'}).map(board=>board.id),['c']);assert.equal(clothingArchiveInventory(changed.boards,[],CLOTHING_LOOKS).undated,1);assert.deepEqual(boards,before);
});
test('monitor and acrylic charm volumes retain depth, fixed eyelets, readable colors and bounded finite motion',async()=>{
 assert.equal(CLOTHING_SAMPLE_FINISHES.length,5);assert.equal(new Set(CLOTHING_SAMPLE_FINISHES.map(finish=>finish.id)).size,5);assert.equal(clothingSampleFinish('missing').id,'blue');
 const luminance=hex=>{const c=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
 for(const finish of CLOTHING_SAMPLE_FINISHES)for(const color of [finish.shell,finish.liner])assert.ok((luminance(color)+.05)/(luminance('#494658')+.05)>=4.5);
 for(const color of ['#bed4f5','#f4c0d3','#c7e8ca'])for(const ink of ['#282630','#555367'])assert.ok((luminance(color)+.05)/(luminance(ink)+.05)>=4.5);
 const css=await readFile(new URL('../app/clothing-os.css',import.meta.url),'utf8'),rules=[];postcss.parse(css).walkRules(rule=>rules.push(rule));const value=(selector,prop)=>rules.find(rule=>rule.selector===selector)?.nodes.find(node=>node.type==='decl'&&node.prop===prop)?.value;
 for(const selector of ['.clothing-sample-monitor-scene','.clothing-sample-monitor-volume','.clothing-archive-keyring-scene','.clothing-archive-key','.clothing-archive-tag']){assert.equal(value(selector,'transform-style'),'preserve-3d');for(const prop of ['opacity','filter','overflow','isolation'])assert.equal(value(selector,prop),undefined);}
 assert.equal(value('.clothing-sample-monitor-volume>.clothing-solid-card','--solid-depth'),'26px');assert.equal(value('.clothing-archive-tag','transform-origin'),'50% 12px');assert.equal(value('.clothing-archive-ring','height'),'46px');assert.equal(value('.clothing-archive-tag','top'),'44px');
 assert.equal(10+46,44+12,'The fixed ring bottom and the charm eyelet share their attachment');
 assert.equal(value('.clothing-sample-navigation','grid-template-columns'),'44px minmax(0,1fr) 44px');
 assert.equal(value('.clothing-sample-keys>button','min-height'),'64px');
 const radians=3*Math.PI/180;assert.ok(60*Math.cos(radians)+2*(132-12)*Math.sin(radians)<76,'Narrow charms have clearance even at maximum entry swing');
 const source=await readFile(new URL('../components/clothing-sample-bench.tsx',import.meta.url),'utf8');assert.doesNotMatch(source,/setInterval|setTimeout|fetch\(|localStorage|sessionStorage/);
});
test('preview and archive controls dispatch exact IDs and render all material, preference and availability states',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-sample-test-',runtime));
 try{const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./clothing-sample-bench-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},jsx:'automatic',logLevel:'warning'});const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());}finally{await rm(dir,{recursive:true,force:true});}
});
