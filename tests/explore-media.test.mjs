// Khám phá: video và podcast. Phần bên trong đủ cho từng món, các đoạn nằm trong độ dài video, nhóm theo số phút không nhóm nào trống, thẻ xếp kín hàng.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog.ts';
import {MEDIA} from '../content/explore-media.ts';
import {EXPLORE_TOPICS} from '../lib/explore-topics.ts';
import {DISCOVERY_ENTRY_IDS} from '../lib/explore-feed.mjs';
import {bagsAbout,bagsNear,bagsOf} from '../lib/explore-bags.ts';
import {MEDIA_SPANS,isWide,lasting,momentAt,secondsOf,spanOf,spokenTime} from '../lib/explore-media.ts';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),media=[...EXPLORE_VIDEOS,...EXPLORE_PODCASTS];

test('video, podcast nào cũng có câu trên mặt thẻ, bài đi cùng, và điều để xem trước hoặc nghĩ sau',()=>{
 assert.deepEqual(Object.keys(MEDIA).sort(),media.map(item=>item.id).sort());
 const articles=new Map(EXPLORE_EDITORIAL.map(item=>[item.id,item]));
 for(const item of media){
  const inside=MEDIA[item.id];assert.ok(articles.has(inside.pair),item.id+' → '+inside.pair);
  assert.match(inside.hook,/^[\p{Ll}\d]/u,'câu đi tiếp sau số phút nên không viết hoa: '+inside.hook);assert.ok(inside.hook.length<=42&&!/[.!?]$/.test(inside.hook),inside.hook);
  assert.ok(item.description.length>=50&&item.description.length<=175,item.id+': '+item.description.length);assert.ok((item.title||item.episode).length<=52,item.id);
 }
 for(const item of EXPLORE_VIDEOS){
  const {moments,points,asks}=MEDIA[item.id];assert.equal(asks,undefined,item.id);assert.ok(!moments!==!points,item.id+': có mục lục, hoặc có ý chính');assert.ok(item.cta.length<=24,item.cta);
  if(points)assert.ok(points.length>=2&&points.every(point=>point.endsWith('.')),item.id);
  if(!moments)continue;
  assert.ok(moments.length>=3&&moments.length<=6,item.id+': '+moments.length+' đoạn');let last=-1;
  for(const [at,name] of moments){const now=secondsOf(at);assert.match(at,/^\d{1,2}:[0-5]\d$/,item.id+' '+at);assert.ok(now>last,item.id+': '+at+' phải sau đoạn trước');assert.ok(now<item.minutes*60,item.id+': '+at+' nằm ngoài video');assert.ok(name.length<=38&&!/[.!?]$/.test(name),name);last=now;}
 }
 for(const item of EXPLORE_PODCASTS){const {moments,points,asks}=MEDIA[item.id];assert.equal(moments||points,undefined);assert.equal(asks.length,2,item.id);for(const ask of asks)assert.match(ask,/^\p{Lu}.*\?$/u,ask);}
});

test('túi chủ đề nào cũng có cả video lẫn podcast, của chính túi đó hoặc mượn từ túi hợp',()=>{
 for(const {name} of EXPLORE_TOPICS){const kinds=new Set([...bagsAbout(name),...bagsNear(name)].map(item=>item.kind));assert.ok(kinds.has('listen'),name+' chưa có podcast');if(name!=='Tết')assert.ok(kinds.has('watch'),name+' chưa có video');}
});

test('video đã gỡ thì không còn hiện, nhưng ai từng lưu vẫn bỏ lưu được',()=>{
 for(const id of ['video:learn-sleep','video:live-with-friend']){assert.ok(!media.some(item=>item.id===id),id);assert.ok(DISCOVERY_ENTRY_IDS.includes(id),id);}
 for(const gone of ['kRGyo2BwxyA','k9d18gwqfUU'])assert.ok(!EXPLORE_VIDEOS.some(item=>item.youtube===gone));
});

test('chọn theo số phút: nhóm nào cũng có món, món nào cũng thuộc đúng một nhóm',()=>{
 for(const kind of ['watch','listen']){
  const {spans,ask,all}=MEDIA_SPANS[kind],items=bagsOf(kind);assert.ok(ask.endsWith('?')&&all.endsWith('.'));assert.equal(spans.at(-1).upTo,Infinity);
  const counts=spans.map((_,index)=>items.filter(item=>spanOf(kind,item.minutes)===index).length);assert.ok(counts.every(count=>count>=2),kind+' '+counts);assert.equal(counts.reduce((sum,count)=>sum+count,0),items.length);
  for(const [index,span] of spans.entries())if(Number.isFinite(span.upTo)){assert.equal(spanOf(kind,span.upTo),index);assert.equal(spanOf(kind,span.upTo+1),index+1);}
 }
});

test('thẻ xếp kín hàng ở mọi số lượng: số thẻ nửa hàng luôn chẵn',()=>{
 for(let count=1;count<=30;count++){const wide=Array.from({length:count},(_,index)=>isWide(index,count));assert.equal(wide.filter(on=>!on).length%2,0,count+' thẻ');
  // Thẻ rộng không chen vào giữa một hàng đang dở.
  let half=0;for(const on of wide){if(on)assert.equal(half%2,0,count+' thẻ: hàng trước thẻ rộng bị hụt');else half++;}}
});

test('giờ của đoạn: đổi ra giây, đọc thành lời, biết đang phát tới đoạn nào',()=>{
 assert.deepEqual(['0:35','2:12','1:02:03'].map(secondsOf),[35,132,3723]);assert.deepEqual(['0:35','2:12','5:00','0:00'].map(spokenTime),['35 giây','2 phút 12 giây','5 phút','đầu video']);assert.equal(lasting(10),'10\u00a0phút');
 const moments=MEDIA['video:easy-cooking'].moments;assert.deepEqual([0,131,131.6,140,999].map(now=>momentAt(moments,now)),[-1,-1,0,0,moments.length-1]);
});

test('khung phát chỉ nghe tin từ YouTube, và vẫn nhảy được khi khung không trả lời',()=>{
 const stage=read('components/explore-media.tsx');
 assert.match(stage,/event\.origin!==YOUTUBE/);assert.match(stage,/event\.source!==frame\.current\?\.contentWindow/);assert.match(stage,/postMessage\(JSON\.stringify\(message\),YOUTUBE\)/);assert.match(stage,/const YOUTUBE='https:\/\/www\.youtube-nocookie\.com'/);
 assert.match(stage,/&start=\$\{start\.at\}&autoplay=1/);assert.doesNotMatch(stage,/dangerouslySetInnerHTML|<script/);
});
