import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MINI_APP_DIRECTORY} from '../content/mini-app-directory.ts';
import {APP_LIBRARY_GROUPS,searchLibraryApps} from '../lib/app-library.ts';
import {appQuickActions} from '../lib/app-quick-actions.ts';
import {COLLECTION_APP_NAMES} from '../lib/collection-sources.mjs';
import {CHECKLIST_KEY} from '../lib/checklists.mjs';

/* Checklist là một trang riêng, có biểu tượng trong Thư viện ứng dụng; trang 2 của Màn hình chính là Khám phá kiểu “Năm cánh cửa”. */
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const page=read('app/page.tsx');

test('Checklist có tên, biểu tượng, chỗ trong Thư viện ứng dụng và tìm ra được',()=>{
 const app=MINI_APP_DIRECTORY.find(item=>item.id==='checklist');
 assert.equal(app.title,'Checklist');assert.equal(app.shortTitle,'Checklist');
 assert.deepEqual(APP_LIBRARY_GROUPS.find(group=>group.key==='day').ids,['today','tasks','checklist','calendar']);
 assert.equal(APP_LIBRARY_GROUPS.flatMap(group=>group.ids).filter(id=>id==='checklist').length,1);
 for(const words of ['Checklist','danh sách kiểm tra','khảo sát'])assert.ok(searchLibraryApps(MINI_APP_DIRECTORY,words).some(item=>item.id==='checklist'),words);
 assert.match(page,/checklist: ListChecks,/);
 assert.equal(COLLECTION_APP_NAMES.checklist,'Checklist');
 // Bảy ứng dụng gợi ý sẵn ở ô Tìm kiếm vẫn như trước.
 assert.deepEqual(MINI_APP_DIRECTORY.slice(0,7).map(item=>item.id),['moving','mentalMath','shopping','notes','journal','today','tasks']);
});

test('mọi lối cũ tới Checklist mở trang mới, dữ liệu vẫn nằm ở chỗ cũ',()=>{
 assert.equal(CHECKLIST_KEY,'ttl-os-checklists-v1');
 assert.match(page,/const openChecklist = \(id\?:string,runId\?:string\) => openMiniApp\('checklist',undefined,undefined,undefined,id\?\{checklistTarget:\{id,runId\}\}:undefined\);/);
 assert.match(page,/if \(destination === "checklist"\) openChecklist\(\);/,'màn chào');
 assert.match(page,/if\(action\.destination==="checklist"\)\{openChecklist\(action\.recordId\);return;\}/,'Trợ lý');
 assert.match(page,/if\(target\.kind==='checklist'\)\{openChecklist\(target\.id,target\.runId\);return;\}/,'Việc');
 assert.match(page,/if\(target\.action==='checklist'\)\{openChecklist\(\);return;\}/,'tác vụ nhanh');
 assert.match(page,/else if\(source\.kind==='checklist'&&source\.refId\)openChecklist\(source\.refId,source\.runId\|\|undefined\);/,'Đã lưu');
 assert.match(page,/if\(action\.kind==='checklist'\|\|action\.kind==='survey-step'\)openChecklist\(action\.recordId,action\.checklistRunId\);/,'Hôm nay');
 assert.match(page,/onChecklist=\{id=>openChecklist\(id\)\}/,'Xem nhanh');
 assert.match(page,/onOpenChecklist=\{\(\)=>openChecklist\(\)\}/,'Cài đặt, mục khảo sát');
 assert.equal(page.match(/<HomeChecklist /g).length,1,'chỉ có một trang Checklist');
 assert.match(page,/if \(id === "checklist"\) return <div className="mini-app-content checklist-app"><HomeChecklist /);
 assert.deepEqual(appQuickActions('checklist').map(action=>action.target),[{app:'checklist',view:'mine'},{app:'checklist',view:'new'},{app:'tasks'}]);
});

test('trang 2 của Màn hình chính là Khám phá, luôn là bản “Năm cánh cửa”, không có Cẩm nang và Thư viện',()=>{
 assert.match(page,/const HOME_PAGE_NAMES = \["Hôm nay", "Khám phá", "Tiện ích"\];/);
 const second=page.match(/<ExploreDesignPin\.Provider key="home-explore" value="canh-cua"><HomeExplore [\s\S]*?<\/ExploreDesignPin\.Provider>/)?.[0];
 assert.ok(second);assert.match(second,/active=\{homePage===1&&!overlay/);
 assert.doesNotMatch(second,/onArticle|guides|onGuide|ExploreWorkspace/);
 // Khám phá ở thanh dưới vẫn theo bản người quản trị đang chọn, đủ ba mục.
 assert.match(page,/<ExploreWorkspace /);
 assert.doesNotMatch(page,/<ExploreDesignPin\.Provider[^>]*><ExploreWorkspace/);
});

test('Công cụ đời sống nằm ở cuối trang 2, đủ tám ứng dụng như trước, và không còn ở trang Checklist',()=>{
 const view=read('components/home-checklist.tsx'),explore=read('components/home-explore.tsx'),second=page.match(/<ExploreDesignPin\.Provider key="home-explore"[\s\S]*?<\/ExploreDesignPin\.Provider>/)[0];
 for(const part of ['<p>MỞ ĐÚNG THỨ ĐANG CẦN</p><h3>Công cụ đời sống</h3>','<SlidersHorizontal size={21}/>','Tìm công cụ hoặc tình huống','className="drive-marquee"','["today", "tasks", "coach", "explore", "calendar", "pack", "pausebuy", "roommate"]'])assert.ok(second.includes(part),part);
 assert.equal(page.match(/home-tool-search/g).length,1);assert.equal(page.match(/home-tool-grid/g).length,1);
 assert.doesNotMatch(view,/ck-tools|Công cụ đời sống|children:ReactNode/);
 // Chỉ ở Bảng tin, không theo vào từng phần Đọc, Xem, Nghe. Mỗi trang một câu kết riêng.
 assert.match(explore,/\{!room&&children\}<p className="ex-page-footer">/);
 assert.match(view,/<p className="ck-page-footer">Làm tới đâu, giữ tới đó\.<\/p>/);
 // Mở một công cụ rồi quay lại thì về đúng chỗ vừa rời.
 assert.match(explore,/homeSpot\.top=atFront\.current\?page\.scrollTop:0/);
});

test('cỡ chữ Lớn và Rất lớn phóng Checklist đúng một lần, và vẫn phóng trang 2',()=>{
 const zoom=read('app/globals.css').split('\n').find(line=>line.includes('zoom: var(--ttl-text-zoom)')&&line.includes('.mini-app-scroll > :not(.mini-app-spacer)'));
 assert.doesNotMatch(zoom,/\.home-checklist/,'Checklist nằm trong khung ứng dụng nên đã được phóng theo khung');
 assert.match(zoom,/\.home-page > \.home-explore/);
});

test('tên Checklist không hiện hai lần: thanh trên chỉ nhắc tên khi đã cuộn qua tên ở đầu trang',()=>{
 const css=read('app/home-checklist.css'),view=read('components/home-checklist.tsx');
 assert.match(css,/\.app-checklist \.mini-app-heading \{ opacity:0;/);assert.match(css,/\.app-checklist\[data-title-passed\] \.mini-app-heading \{ opacity:1; \}/);
 assert.match(view,/<div ref=\{heading\}><p>Theo dõi tiến độ<\/p><h2>Checklist<\/h2><\/div>/);
 assert.match(view,/screen\.toggleAttribute\('data-title-passed',!entry\.isIntersecting\)/);
});

test('ô chọn nguồn trong Bộ sưu tập không ghi Checklist hai lần',()=>assert.doesNotMatch(read('components/collection-source-picker.tsx'),/<option value="checklist">/));
