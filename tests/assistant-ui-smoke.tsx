import React from 'react';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {renderToStaticMarkup} from 'react-dom/server';
import {CoachWorkspace,CoachToolsHub,CoachQuickChip,CoachAttachPanel,CoachAttachmentCard,CoachAnswerProgress,CoachAnswerChoices,CoachAnswerSources,CoachToolsPanel,CoachModeOptions,CoachDefaultMode,CoachDataPanel} from '../components/coach-workspace';
import {CoachComposer} from '../components/coach-composer';
import {CoachHistoryPanel} from '../components/coach-history-panel';
import {ASSISTANT_APPS,ASSISTANT_MODES} from '../lib/assistant-catalog.mjs';
import {COMMUNITY_OPEN} from '../lib/launch-locks';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
import {respondAssistant} from '../lib/assistant-engine.mjs';
import {assistantRecordSelection} from '../lib/assistant-conversation.mjs';
import {createAssistantRequest} from '../lib/assistant-protocol.mjs';
import {runAssistantProvider} from '../lib/assistant-provider';
import {emptyDiary,emptyFinance,emptyShopping,emptyPantry} from '../lib/everyday';
import {emptyHome,emptyPacking,emptyWriting,emptyReading} from '../lib/life-tools';
import {emptyMoving} from '../lib/moving';
import {emptyPapers} from '../lib/papers-os.mjs';
import {emptyChecklists} from '../lib/checklists.mjs';
import type {AssistantAction,AssistantContext,AssistantMessage} from '../lib/assistant-types';

const noop=()=>{},at=Date.parse('2026-10-07T06:30:00+07:00');
const values={diary:emptyDiary(),finance:emptyFinance(),shopping:emptyShopping(),pantry:emptyPantry(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting(),guides:emptyReading(),moving:emptyMoving(),papers:emptyPapers()};
const tasks=[{id:'t',text:'Nộp bản báo cáo có dấu tiếng Việt và một tên rất dài để kiểm tra nội dung hiển thị',dueOn:'2026-10-07',promoted:true,done:false}];
const context=buildAssistantContext({at,ready:true,values,tasks,checklists:emptyChecklists()});
let states=0;
const render=(snapshot:AssistantContext,messages:AssistantMessage[],mode='help',activeQuickId:number|null=null)=>renderToStaticMarkup(<CoachWorkspace context={snapshot} messages={messages} mode={mode} onMode={noop} onSend={noop} onOpen={noop} onPreferences={noop} onHistory={noop} onNew={noop} activeQuickId={activeQuickId} onQuick={noop} renderDraft={message=><section aria-label="Bản chuẩn bị có thể sửa"><p>{message.quickRequest}</p><button type="button">Xác nhận lưu</button></section>} notify={noop}/>);
const verify=async(html:string)=>{
 assert.doesNotMatch(html,/undefined|NaN|Invalid Date/);
 let depth=0;for(const match of html.matchAll(/<\/?button\b[^>]*>/g)){if(match[0].startsWith('</'))depth--;else{assert.equal(depth,0,'No nested actions');depth++;}}assert.equal(depth,0);
 for(const [,src] of html.matchAll(/<img[^>]+src="([^"]+)"/g))await access(process.cwd()+'/public'+src);
 assert.match(html,/class="cg-tools-trigger"/);
 assert.doesNotMatch(html,/class="cg-connections"|class="cg-mode-content"|class="cg-data-panel"/);
 assert.match(html,/aria-label="Xem lịch sử trò chuyện"/);
 const newChat=html.match(/<button\b[^>]*class="cg-new-thread"[^>]*>[\s\S]*?<\/button>/)?.[0];
 assert.ok(newChat,'New conversation is available in every workspace state');
 assert.match(newChat,/type="button"/);assert.match(newChat,/<span>Chat mới<\/span>/,'The action has a visible label beside its icon');
 const controls=html.slice(html.indexOf('class="cg-context-controls"'));
 const contextButtons=[...controls.matchAll(/<button\b[^>]*>/g)];assert.equal(contextButtons.length,2);
 for(const button of contextButtons)assert.match(button[0],/type="button"/,'Composer settings never submit an unsent question');
 assert.doesNotMatch(html,/class="cg-bottom-note"/);
 states++;
};
for(const ready of [false,true])for(const mode of ASSISTANT_MODES)for(const theme of ['light','dark']){
 const snapshot=ready?context:buildAssistantContext({at,ready:false,values,tasks});
 const html='<div class="iphone-shell" data-theme="'+theme+'"><section class="app-coach">'+render(snapshot,[{id:1,role:'assistant',text:'Welcome'}],mode.id)+'</section></div>';
 await verify(html);
 const modeOptions=renderToStaticMarkup(<CoachModeOptions mode={mode.id} onMode={noop}/>);
 assert.ok(modeOptions.includes('aria-pressed="true"'));
 assert.equal((html.match(/data-suggestion=/g)||[]).length>=2,true);
 for(const item of ASSISTANT_MODES)assert.ok(modeOptions.includes(item.note),'Each support mode explains what it does');
 assert.equal((modeOptions.match(/aria-pressed="true"/g)||[]).length,1);
 assert.equal((modeOptions.match(/data-mode="/g)||[]).length,ASSISTANT_MODES.length+1,'Eight compact buttons and one description');
 assert.ok(modeOptions.includes('<h4>'+mode.title+'</h4>'),'The description follows the chosen mode');
 assert.doesNotMatch(html,/<details class="cg-extra-suggestions"/,'Every start suggestion shows as a tile; none is hidden');
 assert.ok((html.match(/data-suggestion=/g)||[]).length<=4,'At most four tiles');
 if(!ready){assert.match(html,/Đang mở dữ liệu của bạn/);assert.doesNotMatch(html,/Nộp bản báo cáo/);}
}

// Recorded concerns lead, while quiet hours and disabled scopes keep suitable generic choices.
const entry=render(context,[{id:1,role:'assistant',text:'Welcome'}]);
const renderTools=(snapshot:AssistantContext,appQuery='',appGroup='Tất cả')=>renderToStaticMarkup(<CoachToolsPanel context={snapshot} appQuery={appQuery} appGroup={appGroup} onFilter={noop} onOpen={noop} scrollTopRef={{current:186}}/>);
for(const appQuery of ['soan do','không có ứng dụng với tên này']){
 const html=renderTools(context,appQuery);
 assert.ok(html.includes('value="'+appQuery+'"'));
 assert.match(html,/Xóa bộ lọc/);
 const apps=[...html.matchAll(/data-app-id="([^"]+)"/g)].map(match=>match[1]);
 assert.deepEqual(apps,appQuery==='soan do'?['pack']:[]);
 assert.match(html,new RegExp('role="status" aria-live="polite">'+apps.length+' công cụ'));
 states++;
}
const restoredTools=renderToStaticMarkup(<CoachWorkspace context={context} messages={[]} mode="help" onMode={noop} onSend={noop} onOpen={noop} onPreferences={noop} onHistory={noop} onNew={noop} activeQuickId={null} onQuick={noop} renderDraft={()=>null} notify={noop} initialView={{dataOpen:true,connectionsOpen:true,modesOpen:true,appQuery:'soan do',appGroup:'Tất cả'}}/>);
assert.equal((restoredTools.match(/aria-expanded="true"/g)||[]).length,1,'Restored utility panels are exclusive');
assert.match(restoredTools,/aria-controls="cg-tools-hub"/);states++;
const restoredApps=renderToStaticMarkup(<CoachWorkspace context={context} messages={[]} mode="help" onMode={noop} onSend={noop} onOpen={noop} onPreferences={noop} onHistory={noop} onNew={noop} activeQuickId={null} onQuick={noop} renderDraft={()=>null} notify={noop} initialView={{dataOpen:false,connectionsOpen:false,modesOpen:false,appsOpen:true,appQuery:'',appGroup:'Tất cả'}}/>);
assert.match(restoredApps,/aria-controls="cg-apps"/,'Mở trang công cụ keeps the full list');
{
 // Tất cả công cụ: hỏi ngay trong trò chuyện, Mở để vào trang công cụ, nhóm dạng nút.
 const asked:string[]=[];
 const all=renderToStaticMarkup(<CoachToolsPanel context={context} appQuery="" appGroup="Tất cả" onFilter={noop} onOpen={noop} onAsk={app=>asked.push(app.id)} onBack={noop}/>);
 const apps=ASSISTANT_APPS.filter(app=>app.id!=='coach');
 assert.equal((all.match(/data-ask="/g)||[]).length,apps.length,'Every tool can be asked about in the chat');
 assert.equal((all.match(/>Mở</g)||[]).length,apps.length,'Every tool still opens its page');
 assert.match(all,/Chọn Hỏi để Cò Vàng trả lời ngay trong trò chuyện/);assert.match(all,/placeholder="Tìm và hỏi về công cụ…"/);
 assert.match(all,/role="group" aria-label="Nhóm công cụ"/);assert.match(all,/aria-pressed="true">Tất cả</);assert.match(all,/Về Công cụ/);
 assert.ok(all.indexOf('data-ask="money"')<all.indexOf('data-app-id="money"'),'Hỏi comes before Mở');
 assert.match(renderToStaticMarkup(<CoachToolsPanel context={context} appQuery="ví" appGroup="Tất cả" onFilter={noop} onOpen={noop} onAsk={noop}/>),/aria-label="Hỏi Cò Vàng về Ví tự lập"/);
 assert.doesNotMatch(renderToStaticMarkup(<CoachToolsPanel context={context} appQuery="" appGroup="Tất cả" onFilter={noop} onOpen={noop}/>),/data-ask=/,'Without a chat handler the list only opens tools');
 states++;
}
const modeChanges:string[]=[];
const modePanel=CoachModeOptions({mode:'help',onMode:next=>modeChanges.push(next)});
for(const button of modePanel.props.children[1].props.children)button.props.onClick();
assert.deepEqual(modeChanges,ASSISTANT_MODES.map(mode=>mode.id));
assert.match(renderToStaticMarkup(modePanel),/Áp dụng cho câu hỏi tiếp theo/);states++;
{
 // Mẫu 142: câu hỏi thử gửi ngay theo cách đang chọn, hàng Mặc định khi mở chat, và bảng chọn mặc định.
 const asked:string[]=[];let opened=0;
 const panel=CoachModeOptions({mode:'check',onMode:noop,examples:['Tôi cần kiểm tra những gì?','Tìm mục đã lưu'],onExample:question=>asked.push(question),defaultMode:'prepare',onDefaultOpen:()=>{opened++;}});
 const markup=renderToStaticMarkup(panel);
 assert.match(markup,/<h4>Rà lại<\/h4><p>Cò Vàng rà Checklist/);
 assert.match(markup,/role="group" aria-label="Hỏi thử theo cách Rà lại"/);
 assert.match(markup,/Mặc định khi mở chat<\/span><strong>Chuẩn bị<\/strong>/);
 for(const button of panel.props.children[2].props.children[2].props.children)button.props.onClick();
 assert.deepEqual(asked,['Tôi cần kiểm tra những gì?','Tìm mục đã lưu']);
 panel.props.children[3].props.children[0].props.onClick();assert.equal(opened,1);
 assert.doesNotMatch(renderToStaticMarkup(<CoachModeOptions mode="check" onMode={noop}/>),/Mặc định khi mở chat|Hỏi thử/,'Without handlers the panel only switches modes');
 assert.match(renderToStaticMarkup(<CoachModeOptions mode="incident" onMode={noop}/>),/gọi 113 hoặc 115 trước/);
 const picked:string[]=[];let back=0;
 const defaults=CoachDefaultMode({value:'incident',onChange:mode=>picked.push(mode),onBack:()=>{back++;}});
 const list=renderToStaticMarkup(defaults);
 assert.equal((list.match(/role="radio"/g)||[]).length,ASSISTANT_MODES.length-1,'Sự cố is not offered as a default');
 assert.doesNotMatch(list,/data-mode="incident"/);
 assert.equal((list.match(/aria-checked="true"/g)||[]).length,1);assert.match(list,/data-mode="help" aria-checked="true"/,'An invalid default shows Gỡ rối');
 assert.match(list,/Sự cố không đặt làm mặc định/);
 for(const button of defaults.props.children[2].props.children)button.props.onClick();
 assert.equal(picked.length,ASSISTANT_MODES.length-1);
 defaults.props.children[0].props.onClick();assert.equal(back,1);
 const sheet=renderToStaticMarkup(<CoachWorkspace context={context} messages={[]} mode="help" onMode={noop} onSend={noop} onOpen={noop} onPreferences={noop} onHistory={noop} onNew={noop} activeQuickId={null} onQuick={noop} renderDraft={()=>null} notify={noop} defaultMode="split" onDefaultMode={noop} initialView={{dataOpen:false,connectionsOpen:false,modesOpen:false,modeDefaultOpen:true,appQuery:'',appGroup:'Tất cả'}}/>);
 assert.match(sheet,/aria-controls="cg-mode-default"/,'Mặc định khi mở chat opens from the Cách hỗ trợ trigger');
 {
  // Lời chào theo buổi và nút Riêng tư cạnh Chat mới.
  const hero=renderToStaticMarkup(<CoachWorkspace context={{...context,day:'2026-12-16',time:'08:35'}} messages={[]} mode="help" onMode={noop} onSend={noop} onOpen={noop} onPreferences={noop} onHistory={noop} onNew={noop} activeQuickId={null} onQuick={noop} renderDraft={()=>null} notify={noop} privateMode onPrivateMode={noop}/>);
  assert.match(hero,/<p class="cg-greet" data-part="morning"><strong>Chào buổi sáng!<\/strong><svg[^>]*lucide-sun-medium cg-greet-icon[^>]*aria-hidden="true"[^>]*>.*?<\/svg><span>Thứ tư, 16 tháng 12<\/span><\/p>/);
  const evening=renderToStaticMarkup(<CoachWorkspace context={{...context,day:'2026-12-16',time:'20:10'}} messages={[]} mode="help" onMode={noop} onSend={noop} onOpen={noop} onPreferences={noop} onHistory={noop} onNew={noop} activeQuickId={null} onQuick={noop} renderDraft={()=>null} notify={noop}/>);
  assert.match(evening,/data-part="evening"><strong>Chào buổi tối!<\/strong><svg[^>]*lucide-moon cg-greet-icon/);
  assert.match(hero,/Trò chuyện riêng tư: không lưu, không xem dữ liệu/);
  const order=['id="cg-history-trigger"','class="cg-private-toggle"','class="cg-new-thread"'].map(marker=>hero.indexOf(marker));
  assert.ok(order.every((index,i)=>index>0&&(i===0||index>order[i-1])),'Lịch sử, Riêng tư, rồi Chat mới');
 }
 const withoutHandler=renderToStaticMarkup(<CoachWorkspace context={context} messages={[]} mode="help" onMode={noop} onSend={noop} onOpen={noop} onPreferences={noop} onHistory={noop} onNew={noop} activeQuickId={null} onQuick={noop} renderDraft={()=>null} notify={noop} initialView={{dataOpen:false,connectionsOpen:false,modesOpen:true,modeDefaultOpen:true,appQuery:'',appGroup:'Tất cả'}}/>);
 assert.doesNotMatch(withoutHandler,/aria-controls="cg-mode-default"/);assert.match(withoutHandler,/aria-controls="cg-mode-options"/);
 states++;
}
{
 // Mẫu 134: bản đồ nguồn, nhóm bật/tắt, và công tắc riêng cho từng công cụ.
 const dataMarkup=renderToStaticMarkup(<CoachDataPanel context={context} onPreferences={noop} onOpen={noop} sourcesOff={['documents']} onSourcesOff={noop}/>);
 assert.match(dataMarkup,/class="cg-data-map"/);assert.match(dataMarkup,/<svg viewBox="0 0 340 300"/);
 assert.equal((dataMarkup.match(/class="cg-data-node"/g)||[]).length,8,'Eight tools around Cò Vàng');
 assert.match(dataMarkup,/aria-label="Giấy tờ: đã tắt\. Xem chi tiết"/,'A tool switched off on its own is drawn dashed');
 assert.match(dataMarkup,/class="is-off"/);assert.match(dataMarkup,/class="is-on"/);
 assert.equal((dataMarkup.match(/role="switch" aria-checked="(?:true|false)" aria-label="Sử dụng dữ liệu /g)||[]).length,COMMUNITY_OPEN?4:3,'Four group switches, three while the community is locked');
 assert.match(dataMarkup,/Chưa gửi dữ liệu tới dịch vụ AI bên ngoài|chưa gửi dữ liệu tới dịch vụ AI bên ngoài/);
 assert.match(dataMarkup,/Tất cả nguồn <span>/);assert.match(dataMarkup,/aria-label="Cho Cò Vàng xem Ví tự lập"/);
 assert.doesNotMatch(dataMarkup,/Dữ liệu Cò Vàng/);
 const readOnly=renderToStaticMarkup(<CoachDataPanel context={context} onPreferences={noop} onOpen={noop}/>);
 assert.doesNotMatch(readOnly,/Cho Cò Vàng xem /,'No tool switches without a handler');
 states++;
}
const groupedTools=renderTools(context);
assert.match(groupedTools,/aria-label="Công cụ trong Tôi Tự Lập"/);
assert.match(groupedTools,/role="region" aria-label="Kết quả tìm công cụ" tabindex="0"/);
assert.equal((groupedTools.match(/class="cg-app-group"/g)||[]).length,7);
const connectedAppIds=[...groupedTools.matchAll(/data-app-id="([^"]+)"/g)].map(match=>match[1]);
assert.equal(new Set(connectedAppIds).size,connectedAppIds.length,'Each connected tool appears once');
assert.deepEqual(connectedAppIds.sort(),ASSISTANT_APPS.filter(app=>app.id!=='coach').map(app=>app.id).sort(),'The tool picker includes the current catalogue, including newly added apps');
for(const app of ASSISTANT_APPS.filter(app=>app.id!=='coach'))assert.ok(groupedTools.includes('data-app-id="'+app.id+'"'),'Every app has a real connection');
for(const appQuery of ['', 'soan do']){
 const tools=renderToStaticMarkup(<CoachToolsPanel context={context} appQuery={appQuery} appGroup="Tất cả" onFilter={noop} onOpen={noop}><section aria-label="Liên quan đến chuyện này">Mở công cụ liên quan</section></CoachToolsPanel>);
 assert.equal(tools.includes('Mở công cụ liên quan'),!appQuery,'Searching shows matching results without unrelated conversation shortcuts');
 if(!appQuery)assert.ok(tools.indexOf('type="search"')<tools.indexOf('Liên quan đến chuyện này'),'Search remains the first tool control');
 states++;
}
states++;
const unorderedTools=renderTools(context,'ĐỒ, SOẠN');
assert.deepEqual([...unorderedTools.matchAll(/data-app-id="([^"]+)"/g)].map(match=>match[1]),['pack']);states++;
const wrongGroup=renderTools(context,'soan do','Đời sống');
assert.match(wrongGroup,/Chưa tìm thấy trong nhóm Đời sống/);assert.match(wrongGroup,/Xóa bộ lọc/);
assert.doesNotMatch(wrongGroup,/class="cg-app-group"/);states++;
for(const [snapshot,id,label,state] of [
 [buildAssistantContext({at,ready:false,values}),'tasks','Đang mở dữ liệu','loading'],
 [buildAssistantContext({at,ready:true,values,preferences:{plans:false}}),'tasks','Cò Vàng không đọc','disabled'],
 [buildAssistantContext({at,ready:true,values,conflicts:{finance:values.finance}}),'money','Cần chọn bản lưu','conflict'],
 [context,'explore','Chưa có dữ liệu mới','unavailable'],
] as const){
 const html=renderTools(snapshot);
 assert.ok(html.includes(label));
 const button=html.match(new RegExp('<button[^>]+data-app-id="'+id+'"[^>]*>'))?.[0];assert.ok(button);
 assert.ok(button.includes('data-source-state="'+state+'"'));assert.doesNotMatch(button,/disabled=/);
 states++;
}
assert.equal([...entry.matchAll(/data-suggestion="([^"]+)"/g)][0][1],'task');
assert.ok(entry.indexOf('data-suggestion="task"')<entry.indexOf('class="cg-context-controls"'),'Useful situations precede method selection');
assert.equal((entry.match(/data-suggestion=/g)||[]).length,4,'Recorded concerns and the generic choices share the four start tiles');
const expandedStart=renderToStaticMarkup(<CoachWorkspace context={context} messages={[]} mode="help" onMode={noop} onSend={noop} onOpen={noop} onPreferences={noop} onHistory={noop} onNew={noop} activeQuickId={null} onQuick={noop} renderDraft={()=>null} notify={noop} initialView={{dataOpen:false,connectionsOpen:false,modesOpen:true,appQuery:'',appGroup:'Tất cả',suggestionsOpen:true}}/>);
assert.match(expandedStart,/aria-controls="cg-mode-options"/);
assert.match(renderToStaticMarkup(<CoachModeOptions mode="help" onMode={noop}/>),/Viết bản nháp, bạn sửa và tự gửi/);states++;
const paymentValues={...values,finance:{...values.finance,updatedAt:at,lines:[{id:'due',title:'Tiền trọ cần xem',kind:'expense' as const,amount:'500000',paid:false,day:context.day}]}};
const paymentStart=render(buildAssistantContext({at,ready:true,values:paymentValues,tasks}),[]);
assert.ok(paymentStart.includes('data-suggestion="payment"'));
assert.ok(paymentStart.indexOf('data-suggestion="payment"')<paymentStart.indexOf('class="cg-context-controls"'),'A later real payment concern stays visible');states++;
for(const snapshot of [buildAssistantContext({at,ready:true,values,preferences:{plans:false,life:false,wellbeing:false,community:false}}),buildAssistantContext({at:Date.parse('2026-10-07T03:00:00+07:00'),ready:true,values,tasks})]){
 const html=render(snapshot,[]);assert.equal([...html.matchAll(/data-suggestion="([^"]+)"/g)][0][1],'day-now');
 if(!snapshot.preferences.plans)assert.doesNotMatch(html,/Từ điều bạn đã lưu/);
}
for(const listening of [false,true])for(const ready of [false,true]){
 const html=renderToStaticMarkup(<CoachComposer value="Nội dung dài có tiếng Việt\nVà dòng tiếp theo" onChange={noop} onSend={noop} onVoice={noop} listening={listening} ready={ready} inputRef={{current:null}}/>);
 assert.match(html,/maxLength="500"/);assert.match(html,/aria-label="Gửi cho Cò Vàng"/);
 assert.match(html,new RegExp('aria-pressed="'+listening+'"'));
 if(listening)assert.match(html,/role="status"/);
 if(!ready)assert.match(html,/aria-label="Gửi cho Cò Vàng" disabled=""/);
}
const historyMarkup=renderToStaticMarkup(<CoachHistoryPanel items={[{id:'saved',title:'Câu chuyện có tên dài và đầy đủ dấu tiếng Việt',preview:'Bản ghi được giữ nguyên.',updatedAt:at}]} activeId="saved" at={at} onClose={noop} onNew={noop} onSelect={noop} onDelete={()=>true}/>);
assert.match(historyMarkup,/role="dialog" aria-modal="true"/);assert.match(historyMarkup,/Đang mở/);assert.match(historyMarkup,/Câu chuyện có tên dài/);
assert.match(historyMarkup,/Tìm trong các tin nhắn đã lưu/);assert.match(historyMarkup,/aria-current="true"/);
const groupedHistory=renderToStaticMarkup(<CoachHistoryPanel items={[{id:'new',title:'Câu hôm nay',preview:'Giữ bản chuẩn bị',updatedAt:at},{id:'old',title:'Câu hôm qua',preview:'Bản hôm qua',updatedAt:at-86400000}]} activeId="new" at={at} onClose={noop} onNew={noop} onSelect={noop} onDelete={()=>true}/>);
assert.match(groupedHistory,/id="coach-history-today"/);assert.match(groupedHistory,/id="coach-history-yesterday"/);
{
 // Mẫu 162 + 170: hàng gọn có giờ hoặc ngày, ô tìm và nút mới ở đáy, mở thẻ xem trước thay vì mở ngay.
 const rows=renderToStaticMarkup(<CoachHistoryPanel items={[{id:'new',title:'Câu hôm nay',preview:'Giữ bản chuẩn bị',updatedAt:at,mode:'check'},{id:'week',title:'Câu tuần trước',preview:'Bản cũ',updatedAt:at-3*86400000}]} activeId={null} at={at} onClose={noop} onNew={noop} onSelect={noop} onDelete={()=>true}/>);
 assert.match(rows,/aria-haspopup="dialog" data-history-id="new"/);assert.match(rows,/src="\/fix-art\/t-notepad.webp"/);
 assert.match(rows,/<time[^>]*>\d\d:\d\d<\/time>/,'Today shows the time');assert.match(rows,/<time[^>]*>\d\d\/\d\d<\/time>/,'Older days show the date');
 assert.ok(rows.indexOf('class="coach-history-body"')<rows.indexOf('class="coach-history-footer"'),'Search sits at the bottom');
 assert.match(rows,/aria-label="Trò chuyện mới"/);assert.match(rows,/enterKeyHint="search"/);
 const managed=renderToStaticMarkup(<CoachHistoryPanel items={[{id:'pin',title:'Tiền điện tháng 12',preview:'Còn 3 ngày',updatedAt:at-2*86400000,pinnedAt:at,named:true},{id:'new',title:'Câu hôm nay',preview:'Giữ bản chuẩn bị',updatedAt:at}]} activeId={null} at={at} onClose={noop} onNew={noop} onSelect={noop} onDelete={()=>true} onPin={()=>true} onRename={()=>true} textOf={()=>''} oldCount={0} onClearOld={()=>0} onClearAll={()=>true}/>);
 assert.ok(managed.indexOf('id="coach-history-pinned"')<managed.indexOf('id="coach-history-today"'),'Pinned conversations come first');
 assert.match(managed,/aria-label="Quản lý lịch sử: tải bản sao, dọn cuộc cũ, xóa tất cả"/);assert.match(managed,/Chạm giữ để ghim, đổi tên hoặc xóa/);
 assert.doesNotMatch(rows,/Quản lý lịch sử|Chạm giữ/,'Without handlers there is no menu or management view');
 const empty=renderToStaticMarkup(<CoachHistoryPanel items={[]} activeId={null} at={at} onClose={noop} onNew={noop} onSelect={noop} onDelete={()=>true}/>);
 assert.doesNotMatch(empty,/type="search"/);assert.match(empty,/class="coach-history-new is-wide"/);assert.match(empty,/<span>Trò chuyện mới<\/span>/);
 states++;
}
for(const length of [399,400,500]){
 const html=renderToStaticMarkup(<CoachComposer value={'a'.repeat(length)} onChange={noop} onSend={noop} onVoice={noop} listening={false} ready={true} inputRef={{current:null}}/>);
 assert.equal(html.includes('id="coach-character-count"'),length>=400);
 if(length===500)assert.match(html,/Đã chạm giới hạn ký tự/);
 assert.match(html,/enterKeyHint="enter"/);
}
for(const prompt of ['Việc nào nên làm trước?','Mai 8h nhắc mang hồ sơ','Tôi chưa biết mình cần gì','Tôi có lịch gì cần nhớ?']){
 const answer:AssistantMessage={id:3,role:'assistant',...respondAssistant(prompt,context)};
 const messages:AssistantMessage[]=[{id:2,role:'user',text:prompt},answer];
 for(const expanded of [false,true]){
  const html=render(context,messages,'help',expanded?3:null);await verify(html);
  assert.match(html,/role="log"/);
  if(answer.quickRequest&&expanded)assert.doesNotMatch(html,/Sao chép câu trả lời/,'Editing exposes the current preparation instead of copying an old answer');else assert.match(html,/Sao chép câu trả lời/);
  if(answer.detail?.sourceIds.length){assert.match(html,/Nguồn tham chiếu/);assert.match(html,/datetime=/i);}
  if(answer.quickRequest){assert.match(html,expanded?/Bản chuẩn bị có thể sửa/:/Xem bản chuẩn bị/);}
  assert.match(html,/Đổi cách hỗ trợ/);assert.doesNotMatch(html,/class="cg-hero"/);
 }
}

for(const time of ['03:00','06:30','12:00','17:30','20:00','23:00']){
 const snapshot=buildAssistantContext({at:Date.parse('2026-10-07T'+time+':00+07:00'),ready:true,values});
 const answer:AssistantMessage={id:3,role:'assistant',...respondAssistant('Lúc này nên chọn gì?',snapshot)};
 for(const theme of ['light','dark']){
  const html='<div class="iphone-shell" data-theme="'+theme+'"><section class="app-coach">'+render(snapshot,[{id:2,role:'user',text:'Lúc này nên chọn gì?'},answer])+'</section></div>';
  await verify(html);assert.match(html,/aria-label="Chọn điều phù hợp lúc này"/);
  assert.equal((html.match(/class="cg-answer-choice"/g)||[]).length,3);
  for(const choice of answer.detail!.choices!)assert.ok(html.includes(choice.title));
  if(snapshot.daily!.quiet)assert.doesNotMatch(html,/Chốt món sáng mua ngoài/);
 }
}
const preparedValues={...values,
 packing:{...values.packing,updatedAt:at,items:[{id:'keys',title:'Chìa khoá cần mang và một nội dung dài có đủ dấu tiếng Việt',note:'',quantity:'1',round:0 as const,state:'NEEDS_PREP' as const,core:true,custom:true,edited:true,active:true}]},
 papers:{...values.papers,updatedAt:at,items:[{id:'paper',title:'Hồ sơ cần đối chiếu',expiry:'2026-10-08',archived:false}]}};
const leavingContext=buildAssistantContext({at,ready:true,values:preparedValues});
const leavingReply=respondAssistant('Trước khi ra ngoài cần nhớ gì?',leavingContext);
for(const theme of ['light','dark']){
 const html='<div class="iphone-shell" data-theme="'+theme+'"><section class="app-coach">'+render(leavingContext,[{id:2,role:'user',text:'Trước khi ra ngoài cần nhớ gì?'},{id:3,role:'assistant',...leavingReply}])+'</section></div>';
 await verify(html);assert.match(html,/Từ bản ghi/);assert.match(html,/Chìa khoá cần mang/);
}

// Long threads show every earlier answer in full: no collapsed “Xem lại” card. Suggestion chips stay with the newest answer only.
const previousAnswer:AssistantMessage={id:3,role:'assistant',...respondAssistant('Việc nào nên làm trước?',context)};
const currentAnswer:AssistantMessage={id:5,role:'assistant',...respondAssistant('Lúc này nên chọn gì?',context)};
const longThread:AssistantMessage[]=[{id:2,role:'user',text:'Việc nào nên làm trước?'},previousAnswer,{id:4,role:'user',text:'Lúc này nên chọn gì?'},currentAnswer];
for(const theme of ['light','dark']){
 const html='<div class="iphone-shell" data-theme="'+theme+'"><section class="app-coach">'+render(context,longThread)+'</section></div>';
 await verify(html);
 assert.doesNotMatch(html,/cg-earlier-answer|data-earlier-answer|Xem lại câu trả lời:/);
 assert.ok(html.includes(previousAnswer.text));assert.ok(html.includes(currentAnswer.text));
 assert.ok(html.includes(previousAnswer.detail!.title));
 assert.equal((html.match(/class="cg-follow-ups"/g)||[]).length,currentAnswer.detail!.followUps.length?1:0,'gợi ý hỏi tiếp chỉ nằm dưới câu trả lời mới nhất');
}
const reopened=renderToStaticMarkup(<CoachWorkspace context={context} messages={longThread} mode="help" onMode={noop} onSend={noop} onOpen={noop} onPreferences={noop} onHistory={noop} onNew={noop} activeQuickId={null} onQuick={noop} renderDraft={()=>null} notify={noop} initialView={{dataOpen:false,connectionsOpen:false,modesOpen:false,appQuery:'',appGroup:'Tất cả',openAnswerIds:[3],openSourceIds:[3]}}/>);
assert.doesNotMatch(reopened,/cg-earlier-answer/);
assert.match(reopened,/<details class="cg-answer-sources" data-answer-sources="3" open="">/);states++;

// History retains its answer date and references; current status never rewrites old content.
const sourceDetail={...previousAnswer.detail!,at:at-86400000,sourceIds:['tasks']};
for(const [state,label] of [['ready','Có bản ghi'],['empty','Chưa có dữ liệu'],['disabled','Cò Vàng không đọc'],['conflict','Cần chọn bản lưu'],['unavailable','Chưa có dữ liệu mới'],['loading','Đang mở dữ liệu']] as const){
 const snapshot={...context,ready:state!=='loading',sources:context.sources.map(source=>source.id==='tasks'?{...source,state,summary:'PRIVATE STALE SUMMARY'}:source)};
 for(const theme of ['light','dark']){
  const sourceAnswer={...previousAnswer,detail:sourceDetail};
  const html='<div class="iphone-shell" data-theme="'+theme+'"><section class="app-coach">'+render(snapshot,[{id:2,role:'user',text:'Việc nào nên làm trước?'},sourceAnswer])+'</section></div>';
  await verify(html);assert.ok(html.includes(previousAnswer.text));
  assert.match(html,/Danh sách nguồn được lưu cùng câu trả lời/);assert.match(html,/Trạng thái hiện tại/);
  assert.match(html,/06\/10\/2026/);assert.match(html,/data-reference-id="tasks"/);
  assert.ok(html.includes(label));
  const panel=html.slice(html.indexOf('data-answer-sources="3"'),html.indexOf('</details>',html.indexOf('data-answer-sources="3"')));
  if(state!=='ready')assert.doesNotMatch(panel,/PRIVATE STALE SUMMARY/);
  assert.doesNotMatch(panel,/<button[^>]+data-reference-id="tasks"[^>]+disabled=/);
  assert.equal(/class="cg-source-refresh" disabled=""/.test(panel),state==='loading');
 }
}
const referenceOpens:AssistantAction[]=[],referenceToggles:boolean[]=[];let refreshed=0;
const referencePanel=CoachAnswerSources({id:3,detail:{...sourceDetail,sourceIds:['tasks','calendar','library']},context,open:false,onToggle:open=>referenceToggles.push(open),onOpen:action=>referenceOpens.push(action),onRefresh:()=>refreshed++})!;
for(const button of referencePanel.props.children[1].props.children[3].props.children)button.props.onClick();
referencePanel.props.children[1].props.children[4].props.onClick();
referencePanel.props.onToggle({currentTarget:{open:true}});referencePanel.props.onToggle({currentTarget:{open:false}});
assert.deepEqual(referenceOpens,['tasks','calendar','library'].map(id=>ASSISTANT_APPS.find(app=>app.id===id)!.action));
assert.equal(refreshed,1);assert.deepEqual(referenceToggles,[true,false]);
assert.equal(CoachAnswerSources({id:3,detail:{...sourceDetail,sourceIds:['invalid']},context,open:false,onToggle:noop,onOpen:noop}),null);

const preparedAnswer:AssistantMessage={id:3,role:'assistant',...respondAssistant('Mai 8h nhắc mang hồ sơ',context)};
assert.ok(preparedAnswer.quickRequest);
const editing=render(context,[{id:2,role:'user',text:'Mai 8h nhắc mang hồ sơ'},preparedAnswer,{id:4,role:'user',text:'Giữ bản này'},currentAnswer],'help',3);
assert.doesNotMatch(editing,/data-earlier-answer="3"/);assert.match(editing,/Bản chuẩn bị có thể sửa/);
assert.match(editing,/<article class="coach-answer">[\s\S]*?Bản chuẩn bị có thể sửa[\s\S]*?<\/article>/);
assert.equal((editing.match(/Bản chuẩn bị có thể sửa/g)||[]).length,1);states++;
const safetyDraft={...preparedAnswer,text:'Giữ hướng dẫn sự cố khi mở bản chuẩn bị',detail:{...preparedAnswer.detail!,mode:'incident' as const,steps:['Rời khỏi khu vực nguy hiểm trước.']}};
const safetyEditing=render(context,[safetyDraft],'help',3);assert.match(safetyEditing,/Giữ hướng dẫn sự cố/);assert.match(safetyEditing,/Rời khỏi khu vực nguy hiểm trước/);assert.match(safetyEditing,/Bản chuẩn bị có thể sửa/);states++;
for(const protectedAnswer of [
 {id:3,role:'assistant' as const,...respondAssistant('Có cháy trong phòng, tôi phải làm gì?',context)},
 {id:3,role:'assistant' as const,text:'Hướng dẫn sự cố cũ',action:{appId:'incident',incidentId:'fire',label:'Mở Sự Cố'}},
 {id:3,role:'assistant' as const,text:'Chuẩn bị trước khi đi khám',action:{appId:'health',label:'Chuẩn bị đi khám'}},
]){
 const html=render(context,[{id:2,role:'user',text:'Cần hướng dẫn'},protectedAnswer,{id:4,role:'user',text:'Cảm ơn'},currentAnswer]);
 assert.doesNotMatch(html,/data-earlier-answer="3"/);assert.ok(html.includes(protectedAnswer.text));states++;
}
const legacyDraft:AssistantMessage={id:3,role:'assistant',text:'Sửa bản trước khi lưu',action:{appId:'calendar',label:'Mở Lịch'},quickRequest:'Mai 8h nhắc mang hồ sơ',quickAt:at};
const legacyHtml=render(context,[{id:2,role:'user',text:'Mai 8h nhắc mang hồ sơ'},legacyDraft]);
assert.ok(legacyHtml.indexOf('>Xem bản chuẩn bị</button>')<legacyHtml.indexOf('>Mở Lịch</button>'));
assert.match(legacyHtml,/class="coach-open-action">Xem bản chuẩn bị/);
assert.match(legacyHtml,/class="cg-secondary-action">Mở Lịch/);states++;
const opened:AssistantAction[]=[];
const choices=CoachAnswerChoices({choices:leavingReply.detail!.choices!,onOpen:action=>opened.push(action)});
for(const button of choices.props.children)button.props.onClick();
assert.deepEqual(opened,leavingReply.detail!.choices!.map(choice=>choice.action),'Every card opens its own exact real action');
const leavingRequest=createAssistantRequest('Trước khi ra ngoài cần nhớ gì?',leavingContext,[],['pack','documents']);
assert.deepEqual(await runAssistantProvider({id:'test',generate:async()=>leavingReply},leavingRequest,new AbortController().signal),leavingReply);
const forged={...leavingReply,detail:{...leavingReply.detail!,choices:leavingReply.detail!.choices!.map((choice,index)=>index?choice:{...choice,action:{...choice.action,recordId:'record-not-in-context'}})}};
await assert.rejects(runAssistantProvider({id:'test',generate:async()=>forged},leavingRequest,new AbortController().signal),/Mục được mở không nằm/);

const namedValues={...values,pantry:{...values.pantry,meals:[
 {id:'meal-old',title:'Bánh bao đã chọn',day:'2026-10-06',slot:'sang' as const,status:'eaten' as const,ingredients:'',note:''},
 {id:'meal-current',title:'Bánh bao đã chọn',day:'2026-10-07',slot:'sang' as const,status:'planned' as const,ingredients:'',note:''}]}};
for(const input of [{values:namedValues},{values:namedValues,preferences:{life:false}},{values,ready:true},{values:namedValues,ready:false}]){
 const query='Xem bữa bánh bao đã chọn',snapshot=buildAssistantContext({at,ready:true,...input,query});
 const result=respondAssistant(query,snapshot);
 for(const theme of ['light','dark']){
  const html='<div class="iphone-shell" data-theme="'+theme+'"><section class="app-coach">'+render(snapshot,[{id:2,role:'user',text:query},{id:3,role:'assistant',...result}])+'</section></div>';
  await verify(html);
  if(result.detail!.choices){assert.match(html,/aria-label="Chọn mục đã lưu"/);assert.match(html,/06\/10\/2026/);assert.match(html,/07\/10\/2026/);}
  else assert.doesNotMatch(html,/class="cg-answer-choice"/);
 }
}
const namedContext=buildAssistantContext({at,ready:true,values:namedValues,query:'Xem bữa bánh bao đã chọn'});
const namedReply=respondAssistant('Xem bữa bánh bao đã chọn',namedContext);
const picked:number[]=[],recordOpens:AssistantAction[]=[];
const selectable=CoachAnswerChoices({choices:namedReply.detail!.choices!,onOpen:action=>recordOpens.push(action),onSelect:index=>picked.push(index)});
for(const card of selectable.props.children){const [ask,open]=card.props.children[1].props.children;ask.props.onClick();open.props.onClick();}
assert.deepEqual(picked,[0,1]);assert.deepEqual(recordOpens,namedReply.detail!.choices!.map(choice=>choice.action));
const namedMessages:AssistantMessage[]=[{id:2,role:'user',text:'Xem bữa bánh bao đã chọn'},{id:3,role:'assistant',...namedReply}];
for(const ready of [true,false])for(const theme of ['light','dark']){
 const html='<div class="iphone-shell" data-theme="'+theme+'"><section class="app-coach">'+render(ready?namedContext:{...namedContext,ready:false},namedMessages)+'</section></div>';
 await verify(html);assert.equal((html.match(/class="cg-choice-ask"/g)||[]).length,2);
 assert.match(html,/Hỏi Cò Vàng về Bánh bao đã chọn, Bữa sáng · 06\/10\/2026/);
 assert.match(html,/Hỏi Cò Vàng về Bánh bao đã chọn, Bữa sáng · 07\/10\/2026/);
 if(!ready)assert.equal((html.match(/class="cg-choice-ask" disabled=""/g)||[]).length,2);
}
const selection=assistantRecordSelection(namedMessages,3,1)!;
const selectedContext=buildAssistantContext({at,ready:true,values:namedValues,query:selection.query,focusRecord:selection.record});
const selectedReply=respondAssistant(selection.query,selectedContext);
const selectedMessages:AssistantMessage[]=[...namedMessages,{id:4,role:'user',text:selection.query,replyTo:3,selectedChoice:1},{id:5,role:'assistant',...selectedReply}];
for(const theme of ['light','dark']){
 const html='<div class="iphone-shell" data-theme="'+theme+'"><section class="app-coach">'+render(selectedContext,selectedMessages)+'</section></div>';
 await verify(html);assert.equal(selectedReply.detail!.choices!.length,1);
 assert.match(html,/Cập nhật lại/);
 assert.equal((html.match(/data-selected="true"/g)||[]).length,1);
 assert.match(html,/Đã chọn/);
}
const selectedRequest=createAssistantRequest(selection.query,selectedContext,selectedMessages,['meal']);
assert.equal(selectedRequest.context.focusFactId,'lookup:meal:meal-current');
assert.deepEqual(await runAssistantProvider({id:'test',generate:async()=>selectedReply},selectedRequest,new AbortController().signal),selectedReply);
const namedRequest=createAssistantRequest('Xem bữa bánh bao đã chọn',namedContext,[],['meal']);
assert.deepEqual(await runAssistantProvider({id:'test',generate:async()=>namedReply},namedRequest,new AbortController().signal),namedReply);
await assert.rejects(runAssistantProvider({id:'test',generate:async()=>namedReply},createAssistantRequest('Xem bữa bánh bao đã chọn',namedContext,[],['tasks']),new AbortController().signal),/Nguồn tham chiếu/);

const request=createAssistantRequest('Việc nào nên làm trước?',context,[],['tasks']);
const reply=respondAssistant(request.message,context);
const active=new AbortController();
assert.deepEqual(await runAssistantProvider({id:'test',generate:async()=>reply},request,active.signal),reply);
for(const bad of [{...reply,detail:{...reply.detail!,sourceIds:['money']}},{...reply,detail:{...reply.detail!,at:at+1}},{text:'Chuẩn bị',quickRequest:'Mai 8h nhắc mang hồ sơ',quickAt:at+1}])await assert.rejects(runAssistantProvider({id:'test',generate:async()=>bad},request,active.signal));
let calls=0;active.abort();
await assert.rejects(runAssistantProvider({id:'test',generate:async()=>{calls++;return reply;}},request,active.signal),{name:'AbortError'});assert.equal(calls,0);
const during=new AbortController();
await assert.rejects(runAssistantProvider({id:'test',generate:async()=>{during.abort();return reply;}},request,during.signal),{name:'AbortError'});
for(const done of [0,2,4]){
 const html=renderToStaticMarkup(<CoachAnswerProgress progress={{label:'Kế hoạch có tên dài, đủ dấu tiếng Việt',done,total:4,parked:done===0?1:0}}/>);
 assert.ok(html.includes('aria-valuenow="'+done+'"'));assert.match(html,/aria-valuemax="4"/);assert.doesNotMatch(html,/NaN|undefined/);states++;
}
const planTasks=tasks.map(task=>({...task,plan:{id:'plan',templateId:'work-deadline',category:'work',name:'Bài nộp',outcome:'Bản đã nộp',step:1,total:1}}));
const planContext=buildAssistantContext({at,ready:true,values,tasks:planTasks}),planReply=respondAssistant('Việc nào nên làm trước?',planContext);
const planRequest=createAssistantRequest('Việc nào nên làm trước?',planContext,[],['tasks']);
assert.deepEqual(await runAssistantProvider({id:'test',generate:async()=>planReply},planRequest,new AbortController().signal),planReply);
await assert.rejects(runAssistantProvider({id:'test',generate:async()=>({...planReply,detail:{...planReply.detail,progress:{...planReply.detail!.progress,done:1}}})},planRequest,new AbortController().signal),/Tiến độ không khớp/);
// Mẫu 102: chọn độ dài trả lời và trò chuyện riêng tư.
const renderWith=(messages:AssistantMessage[],extra:Record<string,unknown>)=>renderToStaticMarkup(<CoachWorkspace context={context} messages={messages} mode="help" onMode={noop} onSend={noop} onOpen={noop} onPreferences={noop} onHistory={noop} onNew={noop} activeQuickId={null} onQuick={noop} renderDraft={()=>null} notify={noop} {...extra}/>);
{
 const start=renderWith([],{answerLength:'short',onAnswerLength:noop,privateMode:false,onPrivateMode:noop});await verify(start);
 assert.match(start,/role="radiogroup" aria-labelledby="cg-length-label"/);
 assert.equal((start.match(/role="radio"/g)||[]).length,3);assert.match(start,/role="radio" aria-checked="true">Ngắn</);
 assert.match(start,/class="cg-private-toggle" aria-pressed="false"/);assert.doesNotMatch(start,/cg-private-card/,'The private chat is a compact toolbar button, not a card');
 assert.ok(start.indexOf('id="cg-history-trigger"')<start.indexOf('cg-private-toggle')&&start.indexOf('cg-private-toggle')<start.indexOf('cg-new-thread'),'The lock sits right beside Chat mới');
 assert.doesNotMatch(start,/class="cg-private-hint"/);
 assert.match(start,/Mình giúp gì cho bạn\?/);assert.match(start,/Thứ tư, 7 tháng 10/);
 const privateStart=renderWith([],{answerLength:'short',onAnswerLength:noop,privateMode:true,onPrivateMode:noop});
 assert.match(privateStart,/class="cg-private-toggle" aria-pressed="true"/);assert.match(privateStart,/class="cg-private-hint"/);states++;
 const answer:AssistantMessage={id:3,role:'assistant',...respondAssistant('Lúc này nên chọn gì?',context)};
 const turn:AssistantMessage[]=[{id:2,role:'user',text:'Lúc này nên chọn gì?'},answer];
 const short=renderWith(turn,{answerLength:'short'});await verify(short);
 assert.match(short,/class="cg-short-lead"/);assert.match(short,/Trả lời ngắn/);assert.match(short,/aria-expanded="false">Xem chi tiết/);
 assert.doesNotMatch(short,/class="coach-answer-text"/,'The short view hides the full text until asked');
 if(answer.detail?.choices?.length)assert.equal((short.match(/<button type="button" class="is-first"/g)||[]).length,1);
 assert.match(short,/Sao chép câu trả lời/);
 const opened=renderWith(turn,{answerLength:'short',initialView:{dataOpen:false,connectionsOpen:false,modesOpen:false,appQuery:'',appGroup:'Tất cả',openDetailIds:[3]}});await verify(opened);
 assert.match(opened,/aria-expanded="true">Thu gọn/);assert.match(opened,/class="coach-answer-text"/);
 const long=renderWith(turn,{answerLength:'long'});await verify(long);
 assert.match(long,/class="coach-answer is-long"/);if(answer.detail?.sourceIds.length)assert.match(long,/<details class="cg-answer-sources" data-answer-sources="3" open="">/);
 const medium=renderWith(turn,{answerLength:'medium'});assert.doesNotMatch(medium,/cg-short-lead/);
 const liked=renderWith([turn[0],{...answer,liked:true}],{answerLength:'medium',onLike:noop});await verify(liked);
 assert.match(liked,/aria-pressed="true" aria-label="Câu trả lời hữu ích"/);
 assert.doesNotMatch(renderWith(turn,{answerLength:'medium'}),/Câu trả lời hữu ích/,'No heart without a handler');
 assert.match(start,/class="cg-add-trigger"/);assert.match(start,/Sáng nay ăn gì\?|Lúc này làm gì\?/);
 const addPanel=renderWith([],{initialView:{dataOpen:false,connectionsOpen:false,modesOpen:false,addOpen:true,appQuery:'',appGroup:'Tất cả'}});
 assert.match(addPanel,/aria-expanded="true" aria-controls="cg-add"/);assert.equal((addPanel.match(/aria-expanded="true"/g)||[]).length,1);
 const privateChat=renderWith(turn,{privateMode:true});await verify(privateChat);
 assert.match(privateChat,/Riêng tư: cuộc trò chuyện này sẽ xoá khi bạn rời trang/);states++;
 const safety:AssistantMessage={id:5,role:'assistant',...respondAssistant('Tôi nghi bị lừa đảo',context)};
 const safetyHtml=renderWith([{id:4,role:'user',text:'Tôi nghi bị lừa đảo'},safety],{answerLength:'short'});
 if(safety.detail?.mode==='incident'||safety.detail?.sourceIds.includes('incident'))assert.doesNotMatch(safetyHtml,/cg-short-lead/,'Safety answers are always shown in full');states++;
}
// Mẫu 123: Công cụ đính kèm mục cụ thể vào câu hỏi.
{
 const bill={appId:'money' as const,recordKind:'payment' as const,recordId:'bill-dien',title:'Tiền điện tháng 12',meta:'Hạn 18/12',value:'420.000 đ'};
 const attachables={money:{state:'ready',items:[bill],total:1},tasks:{state:'disabled',items:[],total:0},calendar:{state:'empty',items:[],total:0},documents:{state:'ready',items:[],total:0}};
 const start=renderWith([],{attachables,attached:[],onAttach:noop});
 assert.match(start,/aria-label="Công cụ: gợi ý liên quan, làm ngay trong trò chuyện, tìm công cụ"/,'Công cụ opens the mẫu 124 panel');
 const plus=renderWith([],{attachables,attached:[bill],onAttach:noop,initialView:{dataOpen:false,connectionsOpen:false,modesOpen:false,addOpen:true,appQuery:'',appGroup:'Tất cả'}});
 assert.match(plus,/aria-controls="cg-add"/);
 assert.doesNotMatch(renderWith([],{attachables,attached:[],onAttach:noop,privateMode:true,initialView:{dataOpen:false,connectionsOpen:false,modesOpen:false,attachOpen:true,appQuery:'',appGroup:'Tất cả'}}),/aria-controls="cg-attach"/,'Private chats never read records, so nothing can be attached');
 const panel=renderToStaticMarkup(<CoachAttachPanel attachables={attachables} attached={[bill]} tab="money" onTab={noop} onAttach={noop} onData={noop} onTools={noop} onOpen={noop}/>);
 assert.match(panel,/role="tablist"/);assert.equal((panel.match(/role="tab"/g)||[]).length,4);
 assert.match(panel,/role="checkbox" aria-checked="true"/);assert.match(panel,/Đính kèm 1 mục/);assert.match(panel,/Mở trang công cụ khác/);
 const off=renderToStaticMarkup(<CoachAttachPanel attachables={attachables} attached={[]} tab="tasks" onTab={noop} onAttach={noop} onData={noop} onTools={noop} onOpen={noop}/>);
 assert.match(off,/Bạn đang tắt phần dữ liệu này cho Cò Vàng/);assert.match(off,/Xem Dữ liệu được phép dùng/);
 const withSuggestions={...attachables,tasks:{state:'empty',items:[],total:0,suggestions:[{appId:'tasks' as const,recordKind:'task' as const,recordId:'suggest-don-phong',title:'Dọn phòng cuối tuần',meta:'Việc nhà',suggested:true as const}]}};
 const suggested=renderToStaticMarkup(<CoachAttachPanel attachables={withSuggestions} attached={[]} tab="tasks" onTab={noop} onAttach={noop} onData={noop} onTools={noop} onOpen={noop}/>);
 assert.match(suggested,/class="cg-suggested-tag"><svg[^]*?<\/svg>Đề xuất</);assert.match(suggested,/Chọn một đề xuất để hỏi Cò Vàng/);assert.match(suggested,/Mở Việc để thêm/);
 assert.match(suggested,/disabled="">Chọn mục để đính kèm</,'Nothing picked yet: no Bỏ đính kèm');
 const mixed=renderToStaticMarkup(<CoachAttachPanel attachables={{...attachables,money:{...attachables.money,suggestions:[{appId:'money' as const,recordKind:'payment' as const,recordId:'suggest-internet',title:'Internet',meta:'Cước hằng tháng',suggested:true as const}]}}} attached={[]} tab="money" onTab={noop} onAttach={noop} onData={noop} onTools={noop} onOpen={noop}/>);
 assert.ok(mixed.indexOf('Tiền điện tháng 12')<mixed.indexOf('Internet'),'Saved records come before suggestions');
 const addOrder=renderWith([],{attachables,attached:[],onAttach:noop,initialView:{dataOpen:false,connectionsOpen:false,modesOpen:false,addOpen:true,appQuery:'',appGroup:'Tất cả'}});
 void addOrder;
 const card=renderToStaticMarkup(<CoachAttachmentCard item={bill} onRemove={noop}/>);
 assert.match(card,/Ví tự lập/);assert.match(card,/420\.000 đ/);assert.match(card,/aria-label="Bỏ đính kèm Tiền điện tháng 12"/);
 const reply={text:'Số dư đủ.',detail:{title:'Trả luôn hôm nay được',mode:'choose',sourceIds:['money'],steps:[],followUps:[],actions:[],at:Date.now(),choices:[{title:'Đánh dấu đã trả 420.000 đ',note:'Mở đúng khoản này trong Ví tự lập để ghi',action:{label:'Ghi đã trả',appId:'money',variant:'cash',recordId:'bill-dien',recordKind:'payment' as const},sourceIds:['money']},{title:'Hoặc nhắc tối 17/12',note:'Soạn lời nhắc',action:{label:'Hẹn nhắc',appId:'calendar'},sourceIds:[],prompt:'Nhắc tôi: Trả tiền điện tháng 12 lúc 20:00 ngày 17/12'}]}};
 const chat=renderWith([{id:2,role:'user',text:'Nên trả luôn hay đợi lương?',attachments:[bill]},{id:3,role:'assistant',...reply}],{answerLength:'medium'});await verify(chat);
 assert.match(chat,/class="cg-attached-list"/);assert.ok(chat.indexOf('cg-attached-list')<chat.indexOf('Nên trả luôn hay đợi lương?'),'The record sits above the question');
 assert.match(chat,/cg-choice-pill" aria-hidden="true">Ghi</);assert.match(chat,/cg-choice-pill" aria-hidden="true">Hẹn</);
 const composer=renderToStaticMarkup(<CoachComposer value="" onChange={noop} onSend={noop} onVoice={noop} listening={false} ready inputRef={{current:null}} hasAttachments attachments={<div className="cg-composer-attached"/>}/>);
 assert.doesNotMatch(composer,/class="coach-send-button"[^>]*disabled/,'A question can be only the attached record');states++;
}
// Mẫu 124: Công cụ gợi ý liên quan, làm ngay trong trò chuyện, tìm để hỏi.
{
 const money=ASSISTANT_APPS.find(app=>app.id==='money')!,meal=ASSISTANT_APPS.find(app=>app.id==='meal')!;
 const hub=(extra:Record<string,unknown>)=>renderToStaticMarkup(<CoachToolsHub context={context} related={[meal,money]} inConversation privateMode={false} query="" onQuery={noop} onAsk={noop} onQuick={noop} onApps={noop} onOpen={noop} {...extra}/>);
 const html=hub({});
 assert.match(html,/Gợi ý theo chuyện bạn đang nói với Cò Vàng\./);assert.match(html,/Liên quan đến chuyện này/);
 assert.equal((html.match(/>Hỏi tiếp</g)||[]).length,2);assert.match(html,/Ví tự lập/);
 assert.match(html,/Làm ngay trong trò chuyện/);for(const label of ['Nhắc','Thêm việc','Cần mua','Soạn tin'])assert.match(html,new RegExp('<span>'+label+'</span>'));
 assert.match(html,/placeholder="Tìm và hỏi về công cụ…"/);assert.match(html,/Mở trang công cụ/);
 const searched=hub({query:'giấy'});assert.match(searched,/aria-label="Hỏi Cò Vàng về Giấy tờ"/);assert.match(searched,/>Mở</);
 const start=hub({inConversation:false});assert.match(start,/Gợi ý lúc này/);assert.match(start,/>Hỏi</);
 const quiet=hub({privateMode:true});assert.doesNotMatch(quiet,/Liên quan đến chuyện này/,'Private chats show no data-based suggestions');assert.match(quiet,/Làm ngay trong trò chuyện/);
 assert.doesNotMatch(hub({onQuick:undefined}),/Làm ngay trong trò chuyện/);
 const chip=renderToStaticMarkup(<CoachQuickChip id="reminder" onRemove={noop}/>);assert.match(chip,/Nhắc/);assert.match(chip,/aria-label="Bỏ công cụ Nhắc"/);
 const turn=renderWith([{id:2,role:'user',text:'Chuyển tiền điện 20:00 thứ năm',tool:'reminder'}],{});await verify(turn);
 assert.match(turn,/class="cg-turn-tool"/);assert.ok(turn.indexOf('cg-turn-tool')<turn.indexOf('Chuyển tiền điện 20:00 thứ năm'));states++;
}
console.log(JSON.stringify({semantic_ui_states:states,app_connections:ASSISTANT_APPS.length-1,assets:'all present',provider_contract:'validated; no network',browser_layout_tested:false}));
