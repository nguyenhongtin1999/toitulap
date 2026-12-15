import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreCoachHistory,COACH_WELCOME} from '../lib/coach-history.mjs';
import {coachHighlight,coachHistoryItems,filterCoachHistory,groupCoachHistory} from '../lib/coach-history-view.mjs';

test('search finds a retained middle message after reload, without indexing unsent drafts',()=>{
 const saved={conversations:[{id:'middle',updatedAt:1000,messages:[{id:1,role:'assistant',text:COACH_WELCOME},{id:10,role:'user',text:'Chuẩn bị cho ngày mai'},{id:11,role:'assistant',text:'ĐỔI LỊCH hẹn nộp hồ sơ tại trường'},{id:12,role:'user',text:'Cảm ơn'},{id:13,role:'assistant',text:'Mở công cụ để xem lại.'}]}],activeId:'middle',drafts:{middle:'Nội dung chưa gửi rất riêng'}};
 const restored=restoreCoachHistory(JSON.stringify(saved)),items=coachHistoryItems(restored.conversations),before=JSON.stringify(restored);
 const result=filterCoachHistory(items,'doi lich');
 assert.equal(result.length,1);assert.equal(result[0].id,'middle');assert.match(result[0].preview,/ĐỔI LỊCH/);
 assert.equal(filterCoachHistory(items,'nội dung chưa gửi').length,0);
 assert.equal(filterCoachHistory(items,COACH_WELCOME).length,0);
 assert.equal(JSON.stringify(restored),before,'Searching never rewrites saved history');
});

test('search exposes matching answer steps and preserves legacy title/preview-only items',()=>{
 const items=coachHistoryItems([{id:'answer',updatedAt:1000,messages:[{id:10,role:'user',text:'Chuẩn bị'},{id:11,role:'assistant',text:'Chọn một bước.',detail:{title:'Cần kiểm tra',steps:['x '.repeat(100)+'Đối chiếu hóa đơn tiền điện'],choices:[]}}]}]);
 assert.match(filterCoachHistory(items,'hoa don')[0].preview,/hóa đơn/);
 assert.equal(filterCoachHistory([{id:'old',title:'Đã lưu',preview:'Giấy tờ',updatedAt:1000}],'giay to')[0].id,'old');
 assert.equal(filterCoachHistory(items,'không có').length,0);
 assert.strictEqual(filterCoachHistory(items,'   '),items);
});

test('date groups follow Vietnam midnight, including month boundaries, and keep newest first',()=>{
 const at=Date.parse('2026-10-01T00:05:00+07:00'),times=['2026-09-30T23:59:00+07:00','2026-10-01T00:02:00+07:00','2026-09-25T12:00:00+07:00','2026-09-24T12:00:00+07:00','2026-10-01T00:04:00+07:00'];
 const items=times.map((time,index)=>({id:String(index),updatedAt:Date.parse(time)})),before=JSON.stringify(items);
 assert.deepEqual(groupCoachHistory(items,at).map(group=>[group.id,group.items.map(item=>item.id)]),[['today',['4','1']],['yesterday',['0']],['week',['2']],['older',['3']]]);
 assert.equal(JSON.stringify(items),before);
});

test('history items carry what the preview card shows (mẫu 162)',()=>{
 const [item]=coachHistoryItems([{id:'bill',updatedAt:1000,messages:[{id:1,role:'assistant',text:COACH_WELCOME},{id:10,role:'user',text:'Xem tiền và khoản chi cần chú ý'},{id:11,role:'assistant',text:'Còn 3 ngày, khoảng 420 nghìn.',detail:{title:'Tiền điện đến hạn 18/12',mode:'review',sourceIds:['coach','money'],steps:[],followUps:[],actions:[],at:1000}},{id:12,role:'user',text:'Cảm ơn'},{id:13,role:'assistant',text:'Không có gì.'}]}]);
 assert.equal(item.count,4,'The welcome line is not counted');
 assert.equal(item.question,'Cảm ơn');assert.equal(item.answer,'Không có gì.');
 assert.equal(item.mode,undefined,'Mode, title and tool come from the latest answer only');
 const [detailed]=coachHistoryItems([{id:'bill',updatedAt:1000,messages:[{id:10,role:'user',text:'Xem tiền'},{id:11,role:'assistant',text:'Còn 3 ngày.',detail:{title:'Tiền điện đến hạn 18/12',mode:'review',sourceIds:['coach','money'],steps:[],followUps:[],actions:[],at:1000}}]}]);
 assert.deepEqual([detailed.mode,detailed.answerTitle,detailed.toolId,detailed.question,detailed.count],['review','Tiền điện đến hạn 18/12','money','Xem tiền',2]);
 const [action]=coachHistoryItems([{id:'a',updatedAt:1,messages:[{id:10,role:'user',text:'Mở lịch'},{id:11,role:'assistant',text:'Mở Lịch.',action:{label:'Mở Lịch',appId:'calendar'}}]}]);
 assert.equal(action.toolId,'calendar');
});

test('search highlights ignore case and Vietnamese marks, and keep the original text',()=>{
 assert.deepEqual(coachHighlight('Tiền điện, tiền phòng','tien'),[['Tiền',true],[' điện, ',false],['tiền',true],[' phòng',false]]);
 assert.deepEqual(coachHighlight('Đổi lịch hẹn','DOI LICH'),[['Đổi lịch',true],[' hẹn',false]]);
 assert.deepEqual(coachHighlight('Không khớp','xyz'),[['Không khớp',false]]);
 assert.deepEqual(coachHighlight('Giữ nguyên','  '),[['Giữ nguyên',false]]);
 const text='Soạn tin cho chủ trọ xin dời ngày';
 assert.equal(coachHighlight(text,'chu tro').map(([part])=>part).join(''),text);
});

test('typed accents narrow the search; no accents still finds every spelling',()=>{
 const items=[{id:'money',title:'Tiền điện',preview:'Còn 420 nghìn',updatedAt:3},{id:'meal',title:'Bữa tiện nhất',preview:'Mua gần nhà',updatedAt:2},{id:'safe',title:'Ưu tiên an toàn',preview:'Gọi người thân',updatedAt:1}];
 assert.deepEqual(filterCoachHistory(items,'tiền').map(item=>item.id),['money']);
 assert.deepEqual(filterCoachHistory(items,'TIỀN').map(item=>item.id),['money'],'Case still does not matter');
 assert.deepEqual(filterCoachHistory(items,'tien').map(item=>item.id),['money','meal','safe']);
 assert.deepEqual(filterCoachHistory(items,'đien').map(item=>item.id),[],'đ counts as a typed accent');
 assert.deepEqual(coachHighlight('Ưu tiên tiền','tiền'),[['Ưu tiên ',false],['tiền',true]]);
 assert.deepEqual(coachHighlight('Ưu tiên tiền','tien'),[['Ưu ',false],['tiên',true],[' ',false],['tiền',true]]);
});
