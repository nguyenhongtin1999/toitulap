import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {CLOTHING_PALETTES,CLOTHING_PIECES,CLOTHING_GUIDES,CLOTHING_APPS,CLOTHING_LOOKS} from '../content/clothing-catalog.ts';
import {CLOTHING_MATERIAL_FINISHES,clothingMaterialFinish,clothingColorItems,clothingGuideCardStack,CLOTHING_GUIDE_BOX_GEOMETRY as geometry} from '../lib/clothing-color-desk.mjs';
import {clothingSwatchAngle} from '../lib/clothing-physics.mjs';

test('color matching uses only declared same-color garments with recorded status and never guesses ownership or photo colors',()=>{
 const own={...CLOTHING_PIECES[0],id:'own-blue',hex:'#A7CBE4',image:'data:image/jpeg;base64,aW1hZ2U='},catalog=[...CLOTHING_PIECES,own],wardrobe={'shirt-blue':'laundry',[own.id]:'ready','layer-none':'ready','ghost':'ready'},before=structuredClone({catalog,wardrobe});
 const match=clothingColorItems(CLOTHING_PALETTES[1],'#A7CBE4',catalog,wardrobe);assert.equal(match.hex,'#a7cbe4');assert.deepEqual(match.items.map(item=>[item.piece.id,item.canUse]),[['shirt-blue',false],[own.id,true]]);
 assert.equal(clothingColorItems(CLOTHING_PALETTES[1],'#a7cbe4',catalog,{}).items.length,0);assert.equal(clothingColorItems(CLOTHING_PALETTES[1],'#a7cbe4',[{...own,kind:'none'}],wardrobe).items.length,0);
 assert.equal(clothingColorItems({colors:[]},'',catalog,wardrobe).hex,'');assert.equal(clothingColorItems({colors:[['bad','url(x)']]},'',catalog,wardrobe).items.length,0);
 assert.equal(clothingColorItems(CLOTHING_PALETTES[1],'removed',catalog,wardrobe).label,CLOTHING_PALETTES[1].colors[0][0]);assert.deepEqual({catalog,wardrobe},before);
});

test('ten palettes resolve real references and finish colors keep dark labels readable',()=>{
 assert.equal(CLOTHING_PALETTES.length,10);assert.equal(new Set(CLOTHING_PALETTES.map(item=>item.id)).size,10);
 for(const palette of CLOTHING_PALETTES){assert.equal(palette.colors.length,3);for(const [,hex] of palette.colors){assert.match(hex,/^#[0-9a-f]{6}$/i);assert.ok(CLOTHING_PIECES.some(piece=>piece.hex.toLowerCase()===hex.toLowerCase()));}for(const id of palette.looks)assert.ok(CLOTHING_LOOKS.some(look=>look.id===id));}
 const luminance=hex=>{const channels=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;};
 for(const finish of CLOTHING_MATERIAL_FINISHES)for(const bg of [finish.shell,finish.liner])assert.ok((luminance(bg)+.05)/(luminance('#26343c')+.05)>=4.5);
 assert.equal(clothingMaterialFinish('deleted').id,CLOTHING_MATERIAL_FINISHES[0].id);
});

test('guide cards retain exact IDs through filtering and sorting and their bottoms remain inserted',()=>{
 const guides=CLOTHING_GUIDES.slice(0,5),chosen=guides[3],before=structuredClone(guides),stack=clothingGuideCardStack([...guides].reverse(),chosen.id);
 assert.equal(stack.guide.id,chosen.id);assert.ok(stack.back.length<=3);assert.equal(stack.back.some(guide=>guide.id===chosen.id),false);
 assert.equal(clothingGuideCardStack(guides.filter(guide=>guide.id!==chosen.id),chosen.id).guide.id,guides[0].id);
 assert.equal(clothingGuideCardStack([],chosen.id).guide,null);assert.deepEqual(guides,before);
 for(const guide of CLOTHING_GUIDES)assert.ok(guide.target==='home'||CLOTHING_APPS.some(app=>app.id===guide.target));
 const radians=Math.PI/180;
 for(const [dy,angle] of [[0,-1],[9,1],[24,-2],[30,0],[36,2]]){
  const center=geometry.slotTop+geometry.cardTop+dy+geometry.cardHeight/2,half=(geometry.cardHeight*Math.abs(Math.cos(angle*radians))+geometry.cardWidth*Math.abs(Math.sin(angle*radians)))/2;
  assert.ok(center+half<=geometry.slotTop+geometry.slotHeight,'No animated card escapes below its compartment');assert.ok(center+half<geometry.bottom);assert.ok(center-half<geometry.mouth,'The card protrudes from the mouth');
 }
 assert.ok(geometry.slotTop+geometry.cardTop+geometry.cardHeight>=geometry.mouth+20,'Selected paper stays inserted by at least 20 px');
});

test('swatch fan remains within its original spread even as more palettes are added',()=>{
 for(const count of [1,6,10,20,100])for(let index=0;index<count;index++)for(const spread of [true,false]){const angle=clothingSwatchAngle(index,count,spread);assert.ok(Number.isFinite(angle));assert.ok(Math.abs(angle)<=38.75);}
 for(let index=0;index<6;index++)assert.equal(clothingSwatchAngle(index,6,true),(index-2.5)*15.5,'The six original leaves keep their original angles');
 for(const value of [NaN,Infinity,-Infinity])assert.ok(Number.isFinite(clothingSwatchAngle(value,value,true)));
});

test('new material controls stay native, card layers are clipped and motion preferences remain effective',async()=>{
 const css=postcss.parse(await readFile(new URL('../app/clothing-os.css',import.meta.url),'utf8')),rules=[];css.walkRules(rule=>rules.push(rule));
 const value=(selector,prop)=>rules.find(rule=>rule.selector===selector)?.nodes.find(node=>node.type==='decl'&&node.prop===prop)?.value;
 assert.equal(value('.clothing-color-sample-button','touch-action'),'pan-y');assert.equal(value('.clothing-color-sample-button','min-height'),'44px');
 assert.equal(value('.clothing-guide-box-scene','transform-style'),'flat');assert.equal(value('.clothing-guide-box-slot','overflow'),'hidden');assert.equal(value('.clothing-guide-box-slot','z-index'),'2');assert.equal(value('.clothing-guide-box-pocket','z-index'),'3');
 const source=await readFile(new URL('../components/clothing-color-desk.tsx',import.meta.url),'utf8');assert.doesNotMatch(source,/setTimeout|setInterval|fetch\(|localStorage|sessionStorage/);
 const workspace=await readFile(new URL('../components/clothing-workspace.tsx',import.meta.url),'utf8');assert.match(workspace,/ClothingColorTray key=\{owner\}/);assert.match(workspace,/ClothingGuideBox key=\{owner\}/);assert.match(workspace,/onUnavailable\?\.\(message\)/);
});

test('both color objects render all finishes and dispatch the right garment, guide and app through filters',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-color-test-',runtime));
 try{const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./clothing-color-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},jsx:'automatic',logLevel:'warning'});const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());}
 finally{await rm(dir,{recursive:true,force:true});}
});
