import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {CLOTHING_PALETTES,CLOTHING_PIECES,CLOTHING_GUIDES,type ClothingPiece} from '../content/clothing-catalog';
import {CLOTHING_MATERIAL_FINISHES,clothingColorItems} from '../lib/clothing-color-desk.mjs';
import {ClothingColorTrayView,ClothingGuideBoxView,ClothingFinishPicker} from '../components/clothing-color-desk';

const nodes=(node:any):any[]=>!node||typeof node!=='object'?[]:Array.isArray(node)?node.flatMap(nodes):[node,...nodes(node.props?.children),...nodes(node.props?.front),...nodes(node.props?.back)];
const controls=(node:any)=>nodes(node).filter(item=>item.type==='button');
const own:ClothingPiece={...CLOTHING_PIECES[0],id:'own-sky',name:'Áo của mình',hex:'#a7cbe4',image:'data:image/jpeg;base64,cGVyc29uYWw='},catalog=[...CLOTHING_PIECES,own],wardrobe:Record<string,'ready'|'laundry'>={'shirt-blue':'laundry',[own.id]:'ready'},snapshot=JSON.stringify({catalog,wardrobe}),events:string[]=[];let screens=0;
const noop=()=>{};
for(const finish of CLOTHING_MATERIAL_FINISHES){
 const picker=ClothingFinishPicker({selected:finish.id,label:'Màu khay',onPick:id=>events.push('finish:'+id)}),buttons=controls(picker);
 assert.equal(buttons.length,4);assert.equal(buttons.filter(button=>button.props['aria-pressed']).length,1);
 for(const button of buttons)button.props.onClick();assert.deepEqual(events.splice(0),CLOTHING_MATERIAL_FINISHES.map(item=>'finish:'+item.id));
}
const render=(element:React.ReactNode,dark:boolean)=>renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><div className="clothing-os">{element}</div></div>);
const trayProps={catalog,wardrobe,still:false,onUse:(piece:ClothingPiece)=>events.push('use:'+piece.id),onCare:(piece:ClothingPiece)=>events.push('care:'+piece.id),onCloset:()=>events.push('closet'),onColor:(hex:string)=>events.push('color:'+hex),onFinish:(id:string)=>events.push('finish:'+id)};
for(const palette of CLOTHING_PALETTES)for(const [,selectedHex] of palette.colors)for(const finish of CLOTHING_MATERIAL_FINISHES)for(const dark of [false,true]){
 const element=ClothingColorTrayView({...trayProps,palette,selectedHex,finish:finish.id}),html=render(element,dark),buttons=controls(element),match=clothingColorItems(palette,selectedHex,catalog,wardrobe);
 assert.equal(buttons.filter(button=>button.props.className==='clothing-color-sample-button'&&button.props['aria-pressed']).length,1);
 for(const button of buttons)button.props.onClick();assert.deepEqual(events.splice(0),[...palette.colors.map(([,hex])=>'color:'+hex),...(match.items.length?match.items.map((item:any)=>(item.canUse?'use:':'care:')+item.piece.id):['closet'])]);
 // Finish buttons are rendered by their own component and verified below.
 for(const item of match.items)assert.ok(html.includes(item.piece.name));assert.doesNotMatch(html,/undefined|NaN|Infinity/);screens++;
}
const allReady:Record<string,'ready'|'laundry'>=Object.fromEntries(catalog.filter(piece=>piece.kind!=='none').map(piece=>[piece.id,'ready']));
for(const still of [false,true]){const html=render(<ClothingColorTrayView {...trayProps} wardrobe={allReady} palette={CLOTHING_PALETTES[1]} selectedHex="#A7CBE4" finish="missing" still={still}/>,false);assert.match(html,/data:image\/jpeg/);assert.match(html,/Giữ để phối/);}
for(const guide of CLOTHING_GUIDES)for(const finish of CLOTHING_MATERIAL_FINISHES)for(const grid of [false,true])for(const dark of [false,true]){
 const element=ClothingGuideBoxView({guides:CLOTHING_GUIDES,still:false,activeId:guide.id,grid,finish:finish.id,list:<div>Danh sách hướng dẫn</div>,onOpen:item=>events.push('open:'+item.id),onUse:item=>events.push('app:'+item.target),onPick:id=>events.push('pick:'+id),onStep:step=>events.push('step:'+step),onMode:()=>events.push('mode'),onFinish:id=>events.push('finish:'+id)}),html=render(element,dark),buttons=controls(element);
 for(const button of buttons.filter(item=>!item.props.disabled))button.props.onClick();assert.deepEqual(events.splice(0),grid?['mode']:['mode','step:-1','step:1','open:'+guide.id,'app:'+guide.target]);
 if(!grid){assert.ok(html.includes(guide.title));const select=nodes(element).find(node=>node.type==='select');assert.equal(select.props.value,guide.id);select.props.onChange({target:{value:CLOTHING_GUIDES[0].id}});assert.deepEqual(events.splice(0),['pick:'+CLOTHING_GUIDES[0].id]);}
 else assert.match(html,/Danh sách hướng dẫn/);
 for(const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g))assert.ok(/aria-label=/.test(match[1])||match[2].replace(/<[^>]*>/g,'').trim());assert.doesNotMatch(html,/undefined|NaN|Infinity/);screens++;
}
const boxProps={still:true,grid:false,finish:'mint',onOpen:noop,onUse:noop,onPick:noop,onStep:noop,onMode:noop,onFinish:noop,list:null};
assert.equal(ClothingGuideBoxView({...boxProps,guides:[],activeId:'removed'}),null);
const filtered=ClothingGuideBoxView({...boxProps,guides:[CLOTHING_GUIDES[2]],activeId:CLOTHING_GUIDES[0].id});assert.equal(controls(filtered).filter(button=>/^Xem thẻ/.test(button.props['aria-label']||'')).every(button=>button.props.disabled),true);assert.ok(render(filtered,false).includes(CLOTHING_GUIDES[2].title));
assert.equal(JSON.stringify({catalog,wardrobe}),snapshot);
console.log(JSON.stringify({color_material_screens:screens,recorded_color_match:true,filtered_guide_callbacks:true,browser_layout_tested:false}));
