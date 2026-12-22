import {MINI_APP_DIRECTORY} from '../content/mini-app-directory.ts';
import React, {act, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {parseHTML} from 'linkedom';
import assert from 'node:assert/strict';
import {QUICK_SET_LIMIT, QuickSet, searchQuickTools, type QuickToolGroup} from '../components/quick-set';
import {APP_LIBRARY_GROUPS} from '../lib/app-library';

const {window, document} = parseHTML('<html><body><main class="iphone-shell"><div class="account-underlay"><div id="root"></div></div></main></body></html>');
Object.assign(globalThis, {window, document, HTMLElement:window.HTMLElement, IS_REACT_ACT_ENVIRONMENT:true});
Object.defineProperty(document,'activeElement',{value:null,writable:true});
Object.assign(window.HTMLElement.prototype,{focus(){Object.defineProperty(document,'activeElement',{value:this,writable:true});},getClientRects:()=>[{}]});
Object.assign(window,{scrollTo(){},scrollX:0,scrollY:0});

// Danh sách thật của app: đủ mọi mini app, theo nhóm của Thư viện ứng dụng.
const byId = Object.fromEntries(MINI_APP_DIRECTORY.map(app => [app.id, app]));
const tools: QuickToolGroup[] = APP_LIBRARY_GROUPS.map(group => ({title:group.title, apps:group.ids.map(id => ({id, title:byId[id].title, short:byId[id].shortTitle, note:byId[id].subtitle, words:byId[id].keywords.join(' ')}))}));
const found = (query: string) => searchQuickTools(tools, query).flatMap(group => group.apps.map(tool => tool.id));
assert.equal(QUICK_SET_LIMIT, 4);
assert.equal(found('').length, MINI_APP_DIRECTORY.length);
assert.deepEqual(found('nhà'), ['homecare','laundry','moving','roommate'], 'gõ có dấu thì không ra "nhanh", "nhẩm"');
assert.ok(found('nha').includes('mentalMath') && found('nha').includes('homecare'), 'gõ không dấu thì bỏ qua dấu');
assert.deepEqual(found('giat do'), ['laundry']);
assert.deepEqual(found('Sức khỏe'), ['health'], 'dấu đặt kiểu cũ vẫn tìm ra');
assert.deepEqual(found('ghép'), ['roommate'], 'tìm được theo tên ngắn');
assert.deepEqual(found('wifi'), ['fixes'], 'không có trong tên thì tìm theo từ khoá');
assert.deepEqual(found('zzz'), []);

let log: string[] = [];
function Demo({start}:{start:string[]}) {
  const [picked, setPicked] = useState(start);
  return <QuickSet tools={tools} picked={picked} renderAppIcon={id => <i data-icon={id}/>}
    onToggle={id => { log.push('đổi ' + id); setPicked(list => list.includes(id) ? list.filter(item => item !== id) : [...list, id]); }}
    onReplace={(from, to) => { log.push(from + ' > ' + to); setPicked(list => list.map(item => item === from ? to : item)); }}/>;
}
const root = createRoot(document.getElementById('root')!);
await act(async () => root.render(<Demo start={['today','tasks','money','coach']}/>));
const all = (selector: string) => [...document.querySelectorAll(selector)] as HTMLElement[];
const slots = () => all('.quick-set-now .quick-set-name').map(node => node.textContent);
const tool = (name: string) => all('.quick-set-tool').find(node => node.textContent === name)!;
const click = async (node: Element) => { await act(async () => { node.dispatchEvent(new window.Event('click',{bubbles:true})); }); };

// Bốn ô ở trên theo đúng thứ tự đã chọn; mỗi công cụ là một nút, không lồng nút, không nút nào bị khoá.
assert.deepEqual(slots(), ['Hôm nay','Việc','Ví','Cò Vàng']);
assert.equal(all('.quick-set-tool').length, MINI_APP_DIRECTORY.length);
assert.equal(all('.quick-set button[disabled]').length, 0);
assert.equal(all('.quick-set button button').length, 0);
assert.deepEqual(all('.quick-set-tool[aria-pressed="true"]').map(node => node.textContent), ['Hôm nay','Việc','Ví','Cò Vàng']);
assert.match(document.querySelector('.quick-set-now')!.textContent!, /Đã đủ bốn\. Chạm công cụ khác bên dưới để đổi\./);
assert.match(document.querySelector('.quick-set-count')!.textContent!, /4\/4Đã chọn 4 trên 4 công cụ/);

// Đã đủ bốn: chạm công cụ mới thì hỏi thay công cụ nào; để sau thì không đổi gì.
await click(tool('Lịch'));
assert.deepEqual(log, []);
const dialog = () => document.querySelector('.quick-set-swap');
assert.match(dialog()!.textContent!, /Thay công cụ nào\?/);
assert.deepEqual([...dialog()!.querySelectorAll('.quick-set-slots button')].map(node => node.getAttribute('aria-label')), ['Thay Hôm nay bằng Lịch','Thay Việc bằng Lịch','Thay Ví bằng Lịch','Thay Cò Vàng bằng Lịch']);
await click([...dialog()!.querySelectorAll('button')].find(node => node.textContent === 'Để sau')!);
assert.equal(dialog(), null);
assert.deepEqual([log, slots()], [[], ['Hôm nay','Việc','Ví','Cò Vàng']]);

// Đổi: công cụ mới vào đúng chỗ công cụ cũ.
await click(tool('Lịch'));
await click(dialog()!.querySelector('button[aria-label="Thay Việc bằng Lịch"]')!);
assert.equal(dialog(), null);
assert.deepEqual([log, slots()], [['tasks > calendar'], ['Hôm nay','Lịch','Ví','Cò Vàng']]);

// Bỏ từ thẻ trên: ô trống hiện ra, tiêu điểm về tiêu đề thẻ; thêm lại thì không hỏi gì.
log = [];
await click(document.querySelector('.quick-set-now button[aria-label="Bỏ Ví khỏi Bộ nhanh"]')!);
assert.deepEqual([log, slots()], [['đổi money'], ['Hôm nay','Lịch','Cò Vàng','Còn trống']]);
assert.equal((document.activeElement as HTMLElement).id, 'quick-set-now-title');
assert.match(document.querySelector('.quick-set-now')!.textContent!, /Còn 1 chỗ trống\. Chạm công cụ bên dưới để thêm\./);
await click(tool('Giặt đồ'));
assert.equal(dialog(), null);
assert.deepEqual([log, slots()], [['đổi money','đổi laundry'], ['Hôm nay','Lịch','Cò Vàng','Giặt đồ']]);
// Chạm công cụ đang chọn trong lưới thì bỏ, kể cả khi đã đủ bốn.
await click(tool('Hôm nay'));
assert.deepEqual(slots(), ['Lịch','Cò Vàng','Giặt đồ','Còn trống']);
await act(async () => root.unmount());
console.log('Bộ nhanh: bốn ô theo thứ tự, đổi khi đã đủ, bỏ và thêm, ô tìm có dấu, không dấu và theo từ khoá đều đạt.');
