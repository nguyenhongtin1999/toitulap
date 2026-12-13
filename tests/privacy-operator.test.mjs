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
