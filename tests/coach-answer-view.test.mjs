import test from 'node:test';
import assert from 'node:assert/strict';
import {COACH_ANSWER_LENGTH_OPTIONS,coachAnswerLength,coachFirstSentence,coachShortAnswer} from '../lib/coach-answer-view.mjs';
import {coachDayLongLabel} from '../lib/coach-greeting.mjs';

test('answer length offers short, medium and detailed views and defaults to short',()=>{
 assert.deepEqual(COACH_ANSWER_LENGTH_OPTIONS.map(option=>option.label),['Ngắn','Vừa','Chi tiết']);
 for(const id of ['short','medium','long'])assert.equal(coachAnswerLength(id),id);
 for(const value of [undefined,'',null,'huge',3])assert.equal(coachAnswerLength(value),'short');
});

test('the short view leads with the answer title and keeps the rest behind "Xem chi tiết"',()=>{
 const answer={text:'Bây giờ là buổi sáng. Chọn một điều tiện với mình lúc này.',detail:{title:'Lúc này, chọn một điều thôi',mode:'help',sourceIds:[],steps:[],followUps:[],actions:[],at:1}};
 assert.deepEqual(coachShortAnswer(answer),{lead:'Lúc này, chọn một điều thôi',hasMore:true});
 assert.deepEqual(coachShortAnswer({text:'Chào bạn!'}),{lead:'Chào bạn!',hasMore:false});
 assert.deepEqual(coachShortAnswer({text:'Hạn 18/12, khoảng 420.000 đ. Còn 3 ngày.'}),{lead:'Hạn 18/12, khoảng 420.000 đ.',hasMore:true},'Numbers with dots are not cut');
 assert.equal(coachFirstSentence('  Một câu   không có dấu chấm  '),'Một câu không có dấu chấm');
 assert.equal(coachFirstSentence(''),'');
});

test('the start screen writes the date in full',()=>{
 assert.equal(coachDayLongLabel('2026-12-15'),'Thứ ba, 15 tháng 12');
 assert.equal(coachDayLongLabel('2027-01-05'),'Thứ ba, 5 tháng 1');
 assert.equal(coachDayLongLabel('2026-02-30'),'');
 assert.equal(coachDayLongLabel(''),'');
});

test('every 3D image used on the Cò Vàng start screen exists',async()=>{
 const {access}=await import('node:fs/promises');
 const {COACH_ART_FILES,coachIconArt,coachModeArt}=await import('../lib/coach-art.mjs');
 const {ASSISTANT_MODES}=await import('../lib/assistant-catalog.mjs');
 for(const file of COACH_ART_FILES)await access(new URL('../public'+file,import.meta.url));
 for(const mode of ASSISTANT_MODES)assert.ok(coachModeArt(mode.id),mode.id+' has art for the mode pill');
 assert.equal(coachIconArt('unknown'),null,'Unknown icons fall back to the line icon');
});

test('start tiles use short labels and keep unknown suggestions readable',async()=>{
 const {coachTileLabel}=await import('../lib/coach-answer-view.mjs');
 assert.equal(coachTileLabel({id:'day-now',title:'Lúc này, chọn gì cho tiện?'},'06:09'),'Lúc này làm gì?');
 assert.equal(coachTileLabel({id:'meal-choice',title:'Mua món sáng nào?'},'06:09'),'Sáng nay ăn gì?');
 assert.equal(coachTileLabel({id:'meal-choice',title:'Chọn nhanh bữa trưa'},'12:30'),'Trưa nay ăn gì?');
 assert.equal(coachTileLabel({id:'meal-choice',title:'Tối nay ăn gì?'},'19:00'),'Tối nay ăn gì?');
 assert.equal(coachTileLabel({id:'meal-choice',title:'Một bữa tiện giữa ca'},'02:00'),'Ăn gì giữa ca?');
 assert.equal(coachTileLabel({id:'payment',title:'Rà một khoản tới ngày'}),'Khoản sắp tới hạn');
 assert.equal(coachTileLabel({id:'new-kind',title:'Tiêu đề đầy đủ'}),'Tiêu đề đầy đủ');
});

test('Cò Vàng keeps its own mockup palette above the shared glass layer',async()=>{
 const {readFile}=await import('node:fs/promises');
 const css=await readFile(new URL('../app/coach-workspace.css',import.meta.url),'utf8');
 const layout=await readFile(new URL('../app/layout.tsx',import.meta.url),'utf8');
 // app-foundations.css loads after coach-workspace.css, so the palette selector must be more specific than its .mini-app-screen.app-coach rule.
 assert.ok(layout.indexOf('./coach-workspace.css')<layout.indexOf('./app-foundations.css'));
 assert.match(css,/:root \.iphone-shell \.mini-app-screen\.app-coach\.app-coach,/);
 for(const token of ['--cv-page:#ffffff','--cv-soft:#f4f4f6','--cv-line:#e7e7ec','--cv-ink:#111827','--cv-muted:#545b6b','--cv-yellow:#ffd23f','--cv-strong:#111827'])assert.ok(css.includes(token),'light '+token);
 for(const token of ['--cv-page:#0e1116','--cv-paper:#171b22','--cv-soft:#1d222b','--cv-ink:#f2f3f5','--cv-muted:#a4abb8'])assert.ok(css.includes(token),'dark '+token);
 assert.match(css,/--app-shadow:none/,'Tiles and answers drop the shared glass shadow');
});
