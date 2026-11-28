import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {clothingCompareCriterion,clothingRewearChoice,clothingRewearIdeas,clothingTurntableMesh,CLOTHING_TURNTABLE_GEOMETRY} from '../lib/clothing-style-lab.mjs';
import {clothingVolumeCursor} from '../lib/clothing-volumes.mjs';

test('comparison uses a readiness fraction and handles ties, empty entries and fewer pieces',()=>{
 const entry=(count,ready)=>({pieces:Array(count),ready:Array(ready)});
 assert.equal(clothingCompareCriterion([entry(5,3),entry(3,2)],'ready'),'b','2/3 is greater than 3/5 despite a smaller ready count');
 assert.equal(clothingCompareCriterion([entry(5,3),entry(3,2)],'pieces'),'b');
 assert.equal(clothingCompareCriterion([entry(3,2),entry(5,3)],'ready'),'a');
 assert.equal(clothingCompareCriterion([entry(4,2),entry(6,3)],'ready'),'both');
 assert.equal(clothingCompareCriterion([entry(4,0),entry(4,0)],'pieces'),'both');
 assert.equal(clothingCompareCriterion([],'ready'),'both');
 assert.equal(clothingCompareCriterion([entry(0,0),entry(3,1)],'ready'),'both');
});
test('reuse cursor matches exact effective piece IDs, namespaces record IDs and preserves records',()=>{
 const pieces=[{id:'top',slot:'top',name:'Áo'},{id:'other',slot:'top',name:'Áo cùng màu'},{id:'dress',slot:'top',kind:'dress'},{id:'bottom',slot:'bottom'},{id:'bottom-none',slot:'bottom',kind:'none'},{id:'shoe',slot:'shoes'}];
 const selection={top:'top',bottom:'bottom',layer:'',shoes:'shoe',bag:''};
 const looks=[{id:'same',title:'Bộ mẫu',note:'',selection},{id:'other',title:'Cùng màu',selection:{...selection,top:'other'}},{id:'dress',title:'Váy liền',selection:{...selection,top:'dress'}}];
 const boards=[{id:'same',name:'Bộ riêng',note:'',selection},{id:'second',name:'Bộ riêng',note:'',selection:{...selection,shoes:''}}];
 const snapshot=JSON.stringify({pieces,looks,boards});
 assert.equal(clothingRewearChoice(pieces,'top','other').selected.id,'other');
 assert.equal(clothingRewearChoice(pieces,'top','missing').selected.id,'top');
 assert.equal(clothingRewearChoice(pieces,'bag','missing').selected,null);
 assert.deepEqual(clothingRewearChoice(pieces,'bottom','bottom-none').choices.map(piece=>piece.id),['bottom']);
 const reference=clothingRewearIdeas('top',looks,boards,pieces,'looks'),saved=clothingRewearIdeas('top',looks,boards,pieces,'boards');
 assert.deepEqual(reference.map(idea=>idea.id),['look:same']);assert.deepEqual(saved.map(idea=>idea.id),['board:same','board:second']);
 assert.equal(reference[0].look,looks[0]);assert.equal(saved[0].board,boards[0]);assert.notEqual(reference[0].id,saved[0].id);
 assert.equal(clothingVolumeCursor(saved.toReversed(),'board:same').id,'board:same');
 assert.equal(clothingVolumeCursor(saved,'board:same',1).id,'board:second');
 assert.equal(clothingRewearIdeas('bottom',looks,boards,pieces,'looks').some(idea=>idea.look.id==='dress'),false,'A dress does not retain the hidden bottom');
 assert.deepEqual(clothingRewearIdeas('missing',looks,boards,pieces,'boards'),[]);
 assert.equal(JSON.stringify({pieces,looks,boards}),snapshot);
});
test('cylinder has two caps, bounded depth and a continuous ring of outward side faces',()=>{
 const mesh=clothingTurntableMesh(),geometry=CLOTHING_TURNTABLE_GEOMETRY;
 assert.equal(mesh.edges.length,40);assert.equal(mesh.half*2,geometry.depth);
 const chord=2*Math.sqrt(mesh.radius**2-mesh.apothem**2);
 assert.ok(Math.abs(mesh.edgeWidth-chord-.25)<1e-10,'Side planes meet the cap polygon with only a quarter-pixel overlap');
 assert.equal(mesh.edges[0].angle,0);assert.equal(mesh.edges.at(-1).angle+360/mesh.edges.length,360);
 for(const {angle} of mesh.edges){assert.ok(Number.isFinite(angle));assert.ok(angle>=0&&angle<360);}
 assert.ok(geometry.tilt>0&&geometry.tilt<70);
 const angle=geometry.tilt*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),deckY=geometry.deckTop+geometry.deckLength/2;
 for(const y of [-mesh.radius,0,mesh.radius]){
  const discBottomY=mesh.centerY+c*y+s*mesh.half,discBottomZ=mesh.centerZ+s*y-c*mesh.half;
  const deckLocalY=(discBottomY-deckY+s*geometry.deckDepth/2)/c,deckTopZ=s*deckLocalY+c*geometry.deckDepth/2;
  assert.ok(discBottomZ>deckTopZ,'The cylinder bottom stays above the deck surface across the whole disc');
 }
 const capAtY=y=>mesh.centerZ+s*((y-mesh.centerY+s*mesh.half)/c)+c*mesh.half;
 for(const [tiltY,roll] of [[4,2],[-5,-2.5],[-4,-2]])for(const x of [-64,64]){
  const printBottomY=228+x*Math.sin(roll*Math.PI/180),printBottomZ=geometry.printZ-x*Math.sin(tiltY*Math.PI/180)-2;
  assert.ok(printBottomZ>capAtY(printBottomY),'Neither edge of the printed card intersects the cap during settling');
 }
});
test('comparison and rewear objects render both themes, all finishes and reduced motion with correct record callbacks',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-lab-test-',runtime));
 try{const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./clothing-style-lab-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},jsx:'automatic',logLevel:'warning'});const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());}
 finally{await rm(dir,{recursive:true,force:true});}
});
test('physical models preserve their 3D planes, finite settling and accessible narrow controls',async()=>{
 const css=await readFile(new URL('../app/clothing-os.css',import.meta.url),'utf8'),rules=[];postcss.parse(css).walkRules(rule=>rules.push(rule));
 const value=(selector,name)=>rules.find(rule=>rule.selector===selector)?.nodes.find(node=>node.type==='decl'&&node.prop===name)?.value;
 for(const selector of ['.clothing-compare-bench-scene,.clothing-turntable-scene','.clothing-turntable-disc','.clothing-turntable-disc-spin','.clothing-turntable-print']){
  assert.equal(value(selector,'transform-style'),'preserve-3d');for(const forbidden of ['opacity','filter','overflow','isolation'])assert.equal(value(selector,forbidden),undefined,selector+' keeps depth');
 }
 assert.equal(value('.clothing-turntable-cap.disc-top','transform'),'translateZ(var(--disc-half))');
 assert.equal(value('.clothing-turntable-cap.disc-bottom','transform'),'rotateY(180deg) translateZ(var(--disc-half))');
 assert.match(value('.clothing-turntable-cylinder-edge','transform'),/rotateZ.*translateY.*rotateX\(90deg\)/);
 assert.equal(value('.clothing-lab-rocker>button','min-height'),'44px');
 assert.equal(value('.clothing-bench-outfit[hidden]','display'),'none');
 for(const selector of ['.clothing-os:not(.clothing-still) .clothing-turntable-disc-spin','.clothing-os:not(.clothing-still) .clothing-turntable-print'])assert.match(value(selector,'animation'),/\.42s/);
 const component=await readFile(new URL('../components/clothing-style-lab.tsx',import.meta.url),'utf8');assert.doesNotMatch(component,/setInterval|setTimeout|localStorage|sessionStorage|fetch\(/);
});
