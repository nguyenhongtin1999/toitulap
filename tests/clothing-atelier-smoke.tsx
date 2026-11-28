import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {ClothingDrawerRackView,ClothingCareBookView} from '../components/clothing-atelier';
import {CLOTHING_SLOTS,CLOTHING_LOOKS,CLOTHING_PIECES,CLOTHING_CARE,type ClothingPiece} from '../content/clothing-catalog';
import {clothingCareGuideId} from '../lib/clothing-atelier.mjs';

const nodes=(node:any):any[]=>!node||typeof node!=='object'?[]:Array.isArray(node)?node.flatMap(nodes):[node,...nodes(node.props?.children),...nodes(node.props?.front),...nodes(node.props?.back)];
const controls=(node:any)=>nodes(node).filter(item=>item.type==='button');
const own:ClothingPiece={...CLOTHING_PIECES[0],id:'own-tee',name:'Áo riêng của mình',image:'data:image/jpeg;base64,cGVyc29uYWw='},catalog=[...CLOTHING_PIECES,own];
const selection={...CLOTHING_LOOKS[0].selection,top:own.id},wardrobe:Record<string,'ready'|'laundry'>={[own.id]:'laundry'},snapshot=JSON.stringify({selection,wardrobe});
const events:string[]=[],noop=()=>{};let screens=0;
const rack={selection,catalog,wardrobe,locked:['top'] as const,activeSlot:'top' as const,still:false,open:true,onToggle:()=>events.push('drawer'),onSlot:(slot:string)=>events.push(slot),onCare:(piece:ClothingPiece)=>events.push('care:'+piece.id)};
const view=ClothingDrawerRackView({...rack,locked:[...rack.locked]});
for(const button of controls(view).filter(item=>!item.props.disabled))button.props.onClick();assert.deepEqual(events.splice(0),['drawer',...CLOTHING_SLOTS.map(slot=>slot.id),'care:'+own.id]);
for(const open of [true,false])for(const still of [true,false])for(const dark of [true,false]){
 const element=ClothingDrawerRackView({...rack,locked:[...rack.locked],open,still}),buttons=controls(element),html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><div className={'clothing-os'+(still?' clothing-still':'')}>{element}</div></div>);
 assert.equal(buttons.filter(button=>button.props.className==='clothing-drawer-handle').length,5);assert.equal(buttons.filter(button=>button.props.className==='clothing-drawer-handle'&&button.props['aria-pressed']).length,1);
 assert.equal(buttons[0].props['aria-expanded'],open);assert.match(html,/data:image\/jpeg/);assert.match(html,/1 món trong bộ đang giặt/);assert.doesNotMatch(html,/undefined|NaN|Infinity/);screens++;
}
const dress=ClothingDrawerRackView({...rack,locked:[],selection:CLOTHING_LOOKS[5].selection,activeSlot:'bottom'}),handles=controls(dress).filter(button=>button.props.className==='clothing-drawer-handle');assert.equal(handles[1].props.disabled,true);assert.equal(handles[0].props['aria-pressed'],true);assert.equal(handles[1].props['aria-pressed'],false);
const removed=ClothingDrawerRackView({...rack,locked:[],catalog:CLOTHING_PIECES});assert.match(renderToStaticMarkup(removed),/Món không còn trong tủ/);assert.equal(controls(removed).some(button=>button.props['aria-label']?.startsWith('Chăm món')),false);
for(const entry of CLOTHING_CARE)for(let stepIndex=0;stepIndex<entry.steps.length;stepIndex++)for(const all of [false,true])for(const dark of [false,true]){
 const element=ClothingCareBookView({entries:CLOTHING_CARE,selectedId:entry.id,still:false,stepIndex,all,onGroup:id=>events.push('group:'+id),onGuide:id=>events.push('guide:'+id),onPrevious:()=>events.push('prev'),onNext:()=>events.push('next'),onMode:()=>events.push('mode')}),buttons=controls(element),html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><div className="clothing-os">{element}</div></div>);
 assert.equal(buttons.filter(button=>button.props['aria-pressed']&&button.props.className!=='clothing-material-toggle').length,1);assert.match(html,/data-sticker="doc-nhan"/);
 if(all)for(const step of entry.steps)assert.ok(html.includes(step));else {assert.ok(html.includes(entry.steps[stepIndex]));assert.equal(buttons.find(button=>button.props['aria-label']==='Xem bước chăm đồ trước').props.disabled,stepIndex===0);assert.equal(buttons.find(button=>button.props['aria-label']==='Xem bước chăm đồ tiếp theo').props.disabled,stepIndex===entry.steps.length-1);}
 buttons.find(button=>button.props['aria-label']==='Mở cẩm nang chăm đồ cho '+entry.title).props.onClick();assert.deepEqual(events.splice(0),['guide:'+clothingCareGuideId(entry.id)]);
 for(const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g))assert.ok(/aria-label=/.test(match[1])||match[2].replace(/<[^>]*>/g,'').trim());
 assert.doesNotMatch(html,/undefined|NaN|Infinity/);screens++;
}
assert.equal(ClothingCareBookView({entries:[],selectedId:'',still:true,stepIndex:0,all:false,onGroup:noop,onGuide:noop,onPrevious:noop,onNext:noop,onMode:noop}),null);
const empty=ClothingCareBookView({entries:[{id:'blank',title:'Nhóm trống',note:'',steps:[]}],selectedId:'blank',still:true,stepIndex:99,all:false,onGroup:noop,onGuide:noop,onPrevious:noop,onNext:noop,onMode:noop});assert.match(renderToStaticMarkup(empty),/chưa có bước hướng dẫn/);assert.equal(controls(empty).filter(button=>/^Xem bước/.test(button.props['aria-label']||'')).every(button=>button.props.disabled),true);
assert.equal(JSON.stringify({selection,wardrobe}),snapshot,'Reading, opening drawers and choosing a slot never update garment status');
console.log(JSON.stringify({atelier_screens:screens,drawer_piece_callbacks:true,care_guide_callbacks:true,browser_layout_tested:false}));
