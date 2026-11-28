import test from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {emptyDayRhythm,dayRhythm,validDayRhythm,validRhythmSettings,validRhythmAnswer,saveRhythmSettings,recordRhythmAnswer,deleteRhythmAnswer,rhythmContext,rhythmCountdown,rhythmStats,RHYTHM_PHASES} from '../lib/day-rhythm.mjs';
import {todayRhythmFeatures} from '../lib/today-rhythm.ts';
import {RHYTHM_FEATURES,RHYTHM_GUIDES,rhythmGuide} from '../content/today-rhythm.ts';
import {BUYING_DISHES} from '../content/today-buying.ts';
import {reliefDestination} from '../lib/day-relief-destinations.ts';
import {MEAL_COLLECTIONS} from '../content/meal-guides.ts';
import {emptyDiary,emptyFinance,emptyShopping,emptyPantry} from '../lib/everyday.ts';
import {emptyHome,emptyPacking,emptyWriting,LIFE_KEYS,LIFE_CONSENT} from '../lib/life-tools.ts';
import {validEverydayRecord} from '../lib/everyday-records.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {assertLifeConsent} from '../lib/life-records.mjs';
import {parseBackup,selectBackup} from '../lib/backup-records.mjs';

const at=(time,day='2026-10-06')=>Date.parse(day+'T'+time+':00+07:00');
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;};
const values=()=>({diary:emptyDiary(),finance:emptyFinance(),shopping:emptyShopping(),pantry:emptyPantry(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting(),guides:{version:1,updatedAt:0,saved:[],notes:{}},moving:{},papers:{}});
const reminder=(patch={})=>({id:'appointment',title:'Giờ bạn đặt',day:'2026-10-06',time:'07:00',repeat:'none',active:true,ack:'',...patch});
const routine=(settings={})=>({...emptyDayRhythm(),settings:{...emptyDayRhythm().settings,mode:'worker',startAt:'07:00',endAt:'17:00',days:[1,2,3,4,5],...settings}});

test('all clock boundaries use Vietnam time, including the day change, without writing a default schedule',()=>{
 const rhythm=freeze(emptyDayRhythm()),before=JSON.stringify(rhythm);
 for(const [time,phase] of [['00:00','overnight'],['04:59','overnight'],['05:00','early'],['05:59','early'],['06:00','morning'],['10:59','morning'],['11:00','noon'],['13:59','noon'],['14:00','afternoon'],['16:59','afternoon'],['17:00','homeward'],['18:59','homeward'],['19:00','evening'],['21:59','evening'],['22:00','winddown'],['23:59','winddown']]){
  const result=rhythmContext(at(time),rhythm);assert.equal(result.phase,phase,time);assert.equal(result.time,time);assert.equal(result.day,'2026-10-06');assert.equal(result.personal,false);
 }
 assert.equal(rhythmContext(Date.parse('2026-10-06T16:59:59Z')).day,'2026-10-06');assert.equal(rhythmContext(Date.parse('2026-10-06T17:00:00Z')).day,'2026-10-07');
 assert.equal(rhythmCountdown(at('06:15'),rhythm),null);assert.equal(JSON.stringify(rhythm),before);assert.deepEqual(rhythm.settings.days,[]);
});

test('a 07:00 start at 06:15 gives 45 minutes only on an explicitly selected day',()=>{
 const saved=freeze(routine());
 const result=rhythmCountdown(at('06:15'),saved);assert.equal(result.remaining,45*60);assert.equal(result.prepareRemaining,45*60);assert.equal(result.time,'07:00');assert.equal(result.departure,null);assert.equal(result.action.id,'rhythm:pack');
 assert.equal(rhythmCountdown(at('06:15'),routine({days:[]})),null);
 assert.equal(rhythmCountdown(at('06:15','2026-10-10'),saved),null);
 assert.equal(rhythmCountdown(at('07:00'),saved),null);assert.equal(rhythmCountdown(at('03:59'),saved),null);
});

test('commute time is subtracted from arrival, and passing departure does not fabricate extra preparation time',()=>{
 const saved=routine({commuteMinutes:25}),result=rhythmCountdown(at('05:50'),saved);
 assert.equal(result.departure,'06:35');assert.equal(result.prepareRemaining,45*60);assert.equal(result.remaining,70*60);
 const passed=rhythmCountdown(at('06:40'),saved);assert.equal(passed.prepareRemaining,0);assert.equal(passed.remaining,20*60);
});

test('countdown follows the earliest real appointment, ignores acknowledgements/inactive dates and handles recurrence',()=>{
 const rows=[reminder({id:'old',day:'2026-10-05'}),reminder({id:'off',active:false,time:'06:30'}),reminder({id:'ack',ack:'2026-10-06',time:'06:30'}),reminder({id:'near',time:'06:45'}),reminder({id:'far',time:'10:00'})];
 const result=rhythmCountdown(at('06:15'),routine(),rows);assert.equal(result.action.recordId,'near');assert.equal(result.remaining,30*60);assert.equal(result.departure,null);
 assert.equal(rhythmCountdown(at('06:15'),emptyDayRhythm(),[reminder({day:'2026-10-01',repeat:'daily'})]).remaining,45*60);
 assert.equal(rhythmCountdown(at('23:45'),emptyDayRhythm(),[reminder({day:'2026-10-07',time:'00:15'})]).remaining,30*60);
});

test('night shifts cross midnight using the weekday the shift began, and daytime rest follows the chosen hours',()=>{
 const saved=routine({mode:'night',startAt:'22:00',endAt:'06:00',sleepAt:'08:00',wakeAt:'15:00',days:[1]});
 assert.equal(rhythmContext(at('23:00','2026-10-05'),saved).phase,'nightshift');
 assert.equal(rhythmContext(at('03:00','2026-10-06'),saved).phase,'nightshift');
 assert.equal(rhythmContext(at('03:00','2026-10-05'),saved).phase,'overnight');
 assert.equal(rhythmContext(at('22:00','2026-10-06'),saved).phase,'winddown');
 assert.equal(rhythmContext(at('09:00'),saved).phase,'dayrest');assert.equal(rhythmContext(at('15:00'),saved).phase,'afternoon');
});

test('wake, finishing and sleep hours change the daily context, with correct overnight work-day ownership',()=>{
 const saved=routine({mode:'student',wakeAt:'04:00',startAt:'05:00',endAt:'14:00',sleepAt:'20:30'});
 assert.equal(rhythmContext(at('04:30'),saved).phase,'early');assert.equal(rhythmContext(at('14:30'),saved).phase,'homeward');assert.equal(rhythmContext(at('20:00'),saved).phase,'winddown');
 assert.equal(rhythmContext(at('14:30','2026-10-10'),saved).phase,'afternoon');
 const overnight=routine({mode:'flexible',startAt:'21:00',endAt:'07:00',days:[1]});
 assert.equal(rhythmContext(at('07:30','2026-10-06'),overnight).phase,'homeward');
 assert.equal(rhythmContext(at('07:30','2026-10-05'),overnight).phase,'morning');
 const late=routine({endAt:'23:30',days:[1]});assert.equal(rhythmContext(at('00:15','2026-10-06'),late).phase,'homeward');
});

test('night intent is an explicit current-day choice; previews and tomorrow do not change or reuse it',()=>{
 let saved=recordRhythmAnswer(emptyDayRhythm(),'night-intent','shift',at('03:00'));
 assert.equal(rhythmContext(at('03:10'),saved).phase,'nightshift');assert.equal(rhythmContext(at('12:00'),saved).phase,'noon');
 const preview=rhythmContext(at('03:10'),saved,'morning');assert.equal(preview.phase,'morning');assert.equal(preview.time,'03:10');assert.equal(preview.clockPhase,'overnight');assert.equal(preview.personal,false);
 assert.equal(rhythmContext(at('03:10','2026-10-07'),saved).phase,'overnight');
 saved=recordRhythmAnswer(saved,'night-intent','sleep',at('03:20'),JSON.stringify(saved.answers[0]));assert.equal(rhythmContext(at('03:25'),saved).quiet,true);
});

test('an answer is bounded, explicit, replaceable and never converted into a task, meal or health score',()=>{
 const old=freeze(emptyDayRhythm());let saved=recordRhythmAnswer(old,'breakfast','eaten',at('08:00'),null,'  bánh mì trứng  ');
 assert.equal(saved.answers[0].food,'bánh mì trứng');assert.equal(saved.answers[0].day,'2026-10-06');assert.equal(old.answers.length,0);
 assert.throws(()=>recordRhythmAnswer(saved,'breakfast','skipped',at('08:10')),/thay đổi/);
 const row=saved.answers[0];saved=recordRhythmAnswer(saved,'breakfast','later',at('08:10'),JSON.stringify(row));assert.equal(saved.answers.length,1);assert.equal(saved.answers[0].food,undefined);
 assert.throws(()=>recordRhythmAnswer(saved,'unknown','yes',at('08:10')),/Chưa lưu/);
 assert.throws(()=>recordRhythmAnswer(saved,'lunch','eaten',at('12:00'),null,'a'.repeat(81)),/Chưa lưu/);
 assert.equal(validRhythmAnswer({...row,score:100}),false);assert.equal(validRhythmAnswer({...row,day:'2026-10-05'}),false);assert.equal(validRhythmAnswer({...row,answer:'skipped'}),false);
 assert.equal(validRhythmAnswer({...row,at:NaN}),false);assert.equal(validRhythmAnswer({...row,food:''}),false);
});

test('survey statistics count actual answers, exclude skips and keep duration separate from sleep quality',()=>{
 let saved=emptyDayRhythm();
 for(const [day,question,answer] of [['2026-10-06','breakfast','eaten'],['2026-10-05','breakfast','skipped'],['2026-10-04','breakfast','skip'],['2026-10-03','lunch','later'],['2026-10-02','sleep-quality','difficult'],['2026-10-01','sleep-quality','rested'],['2026-09-30','sleep-duration','under5'],['2026-09-29','dinner','eaten']])saved=recordRhythmAnswer(saved,question,answer,at('12:00',day));
 const stats=rhythmStats(freeze(saved),'2026-10-06',7);assert.equal(stats.start,'2026-09-30');assert.equal(stats.recordedDays,6);assert.equal(stats.total,6);assert.deepEqual(stats.meals[0],{question:'breakfast',total:2,eaten:1,later:0,skipped:1});assert.equal(stats.sleep.total,2);assert.equal(stats.durations.find(row=>row.answer==='under5').count,1);assert.equal(stats.meals[2].total,0);
 assert.equal(rhythmStats(saved,'2026-10-06',30).total,7);
 assert.equal(rhythmStats(recordRhythmAnswer(emptyDayRhythm(),'sleep-quality','difficult',at('12:00')),'2026-10-06').durations.reduce((sum,row)=>sum+row.count,0),0);
});

test('settings/answer deletion use stale-edit baselines and preserve all unrelated diary data',()=>{
 let saved=recordRhythmAnswer(emptyDayRhythm(),'lunch','later',at('12:00'));
 const baseline=JSON.stringify(saved.settings),next={...saved.settings,mode:'student',startAt:'07:00',days:[5,1]};
 const changed=saveRhythmSettings(freeze(saved),next,baseline);assert.deepEqual(changed.settings.days,[1,5]);assert.deepEqual(changed.answers,saved.answers);assert.throws(()=>saveRhythmSettings(changed,next,baseline),/thay đổi/);
 assert.throws(()=>deleteRhythmAnswer(changed,'2026-10-06','lunch','old'),/đổi/);assert.equal(deleteRhythmAnswer(changed,'2026-10-06','lunch',JSON.stringify(saved.answers[0])).answers.length,0);
 const diary={...emptyDiary(),entries:[{id:'private',day:'2026-10-05',text:'Giữ điều riêng của tôi',mood:''}],reminders:[reminder()],rhythm:changed};assert.equal(validEverydayRecord(LIFE_KEYS.diary,diary),true);assert.deepEqual(diary.entries,[{id:'private',day:'2026-10-05',text:'Giữ điều riêng của tôi',mood:''}]);
});

test('strict validation rejects impossible hours, unrecognized answers, duplicate days and hidden data',()=>{
 const settings=emptyDayRhythm().settings;
 for(const patch of [{startAt:'24:00'},{wakeAt:'6:00'},{days:[1,1]},{days:[7]},{commuteMinutes:-1},{commuteMinutes:181},{commuteMinutes:1.5},{mode:'office'},{startAt:'07:00',endAt:'07:00'},{wakeAt:'07:00',sleepAt:'07:00'},{tracking:true}])assert.equal(validRhythmSettings({...settings,...patch}),false,JSON.stringify(patch));
 const row=recordRhythmAnswer(emptyDayRhythm(),'sleep-quality','rested',at('08:00')).answers[0];
 assert.equal(validDayRhythm({...emptyDayRhythm(),answers:[row,row]}),false);assert.equal(validDayRhythm({...emptyDayRhythm(),insomnia:true}),false);assert.deepEqual(dayRhythm(null),emptyDayRhythm());assert.equal(validEverydayRecord(LIFE_KEYS.diary,emptyDiary()),true);
});

test('the answer capacity never silently truncates earlier entries; edits and explicit deletion remain possible',()=>{
 let saved=emptyDayRhythm();const date=Date.parse('2025-01-01T12:00:00Z');
 for(let i=0;i<540;i++){const day=new Date(date+i*86400000).toISOString().slice(0,10);saved=recordRhythmAnswer(saved,'breakfast','eaten',at('08:00',day));}
 assert.equal(validDayRhythm(saved),true);const before=JSON.stringify(saved);assert.throws(()=>recordRhythmAnswer(freeze(saved),'lunch','later',at('12:00')),/đầy/);assert.equal(JSON.stringify(saved),before);
 const latest=saved.answers[0],edited=recordRhythmAnswer(saved,'breakfast','skipped',latest.at,JSON.stringify(latest));assert.equal(edited.answers.length,540);assert.equal(deleteRhythmAnswer(edited,latest.day,'breakfast',JSON.stringify(edited.answers[0])).answers.length,539);
});

test('rhythm backups round-trip through both device and account data without enabling sync consent',()=>{
 const diary={...emptyDiary(),entries:[{id:'entry',day:'2026-10-05',text:'Bản trước vẫn ở đây',mood:''}],rhythm:recordRhythmAnswer(routine(),'breakfast','eaten',at('08:00'))};
 const records=normalizeRecords({[LIFE_KEYS.diary]:JSON.stringify(diary)});assert.deepEqual(JSON.parse(records[LIFE_KEYS.diary]),diary);assert.throws(()=>assertLifeConsent(records,{}));
 for(const data of [{app:'Tôi Tự Lập',group:'diary',data:diary},{app:'Tôi Tự Lập',data:{},deviceTools:{diary}},{app:'Tôi Tự Lập',data:records}]){
  const backup=parseBackup(JSON.stringify(data)),restored=selectBackup(backup.candidates,{[LIFE_KEYS.diary]:backup.candidates[0].id},{});assert.deepEqual(restored.tools.diary,diary);assert.equal(restored.records[LIFE_CONSENT],undefined);
 }
 const invalid={...diary,rhythm:{...diary.rhythm,answers:[{...diary.rhythm.answers[0],score:99}]}};assert.equal(normalizeRecords({[LIFE_KEYS.diary]:JSON.stringify(invalid)})[LIFE_KEYS.diary],undefined);
});

test('each time window has usable destinations and available artwork, including guides and local music',async()=>{
 assert.equal(RHYTHM_PHASES.length,8);
 for(const [phase,features] of Object.entries(RHYTHM_FEATURES)){
  assert.ok(features.length>=3,phase);assert.equal(new Set(features.map(row=>row.key)).size,features.length);
  for(const row of features){await access(new URL('../public'+row.photo,import.meta.url));assert.ok(row.title&&row.value&&row.label&&row.alt);if(row.action.kind==='rhythm-guide')assert.ok(rhythmGuide(row.action.id));else if(row.action.kind==='rhythm-music')assert.equal(row.action.id,'rhythm:music');else{const route=reliefDestination(row.action.id);assert.ok(route);if('collection' in route)assert.ok(MEAL_COLLECTIONS.some(collection=>collection.id===route.collection));}}
 }
 for(const guide of RHYTHM_GUIDES){if(guide.action.kind==='shopping-pick'){assert.ok(BUYING_DISHES.some(dish=>dish.id===guide.action.recordId&&dish.title===guide.title));assert.equal(guide.action.appId,'shopping');}else assert.ok(reliefDestination(guide.action.id));assert.ok(guide.points.length>=2);for(const source of guide.source||[])assert.match(source.url,/^https:\/\/(www.nhs.uk|www.nhlbi.nih.gov)\//);}
});

test('empty and preview feeds are useful without invented private records; rendering does not mutate frozen sources',()=>{
 const stored=freeze(values()),rhythm=freeze(emptyDayRhythm()),before=JSON.stringify(stored);
 for(const time of ['03:00','05:30','06:00','12:00','15:00','17:00','20:00','23:00']){
  const context=rhythmContext(at(time),rhythm),feed=todayRhythmFeatures([],stored,null,at(time),context,rhythm);assert.ok(feed.length>=3);assert.ok(feed.every(row=>row.reason.startsWith('Gợi ý theo giờ')));
 }
 assert.equal(JSON.stringify(stored),before);
});

test('meal and shopping suggestions read the right period and genuine records, respecting conflicts and history opt-out',()=>{
 const stored=values();stored.pantry.meals=[{id:'dinner',title:'Tối đã chọn',day:'2026-10-06',status:'planned',slot:'toi',ingredients:'',note:''},{id:'breakfast',title:'Sáng đã ăn',day:'2026-10-06',status:'eaten',slot:'sang',ingredients:'',note:''}];
 stored.shopping.items=[{id:'later',title:'Mua sau',need:'later',bought:false},{id:'ready',title:'Đã mua',need:'now',bought:true},{id:'gone',title:'Đã xoá',need:'now',bought:false,deletedAt:1},{id:'real',title:'Rau cho bữa tối',need:'now',bought:false}];
 const rhythm=emptyDayRhythm();let context=rhythmContext(at('06:00'),rhythm);const morning=todayRhythmFeatures([],freeze(stored),null,at('06:00'),context,rhythm);assert.equal(morning[0].action.recordId,'breakfast');assert.match(morning[0].tag,/ăn rồi/);assert.ok(!morning.some(row=>row.action.recordId==='dinner'));
 context=rhythmContext(at('17:00'),rhythm);let feed=todayRhythmFeatures([],stored,null,at('17:00'),context,rhythm);assert.match(feed[0].title,/Rau cho bữa tối/);assert.match(feed[0].reason,/2 món/);assert.ok(feed.some(row=>row.action.recordId==='dinner'));
 for(const [conflicts,history,preview] of [[{pantry:{},shopping:{}},true,false],[{},false,false],[{},true,true]]){feed=todayRhythmFeatures([],stored,null,at('17:00'),context,rhythm,conflicts,history,preview);assert.ok(feed.every(row=>row.reason.startsWith('Gợi ý theo giờ')));}
});

test('late-night feeds stay quiet unless the user chooses a night shift or early start',()=>{
 const stored=values();stored.writing.draft='Private text';const rhythm=emptyDayRhythm(),context=rhythmContext(at('03:00'),rhythm);
 const feed=todayRhythmFeatures([],stored,null,at('03:00'),context,rhythm);assert.equal(context.quiet,true);assert.ok(feed.every(row=>!['task','checklist','writing'].includes(row.action.kind)));assert.ok(!feed.some(row=>/Private text/.test(JSON.stringify(row))));
 const shift=recordRhythmAnswer(rhythm,'night-intent','shift',at('03:00')),shiftContext=rhythmContext(at('03:10'),shift);assert.equal(shiftContext.quiet,false);assert.equal(todayRhythmFeatures([],stored,null,at('03:10'),shiftContext,shift)[0].action.id,'rhythm:noheat');
});
