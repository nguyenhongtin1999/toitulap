import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('chính sách quyền riêng tư có người vận hành và email hỗ trợ công khai, không còn chữ đang hoàn thiện',()=>{
 const cat=read('content/privacy-catalog.ts'),ui=read('components/privacy-information.tsx');
 assert.match(cat,/operatorName:'Nguyễn Hồng Tính'/);
 assert.match(cat,/supportEmail:'apptoitulap@gmail\.com'/);
 assert.match(ui,/<h2>Đơn vị vận hành & liên hệ<\/h2>/);
 assert.match(ui,/href=\{'mailto:'\+PRIVACY_PUBLICATION\.supportEmail\}/);
 assert.doesNotMatch(ui+cat,/đang hoàn thiện hồ sơ phát hành|Chưa công bố đầy đủ chủ thể vận hành|không phải xác nhận đã đủ điều kiện xét duyệt kho/);
});

test('nêu thời hạn bản khôi phục hạ tầng và cách yêu cầu xoá khi không đăng nhập được',()=>{
 const cat=read('content/privacy-catalog.ts'),ui=read('components/privacy-information.tsx');
 assert.match(cat,/giữ tối đa 30 ngày/);
 assert.match(ui,/Nếu không đăng nhập được để tự xoá tài khoản/);
 const gates=JSON.parse(read('release/readiness.json')).gates;
 assert.equal(gates.privacyOperatorAndContactConfirmed,true);
});

test('video YouTube, podcast Spotify: Điều khoản và Quyền riêng tư nói đủ những gì hai nơi đó yêu cầu',async()=>{
 const {TERMS_SECTIONS,TERMS_VERSION,TERMS_UPDATED_AT}=await import('../content/community-terms.ts'),{PRIVACY_DATA}=await import('../content/privacy-catalog.ts');
 // Điều khoản: câu đồng ý tuân theo Điều khoản YouTube và đường dẫn đúng địa chỉ YouTube nêu.
 const media=TERMS_SECTIONS.find(s=>s.id==='media'),said=media.body.join(' ');
 assert.match(said,/dịch vụ API của YouTube/);
 assert.match(said,/Khi dùng ứng dụng, bạn đồng ý tuân theo Điều khoản dịch vụ của YouTube/);
 assert.match(said,/không được họ bảo trợ/);
 assert.match(said,/muốn gỡ nội dung của mình .*mục Liên hệ/);
 assert.deepEqual(media.links.map(l=>l.href),['https://www.youtube.com/t/terms','https://www.spotify.com/legal/end-user-agreement/']);
 assert.match(read('components/community-safety-ui.tsx'),/s\.links&&<ul className="cs-terms-links">/);
 // Số thứ tự các mục liền nhau; ngày in ở đầu trang khớp phiên bản in ở cuối trang.
 TERMS_SECTIONS.forEach((s,i)=>assert.ok(s.title.startsWith(`${i+1}. `),s.title));
 assert.equal(TERMS_UPDATED_AT.split('/').reverse().join('-'),TERMS_VERSION);
 // Quyền riêng tư: tên dịch vụ API, dữ liệu gửi đi, cookie, cách chặn, chính sách của hai bên.
 const row=PRIVACY_DATA.find(r=>r.id==='media'),all=[row.data,row.use,row.place,row.control].join(' ');
 for(const word of ['YouTube API Services','địa chỉ IP','không lưu lịch sử xem, nghe','có thể đặt cookie','cài đặt trình duyệt','Chính sách quyền riêng tư của Google','của Spotify','Nguồn chính sách dịch vụ'])assert.ok(all.includes(word),word);
 for(const file of ['components/privacy-information.tsx','components/personal-menu.tsx'])for(const url of ['https://policies.google.com/privacy','https://www.spotify.com/legal/privacy-policy/'])assert.ok(read(file).includes(url),file+' '+url);
 assert.match(read('components/personal-menu.tsx'),/media: CirclePlay/);
});

test('những điều trang Quyền riêng tư nói về trình phát đúng với mã',()=>{
 const media=read('components/explore-media.tsx'),panels=read('components/explore-panels.tsx');
 // Không lưu, không gửi việc xem hay nghe đi đâu.
 for(const text of [media,panels])assert.doesNotMatch(text,/localStorage|appStorage|sessionStorage|indexedDB|sendBeacon|fetch\(/);
 // Máy chủ chỉ đặt một cookie, là cookie giữ phiên đăng nhập.
 const service=read('server/account-service.ts')+read('server/account-deletion.ts');
 assert.equal((service.match(/'Set-Cookie'/g)||[]).length,(service.match(/'Set-Cookie',sessionCookie\(/g)||[]).length);
 // Khung phát vẫn cho YouTube biết app nào đang phát.
 assert.match(media,/&origin=/);assert.match(media,/referrerPolicy="strict-origin-when-cross-origin"/);
});
