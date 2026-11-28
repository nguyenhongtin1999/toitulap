import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {CLOTHING_LOOKS,CLOTHING_PIECES} from '../content/clothing-catalog';
import {CLOTHING_RETRO_FINISHES} from '../lib/clothing-retro-desk.mjs';
import {clothingLookFrame} from '../lib/clothing-look-studio.mjs';
import {ClothingQuickLab,ClothingLookFrameView,ClothingLookStudio} from '../components/clothing-look-studio';
import {ClothingSolidCard} from '../components/clothing-volumes';

const noop=()=>{},events:string[]=[],nodes=(element:any):any[]=>!element||typeof element!=='object'?[]:Array.isArray(element)?element.flatMap(nodes):[element,...nodes(element.props?.children),...nodes(element.props?.front),...nodes(element.props?.back)];
const controls=(element:any)=>nodes(element).filter(node=>node.type==='button'),look=CLOTHING_LOOKS[2],first=CLOTHING_PIECES.find(piece=>piece.id===look.selection.top)!;
const quick=ClothingQuickLab({looks:CLOTHING_LOOKS.length,palettes:10,boards:0,still:true,onOpen:destination=>events.push(destination)});
for(const button of controls(quick))button.props.onClick();assert.deepEqual(events.splice(0),['cassette','palette','rewear','calendar']);assert.match(renderToStaticMarkup(quick),/Lưu một bộ để chọn ngày/);assert.equal(nodes(quick).filter(node=>node.props?.material==='metal').every(node=>node.props.still),true);
const wardrobe:Record<string,'ready'|'laundry'>={[first.id]:'ready'},props={look,catalog:CLOTHING_PIECES,wardrobe,onlyOwned:true,still:false,selectedId:first.id,flipped:false,finish:'lilac',message:'',onPick:(id:string)=>events.push('pick:'+id),onFlip:()=>events.push('flip'),onFinish:noop,onMessage:(message:string)=>events.push('message:'+message),onHold:(piece:any,onUnavailable:(message:string)=>void)=>{events.push('hold:'+piece.id);onUnavailable('Giữ nguyên bản đang phối.');},onCare:(piece:any)=>events.push('care:'+piece.id),onCloset:(piece:any)=>events.push('closet:'+piece.id)};
const before=JSON.stringify({look,wardrobe});
const view=ClothingLookFrameView(props),buttons=controls(view);
buttons.find(button=>button.props['aria-label']==='Giữ từ outfit: '+first.name)!.props.onClick();assert.deepEqual(events.splice(0),['hold:'+first.id,'message:Giữ nguyên bản đang phối.']);
buttons.find(button=>button.props['aria-label']==='Lật xem món đang chọn')!.props.onClick();assert.deepEqual(events.splice(0),['flip']);
const select=nodes(view).find(node=>node.type==='select');select.props.onChange({target:{value:look.selection.shoes}});assert.deepEqual(events.splice(0),['pick:'+look.selection.shoes]);
for(const flipped of [false,true]){
 const tree=ClothingLookFrameView({...props,flipped}),card=nodes(tree).find(node=>node.type===ClothingSolidCard&&node.props.flipped!==undefined),faces=nodes(ClothingSolidCard(card.props)).filter(node=>node.props?.className==='clothing-solid-face front'||node.props?.className==='clothing-solid-face back');
 assert.equal(card.props.flipped,flipped);assert.equal(faces[0].props.inert,flipped);assert.equal(faces[1].props.inert,!flipped);assert.equal(faces[0].props['aria-hidden'],flipped);assert.equal(faces[1].props['aria-hidden'],!flipped);
}
const laundry=ClothingLookFrameView({...props,wardrobe:{[first.id]:'laundry'}});assert.equal(controls(laundry).find(button=>button.props['aria-label']==='Giữ từ outfit: '+first.name)!.props.disabled,true);controls(laundry).find(button=>button.props['aria-label']==='Chăm món trong khung: '+first.name)!.props.onClick();assert.deepEqual(events.splice(0),['care:'+first.id]);
const unknown=ClothingLookFrameView({...props,wardrobe:{},onlyOwned:false});controls(unknown).find(button=>button.props['aria-label']==='Kiểm tra Tủ đồ cho '+first.name)!.props.onClick();assert.deepEqual(events.splice(0),['closet:'+first.id]);assert.equal(controls(unknown).find(button=>button.props['aria-label']==='Giữ từ outfit: '+first.name)!.props.disabled,false);
assert.equal(JSON.stringify({look,wardrobe}),before);
const empty=ClothingLookFrameView({...props,catalog:[]});assert.equal(nodes(empty).filter(node=>node.type==='select').length,0);assert.doesNotMatch(renderToStaticMarkup(empty),/Giữ từ outfit:/);
const model=clothingLookFrame(look,CLOTHING_PIECES,wardrobe,'',true),studio=renderToStaticMarkup(<ClothingLookStudio {...props} pieces={model.pieces} pinned={false} onBack={noop} onPin={noop} onUse={noop} onPiece={noop}/>);assert.match(studio,/clothing-look-frame-studio/);assert.match(studio,/Ghép từ những món này/);assert.match(studio,/Phối từ bộ này/);assert.doesNotMatch(studio,/clothing-detail-cover/);assert.ok(studio.indexOf(look.title)<studio.indexOf('clothing-look-frame-studio'),'Outfit identity precedes the frame controls');
let screens=0;
for(const finish of CLOTHING_RETRO_FINISHES)for(const dark of [false,true])for(const still of [false,true])for(const flipped of [false,true])for(const state of ['ready','laundry','unrecorded'] as const){
 const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><div className={'clothing-os'+(still?' clothing-still':'')}><ClothingLookFrameView {...props} finish={finish.id} still={still} flipped={flipped} wardrobe={state==='unrecorded'?{}:{[first.id]:state}}/></div></div>);screens++;assert.doesNotMatch(html,/undefined|NaN|Infinity|Lorem ipsum/);
 for(const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g))assert.ok(/aria-label=/.test(match[1])||match[2].replace(/<[^>]*>/g,'').trim().length);
 assert.match(html,/clothing-solid-edge edge-left/);
}
console.log(JSON.stringify({look_frame_screens:screens,quick_destinations:4,browser_layout_tested:false}));
