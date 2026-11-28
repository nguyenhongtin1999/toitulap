import test from 'node:test';
import assert from 'node:assert/strict';
import {hasHealthPreparation,healthFold,healthView,searchHealth,visitNoteText} from '../lib/health-os.mjs';

const apps=[{id:'insurance',title:'BHYT',note:'Giấy tờ & tra cứu'},{id:'daily',title:'Nhịp sống',note:'Sức khoẻ hằng ngày'}];
const guides=[{id:'card',title:'Thẻ BHYT điện tử',note:'VNeID và VssID',category:'BHYT',paragraphs:['Kiểm tra thông tin trước khi khám.']},{id:'sleep',title:'Giấc ngủ đều đặn',note:'Một khoảng nghỉ',category:'Sinh hoạt',paragraphs:['Dành thời gian thư giãn.']}];
test('Vietnamese search handles both spellings and uppercase',()=>{assert.equal(healthFold('SỨC KHỎE'),'suc khoe');assert.equal(healthFold('Sức khoẻ'),'suc khoe');assert.equal(healthFold('Điện Tử'),'dien tu');});
test('unknown views fall back to the health home',()=>{assert.equal(healthView('insurance',apps),'insurance');assert.equal(healthView('other',apps),'home');assert.equal(healthView(null,apps),'home');});
test('Spotlight searches app notes and guide paragraphs without diagnosing',()=>{assert.equal(searchHealth(apps,guides,'suc khoe').apps[0].id,'daily');assert.equal(searchHealth(apps,guides,'thu gian').guides[0].id,'sleep');assert.equal(searchHealth(apps,guides,'VNeID').guides[0].id,'card');});
test('category filters and no-results are deterministic',()=>{assert.deepEqual(searchHealth(apps,guides,'','BHYT').guides.map(g=>g.id),['card']);assert.equal(searchHealth(apps,guides,'vneid','Sinh hoạt').guides.length,0);assert.equal(searchHealth(apps,guides,'zzzz').guides.length,0);});
test('title matches precede incidental paragraph matches',()=>{const rows=[{...guides[1],paragraphs:['Thông tin BHYT']},guides[0]];assert.equal(searchHealth(apps,rows,'bhyt').guides[0].id,'card');});
test('blank visit notes remain visibly incomplete and are not medical documents',()=>{const text=visitNoteText({},'Khám thường',[]);assert.equal((text.match(/\(Chưa ghi\)/g)||[]).length,5);assert.match(text,/không phải hồ sơ bệnh án/);assert.match(text,/Không tự gửi/);});
test('text export preserves entered content and only selected checks',()=>{const text=visitNoteText({reason:'  Một câu hỏi thử  ',questions:'<script>demo</script>'},'Tái khám',['Mang phiếu hẹn']);assert.match(text,/Một câu hỏi thử/);assert.match(text,/<script>demo<\/script>/);assert.match(text,/• Mang phiếu hẹn/);assert.match(text,/giữ riêng/);});
test('exit guard covers note, each checklist and medication questions but not blank drafts',()=>{
 assert.equal(hasHealthPreparation({reason:'  '},{first:[],followup:[],remote:[]},[]),false);
 assert.equal(hasHealthPreparation({questions:'Câu hỏi thử'},{first:[]},[]),true);
 for(const id of ['first','followup','remote'])assert.equal(hasHealthPreparation({}, {[id]:['Mục thử']}, []),true);
 assert.equal(hasHealthPreparation({}, {first:[]}, ['Câu hỏi đã trao đổi']),true);
});
test('complete preparation export includes checked items across contexts and no invented answers',()=>{
 const text=visitNoteText({},'Khám thường',[],{otherContexts:[{title:'Tái khám',checks:['Mang phiếu hẹn']},{title:'Tư vấn từ xa',checks:[]}],medicineChecks:['Hỏi rõ cách dùng']});
 assert.match(text,/Khám thường:\n\n\(Chưa đánh dấu\)/);
 assert.match(text,/Tái khám:\n\n• Mang phiếu hẹn/);
 assert.match(text,/câu hỏi về thuốc/);
 assert.match(text,/• Hỏi rõ cách dùng/);
 assert.doesNotMatch(text,/Tư vấn từ xa:/);
 assert.equal((text.match(/\(Chưa ghi\)/g)||[]).length,5);
});
