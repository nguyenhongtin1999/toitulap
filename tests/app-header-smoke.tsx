import assert from 'node:assert/strict';
import {isValidElement,type ReactElement,type ReactNode} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ChevronLeft,Settings,ShieldAlert} from 'lucide-react';
import {MiniAppHeader} from '../components/mini-app-header';
import {AvatarFramePicker} from '../components/avatar-frame-picker';
import {createAppNavigation,openAppNavigation,hasAppBackDestination} from '../lib/app-navigation';
import {ASSISTANT_APPS} from '../lib/assistant-catalog.mjs';

function buttons(node:ReactNode):ReactElement<Record<string,unknown>>[]{
 if(Array.isArray(node))return node.flatMap(buttons);
 if(!isValidElement(node))return [];
 const element=node as ReactElement<Record<string,unknown>>;
 return [...(element.type==='button'?[element]:[]),...buttons(element.props.children as ReactNode)];
}
const route=(app:string)=>({app,homePage:0,view:'home',entryView:'home',scrollTop:0});
const open=(state:ReturnType<typeof createAppNavigation<string>>,app:string)=>openAppNavigation(state,state.current,route(app));
let states=0,clicks=0;
for(const theme of ['light','dark'])for(const [id,title,subtitle] of [['today','Hôm nay','Hoạt động hằng ngày'],['tasks','Việc','Chọn việc của bạn'],['profile','Tôi','Trang cá nhân riêng tư'],['explore','Khám phá','Cộng đồng, học nhanh và thư giãn'],['coach','Trợ lý','Hỏi Cò Vàng khi cần'],['message','Soạn lời','Tin nhắn khó nói'],['pack','Soạn đồ nhanh','Mang đủ, không mang thừa'],['incident','Trung tâm Sự Cố','Xử lý việc cần ngay'],['meal','Ăn uống','Bếp nhỏ, bữa vừa đủ'],['mood','Tâm trạng','Giữ một khoảng dễ chịu'],['money','Ví','Tiền của bạn'],['documents','Giấy tờ','Hồ sơ của bạn']])for(const linked of [false,true]){
 let homes=0,backs=0,more=0;
 const source=id==='today'?'tasks':'today',sourceLabel=source==='today'?'Hôm nay':'Việc';
 const state=open(linked?open(createAppNavigation<string>('guest'),source):createAppNavigation<string>('guest'),id);
 const hasBack=hasAppBackDestination(state);
 const header=MiniAppHeader({app:{id,title,subtitle},onClose:()=>{homes++;},onMore:()=>{more++;},closeLabel:'Thoát về Màn hình chính',leading:hasBack?<button type="button" className="round-icon-button app-header-back" aria-label={'Trở về '+sourceLabel} onClick={()=>{backs++;}}><ChevronLeft size={23}/></button>:undefined,trailing:id==='profile'?<button type="button" className="round-icon-button" aria-label="Cài đặt và hoạt động" onClick={()=>{more++;}}><Settings size={21}/></button>:id==='incident'?<button type="button" className="round-icon-button danger-button" aria-label="Danh bạ trợ giúp" onClick={()=>{more++;}}><ShieldAlert size={20}/></button>:undefined});
 const html=renderToStaticMarkup(<section data-theme={theme} className={`app-${id}`}>{header}</section>);
 assert.equal(html.includes('has-leading-action'),linked);
 assert.ok(html.includes('is-centered'));
 assert.match(html,/lucide-(house|home)/);
 assert.equal(html.includes('lucide-chevron-left'),linked);
 assert.ok(html.includes(`<strong>${title}</strong>`));
 const controls=buttons(header);
 assert.equal(controls.length,linked?3:2);
 for(const button of controls){(button.props.onClick as ()=>void)();clicks++;}
 assert.deepEqual([homes,backs,more],[1,Number(linked),1]);
 assert.equal(controls[0].props['aria-label'],'Thoát về Màn hình chính');
 if(linked)assert.equal(controls[1].props['aria-label'],'Trở về '+sourceLabel);
 if(id==='profile')assert.equal(controls.at(-1)?.props['aria-label'],'Cài đặt và hoạt động');
 if(id==='incident'){
  assert.equal(controls.at(-1)?.props['aria-label'],'Danh bạ trợ giúp');
  assert.match(html,/lucide-shield-alert/);
 }
 states++;
}
for(const theme of ['light','dark'])for(const app of ASSISTANT_APPS){
 const header=MiniAppHeader({app:{id:app.id,title:app.title,subtitle:'Công cụ hằng ngày'},onClose:()=>{},onMore:()=>{}});
 const html=renderToStaticMarkup(<section data-theme={theme}>{header}</section>);
 assert.match(html,/is-centered/,'Every app uses the centered shared header by default');
 assert.match(html,/lucide-(house|home)/,'Leaving an app has a consistent Home action');
 assert.doesNotMatch(html,/lucide-chevron-left/,'Back only appears when there is a return destination');
 assert.equal(buttons(header).length,2);states++;
}
for(const theme of ['light','dark']){
 const settingsHeader=renderToStaticMarkup(<MiniAppHeader app={{id:'profile',title:'Cài đặt',subtitle:'Tôi Tự Lập'}} homeExit={false} closeLabel="Quay lại màn hình trước" onClose={()=>{}} onMore={()=>{}}/>);
 assert.match(settingsHeader,/lucide-chevron-left/);assert.doesNotMatch(settingsHeader,/lucide-(house|home)/);
 assert.match(settingsHeader,/aria-label="Quay lại màn hình trước"/);states++;
 const header=MiniAppHeader({app:{id:'profile',title:'Tôi',subtitle:'Trang cá nhân riêng tư'},homeExit:true,centered:true,onClose:()=>{},onMore:()=>{},leading:<button type="button" disabled aria-label="Trở về"><ChevronLeft size={23}/></button>});
 const controls=buttons(header);
 assert.equal(controls[1].props.disabled,true);
 const picker=renderToStaticMarkup(<section data-theme={theme}><AvatarFramePicker avatar="" name="Khách xem thử" value="none" isMember={false} isAdmin={false} inEditor={false} onApply={async()=>{}} onCancel={()=>{}}/></section>);
 assert.doesNotMatch(picker,/frame-back|Quay lại/);
 assert.match(picker,/Khung Avatar/);
 assert.match(picker,/frame-picker-footer/);
 assert.match(picker,/Hủy/);
 assert.match(picker,/Dùng nguyên bản/);
 states++;
}
console.log(JSON.stringify({header_states:states,button_callbacks:clicks,browser_layout_tested:false}));
