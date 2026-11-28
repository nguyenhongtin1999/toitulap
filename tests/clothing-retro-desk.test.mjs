import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {CLOTHING_LOOKS} from '../content/clothing-catalog.ts';
import {CLOTHING_RETRO_FINISHES,clothingRetroFinish,clothingCassetteChannel,clothingCassetteReelMesh,clothingCalendarGroups,CLOTHING_CASSETTE_GEOMETRY,CLOTHING_DATE_BLOCK_GEOMETRY} from '../lib/clothing-retro-desk.mjs';
import {clothingVolumeCursor} from '../lib/clothing-volumes.mjs';

test('style channels respect existing filtered IDs, count once and skip empty channels without mutating inputs',()=>{
 const denim=CLOTHING_LOOKS.find(look=>look.style==='Denim'),visible=[denim,denim,{...denim,id:'removed'}],before=JSON.stringify({looks:CLOTHING_LOOKS,visible});
 const result=clothingCassetteChannel(CLOTHING_LOOKS,visible,'Tất cả');assert.equal(result.current.count,1);assert.equal(result.preview,denim);
 assert.equal(clothingCassetteChannel(CLOTHING_LOOKS,visible,'Tất cả',1).current.id,'Denim');assert.equal(clothingCassetteChannel(CLOTHING_LOOKS,visible,'Denim',1).current.id,'Tất cả');
 const other=clothingCassetteChannel(CLOTHING_LOOKS,visible,'Thanh lịch');assert.equal(other.current.count,0);assert.equal(other.preview,null);
 assert.equal(clothingCassetteChannel(CLOTHING_LOOKS,visible,'Thanh lịch',1).current.id,'Tất cả');
 assert.equal(clothingCassetteChannel(CLOTHING_LOOKS,[],'Denim').canStep,false);assert.equal(clothingCassetteChannel(CLOTHING_LOOKS,[],'Denim').preview,null);
 assert.equal(clothingCassetteChannel(CLOTHING_LOOKS,visible,'removed').current.id,'Tất cả');assert.equal(JSON.stringify({looks:CLOTHING_LOOKS,visible}),before);
});
test('calendar groups only explicit valid dates, preserves multiple outfits on one day and survives edits/removals',()=>{
 const boards=[{id:'a',name:'Giống tên',day:'2026-10-19'},{id:'b',name:'Giống tên',day:'2026-10-19'},{id:'leap',day:'2024-02-29'},{id:'empty',day:''},{id:'bad',day:'2026-02-29'},{id:'bad-month',day:'2026-13-01'}],before=JSON.stringify(boards),days=clothingCalendarGroups(boards);
 assert.deepEqual(days.map(day=>day.id),['2024-02-29','2026-10-19']);assert.equal(days[0].weekday,'Thứ năm');assert.equal(days[1].weekday,'Thứ hai');assert.deepEqual(days[1].boards.map(board=>board.id),['a','b']);assert.equal(days[1].boards[0],boards[0]);
 assert.equal(clothingVolumeCursor(days.toReversed(),'2026-10-19').id,'2026-10-19');assert.equal(clothingVolumeCursor(days.slice(0,1),'2026-10-19').id,'2024-02-29');assert.deepEqual(clothingCalendarGroups([]),[]);assert.equal(JSON.stringify(boards),before);
});
test('date labels do not shift with timezone and never depend on the current day',async()=>{
 const code="import {clothingCalendarGroups} from './lib/clothing-retro-desk.mjs';console.log(JSON.stringify(clothingCalendarGroups([{id:'a',day:'2026-03-08'},{id:'b',day:'2026-10-19'}])));",outputs=[];
 for(const tz of ['Pacific/Kiritimati','Pacific/Pago_Pago'])outputs.push((await promisify(execFile)(process.execPath,['--input-type=module','-e',code],{cwd:new URL('../',import.meta.url),env:{...process.env,TZ:tz}})).stdout);
 assert.equal(outputs[0],outputs[1]);assert.equal(JSON.parse(outputs[0])[0].weekday,'Chủ nhật');
});
test('cassette reels remain in front of the shell and date cubes rest on the cradle throughout rotation',()=>{
 const tape=CLOTHING_CASSETTE_GEOMETRY,mesh=clothingCassetteReelMesh();assert.equal(mesh.edges.length,tape.reelSegments);assert.ok(tape.reelZ-mesh.half>tape.depth/2);
 const chord=2*Math.sqrt(mesh.radius**2-mesh.apothem**2);assert.ok(Math.abs(mesh.edgeWidth-chord-.15)<1e-10);assert.equal(mesh.edges.at(-1).angle+360/mesh.edges.length,360);
 const block=CLOTHING_DATE_BLOCK_GEOMETRY,baseCenterY=block.baseTop+block.baseLength/2,floor=baseCenterY-block.baseDepth/2;assert.equal(block.blockTop+block.height,floor);
 for(let angle=0;angle<=block.settleAngle;angle++)for(const y of [-block.height,0])for(const z of [-block.depth/2,block.depth/2]){
  const radians=angle*Math.PI/180,worldY=floor+y*Math.cos(radians)-(z+block.depth/2)*Math.sin(radians),worldZ=block.blockZ-block.depth/2+y*Math.sin(radians)+(z+block.depth/2)*Math.cos(radians);
  assert.ok(worldY<=floor+.000001,'No cube corner swings into the wood');assert.ok(Math.abs(worldZ-block.blockZ)<block.baseLength/2,'Rotated blocks stay over their support');
 }
});
test('six finishes keep labels readable and depth/motion survive both preference modes',async()=>{
 assert.equal(CLOTHING_RETRO_FINISHES.length,6);assert.equal(new Set(CLOTHING_RETRO_FINISHES.map(finish=>finish.id)).size,6);assert.equal(clothingRetroFinish('removed').id,'lilac');
 const luminance=hex=>{const channels=hex.slice(1).match(/../g).map(value=>parseInt(value,16)/255).map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4);return .2126*channels[0]+.7152*channels[1]+.0722*channels[2];};
 for(const finish of CLOTHING_RETRO_FINISHES)for(const background of [finish.shell,finish.liner])assert.ok((luminance(background)+.05)/(luminance('#282630')+.05)>=4.5);
 const css=await readFile(new URL('../app/clothing-os.css',import.meta.url),'utf8'),rules=[];postcss.parse(css).walkRules(rule=>rules.push(rule));
 const value=(selector,prop)=>rules.find(rule=>rule.selector===selector)?.nodes.find(node=>node.type==='decl'&&node.prop===prop)?.value;
 for(const selector of ['.clothing-cassette-scene','.clothing-cassette-volume','.clothing-cassette-reel','.clothing-cassette-reel-spin','.clothing-date-blocks-scene','.clothing-date-blocks-base','.clothing-date-block']){
  assert.equal(value(selector,'transform-style'),'preserve-3d');for(const prop of ['filter','opacity','overflow','isolation'])assert.equal(value(selector,prop),undefined,selector+' keeps its volume');
 }
 assert.equal(value('.clothing-cassette-controls>button','width'),'44px');assert.match(value('.clothing-date-block','transform-origin'),/calc\(-1\*var\(--date-block-half\)\)/);
 for(const selector of ['.clothing-os:not(.clothing-still) .clothing-cassette-reel-spin','.clothing-os:not(.clothing-still) .clothing-date-block'])assert.match(value(selector,'animation'),/\.42s/);
});
test('retro objects render all finishes, themes, preference modes and record actions',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-retro-test-',runtime));
 try{const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./clothing-retro-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},jsx:'automatic',logLevel:'warning'});const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());}
 finally{await rm(dir,{recursive:true,force:true});}
});
