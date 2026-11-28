import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {parseHTML} from 'linkedom';
import postcss from 'postcss';
import {emptyPacking,resolvePacking,DEFAULT_CONTEXT,patchPacking} from '../lib/life-tools.ts';
import {packingFigureView,packingFigureKind,isPackingFigureItem,nextPackingFigureItem,createPackingFigurePose,advancePackingFigure,packingFigureMoving,packingFigurePhase,settlePackingFigure} from '../lib/packing-figure-state.mjs';
import {createPackingFigure} from '../lib/packing-figure.mjs';
import {packingPictureLayout,packingZoneForKind,PACKING_ITEM_SHAPES,PACKING_ZONES,packingTransferPosition,packingCaseTransform,PACKING_TRANSFER_SOURCE} from '../lib/packing-figure-layout.mjs';
const item=(id,state='UNDECIDED',patch={})=>({id,title:id,note:'Ghi chú riêng',quantity:3,round:1,state,active:true,core:false,custom:true,edited:true,...patch});

test('suitcase derives physical items from the current list without changing source data or treating departure checks as luggage',()=>{
 for(const purpose of ['personal','work','visit','everyday','move'])for(const days of [1,2,9]){
  const context={...DEFAULT_CONTEXT,purpose,days,air:true},packing={...emptyPacking(),context,items:resolvePacking(context)},before=JSON.stringify(packing),view=packingFigureView(packing);
  assert.equal(JSON.stringify(packing),before);
  assert.ok(view.items.every(value=>value.active&&value.round!==2));
  for(const id of ['booking_address_offline','laundry_plan','move_bedding','move_kitchen','move_labels'])assert.ok(!view.items.some(value=>value.id===id));
  for(const original of packing.items.filter(isPackingFigureItem))assert.deepEqual(view.items.find(value=>value.id===original.id),{...original,kind:packingFigureKind(original),zone:packingZoneForKind(packingFigureKind(original))});
 }
 const p={items:['UNDECIDED','PACKED','NEEDS_PREP','AVAILABLE_THERE','NOT_TAKING','WAITING'].map(state=>item(state,state)).concat(item('removed','PACKED',{active:false}),item('door','PACKED',{round:2}))};
 const view=packingFigureView(p);assert.deepEqual(view.items.map(i=>i.id),['UNDECIDED','PACKED','NEEDS_PREP','WAITING']);
 assert.deepEqual(view.pending.map(i=>i.state),['UNDECIDED','NEEDS_PREP','WAITING']);assert.equal(view.packed.length,1);
});

test('all 120 entries and actual quantities belong to a fixed organiser without a four-item cap or selection-dependent repacking',()=>{
 const packing={...emptyPacking(),items:Array.from({length:120},(_,i)=>item('custom-'+i,'PACKED'))},before=JSON.stringify(packing);
 const view=packingFigureView(packing,'custom-119');assert.equal(view.items.length,120);assert.equal(view.packed.length,120);assert.equal(view.visible.length,120);assert.equal(view.extra,0);
 assert.equal(view.placements.length,120);assert.equal(new Set(view.placements.map(v=>v.id)).size,120);assert.equal(JSON.stringify(packing),before);
 assert.equal(view.groups.reduce((n,group)=>n+group.packed.length,0),120);assert.equal(view.groups.reduce((n,group)=>n+group.quantity,0),360);
 assert.deepEqual(view.placements,packingFigureView(packing,'custom-0').placements);
 const removed=patchPacking(packing,'custom-119',{state:'UNDECIDED'});assert.equal(packingFigureView(removed,'custom-119').selected.quantity,3);
 assert.equal(packingFigureView(removed,'custom-119').selected.note,'Ghi chú riêng');assert.equal(removed.items.length,120);
});

test('closed suitcase starts standing, lies down before opening, and closes fully before standing again',()=>{
 const pose=createPackingFigurePose();assert.deepEqual(pose,{open:0,laid:0,target:0,flight:null});assert.equal(packingFigureMoving(pose),false);
 const phases=[];const advance=()=>{advancePackingFigure(pose,.025);phases.push(packingFigurePhase(pose));assert.ok(pose.open===0||pose.laid===1,'A tilted body never has an open lid');assert.ok(pose.open>=0&&pose.open<=1&&pose.laid>=0&&pose.laid<=1);};
 pose.target=1;assert.equal(packingFigurePhase(pose),'lowering');for(let i=0;i<60;i++)advance();
 assert.equal(pose.open,1);assert.equal(pose.laid,1);assert.equal(packingFigureMoving(pose),false);assert.ok(phases.indexOf('opening')>phases.indexOf('lowering'));
 pose.target=0;for(let i=0;i<60;i++)advance();assert.equal(packingFigurePhase(pose),'standing');assert.ok(phases.indexOf('raising')>phases.indexOf('closing'));assert.equal(packingFigureMoving(pose),false);
 // Reversing in either body phase retraces the body while keeping the lid closed.
 pose.target=1;for(let i=0;i<6;i++)advance();assert.ok(pose.laid>0&&pose.laid<1);pose.target=0;for(let i=0;i<3;i++)advance();assert.equal(pose.open,0);pose.target=1;
 for(let i=0;i<60;i++)advance();pose.target=0;for(let i=0;i<36;i++)advance();assert.ok(pose.laid>0&&pose.laid<1);assert.equal(pose.open,0);pose.target=1;for(let i=0;i<60;i++)advance();
 // Reverse while closing the lid: the base stays lying throughout.
 pose.target=0;for(let i=0;i<10;i++)advance();assert.ok(pose.open>0&&pose.open<1);pose.target=1;for(let i=0;i<60;i++)advance();assert.equal(pose.laid,1);assert.equal(pose.open,1);
 pose.flight={id:'phone',progress:0,fromPacked:false,slot:0,sceneKey:'trip'};for(let i=0;i<60;i++)advance();assert.equal(pose.flight,null);assert.equal(packingFigureMoving(pose),false);
 pose.target=0;settlePackingFigure(pose);assert.deepEqual(pose,{open:0,laid:0,target:0,flight:null});pose.target=1;settlePackingFigure(pose);assert.deepEqual(pose,{open:1,laid:1,target:1,flight:null});
});

test('the whole suitcase moves rigidly, all four casters meet the ground when standing, and lying preserves existing geometry',()=>{
 const a=[3,7,6],b=[32,42,24],distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 for(const laid of [0,.1,.25,.5,.75,.9,1]){const t=packingCaseTransform(laid);assert.ok(t(a).every(Number.isFinite));assert.ok(Math.abs(distance(t(a),t(b))-distance(a,b))<1e-9);}
 for(const x of [6,30])for(const z of [4.5,21.5]){
  const points=Array.from({length:360},(_,i)=>{const a=i*Math.PI/180;return packingCaseTransform(0)([x,52.4+2.55*Math.cos(a),z+2.55*Math.sin(a)]);});
  assert.ok(Math.abs(Math.min(...points.map(p=>p[2])))<1e-8,'Each caster rests at ground level');
 }
 for(const p of [a,b,[0,0,0],[36,49,13]])assert.deepEqual(packingCaseTransform(1)(p),p);
 const figure=createPackingFigure(),sample={id:'tops',kind:'clothes',title:'Áo thun',quantity:1},picture=figure.itemPreview(sample);
 for(const laid of [0,.2,.5,.8,1]){
  const markup=figure.render({open:1,laid},'rigid'),document=parseHTML('<svg>'+markup+'</svg>').document;
  assert.equal(document.querySelector('[data-case-open]').getAttribute('data-case-open'),laid===1?'1.000':'0.000','An open lid is not rendered on a tilted body');
  assert.doesNotMatch(markup,/NaN|Infinity|undefined/);assert.deepEqual(figure.itemPreview(sample),picture,'Item thumbnails keep their own stable camera frame');
 }
});

test('native SVG has scoped references, safe text, a fixed frame and one real source/destination for the selected object',()=>{
 const figure=createPackingFigure(),frame=figure.viewBox,p={items:[item('phone'),item('tops','PACKED'),item('daily_water','PACKED')]};
 const dom=svg=>parseHTML('<svg>'+svg+'</svg>').document;
 for(const open of [0,.2,.5,.8,1]){
  const markup=figure.render({packing:p,selectedId:'phone',open},'one'),document=dom(markup);
  assert.doesNotMatch(markup,/NaN|Infinity|undefined/);assert.equal(document.querySelectorAll('[data-pack-item="phone"]').length,1);
  const ids=[...document.querySelectorAll('[id]')].map(node=>node.id);assert.equal(ids.length,new Set(ids).size);
  for(const value of markup.matchAll(/url\(#([^)]+)\)/g))assert.ok(ids.includes(value[1]));
  assert.equal(figure.viewBox,frame);assert.equal(document.querySelectorAll('[data-case-part=spinner-wheel]').length,4);assert.ok(markup.includes('data-pack-action="lid"'));
 }
 const together=dom(figure.render({packing:p},'first')+figure.render({packing:p},'second'));
 const ids=[...together.querySelectorAll('[id]')].map(n=>n.id);assert.equal(ids.length,new Set(ids).size);
 const packed=patchPacking({...emptyPacking(),items:p.items},'phone',{state:'PACKED'});
 const markup=figure.render({packing:packed,selectedId:'phone',flight:{id:'phone',fromPacked:false,slot:2,slots:['tops','daily_water'],progress:.4,sceneKey:'trip'}},'flight');
 assert.equal(dom(markup).querySelectorAll('[data-pack-kind="phone"]').length,1,'The moving phone has no duplicate on the mat or in the case');
 const malicious=item('custom-"<x>', 'UNDECIDED',{title:'<img src=x onerror=alert(1)>'});const safe=dom(figure.render({packing:{items:[malicious]},selectedId:malicious.id},'safe'));
 assert.equal(safe.querySelector('img'),null);assert.equal(safe.querySelector('[data-pack-item]').getAttribute('data-pack-item'),malicious.id);assert.equal(safe.querySelector('[data-pack-item] title').textContent,malicious.title+' ×3');
 const examples={keys:'Chìa khóa',phone:'Điện thoại',laptop:'Máy tính bảng',wallet:'Ví tiền',documents:'Hộ chiếu',charger:'Sạc điện thoại',clothes:'Áo mặc',bottle:'Bình nước',umbrella:'Áo mưa',care:'Túi vệ sinh',book:'Sách',shoes:'Giày thể thao',pouch:'Tai nghe'};
 for(const [kind,title] of Object.entries(examples)){const value=item('custom-x','UNDECIDED',{title});assert.equal(packingFigureKind(value),kind);assert.doesNotMatch(figure.render({packing:{items:[value]}},kind),/NaN|undefined/);}
});

test('fixed organisers do not overlap and every kind lands inside its own walls below the rim',()=>{
 for(let i=0;i<PACKING_ZONES.length;i++)for(let j=i+1;j<PACKING_ZONES.length;j++){const a=PACKING_ZONES[i],b=PACKING_ZONES[j];if(a.half!==b.half)continue;assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2-.001||Math.abs(a.y-b.y)>=(a.d+b.d)/2-.001);}
 const items=Object.keys(PACKING_ITEM_SHAPES).map(kind=>({id:kind,kind})),placements=packingPictureLayout(items);assert.equal(placements.length,items.length);
 for(const p of placements){
  const zone=PACKING_ZONES.find(zone=>zone.id===p.zone);assert.equal(p.half,zone.half);
  assert.ok(p.x-p.w/2>=zone.x-zone.w/2-.001&&p.x+p.w/2<=zone.x+zone.w/2+.001,p.id+' width');
  assert.ok(p.y-p.d/2>=zone.y-zone.d/2-.001&&p.y+p.d/2<=zone.y+zone.d/2+.001,p.id+' depth');
  assert.ok(p.z+p.h<13,p.id+' stays below the rim');
  assert.deepEqual(p,packingPictureLayout([items.find(item=>item.id===p.id)])[0],'Other items never change a destination');
 }
});

test('actual underwear, trousers, sleepwear, wash bag, dental kit and access card use distinct appropriate illustrations',()=>{
 const kinds={underwear:'underwear',bottoms:'trousers',sleepwear:'sleepwear',laundry_bag:'laundrybag',oral_care:'dental',move_first_night:'kit',work_access:'documents'};
 const figure=createPackingFigure(),pictures=new Set();
 for(const [id,kind] of Object.entries(kinds)){const value=item(id);assert.equal(packingFigureKind(value),kind);const picture=figure.itemPreview({...value,kind});assert.doesNotMatch(picture.markup,/NaN|undefined|Infinity/);pictures.add(picture.markup);}
 assert.equal(pictures.size,Object.keys(kinds).length);
});

test('every personal object and folded garment stays inside its thumbnail at its actual proportions',()=>{
 const figure=createPackingFigure();
 for(const kind of Object.keys(PACKING_ITEM_SHAPES)){
  const picture=figure.itemPreview({id:kind,kind,title:kind,quantity:1}),[x,y,w,h]=picture.viewBox.split(' ').map(Number),document=parseHTML('<svg>'+picture.markup+'</svg>').document;
  for(const path of document.querySelectorAll('path')){
   const coords=(path.getAttribute('d').match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);
   for(let i=0;i<coords.length;i+=2){assert.ok(coords[i]>=x&&coords[i]<=x+w,kind+' horizontal frame');assert.ok(coords[i+1]>=y&&coords[i+1]<=y+h,kind+' vertical frame');}
  }
 }
});

test('next unfinished item follows source order, wraps and respects the chosen organiser without changing records',()=>{
 const values=packingFigureView({items:[item('phone','PACKED'),item('tops'),item('bottoms'),item('oral_care')]}).items,before=JSON.stringify(values);
 assert.equal(nextPackingFigureItem(values,'tops').id,'bottoms');assert.equal(nextPackingFigureItem(values,'oral_care').id,'tops');
 assert.equal(nextPackingFigureItem(values,'tops','personal').id,'oral_care');assert.equal(nextPackingFigureItem(values,'tops','small'),null);
 assert.equal(nextPackingFigureItem(values.map(item=>({...item,state:'PACKED'})),'tops'),null);assert.equal(JSON.stringify(values),before);
});

test('group badges show the full saved quantity, group titles list every record and animation updates only the moving layer',()=>{
 const figure=createPackingFigure(),packing={items:[item('phone','PACKED'),item('access_key','PACKED'),item('tops','PACKED'),item('underwear','PACKED')]};
 const markup=figure.render({packing,selectedId:'underwear'},'groups'),document=parseHTML('<svg>'+markup+'</svg>').document;
 assert.equal([...document.querySelectorAll('[data-zone-badge]')].reduce((n,node)=>n+Number(node.getAttribute('data-count')),0),4);
 assert.equal([...document.querySelectorAll('[data-zone-badge]')].reduce((n,node)=>n+Number(node.getAttribute('data-quantity')),0),12);
 assert.match(document.querySelector('[data-pack-zone="clothes"] title').textContent,/tops ×3, underwear ×3/);
 const placement=packingFigureView(packing).placements.find(item=>item.id==='underwear'),flight={id:'underwear',fromPacked:false,slot:0,sceneKey:'trip',placement,progress:.3};
 const base=figure.render({packing,selectedId:'underwear',flight,layer:'base'},'static');
 assert.equal(base,figure.render({packing,selectedId:'underwear',flight:{...flight,progress:.7},layer:'base'},'static'));
 const moving=figure.render({packing,selectedId:'underwear',flight,layer:'moving'},'moving');assert.match(moving,/data-pack-flight="underwear"/);assert.doesNotMatch(moving,/data-case-part/);assert.ok(moving.length<base.length/4);
});

test('transfers lift first, cross the wall above its rim, then lower into the actual compartment and reverse along the same path',()=>{
 for(const half of ['lid','base']){
  const placement={id:'p',half,x:18,y:32,turn:0,w:22,d:30,h:1.4},destination=[half==='lid'?-18:18,32,4.4];
  assert.deepEqual(packingTransferPosition(placement,false,0),PACKING_TRANSFER_SOURCE);assert.deepEqual(packingTransferPosition(placement,false,1),destination);
  assert.deepEqual(packingTransferPosition(placement,true,0),destination);assert.deepEqual(packingTransferPosition(placement,true,1),PACKING_TRANSFER_SOURCE);
  for(let i=0;i<=100;i++){
   const t=i/100,at=packingTransferPosition(placement,false,t),reverse=packingTransferPosition(placement,true,1-t);
   assert.ok(at.every(Number.isFinite));assert.ok(Math.hypot(...at.map((v,i)=>v-reverse[i]))<1e-7);
   if(t<.22)assert.deepEqual(at.slice(0,2),PACKING_TRANSFER_SOURCE.slice(0,2));
   if(t>.22&&t<.78)assert.ok(at[2]>13,'The object crosses above both suitcase walls');
   if(t>.78)assert.deepEqual(at.slice(0,2),destination.slice(0,2));
  }
 }
});

test('new styles stay within Soạn đồ and compile for the existing Safari target',async()=>{
 const css=await readFile(new URL('../app/packing-colorfigure.css',import.meta.url),'utf8');
 postcss.parse(css).walkRules(rule=>{for(const selector of rule.selectors)assert.match(selector,/^:root \.iphone-shell \.packing-genz /);});
 const {transform,browserslistToTargets}=await import('lightningcss');const compiled=transform({filename:'packing-colorfigure.css',code:Buffer.from(css),targets:browserslistToTargets(['safari 16']),minify:true});assert.ok(compiled.code.length>1000);
});

test('real React controls save once, preserve list details, handle failure, reverse transfers, external undo and lifecycle suspension',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('packing-model-test-',runtime));
 try{
  const outfile=dir+'/bundle.mjs';await build({entryPoints:[new URL('./packing-colorfigure-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'packing-current-record',setup(builder){builder.onResolve({filter:/^\.\/(life-workspace|account-provider)$/},()=>({path:new URL('./packing-ui-fixture.tsx',import.meta.url).pathname}));}}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
