import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';

// Kiểm tra mức mã nguồn cho bản Android/web: dịch vụ ngoài nào được gọi lúc chạy, và không có mã bên thứ ba chạy trong app.
const root=new URL('../',import.meta.url).pathname;
const read=path=>readFileSync(join(root,path),'utf8');
const walk=dir=>readdirSync(join(root,dir)).flatMap(name=>{const path=join(dir,name);return statSync(join(root,path)).isDirectory()?walk(path):/\.(tsx?|mjs)$/.test(name)?[path]:[];});
const client=['app','components','lib','mobile/main.tsx','mobile/local-api.ts','web-pages/main.tsx','web-pages/local-api.ts'].flatMap(p=>p.includes('.')?[p]:walk(p));
const sources=client.map(path=>({path,text:read(path)}));

test('không tải script của bên thứ ba vào app (mã ngoài sẽ đọc được dữ liệu trên máy)',()=>{
 for(const {path,text} of sources){
  assert.doesNotMatch(text,/<script[^>]+src=["'{`]*https?:/i,path);
  assert.doesNotMatch(text,/\.src\s*=\s*['"`]https?:\/\/[^'"`]+\.js|iframe_api/,path);
 }
});

test('khung nhúng bên thứ ba chỉ là trình phát YouTube (nocookie) và Spotify',()=>{
 const hosts=new Set();
 for(const {text} of sources)for(const m of text.matchAll(/<iframe[^>]*\ssrc=\{?[`'"](https?:\/\/[^/`'"]+)/g))hosts.add(m[1]);
 assert.deepEqual([...hosts].sort(),['https://open.spotify.com','https://www.youtube-nocookie.com']);
});

test('lệnh gọi mạng trực tiếp từ thiết bị tới dịch vụ ngoài chỉ có Open-Meteo',()=>{
 const external=new Set();
 for(const {text} of sources)for(const m of text.matchAll(/(?:fetch\(|return\s+)['"`](https:\/\/[a-z0-9.-]+)\/[^'"`]*\?/g))external.add(m[1]);
 assert.deepEqual([...external],['https://api.open-meteo.com']);
 assert.match(read('lib/widget-weather.mjs'),/latitude:String\(city\.lat\)/,'thời tiết dùng toạ độ cố định của thành phố, không dùng GPS');
 for(const {path,text} of sources)assert.doesNotMatch(text,/navigator\.geolocation/,path);
});

test('không có SDK quảng cáo, phân tích hay theo dõi',()=>{
 const pkg=JSON.parse(read('package.json')),mobile=JSON.parse(read('mobile/package.json'));
 const deps=Object.keys({...pkg.dependencies,...mobile.dependencies}).join(' ');
 assert.doesNotMatch(deps,/analytics|sentry|amplitude|mixpanel|segment|admob|ads|facebook|appsflyer|adjust|branch|onesignal|clarity|hotjar/i);
 for(const {path,text} of sources)assert.doesNotMatch(text,/getAnalytics|gtag\(|googletagmanager|fbq\(|advertisingId/,path);
});

test('bản Android chỉ xin quyền INTERNET, không HTTP thường, tắt gỡ lỗi WebView',()=>{
 const manifest=read('mobile/android/app/src/main/AndroidManifest.xml');
 assert.deepEqual([...manifest.matchAll(/uses-permission android:name="([^"]+)"/g)].map(m=>m[1]),['android.permission.INTERNET']);
 const config=read('mobile/capacitor.config.ts');
 assert.match(config,/cleartext:false/);assert.match(config,/allowMixedContent:false/);assert.match(config,/webContentsDebuggingEnabled:false/);assert.match(config,/CapacitorHttp:\{enabled:false\}/);
 assert.deepEqual(Object.keys(JSON.parse(read('mobile/package.json')).dependencies).sort(),['@capacitor/android','@capacitor/app','@capacitor/core','@capacitor/filesystem','@capacitor/share']);
});

test('trang Quyền riêng tư nêu đủ các dịch vụ ngoài và dữ liệu kiểm duyệt',()=>{
 const cat=read('content/privacy-catalog.ts'),ui=read('components/privacy-information.tsx');
 for(const name of ['Open-Meteo','YouTube','Spotify','Cloudflare','Firebase','OpenAI'])assert.match(cat,new RegExp(name));
 assert.match(cat,/id:'safety'/);
 for(const url of ['https://open-meteo.com/en/terms','https://policies.google.com/privacy','https://www.spotify.com/legal/privacy-policy/'])assert.ok(ui.includes(url),url);
});
