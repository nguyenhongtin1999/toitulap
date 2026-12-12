import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('Điện thoại dùng cỡ gọn như bản Safari kể cả khi ứng dụng gói chạy toàn màn hình',()=>{
 const g=read('app/globals.css');
 assert.match(g,/@media \(max-height: 760px\), \(max-width: 600px\) \{\n  \.home-scroll \{/);
 assert.match(g,/@media \(max-height: 780px\), \(max-width: 600px\) \{\n  \.appearance-panel \{/);
 assert.match(read('app/home-highlights.css'),/@media\(max-height:760px\),\(max-width:600px\)\{:root \.iphone-shell \.widget-carousel \.home-moment/);
 const lock=read('app/screen-lock.css');
 for(const h of [900,760,720])assert.match(lock,new RegExp(`@media \\(max-height: ${h}px\\), \\(max-width: 600px\\) \\{`));
});

test('Không để WebView tự phóng chữ',()=>{
 assert.match(read('app/globals.css'),/html \{[^}]*-webkit-text-size-adjust: 100%;[^}]*text-size-adjust: 100%;/);
 assert.match(read('mobile/android/app/src/main/java/vn/toitulap/prototype/MainActivity.java'),/setTextZoom\(100\)/);
});
