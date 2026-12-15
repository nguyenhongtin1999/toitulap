import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {SmartStart,type SmartStartState} from '../components/smart-start';
import {prepareQuickAction} from '../lib/quick-start.mjs';
import {quickSavedDestination,quickCopyReceipt} from '../lib/quick-receipt.mjs';
import type {PreparedQuick} from '../lib/quick-actions';

const at=Date.parse('2026-10-07T10:00:00Z');
const noop=()=>{},fail=()=>{throw new Error('Restoring a form cannot write or navigate');};
const render=(text:string,retained:SmartStartState,embedded=true)=>renderToStaticMarkup(<SmartStart embedded={embedded} presentation="inline" assistant tasks={[]} onTasks={fail} onOpen={fail} onDismiss={noop} now={new Date(at)} ready input="" onInput={fail} request={{text,at}} retained={retained}/>);
const state=(prepared:PreparedQuick,saved=false):SmartStartState=>({prepared,saved,error:'',status:saved?'Đã lưu nội dung.':'',undo:null,savedReminder:null});
const prepared=prepareQuickAction('Nhắc tôi mai 8h mang hồ sơ',new Date(at)) as PreparedQuick;
assert.equal(prepared.kind,'reminder');
if(prepared.kind!=='reminder')throw new Error('Expected reminder');
const edited={...prepared,title:'Mang hồ sơ đã sửa',time:'08:30'};
const unsaved=render('Nhắc tôi mai 8h mang hồ sơ',state(edited));
assert.match(unsaved,/Mang hồ sơ đã sửa/);assert.match(unsaved,/value="08:30"/);
assert.doesNotMatch(unsaved,/<fieldset disabled/);assert.match(unsaved,/Lưu lời nhắc/);
assert.match(unsaved,/data-saved="false">Chưa lưu · bạn có thể sửa/);
const saved=render('Nhắc tôi mai 8h mang hồ sơ',{...state(edited,true),savedRoute:quickSavedDestination(edited,{reminderId:'saved-r'})});
assert.match(saved,/<fieldset disabled=""/);assert.match(saved,/data-saved="true"/);assert.match(saved,/Đã lưu · Lịch/);
assert.match(saved,/Mở lời nhắc trong Lịch/);assert.doesNotMatch(saved,/>Lưu lời nhắc</);
const legacy=render('',{...state(edited,true),savedReminder:{id:'saved-r',title:edited.title,day:edited.day,time:edited.time,repeat:edited.repeat,active:true,ack:''}});
assert.match(legacy,/Mở lời nhắc trong Lịch/);assert.match(legacy,/Tải sang lịch điện thoại/);
for(const text of ['Soạn đồ du lịch 2 ngày','Dọn bếp']){
 const prepared=prepareQuickAction(text,new Date(at)) as PreparedQuick;
 assert.ok(['packing','home'].includes(prepared.kind));
 const saved=render(text,state(prepared,true));
 assert.match(saved,/<fieldset disabled=""/);assert.match(saved,prepared.kind==='home'?/Đã chọn · Nhà/:/Đã lưu · Soạn đồ/);
 assert.match(saved,prepared.kind==='home'?/Xem bước dọn Nhà/:/Mở danh sách Soạn đồ/);
 if(prepared.kind==='home')assert.match(saved,/Lựa chọn trong Nhà ở đã thay đổi/);
 assert.doesNotMatch(saved,/>Lưu &amp; mở danh sách<|>Mở các bước</);
}
const errored=render('Nhắc tôi mai 8h mang hồ sơ',{...state(edited),error:'Chưa lưu được. Nội dung vẫn được giữ.'});
assert.match(errored,/role="alert">Chưa lưu được/);assert.match(errored,/value="08:30"/);
for(const [text,kind,label,badge] of [
 ['Việc mai nộp bài','task','Mở việc vừa thêm','Đã lưu · Việc'],
 ['Ý tưởng góc đọc sách','note','Mở Ghi nhanh','Đã lưu · Ghi nhanh'],
 ['Mua sữa, trứng','shopping','Mở Cần mua','Đã lưu · Cần mua'],
 ['Chia 360k cho 3 người','bill','Xem bảng chia tiền trong Ví','Đã lưu · Ví'],
 ['Soạn tin báo trễ 15 phút','writing','Mở bản nháp trong Soạn lời','Đã lưu · Soạn lời'],
]){
 const prepared=prepareQuickAction(text,new Date(at)) as PreparedQuick;assert.equal(prepared.kind,kind);
 const saved=render(text,{...state(prepared,true),savedRoute:quickSavedDestination(prepared,{taskId:'saved-t'})});
 assert.ok(saved.includes(label));assert.ok(saved.includes(badge));assert.match(saved,/<fieldset disabled=""/);
}
const writing=prepareQuickAction('Soạn tin báo trễ 15 phút',new Date(at)) as PreparedQuick;
const copied=render('',{...state(writing),status:quickCopyReceipt('writing')});
assert.match(copied,/Chưa gửi tin nhắn và chưa lưu bản này/);assert.match(copied,/Chưa lưu · bạn có thể sửa/);
assert.match(copied,/>Lưu trong Soạn lời</);assert.doesNotMatch(copied,/<fieldset disabled/);
const route=render('',state(prepareQuickAction('Chuyển tiền cho bạn giúp tôi',new Date(at)) as PreparedQuick));
assert.match(route,/Mở công cụ/);assert.doesNotMatch(route,/Chưa lưu · bạn có thể sửa/);

let editableStates=0;
for(const [text,destination,label] of [
 ['Nhắc tôi mai 8h mang hồ sơ','Lịch','Lưu lời nhắc'],
 ['Việc mai nộp bài','Việc','Thêm vào Việc'],
 ['Ý tưởng góc đọc sách','Ghi nhanh','Lưu ghi chú'],
 ['Mua sữa, trứng','Cần mua','Thêm vào Cần mua'],
 ['Soạn đồ du lịch 2 ngày','Soạn đồ','Lưu &amp; mở danh sách'],
 ['Dọn bếp','Nhà ở','Chọn &amp; mở các bước'],
 ['Chia 360k cho 3 người','Ví','Lưu vào Ví'],
 ['Soạn tin báo trễ 15 phút','Soạn lời','Lưu trong Soạn lời'],
]){
 const prepared=prepareQuickAction(text,new Date(at)) as PreparedQuick;
 const html=render(text,state(prepared));
 assert.match(html,/class="quick-confirmation"/);assert.ok(html.includes('<strong>'+destination+'</strong>'));
 assert.ok(html.includes('>'+label+'</button>'));
 assert.doesNotMatch(html,/aria-invalid="true"/);assert.doesNotMatch(html,/<button[^>]+disabled=""[^>]*>/);
 if(prepared.kind==='writing'||prepared.kind==='bill'){assert.match(html,/Lưu tùy chọn vào/);assert.match(html,/class="quick-copy-actions"/);assert.match(html,/aria-label="Tải bản văn bản"/);}
 if(prepared.kind==='packing')assert.match(html,/maxLength="80"/);
 editableStates++;
}

const invalidForms:PreparedQuick[]=[
 {...edited,title:'',day:'',time:''},
 {...prepareQuickAction('Việc nộp bài',new Date(at)),title:'',day:'2026-02-30'} as PreparedQuick,
 {...prepareQuickAction('Ý tưởng góc đọc sách',new Date(at)),title:''} as PreparedQuick,
 {...prepareQuickAction('Mua sữa, trứng',new Date(at)),titles:['','  ']} as PreparedQuick,
 {...prepareQuickAction('Chia 360k cho 3 người',new Date(at)),amount:'',people:1.5} as PreparedQuick,
 {...prepareQuickAction('Soạn đồ du lịch 2 ngày',new Date(at)),title:'a'.repeat(81),context:{days:0,purpose:'personal',weather:'none',air:false}} as PreparedQuick,
 {...prepareQuickAction('Dọn bếp',new Date(at)),zone:'unknown'} as PreparedQuick,
 {...writing,draft:''} as PreparedQuick,
];
for(const prepared of invalidForms){
 const html=render('',state(prepared));
 assert.match(html,/aria-invalid="true"/);assert.match(html,/Sửa các ô được đánh dấu để lưu/);
 assert.match(html,/<button class="quick-(primary|secondary)" disabled="">(?:Lưu|Thêm|Chọn)/);
 for(const [,description] of html.matchAll(/aria-describedby="([^"]+)"/g))assert.ok(html.includes('id="'+description+'"'),'Each invalid field has its own readable description');
 assert.doesNotMatch(html,/undefined|NaN|Invalid Date/);
 assert.doesNotMatch(html,/<fieldset disabled/);
 editableStates++;
}
assert.doesNotMatch(saved,/quick-confirmation|aria-invalid="true"/);
const homeBill=render('',state(prepareQuickAction('Chia 360k cho 3 người',new Date(at)) as PreparedQuick),false);
assert.match(homeBill,/class="quick-copy-inline"/);assert.doesNotMatch(homeBill,/quick-confirmation|quick-prepared-actions/);
const homeInvalid=render('',state(invalidForms[0]),false);
assert.match(homeInvalid,/aria-invalid="true"/);assert.match(homeInvalid,/<button class="quick-primary" disabled="">Lưu lời nhắc/);
editableStates+=2;

// The conversation uses a preview by default. The editor's state belongs to
// SmartStart, so restoring an edited/saved snapshot cannot re-prepare a request.
const renderPreview=(retained:SmartStartState,ready=true)=>renderToStaticMarkup(<SmartStart embedded assistant tasks={[]} onTasks={fail} onOpen={fail} onDismiss={fail} now={new Date(at)} ready={ready} input="" onInput={fail} request={{text:'Original input must not replace edits',at}} retained={retained}/>);
let previewStates=0;
for(const text of ['Nhắc tôi mai 8h mang hồ sơ','Việc mai nộp bài','Ý tưởng góc đọc sách','Mua sữa, trứng','Soạn đồ du lịch 2 ngày','Dọn bếp','Chia 360k cho 3 người','Soạn tin báo trễ 15 phút','Chuyển tiền cho bạn giúp tôi']){
 const prepared=prepareQuickAction(text,new Date(at)) as PreparedQuick;
 for(const saved of [false,true])for(const theme of ['light','dark']){
  const html='<div class="iphone-shell" data-theme="'+theme+'">'+renderPreview({...state(prepared,saved),savedRoute:quickSavedDestination(prepared,{taskId:'saved-t',reminderId:'saved-r'})})+'</div>';
  assert.match(html,/class="quick-preparation-preview/);assert.doesNotMatch(html,/<fieldset|<textarea|Original input/);
  assert.doesNotMatch(html,/undefined|NaN|Invalid Date/);
  const card=['reminder','task','note','shopping','writing'].includes(prepared.kind);
  if(card){
   // Mẫu 121: a card with an editable date/time row, one save button and Sửa.
   assert.match(html,/class="quick-draft-card"/);
   if(saved){assert.doesNotMatch(html,/<input|<select/,'A saved draft is read-only');assert.match(html,/Đã lưu (?:vào|trong)/);assert.doesNotMatch(html,/Chỉ lưu khi bạn bấm/);}
   else{
    assert.match(html,/Bản chuẩn bị, chưa lưu/);assert.match(html,/>Sửa</);
    assert.equal((html.match(/class="quick-draft-primary"/g)||[]).length,1,'One save action');
    if(prepared.kind==='reminder'){assert.match(html,/type="date"/);assert.match(html,/type="time"/);assert.match(html,/<select class="quick-draft-native" aria-label="Nhắc lại"/);assert.match(html,/Lưu vào Lịch/);assert.match(html,/Chỉ lưu khi bạn bấm Lưu vào Lịch\./);assert.match(html,/Thứ (?:hai|ba|tư|năm|sáu|bảy)|Chủ nhật/);}
    else if(prepared.kind==='task')assert.match(html,/Ngày dự kiến/);
    else assert.doesNotMatch(html,/<input|<select/);
   }
  }else{
   assert.doesNotMatch(html,/<input/);
   assert.equal((html.match(/class="coach-open-action"/g)||[]).length,1,'Each preview has one main action');
   if(!saved&&prepared.kind!=='route')assert.match(html,/Chưa lưu · bạn có thể sửa/);
  }
  if(saved&&prepared.kind!=='route')assert.ok(html.includes(quickSavedDestination(prepared,{taskId:'saved-t',reminderId:'saved-r'})!.label));
  previewStates++;
 }
}
const editedPreview=renderPreview(state(edited));assert.match(editedPreview,/Mang hồ sơ đã sửa/);assert.match(editedPreview,/08:30/);assert.match(editedPreview,/Lưu vào Lịch/);
const copiedPreview=renderPreview({...state(writing),status:quickCopyReceipt('writing')});assert.match(copiedPreview,/Chưa gửi tin nhắn và chưa lưu bản này/);assert.match(copiedPreview,/Bản chuẩn bị, chưa lưu/);
for(const prepared of invalidForms){const html=renderPreview(state(prepared));assert.match(html,['reminder','task','note','shopping','writing'].includes(prepared.kind)?/class="quick-error"|aria-invalid="true"/:/Có mục cần sửa/);assert.doesNotMatch(html,/undefined|NaN|Invalid Date/);previewStates++;}
const loadingPreview=renderPreview(state(edited),false);assert.match(loadingPreview,/Đang mở nội dung/);assert.match(loadingPreview,/class="quick-draft-primary" disabled=""/);
console.log('13 restored draft states; '+editableStates+' editable/invalid forms; '+previewStates+' compact previews; explicit receipt destinations; no automatic record writes or navigation');
