import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const w=read('components/wellbeing-workspace.tsx'),help=read('components/mood-help.tsx'),cat=read('content/mood-catalog.ts'),peace=read('components/peace-corner.tsx');

test('Tâm trạng nhắc hỏi nhân viên y tế ở Công dụng & riêng tư và cuối mỗi bài cẩm nang',()=>{
 assert.match(w,/Tâm trạng không phải thiết bị y tế và không thay thế bác sĩ hay chuyên gia sức khoẻ tâm thần\. Khi cần tư vấn, chẩn đoán hoặc điều trị, hãy hỏi nhân viên y tế\./);
 assert.match(w,/Khi cần tư vấn, chẩn đoán hoặc điều trị, hãy hỏi bác sĩ hoặc nhân viên y tế\. Chọn điều phù hợp, có thể bỏ qua\./);
});

test('thẻ Cần hỗ trợ ngay: 115, Ngày Mai, 111 gọi trực tiếp, có ngày đối chiếu',()=>{
 assert.match(cat,/export const MOOD_HELPLINES_CHECKED='13\/12\/2026';/);
 assert.match(cat,/\{id:'115',name:'Cấp cứu 115',tel:'115'/);
 assert.match(cat,/\{id:'ngaymai',name:'Đường dây nóng Ngày Mai',tel:'0963061414',display:'096 306 1414',when:'13:00–20:30 · thứ Tư đến Chủ nhật'/);
 assert.match(cat,/\{id:'111',name:'Tổng đài quốc gia bảo vệ trẻ em',tel:'111',display:'111',when:'24\/7 · miễn phí'/);
 assert.match(help,/href=\{`tel:\$\{h\.tel\}`\}/);
 assert.match(help,/app không biết cuộc gọi đã kết nối và không gửi nội dung bạn viết cho tổng đài/);
});

test('lối vào thẻ hỗ trợ: trang chính, Cẩm nang, bài tìm hỗ trợ, Công dụng, Góc Bình Yên',()=>{
 assert.match(w,/className="mood-purpose-link mood-help-link" onClick=\{\(\)=>setPanel\('help'\)\}/);
 assert.match(w,/\{panel==='help'&&<MoodHelpLines heading=\{false\} onHealth=\{\(\)=>onOpen\('health'\)\}\/>\}/);
 assert.match(w,/<MoodHelpLines onHealth=\{\(\)=>onOpen\('health'\)\}\/><button className="mood-inline-action mood-help-guide"/);
 assert.match(w,/\{guide\.id==='hard'&&<MoodHelpLines compact\/>\}/);
 assert.match(w,/<PeaceCorner onHelp=\{\(\)=>setPanel\('help'\)\}\/>/);
 assert.match(peace,/Lòng nặng quá hoặc thấy không an toàn\? Xem số cần gọi/);
});

test('Góc Bình Yên: lưu ý giữ hơi, không gọi bài thở là chữa lành',()=>{
 assert.match(peace,/phases\.some\(ph => ph\.label === 'Giữ'\) && <p className="peace-breath-caution"/);
 assert.match(peace,/Bài này có phần giữ hơi\. Nếu chóng mặt, khó chịu hoặc khó thở, bỏ phần giữ và thở tự nhiên\./);
 assert.doesNotMatch(peace,/Hơi thở chữa lành/);
});

test('mỗi bài cẩm nang có nguồn riêng hoặc danh sách nguồn tham khảo chung',()=>{
 for(const id of ['stress','whomh'])assert.match(cat,new RegExp(`\\{id:'${id}',name:'[^']+',url:'https://www\\.(nhs\\.uk|who\\.int)/`));
 const withSource=(cat.match(/,source:'(who|nhs|wellbeing|stress|whomh)',target/g)||[]).length;
 assert.ok(withSource>=18,`có nguồn riêng: ${withSource}`);
 assert.match(w,/<details className="mood-guide-sources"><summary>Nguồn tham khảo chung<\/summary>/);
});

test('Sức khoẻ · Khẩn cấp có đường dây lắng nghe dùng chung dữ liệu với Tâm trạng',()=>{
 const h=read('components/health-workspace.tsx');
 assert.match(h,/<Section title="Khi cảm xúc quá nặng">/);
 assert.match(h,/MOOD_HELPLINES\.filter\(h=>h\.id!=='115'\)\.map/);
 assert.match(h,/href=\{`tel:\$\{h\.tel\}`\}/);
 assert.match(h,/onClick=\{\(\)=>onOpen\('mood'\)\}>Mở Tâm trạng<\/button>/);
 const gates=JSON.parse(read('release/readiness.json')).gates;
 assert.equal(gates.privacyUrlAccessibleWithoutLogin,true);
});
