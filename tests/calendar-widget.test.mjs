import test from 'node:test';
import assert from 'node:assert/strict';
import {markWhen,nextCalendarMark} from '../lib/calendar-widget.mjs';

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
