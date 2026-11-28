import React from 'react';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {renderToStaticMarkup} from 'react-dom/server';
import {TodayFeatureCard,TodayHomeContent} from '../components/today-home';
import {TodaySuggestionCard} from '../components/today-suggestion-card';
import {RhythmHeader,RhythmPulse,RhythmSettingsForm} from '../components/today-rhythm';
import {todayChoiceDeck} from '../lib/today-choices';
import {RHYTHM_FEATURES} from '../content/today-rhythm';
import {emptyDayRhythm,rhythmContext,recordRhythmAnswer} from '../lib/day-rhythm.mjs';
import {emptyDiary,emptyFinance,emptyShopping,emptyPantry} from '../lib/everyday';
import {emptyHome,emptyPacking,emptyWriting,emptyReading,type LifeValues} from '../lib/life-tools';
import {emptyPets} from '../lib/pet-care.mjs';
import {emptyMoving} from '../lib/moving';
import {emptyClothing} from '../lib/clothing-records.mjs';
import type {RhythmPhase} from '../lib/day-rhythm-types';

const noop=()=>{},day='2026-10-06',at=Date.parse(day+'T06:30:00+07:00');
const values:LifeValues={diary:emptyDiary(),finance:emptyFinance(),shopping:emptyShopping(),pantry:emptyPantry(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting(),guides:emptyReading(),moving:emptyMoving(),papers:{version:1,updatedAt:0,items:[],dossiers:{}},clothing:emptyClothing() as LifeValues['clothing'],pets:emptyPets()};
const clocks:Record<RhythmPhase,string>={overnight:'03:00',early:'05:30',morning:'06:30',noon:'12:00',afternoon:'15:00',homeward:'17:30',evening:'20:00',winddown:'23:00',nightshift:'03:00',dayrest:'12:00'};
let states=0,clicks=0,saves=0;
const escape=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const walk=(element:any,callback:(element:any)=>void)=>{
 if(!React.isValidElement(element))return;
 callback(element);React.Children.forEach((element.props as any).children,child=>walk(child,callback));
};
for(const phase of Object.keys(RHYTHM_FEATURES) as RhythmPhase[]){
 const when=Date.parse(day+'T'+clocks[phase]+':00+07:00');let rhythm=emptyDayRhythm();
 if(phase==='nightshift')rhythm=recordRhythmAnswer(rhythm,'night-intent','shift',when,null,undefined);
 if(phase==='dayrest')rhythm.settings={...rhythm.settings,mode:'night',sleepAt:'08:00',wakeAt:'16:00'};
 const context=rhythmContext(when,rhythm);assert.equal(context.phase,phase);
  const deck=todayChoiceDeck(RHYTHM_FEATURES[phase],values,context,rhythm);
 const opened:any[]=[];
 for(const [index,feature] of deck.entries()){
  const tree=index===0?TodayFeatureCard({feature,onOpen:action=>opened.push(action),onSkip:noop}):TodaySuggestionCard({feature,onOpen:action=>opened.push(action)});
  const expected=feature.choices?.map(choice=>choice.action)||[feature.action];
  const start=opened.length;
  walk(tree,element=>{if(element.type==='button'&&element.props['data-choice-id']){element.props.onClick();clicks++;}});
  assert.deepEqual(opened.slice(start),expected,'Every visible choice opens the destination it describes');
 }
 for(const theme of ['light','dark']){
  const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={theme}><TodayHomeContent feature={deck[0]} priority={null} dateLabel="Th 3, 6/10" revision={0} onRefresh={noop} onSkip={noop} onHidePriority={noop} onOpen={noop} quiet={context.quiet} suggestions={deck.slice(1)} intro={<RhythmHeader context={context as any} preview={null} dateLabel="Th 3, 6/10" revision={0} onRefresh={noop} onPreview={noop} onSettings={noop}/>}/></div>);
  for(const feature of deck){
   assert.ok(html.includes('data-feature="'+escape(feature.key)+'"'),'All cards are present without expanding anything');
   for(const choice of feature.choices||[])assert.ok(html.includes('data-choice-id="'+escape(choice.id)+'"'),'All alternatives are visible, not just the first choice');
  }
  assert.doesNotMatch(html,/undefined|NaN|Thu gọn gợi ý|Xem thêm \d+ gợi ý|rhythm-more-toggle|Nhịp của tôi|Tiếp phần dang dở|Dùng nhanh/);
  assert.match(html,/Giờ sinh hoạt/);
  let buttonDepth=0;for(const match of html.matchAll(/<\/?button\b[^>]*>/g)){if(match[0].startsWith('</'))buttonDepth--;else{assert.equal(buttonDepth,0,'Buttons must not contain other buttons');buttonDepth++;}}assert.equal(buttonDepth,0);
  for(const [,src] of html.matchAll(/<img[^>]+src="([^"]+)"/g))await access(process.cwd()+'/public'+src);
  states++;
 }
}
for(const mode of ['general','student','worker','flexible','night'] as const)for(const filled of [false,true]){
 const value={...emptyDayRhythm().settings,mode,...(filled?{wakeAt:'06:00',sleepAt:'23:00',startAt:mode==='night'?'22:00':'07:00',endAt:mode==='night'?'06:00':'17:00',days:[1,2,3,4,5],commuteMinutes:25}:{})};
 const html=renderToStaticMarkup(<RhythmSettingsForm value={value} onSave={()=>{saves++;return true;}} onClose={noop} storageLabel="Lưu riêng trên trình duyệt này."/>);
 assert.equal((html.match(/type="time"/g)||[]).length,4);
 assert.equal((html.match(/aria-label="(?:Thứ \d|Chủ nhật)"/g)||[]).length,7);
 assert.match(html,/role="switch"/);assert.match(html,/Huỷ/);assert.match(html,/Lưu thay đổi/);
 for(const key of ['wakeAt','sleepAt','startAt','endAt'])assert.ok(html.includes('id="rhythm-time-'+key+'"'));
 // Footer follows the end of the scroll body, rather than being a child of it.
 assert.match(html,/rhythm-settings-storage[^>]*>[^<]*<\/p><\/div><div class="rhythm-settings-footer"/);
 assert.doesNotMatch(html,/undefined|NaN|Nhịp của tôi/);
 if(!filled)assert.equal((html.match(/type="time"[^>]+value=""/g)||[]).length,4);
 states++;
}
assert.equal(saves,0,'Rendering settings never persists a default schedule');
for(const status of ['empty','answered','skip','disabled','off']){
 let rhythm=emptyDayRhythm();if(status==='answered'||status==='skip')rhythm=recordRhythmAnswer(rhythm,'breakfast',status==='skip'?'skip':'eaten',at,null,undefined);
 if(status==='off')rhythm.settings.questions=false;
 const html=renderToStaticMarkup(<RhythmPulse rhythm={rhythm} day={day} question="breakfast" onSave={()=>true} onStats={noop} onSettings={noop} disabled={status==='disabled'} storageLabel="Lưu riêng trên trình duyệt này."/>);
 assert.doesNotMatch(html,/undefined|NaN/);if(status==='disabled')assert.match(html,/disabled/);if(status==='answered')assert.match(html,/Ăn rồi/);if(status==='skip')assert.match(html,/Đã bỏ qua/);
 states++;
}
console.log(JSON.stringify({semantic_ui_states:states,choice_clicks:clicks,images:'all local paths exist',browser_layout_tested:false}));
