import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import React,{useState} from 'react';
import {parseHTML} from 'linkedom';
import {GuidePage} from '../components/guide-page';
import {GUIDES,type Guide} from '../content/guides';
import {GUIDE_PAGES} from '../content/guide-pages';
import {cmsProject} from '../lib/cms-guide-presentation';
import type {CmsGuide} from '../lib/guide-cms';

// Mở lần lượt cả 33 bài ở trang đọc: đủ chữ, tích từng việc, chép ví dụ, mở từng nhánh để nhớ lại; rồi thử bài do người quản trị sửa.
const {window,document}=parseHTML('<html><body><div id="root"></div></body></html>');
Object.assign(globalThis,{window,document,Event:window.Event,HTMLElement:window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true});
const errors:string[]=[];console.error=(...args:unknown[])=>{errors.push(args.map(String).join(' ').slice(0,300));};
const copied:string[]=[];let canCopy=true;Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent:'thu',clipboard:{writeText:async(text:string)=>{if(!canCopy)throw Error('bị chặn');copied.push(text);}}}});
const {createRoot}=await import('react-dom/client');
const settle=(work:()=>void=()=>{})=>React.act(async()=>{work();for(let i=0;i<3;i++)await new Promise(resolve=>setTimeout(resolve,0));});
const one=(selector:string)=>document.querySelector(selector) as HTMLElement|null,all=(selector:string)=>[...document.querySelectorAll(selector)] as HTMLElement[];
const words=(text:string|null|undefined)=>(text||'').replace(/[\s\u00a0]+/g,' ').trim(),texts=(selector:string)=>all(selector).map(el=>words(el.textContent));
const press=(el:Element|undefined|null,name:string)=>{assert.ok(el,'Có '+name);return settle(()=>{el!.dispatchEvent(new window.Event('click',{bubbles:true}));});};
const root=createRoot(document.querySelector('#root')!);let urgent=0,downloads=0;
function Page({guide}:{guide:Guide}){
 const [saved,setSaved]=useState(false),[checks,setChecks]=useState<string[]>([]);
 return <GuidePage guide={guide} saved={saved} onSave={()=>setSaved(!saved)} checks={checks} onCheck={id=>setChecks(checks.includes(id)?checks.filter(x=>x!==id):[...checks,id])} onUrgent={()=>{urgent++;}} onDownload={()=>{downloads++;}} rootRef={null}><button className="cong-cu">{guide.cta}</button></GuidePage>;
}
const draw=(guide:Guide)=>settle(()=>root.render(<Page key={guide.id+guide.title} guide={guide}/>));

for(const guide of GUIDES){
 const own=GUIDE_PAGES[guide.sourceId];await draw(guide);
 assert.equal(words(one('.gd-head h2')!.textContent),guide.title);assert.deepEqual(texts('.gd-head h2>span'),[...own.title]);assert.equal(words(one('.gd-hero p')!.textContent),guide.done);
 assert.equal(one('.gd-art')!.getAttribute('src'),`/explore-finds/${own.art}.webp`);assert.ok(existsSync(`public/explore-finds/${own.art}.webp`),own.art);
 assert.deepEqual(texts('.gd-tldr li'),guide.summary.map(words));assert.deepEqual(texts('.gd-step'),guide.steps);assert.deepEqual(texts('.gd-how'),guide.how!.map(words));
 assert.deepEqual(texts('.gd-flag-green li'),guide.tips!.map(words));assert.deepEqual(texts('.gd-flag-red li'),guide.mistakes!.map(words));assert.equal(words(one('.gd-light p')!.textContent),words(guide.light));
 // Ví dụ mẫu bày lại cho dễ nhìn nhưng không rơi chữ nào; nút Sao chép lấy đúng nguyên văn.
 const bare=(text:string)=>text.replace(/^\s*(?:\d+\.|[•-]|[VMÝL] –)\s/gm,' ').replace(/ — |:/g,' ').replace(/\s+/g,'');
 assert.equal(all('.gd-example-text :is(h4,li,p,dt,dd,th,td)').map(el=>bare((el.querySelector('b')?el.querySelector('span')!:el).textContent!)).join(''),bare(guide.example!.text),guide.sourceId);
 await press(one('.gd-example .gd-copy'),'nút Sao chép');assert.equal(copied.pop(),guide.example!.text);assert.equal(words(one('.gd-example .gd-copy')!.textContent),'Đã chép');
 // Tích hết việc thì viên tiến độ đổi sang đã xong.
 const total=guide.steps.length;assert.equal(words(one('.gd-count')!.textContent),`0/${total} xong`);assert.equal(all('.gd-count i b').length,total);
 for(let n=0;n<total;n++){await press(all('.gd-todo-item')[n],'việc '+(n+1));assert.equal(all('.gd-todo-item[aria-pressed="true"]').length,n+1);}
 assert.ok(one('.gd-count[data-full]'));assert.equal(words(one('.gd-count')!.textContent),`${total}/${total} xong`);await press(all('.gd-todo-item')[1],'việc 2');assert.equal(words(one('.gd-count')!.textContent),`${total-1}/${total} xong`);
 // Nhớ lại cả bài: lúc đầu che hết, trình đọc màn hình cũng không được báo trước đáp án.
 const branches=()=>all('.gd-map button').map(el=>[el.getAttribute('aria-expanded'),el.getAttribute('aria-label')]);
 assert.deepEqual(branches(),own.keys.map((_,n)=>['false',`Bước ${n+1}, đang che`]));assert.equal(all('.gd-branches .is-lit[data-on]').length,0);
 await press(all('.gd-map button')[2],'nhánh 3');assert.deepEqual(branches()[2],['true',`Bước 3: ${own.keys[2]}`]);assert.equal(all('.gd-branches .is-lit[data-on]').length,1);assert.equal(words(one('.gd-recall [role=status]')!.textContent),`Bước 3: ${own.keys[2]}`);
 await press(one('.gd-recall .gd-copy'),'nút Mở hết');assert.ok(branches().every(([on])=>on==='true'));assert.equal(words(one('.gd-recall .gd-copy')!.textContent),'Che lại');
 await press(one('.gd-recall .gd-copy'),'nút Che lại');assert.ok(branches().every(([on])=>on==='false'));assert.equal(all('.gd-branches path').length,total*2);
 assert.equal(words(one('.cong-cu')!.textContent),guide.cta);assert.equal(all('.gd-refs a').length,guide.refs?.length??0);
 const save=one('.gd-save[aria-pressed]')!;assert.equal(save.getAttribute('aria-label'),'Lưu hướng dẫn');await press(save,'nút Lưu');assert.ok(one('.gd-save.is-saved[aria-pressed="true"][aria-label="Bỏ lưu hướng dẫn"]'));
 const help=one('.life-caution .life-text-button');assert.equal(!!help,['FOOD-02','TALK-01','TALK-02','MIND-02'].includes(guide.sourceId));if(help)await press(help,'lối sang Trung tâm Sự Cố');
 assert.equal(document.documentElement.outerHTML.includes('—')&&!JSON.stringify(guide).includes('—'),false,'giao diện không tự thêm gạch ngang dài');
}
assert.equal(urgent,4);await press(one('.gd-download'),'nút Tải');assert.equal(downloads,1);
canCopy=false;await press(one('.gd-example .gd-copy'),'nút Sao chép');assert.equal(words(one('.gd-copy-note')!.textContent),'Chưa chép được. Giữ ngón tay lên chữ để chọn.');

// Người quản trị sửa tên hay soạn lại bài: phần nào không còn khớp thì tự bỏ, bài vẫn đọc đủ.
await draw({...GUIDES[0],title:'Dọn gọn một góc nhỏ'});assert.ok(one('.gd-head h2.is-plain'));assert.equal(one('.gd-head h2')!.textContent,'Dọn gọn một góc nhỏ');assert.ok(one('.gd-recall'));
await draw({...GUIDES[0],title:'Bớt một bước',steps:GUIDES[0].steps.slice(1),how:GUIDES[0].how!.slice(1)});assert.equal(one('.gd-recall'),null);assert.equal(all('.gd-todo-item').length,GUIDES[0].steps.length-1);
const text=(id:string,value:string)=>({id,text:value}),doc:CmsGuide={id:'explore:'+GUIDES[0].id,area:'explore',title:GUIDES[0].title,category:'Nhà ở',description:'Mô tả ngắn',duration:'12 phút',intro:['Lời mở đầu mới.'],sections:[{id:'s1',title:'Vì sao',text:'Một đoạn giải thích.'}],steps:[text('a','Gom rác trước'),text('b','Lau mặt phẳng')],checklist:[text('k','Bàn trống')],caution:'Đừng trộn chất tẩy rửa.',light:'Chỉ bỏ rác.',outcome:'Có một khoảng trống.',sources:[{title:'Tôi Tự Lập',url:'',note:''}],reviewedAt:'2026-12-20',imageId:null,imageScope:'cms'};
await draw(cmsProject(GUIDES[0],{kind:'guide',id:doc.id,area:'explore',revision:2,visibility:'visible',publishedAt:1,document:doc}));
assert.ok(words(one('.ttl-cms-body')!.textContent).includes('Một đoạn giải thích.'));assert.deepEqual([all('.gd-tldr').length,all('.gd-todo').length,all('.gd-recall').length,all('.life-caution').length],[0,0,0,0]);assert.deepEqual(texts('.gd-head h2>span'),[...GUIDE_PAGES['HOME-01'].title]);
assert.equal(all('.ttl-cms-body input').length,2);assert.ok(one('.gd-download'));
assert.deepEqual(errors,[]);await settle(()=>root.unmount());
console.log(`Trang đọc Cẩm nang: ${GUIDES.length} bài đủ chữ, tích việc, chép ví dụ và nhớ lại chạy đúng; bài quản trị sửa vẫn đọc đủ`);process.exit(0);
