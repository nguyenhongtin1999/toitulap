import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {CLOTHING_OCCASIONS,CLOTHING_PREPARE} from '../content/clothing-catalog';
import type {ClothingWeather} from '../lib/clothing-types';
import {CLOTHING_DAY_STATION_FINISHES,clothingOccasionMinute} from '../lib/clothing-day-station.mjs';
import {ClothingDayStation,ClothingDayStationView,ClothingDepartureFocus,ClothingDepartureFocusView} from '../components/clothing-day-station';
import {ClothingReadyCase} from '../components/clothing-departure';
import {ClothingFinishPicker} from '../components/clothing-color-desk';

const noop=()=>{},events:string[]=[],nodes=(element:any):any[]=>!element||typeof element!=='object'?[]:Array.isArray(element)?element.flatMap(nodes):[element,...nodes(element.props?.children),...nodes(element.props?.front),...nodes(element.props?.back)];
const controls=(element:any)=>nodes(element).filter(node=>node.type==='button');
const station={occasion:CLOTHING_OCCASIONS[0].id,weather:'Có thể mưa' as ClothingWeather,day:'2026-10-14',items:CLOTHING_OCCASIONS[0].checks,checked:[CLOTHING_OCCASIONS[0].checks[0],'removed'],still:false,index:0,finish:'cobalt',onLookbook:()=>events.push('lookbook'),onPrepare:()=>events.push('prepare'),onGuide:(id:string)=>events.push('guide:'+id),onTip:(index:number)=>events.push('tip:'+index),onFinish:(id:string)=>events.push('finish:'+id)};
for(const occasion of CLOTHING_OCCASIONS){
 const element=ClothingDayStationView({...station,occasion:occasion.id,items:occasion.checks,checked:[occasion.checks[0],'removed']})!,buttons=controls(element),html=renderToStaticMarkup(element);
 assert.match(html,/1\/3 điều trước buổi này/);assert.match(html,/14\/10\/2026/);assert.match(html,/Điều kiện do bạn chọn, không phải dự báo/);
 buttons.find(button=>button.props['aria-label']==='Đọc cẩm nang cho '+occasion.id)!.props.onClick();assert.deepEqual(events.splice(0),['guide:'+clothingOccasionMinute(occasion.id)!.guide]);
 buttons.find(button=>button.props['aria-label']==='Xem gợi ý 3 cho '+occasion.id)!.props.onClick();assert.deepEqual(events.splice(0),['tip:2']);
 buttons.find(button=>button.props.className==='clothing-primary')!.props.onClick();buttons.find(button=>button.props.className==='clothing-secondary')!.props.onClick();assert.deepEqual(events.splice(0),['lookbook','prepare']);
 assert.equal(nodes(element).filter(node=>node.type==='input').length,0,'The station summary cannot edit checks');
}
for(const finish of CLOTHING_DAY_STATION_FINISHES){
 const picker=ClothingFinishPicker({selected:finish.id,onPick:id=>events.push(id),label:'Màu vật thể',finishes:CLOTHING_DAY_STATION_FINISHES}),buttons=controls(picker);
 assert.equal(buttons.length,4);assert.equal(buttons.filter(button=>button.props['aria-pressed']).length,1);for(const button of buttons)button.props.onClick();assert.deepEqual(events.splice(0),CLOTHING_DAY_STATION_FINISHES.map(color=>color.id));
 assert.equal(ClothingDayStationView({...station,finish:finish.id})!.props.style['--station-shell'],finish.shell);
}
const checked=[CLOTHING_PREPARE[0]],before=JSON.stringify(checked),list=<ClothingReadyCase items={CLOTHING_PREPARE} checked={checked} still={false} onCheck={noop} onReset={noop}/>;
const focus={items:CLOTHING_PREPARE,checked,still:false,onCheck:(id:string)=>events.push('check:'+id),onReset:()=>events.push('reset'),list,onMix:()=>events.push('mix'),selectedId:CLOTHING_PREPARE[2],all:false,finish:'peach',onPick:(id:string)=>events.push('pick:'+id),onStep:(step:number)=>events.push('step:'+step),onPending:()=>events.push('pending'),onMode:()=>events.push('mode'),onFinish:(id:string)=>events.push('finish:'+id)};
const element=ClothingDepartureFocusView(focus)!,buttons=controls(element),input=nodes(element).find(node=>node.type==='input')!;
assert.equal(input.props.type,'checkbox');assert.equal(input.props.checked,false);assert.equal(input.props['aria-label'],'Tự kiểm tra: '+CLOTHING_PREPARE[2]);input.props.onChange();assert.deepEqual(events.splice(0),['check:'+CLOTHING_PREPARE[2]]);
buttons.find(button=>button.props['aria-label']==='Xem mục chuẩn bị trước')!.props.onClick();buttons.find(button=>button.props['aria-label']==='Xem mục chuẩn bị tiếp theo')!.props.onClick();assert.deepEqual(events.splice(0),['step:-1','step:1']);
const select=nodes(element).find(node=>node.type==='select')!;assert.equal(select.props.value,CLOTHING_PREPARE[2]);select.props.onChange({target:{value:CLOTHING_PREPARE[4]}});assert.deepEqual(events.splice(0),['pick:'+CLOTHING_PREPARE[4]]);
buttons.find(button=>button.props.className==='clothing-primary clothing-full')!.props.onClick();assert.deepEqual(events.splice(0),['pending']);
buttons.find(button=>button.props['aria-label']==='Xem hộp kiểm tra đầy đủ')!.props.onClick();assert.deepEqual(events.splice(0),['mode']);
const footer=nodes(element).find(node=>node.props?.className==='clothing-focus-footer');controls(footer)[0].props.onClick();controls(footer)[1].props.onClick();assert.deepEqual(events.splice(0),['mix','reset']);assert.equal(JSON.stringify(checked),before);
const marked=ClothingDepartureFocusView({...focus,checked:[...checked,CLOTHING_PREPARE[2]]})!;assert.equal(nodes(marked).find(node=>node.type==='input').props.checked,true);assert.equal(nodes(marked).find(node=>node.type==='select').props.value,CLOTHING_PREPARE[2],'Marking does not advance the selected item');
const single=ClothingDepartureFocusView({...focus,items:[CLOTHING_PREPARE[2]],checked:[]})!;assert.equal(controls(single).filter(button=>button.props.disabled).length,2);assert.match(renderToStaticMarkup(single),/Mục chưa kiểm tra còn lại đang ở đây/);assert.equal(controls(single).some(button=>button.props.className==='clothing-primary clothing-full'),false);
const complete=ClothingDepartureFocusView({...focus,checked:[...CLOTHING_PREPARE,'removed']})!;assert.match(renderToStaticMarkup(complete),/value="6" max="6"/);assert.match(renderToStaticMarkup(complete),/Đã tự kiểm tra tất cả các mục/);assert.equal(controls(complete).some(button=>button.props.className==='clothing-primary clothing-full'),false);
assert.equal(ClothingDepartureFocusView({...focus,items:[]}),null);
const all=ClothingDepartureFocusView({...focus,all:true})!;assert.match(renderToStaticMarkup(all),/clothing-ready-case/);assert.doesNotMatch(renderToStaticMarkup(all),/clothing-focus-console/);assert.equal((renderToStaticMarkup(all).match(/type="checkbox"/g)||[]).length,6);
controls(all).find(button=>button.props['aria-label']==='Chuyển sang chuẩn bị từng bước')!.props.onClick();assert.deepEqual(events.splice(0),['mode']);

let screens=0;
const verify=(element:React.ReactNode,dark:boolean,still:boolean)=>{
 const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><div className={'clothing-os'+(still?' clothing-still':'')}>{element}</div></div>);screens++;
 assert.doesNotMatch(html,/undefined|NaN|Infinity|Lorem ipsum/);
 for(const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g))assert.ok(/aria-label=/.test(match[1])||match[2].replace(/<[^>]*>/g,'').trim().length);
};
for(const finish of CLOTHING_DAY_STATION_FINISHES)for(const dark of [false,true])for(const still of [false,true]){
 for(const occasion of CLOTHING_OCCASIONS)for(const weather of ['Chưa chọn','Nóng','Có thể mưa','Phòng máy lạnh','Se lạnh'] as ClothingWeather[]){
  const view=<ClothingDayStationView {...station} occasion={occasion.id} items={occasion.checks} weather={weather} day={weather==='Chưa chọn'?'':station.day} index={2} finish={finish.id} still={still}/>;verify(view,dark,still);
 }
 for(const data of [{checked:[],all:false},{checked,all:false},{checked:CLOTHING_PREPARE,all:false},{checked,all:true},{checked:[],all:false,items:[CLOTHING_PREPARE[2]]}])verify(<ClothingDepartureFocusView {...focus} {...data} finish={finish.id} still={still}/>,dark,still);
}
assert.match(renderToStaticMarkup(<ClothingDayStation {...station}/>),/clothing-station-flaps/);assert.match(renderToStaticMarkup(<ClothingDepartureFocus {...focus}/>),/Tự kiểm tra: Thử ngồi, đứng và bước đi/);
console.log(JSON.stringify({day_station_and_focus_screens:screens,exact_guide_and_check_callbacks:true,browser_layout_tested:false}));
