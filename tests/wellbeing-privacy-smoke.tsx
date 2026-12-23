import assert from 'node:assert/strict';
import {HealthWorkspace} from '../components/health-workspace';
import {MoodWorkspace} from '../components/wellbeing-workspace';
import {SaveToCollection} from '../components/collection-save';
import {emptyCollections} from '../lib/collections-records.mjs';

const writes:any[]=[],collections:any[]=[],views:string[]=[];
const account:any={isMember:false,session:{account:null}};
const life:any={ready:true,conflicts:{},consent:{diary:false},values:{pantry:{},diary:{entries:[]}},set:(...args:any[])=>{writes.push(args);return true;}};
const sound={playing:false,starting:false,preset:'rain',seconds:0,volume:.2,minutes:1,stop:()=>{},choose:()=>{},start:()=>{},setVolume:()=>{},setMinutes:()=>{}};
const moodRows:any[]=[],space:any={ready:true,mode:'device',items:[],apply:(changes:any[])=>{moodRows.push(...changes);return {ok:true};}};
(globalThis as any).__wellbeingSpace=space;
const store={data:emptyCollections(),ready:true,error:'',change:(action:any)=>{collections.push(action);return {folders:[action.folder]};}};
Object.assign(globalThis,{window:{addEventListener(){},removeEventListener(){}},__wellbeingAccount:account,__wellbeingLife:life,__wellbeingSound:sound,__wellbeingCollections:store});
let frame:any;
const setup=()=>{frame={cursor:0,refCursor:0,effectCursor:0,refs:[],states:[],effects:[],pending:[]};(globalThis as any).__wellbeingFrame=frame;};
const render=(Component:any,props:any)=>{frame.cursor=0;frame.refCursor=0;frame.effectCursor=0;frame.pending=[];const tree=Component(props);for(const effect of frame.pending)effect();return tree;};
const nodes=(tree:any):any[]=>tree==null||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(nodes):[tree,...nodes(tree.props?.children),...nodes(tree.props?.footer)];
const text=(tree:any):string=>tree==null||typeof tree==='boolean'?'':Array.isArray(tree)?tree.map(text).join(''):typeof tree==='object'?text(tree.props?.children):String(tree);
const button=(tree:any,label:string)=>{const value=nodes(tree).find(n=>n.type==='button'&&(text(n)===label||n.props?.['aria-label']===label));assert.ok(value,label);return value;};
const healthProps={view:'home',isDark:false,onViewChange:(v:string)=>views.push(v),onOpen(){},onMeal(){},onAppearance(){},onExitGuardChange(){}};
// All eight health tools and all existing catalogue pointers remain usable.
setup();let tree=render(HealthWorkspace,healthProps);
const tools=nodes(tree).filter(n=>n.props?.['data-health-tool']);assert.equal(tools.length,9);
for(const tool of tools)tool.props.onClick();assert.equal(views.length,9);
// Clear the temporary preparation without deleting any saved collection or diary data.
button(tree,'Thông tin tham khảo · Công cụ tự ghiCông dụng, nguồn và cách giữ riêng dữ liệu').props.onClick();
tree=render(HealthWorkspace,healthProps);button(tree,'Xoá toàn bộ bản tạm Sức khoẻ').props.onClick();
tree=render(HealthWorkspace,healthProps);button(tree,'Xoá bản tạm').props.onClick();
assert.deepEqual(frame.states[7],{first:[],followup:[],remote:[]});assert.deepEqual(frame.states[8],[]);
assert.ok(Object.values(frame.states[9]).every(value=>value===''));assert.equal(writes.length,0);assert.equal(collections.length,0);

// Saving a health snapshot requires an unchecked, per-action consent; bypassing disabled UI still cannot write.
setup();const source={kind:'note',title:'Phiếu chuẩn bị đi khám',note:'SYNTHETIC PRIVATE NOTE'};
const saveProps={source,privacyNotice:'health',onClose(){}};tree=render(SaveToCollection,saveProps);
nodes(tree).find(n=>n.type==='input'&&n.props.id==='collection-quick-name').props.onChange({target:{value:'Phiếu của tôi'}});
tree=render(SaveToCollection,saveProps);let save=button(tree,'Tạo và lưu');assert.equal(save.props.disabled,true);save.props.onClick();assert.equal(collections.length,0);
nodes(tree).find(n=>n.type==='input'&&n.props.type==='checkbox').props.onChange({target:{checked:true}});
tree=render(SaveToCollection,saveProps);save=button(tree,'Tạo và lưu');assert.equal(save.props.disabled,false);save.props.onClick();assert.equal(collections.length,1);assert.equal(collections[0].folder.items[0].note,source.note);
account.isMember=true;account.session.account={id:'different-owner'};
render(SaveToCollection,saveProps);tree=render(SaveToCollection,saveProps);save=button(tree,'Tạo và lưu');assert.equal(save.props.disabled,true);save.props.onClick();assert.equal(collections.length,1,'owner change requires renewed consent');
assert.match(text(tree),/đồng bộ khi có kết nối/);

// An ordinary note retains the existing one-step save flow; health consent does not affect unrelated folders.
setup();const ordinary={source:{kind:'note',title:'Một công thức',note:'Bản thử không nhạy cảm'},onClose(){}};
tree=render(SaveToCollection,ordinary);nodes(tree).find(n=>n.type==='input'&&n.props.id==='collection-quick-name').props.onChange({target:{value:'Bếp nhỏ'}});
tree=render(SaveToCollection,ordinary);assert.equal(nodes(tree).filter(n=>n.type==='input'&&n.props.type==='checkbox').length,0);
save=button(tree,'Tạo và lưu');assert.equal(save.props.disabled,false);save.props.onClick();assert.equal(collections.length,2);

// The existing emotion -> preview -> diary flow stays intact and cannot save without consent.
account.isMember=false;account.session.account=null;setup();const moodProps={view:'feelings',isDark:false,onViewChange(){},onOpen(){},onTask(){},onAppearance(){},onExitGuardChange(){},onLiveChange(){}};
tree=render(MoodWorkspace,moodProps);nodes(tree).find(n=>n.type==='textarea').props.onChange({target:{value:'A synthetic memory, not a diagnosis'}});
tree=render(MoodWorkspace,moodProps);button(tree,'Xem trước để lưu Nhật ký').props.onClick();
tree=render(MoodWorkspace,moodProps);save=button(tree,'Lưu bản này vào Nhật ký');assert.equal(save.props.disabled,true);save.props.onClick();assert.equal(writes.length,0);
assert.match(text(tree),/lưu trên trình duyệt này/);
nodes(tree).find(n=>n.type==='input'&&n.props.type==='checkbox').props.onChange({target:{checked:true}});
tree=render(MoodWorkspace,moodProps);save=button(tree,'Lưu bản này vào Nhật ký');assert.equal(save.props.disabled,false);
// A storage change invalidates the earlier consent, even while the same preview stays open.
account.isMember=true;account.session.account={id:'owner-a'};life.consent.diary=true;
render(MoodWorkspace,moodProps);tree=render(MoodWorkspace,moodProps);save=button(tree,'Lưu bản này vào Nhật ký');assert.equal(save.props.disabled,true);save.props.onClick();assert.equal(writes.length,0);assert.match(text(tree),/gửi lên tài khoản/);
nodes(tree).find(n=>n.type==='input'&&n.props.type==='checkbox').props.onChange({target:{checked:true}});
tree=render(MoodWorkspace,moodProps);button(tree,'Lưu bản này vào Nhật ký').props.onClick();assert.equal(writes.length,1);assert.equal(writes[0][0],'diary');assert.match(writes[0][1].entries[0].text,/A synthetic memory/);
// Public help and clearing affect drafts only; no stored record deletion or task creation.
const writesBefore=writes.length;tree=render(MoodWorkspace,{...moodProps,view:'home'});
button(tree,'Ghi cảm xúc, chọn một khoảng nghỉCông dụng và quyền riêng tư của bạn↗').props.onClick();
tree=render(MoodWorkspace,moodProps);button(tree,'Xoá bản nháp của lượt mở này').props.onClick();
tree=render(MoodWorkspace,moodProps);button(tree,'Xoá bản nháp').props.onClick();assert.equal(writes.length,writesBefore);assert.ok(frame.states.includes('Đã xoá bản nháp của lượt mở này. Bản Nhật ký và bản sao đã giữ vẫn còn tại nơi lưu.'));
// Leaving with a feeling picked but not saved: the question itself offers Save; saving writes one mood row, then leaves.
const mood=(patch:any={})=>render(MoodWorkspace,{...moodProps,onExitGuardChange:(g:any)=>{if(g)guard=g;},notify:(t:string)=>said.push(t),...patch});
let guard:any=null,left=0;const said:string[]=[],leave=()=>{left++;};
account.isMember=false;account.session.account=null;life.consent.diary=false;setup();mood();guard(leave);assert.equal(left,1,'nothing entered: leaves without a question');
const pick=(id:string)=>{const feelings=nodes(mood({view:'home'})).find(n=>n.props?.onToggle);feelings.props.onToggle(id);};
pick('joy');mood();guard(leave);assert.equal(left,1);tree=mood();
assert.match(text(tree),/☀️ Vui/);assert.match(text(tree),/Chỉ lưu trên máy này/);const keep=button(tree,'Lưu cảm xúc hôm nay');assert.equal(keep.props.disabled,false);
const diaryBefore=writes.length;keep.props.onClick();
assert.equal(moodRows.length,1);assert.equal(moodRows[0].kind,'entry');assert.deepEqual(moodRows[0].data,{feeling:'joy',energy:null,note:''});
assert.equal(left,2);assert.deepEqual(said,['Đã lưu cảm xúc hôm nay.']);assert.equal(writes.length,diaryBefore,'a picked feeling never becomes a diary entry');
mood();guard(leave);assert.equal(left,3,'already saved: no second question');
// A refused save keeps the person on the page with the reason; “Không lưu” still leaves without writing.
setup();pick('sad');mood();guard(leave);space.apply=()=>({ok:false,reason:'Bộ nhớ đầy.'});button(mood(),'Lưu cảm xúc hôm nay').props.onClick();
assert.equal(left,3);assert.match(text(mood()),/Bộ nhớ đầy\./);button(mood(),'Không lưu').props.onClick();assert.equal(left,4);assert.equal(moodRows.length,1);
// Written drafts still need the informed consent of the diary before they are stored on the way out.
setup();tree=mood({view:'release'});nodes(tree).find(n=>n.type==='textarea').props.onChange({target:{value:'A synthetic letter part'}});mood();guard(leave);
tree=mood();save=button(tree,'Lưu rồi rời trang');assert.equal(save.props.disabled,true);save.props.onClick();assert.equal(writes.length,diaryBefore);assert.equal(left,4);
nodes(tree).find(n=>n.type==='input'&&n.props.type==='checkbox').props.onChange({target:{checked:true}});
button(mood(),'Lưu rồi rời trang').props.onClick();assert.equal(writes.length,diaryBefore+1);assert.match(writes.at(-1)[1].entries[0].text,/A synthetic letter part/);assert.equal(left,5);
console.log('PASS: health snapshots and mood diary require fresh informed consent; changing owner or storage resets acceptance; clearing drafts never deletes persistent records.');
