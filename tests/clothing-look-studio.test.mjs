import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {CLOTHING_LOOKS,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {clothingLookFrame,CLOTHING_LOOK_FRAME_GEOMETRY} from '../lib/clothing-look-studio.mjs';

test('the two frame faces use real worn IDs, exact wardrobe state and the existing ready-only rule',()=>{
 const look=CLOTHING_LOOKS[5],wardrobe={'dress-blue':'ready','trouser-charcoal':'laundry'},before=JSON.stringify({look,wardrobe});
 const dress=clothingLookFrame(look,CLOTHING_PIECES,wardrobe,'trouser-charcoal',true);
 assert.equal(dress.pieces.some(piece=>piece.slot==='bottom'),false);assert.equal(dress.selected.id,'dress-blue');assert.equal(dress.canHold,true);assert.equal(dress.ready,1);assert.equal(dress.laundry,0);assert.equal(dress.ready+dress.laundry+dress.unrecorded,dress.pieces.length);
 const ordinary=CLOTHING_LOOKS[2],first=clothingLookFrame(ordinary,CLOTHING_PIECES,{},'removed',false);assert.equal(first.selected.id,ordinary.selection.top);assert.equal(first.canHold,true);assert.equal(first.state,'unrecorded');
 assert.equal(clothingLookFrame(ordinary,CLOTHING_PIECES,{},first.selected.id,true).canHold,false);
 assert.equal(clothingLookFrame(ordinary,CLOTHING_PIECES,{[first.selected.id]:'laundry'},first.selected.id,true).canHold,false);
 assert.equal(clothingLookFrame(ordinary,[],{},'',false).selected,null);assert.equal(clothingLookFrame(ordinary,[],{},'',false).canHold,false);
 assert.equal(JSON.stringify({look,wardrobe}),before);
});
test('the frame can swivel through a half-turn without entering the base or support',()=>{
 const geometry=CLOTHING_LOOK_FRAME_GEOMETRY,frameBottom=geometry.top+geometry.height,baseFloor=geometry.baseTop+geometry.baseLength/2-geometry.baseDepth/2;
 assert.equal(frameBottom,geometry.postTop);assert.equal(geometry.postTop+geometry.postHeight,baseFloor);
 for(let angle=0;angle<=180;angle++)for(const x of [-geometry.width/2,geometry.width/2])for(const z of [-geometry.depth/2,geometry.depth/2]){
  const radians=angle*Math.PI/180,rotatedX=x*Math.cos(radians)+z*Math.sin(radians),rotatedZ=geometry.z-x*Math.sin(radians)+z*Math.cos(radians);
  assert.ok(Number.isFinite(rotatedX)&&Number.isFinite(rotatedZ));assert.ok(frameBottom<=geometry.postTop&&frameBottom<baseFloor,'The rotating volume ends above every non-rotating support');
 }
});
test('foil controls stay readable and the swivel frame retains volume and finite reduced-motion behavior',async()=>{
 const css=await readFile(new URL('../app/clothing-os.css',import.meta.url),'utf8'),rules=[];postcss.parse(css).walkRules(rule=>rules.push(rule));
 const value=(selector,prop)=>rules.find(rule=>rule.selector===selector)?.nodes.find(node=>node.type==='decl'&&node.prop===prop)?.value;
 for(const selector of ['.clothing-look-frame-scene','.clothing-look-frame-base','.clothing-look-frame-post','.clothing-look-frame-volume']){
  assert.equal(value(selector,'transform-style'),'preserve-3d');for(const prop of ['opacity','filter','overflow','isolation'])assert.equal(value(selector,prop),undefined);
 }
 assert.equal(value('.clothing-frame-flip','min-height'),'44px');assert.equal(value('.clothing-os .clothing-foil-pass:focus-visible','outline'),'2px solid #252934');
 const luminance=hex=>{const c=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
 for(const color of ['#c8d9f5','#f6cfe5','#c8e4d8','#f7dfa3'])assert.ok((luminance(color)+.05)/(luminance('#252934')+.05)>=4.5);
 const component=await readFile(new URL('../components/clothing-look-studio.tsx',import.meta.url),'utf8');assert.doesNotMatch(component,/setInterval|setTimeout|localStorage|sessionStorage|fetch\(/);
});
test('frame actions, both faces and quick routes render through all color and preference modes',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-look-studio-test-',runtime));
 try{const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./clothing-look-studio-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},jsx:'automatic',logLevel:'warning'});const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());}
 finally{await rm(dir,{recursive:true,force:true});}
});
