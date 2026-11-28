import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {CLOTHING_LOOKS,CLOTHING_PIECES} from '../content/clothing-catalog';
import {compareClothingLooks} from '../lib/clothing-discovery.mjs';
import {clothingRewearIdeas} from '../lib/clothing-style-lab.mjs';
import {CLOTHING_MATERIAL_FINISHES} from '../lib/clothing-color-desk.mjs';
import {ClothingCompareLab,ClothingCompareBenchView,ClothingRewearLab,ClothingRewearTurntableView} from '../components/clothing-style-lab';

const noop=()=>{},events:string[]=[],nodes=(element:any):any[]=>!element||typeof element!=='object'?[]:Array.isArray(element)?element.flatMap(nodes):[element,...nodes(element.props?.children),...nodes(element.props?.front),...nodes(element.props?.back)];
const controls=(element:any)=>nodes(element).filter(node=>node.type==='button');
const pair=[CLOTHING_LOOKS[2],CLOTHING_LOOKS[7]],wardrobe={'tee-white':'ready' as const,'denim-indigo':'laundry' as const},comparison=compareClothingLooks(pair,CLOTHING_PIECES,wardrobe)!;
const bench={comparison,still:false,focus:'both' as const,finish:'sky',message:'',onFocus:(id:string)=>events.push('focus:'+id),onFinish:noop,onCriterion:(id:string)=>events.push('criterion:'+id),onUse:(look:any)=>events.push('look:'+look.id)};
const before=JSON.stringify({pair,wardrobe});
const benchTree=ClothingCompareBenchView(bench),buttons=controls(benchTree);
for(const look of pair)buttons.find(button=>button.props['aria-label']==='Phối outfit '+look.title)!.props.onClick();
assert.deepEqual(events.splice(0),pair.map(look=>'look:'+look.id));
buttons.find(button=>button.props['aria-label']==='Xem kỹ bộ A: '+pair[0].title)!.props.onClick();assert.deepEqual(events.splice(0),['focus:a']);
const focused=nodes(ClothingCompareBenchView({...bench,focus:'b'})).filter(node=>node.type==='article');assert.equal(focused[0].props.hidden,true);assert.equal(focused[1].props.hidden,false);
const compareHtml=renderToStaticMarkup(<ClothingCompareLab looks={pair} catalog={CLOTHING_PIECES} wardrobe={wardrobe} still onBack={noop} onUse={noop}/>);assert.match(compareHtml,/clothing-compare-bench/);assert.match(compareHtml,/<table/);assert.match(compareHtml,/MÓN CHUNG/);
assert.doesNotMatch(renderToStaticMarkup(<ClothingCompareLab looks={[]} catalog={CLOTHING_PIECES} wardrobe={{}} still onBack={noop} onUse={noop}/>),/clothing-compare-bench/);

const piece=CLOTHING_PIECES.find(piece=>piece.id==='tee-white')!,own={...piece,id:'own-real',name:'Áo riêng'},catalog=[...CLOTHING_PIECES,own],boards=[{id:'same',name:'Bộ đã lưu',note:'Áo quen của mình',occasion:'Đi học' as const,day:'',selection:{...pair[0].selection,top:own.id}}];
const turntable={piece,catalog,wardrobe,boards,tab:'looks' as const,onlyOwned:false,still:false,activeId:'',finish:'coral',onPick:(id:string)=>events.push('pick:'+id),onStep:(step:number)=>events.push('step:'+step),onFinish:noop,onUsePiece:(piece:any)=>events.push('hold:'+piece.id),onUseLook:(look:any)=>events.push('look:'+look.id),onOpenBoard:(board:any)=>events.push('board:'+board.id),onCare:(piece:any)=>events.push('care:'+piece.id)};
const recordsBefore=JSON.stringify({catalog,boards,wardrobe}),ideas=clothingRewearIdeas(piece.id,CLOTHING_LOOKS,boards,catalog,'looks');
for(const idea of ideas){const tree=ClothingRewearTurntableView({...turntable,activeId:idea.id});controls(tree).find(button=>button.props['aria-label']==='Mở ý tưởng trên đĩa: '+idea.title)!.props.onClick();assert.deepEqual(events.splice(0),['look:'+idea.look!.id]);}
const personal=ClothingRewearTurntableView({...turntable,piece:own,tab:'boards',activeId:'board:same'});
controls(personal).find(button=>button.props['aria-label']==='Mở ý tưởng trên đĩa: Bộ đã lưu')!.props.onClick();assert.deepEqual(events.splice(0),['board:same']);
controls(personal).find(button=>button.props.className==='clothing-primary clothing-full')!.props.onClick();assert.deepEqual(events.splice(0),['hold:'+own.id]);
const blocked=ClothingRewearTurntableView({...turntable,onlyOwned:true,wardrobe:{[piece.id]:'laundry'}});assert.equal(controls(blocked).find(button=>button.props.className==='clothing-primary clothing-full')!.props.disabled,true);
controls(blocked).find(button=>button.props['aria-label']==='Chăm món đang chọn: '+piece.name)!.props.onClick();assert.deepEqual(events.splice(0),['care:'+piece.id]);
const empty=ClothingRewearTurntableView({...turntable,piece:own,tab:'looks'});assert.equal(controls(empty).filter(button=>button.props.disabled).length,2);assert.equal(nodes(empty).filter(node=>node.type==='select').length,0);assert.match(renderToStaticMarkup(empty),/0 \/ 0 bộ tham khảo/);
const one=ClothingRewearTurntableView({...turntable,piece:own,tab:'boards'});assert.equal(controls(one).filter(button=>button.props.disabled).length,2);
const wrapper=renderToStaticMarkup(<ClothingRewearLab catalog={catalog} wardrobe={{[own.id]:'ready'}} boards={boards} slot="top" selectedId={own.id} tab="boards" onlyOwned still onBack={noop} onSlot={noop} onPick={noop} onTab={noop} onUsePiece={noop} onUseLook={noop} onOpenBoard={noop} onCare={noop}/>);assert.match(wrapper,/clothing-rewear-turntable/);assert.match(wrapper,/Áo riêng/);assert.match(wrapper,/Mở bộ mặc lại Bộ đã lưu/);
assert.equal(JSON.stringify({pair,wardrobe}),before);assert.equal(JSON.stringify({catalog,boards,wardrobe}),recordsBefore);

let screens=0;
for(const dark of [false,true])for(const still of [false,true])for(const finish of CLOTHING_MATERIAL_FINISHES){
 for(const element of [
  ...(['both','a','b'] as const).map(focus=><ClothingCompareBenchView {...bench} finish={finish.id} still={still} focus={focus}/>),
  <ClothingRewearTurntableView {...turntable} finish={finish.id} still={still}/>,
  <ClothingRewearTurntableView {...turntable} finish={finish.id} still={still} piece={own} tab="boards"/>,
  <ClothingRewearTurntableView {...turntable} finish={finish.id} still={still} piece={own} tab="looks"/>
 ]){
  const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><div className={'clothing-os'+(still?' clothing-still':'')}>{element}</div></div>);screens++;assert.doesNotMatch(html,/undefined|NaN|Lorem ipsum/);
  for(const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g))assert.ok(/aria-label=/.test(match[1])||match[2].replace(/<[^>]*>/g,'').trim().length);
  if(html.includes('clothing-turntable-cylinder-edge'))assert.equal((html.match(/class="clothing-turntable-cylinder-edge"/g)||[]).length,40);
 }
}
console.log(JSON.stringify({style_lab_screens:screens,browser_layout_tested:false}));
