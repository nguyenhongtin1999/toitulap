import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {ACCOUNT_KEYS} from '../lib/account-data.mjs';
import {OnboardingPage,OnboardingScreen,ONBOARDING_SEEN_KEY,resolveOnboardingScroll,type OnboardingDestination,type OnboardingStep} from '../components/onboarding-screen';

let step:OnboardingStep=0,skips=0;
const finished:OnboardingDestination[]=[];
const props=()=>({step,isMember:false,onStep:(next:OnboardingStep)=>{step=next;},onSkip:()=>skips++,onFinish:(id:OnboardingDestination)=>finished.push(id)});
const page=()=>OnboardingPage(props());
function nodes(element:React.ReactNode,activeOnly=false):React.ReactElement<any>[] {
  if(!React.isValidElement(element))return Array.isArray(element)?element.flatMap(item=>nodes(item,activeOnly)):[];
  if(typeof element.type==='function')return nodes((element.type as any)(element.props),activeOnly);
  if(activeOnly&&(element.props as any).inert)return [];
  return [element,...nodes((element.props as any).children,activeOnly)];
}
const button=(className:string)=>nodes(page(),true).find(node=>node.type==='button'&&node.props.className===className)!;
const progress=()=>nodes(page(),true).find(node=>node.props.role==='progressbar')!;
const progressTitles=['Chào mừng','Đời sống','Tiền bạc','Việc & lịch','Cò Vàng'];
const activeSlide=()=>nodes(page()).find(node=>node.type==='section'&&node.props.className.includes(' is-active'))!;
assert.ok(ACCOUNT_KEYS.has(ONBOARDING_SEEN_KEY),'Completed introductions retain their existing marker');
assert.equal(button('onboarding-back').props.disabled,true);
assert.match(renderToStaticMarkup(page()),/không cần tài khoản/);
const member=renderToStaticMarkup(<OnboardingPage {...props()} isMember/>);
assert.match(member,/Bắt đầu từ việc/);
assert.doesNotMatch(member,/không cần tài khoản/);
assert.equal(nodes(page()).filter(node=>node.type==='section'&&node.props.inert).length,4);
assert.equal(nodes(page(),true).filter(node=>node.type==='h2').length,1);
assert.equal(progress().props['aria-valuemin'],0);
assert.equal(progress().props['aria-valuemax'],5);
assert.equal(progress().props['aria-valuenow'],1);
assert.equal(progress().props['aria-valuetext'],'Màn 1 trên 5: Chào mừng');
assert.equal(nodes(progress()).filter(node=>node.type==='li').length,progressTitles.length,'The progress bar retains all five stages');
assert.equal(nodes(progress()).filter(node=>node.props.className==='onboarding-progress-label').length,0,'Stage names are conveyed by the accessible progress value without visible text below the tracks');
assert.equal(nodes(page(),true).filter(node=>node.props.className==='onboarding-page-dot').length,0,'Progress is a passive indicator, not a set of page buttons');
assert.ok(nodes(nodes(page(),true).find(node=>node.type==='header')).some(node=>node.props.role==='progressbar'),'Progress sits in the header before the scrollable content');
assert.equal(nodes(page(),true).filter(node=>node.type==='input').length,0,'Onboarding has no range or draggable slider input');

const welcome=renderToStaticMarkup(activeSlide());
assert.match(welcome,/Chào mừng đến với ứng dụng/);
assert.match(welcome,/Tôi Tự Lập/);
assert.match(welcome,/Tự Lập Là Chuyện Nhỏ/);
assert.match(welcome,/Công cụ cho chuyện ăn ở, tiền bạc và việc cần làm/);
assert.match(welcome,/co-vang-welcome-v167.webp/);
assert.doesNotMatch(welcome,/MINH HOẠ|1.500.000|Cơm trứng cà chua/,'The first screen welcomes and introduces the app before tool examples');
assert.equal(button('onboarding-tool-link'),undefined,'The intro has one primary action, not a feature-launch shortcut');
assert.match(renderToStaticMarkup(button('onboarding-primary')),/Khám phá/);
button('onboarding-primary').props.onClick();
assert.equal(step,1,'Exploring the introduction advances to the first feature screen');
assert.equal(finished.length,0,'Welcoming a user does not create a record or open a tool');

const expected=[
 {step:1 as const,scene:'daily',destination:'meal' as const,features:['Ăn uống','Cơm trứng cà chua','Mặc gì','Nhà ở','Giấy tờ']},
 {step:2 as const,scene:'money',destination:'money' as const,features:['Ví tự lập','Thu chi','Quỹ nhỏ','Chia tiền','Ghi chi nhanh','₫']},
 {step:3 as const,scene:'work',destination:'checklist' as const,features:['Checklist','Việc của tôi','Lịch','Giữ việc cần làm']},
 {step:4 as const,scene:'coach',destination:'coach' as const,features:['Trợ lý cò vàng','Soạn đồ nhanh','Đi du lịch 3 ngày, mang gì?','Sự Cố','Nghi lừa đảo']}
];
for(const item of expected){
 step=item.step;
 const html=renderToStaticMarkup(activeSlide());
 assert.equal(progress().props.style['--onboarding-current-page'],step);
 assert.equal(progress().props['aria-valuenow'],step+1);
 assert.equal(progress().props['aria-valuetext'],'Màn '+(step+1)+' trên 5: '+progressTitles[step]);
 assert.deepEqual(nodes(progress()).filter(node=>node.type==='li').map(node=>node.props['data-state']),progressTitles.map((_,index)=>index<step?'passed':index===step?'current':'upcoming'),'The current, earlier and upcoming stages remain distinct');
 for(const feature of item.features)assert.ok(html.includes(feature),'The feature and its concrete example must be visible: '+feature);
 const art=nodes(page(),true).find(node=>node.props.className==='onboarding-hero onboarding-hero-'+item.scene)!;
 assert.equal(String(art.props['aria-hidden']),'true','Examples must not be mistaken for user data by assistive technology');
 assert.match(renderToStaticMarkup(art),/MINH HOẠ/);
 assert.equal(nodes(art).filter(node=>node.type==='button').length,0,'Illustrative controls cannot apply a sample record');
 assert.doesNotMatch(html,/Đã hoàn thành|Đã thực hiện|Đã ăn|Đã lưu/,'Viewing an example must not claim a completed real action');
 if(item.scene==='money')assert.doesNotMatch(html,/Mỗi người|60\.000|onboarding-money-rule/,'The old bill example and decorative amount underline have been replaced');
 if(item.scene==='work'){
  const rows=nodes(art).filter(node=>node.props['data-example-step']);
  assert.deepEqual(rows.map(node=>node.props['data-example-step']),['1','2']);
  assert.equal(nodes(art).filter(node=>node.props.className==='onboarding-example-check').length,2,'Both illustrative checklist items have a check symbol');
 }
 if(item.scene==='money'||item.scene==='work'){
  const expectedNodes=item.scene==='money'?['ledger','fund','split']:['tasks','calendar'];
  const map=nodes(art).find(node=>node.props['data-map']===(item.scene==='money'?'money':'checklist'))!;
  const leaves=nodes(map).filter(node=>node.props['data-node']);
  assert.deepEqual(leaves.map(node=>node.props['data-node']),expectedNodes,'Each mindmap connects the central tool to its actual feature groups');
  const links=nodes(map).find(node=>node.props.className==='onboarding-map-links')!;
  assert.equal(links.props['data-branches'],leaves.length,'Every visible leaf has a branch from the central tool');
 }
 button('onboarding-tool-link').props.onClick();
 assert.equal(finished.pop(),item.destination,'The optional action opens the real tool introduced on that screen');
 assert.equal(finished.length,0);
 button('onboarding-primary').props.onClick();
 if(item.step<4){assert.equal(step,item.step+1);assert.equal(finished.length,0,'Paging does not leave onboarding');}
 else{assert.equal(finished.pop(),'home','The final action opens Home without requiring a form or account');}
}
assert.equal(button('onboarding-back').props.disabled,false);
assert.equal(button('onboarding-back').props['aria-label'],'Trở về màn trước','Icon-only back navigation retains its accessible name');
const backMarkup=renderToStaticMarkup(button('onboarding-back'));
assert.equal([...backMarkup.matchAll(/<svg\b/g)].length,1,'Back navigation displays one chevron');
assert.equal(backMarkup.replace(/<[^>]+>/g,''),'','Back navigation has no visible text label');
button('onboarding-back').props.onClick();assert.equal(step,3);
button('onboarding-back').props.onClick();assert.equal(step,2);
button('onboarding-back').props.onClick();assert.equal(step,1);
button('onboarding-back').props.onClick();assert.equal(step,0);
const deferred=nodes(OnboardingPage({...props(),revealedSteps:[]}));
assert.equal(deferred.filter(node=>node.type==='section'&&node.props.className.includes('is-presenting')).length,0,'An unseen page stays prepared until the carousel settles');
assert.ok(deferred.some(node=>node.type==='button'&&node.props.className==='onboarding-primary'&&!node.props.disabled),'Navigation remains usable while entrance motion waits');
const returning=nodes(OnboardingPage({...props(),step:1,revealedSteps:[0,1,3]})).filter(node=>node.type==='section');
assert.deepEqual(returning.flatMap((node,index)=>node.props.className.includes('is-presenting')?[index]:[]),[0,1,3],'Visited pages retain their entrance state independently of the active page');
assert.equal(returning.filter(node=>node.props.className.includes('is-active')).length,1,'Retaining illustration timelines does not expose inactive pages to keyboard or screen readers');
for(const current of [0,1,2,3,4] as const){step=current;button('onboarding-skip').props.onClick();}
assert.equal(skips,5);
let scrollCases=0;
for(const width of [320,375,430]){
 for(const page of [0,1,2,3,4] as const){
  assert.equal(resolveOnboardingScroll(page*width,width),page,'Native scrolling resolves every page at each supported width');scrollCases++;
 }
}
for(const [left,width,expected] of [[-70,390,0],[10000,390,4],[194,390,0],[196,390,1],[NaN,390,0],[Infinity,390,0],[390,0,0],[390,-20,0],[390,Infinity,0]] as const){
 assert.equal(resolveOnboardingScroll(left,width),expected,'Overscroll, halfway positions and invalid viewport sizes are handled safely');scrollCases++;
}
let nativeScrolls=0,interactions=0;
const callbacks={onViewportScroll:()=>nativeScrolls++,onViewportInteract:()=>interactions++};
const viewport=nodes(OnboardingPage({...props(),...callbacks})).find(node=>node.props.className==='onboarding-viewport')!;
viewport.props.onScroll({});viewport.props.onPointerDown({});viewport.props.onWheel({});
assert.equal(nativeScrolls,1);assert.equal(interactions,2);
assert.equal(viewport.props.onPointerMove,undefined,'Touch scrolling remains owned by the browser');
let dragPrevented=false;viewport.props.onDragStart({preventDefault:()=>{dragPrevented=true;}});assert.equal(dragPrevented,true);

const shell=renderToStaticMarkup(<OnboardingScreen isMember={false} onSkip={()=>{}} onFinish={()=>{}}/>);
assert.match(shell,/role="dialog"/);assert.match(shell,/aria-modal="true"/);
assert.match(shell,/aria-labelledby="onboarding-title-0"/);assert.match(shell,/aria-describedby="onboarding-description-0"/);
assert.match(shell,/toi-tu-lap-header-logo.webp/);assert.match(shell,/toi-tu-lap-header-logo-dark.webp/);
assert.match(shell,/co-vang-welcome-v167.webp/);
const ids=[...shell.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
assert.equal(new Set(ids).size,ids.length);
assert.doesNotMatch(shell,/morning-v166|plan-v166|companion-v166|onboarding-preview-button/);
console.log(JSON.stringify({screens:5,welcome_is_first:true,header_progress:true,range_inputs:0,correct_mindmaps:2,illustrative_checks:2,deferred_entrance:true,explicit_destinations:5,feature_groups:4,native_scroll_cases:scrollCases,skip_paths:skips,browser_layout_tested:false}));
