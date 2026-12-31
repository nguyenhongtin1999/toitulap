import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {EXPLORE_TOPICS,exploreTopicContent,findExploreTopic,hasPosts,topicChips} from '../lib/explore-topics.ts';
import {bagsNear} from '../lib/explore-bags.ts';
import {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog.ts';
import {COMMUNITY_TOPICS} from '../lib/explore-feed.mjs';

const read=(path)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('mỗi chủ đề cộng đồng có một nút chủ đề, kèm ảnh có thật', () => {
  // Đi làm, Sức khoẻ và Tết chỉ có nội dung của app; bài đăng của cộng đồng vẫn theo bảy chủ đề cũ.
  assert.deepEqual(EXPLORE_TOPICS.map(t=>t.name).filter(hasPosts).sort(),[...COMMUNITY_TOPICS].sort());assert.deepEqual(EXPLORE_TOPICS.map(t=>t.name).filter(name=>!hasPosts(name)).sort(),['Sức khoẻ','Tết','Đi làm'].sort());
  assert.equal(new Set(EXPLORE_TOPICS.map(t=>t.tone)).size,EXPLORE_TOPICS.length);
  for(const topic of EXPLORE_TOPICS){
    assert.ok(existsSync(new URL('../public'+topic.art,import.meta.url)),topic.art);
    assert.ok(topic.note.length>0&&topic.note.length<=20,topic.name);
  }
  assert.equal(findExploreTopic('Không có'),null);
});

test('bài viết, video và podcast đều thuộc một chủ đề có trong danh sách, chủ đề nào cũng đủ món', () => {
  for(const item of [...EXPLORE_EDITORIAL,...EXPLORE_VIDEOS,...EXPLORE_PODCASTS])assert.ok(findExploreTopic(item.topic),item.id);
  for(const topic of EXPLORE_TOPICS){
    const {editorial,videos,podcasts}=exploreTopicContent(topic.name);
    assert.ok(editorial.length>=6,topic.name+': '+editorial.length+' bài');assert.ok(videos.length+podcasts.length+bagsNear(topic.name).filter(item=>item.kind!=='read').length>=1,topic.name+' có video hoặc podcast');
  }
  assert.deepEqual(exploreTopicContent('Không có'),{editorial:[],videos:[],podcasts:[]});
});

test('túi Tết chỉ bày trong mùa, đứng đầu hàng; ngoài mùa thì các chủ đề khác còn nguyên', () => {
  const names=day=>topicChips(day).map(topic=>topic.name),rest=EXPLORE_TOPICS.map(topic=>topic.name).filter(name=>name!=='Tết');
  for(const day of ['2026-12-26','2027-02-06','2027-02-20'])assert.deepEqual(names(day),['Tết',...rest],day);
  for(const day of ['2026-12-25','2027-02-21','2027-07-01'])assert.deepEqual(names(day),rest,day);
});

test('Bảng tin mở bằng bốn cánh cửa Đọc, Xem, Nghe, Chơi và ô Kể và đọc', () => {
  const page=read('components/home-explore.tsx'),doors=read('components/explore-doors.tsx'),css=read('app/home-explore.css');
  assert.match(page,/<ExploreDoors reads=\{EXPLORE_EDITORIAL\.length\} videos=\{EXPLORE_VIDEOS\.length\} podcasts=\{EXPLORE_PODCASTS\.length\}/);
  assert.match(page,/<ExploreTopicChips onPick=\{openTopic\} opened=\{topicCard\|\|undefined\}/);
  for(const [door,filter] of [['Đọc','read'],['Xem','videos'],['Nghe','podcasts'],['Chơi','play'],['Kể và đọc','community']])
    assert.match(doors,new RegExp(`onPick\\('${filter}'\\)[^]*?<strong>${door}</strong>`),door);
  for(const image of ['/house-assets/desk.webp','/meal-assets/coffee.webp','/assets/mood-cloud.webp','/assets/play-kite.webp','/assets/mood-friends.webp'])
    assert.ok(existsSync(new URL('../public'+image,import.meta.url)),image);
  assert.match(read('components/explore-rooms.tsx'),/className="ex-back"[^\n]*Quay lại<\/button>/);
  assert.doesNotMatch(page,/ex-filters|ex-invitation|ExploreTopicGrid|ExploreQuizCard/);
  assert.doesNotMatch(css,/\.ex-filters|\.ex-invitation|\.ex-quiz|\.ex-topic-grid/);
  const block=css.slice(css.indexOf('/* Bảng tin: four doors'));
  for(const [,size] of block.matchAll(/font-size:(\d+)px/g))assert.ok(Number(size)>=12,'chữ từ 12px: '+size);
  assert.match(block,/\.ex-topic-chips>div>button \{[^}]*min-height:44px/);
});
