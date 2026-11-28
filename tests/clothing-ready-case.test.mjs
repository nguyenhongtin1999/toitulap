import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import postcss from 'postcss';
import {CLOTHING_READY_CASE_GEOMETRY as geometry} from '../lib/clothing-departure.mjs';

const css=postcss.parse(await readFile(new URL('../app/clothing-os.css',import.meta.url),'utf8'));
const rules=[];css.walkRules(rule=>rules.push(rule));
const property=(selector,name)=>rules.find(rule=>rule.selector===selector)?.nodes.find(node=>node.type==='decl'&&node.prop===name)?.value;
const variables={
 '--case-width':geometry.width,'--case-height':geometry.height,'--case-hinge-y':geometry.hingeY,
 '--case-hinge-z':geometry.hingeZ,'--case-depth':geometry.depth,'--case-half-depth':geometry.depth/2,
 '--case-lid-depth':geometry.lidThickness,'--case-lid-half':geometry.lidThickness/2,'--case-open-angle':geometry.openAngle
};
const scalar=value=>value?.startsWith('var(')?variables[value.slice(4,-1)]:Number.parseFloat(value);
// Read the actual lid CSS, then transform the solid's corners in CSS function order.
function lidPoint(transform,point){
 const functions=[...transform.matchAll(/(translateZ|rotateX)\((var\([^)]*\)|[^)]*)\)/g)];
 assert.equal(functions.length,2);let {y,z}=point;
 for(const [,name,value] of functions.reverse()){
  const number=scalar(value);assert.ok(Number.isFinite(number));
  if(name==='translateZ')z+=number;
  else {const angle=number*Math.PI/180,ny=y*Math.cos(angle)-z*Math.sin(angle);z=y*Math.sin(angle)+z*Math.cos(angle);y=ny;}
 }
 return {y:y+scalar(property('.clothing-ready-case-lid','top')),z};
}

test('the lid clears the rim throughout opening, closing and repeated reversal',()=>{
 const closed=property('.clothing-ready-case-lid','transform'),open=property('.clothing-ready-case-volume.is-open .clothing-ready-case-lid','transform');
 const angle=scalar(open.match(/rotateX\((var\([^)]*\)|[^)]*)\)/)?.[1]);
 assert.ok(angle>90&&angle<140,'A standing lid exposes its inner face instead of diving into the tray');
 for(const key of ['left','top','width','height'])assert.equal(property('.clothing-ready-case-base',key),property('.clothing-ready-case-lid',key),'The closed lid fits the base');
 assert.equal(property('.clothing-ready-case-lid','transform-origin'),'50% 0 0');
 const half=geometry.lidThickness/2,hinge={y:geometry.hingeY,z:geometry.hingeZ};
 assert.deepEqual(lidPoint(closed,{y:0,z:0}),hinge);
 for(const degrees of [...Array.from({length:225},(_,i)=>angle*i/224),...Array.from({length:225},(_,i)=>angle*(1-i/224))]){
  const transform=open.replace(/rotateX\((var\([^)]*\)|[^)]*)\)/,'rotateX('+degrees+'deg)');
  assert.deepEqual(lidPoint(transform,{y:0,z:0}),hinge,'The hinge stays fixed even when direction changes');
  for(const y of [0,geometry.height/2,geometry.height])for(const z of [-half,half]){
   const world=lidPoint(transform,{y,z});
   if(world.y>=geometry.hingeY&&world.y<=geometry.hingeY+geometry.height)assert.ok(world.z>geometry.depth,'Neither face may cut through the rim or reveal cells through a closing lid');
  }
 }
 assert.ok(lidPoint(open,{y:geometry.height,z:0}).y<geometry.hingeY,'The open free edge sits behind the hinge in the view');
 assert.ok(lidPoint(open,{y:geometry.height,z:0}).z>geometry.depth,'The free edge rises above the tray');
 assert.ok(geometry.hingeZ-half>geometry.depth,'The closed underside clears the entire rim');
});

test('metal hinges, lid faces and catches retain their physical attachment and bounded motion',()=>{
 assert.equal(property('.clothing-ready-case-hinge','transform'),'translateZ(var(--case-hinge-z))');
 assert.equal(property('.clothing-ready-case-lid .back','transform'),'rotateX(180deg) translateZ(var(--solid-half))');
 assert.equal(property('.clothing-ready-case-lid-inside','transform'),undefined,'The inner lettering needs no compensating twist');
 assert.ok(property('.clothing-ready-case-edge.case-edge-back','transform'),'The rear wall supports the hinge');
 const duration=Number.parseFloat(property('.clothing-ready-case-lid','transition').split(' ')[1]);assert.ok(duration>0&&duration<=.5);
 for(const selector of ['.clothing-ready-case-scene','.clothing-ready-case-base','.clothing-ready-case-lid']){
  assert.equal(property(selector,'transform-style'),'preserve-3d');
  assert.equal(property(selector,'z-index'),undefined,'Depth determines occlusion rather than a state-dependent layer switch');
  assert.equal(property(selector,'opacity'),undefined,'The lid remains an opaque solid during its turn');
 }
});
