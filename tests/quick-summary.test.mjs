import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { quickSummary, whenText } from '../lib/quick-summary.ts';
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
  // Six of the 33 tiles come from the running app (timers, tickets, chats, account and community activity).
  const runtime = new Set(['incident', 'coach', 'focus', 'laundry', 'pausebuy', 'roommate', 'profile', 'explore']);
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
  assert.match(view, /props\.onOpen\('today'\)\)\}>Hôm nay<\/button>/);
  assert.match(view, /const alertLimit=overview\.priority\?4:5/);
  assert.match(view, /'Xem thêm '\+\(summary\.alerts\.length-alertLimit\)\+' mục'/);
  assert.match(view, /useWeatherCity\(life\.values\.clothing\?\.cityId\)/);
  assert.match(view, /quickSummary\(life\.values,props\.items,at,\{\.\.\.sources\.extras,schedule:overview\.schedule\}\)/);
  assert.match(page, /onOpen=\{\(id,view\)=>\{if\(view&&openLifeLink\(id,view\)\)return;/);
  assert.match(page, /else if\(!openLifeLink\(action\.appId as string,action\.kind\)\)openMiniApp/);
  const utilities = await readFile(new URL('../components/home-utilities.tsx', import.meta.url), 'utf8');
  assert.match(utilities, /useWeatherCity\(life\.values\.clothing\?\.cityId\)/);
});
