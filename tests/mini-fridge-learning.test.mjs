import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createMiniFridge,miniFridgeAction,advanceMiniFridge,fridgeStep,FRIDGE_LESSONS,FRIDGE_QUESTIONS} from '../lib/mini-fridge-state.ts';
import {FRIDGE_TOPICS,fridgeLearningGuide,fridgeNextAction,FRIDGE_SOURCES} from '../lib/mini-fridge-learning.ts';
import {createMiniFridge3DModel} from '../lib/mini-fridge-3d-model.mjs';
import {projectMiniFridgeGuide} from '../lib/mini-fridge-3d-guide.mjs';
import {configureMiniFridgeCamera,MINI_FRIDGE_3D_HOME} from '../lib/mini-fridge-3d-camera.mjs';
import {MINI_FRIDGE_SHELVES,createMiniFridgeFigure,fitMiniFridgeFallbackAnchor} from '../lib/mini-fridge-figure.mjs';
const finish=s=>advanceMiniFridge(s,0,true);

test('every lesson has a valid visible next action or answer, waits for native completion and rejects wrong choices',()=>{
 assert.equal(FRIDGE_LESSONS.length,5);for(const lesson of FRIDGE_LESSONS){let s=createMiniFridge(lesson.id);for(const step of lesson.steps){assert.equal(fridgeStep(s).event,step.event);const guide=fridgeLearningGuide(s,'air');assert.ok(guide.marker?.target);assert.ok(guide.title&&guide.source.url);const question=FRIDGE_QUESTIONS[step.event];if(question){assert.equal(fridgeNextAction(s),null);const wrong=question.options.find(o=>o.event!==step.event);const rejected=miniFridgeAction(s,wrong.event);assert.equal(rejected.step,s.step);assert.deepEqual(rejected.items,s.items);assert.equal(rejected.feedback,question.wrong);s=miniFridgeAction(s,step.event);}else{let action=fridgeNextAction(s);assert.ok(action&&!action.label.includes('undefined'));s=miniFridgeAction(s,action.event);if(s.flight||s.lid){assert.equal(fridgeStep(s).event,step.event);assert.equal(fridgeNextAction(s),null);}s=finish(s);}}assert.ok(s.done,lesson.id);assert.ok(!fridgeNextAction(s));}
});

test('the real shelf arrangement places the sealed raw sample below the prepared vegetables and cooked rice',()=>{
 assert.ok(MINI_FRIDGE_SHELVES.raw<MINI_FRIDGE_SHELVES.produce&&MINI_FRIDGE_SHELVES.produce<MINI_FRIDGE_SHELVES.upper);const model=createMiniFridge3DModel(),s=createMiniFridge('first');model.setState({...s,door:1,colour:'gold',decoration:'lily'});assert.ok(model.foods.get('fish').group.position.z<model.foods.get('greens').group.position.z);assert.ok(model.foods.get('fish').group.position.z<model.foods.get('rice-a').group.position.z);assert.equal(model.foods.get('fish').item.covered,true);model.dispose();
});

test('six short topics have explicit primary sources and learning remains separate from real food records',()=>{
 assert.equal(FRIDGE_TOPICS.length,6);const s=createMiniFridge(),before=JSON.stringify(s);for(const topic of FRIDGE_TOPICS){const g=fridgeLearningGuide(s,topic.id);assert.equal(g.topic,topic.id);assert.ok(g.apply.length<180);assert.ok(Object.values(FRIDGE_SOURCES).includes(g.source));assert.match(g.source.url,/^https:\/\/(www\.)?(fda.gov|food(safety)?\.gov|gov.uk|safefood.net)\//);}assert.equal(JSON.stringify(s),before);assert.match(fridgeLearningGuide(s,'rice').body,/lý tưởng trong 1 giờ/);assert.match(fridgeLearningGuide(s,'rice').body,/nếu bảo quản đúng/);assert.match(fridgeLearningGuide(s,'temperature').body,/4°C/);assert.match(fridgeLearningGuide(s,'freezer').body,/không diệt hết/);
});

test('exploration instructions, model pins and the primary action follow the same real sequence',()=>{
 for(const topic of FRIDGE_TOPICS){
  let s=createMiniFridge(),offered=false;
  for(let turn=0;turn<8;turn++){
   const before=JSON.stringify(s),guide=fridgeLearningGuide(s,topic.id);assert.equal(JSON.stringify(s),before);assert.ok(guide.next,topic.id+' has a next step');
   if(guide.next.event.startsWith('lesson:')){assert.ok(FRIDGE_LESSONS.some(l=>guide.next.event==='lesson:'+l.id));assert.equal(guide.marker?.action||null,null,'A practice launch cannot masquerade as a physical tap');offered=true;break;}
   assert.ok(guide.marker?.action,topic.id+' points to the next actual part');
   const fromButton=miniFridgeAction(s,guide.next.event),fromPin=miniFridgeAction(s,guide.marker.action);assert.deepEqual(fromPin,fromButton,'Button and pin act on the same item or compartment');s=fromButton;
   if(s.lid||s.flight||s.door!==s.target||s.freezer!==s.freezerTarget){const moving=fridgeLearningGuide(s,topic.id);assert.equal(moving.next,null);assert.equal(moving.marker.action,null);assert.match(moving.instruction,/Đợi/);}
   s=finish(s);
  }
  assert.ok(offered,topic.id+' reaches an optional practice without looping');
  if(topic.id==='raw'){assert.equal(s.items.find(i=>i.id==='fish').place,'raw');assert.equal(s.items.find(i=>i.id==='fish').covered,true);}
  if(topic.id==='temperature'){assert.equal(s.readTemperature,true);assert.equal(s.temperature,3);}
  if(topic.id==='freezer'){assert.equal(s.freezer,1);assert.equal(s.door,0);}
 }
 let vegetables=finish(miniFridgeAction(createMiniFridge(),'door'));vegetables=miniFridgeAction(vegetables,'select:greens');vegetables=finish(miniFridgeAction(vegetables,'take'));const returned=fridgeLearningGuide(vegetables,'greens');assert.equal(returned.next.event,'place:produce');assert.equal(returned.marker.target,'zone:produce');vegetables=finish(miniFridgeAction(vegetables,returned.next.event));assert.equal(vegetables.items.find(i=>i.id==='greens').place,'produce');
});

test('a guided course recovers after closing the door or choosing a different box, without skipping its storage step',()=>{
 let s=createMiniFridge('store');for(const event of ['door','select:fish','cover'])s=finish(miniFridgeAction(s,event));assert.equal(fridgeStep(s).event,'place:fish:raw');const outcome=fridgeLearningGuide(s).outcome;
 s=miniFridgeAction(s,'select:greens');let guide=fridgeLearningGuide(s);assert.equal(guide.next.event,'select:fish');assert.equal(guide.marker.target,'fish');assert.match(guide.instruction,/Cá sống trước/);assert.equal(guide.outcome,outcome);assert.equal(fridgeStep(s).event,'place:fish:raw');
 s=finish(miniFridgeAction(s,'door'));guide=fridgeLearningGuide(s);assert.equal(guide.next.event,'door');assert.equal(guide.marker.target,'door');assert.match(guide.instruction,/Mở lại ngăn mát/);assert.equal(guide.outcome,outcome);
 s=finish(miniFridgeAction(s,guide.next.event));s=miniFridgeAction(s,fridgeLearningGuide(s).next.event);guide=fridgeLearningGuide(s);assert.equal(guide.next.event,'place:raw');assert.equal(guide.marker.target,'zone:raw');s=finish(miniFridgeAction(s,guide.marker.action));assert.equal(s.items.find(i=>i.id==='fish').place,'raw');assert.equal(s.items.find(i=>i.id==='greens').place,'counter');assert.equal(fridgeStep(s).event,'select:greens');
});

test('teaching pins project actual moving parts, hide behind closed doors/back panels and disappear in food close-up',()=>{
 const model=createMiniFridge3DModel(),camera=new THREE.OrthographicCamera(),s=createMiniFridge();model.setState({...s,colour:'sky'});configureMiniFridgeCamera(camera,{...MINI_FRIDGE_3D_HOME,yaw:0},340,350);assert.ok(projectMiniFridgeGuide(model,camera,'door'));assert.ok(projectMiniFridgeGuide(model,camera,'freezer'));assert.equal(projectMiniFridgeGuide(model,camera,'thermometer'),null);assert.equal(projectMiniFridgeGuide(model,camera,'rice-a'),null);assert.ok(projectMiniFridgeGuide(model,camera,'fish'));
 model.setState({...s,door:1,colour:'sky'});assert.ok(projectMiniFridgeGuide(model,camera,'thermometer'));assert.ok(projectMiniFridgeGuide(model,camera,'air'));assert.ok(projectMiniFridgeGuide(model,camera,'zone:raw'));const resources=Object.values(model.resources).map(v=>v.length);
 for(let i=0;i<=36;i++){configureMiniFridgeCamera(camera,{...MINI_FRIDGE_3D_HOME,yaw:i*Math.PI/18},340,350);for(const target of ['door','freezer','thermometer','dial','fish','zone:raw']){const p=projectMiniFridgeGuide(model,camera,target);if(p){assert.ok(p.x>=7&&p.x<=93);assert.ok(p.y>=13&&p.y<=92);}}}
 configureMiniFridgeCamera(camera,{...MINI_FRIDGE_3D_HOME,yaw:Math.PI},340,350);assert.equal(projectMiniFridgeGuide(model,camera,'thermometer'),null);model.inspect('fish');assert.equal(projectMiniFridgeGuide(model,camera,'fish'),null);model.inspect(null);assert.deepEqual(Object.values(model.resources).map(v=>v.length),resources);model.dispose();
 const centred=fitMiniFridgeFallbackAnchor({x:50,y:50},400,350);assert.deepEqual(centred,{x:50,y:50});const edge=fitMiniFridgeFallbackAnchor({x:0,y:0},400,350);assert.ok(edge.x>10&&edge.y===0,'Letterboxed SVG labels stay attached to their actual illustration');
 const figure=createMiniFridgeFigure();assert.equal(figure.guideAnchor(s,'thermometer'),null);assert.equal(figure.guideAnchor({...s,door:1},'thermometer'),null,'Fallback must not point through the opaque side wall');assert.ok(figure.guideAnchor({...s,freezer:1},'ice'));assert.ok(figure.guideAnchor(s,'door'));assert.equal(figure.guideAnchor(s,'unknown'),null);
});
