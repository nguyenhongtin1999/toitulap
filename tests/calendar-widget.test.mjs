import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {datedTasks,dayMarks,markWhen,nextCalendarMark} from '../lib/calendar-widget.mjs';

const now=new Date('2026-12-12T19:00:00+07:00').getTime();
const r=(id,day,time,extra={})=>({id,title:'Nhắc '+id,day,time,repeat:'none',active:true,ack:'',...extra});

test('Nhãn ngày giờ của mốc dễ đọc',()=>{
 assert.equal(markWhen('2026-12-12','18:00',now),'Hôm nay · 18:00');
 assert.equal(markWhen('2026-12-13','07:30',now),'Ngày mai · 07:30');
 assert.equal(markWhen('2026-12-14','09:00',now),'T2 14/12 · 09:00');
});

test('Mốc gần nhất: đến giờ trước, rồi sắp tới, đếm các mốc còn lại',()=>{
 const due=nextCalendarMark({reminders:[r('a','2026-12-15','09:00'),r('b','2026-12-12','18:00')],now});
 assert.equal(due.title,'Nhắc b');assert.equal(due.due,true);assert.equal(due.when,'Hôm nay · 18:00');assert.equal(due.more,1);
 const next=nextCalendarMark({reminders:[r('a','2026-12-15','09:00'),r('c','2026-12-13','08:00'),r('x','2026-12-14','08:00',{active:false})],now});
 assert.equal(next.title,'Nhắc c');assert.equal(next.when,'Ngày mai · 08:00');assert.equal(next.more,1);
});

test('Chưa có giờ thì dùng nhắc riêng; không có gì thì trả null',()=>{
 assert.deepEqual(nextCalendarMark({reminders:[],custom:['Gọi chủ nhà'],now}),{title:'Gọi chủ nhà',when:'Chưa đặt giờ',due:false,more:0});
 assert.equal(nextCalendarMark({reminders:[],now}),null);
});

// Việc đặt ngày trong app Việc phải thấy được ở Lịch nhỏ: trước đây widget báo “Chưa có mốc” dù hôm nay có việc.
const t=(id,dueOn,extra={})=>({id,text:'Việc '+id,createdAt:'',promoted:true,done:false,dueOn,...extra});
test('Việc đã đặt ngày là một mốc: chỉ việc chưa xong, chưa cất, chưa xoá; sớm nhất trước',()=>{
 const list=[t('c','2026-12-20'),t('a','2026-12-12'),t('xong','2026-12-12',{done:true}),t('cat','2026-12-12',{archivedAt:1}),t('xoa','2026-12-12',{deletedAt:1}),t('ghichu','2026-12-12',{promoted:false}),t('khongngay','')];
 assert.deepEqual(datedTasks(list).map(x=>x.id),['a','c']);
 assert.deepEqual(nextCalendarMark({reminders:[],tasks:list,now}),{title:'Việc a',when:'Hôm nay · Việc',due:false,more:1,taskId:'a'});
});
test('Mốc gần nhất: lời nhắc đến giờ luôn trước; cùng ngày thì mốc có giờ trước việc; việc quá ngày đứng cuối',()=>{
 assert.equal(nextCalendarMark({reminders:[r('b','2026-12-12','18:00')],tasks:[t('a','2026-12-12')],now}).title,'Nhắc b');
 assert.equal(nextCalendarMark({reminders:[r('b','2026-12-12','22:00')],tasks:[t('a','2026-12-12')],now}).title,'Nhắc b');
 assert.equal(nextCalendarMark({reminders:[r('b','2026-12-14','08:00')],tasks:[t('a','2026-12-13')],now}).title,'Việc a');
 assert.equal(nextCalendarMark({reminders:[r('b','2026-12-14','08:00')],tasks:[t('cu','2026-12-01')],now}).title,'Nhắc b');
 assert.deepEqual(nextCalendarMark({reminders:[],tasks:[t('cu','2026-12-07'),t('cu2','2026-12-10')],custom:['Gọi chủ nhà'],now}),{title:'Việc cu2',when:'T5 10/12 · Việc chưa xong',due:false,more:2,taskId:'cu2'});
});
test('Mốc cho Bản tin ở Hôm nay: việc có ngày và lời nhắc, bỏ lời nhắc lặp mỗi ngày; Hôm nay truyền xuống và mở đúng mục',()=>{
 const task=(id,dueOn,extra={})=>({id,text:'Việc '+id,createdAt:'',promoted:true,done:false,...(dueOn?{dueOn}:{}),...extra});
 const marks=dayMarks({reminders:[r('x','2026-12-14','09:00'),r('y','2026-12-01','08:00',{repeat:'daily'}),r('z','2026-12-13','08:00',{active:false})],tasks:[task('a','2026-12-12'),task('b'),task('c','2026-12-10',{done:true})],now});
 assert.deepEqual(marks,[{kind:'task',id:'a',title:'Việc a',day:'2026-12-12'},{kind:'reminder',id:'x',title:'Nhắc x',day:'2026-12-14'}]);
 const home=readFileSync(new URL('../components/today-home.tsx',import.meta.url),'utf8'),cards=readFileSync(new URL('../components/today-life-cards.tsx',import.meta.url),'utf8');
 assert.match(home,/marks=\{marks\} onOpenMark=\{\(kind,id\)=>props\.onOpen\(\{id:'brief:'\+kind\+':'\+id,kind,recordId:id,/);
 assert.match(cards,/<MorningBriefingCard today=\{today\} marks=\{marks\} onOpen=\{\(target, id\) => target === 'task' \|\| target === 'reminder' \? onOpenMark\?\.\(target, id \?\? ''\)/);
});
test('Trang Lịch hiện việc của ngày đang chọn, có chấm và chú thích riêng, chạm thì mở đúng việc',()=>{
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8'),day=readFileSync(new URL('../components/day-workspace.tsx',import.meta.url),'utf8'),cal=readFileSync(new URL('../components/calendar-workspace.tsx',import.meta.url),'utf8');
 assert.match(page,/\{allCalendarReminders\.length \+ datedTasks\(quickCaptures\)\.length\} mốc đã ghi/);
 assert.match(page,/custom: customReminders, tasks: quickCaptures, now: now\.getTime\(\)/);
 assert.match(day,/<CalendarWorkspace [^\n]*tasks=\{items\} onOpenTask=\{task=>onOpenAction\(\{id:'calendar:task:'\+task\.id,kind:'task',recordId:task\.id/);
 assert.match(cal,/dayTasks=dated\.filter\(task=>task\.dueOn===selected\)/);
 assert.match(cal,/\{scheduled\.length\} LỜI NHẮC · \{dayTasks\.length\} VIỆC/);
 assert.match(cal,/\{!scheduled\.length&&!dayTasks\.length&&<div className="calendar-empty">/);
 assert.match(cal,/<i className=\{taskCount\?'has-tasks':''\}\/>/);
});

test('Lịch nhỏ đời sống luôn có hai thẻ: mốc gần nhất và gợi ý hôm nay',async()=>{
 const {readFileSync}=await import('node:fs');
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
 assert.match(page,/className="mini-suggest-card" data-kind="mark"/);
 assert.match(page,/<CalendarIdeaCard onOpen=/);
 assert.doesNotMatch(page,/mini-reminder-list/);
});

test('Gợi ý hôm nay tự chuyển, mỗi gợi ý một màu, không mở đầu bằng "Dọn một điểm chạm"',async()=>{
 const {CALENDAR_IDEAS}=await import('../lib/calendar-widget.mjs');
 const {readFileSync}=await import('node:fs');
 assert.ok(CALENDAR_IDEAS.length>=6);
 assert.notEqual(CALENDAR_IDEAS[0].title,'Dọn một điểm chạm');
 assert.equal(new Set(CALENDAR_IDEAS.map(i=>i.tone)).size,CALENDAR_IDEAS.length);
 const css=readFileSync(new URL('../app/globals.css',import.meta.url),'utf8');
 for(const {tone} of CALENDAR_IDEAS.filter(i=>i.tone!=='blue'))assert.match(css,new RegExp(`\\.mini-suggest-card\\[data-tone=${tone}\\] \\.mini-suggest-icon`));
 const card=readFileSync(new URL('../components/calendar-idea-card.tsx',import.meta.url),'utf8');
 assert.match(card,/setInterval/);assert.match(card,/clearInterval/);
 for(const {icon} of CALENDAR_IDEAS)assert.match(card,new RegExp(`${icon}:`));
});
