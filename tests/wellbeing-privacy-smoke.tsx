import assert from 'node:assert/strict';
import {HealthWorkspace} from '../components/health-workspace';
import {MoodWorkspace} from '../components/wellbeing-workspace';
import {SaveToCollection} from '../components/collection-save';
import {emptyCollections} from '../lib/collections-records.mjs';

const writes:any[]=[],collections:any[]=[],views:string[]=[];
const account:any={isMember:false,session:{account:null}};
const life:any={ready:true,conflicts:{},consent:{diary:false},values:{pantry:{},diary:{entries:[]}},set:(...args:any[])=>{writes.push(args);return true;}};
const sound={playing:false,starting:false,preset:'rain',seconds:0,volume:.2,minutes:1,stop:()=>{},choose:()=>{},start:()=>{},setVolume:()=>{},setMinutes:()=>{}};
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
console.log('PASS: health snapshots and mood diary require fresh informed consent; changing owner or storage resets acceptance; clearing drafts never deletes persistent records.');
