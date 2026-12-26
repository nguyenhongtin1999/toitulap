// Dựng trang đọc nhẹ của từng món trong Khám phá vào dist/client/kham-pha, kèm sitemap.xml và robots.txt. Chạy ngay sau `vinext build` (scripts/build-verified.sh).
import {appendFile,mkdir,readFile,stat,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {explorePages,robotsTxt,sitemapXml} from './lib/explore-page.ts';

const client=new URL('../dist/client/',import.meta.url),at=path=>new URL(path.replace(/^\//,''),client);
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
await stat(client).catch(()=>{throw new Error('Chưa có dist/client. Chạy vinext build trước.');});
await mkdir(at('kham-pha'),{recursive:true});
const pages=explorePages(today);let bytes=0;
for(const {path,html} of pages){await writeFile(at(path.endsWith('/')?path+'index.html':path+'.html'),html);bytes+=Buffer.byteLength(html);}
await writeFile(at('sitemap.xml'),sitemapXml(pages,today));await writeFile(at('robots.txt'),robotsTxt());
// Trang nhẹ không có mã chạy: chặn mọi script, chỉ cho nhúng YouTube và Spotify.
const rules=`\n/kham-pha/*\n  Content-Security-Policy: default-src 'none'; img-src 'self'; font-src 'self'; style-src 'unsafe-inline'; frame-src https://www.youtube-nocookie.com https://open.spotify.com; base-uri 'none'; form-action 'none'; frame-ancestors 'self'\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/explore-cards/*\n  Cache-Control: public, max-age=86400\n`;
const headers=at('_headers'),now=await readFile(headers,'utf8').catch(()=>'');if(!now.includes('/kham-pha/*'))await appendFile(headers,rules);
console.log(`Khám phá: ${pages.length} trang đọc nhẹ, trung bình ${Math.round(bytes/pages.length/1024)} KB (${fileURLToPath(at('kham-pha'))}).`);
