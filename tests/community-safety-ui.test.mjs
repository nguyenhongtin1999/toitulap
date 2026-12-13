import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const ui=read('components/community-safety-ui.tsx'),explore=read('components/home-explore.tsx'),groups=read('components/community-groups.tsx'),menu=read('components/personal-menu.tsx'),terms=read('content/community-terms.ts'),safety=read('server/community-safety.ts');

test('phiên bản điều khoản ở giao diện khớp máy chủ',()=>{
 const client=terms.match(/TERMS_VERSION='([^']+)'/)[1],server=safety.match(/COMMUNITY_TERMS_VERSION='([^']+)'/)[1];
 assert.equal(client,server);
});

test('bài viết và bình luận của người khác có nút báo cáo/chặn; bài của mình vẫn là nút xoá',()=>{
 for(const src of [explore,groups]){
  assert.match(src,/<SafetyMenuButton label=\{`Báo cáo hoặc chặn · bài của \$\{post\.author_name\}`\}/);
  assert.match(src,/<SafetyMenuButton label=\{`Báo cáo hoặc chặn · bình luận của \$\{c\.author_name\}`\}/);
  assert.match(src,/<SafetySheet target=\{safety\}/);
  assert.match(src,/\{terms\.gate\}/);
 }
 assert.match(explore,/post\.author_id===userId\?<button className="ex-icon" aria-label="Xóa bài viết của tôi"/);
});

test('bảng an toàn: báo cáo nội dung, báo cáo tài khoản, chặn có xác nhận, 5 lý do',()=>{
 assert.match(ui,/Báo cáo \{kindName\[target\.kind\]\}/);
 assert.match(ui,/Báo cáo tài khoản \{target\.authorName\}/);
 assert.match(ui,/<button type="button" role="listitem" className="cs-danger" onClick=\{\(\)=>setStep\('block'\)\}>/);
 assert.equal((ui.match(/\{id:'(spam|abuse|unsafe|privacy|other)',label:/g)||[]).length,5);
 assert.match(ui,/communityRequest\('\/blocks',owner,\{method:'POST'/);
 assert.match(ui,/Chúng tôi xem xét trong vòng \$\{TERMS_REVIEW_HOURS\} giờ/);
});

test('đồng ý điều khoản không bỏ qua được: phải tick ô và gửi phiên bản hiện hành',()=>{
 assert.match(ui,/disabled=\{!checked\|\|busy\}/);
 assert.match(ui,/body:JSON\.stringify\(\{version:TERMS_VERSION,accept:true\}\)/);
 assert.match(explore,/const publishPost=\(\)=>void terms\.withTerms\(/);
 assert.match(explore,/const publishComment=\(\)=>void terms\.withTerms\(/);
 assert.match(read('components/profile-home.tsx'),/audience!=='private'&&!await terms\.ensure\(\)/);
});

test('Cài đặt có danh sách người đã chặn và đọc được điều khoản; trang /dieu-khoan công khai',()=>{
 assert.match(menu,/<BlockedList owner=/);
 assert.match(menu,/Đọc Điều khoản & Quy tắc cộng đồng/);
 assert.match(read('app/dieu-khoan/page.tsx'),/<TermsInformation\/>/);
 assert.match(read('components/privacy-information.tsx'),/href="\/dieu-khoan"/);
 assert.match(terms,/Xâm hại, bóc lột hoặc tình dục hoá trẻ em/);
 assert.match(terms,/supportEmail/);
});
