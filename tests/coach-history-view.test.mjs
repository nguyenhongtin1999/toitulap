import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreCoachHistory,COACH_WELCOME} from '../lib/coach-history.mjs';
import {coachHistoryItems,filterCoachHistory,groupCoachHistory} from '../lib/coach-history-view.mjs';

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
