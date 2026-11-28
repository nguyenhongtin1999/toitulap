import test from 'node:test';
import assert from 'node:assert/strict';
import {breathingFrame,moodClock,moodDiaryText,moodMeetingText,moodCheckinPending,moodMeetingEntered,moodStepNeedsConfirmation,nextMoodIndex,searchMood,foldMood,moodView} from '../lib/mood-os.mjs';
import {createMoodSound} from '../lib/mood-sound.mjs';
import {validEverydayRecord} from '../lib/everyday-records.mjs';

test('breathing phase follows actual elapsed time, with no holds and exact boundaries',()=>{
 assert.equal(breathingFrame(300,4.99,5).phase,'in');assert.equal(breathingFrame(300,5,5).phase,'out');assert.equal(breathingFrame(300,10,5).phase,'in');
 assert.equal(breathingFrame(60,4,4).phase,'out');assert.equal(breathingFrame(60,8,4).phase,'in');
 assert.deepEqual(breathingFrame(60,60,5),{elapsed:60,remaining:0,done:true,phase:'in',progress:1});
});
test('timer displays remaining seconds consistently and clamps malformed or finished frames',()=>{
 assert.equal(breathingFrame(180,12.4).remaining,168);assert.equal(breathingFrame(60,999).remaining,0);assert.equal(breathingFrame(1,-10).remaining,300);assert.equal(breathingFrame(300,NaN).elapsed,0);
 assert.equal(moodClock(59.1),'01:00');assert.equal(moodClock(-1),'00:00');assert.equal(moodClock(NaN),'00:00');
});
test('search accepts Vietnamese without accents and searches complete guide content',()=>{
 const tools=[{id:'release',title:'Xả lòng',note:'Viết điều khó nói'}],guides=[{id:'boundary',title:'Giữ giới hạn',summary:'Quan tâm',category:'Bạn bè',steps:['Được phép cần nghỉ']}];
 assert.equal(foldMood('ĐỘNG LỰC'),'dong luc');assert.equal(searchMood('xa long',tools,guides)[0].kind,'tool');assert.equal(searchMood('duoc phep nghi',tools,guides)[0].id,'boundary');assert.equal(searchMood('khongtimthay',tools,guides).length,0);
 assert.equal(moodView('bad',tools),'home');assert.equal(moodView('release',tools),'release');
});
test('new suggestions never repeat the current card and stay in the available deck',()=>{
 for(let current=0;current<8;current++)for(const random of [0,.2,.5,.99,1]){const next=nextMoodIndex(current,8,random);assert.notEqual(next,current);assert.ok(next>=0&&next<8);}
 assert.equal(nextMoodIndex(0,1),0);assert.equal(nextMoodIndex(0,0),0);
});
test('search finds emotions through relevant tool keywords without assuming a diagnosis',()=>{
 assert.equal(searchMood('co don',[{id:'friends',title:'Cùng bạn',note:'Kết nối',keywords:['cô đơn','trò chuyện']}],[])[0].id,'friends');
 assert.equal(searchMood('stress',[{id:'relax',title:'Thả lỏng',note:'Thở',keywords:['xả stress']}],[])[0].id,'relax');
});
test('meeting drafts preserve unknown, zero and invalid budgets without booking or invented fees',()=>{
 const base={mode:'Đi dạo',minutes:'30',when:'Tối thứ Sáu',budget:''};
 assert.match(moodMeetingText(base),/Cùng thống nhất trước/);assert.match(moodMeetingText(base),/30 phút/);assert.match(moodMeetingText(base),/Tối thứ Sáu/);
 assert.match(moodMeetingText({...base,budget:'50.000'}),/Chưa hợp lệ \(50\.000\)/);assert.match(moodMeetingText({...base,budget:'0'}),/Chi phí dự tính cho cả buổi: 0 đ\./);assert.match(moodMeetingText({...base,budget:'50000'}),/50\.000/);
});
test('unsaved check-in choices are protected even without typed notes, and exact saved content clears the guard',()=>{
 const day='2026-10-02',empty={moods:[],energy:'',note:''};
 assert.equal(moodCheckinPending(empty,day,[]),false);
 assert.equal(moodCheckinPending({...empty,note:'  '},day,[]),false);
 for(const choice of [{...empty,moods:['Buồn']},{...empty,energy:'Ít sức'},{...empty,note:'Một dòng kiểm thử'}]){
  assert.equal(moodCheckinPending(choice,day,[]),true);
  const saved=moodDiaryText({...choice,kind:'checkin'},day);
  assert.equal(moodCheckinPending(choice,day,[saved]),false);
  assert.equal(moodCheckinPending({...choice,moods:['Vui','Buồn']},day,[saved]),true);
 }
});
test('meeting mode, duration and personal question checks survive export without implying agreement',()=>{
 const base={mode:'Tại nhà',minutes:'20',when:'',budget:''};
 assert.equal(moodMeetingEntered(base),false);
 assert.equal(moodMeetingEntered({...base,mode:'Gọi online'}),true);
 assert.equal(moodMeetingEntered({...base,minutes:'30'}),true);
 assert.equal(moodMeetingEntered({...base,budget:'0'}),true);
 const check='Mỗi người được bỏ qua câu hỏi';
 assert.equal(moodMeetingEntered(base,[check]),true);
 const text=moodMeetingText({...base,mode:'Gọi online',minutes:'30'},[check,check]);
 assert.match(text,/gọi trò chuyện khoảng 30 phút/);
 assert.match(text,/ĐIỀU MÌNH MUỐN HỎI TRƯỚC/);
 assert.equal(text.split(check).length-1,1);
 assert.doesNotMatch(text,/đã đồng ý|đã xác nhận|đã gửi/i);
 assert.doesNotMatch(moodMeetingText(base),/ĐIỀU MÌNH MUỐN HỎI TRƯỚC/);
});
test('step replacement requires a decision only when it would replace meaningful custom text',()=>{
 assert.equal(moodStepNeedsConfirmation('Bước riêng đang viết','Gợi ý khác',true),true);
 assert.equal(moodStepNeedsConfirmation('Bước riêng đã làm','Gợi ý khác',true),true);
 assert.equal(moodStepNeedsConfirmation('Một gợi ý','Gợi ý khác',false),false);
 assert.equal(moodStepNeedsConfirmation('  ','Gợi ý khác',true),false);
 assert.equal(moodStepNeedsConfirmation('  Nội dung giống nhau ','Nội dung giống nhau',true),false);
});
const emptyDiary=()=>({version:1,updatedAt:0,entries:[],light:{day:'',on:false,ids:[]},reminders:[],goal:{month:'',text:'',review:''},quiet:{from:'22:00',to:'08:00'},interests:[]});
test('check-in retains original feelings as text while remaining valid in the existing Diary',()=>{
 const day='2026-10-02',text=moodDiaryText({kind:'checkin',moods:['Buồn','Vui','Lẫn lộn'],energy:'Ít sức',note:'Đây là dòng thử, không phải tâm trạng thật.'},day);
 assert.match(text,/Buồn, Vui, Lẫn lộn/);assert.match(text,/Ít sức/);
 const diary=emptyDiary();diary.entries.push({id:'mood-test',day,text,mood:'Ít sức'});assert.ok(validEverydayRecord('ttl-life-diary-v1',diary));
 assert.equal(validEverydayRecord('ttl-life-diary-v1',{...diary,entries:[{...diary.entries[0],mood:'Vui'}]}),false);
});
test('all allowed form lengths fit a Diary entry without losing any user text',()=>{
 const moods=['Vui','Bình yên','Mệt','Căng','Buồn','Cô đơn','Bực','Lẫn lộn'],day='2026-10-02';
 for(const input of [{kind:'checkin',note:'a'.repeat(500)},{kind:'release',parts:Array.from({length:4},(_,i)=>String(i).repeat(240))},{kind:'letter',letter:'b'.repeat(1100)}]){
  const text=moodDiaryText({...input,moods,energy:'Còn dư sức'},day);assert.ok(text.length<=1500);if(input.note)assert.ok(text.includes(input.note));if(input.letter)assert.ok(text.includes(input.letter));if(input.parts)for(const p of input.parts)assert.ok(text.includes(p));
  assert.ok(validEverydayRecord('ttl-life-diary-v1',{...emptyDiary(),entries:[{id:'form-test',day,text,mood:'Còn dư sức'}]}));
 }
});

function audioRuntime({pending=false,reject=false,suspended=false}={}){
 const instances=[];let release;
 class Context{
  constructor(){this.state='suspended';this.sampleRate=100;this.currentTime=0;this.destination={};this.sources=[];this.gains=[];this.closed=0;instances.push(this);}
  async resume(){if(pending)await new Promise(resolve=>{release=resolve;});if(reject)throw new Error('blocked');this.state=suspended?'suspended':'running';}
  close(){this.closed++;this.state='closed';return Promise.resolve();}
  createBuffer(channels,length){const samples=new Float32Array(length);this.samples=samples;return {getChannelData:()=>samples};}
  createBufferSource(){const node={started:0,stopped:0,connect(){},disconnect(){},start(){this.started++;},stop(){this.stopped++;}};this.sources.push(node);return node;}
  createGain(){const node={gain:{value:0,setTargetAtTime(value){this.value=value;}},connect(){},disconnect(){}};this.gains.push(node);return node;}
 }
 return {runtime:{AudioContext:Context},instances,release:()=>release()};
}
test('sound engine creates no context until play, bounds gain and releases resources on stop',async()=>{
 const a=audioRuntime(),engine=createMoodSound(a.runtime);assert.equal(a.instances.length,0);assert.equal(await engine.start('rain',.2),true);
 const c=a.instances[0];assert.equal(c.sources[0].started,1);assert.equal(c.sources[0].loop,true);assert.ok(c.samples.every(Number.isFinite));assert.equal(c.gains[0].gain.value,.2*.14);
 engine.setVolume(9);assert.equal(c.gains[0].gain.value,.14);engine.setVolume(NaN);assert.equal(c.gains[0].gain.value,0);engine.stop();assert.equal(c.sources[0].stopped,1);assert.equal(c.closed,1);
});
test('stop during a pending browser resume prevents late playback',async()=>{
 const a=audioRuntime({pending:true}),engine=createMoodSound(a.runtime),started=engine.start('soft',.2);engine.stop();a.release();assert.equal(await started,false);assert.equal(a.instances[0].sources.length,0);assert.equal(a.instances[0].closed,1);
});
test('dispose cancels pending playback and prevents replay after leaving the workspace',async()=>{
 const a=audioRuntime({pending:true}),engine=createMoodSound(a.runtime),started=engine.start('fan',.2);engine.dispose();a.release();assert.equal(await started,false);assert.equal(await engine.start('rain',.2),false);assert.equal(a.instances.length,1);
});
test('audio errors and unsupported browsers do not report successful playback or leak a context',async()=>{
 await assert.rejects(()=>createMoodSound({}).start('rain',.2),/chưa hỗ trợ/);
 const a=audioRuntime({reject:true});await assert.rejects(()=>createMoodSound(a.runtime).start('rain',.2),/blocked/);assert.equal(a.instances[0].closed,1);
 const b=audioRuntime({suspended:true});assert.equal(await createMoodSound(b.runtime).start('rain',.2),false);assert.equal(b.instances[0].sources.length,0);assert.equal(b.instances[0].closed,1);
});
test('changing presets closes the previous source and loops only the selected ambience',async()=>{
 const a=audioRuntime(),engine=createMoodSound(a.runtime);await engine.start('rain',.2);await engine.start('soft',.3);assert.equal(a.instances[0].sources[0].stopped,1);assert.equal(a.instances[0].closed,1);assert.equal(a.instances[1].sources[0].started,1);engine.dispose();assert.equal(a.instances[1].closed,1);
});
