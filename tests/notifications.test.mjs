import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {noticeRecord,noticeMarked,pruneNoticeRecords,addNoticeRecords,reminderSpoken,noticeLabel,lockNoticeGroups,NOTICE_MAX_RECORDS,alertNotices,alertCategory,dueWhen,reminderTime,byUrgency,NOTICE_CATEGORIES,NOTICE_TYPES,NOTICE_LEVELS,noticeSettings,validNoticeSettings,noticeWithLevel,noticeWithType,noticeTypesOn,noticeTypesTotal,snoozeRecord,snoozedUntil,snoozeEndedAt,pruneSnoozes,snoozeChoices,lockNoticeRows,bellUnread,islandNotice,removeNoticeRecords} from '../lib/notifications.mjs';

const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
const lock=readFileSync(new URL('../components/screen-lock.tsx',import.meta.url),'utf8');
const css=readFileSync(new URL('../app/globals.css',import.meta.url),'utf8');

test('gỡ hay xem thông báo hôm nay không ẩn thông báo cùng loại ngày mai (mã theo từng lần)',()=>{
  const dismissed=[noticeRecord({id:'notify-pack-2026-12-19'})];
  assert.equal(noticeMarked(dismissed,{id:'notify-pack-2026-12-19'}),true);
  assert.equal(noticeMarked(dismissed,{id:'notify-pack-2026-12-20'}),false);
  // Các thẻ trước đây dùng mã cố định nay có ngày hoặc phiên trong mã.
  for(const id of ['notify-pack','notify-capture-tray','notify-laundry-live','notify-focus-live'])assert.doesNotMatch(page,new RegExp(`id: "${id}"`),id);
  assert.match(page,/id: `notify-pack-\$\{noticeDay\}`/);
  assert.match(page,/id: `notify-capture-tray-\$\{noticeDay\}`, level: trayCount/);
  assert.match(page,/id: `notify-laundry-\$\{flowTimer\?\.id \?\? noticeDay\}`/);
  assert.match(page,/id: `notify-focus-\$\{focusSession\?\.id \?\? noticeDay\}`/);
  assert.match(page,/id: `notify-suggest-\$\{suggestedTask\.id\}-\$\{noticeDay\}`, quiet: true/);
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
  assert.match(page,/import \{addNoticeRecords,alertNotices,bellUnread,byUrgency,islandNotice,lockNoticeRows,NOTICE_SETTINGS_KEY,NOTICE_SNOOZE_KEY,noticeLabel,noticeMarked,noticeSettings,pruneNoticeRecords,pruneSnoozes,reminderTime,removeNoticeRecords,snoozeChoices,snoozedUntil\} from "\.\.\/lib\/notifications\.mjs";/);
  assert.match(page,/savedNotificationRead = pruneNoticeRecords\(JSON\.parse\(readNotifications\), \{ today: vietnamNow\(\)\.day \}\);/);
  assert.match(page,/savedNotificationDismissed = pruneNoticeRecords\(JSON\.parse\(dismissedNotifications\), \{ today: vietnamNow\(\)\.day \}\);/);
  assert.match(page,/const visibleNotifications = allOSNotifications\.filter\(\(item\) => !noticeMarked\(notificationDismissed, item\) && !snoozedUntil\(noticeSnoozes, item\.id, now\.getTime\(\)\)\);/);
  assert.equal((page.match(/addNoticeRecords\(/g)||[]).length,4);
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
  assert.match(page,/notifications=\{lockNotices\} total=\{lockable\.length\}/);
  assert.match(page,/if \(pendingLockNotificationId\.startsWith\("lock-"\)\) \{ openNotifications\(\); return; \}/);
  assert.match(lock,/<span>\{total \?\? notifications\.length\}<\/span>/);
});

test('mở trang đưa con trỏ vào trang, đóng thì trả về chỗ cũ, Tab không ra khỏi trang; số đầu nhóm không viết hoa',()=>{
  assert.match(page,/<h1 ref=\{noticeHeading\} tabIndex=\{-1\}>Thông báo<\/h1>/);
  assert.match(page,/onKeyDown=\{keepFocusInNotices\}/);
  assert.match(page,/noticeOpener\.current = document\.activeElement instanceof HTMLElement \? document\.activeElement : null;/);
  assert.match(css,/\.notifications-overlay \.notification-group > header > span \{ color: var\(--notice-muted\); font-size: 12px; font-weight: 650; letter-spacing: 0; text-transform: none; white-space: nowrap; \}/);
});

const day='2026-12-20';
const alerts=[
  {id:'money:lan-debt',app:'money',title:'Lan hẹn trả',detail:'500.000 ₫',view:'wallet:debts',days:-2},
  {id:'money:internetbill',app:'money',title:'Internet',detail:'230.000 ₫',days:-1},
  {id:'pantry',app:'meal',title:'2 món tới ngày đã ghi',detail:'Mở tủ đồ ăn để kiểm tra lại',view:'pantry',days:-2},
  {id:'health:doses',app:'health',title:'Còn 2/2 liều thuốc hôm nay',detail:'Sổ sức khoẻ',days:0},
  {id:'people:p1',app:'people',title:'Sinh nhật Linh',detail:'tròn 26 tuổi',days:0},
  {id:'people:checkin',app:'people',title:'Hỏi thăm Linh',detail:'Lâu rồi chưa liên lạc',days:0},
  {id:'growth',app:'growth',title:'3 thẻ cần ôn',detail:'Học & mục tiêu',days:0},
  {id:'reflect:year',app:'reflect',title:'Tổng kết năm 2026',detail:'',days:0},
  {id:'pets:r1',app:'pets',title:'Tiêm dại · Mimi',detail:'Lịch chăm thú cưng',days:2},
  {id:'pets:r2',app:'pets',title:'Tẩy giun · Mimi',detail:'Lịch chăm thú cưng',days:5},
  {id:'documents:ins',app:'documents',title:'Gia hạn bảo hiểm sức khoẻ',detail:'Bảo Việt',days:6},
  {id:'garage:wave',app:'transport',title:'Bảo hiểm bắt buộc · Wave',detail:'Hết hạn 27/12',days:7},
  {id:'chores',app:'homecare',title:'2 việc nhà đến hạn',detail:'Lau nhà, Giặt rèm',days:-4},
];

test('Thông báo lấy đủ mốc tới hạn từ "Cần để ý": đúng loại bật sẵn, đúng khoảng ngày, gộp từ 3 mục',()=>{
  assert.equal(alertCategory('people:checkin'),'checkin');assert.equal(alertCategory('people:x'),'people');assert.equal(alertCategory('payments:soon'),'money');assert.equal(alertCategory('garage:a'),'transport');assert.equal(alertCategory('unknown'),null);
  for(const off of ['checkin','growth','reflect'])assert.equal(NOTICE_CATEGORIES[off].on,false,off);
  const tasks=[{id:'t1',text:'Nộp hồ sơ thực tập',dueOn:'2026-12-16'},{id:'t2',text:'Làm slide',dueOn:'2026-12-19'},{id:'t3',text:'Đọc sách'},{id:'t4',text:'Sau này',dueOn:'2026-12-25'}];
  const list=alertNotices({alerts,tasks,today:day});
  const titles=list.map(n=>n.title);
  for(const t of ['Lan hẹn trả','Internet','2 món tới ngày đã ghi','Còn 2/2 liều thuốc hôm nay','Sinh nhật Linh','Tiêm dại · Mimi','Gia hạn bảo hiểm sức khoẻ','Bảo hiểm bắt buộc · Wave','2 việc nhà đến hạn','Nộp hồ sơ thực tập','Làm slide'])assert.ok(titles.includes(t),t);
  // Tắt sẵn, ngoài khoảng ngày, việc chưa tới hạn hoặc không có hạn: không vào.
  for(const t of ['Hỏi thăm Linh','3 thẻ cần ôn','Tổng kết năm 2026','Tẩy giun · Mimi','Đọc sách','Sau này'])assert.ok(!titles.includes(t),t);
  // Bật lại một loại tắt sẵn.
  assert.ok(alertNotices({alerts,today:day,enabled:{growth:true}}).some(n=>n.title==='3 thẻ cần ôn'));
  const debt=list.find(n=>n.title==='Lan hẹn trả');
  assert.equal(debt.id,'notify-alert-money:lan-debt-2026-12-18');assert.equal(debt.group,'Bây giờ');assert.equal(debt.time,'Thứ Sáu 18/12');assert.equal(debt.late,2);assert.equal(debt.level,3001);
  assert.deepEqual(debt.launch,{kind:'app',app:'money',view:'wallet:debts'});
  const vet=list.find(n=>n.title==='Tiêm dại · Mimi');assert.equal(vet.group,'Nhắc nhẹ');assert.equal(vet.time,'Còn 2 ngày · Thứ Ba 22/12');assert.equal(vet.late,0);assert.equal(vet.level,1001);
  const job=list.find(n=>n.title==='Nộp hồ sơ thực tập');assert.equal(job.id,'notify-alert-task:t1-2026-12-16');assert.deepEqual(job.launch,{kind:'task',id:'t1'});assert.equal(job.late,4);
  assert.equal(list.find(n=>n.title==='2 việc nhà đến hạn').level,3002);
  // Từ 3 mục cùng loại thì gộp: một thẻ, mở ứng dụng; nhiều hơn thì chưa xem lại.
  const three=alertNotices({alerts:[...alerts,{id:'money:rent',app:'money',title:'Tiền nhà',detail:'3.000.000 ₫',days:0}],today:day});
  const money=three.filter(n=>n.category==='money');
  assert.equal(money.length,1);assert.equal(money[0].title,'3 mục Ví cần xem');assert.equal(money[0].detail,'Lan hẹn trả, Internet…');
  assert.equal(money[0].id,'notify-alert-group-money-2026-12-18');assert.equal(money[0].level,3003);assert.deepEqual(money[0].launch,{kind:'app',app:'money'});
});

test('giờ dễ đọc, nhãn trễ và thứ tự theo độ gấp',()=>{
  assert.deepEqual(dueWhen(-3,day),{time:'Thứ Năm 17/12',late:3});
  assert.deepEqual(dueWhen(0,day),{time:'Hôm nay',late:0});
  assert.deepEqual(dueWhen(1,day),{time:'Ngày mai',late:0});
  assert.deepEqual(dueWhen(7,day),{time:'Còn 7 ngày · Chủ Nhật 27/12',late:0});
  assert.deepEqual(reminderTime('2026-12-17','19:30',day),{time:'Thứ Năm 17/12 · 19:30',late:3,days:-3});
  assert.deepEqual(reminderTime('2026-12-20','08:00',day),{time:'Hôm nay · 08:00',late:0,days:0});
  const order=byUrgency([{n:'a',days:0,minute:600},{n:'b',days:-3},{n:'c'},{n:'d',days:-8},{n:'e',days:0,minute:480}]).map(i=>i.n);
  assert.deepEqual(order,['d','b','c','e','a']);
  assert.equal(noticeLabel({title:'Internet',time:'Thứ Bảy 19/12',late:1},false,day),'Mở Internet, Thứ Bảy 19/12, trễ 1 ngày, chưa xem');
});

test('trang Thông báo: nguồn chung với Xem nhanh, gợi ý không đếm, giờ yên lặng, mở đúng chỗ',()=>{
  const sources=readFileSync(new URL('../components/quick-view-sources.ts',import.meta.url),'utf8');
  const loader=readFileSync(new URL('../components/notice-sources.tsx',import.meta.url),'utf8');
  assert.match(sources,/export function useQuickBooks\(today: string\)/);
  assert.match(sources,/export function useQuickSources\(today: string\)[^]*const quick = useQuickBooks\(today\);/);
  assert.match(loader,/quickSummary\(life\.values, items, now, \{ books: quick\.books, play: quick\.play, hasFixes: quick\.hasFixes, follows: quick\.follows \}\)\.alerts/);
  assert.match(page,/\{hydrated && clockReady && <NoticeSources today=\{noticeDay\} items=\{quickCaptures\} now=\{Math\.floor\(now\.getTime\(\) \/ 60000\) \* 60000\} onAlerts=\{setNoticeAlerts\} \/>\}/);
  assert.match(page,/\.\.\.alertNotices\(\{ alerts: noticeAlerts \?\? \[\]/);
  assert.doesNotMatch(page,/Hôm nay đã đủ xong/);
  assert.match(page,/const noticeRead = \(item: OSNotification\) => item\.quiet === true \|\| noticeMarked\(notificationRead, item\);/);
  assert.match(page,/const lockable = visibleNotifications\.filter\(\(item\) => !item\.quiet\);\n  const lockNotices = lockNoticeRows\(lockable, noticePrefs\.lock, noticeRead,/);
  assert.match(page,/const noticeQuiet = quietNow\(life\.values\.diary\.quiet, coachClock\.time\);/);
  assert.match(page,/unreadCount=\{bellNotificationCount\} quiet=\{noticeQuiet\}/);
  assert.match(page,/\{!disabled && !quiet && unreadCount > 0 && <span className="app-utility-badge" aria-hidden="true" \/>\}/);
  assert.match(page,/if \(item\.reminder\) \{ openMiniApp\("calendar",undefined,undefined,undefined,\{reminderId:item\.reminder\.id\}\); return; \}/);
  assert.match(page,/const items = byUrgency\(visibleNotifications\.filter\(\(item\) => item\.group === group\)\);/);
  assert.match(page,/\{item\.late \? <em className="notification-late">Trễ \{item\.late\} ngày<\/em> : null\}/);
  assert.match(css,/\.notification-late \{ color: #c0303b;/);
  assert.match(css,/\.iphone-shell\[data-theme="dark"\] \.notifications-overlay \.notification-late \{ color: #ff8a94; \}/);
});


test('cài đặt thông báo: ba mức có sẵn, từng loại, bản Play không có Y tế, dữ liệu hỏng trở về mặc định',()=>{
  const base=noticeSettings(null);
  assert.deepEqual([base.level,base.lock,base.bell,noticeTypesOn(base)],['balanced','source','all',14]);
  assert.equal(noticeTypesTotal(false),NOTICE_TYPES.length);
  assert.equal(noticeTypesTotal(true),NOTICE_TYPES.length-1);
  assert.equal(noticeTypesOn(noticeWithLevel(base,'minimal')),2);
  assert.equal(noticeTypesOn(noticeWithLevel(base,'full')),NOTICE_TYPES.length);
  const custom=noticeWithType(base,'growth',true);
  assert.deepEqual([custom.level,noticeTypesOn(custom)],['custom',15]);
  assert.equal(noticeWithType(custom,'growth',false).level,'balanced');
  assert.ok(validNoticeSettings(custom)&&!validNoticeSettings({version:1,level:'x'})&&!validNoticeSettings('a'));
  assert.deepEqual(noticeSettings({version:1,level:'minimal',categories:{reminders:'yes'},lock:'bad',bell:'urgent'}).lock,'source');
  assert.equal(noticeSettings({level:'minimal'}).categories.reminders,true);
  assert.ok(Object.keys(NOTICE_LEVELS).every(key=>['full','balanced','minimal'].includes(key)));
});

test('nhắc lại sau: ba lựa chọn theo giờ Việt Nam, tối nay chỉ trước 19:00, bản ghi gọn và thay bản cũ',()=>{
  const at=(h,m)=>Date.UTC(2026,11,20,h-7,m);
  assert.deepEqual(snoozeChoices(at(15,10)).map(c=>[c.key,c.time]),[['hour','16:10'],['tonight','20:00'],['morning','08:00']]);
  assert.deepEqual(snoozeChoices(at(21,0)).map(c=>c.key),['hour','morning']);
  const now=at(15,10), until=now+3600000;
  let records=pruneSnoozes([],now,{id:'a',until});
  assert.equal(snoozedUntil(records,'a',now),until);
  assert.equal(snoozedUntil(records,'a',until+1),0);
  records=pruneSnoozes(records,now,{id:'a',until:until+60000});
  assert.equal(records.length,1);
  assert.equal(snoozeEndedAt(records,'a',until+60000+30000),until+60000);
  assert.equal(snoozeEndedAt(records,'a',until+60000+300000),0);
  assert.deepEqual(pruneSnoozes([snoozeRecord('old',now-2*86400000),'rác',snoozeRecord('b',until)],now),[snoozeRecord('b',until)]);
  assert.deepEqual(removeNoticeRecords(['x#1','y','x'],['x']),['y']);
});

test('màn khoá theo cài đặt và chấm trên chuông chỉ đếm thẻ gấp khi chọn',()=>{
  const Icon=()=>null;
  const items=[
    {id:'a',target:'calendar',title:'Mua thuốc dị ứng',note:'Riêng tư',time:'Hôm nay',tone:'blue',Icon,group:'Hôm nay'},
    {id:'b',target:'tray',title:'Gợi ý',note:'Nhẹ',time:'',tone:'blue',Icon,group:'Nhắc nhẹ'},
  ];
  const source=lockNoticeRows(items,'source',()=>false,()=>'Lịch',Icon);
  assert.ok(!JSON.stringify(source).includes('thuốc'));
  const hidden=lockNoticeRows(items,'hidden',()=>false,()=>'Lịch',Icon);
  assert.deepEqual(hidden.map(row=>[row.title,row.note]),[['Thông báo','2 thông báo']]);
  assert.ok(!JSON.stringify(hidden).includes('Lịch'));
  assert.equal(lockNoticeRows(items,'full',()=>false,()=>'Lịch',Icon)[0].title,'Mua thuốc dị ứng');
  assert.equal(bellUnread(items,()=>false,'all'),2);
  assert.equal(bellUnread(items,()=>false,'urgent'),1);
});

test('Dynamic Island chỉ báo nhắc vừa tới giờ hoặc vừa hết hoãn, chưa xem, chưa đóng, không trong giờ yên lặng',()=>{
  const now=Date.UTC(2026,11,20,15-7,10,30);
  const reminder={id:'r',reminder:{occurrence:'2026-12-20',time:'15:10'}};
  assert.equal(islandNotice([reminder],{now,isRead:()=>false})?.id,'r');
  assert.equal(islandNotice([reminder],{now:now+600000,isRead:()=>false}),null);
  assert.equal(islandNotice([reminder],{now,isRead:()=>true}),null);
  assert.equal(islandNotice([reminder],{now,isRead:()=>false,closed:['r']}),null);
  assert.equal(islandNotice([{...reminder,quiet:true}],{now,isRead:()=>false}),null);
  const task={id:'t'};
  assert.equal(islandNotice([task],{now,isRead:()=>false,snoozes:[snoozeRecord('t',now-30000)]})?.id,'t');
});

test('trang Thông báo: nút Xong và Nhắc lại sau trên thẻ, Hoàn tác, màn Cài đặt, báo ở Dynamic Island',()=>{
  const settings=readFileSync(new URL('../components/notice-settings.tsx',import.meta.url),'utf8');
  const island=readFileSync(new URL('../components/notice-island-alert.tsx',import.meta.url),'utf8');
  const account=readFileSync(new URL('../lib/account-data.mjs',import.meta.url),'utf8');
  const menu=readFileSync(new URL('../components/personal-menu.tsx',import.meta.url),'utf8');
  assert.match(page,/className="notice-actions"/);
  assert.match(page,/aria-label=\{`Xong: \$\{item\.title\}`\}/);
  assert.match(page,/aria-label=\{`Nhắc lại sau: \$\{item\.title\}`\}/);
  assert.match(page,/role="menu"/);
  assert.match(page,/Sẽ nhắc lại lúc/);
  assert.match(page,/snoozedUntil\(noticeSnoozes, item\.id, now\.getTime\(\)\)/);
  assert.match(page,/<NoticeSettings /);
  assert.match(page,/<NoticeIslandAlert /);
  assert.match(page,/has-island-alert/);
  assert.match(settings,/role="radiogroup"/);
  // Mẫu 2.8.A: một trang danh sách công tắc chia theo mục, không có chọn mức và không có trang con.
  for (const title of ['Loại thông báo','Giờ yên lặng','Màn hình đã khoá','Chấm trên chuông','Cò Vàng']) assert.match(settings,new RegExp(`<Section title="${title}"`));
  assert.doesNotMatch(settings,/Mức thông báo|NOTICE_LEVELS|onView/);
  assert.match(settings,/tabIndex=\{value === key \? 0 : -1\}/);
  assert.match(page,/const \[noticeSettingsOpen, setNoticeSettingsOpen\] = useState\(false\);/);
  assert.match(page,/appLook=\{\(app\) => appById\[app as MiniAppId\]\}/);
  assert.ok(NOTICE_TYPES.every(type=>typeof type.app==='string'&&type.app.length>0));
  assert.match(settings,/role="switch"/);
  assert.match(settings,/event\.key !== 'Escape'/);
  assert.match(island,/role="alert"/);
  assert.match(island,/Để sau/);
  assert.match(account,/'ttl-os-notification-settings'/);
  assert.match(account,/'ttl-os-notification-snoozed'/);
  assert.match(account,/validNoticeSettings\(value\)/);
  assert.match(menu,/Cài đặt thông báo/);
  // Nút Cài đặt thông báo nằm cạnh nút đóng ở thanh trên cùng, cùng cỡ 44px.
  assert.match(page,/<div className="notice-header-actions">\n\s*<button type="button" className="notice-settings-open" onClick=\{openNoticeSettings\} aria-label="Cài đặt thông báo"><Settings size=\{20\} aria-hidden="true" \/><\/button>\n\s*<button type="button" className="notice-close" onClick=\{\(\) => setOverlay\(null\)\} aria-label="Đóng thông báo">/);
  assert.match(page,/const openNoticeSettings = \(\) => \{ setSnoozeMenuFor\(null\); setNoticeSettingsOpen\(true\); \};/);
  assert.match(css,/\.notifications-overlay \.notice-header-actions > button \{\n  display: grid;\n  width: 44px;\n  height: 44px;/);
  assert.doesNotMatch(css,/> \.notice-header > \.notice-close/);
  assert.match(css,/\.iphone-shell\.has-island-alert \.dynamic-island \{ visibility: hidden; \}/);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\) \{ \.notice-island-alert \{ animation: none; \} \}/);
  assert.match(css,/\.notifications-overlay \.notice-chip \{ display: inline-flex; min-height: 44px;/);
  assert.match(css,/\.notifications-overlay \.notice-set-row \{ display: flex; width: 100%; min-height: 52px;/);
  assert.match(css,/\.notifications-overlay \.notice-seg > button \{ position: relative; isolation: isolate; min-width: 0; min-height: 44px;/);
  assert.match(css,/\.notifications-overlay \.notice-seg > button::before \{ content: ""; position: absolute; z-index: -1; inset: 2px 0;/);
  // Theo mẫu 2.8.A: công tắc tắt xám nhạt, bật xanh; ghi chú chỉ ở Loại thông báo và Màn hình đã khoá.
  assert.match(css,/border-radius: 999px; background: #cfd5df;/);
  assert.match(css,/\.notifications-overlay \[aria-checked="true"\] > \.notice-switch \{ background: #2fb36d; \}/);
  assert.equal((settings.match(/note=/g)||[]).length,2);
  assert.match(settings,/unfinished: \['Nhắc việc còn dở', '20:30, chỉ khi còn việc hẹn hôm nay'\]/);
  assert.doesNotMatch(css,/\.notice-level|\.notice-radio/);
  // Công tắc đang bật vẫn xanh ở giao diện tối (luật màu tối của công tắc tắt không được đè lên).
  assert.match(css,/\.iphone-shell\[data-theme="dark"\] \.notifications-overlay \[aria-checked="true"\] > \.notice-switch \{ background: #2fb36d; \}/);
});
