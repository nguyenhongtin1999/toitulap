import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {CLOTHING_LOOKS,CLOTHING_PIECES} from '../content/clothing-catalog';
import type {ClothingBoard} from '../lib/clothing-types';
import {CLOTHING_RETRO_FINISHES} from '../lib/clothing-retro-desk.mjs';
import {ClothingCassetteDesk,ClothingCassetteDeskView,ClothingDateBlocks,ClothingDateBlocksView} from '../components/clothing-retro-desk';
import {ClothingFinishPicker} from '../components/clothing-color-desk';

const noop=()=>{},events:string[]=[],nodes=(element:any):any[]=>!element||typeof element!=='object'?[]:Array.isArray(element)?element.flatMap(nodes):[element,...nodes(element.props?.children),...nodes(element.props?.front),...nodes(element.props?.back)];
const controls=(element:any)=>nodes(element).filter(node=>node.type==='button'),denim=CLOTHING_LOOKS.find(look=>look.style==='Denim')!;
const cassette={looks:CLOTHING_LOOKS,visible:[denim],selected:'Tất cả',still:false,finish:'butter',onFinish:(id:string)=>events.push('finish:'+id),onSelect:(id:string)=>events.push('style:'+id),onOpen:(look:any)=>events.push('open:'+look.id)};
const buttons=controls(ClothingCassetteDeskView(cassette));buttons.find(button=>button.props['aria-label']==='Chọn gu tiếp theo trên băng cassette')!.props.onClick();assert.deepEqual(events.splice(0),['style:Denim']);
buttons.find(button=>button.props['aria-label']==='Từ băng gu xem '+denim.title)!.props.onClick();assert.deepEqual(events.splice(0),['open:'+denim.id]);
const empty=ClothingCassetteDeskView({...cassette,visible:[]});assert.equal(controls(empty).filter(button=>button.props.disabled).length,2);assert.equal(controls(empty).length,2);assert.match(renderToStaticMarkup(empty),/0 BỘ KHỚP BỘ LỌC/);
const choice=nodes(ClothingCassetteDeskView({...cassette,selected:'Denim'})).find(node=>node.type==='select');assert.equal(choice.props.value,'Denim');choice.props.onChange({target:{value:'Thanh lịch'}});assert.deepEqual(events.splice(0),['style:Thanh lịch']);
for(const finish of CLOTHING_RETRO_FINISHES){const picker=ClothingFinishPicker({selected:finish.id,onPick:id=>events.push(id),label:'Màu vật thể',finishes:CLOTHING_RETRO_FINISHES}),items=controls(picker);assert.equal(items.length,6);assert.equal(items.filter(button=>button.props['aria-pressed']).length,1);for(const button of items)button.props.onClick();assert.deepEqual(events.splice(0),CLOTHING_RETRO_FINISHES.map(finish=>finish.id));const selected=items.find(button=>button.props['aria-pressed'])!;assert.equal(selected.props.style['--desk-shell'],finish.shell);}

const board=(id:string,day:string):ClothingBoard=>({id,day,name:'Bộ '+id,note:'',occasion:'Đi học',selection:{...denim.selection}}),boards=[board('a','2026-10-19'),board('b','2026-10-19'),board('next','2026-10-25'),board('u','')],snapshot=JSON.stringify(boards);
const calendar={boards,catalog:CLOTHING_PIECES,still:false,activeDay:'2026-10-19',unplannedId:'u',finish:'cobalt',onFinish:noop,onOpen:(board:ClothingBoard)=>events.push('open:'+board.id),onPlan:(board:ClothingBoard,day?:string)=>events.push('plan:'+board.id+':'+(day||'original')),onDay:(day:string)=>events.push('day:'+day),onStep:(step:number)=>events.push('step:'+step),onUnplanned:(id:string)=>events.push('unplanned:'+id)};
const dated=ClothingDateBlocksView(calendar)!;
controls(dated).find(button=>button.props['aria-label']==='Mở bản phối theo ngày: Bộ b')!.props.onClick();assert.deepEqual(events.splice(0),['open:b']);
controls(dated).find(button=>button.props['aria-label']==='Đổi ngày mặc cho Bộ a')!.props.onClick();assert.deepEqual(events.splice(0),['plan:a:original']);
controls(dated).find(button=>button.props['aria-label']==='Chọn ngày mặc từ lịch cho Bộ u')!.props.onClick();assert.deepEqual(events.splice(0),['plan:u:2026-10-19']);assert.equal(boards[3].day,'','Choosing a date opens the review form; it has not saved a plan');
const daySelect=nodes(dated).find(node=>node.props?.['aria-label']==='Chọn ngày mặc trên lịch khối');assert.equal(daySelect.props.value,'2026-10-19');daySelect.props.onChange({target:{value:'2026-10-25'}});assert.deepEqual(events.splice(0),['day:2026-10-25']);
const reset=ClothingDateBlocksView({...calendar,activeDay:'removed',boards:boards.slice(2)});assert.match(renderToStaticMarkup(reset),/25\/10\/2026/);assert.doesNotMatch(renderToStaticMarkup(reset),/Mở bản phối theo ngày: Bộ a/);
const blank=ClothingDateBlocksView({...calendar,boards:[boards[3]]})!;assert.match(renderToStaticMarkup(blank),/Chưa có ngày mặc đã chọn/);controls(blank).find(button=>button.props['aria-label']==='Chọn ngày mặc từ lịch cho Bộ u')!.props.onClick();assert.deepEqual(events.splice(0),['plan:u:original']);assert.equal(controls(blank).length,1);
assert.equal(ClothingDateBlocksView({...calendar,boards:[]}),null);assert.equal(JSON.stringify(boards),snapshot);
const single=ClothingDateBlocksView({...calendar,boards:boards.slice(0,2)})!;assert.equal(controls(single).filter(button=>button.props.disabled).length,2);
for(const element of [dated,blank]){const physical=nodes(element).find(node=>node.props?.className==='clothing-date-blocks-surface');assert.equal(physical.props.still,false);assert.match(renderToStaticMarkup(element),/clothing-solid-edge edge-left/);}
let screens=0;
for(const finish of CLOTHING_RETRO_FINISHES)for(const dark of [false,true])for(const still of [false,true])for(const element of [
 <ClothingCassetteDeskView {...cassette} finish={finish.id} still={still}/>,
 <ClothingCassetteDeskView {...cassette} finish={finish.id} still={still} selected="Denim"/>,
 <ClothingCassetteDeskView {...cassette} finish={finish.id} still={still} visible={[]}/>,
 <ClothingDateBlocksView {...calendar} finish={finish.id} still={still}/>,
 <ClothingDateBlocksView {...calendar} finish={finish.id} still={still} activeDay="2026-10-25"/>,
 <ClothingDateBlocksView {...calendar} finish={finish.id} still={still} boards={[boards[3]]}/>
]){
 const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><div className={'clothing-os'+(still?' clothing-still':'')}>{element}</div></div>);screens++;assert.doesNotMatch(html,/undefined|NaN|Infinity|Lorem ipsum/);
 for(const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g))assert.ok(/aria-label=/.test(match[1])||match[2].replace(/<[^>]*>/g,'').trim().length);
 if(html.includes('clothing-cassette-reel-edge'))assert.equal((html.match(/class="clothing-cassette-reel-edge"/g)||[]).length,40);
}
assert.match(renderToStaticMarkup(<ClothingCassetteDesk {...cassette}/>),/STYLE TAPE/);assert.match(renderToStaticMarkup(<ClothingDateBlocks {...calendar}/>),/Thứ hai/);
console.log(JSON.stringify({retro_desk_screens:screens,browser_layout_tested:false}));
