import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {noticeRecord,noticeMarked,pruneNoticeRecords,addNoticeRecords,reminderSpoken,noticeLabel,lockNoticeGroups,NOTICE_MAX_RECORDS} from '../lib/notifications.mjs';

const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
const lock=readFileSync(new URL('../components/screen-lock.tsx',import.meta.url),'utf8');
const css=readFileSync(new URL('../app/globals.css',import.meta.url),'utf8');

test('gỡ hay xem thông báo hôm nay không ẩn thông báo cùng loại ngày mai (mã theo từng lần)',()=>{
  const dismissed=[noticeRecord({id:'notify-pack-2026-12-19'})];
  assert.equal(noticeMarked(dismissed,{id:'notify-pack-2026-12-19'}),true);
  assert.equal(noticeMarked(dismissed,{id:'notify-pack-2026-12-20'}),false);
  // Các thẻ trước đây dùng mã cố định nay có ngày hoặc phiên trong mã.
  for(const id of ['notify-pack','notify-capture-tray','notify-laundry-live','notify-focus-live','notify-day-complete'])assert.doesNotMatch(page,new RegExp(`id: "${id}"`),id);
  assert.match(page,/id: `notify-pack-\$\{noticeDay\}`/);
  assert.match(page,/id: `notify-capture-tray-\$\{noticeDay\}`, level: trayCount/);
  assert.match(page,/id: `notify-laundry-\$\{flowTimer\?\.id \?\? noticeDay\}`/);
  assert.match(page,/id: `notify-focus-\$\{focusSession\?\.id \?\? noticeDay\}`/);
  assert.match(page,/id: `notify-day-complete-\$\{noticeDay\}`/);
  assert.match(page,/id: `notify-task-\$\{nextPendingTask\.id\}-\$\{noticeDay\}`/);
});

test('nội dung tăng thì báo lại, giảm thì vẫn coi là đã xem',()=>{
  const read=[noticeRecord({id:'notify-capture-tray-2026-12-20',level:3})];
  assert.deepEqual(read,['notify-capture-tray-2026-12-20#3']);
  assert.equal(noticeMarked(read,{id:'notify-capture-tray-2026-12-20',level:3}),true);
  assert.equal(noticeMarked(read,{id:'notify-capture-tray-2026-12-20',level:2}),true);
  assert.equal(noticeMarked(read,{id:'notify-capture-tray-2026-12-20',level:5}),false);
  // Ghi lại thì thay bản ghi cũ cùng mã, không chồng thêm.
  assert.deepEqual(addNoticeRecords(read,[{id:'notify-capture-tray-2026-12-20',level:5}],{today:'2026-12-20'}),['notify-capture-tray-2026-12-20#5']);
  // Mã có dấu # nhưng không phải mức thì giữ nguyên là mã.
  assert.equal(noticeMarked(['notify-x#abc'],{id:'notify-x#abc'}),true);
});

test('danh sách đã xem, đã gỡ tự dọn: không quá 300 mục, bỏ mục cũ hơn 30 ngày, giữ thẻ đang hiện',()=>{
  const day=n=>new Date(Date.UTC(2026,0,1)+n*86400000).toISOString().slice(0,10);
  const many=Array.from({length:1200},(_,i)=>`notify-personal-r${i%4}-${day(Math.floor(i/4))}`);
  const visible=['notify-personal-r0-2026-01-01'];
  const pruned=pruneNoticeRecords([...many,'notify-personal-r0-2026-01-01',42,'',null],{visible,today:'2026-10-27'});
  assert.ok(pruned.length<=NOTICE_MAX_RECORDS,String(pruned.length));
  assert.ok(pruned.includes('notify-personal-r0-2026-01-01'),'thẻ đang hiện vẫn giữ dù cũ');
  assert.ok(pruned.every(r=>typeof r==='string'&&r));
  assert.equal(new Set(pruned).size,pruned.length);
  const cutoff=Date.parse('2026-10-27T00:00:00Z')-30*86400000;
  for(const r of pruned){if(r===visible[0])continue;assert.ok(Date.parse(r.match(/\d{4}-\d{2}-\d{2}/)[0]+'T00:00:00Z')>=cutoff,r);}
  // Mục không mang ngày chỉ bị bỏ khi quá 300, bỏ cái cũ nhất trước; thứ tự ghi giữ nguyên.
  const tickets=Array.from({length:320},(_,i)=>'notify-ticket-'+i);
  const kept=pruneNoticeRecords(tickets,{today:'2026-12-20'});
  assert.equal(kept.length,300);assert.equal(kept[0],'notify-ticket-20');assert.equal(kept.at(-1),'notify-ticket-319');
  // Dưới ngưỡng lưu của tài khoản (1.000 mục) với biên rộng.
  assert.ok(NOTICE_MAX_RECORDS<1000);
});

test('trang Thông báo dùng thư viện: dọn khi mở app, khi xem, khi gỡ và khi đánh dấu tất cả',()=>{
  assert.match(page,/import \{addNoticeRecords,lockNoticeGroups,noticeLabel,noticeMarked,pruneNoticeRecords\} from "\.\.\/lib\/notifications\.mjs";/);
  assert.match(page,/savedNotificationRead = pruneNoticeRecords\(JSON\.parse\(readNotifications\), \{ today: vietnamNow\(\)\.day \}\);/);
  assert.match(page,/savedNotificationDismissed = pruneNoticeRecords\(JSON\.parse\(dismissedNotifications\), \{ today: vietnamNow\(\)\.day \}\);/);
  assert.match(page,/const noticeRead = \(item: OSNotification\) => noticeMarked\(notificationRead, item\);/);
  assert.match(page,/const visibleNotifications = allOSNotifications\.filter\(\(item\) => !noticeMarked\(notificationDismissed, item\)\);/);
  assert.equal((page.match(/addNoticeRecords\(/g)||[]).length,3);
});

test('xem lời nhắc trong Thông báo là đánh dấu luôn trong Lịch, có Hoàn tác',()=>{
  assert.match(page,/reminder: \{ id: r\.id, occurrence: r\.occurrence, time: r\.time \}/);
  assert.match(page,/note:"Lời nhắc bạn đã chọn · chạm để xem trong Lịch"/);
  assert.doesNotMatch(page,/mở Lịch để đánh dấu đã xem/);
  assert.match(page,/const ackReminders = \(items: OSNotification\[\]\) => \{/);
  assert.match(page,/life\.set\("diary", \{ \.\.\.diary, updatedAt: Date\.now\(\), reminders: diary\.reminders\.map/);
  assert.match(page,/showUndoToast\("Đã đánh dấu tất cả là đã xem"/);
  assert.match(page,/<button type="button" className="ios-toast-action" onClick=\{runToastAction\}>\{toastAction\.label\}<\/button>/);
  assert.match(css,/\.ios-toast-action \{[^}]*min-height: 44px;/);
});

test('đọc thành tiếng đủ giờ, trễ và trạng thái',()=>{
  assert.equal(reminderSpoken('2026-12-17','19:30','2026-12-20'),'lúc 19:30 Thứ Năm 17/12, trễ 3 ngày');
  assert.equal(reminderSpoken('2026-12-20','08:00','2026-12-20'),'lúc 08:00 hôm nay');
  assert.equal(noticeLabel({title:'Họp nhóm đồ án',time:'2026-12-17 · 19:30',reminder:{id:'r',occurrence:'2026-12-17',time:'19:30'}},false,'2026-12-20'),'Mở Họp nhóm đồ án, lúc 19:30 Thứ Năm 17/12, trễ 3 ngày, chưa xem');
  assert.equal(noticeLabel({title:'3 việc trong Khay riêng',time:'Trên trình duyệt này'},true,'2026-12-20'),'Mở 3 việc trong Khay riêng, Trên trình duyệt này, đã xem');
  assert.match(page,/aria-label=\{noticeLabel\(item, read, noticeDay\)\}/);
});

test('màn khoá chỉ hiện nguồn và số lượng, không lộ tiêu đề hay ghi chú',()=>{
  const Icon=()=>null;
  const items=[
    {id:'a',target:'calendar',title:'Mua thuốc dị ứng',note:'Riêng tư',tone:'blue',Icon},
    {id:'b',target:'calendar',title:'Họp nhóm',note:'Riêng tư',tone:'blue',Icon},
    {id:'c',target:'incident',title:'Đang xử lý: bị lừa',note:'Riêng tư',tone:'coral',Icon},
  ];
  const groups=lockNoticeGroups(items,item=>item.id==='b',key=>({calendar:'Lịch',incident:'Xử lý sự cố'})[key]);
  assert.deepEqual(groups.map(g=>[g.id,g.title,g.note,g.read]),[['lock-calendar','Lịch','2 thông báo, 1 chưa xem',false],['lock-incident','Xử lý sự cố','1 thông báo',false]]);
  assert.ok(!JSON.stringify(groups).includes('thuốc')&&!JSON.stringify(groups).includes('lừa'));
  assert.equal(lockNoticeGroups([items[1]],()=>true,()=>'Lịch')[0].read,true);
  assert.match(page,/notifications=\{lockNotices\} total=\{visibleNotifications\.length\}/);
  assert.match(page,/if \(pendingLockNotificationId\.startsWith\("lock-"\)\) \{ setOverlay\("notifications"\); return; \}/);
  assert.match(lock,/<span>\{total \?\? notifications\.length\}<\/span>/);
});

test('mở trang đưa con trỏ vào trang, đóng thì trả về chỗ cũ, Tab không ra khỏi trang; số đầu nhóm không viết hoa',()=>{
  assert.match(page,/<h1 ref=\{noticeHeading\} tabIndex=\{-1\}>Thông báo<\/h1>/);
  assert.match(page,/onKeyDown=\{keepFocusInNotices\}/);
  assert.match(page,/noticeOpener\.current = document\.activeElement instanceof HTMLElement \? document\.activeElement : null;/);
  assert.match(css,/\.notifications-overlay \.notification-group > header > span \{ color: var\(--notice-muted\); font-size: 12px; font-weight: 650; letter-spacing: 0; text-transform: none; white-space: nowrap; \}/);
});
