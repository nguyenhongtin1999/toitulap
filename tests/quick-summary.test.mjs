import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { quickSummary, whenText } from '../lib/quick-summary.ts';
import { ATTENTION_VISIBLE, areaLine, quickAttention, shortWhen, statLine } from '../lib/quick-attention.ts';
import { APP_LIBRARY_GROUPS } from '../lib/app-library.ts';
import { BOARD_CORNERS, DESK_ONLY_CORNERS, QUICK_CORNERS } from '../lib/quick-corners.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { emptyPacking, emptyWriting, emptyHome, emptyReading } from '../lib/life-tools.ts';
import { emptyShopping, emptyFinance, emptyDiary, emptyPantry } from '../lib/everyday.ts';
import { emptyMoving } from '../lib/moving.ts';
import { emptyPapers } from '../lib/papers-os.mjs';
import { emptyClothing } from '../lib/clothing-records.mjs';
import { emptyPets } from '../lib/pet-care.mjs';
import { billChange } from '../lib/commitments.ts';
import { moodEntryChange } from '../lib/mood-journal.ts';
import { medChange, appointmentChange } from '../lib/health-records.ts';
import { habitChange, toggleCheck } from '../lib/habits.ts';
import { personChange, dateChange } from '../lib/people.ts';
import { careChange } from '../lib/pet-care-book.ts';
import { vehicleChange, paperChange } from '../lib/vehicle-book.ts';
import { choreChange } from '../lib/chores.ts';
import { deckChange, newCard } from '../lib/growth.ts';
import { letterChange } from '../lib/reflect.ts';
import { policyChange } from '../lib/papers-book.ts';
import { leaseChange } from '../lib/home-book.ts';
import { MINI_APP_DIRECTORY } from '../content/mini-app-directory.ts';

// Older records (Ví sổ chi, Giấy tờ, Ăn uống, Soạn đồ, Nhật ký): called without the newer stores.
const at=Date.parse('2026-10-05T03:30:00Z');
const empty=()=>({packing:emptyPacking(),writing:emptyWriting(),home:emptyHome(),guides:emptyReading(),shopping:emptyShopping(),finance:emptyFinance(),diary:emptyDiary(),pantry:emptyPantry(),moving:emptyMoving(),papers:emptyPapers()});

test('empty spaces do not invent progress, active moving plans or water readings',()=>{
 const v=empty(),before=JSON.stringify(v),s=quickSummary(v,[],at);
 assert.equal(s.alerts.length,0);assert.equal(s.pending,0);assert.equal(s.stats.moving.active,false);assert.equal(s.stats.pack.value,'—');assert.equal(s.stats.health.value,'—');assert.equal(s.stats.money.value,'0');assert.equal(JSON.stringify(v),before);
});

test('summary preserves unknown prices, real zero and payment dates',()=>{
 const v=empty();v.finance.lines=[
  {id:'zero',title:'Miễn phí',amount:'0',day:'2026-10-05',kind:'expense',paid:true},
  {id:'unknown',title:'Chưa ghi tiền',amount:'',day:'2026-10-04',kind:'expense',paid:true},
  {id:'due',title:'Tiền trọ',amount:'1000000',day:'2026-10-05',kind:'expense',paid:false},
  {id:'future',title:'Khoản sau',amount:'500000',day:'2026-10-06',kind:'expense',paid:false},
  {id:'income',title:'Thu',amount:'100000',day:'2026-10-05',kind:'income',paid:false},
 ];
 const s=quickSummary(v,[],at);assert.equal(s.stats.money.value,'2');assert.match(s.stats.money.detail,/1 khoản chưa có số tiền/);assert.match(s.alerts.find(a=>a.id==='payments').title,/^1 /);
 // The tile counts both lines due within 3 days; the later one waits under its own heading.
 assert.match(s.alerts.find(a=>a.id==='payments:soon').title,/^1 khoản chi sắp tới/);assert.equal(s.alerts.find(a=>a.id==='payments:soon').when,'Ngày mai');assert.equal(s.stats.money.label,'khoản tới hạn trong 3 ngày');
 v.finance.lines=v.finance.lines.filter(l=>l.id!=='unknown');assert.match(quickSummary(v,[],at).stats.money.detail,/0/);
});

test('paper dates and pantry alerts exclude archives and already used items',()=>{
 const v=empty();v.papers.items=[
  {id:'soon',title:'Ngày mình ghi',expiry:'2026-10-12',archived:false},
  {id:'later',title:'Xa hơn',expiry:'2026-10-13',archived:false},
  {id:'old',title:'Đã lưu trữ',expiry:'2026-10-01',archived:true},
  {id:'undated',title:'Không ngày',expiry:'',archived:false},
 ];
 v.papers.dossiers={active:{saved:true,checks:[],applies:[],tracking:{stage:'submitted',followUp:'2026-10-06'}},done:{saved:true,checks:[],applies:[],tracking:{stage:'received',followUp:'2026-10-01'}}};
 v.pantry.items=[{id:'today',expiry:'2026-10-05',used:false},{id:'used',expiry:'2026-10-01',used:true},{id:'later',expiry:'2026-10-06',used:false}];
 const s=quickSummary(v,[],at);assert.equal(s.stats.documents.value,'3');assert.match(s.alerts.find(a=>a.id==='papers').title,/^2 /);assert.match(s.alerts.find(a=>a.id==='pantry').title,/^1 /);
});

test('packing counts decisions without treating a hidden item as progress',()=>{
 const v=empty();v.packing.items=[
  {id:'packed',active:true,state:'PACKED'},
  {id:'there',active:true,state:'AVAILABLE_THERE'},
  {id:'skip',active:true,state:'NOT_TAKING'},
  {id:'wait',active:true,state:'WAITING'},
  {id:'hidden',active:false,state:'PACKED'},
 ];
 const s=quickSummary(v,[],at);assert.deepEqual(s.stats.pack.progress,{done:3,total:4});assert.equal(s.stats.pack.active,true);
});

test('Vietnam day boundaries and record flags determine the summaries',()=>{
 const v=empty();v.diary.entries=[{id:'today',day:'2026-10-05',mood:'Vừa sức',text:'Một dòng'}];
 v.pantry.meals=[{id:'today',day:'2026-10-05',status:'planned'},{id:'done',day:'2026-10-05',status:'eaten'},{id:'tomorrow',day:'2026-10-06',status:'planned'}];
 const items=[{id:'pending',promoted:true,done:false},{id:'later',promoted:true,done:false,dueOn:'2026-10-06'},{id:'done',promoted:true,done:true},{id:'archived',promoted:true,done:false,archivedAt:at},{id:'note',promoted:false,done:false}];
 const s=quickSummary(v,items,at);assert.equal(s.pending,2);assert.equal(s.stats.notes.value,'1');assert.equal(s.stats.today.value,'1');assert.equal(s.stats.meal.value,'1');assert.equal(s.stats.mood.value,'Đã ghi');
 assert.equal(quickSummary(v,items,Date.parse('2026-10-04T16:59:59Z')).stats.meal.value,'0');
});

// Newer stores (the same ones the Hôm nay cards read).
const T = '2026-12-17', NOW = Date.parse('2026-12-17T09:00:00+07:00');
const values = (extra = {}) => ({ packing: emptyPacking(), writing: emptyWriting(), home: emptyHome(), guides: {}, shopping: emptyShopping(), finance: emptyFinance(), diary: emptyDiary(), pantry: emptyPantry(), moving: emptyMoving(), papers: emptyPapers(), clothing: emptyClothing(), pets: emptyPets(), ...extra });
const SPACES = ['money', 'garage', 'home', 'papers', 'health', 'people', 'petcare', 'learning', 'goals', 'reflect', 'habits', 'chores', 'mood'];
const emptyBooks = () => Object.fromEntries(SPACES.map(space => [space, []]));
const valid = (space, changes) => { for (const change of changes) assert.equal(checkLifeChange(space, change).ok, true, `${space}: ${change.id}`); return changes; };
const habit = (name, order) => ({ name, note: '', tone: 'mint', weeklyTarget: 5, ifTrigger: '', ifAction: '', dailyTarget: null, dailyUnit: '', adaptReduced: false, origDailyTarget: null, adaptDismissedUntil: null, createdDay: '2026-11-01', order });

function fullBooks() {
  return {
    ...emptyBooks(),
    money: valid('money', [billChange('bnet000000001', { name: 'Internet', amount: 230000, dueDay: 19, category: 'Hóa đơn', note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '' })]),
    mood: valid('mood', [moodEntryChange(T, { feeling: 'tired', energy: 2, note: '' })]),
    health: valid('health', [
      medChange('mamox00000001', { name: 'Amoxicillin', dosage: '1 viên', slots: ['sang', 'toi'], startDate: '2026-12-15', endDate: '2026-12-20', expiry: null, note: '', active: true }),
      appointmentChange('adent00000001', '2026-12-20', { title: 'Lấy cao răng', kind: 'nhakhoa', time: '09:30', place: 'Nha khoa A', note: '', done: false }),
    ]),
    habits: valid('habits', [habitChange('hread00000001', habit('Đọc sách', 0)), habitChange('hwalk00000001', habit('Đi bộ', 1)), toggleCheck('hread00000001', T, false)]),
    people: valid('people', [personChange('plinh00000001', { name: 'Linh', relation: 'friend', phone: '', cycleDays: 30, note: '' }), dateChange('ebd0000000001', { title: 'Sinh nhật Linh', kind: 'birthday', month: 12, dayOfMonth: 20, year: 2000, lunar: false, leap: false, remindDays: 3, personId: 'plinh00000001', note: '' })]),
    petcare: valid('petcare', [careChange('cvaccine00001', { petId: 'pmimi', kind: 'vaccine', name: 'Tiêm dại', dueDate: '2026-12-22', doneDate: null, repeatMonths: 12, note: '' })]),
    garage: valid('garage', [vehicleChange('vwave00000001', { name: 'Wave', type: 'motorbike', plate: '59X1-123.45', currentKm: 12000, kmOn: '2026-11-01', note: '' }), paperChange('pins000000001', { vehicleId: 'vwave00000001', kind: 'insurance', expiry: '2026-12-27', fee: 66000, note: '' })]),
    chores: valid('chores', [choreChange('c1aaaaaaaaaaa', { title: 'Lau nhà', area: 'Nhà ở', repeat: 'weekly', dueDate: '2026-12-15', doneDate: null, lastDoneDate: null, prevDueDate: null, prevLastDoneDate: null, createdDay: '2026-11-01', order: 0 })]),
    learning: valid('learning', [deckChange('denglish00001', { name: 'Từ vựng', note: '' }), newCard('denglish00001', 'apple', 'quả táo', T)]),
    reflect: valid('reflect', [letterChange('lfuture000001', '2025-12-01', { title: 'Gửi mình 1 năm sau', body: 'Chào', openOn: T, opened: false })]),
    papers: valid('papers', [policyChange('bhealth000001', { kind: 'health', company: 'Bảo Việt', number: 'HD1', yearlyFee: 1200000, renewal: '2026-12-22', claimsPhone: '', note: '', active: true })]),
    home: valid('home', [leaseChange('lroom00000001', { address: 'P302, 12 Ngõ Trạm', landlord: 'Cô Hoa', phone: '', rent: 3500000, deposit: 3500000, startDate: '2025-12-25', endDate: '2027-01-05', payDay: 5, checks: [], note: '' })]),
  };
}
const fullValues = () => values({ clothing: { ...emptyClothing(), wardrobe: { 'ao-thun': 'ready', 'quan-jean': 'laundry', 'giay': 'ready' } }, pets: { ...emptyPets(), pets: [{ id: 'pmimi', name: 'Mimi' }] } });
const schedule = [
  { at: Date.parse('2026-12-17T06:30:00+07:00'), title: 'Tập thể dục', occurrence: T, due: true },
  { at: Date.parse('2026-12-17T19:30:00+07:00'), title: 'Họp nhóm đồ án', occurrence: T, due: false },
];

test('every app in the directory gets its own line; none falls back to "Sẵn sàng · mở khi cần"', () => {
  const { stats } = quickSummary(values(), [], NOW, { books: emptyBooks(), schedule: [], score: { total: null, weakest: null }, hasFixes: false, follows: null });
  // Seven of the 33 tiles come from the running app (timers, tickets, chats, account and community activity).
  const runtime = new Set(['incident', 'coach', 'laundry', 'pausebuy', 'roommate', 'profile', 'explore']);
  const missing = MINI_APP_DIRECTORY.map(app => app.id).filter(id => !runtime.has(id) && !stats[id]);
  assert.deepEqual(missing, []);
  for (const [id, stat] of Object.entries(stats)) { assert.ok(stat.value && stat.label && stat.detail, id); if (id !== 'mentalMath') assert.doesNotMatch(stat.value + stat.label, /Sẵn sàng|mở khi cần/i, id); }
  assert.equal(stats.mentalMath.value, 'Công cụ');
});

test('the newer stores fill the tiles with what each app shows', () => {
  const { stats } = quickSummary(fullValues(), [], NOW, { books: fullBooks(), schedule, score: { total: 62, weakest: 'Tiền bạc' }, hasFixes: true, follows: [{ ref: 'R01-01', title: 'Wifi chập chờn', late: 1, waiting: false }] });
  const line = id => [stats[id].value, stats[id].label, stats[id].detail];
  assert.deepEqual(line('calendar'), ['19:30', 'mốc tiếp theo', 'Họp nhóm đồ án · Hôm nay']);
  assert.deepEqual(line('money'), ['1', 'khoản tới hạn trong 3 ngày', 'Chưa ghi chi tiêu tháng này']);
  assert.equal(stats.money.view, 'wallet:recurring');
  assert.deepEqual(line('mood'), ['Mệt', 'cảm xúc hôm nay', 'Năng lượng 2/5']);
  assert.deepEqual(line('health'), ['0/2', 'liều thuốc đã uống hôm nay', 'Lấy cao răng · Còn 3 ngày']);
  assert.deepEqual(line('habits'), ['1/2', 'thói quen đã đánh dấu hôm nay', '1 thói quen chưa đánh dấu']);
  assert.deepEqual(stats.habits.progress, { done: 1, total: 2 });
  // Linh has no check-in yet, so the app also suggests asking after her, as the Hôm nay card does.
  assert.deepEqual(line('people'), ['2', 'mốc và người nên hỏi thăm', 'Sinh nhật Linh · Còn 3 ngày · tròn 26 tuổi']);
  assert.deepEqual(line('pets'), ['1', 'lịch chăm trong 7 ngày', 'Tiêm dại · Mimi · Còn 5 ngày']);
  assert.deepEqual(line('transport'), ['1', 'mốc xe trong 14 ngày', stats.transport.detail]);
  assert.match(stats.transport.detail, /Wave · Còn 10 ngày$/);
  assert.deepEqual(line('homecare'), ['1', 'việc nhà đến hạn', 'Lau nhà · Hợp đồng thuê nhà hết hạn']);
  assert.equal(stats.homecare.view, 'house-chores');
  assert.deepEqual(line('growth'), ['1', 'thẻ cần ôn', 'Chưa có thử thách đang chạy']);
  assert.deepEqual(line('reflect'), ['2', 'mục để nhìn lại hôm nay', 'Tổng kết năm 2026']);
  assert.deepEqual(line('progress'), ['62', 'điểm tuần này', 'Mảng nên chăm: Tiền bạc']);
  assert.deepEqual(line('fixes'), ['1', 'việc hẹn làm tiếp hôm nay', 'Wifi chập chờn']);
  assert.equal(stats.fixes.view, 'life:fix:R01-01');
  assert.deepEqual(line('clothing'), ['3', 'món trong tủ đồ', '1 món đang giặt']);
  assert.equal(stats.documents.detail, '1 mốc giấy tờ sắp tới');
  assert.equal(stats.documents.view, 'papers:warranty');
  // No pressure: habits never mention streaks, and nothing in Xem nhanh counts days in a row.
  assert.doesNotMatch(JSON.stringify(stats), /chuỗi|liên tiếp/);
});

test('Cần xem trước gathers every due item, soonest first, with a plain "when"', () => {
  const { alerts } = quickSummary(fullValues(), [], NOW, { books: fullBooks(), schedule, score: { total: 62, weakest: null }, hasFixes: true, follows: [{ ref: 'R01-01', title: 'Wifi chập chờn', late: 1, waiting: false }] });
  assert.deepEqual(alerts.map(a => [a.id.split(':')[0], a.days]), [
    ['chores', -2], ['fixes', -1], ['health', 0], ['people', 0], ['growth', 0], ['reflect', 0], ['reflect', 0], ['money', 2], ['health', 3], ['people', 3], ['pets', 5], ['documents', 5], ['garage', 10], ['home', 19],
  ]);
  for (const alert of alerts) assert.equal(alert.when, whenText(alert.days));
  const money = alerts.find(a => a.id.startsWith('money:'));
  assert.deepEqual([money.title, money.detail.replace(/\s/g, ' '), money.when, money.app, money.view], ['Internet', '230.000 ₫', 'Còn 2 ngày', 'money', 'wallet:recurring']);
  assert.equal(alerts.find(a => a.id === 'chores').title, '1 việc nhà đến hạn');
  assert.equal(alerts.find(a => a.id === 'chores').when, 'Quá hạn 2 ngày');
  assert.equal(alerts.find(a => a.id === 'people:ebd0000000001').detail, 'tròn 26 tuổi');
  assert.deepEqual([alerts.find(a => a.id === 'people:checkin').title, alerts.find(a => a.id === 'people:checkin').when], ['Hỏi thăm Linh', 'Hôm nay']);
  assert.deepEqual(alerts.find(a => a.id.startsWith('garage:')).view, 'transport:garage');
  assert.deepEqual(alerts.find(a => a.id.startsWith('home:')).view, 'house:homebook');
  assert.deepEqual([whenText(-3), whenText(0), whenText(1), whenText(6)], ['Quá hạn 3 ngày', 'Hôm nay', 'Ngày mai', 'Còn 6 ngày']);
});

test('the Google Play edition keeps medicines and visits out of Xem nhanh', () => {
  const { stats, alerts } = quickSummary(fullValues(), [], NOW, { books: fullBooks(), schedule, score: null, hasFixes: false, follows: null, play: true });
  assert.equal(stats.health.label, 'ml nước bạn ghi hôm nay');
  assert.doesNotMatch(JSON.stringify(stats.health) + JSON.stringify(alerts), /Amoxicillin|liều thuốc|Lấy cao răng/);
  assert.equal(alerts.some(a => a.app === 'health'), false);
});

test('while the newer stores open, their tiles say so instead of showing an empty state', () => {
  const { stats, alerts } = quickSummary(fullValues(), [], NOW, { books: null, schedule, score: null, hasFixes: false, follows: null });
  for (const id of ['mood', 'health', 'homecare', 'pets', 'reflect', 'growth', 'habits', 'progress', 'transport', 'fixes', 'people']) assert.deepEqual([stats[id].value, stats[id].label], ['—', 'đang mở dữ liệu'], id);
  assert.equal(alerts.length, 0);
  // Saved Gỡ rối fixes whose guide data is still loading.
  assert.equal(quickSummary(fullValues(), [], NOW, { books: fullBooks(), score: null, hasFixes: true, follows: null }).stats.fixes.label, 'đang mở sổ Gỡ rối');
});

test('Xem nhanh uses the current names, drops the app count and opens due items in the right place', async () => {
  const view = await readFile(new URL('../components/today-view.tsx', import.meta.url), 'utf8');
  const page = await readFile(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(view, /Nhịp ngày<\/button>|appCatalog\.length\} ứng dụng/);
  assert.match(view, /props\.onOpen\('today'\)\)\}>Mở Hôm nay<ChevronRight size=\{16\} aria-hidden="true"\/><\/button>/);
  assert.match(view, /attentionShown=allAttention\?rest:rest\.slice\(0,restLimit\)/);
  assert.match(view, /restLimit=next\?2:ATTENTION_VISIBLE/);
  assert.match(view, /rest\.length>restLimit&&<button type="button" className="qv-attention-more" aria-expanded=\{allAttention\}/);
  assert.match(view, /useWeatherCity\(life\.values\.clothing\?\.cityId\)/);
  assert.match(view, /quickSummary\(life\.values,props\.items,at,\{\.\.\.sources\.extras,schedule:overview\.schedule,checks:overview\.running\}\)/);
  assert.match(page, /onOpen=\{\(id,view\)=>\{if\(view&&openLifeLink\(id,view\)\)return;/);
  assert.match(page, /else if\(!openLifeLink\(action\.appId as string,action\.kind\)\)openMiniApp/);
  const utilities = await readFile(new URL('../components/home-utilities.tsx', import.meta.url), 'utf8');
  assert.match(utilities, /useWeatherCity\(life\.values\.clothing\?\.cityId\)/);
});

// Đợt 2: một danh sách Cần để ý, các góc sống theo nhóm của Thư viện ứng dụng.
const DAY_AT=(day,time)=>Date.parse(`${day}T${time}:00+07:00`);
const apps={calendar:'Lịch',tasks:'Việc',money:'Ví',health:'Sức khoẻ',people:'Liên lạc'};
const attentionInput=()=>({
  today:'2026-12-17',
  schedule:[
    {id:'old',title:'Mua thuốc dị ứng',occurrence:'2026-12-15',at:DAY_AT('2026-12-15','08:00'),due:true},
    {id:'gym',title:'Tập thể dục',occurrence:'2026-12-17',at:DAY_AT('2026-12-17','06:30'),due:true},
    {id:'meet',title:'Họp nhóm',occurrence:'2026-12-17',at:DAY_AT('2026-12-17','19:30'),due:false},
    {id:'later',title:'Ngày mai mới nhắc',occurrence:'2026-12-18',at:DAY_AT('2026-12-18','09:00'),due:false},
  ],
  tasks:[{id:'t1',text:'Nộp hồ sơ',dueOn:'2026-12-16'},{id:'t2',text:'Gọi chủ nhà',dueOn:'2026-12-17'},{id:'t3',text:'Mai mới làm',dueOn:'2026-12-18'},{id:'t4',text:'Không hạn'}],
  running:[{template:{id:'move',title:'Chuyển nhà',kind:'checklist'},run:{id:'r1',title:'Chuyển trọ tháng 12'},progress:{done:3,total:8}}],
  alerts:[
    {id:'payments:soon',app:'money',title:'1 khoản chi sắp tới',detail:'Internet · 230.000 ₫',view:'wallet:recurring',days:1,when:'Ngày mai'},
    {id:'health:doses',app:'health',title:'Còn 2 liều thuốc hôm nay',detail:'Sổ sức khoẻ',view:'health:records',days:0,when:'Hôm nay'},
    {id:'people:date',app:'people',title:'Sinh nhật Linh',detail:'tròn 26 tuổi',days:3,when:'Còn 3 ngày'},
  ],
  appName:id=>apps[id]||'',
});

test('Cần để ý puts the oldest first, then today in a fixed order, then the coming days', () => {
  const rows = quickAttention(attentionInput());
  assert.deepEqual(rows.map(r => [r.kind, r.when, r.title]), [
    ['reminder', 'Quá 2 ngày', 'Mua thuốc dị ứng'],
    ['task', 'Quá 1 ngày', 'Nộp hồ sơ'],
    ['reminder', '06:30', 'Tập thể dục'],
    ['task', 'Hôm nay', 'Gọi chủ nhà'],
    ['checklist', 'Đang dở', 'Chuyển trọ tháng 12'],
    ['alert', 'Hôm nay', 'Còn 2 liều thuốc hôm nay'],
    ['reminder', '19:30', 'Họp nhóm'],
    ['alert', 'Ngày mai', '1 khoản chi sắp tới'],
    ['alert', '3 ngày', 'Sinh nhật Linh'],
  ]);
  const by = Object.fromEntries(rows.map(r => [r.ref, r]));
  assert.equal(by.old.sub, 'Lời nhắc · từ 15/12'); assert.equal(by.old.tone, 'late');
  assert.equal(by.gym.sub, 'Lời nhắc · đã đến giờ'); assert.equal(by.gym.tone, 'now');
  assert.equal(by.meet.sub, 'Lời nhắc · sắp tới'); assert.equal(by.meet.tone, 'calm');
  assert.equal(by.t1.sub, 'Việc · hạn 16/12'); assert.equal(by.t2.sub, 'Việc · hạn hôm nay');
  assert.equal(by.move.sub, 'Checklist · 3/8 mục'); assert.equal(by.move.app, 'today');
  // Mốc từ ứng dụng mở đúng chỗ và nói rõ ứng dụng nào.
  assert.deepEqual([by['payments:soon'].sub, by['payments:soon'].view, by['payments:soon'].tone], ['Ví · Internet · 230.000 ₫', 'wallet:recurring', 'soon']);
  assert.equal(rows.some(r => r.ref === 'later' || r.ref === 't3' || r.ref === 't4'), false, 'không kéo việc của ngày mai vào');
  assert.equal(ATTENTION_VISIBLE, 5);
  assert.deepEqual([-3, 0, 1, 6].map(shortWhen), ['Quá 3 ngày', 'Hôm nay', 'Ngày mai', '6 ngày']);
});

test('Cần để ý keeps at most three tasks and two open checklists, and stays empty when nothing is due', () => {
  const input = attentionInput();
  input.tasks = Array.from({ length: 5 }, (_, i) => ({ id: 'x' + i, text: 'Việc ' + i, dueOn: '2026-12-1' + (2 + i) }));
  input.running = Array.from({ length: 4 }, (_, i) => ({ template: { id: 'c' + i, title: 'Mẫu ' + i, kind: i ? 'checklist' : 'survey' }, run: { id: 'r' + i }, progress: { done: 1, total: 4 } }));
  const rows = quickAttention(input);
  assert.equal(rows.filter(r => r.kind === 'task').length, 3);
  assert.deepEqual(rows.filter(r => r.kind === 'checklist').map(r => [r.title, r.sub]), [['Mẫu 0', 'Khảo sát · 1/4 câu'], ['Mẫu 1', 'Checklist · 1/4 mục']]);
  assert.deepEqual(quickAttention({ today: '2026-12-17', schedule: [], tasks: [], running: [], alerts: [], appName: () => '' }), []);
});

test('each life corner shows the first app with something going on, in plain words', () => {
  assert.equal(statLine({ value: '2', label: 'khoản tới hạn trong 3 ngày', detail: '' }), '2 khoản tới hạn trong 3 ngày');
  assert.equal(statLine({ value: '0/2', label: 'liều thuốc đã uống hôm nay', detail: '' }), '0/2 liều thuốc đã uống hôm nay');
  assert.equal(statLine({ value: 'Bình yên', label: 'cảm xúc hôm nay', detail: '' }), 'Bình yên · cảm xúc hôm nay');
  assert.equal(statLine({ value: '—', label: 'đang mở dữ liệu', detail: '' }), 'Đang mở dữ liệu');
  const stats = { money: { value: '0', label: 'khoản tới hạn', detail: '' }, shopping: { value: '3', label: 'món chưa mua', detail: '' }, pausebuy: { value: '1', label: 'món đang cân nhắc', detail: '', active: true } };
  assert.equal(areaLine(['money', 'shopping', 'pausebuy'], stats, 'Chi tiêu có tính toán'), '1 món đang cân nhắc');
  delete stats.pausebuy.active;
  assert.equal(areaLine(['money', 'shopping', 'pausebuy'], stats, 'Chi tiêu có tính toán'), '3 món chưa mua');
  assert.equal(areaLine(['fixes', 'incident'], { fixes: { value: '—', label: 'đang mở dữ liệu', detail: '' } }, 'Trục trặc nhỏ, việc cần ngay'), 'Trục trặc nhỏ, việc cần ngay');
});

test('Xem nhanh đợt 2: one short page in the app palette, every app reachable from its life corner', async () => {
  const view = await readFile(new URL('../components/today-view.tsx', import.meta.url), 'utf8');
  const css = await readFile(new URL('../app/today-view.css', import.meta.url), 'utf8');
  // Các góc sống: chín nhóm của Thư viện ứng dụng, riêng Tâm trạng là một góc riêng (mười góc), bày thành mười đồ vật trên mặt bàn;
  // Tổng quan hôm nay có chín thẻ vì Tâm trạng chỉ ở trên bàn. Mở một góc thấy mỗi ứng dụng một dòng.
  assert.equal(APP_LIBRARY_GROUPS.length, 9);
  assert.equal(QUICK_CORNERS.length, 10);
  assert.equal(BOARD_CORNERS.length, 9);
  assert.deepEqual(DESK_ONLY_CORNERS.map(corner => corner.key), ['mood']);
  assert.match(view, /const areas:DeskArea\[\]=arranged\.filter\(area=>!area\.hidden\)\.map\(/);
  assert.match(view, /const AREA_KEYS=BOARD_CORNERS\.map\(corner=>corner\.key\)/);
  assert.match(view, /<QuickDesk areas=\{deskAreas\} day=\{dayOfMonth\} today=\{today\} ready=\{ready\} play=\{isPlayEdition\(\)\} open=\{peek\} ring=\{peekArea\?\{label:`Thao tác cho góc \$\{peekArea\.title\}`,buttons:ringButtons\}:undefined\} onOpen=\{key=>setPeek\(current=>current===key\?null:key\)\}\/>/);
  assert.match(view, /onClick=\{\(\)=>pick\(\(\)=>props\.onOpen\(app\.id,stat\?\.view\)\)\}/);
  assert.match(view, /\{openIds\.includes\('explore'\)&&socialRows\}/);
  // Bức tường: bản tin thời tiết trên tivi mở Tiện ích (nơi đổi thành phố), đồng hồ mở Tài khoản; Làm mới ở thanh đầu cạnh Thông báo.
  assert.match(view, /weather:\{state:tvState,bulletin,hint:w\?dryingHint\(w\):null,onOpen:\(\)=>finish\(props\.onUtilities\)/);
  assert.match(view, /void account\.navigate\(account\.isMember\?'account':'login'\)/);
  assert.match(view, /aria-label="Làm mới nội dung Xem nhanh"/);
  // Phần cũ đã gỡ: thẻ tối tổng quan, lưới mạng xã hội lớn, gợi ý món, thẻ checklist kiểu giấy.
  assert.doesNotMatch(view, /qv-overview|tv-social|RECIPES|tv-checklist|qv-app-grid|setExpanded/);
  for (const name of ['qv-overview', 'tv-social-grid', 'tv-meal-card', 'tv-checklist-card', 'qv-app-card', 'tv-priority']) assert.equal(css.includes('.' + name), false, name);
  // Cùng bảng màu với ứng dụng, có màu tối riêng, không chữ in hoa, không giấy kẻ dòng.
  assert.match(css, /--tv-ink:var\(--ink\);--tv-muted:color-mix\(in srgb,var\(--ink-secondary\) 82%,var\(--ink\)\)/);
  assert.match(css, /--life-surface:var\(--app-surface\)/);
  assert.match(css, /:is\(\.iphone-shell\[data-theme="dark"\],html\[data-theme="dark"\] \.iphone-shell\) \.today-hub-overlay \{ --qv-late-bg:/);
  assert.doesNotMatch(css, /uppercase|repeating-linear-gradient|letter-spacing:\.0[4-9]em;[^}]*font-size:1[0-2]px/);
  for (const gate of ['@media(prefers-reduced-motion:reduce) { .today-hub-overlay', 'html[data-reduce-motion="true"] :is(.today-hub-overlay']) assert.ok(css.includes(gate), gate);
  // Nút chạm tối thiểu 44px.
  for (const rule of ['.tv-icon {', '.qv-filters>button {', '.qv-next-actions>button {', '.qv-attention-more,.qv-attn-today {', '.qv-corners-head>button {']) assert.match(css.slice(css.indexOf(rule)), /^[^}]*(?:height:44px|min-height:44px)/, rule);
});
