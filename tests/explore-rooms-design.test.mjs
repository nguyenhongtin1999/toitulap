import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {EXPLORE_TOPICS} from '../lib/explore-topics.ts';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const css=read('app/home-explore.css'),page=read('components/home-explore.tsx');
const PANEL_FILES=['components/explore-panels.tsx','components/home-explore.tsx','components/community-groups.tsx','components/community-safety-ui.tsx','components/today-view.tsx'];

/** Màu của từng trang con: tên → {bg, ink, tint, wash}, đọc thẳng từ tệp kiểu dáng. */
const tokens=dark=>{
  const found=new Map();
  for(const line of css.split('\n')){
    const match=line.match(/^(.*?)\{ --door-bg:(#[0-9a-f]{6}); --door-ink:(#[0-9a-f]{6}); --room-tint:(#[0-9a-f]{6}); --room-wash:(#[0-9a-f]{6}); \}$/);
    if(!match||match[1].includes('data-theme="dark"')!==dark)continue;
    for(const [,name] of match[1].matchAll(/\[data-room="([a-z]+)"\]/g))found.set(name,{bg:match[2],ink:match[3],tint:match[4],wash:match[5]});
  }
  return found;
};
const channels=hex=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16));
const luminance=rgb=>{const [r,g,b]=rgb.map(value=>{const c=value/255;return c<=.03928?c/12.92:((c+.055)/1.055)**2.4;});return .2126*r+.7152*g+.0722*b;};
const contrast=(a,b)=>{const [hi,lo]=[luminance(a),luminance(b)].sort((x,y)=>y-x);return (hi+.05)/(lo+.05);};
const rooms=[...page.matchAll(/\{tone:'([a-z]+)',title:'([^']+)',note:'([^']+)',art:'([^']+)'\}/g)].map(([,tone,title,note,art])=>({tone,title,note,art}));

test('mỗi ô ở Bảng tin mở ra một trang cùng tên, có màu và hình riêng',()=>{
  assert.deepEqual(rooms.map(room=>room.title).sort(),['Bạn bè','Chơi','Kể và đọc','Nghe','Xem','Đã lưu','Đọc','Kệ của bạn'].sort());
  for(const tone of ['read','watch','listen','play','story','saved'])assert.ok(rooms.some(room=>room.tone===tone),tone);
  for(const room of rooms)assert.ok(existsSync(new URL('../public'+room.art,import.meta.url)),room.art);
  assert.match(page,/data-room=\{covered\?undefined:room\?\.tone\}/);
});

test('mọi trang con, gồm trang chủ đề, có đủ màu sáng và tối, chữ đọc rõ trên từng màu',()=>{
  // Kệ của bạn chỉ có ở bản “Túi mù”, màu của nó ở app/explore-bags.css (tests/explore-bags.test.mjs).
  const names=[...new Set([...rooms.map(room=>room.tone).filter(tone=>tone!=='shelf'),...EXPLORE_TOPICS.map(topic=>topic.tone)])];
  for(const dark of [false,true]){
    const found=tokens(dark);
    for(const name of names){
      const color=found.get(name),where=name+(dark?' (tối)':' (sáng)');assert.ok(color,'thiếu màu '+where);
      assert.ok(contrast(channels(color.ink),channels(color.bg))>=4.5,'chữ trên ô '+where);
      if(name==='watch')continue; // Ô Xem dùng chữ trắng trên nền đen và nền xám, có luật riêng.
      const deep=dark?channels(color.bg).map(value=>value*.74+255*.26):channels(color.ink);
      for(const surface of [color.tint,color.wash])assert.ok(contrast(deep,channels(surface))>=4.5,'chữ trên nền nhạt '+where);
    }
  }
  assert.match(css,/--room-deep:color-mix\(in srgb,var\(--door-bg\) 74%,#fff\)/);
});

test('mọi bảng trong Khám phá dùng chung một khung, hình minh hoạ có thật',()=>{
  const arts=new Set();
  for(const file of PANEL_FILES){
    const source=read(file);assert.match(source,/<ExplorePanel /,file);
    for(const [,art] of source.matchAll(/['"](\/[a-z-]+\/[\w.-]+\.webp)['"]/g))arts.add(art);
  }
  assert.ok(arts.size>=8);for(const art of arts)assert.ok(existsSync(new URL('../public'+art,import.meta.url)),art);
  for(const file of ['components/home-explore.tsx','components/explore-panels.tsx','components/community-groups.tsx','components/community-safety-ui.tsx'])assert.doesNotMatch(read(file),/<LifeDialog/,file+' đi qua ExplorePanel');
  // Bảng theo bản thiết kế đang dùng: bản “Túi mù” chỉ thêm một lớp, khung và phần xử lý vẫn là một.
  const panel=read('components/explore-panel.tsx');assert.match(panel,/useExploreDesign\(\)==='tui-mu'\?'ex-panel eb-panel ':'ex-panel '/);assert.match(panel,/className=\{\(skin\+className\)\.trim\(\)\} tone=\{tone\}/);
  assert.match(read('components/life-dialog.tsx'),/ex-panel/,'bảng có ô nhập thu gọn khi bàn phím mở');
});

test('nút trong trang con và bảng đủ to để bấm, chữ không nhỏ hơn 13px, chuyển động tắt được',()=>{
  const inner=css.slice(0,css.indexOf('/* Bảng tin: four doors'));
  for(const [,size] of inner.matchAll(/font-size:([\d.]+)rem/g))assert.ok(Number(size)*16>=13,'chữ '+size+'rem');
  for(const name of ['.ex-icon','.ex-go'])assert.match(inner,new RegExp(name.replace('.','\\.')+' \\{[^}]*width:44px; height:44px'),name);
  assert.match(inner,/\.ex-back \{[^}]*min-height:44px/);assert.match(inner,/\.ex-primary,\.ex-secondary,\.ex-danger \{[^}]*min-height:54px/);
  const motion=read('components/explore-rooms.tsx');assert.match(motion,/reduceMotion==='true'/);assert.match(motion,/prefers-reduced-motion: reduce/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{\.home-explore \*,\.ex-panel \*\{animation:none!important;transition:none!important/);
});
