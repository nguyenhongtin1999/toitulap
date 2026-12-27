// Khám phá · Trang đọc nhẹ của từng món ở /kham-pha/<tên>: mở là đọc được, không cần tải app, không có mã chạy trên máy người đọc.
// scripts/build-explore-pages.mjs gọi tệp này sau khi dựng app rồi ghi các trang vào dist/client. App không nạp tệp này.
import {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS,type ExploreEditorial,type ExplorePodcast,type ExploreVideo} from '../../content/explore-catalog.ts';
import {FINDS,FINDS_REVIEWED} from '../../content/explore-finds.ts';
import {LINKS} from '../../content/explore-links.ts';
import {MEDIA} from '../../content/explore-media.ts';
import {GUIDES,type Guide} from '../../content/guides.ts';
import {LIBRARY,LIBRARY_REVIEWED,LIBRARY_TOPICS,libraryArticle,type LibraryArticle} from '../../content/library-articles.ts';
import {CALCS,fieldText,runCalc,startValues,type Calc,type CalcId} from '../../lib/explore-calcs.ts';
import {COMBINES,type Combine} from '../../lib/explore-combines.ts';
import {formOf,tidy,type FindBlock} from '../../lib/explore-finds.ts';
import {MIN_HOURLY} from '../../lib/min-wage.ts';
import {OPEN_PARAM,SITE,linkPath,slugOf} from '../../lib/explore-links.ts';
import {lasting,secondsOf} from '../../lib/explore-media.ts';
import {LIBRARY_LOOK,guideLook} from '../../lib/explore-search.ts';
import {EXPLORE_TOPICS,findExploreTopic} from '../../lib/explore-topics.ts';
import {NIGHT,toneColours} from '../../lib/explore-tones.ts';

export type ExplorePage={path:string;html:string};
type Kin={id:string;title:string;note:string;art:string};
type Item={id:string;title:string;/** Một câu cho Google và cho dòng nhỏ dưới link. */about:string;/** Dòng nhỏ trên tên bài. */kind:string;tone:string;art:string;/** Ảnh hiện dưới link khi gửi qua Zalo, Messenger. */cover:string;body:string;/** Chữ trên nút mở app. */open:string;kin:readonly Kin[];kinTitle:string;reviewed:string};

const esc=(text:string)=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const say=(text:string)=>esc(tidy(text)),head=(text:string)=>`<h2>${say(text)}</h2>`,list=(items:readonly string[],kind='ul',name='')=>`<${kind}${name?` class="${name}"`:''}>${items.map(item=>`<li>${say(item)}</li>`).join('')}</${kind}>`;
const outside=(href:string,name:string)=>`<a href="${esc(href)}" target="_blank" rel="noopener nofollow">${esc(name)}</a>`;
const openPath=(id:string)=>`/?${OPEN_PARAM}=${slugOf(id)}`,openLink=(id:string,name:string,look:string)=>`<a class="${look}" href="${openPath(id)}" rel="nofollow">${esc(name)}</a>`;
const minutes=(seconds:number)=>seconds%60?`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`:`${seconds/60} phút`;
const sources=(items:readonly (readonly [string,string])[],note:string)=>items.length?`<details class="src"><summary>Nguồn tham khảo</summary><ul>${items.map(([name,href])=>`<li>${outside(href,name)}</li>`).join('')}</ul><p>${esc(note)}</p></details>`:'';

/** Trang dựng một lần rồi nằm yên cho tới lần đưa app lên sau, nên mức nào đã công bố mà chưa tới ngày áp dụng thì tính theo mức đó luôn, và ghi rõ có từ ngày nào. */
const RULES_FROM=MIN_HOURLY.at(-1)!.from,ruleDay=(today:string)=>today<RULES_FROM?RULES_FROM:today,DATED:readonly CalcId[]=['power','shift'],viDay=(day:string)=>`${Number(day.slice(8))}/${Number(day.slice(5,7))}/${day.slice(0,4)}`;
/** Phép tính trên trang này là một ví dụ với các số cho sẵn; muốn nhập số của mình thì sang app. */
function calcHtml(id:CalcId,item:string,today:string){
 const calc:Calc=CALCS[id],values=startValues(calc),day=ruleDay(today),answer=runCalc(id,values,day),fields=calc.fields.filter(field=>field.kind!=='count'||!field.when||field.when(values)),fine=calc.note?`<p class="fine">${say(calc.note(day,values))}</p>`:'',box=(title:string,rows:readonly (readonly [string,string])[],out:string,go:string)=>`<section class="box"><h2>${esc(title)}</h2><dl class="in">${rows.map(([name,value])=>`<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>${out}${openLink(item,go,'btn')}${fine}</section>`;
 // Ngày nghỉ việc sớm nhất đếm từ hôm mở bài, nên ở đây chỉ ghi phải báo trước bao lâu.
 if(id==='quit')return box('Phải báo trước bao lâu?',calc.fields.flatMap(field=>field.kind==='pick'?field.options:[]).map(([days,name])=>[name,!days?'Nghỉ được ngay':days===3?'3 ngày làm việc':`${days} ngày`] as const),'','Tính ra ngày nghỉ của bạn');
 return box(DATED.includes(id)?`Một ví dụ, theo mức từ ${viDay(RULES_FROM)}`:'Một ví dụ',fields.map(field=>[field.label,fieldText(field,values[field.key])] as const),`<div class="out"><p>${esc(answer.lead)}</p><strong class="big">${esc(answer.big)}</strong><p>${say(answer.say)}</p>${answer.rows?`<dl class="rows">${answer.rows.map(row=>`<div><dt>${esc(row.name)}</dt><dd>${esc(row.value)}</dd></div>`).join('')}</dl>`:''}</div>`,'Nhập số của bạn');
}
function blockHtml(block:FindBlock,item:string,today:string):string{
 switch(block.type){
  case 'calc':return calcHtml(block.calc,item,today);
  case 'combine':{
   const combine:Combine=COMBINES[block.combine],sample=combine.run(combine.groups.map(()=>0));
   return `<section class="box"><h2>Ghép thử</h2>${combine.groups.map(group=>`<h3>${esc(group.name)}</h3><p class="pills">${group.options.map(option=>`<span>${esc(option.label)}</span>`).join('')}</p>`).join('')}<div class="out"><p>Ví dụ, ghép các món đầu</p><strong class="big mid">${esc(sample.title)}</strong><p>${esc(sample.meta)}</p>${sample.steps?list(sample.steps,'ol','steps'):''}</div>${openLink(item,'Ghép theo ý bạn','btn')}</section>`;
  }
  case 'flip':return `<section><h2>Đoán thử, rồi bấm để xem</h2>${block.cards.map(card=>`<details class="flip"><summary>${card.from?`<small>${esc(card.from)}</small>`:''}${say(card.say)}</summary><p><b>${esc(block.answers[card.right])}</b> ${say(card.why)}</p></details>`).join('')}</section>`;
  case 'tick':return `<section><h2>Chạm để đánh dấu</h2>${block.groups.map(group=>`${group.name?`<h3>${esc(group.name)}</h3>`:''}<ul class="ticks">${group.items.map(text=>`<li><label><input type="checkbox"><span>${say(text)}</span></label></li>`).join('')}</ul>`).join('')}</section>`;
  case 'timer':return `<section><h2>Làm theo từng chặng</h2><ol class="legs">${block.steps.map(step=>`<li><b>${esc(step.name)}</b><i>${minutes(step.seconds)}</i><span>${say(step.text)}</span></li>`).join('')}</ol>${openLink(item,'Để app đếm giờ cho bạn','btn')}</section>`;
  case 'breath':return `<section class="box"><h2>Thở theo nhịp</h2><p class="lead">Hít vào 5 giây, thở ra 5 giây. Lặp lại ${block.rounds} lần là vừa một phút.</p>${openLink(item,'Thở theo vòng tròn trong app','btn')}</section>`;
  case 'count':return `<section><h2>Đếm theo thứ tự</h2><ol class="legs">${block.steps.map(step=>`<li><b>${esc(step.name)}</b><span>${say(step.hint)}</span></li>`).join('')}</ol></section>`;
  case 'pairs':return `<section>${block.title?head(block.title):''}<table><thead><tr><th scope="col">${esc(block.heads[0])}</th><th scope="col">${esc(block.heads[1])}</th></tr></thead><tbody>${block.rows.map(([a,b])=>`<tr><td>${say(a)}</td><td>${say(b)}</td></tr>`).join('')}</tbody></table></section>`;
  case 'danger':return `<section>${block.rows.map(row=>`<div class="danger"><p><b>${esc(row.a)}</b> + <b>${esc(row.b)}</b></p><strong>${say(row.out)}</strong><p>${say(row.text)}</p></div>`).join('')}</section>`;
  case 'messages':return `<section>${head(block.title||'Chép rồi gửi')}${block.cases.map(item=>`<h3>${esc(item.name)}</h3>${item.texts.map((text,at)=>`<div class="sms"><small>${esc(block.tones[at])}</small><p>${esc(text)}</p></div>`).join('')}`).join('')}</section>`;
  case 'choose':return `<section>${head(block.ask)}${block.options.map(option=>`<details class="flip"><summary>${say(option.name)}</summary><p><b>${esc(option.head)}</b>${option.text?` ${say(option.text)}`:''}</p>${option.steps?list(option.steps,'ol','steps'):''}</details>`).join('')}</section>`;
  case 'tally':return `<section><h2>Tự trả lời năm câu</h2><ol class="legs">${block.asks.map(item=>`<li><b>${say(item.ask)}</b><span>${esc(item.answers[0])}: nghiêng về ${esc(block.sides[0].toLocaleLowerCase('vi-VN'))}. ${esc(item.answers[1])}: nghiêng về ${esc(block.sides[1].toLocaleLowerCase('vi-VN'))}.</span></li>`).join('')}</ol>${block.ends.map(end=>`<p class="lead">${say(end)}</p>`).join('')}</section>`;
  case 'bars':return `<section>${head(block.title)}<dl class="rows on">${block.rows.map(row=>`<div><dt>${esc(row.name)}</dt><dd>${esc(row.show)}</dd></div>`).join('')}</dl></section>`;
  case 'facts':return `<section>${block.title?head(block.title):''}<ul class="facts">${block.rows.map(row=>`<li>${row.tel?`<a href="tel:${esc(row.tel)}">`:''}<strong>${esc(row.big)}</strong><span><b>${say(row.name)}</b>${row.text?` ${say(row.text)}`:''}</span>${row.tel?'</a>':''}</li>`).join('')}</ul></section>`;
  case 'asks':return `<section>${head(block.title)}<ol class="legs">${block.rows.map(([ask,why])=>`<li><b>${say(ask)}</b><span>${say(why)}</span></li>`).join('')}</ol></section>`;
  case 'list':return `<section>${head(block.title)}${list(block.items,'ul','dots')}</section>`;
  case 'text':return `<section>${block.title?head(block.title):''}<p class="lead">${say(block.text)}</p></section>`;
 }
}
const kinOf=(item:{id:string;topic:string}):Kin[]=>{
 const list=EXPLORE_EDITORIAL.filter(other=>other.topic===item.topic&&other.id!==item.id),from=Math.max(0,EXPLORE_EDITORIAL.filter(other=>other.topic===item.topic).findIndex(other=>other.id===item.id));
 return [...list.slice(from),...list.slice(0,from)].slice(0,4).map(other=>({id:other.id,title:other.title,note:formOf(FINDS[other.id]).use,art:FINDS[other.id].art||other.image}));
};
const inBag=(topic:string)=>topic==='Tết'?'Hợp cho mùa Tết':`Cùng túi ${topic}`;
const keep=(steps:readonly string[])=>`<section class="keep"><h2>Nhớ nhanh</h2>${list(steps)}</section>`;
const deeper=(id:string|undefined)=>{const article=id?libraryArticle(id):null;return article?`<p><a class="deep" href="${linkPath(article.id)}">Đọc kỹ hơn: ${esc(article.title)}</a></p>`:'';};

function editorialItem(item:ExploreEditorial,today:string):Item{
 const find=FINDS[item.id],form=formOf(find);
 return {id:item.id,title:item.title,about:item.intro,kind:`${form.use}, túi ${item.topic}`,tone:findExploreTopic(item.topic)!.tone,art:find.art||item.image,cover:`/explore-cards/${slugOf(item.id)}.jpg`,open:`${form.now} trong app`,kin:kinOf(item),kinTitle:inBag(item.topic),reviewed:'2026-12-27',
  body:find.blocks.map(block=>blockHtml(block,item.id,today)).join('')+keep(item.steps)+deeper(find.read)+sources(find.sources||[],`Đối chiếu tháng ${FINDS_REVIEWED}. Bài viết để tham khảo, không thay cho tư vấn của người có chuyên môn.`)};
}
const pairOf=(id:string):string=>{const pair=EXPLORE_EDITORIAL.find(entry=>entry.id===MEDIA[id].pair);return pair?`<p><a class="deep" href="${linkPath(pair.id)}">Làm luôn: ${esc(pair.title)}</a></p>`:'';};
function videoItem(item:ExploreVideo):Item{
 const {moments,points}=MEDIA[item.id],at=(time:string)=>`https://www.youtube.com/watch?v=${item.youtube}&t=${secondsOf(time)}s`;
 return {id:item.id,title:item.title,about:item.description,kind:`Video ${lasting(item.minutes)}, ${item.creator}`,tone:findExploreTopic(item.topic)!.tone,art:item.image,cover:`/explore-cards/${slugOf(item.id)}.jpg`,open:'Xem trong app',kin:kinOf(item),kinTitle:inBag(item.topic),reviewed:'2026-12-26',
  body:`<div class="frame"><iframe title="${esc(item.title)}" src="https://www.youtube-nocookie.com/embed/${item.youtube}?rel=0&amp;playsinline=1" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>${moments?`<section><h2>Nhảy tới đoạn cần xem</h2><ol class="marks">${moments.map(([time,name])=>`<li><a href="${esc(at(time))}" target="_blank" rel="noopener nofollow"><b>${time}</b><span>${say(name)}</span></a></li>`).join('')}</ol></section>`:''}${points?`<section><h2>Ý chính trong video</h2>${list(points,'ul','dots')}</section>`:''}${pairOf(item.id)}<p class="fine">Video của ${esc(item.creator)}, phát từ YouTube. ${outside(item.source,'Trang của tác giả')}</p>`};
}
function podcastItem(item:ExplorePodcast):Item{
 const {asks}=MEDIA[item.id];
 return {id:item.id,title:item.episode,about:item.description,kind:`Podcast ${lasting(item.minutes)}, ${item.name}`,tone:findExploreTopic(item.topic)!.tone,art:item.image,cover:`/explore-cards/${slugOf(item.id)}.jpg`,open:'Mở trong app',kin:kinOf(item),kinTitle:inBag(item.topic),reviewed:'2026-12-26',
  body:`<div class="frame sound"><iframe title="${esc(item.episode)}" src="https://open.spotify.com/embed/episode/${item.spotify}" allow="encrypted-media; fullscreen; picture-in-picture" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>${asks?`<section class="keep"><h2>Nghe xong, tự hỏi</h2>${list(asks)}</section>`:''}${pairOf(item.id)}<p class="fine">Tập podcast của ${esc(item.name)}, phát từ Spotify. ${outside(item.source,'Trang của kênh')}</p>`};
}
const GUIDE_ART:Record<string,string>={home:'/library-art/nha-cua.webp',money:'/library-art/tai-chinh.webp',meal:'/library-art/nau-an.webp',share:'/explore-topics/share.webp',work:'/explore-topics/work.webp',health:'/library-art/suc-khoe.webp',rhythm:'/library-art/nang-suat.webp',first:'/library-art/ky-nang.webp'};
function guideItem(guide:Guide):Item{
 const tone=guideLook(guide.category),others=GUIDES.filter(other=>other.id!==guide.id),near=[...others.filter(other=>other.category===guide.category),...others.filter(other=>other.category!==guide.category&&guideLook(other.category)===tone),...others].filter((other,at,all)=>all.indexOf(other)===at).slice(0,4);
 return {id:guide.id,title:guide.title,about:guide.summary[0],kind:`${guide.steps.length} bước, ${guide.duration}`,tone,art:GUIDE_ART[tone],cover:`/explore-cards/tung-buoc-${tone}.jpg`,open:'Đánh dấu từng bước trong app',kin:near.map(other=>({id:other.id,title:other.title,note:`${other.steps.length} bước, ${other.duration}`,art:GUIDE_ART[guideLook(other.category)]})),kinTitle:'Hướng dẫn khác',reviewed:guide.reviewedAt,
  body:`<section class="keep"><h2>Tóm lại là</h2>${list(guide.summary)}</section><section><h2>Việc cần làm</h2><ol class="legs">${guide.steps.map((step,at)=>`<li><b>${say(step)}</b>${guide.how?.[at]?`<span>${say(guide.how[at])}</span>`:''}</li>`).join('')}</ol></section>${guide.example?`<section>${head(guide.example.title)}<div class="sms"><p>${esc(guide.example.text).replace(/\n/g,'<br>')}</p></div></section>`:''}${guide.tips?.length?`<section><h2>Nên làm</h2>${list(guide.tips,'ul','dots')}</section>`:''}${guide.mistakes?.length?`<section><h2>Nên tránh</h2>${list(guide.mistakes,'ul','dots')}</section>`:''}<section><h2>Cách nhẹ hơn</h2><p class="lead">${say(guide.light)}</p></section><p class="fine">${say(guide.caution)}</p>${sources((guide.refs||[]).map(ref=>[ref.title,ref.url] as const),'Thông tin để tham khảo. Quy định có thể thay đổi, nên hỏi lại nơi làm thủ tục khi cần.')}`};
}
function articleItem(article:LibraryArticle):Item{
 const look=LIBRARY_LOOK[article.topic],others=LIBRARY.filter(other=>other.topic===article.topic&&other.id!==article.id),from=LIBRARY.filter(other=>other.topic===article.topic).indexOf(article);
 return {id:article.id,title:article.title,about:article.lead,kind:`Đọc kỹ, ${lasting(article.minutes)}`,tone:look.tone,art:look.art,cover:`/explore-cards/doc-ky-${look.tone}.jpg`,open:'Mở trong app',kin:[...others.slice(from),...others.slice(0,from)].slice(0,4).map(other=>({id:other.id,title:other.title,note:`${other.minutes} phút đọc`,art:look.art})),kinTitle:`Cùng chủ đề ${article.topic}`,reviewed:LIBRARY_REVIEWED,
  body:`${article.sections.map(section=>`<section>${head(section.heading)}${section.paragraphs.map(text=>`<p class="lead">${say(text)}</p>`).join('')}</section>`).join('')}<section>${head(article.example.title)}<div class="sms"><p>${esc(article.example.text).replace(/\n/g,'<br>')}</p></div></section><section class="keep"><h2>Thử ngay hôm nay</h2>${list(article.tryToday)}</section>${sources(article.refs.map(ref=>[ref.title,ref.url] as const),'Thông tin mang tính tham khảo chung. Khi cần quyết định lớn về sức khoẻ, pháp lý hay tiền bạc, hãy hỏi thêm người có chuyên môn.')}`};
}

const FONT=(family:string,file:string,range:string,weight='400')=>`@font-face{font-family:${family};font-weight:${weight};font-display:swap;src:url(/fonts/${file}.woff2) format("woff2");unicode-range:${range}}`;
const VIET='U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB',LATIN='U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
/** Bản tối: nền trang, và nền hộp Nhớ nhanh. */
const DARK='#150e28',PALE='#efe7ff';
const STYLE=`${FONT('Geist','geist-52306abf',VIET,'100 900')}${FONT('Geist','geist-98bbbccb',LATIN,'100 900')}${FONT('Dela','dela-gothic-one-vietnamese',VIET)}${FONT('Dela','dela-gothic-one-latin',LATIN)}
:root{color-scheme:light dark;--text:${NIGHT};--mute:#5f5280;--soft:#f5f2fc;--paper:#fff;--line:#24124d17;--night:${NIGHT};--day:#fff}
@media(prefers-color-scheme:dark){:root{--text:#f4efff;--mute:#b9aed6;--soft:#221839;--paper:${DARK};--line:#ffffff1a;--night:${PALE};--day:${NIGHT}}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-padding-top:20px}body{margin:0;background:var(--paper);color:var(--text);font:400 17px/1.55 Geist,system-ui,sans-serif;letter-spacing:-.012em;overflow-wrap:break-word}
img{display:block}a{color:inherit}h1,h2,h3,p,ul,ol,dl,dd,table{margin:0;padding:0}ul,ol{list-style:none}
h1,h2,.big{font-family:Dela,Geist,sans-serif;font-weight:400;letter-spacing:-.025em;word-spacing:.08em}h1{font-size:clamp(23px,6.4vw,34px);line-height:1.2}h2{margin-bottom:12px;font-size:20px;line-height:1.25}h3{margin:18px 0 8px;font-size:17px;letter-spacing:-.025em}
.top{background:var(--strong);color:var(--ink)}.in-w{max-width:660px;margin:0 auto;padding:0 20px}.brand{display:inline-flex;align-items:center;min-height:44px;margin-top:10px;font-weight:760;letter-spacing:-.03em;text-decoration:none}
.head{display:grid;grid-template-columns:minmax(0,1fr) 98px;gap:8px;align-items:center;padding:8px 0 50px}.head p{margin-bottom:9px;font-size:16px;font-weight:660;line-height:1.35}.head img{width:116px;height:116px;margin:0 -10px 0 -8px;object-fit:contain;filter:drop-shadow(0 12px 12px #0000002e)}
main{position:relative;margin-top:-30px;padding-top:28px;border-radius:32px 32px 0 0;background:var(--paper)}main>.in-w>*{margin-bottom:28px}.intro{font-size:19px;line-height:1.5}
.box{padding:20px 18px;border-radius:28px;background:var(--page);color:var(--on)}.box .in{display:grid;gap:9px;padding:14px 16px;border-radius:20px;background:var(--paper);color:var(--text)}.in div,.rows div{display:flex;justify-content:space-between;gap:14px}.in dd,.rows dd{flex:none;font-weight:720;text-align:right}
.out{padding:16px 2px 4px}.out>p{font-weight:600}.big{display:block;margin:4px 0 6px;font-size:38px;line-height:1.12}.big.mid{font-size:25px}.rows{display:grid;gap:7px;margin-top:12px;font-size:16px}.rows.on{padding:16px 18px;border-radius:24px;background:var(--soft)}
.btn,.go,.deep{display:flex;align-items:center;justify-content:center;min-height:52px;padding:11px 20px;border-radius:999px;font-weight:740;line-height:1.25;letter-spacing:-.025em;text-align:center;text-decoration:none}.btn{margin-top:14px;background:var(--on);color:var(--page)}.deep{justify-content:flex-start;border-radius:20px;background:var(--soft);text-align:left}
.fine{margin-top:12px;font-size:15px;line-height:1.5}main>.in-w>.fine{color:var(--mute)}.pills{display:flex;flex-wrap:wrap;gap:6px}.pills span{padding:6px 13px;border-radius:999px;background:var(--paper);color:var(--text);font-size:16px;font-weight:660}
.flip{margin-top:9px;border-radius:22px;background:var(--soft)}summary{position:relative;list-style:none;cursor:pointer}summary::-webkit-details-marker{display:none}summary:after{content:"";position:absolute;top:1.32em;right:19px;width:9px;height:9px;border:solid currentColor;border-width:0 2.5px 2.5px 0;opacity:.6;transform:rotate(45deg)}details[open]>summary:after{top:1.6em;transform:rotate(-135deg)}.flip summary{padding:15px 48px 15px 18px;font-weight:700;line-height:1.4}.flip summary small{display:block;color:var(--mute);font-size:15px;font-weight:620}.flip[open] summary{padding-bottom:8px}.flip>p{padding:0 18px 16px}.flip>p b{margin-right:3px;padding:2px 11px 3px;border-radius:999px;background:var(--strong);color:var(--ink)}.flip>ol{padding:0 18px 16px}
.ticks{display:grid;gap:2px;border-radius:24px;overflow:hidden}.ticks label{display:flex;gap:13px;padding:13px 16px;background:var(--soft)}.ticks input{flex:none;width:22px;height:22px;margin:2px 0 0;accent-color:var(--strong)}
.legs,.steps{display:grid;gap:2px;border-radius:24px;overflow:hidden;counter-reset:n}.legs li{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 12px;padding:14px 16px 15px 54px;background:var(--soft);counter-increment:n}.legs li:before{content:counter(n);position:absolute;left:17px;top:12px;font:400 21px/1.3 Dela,Geist,sans-serif}.legs b{letter-spacing:-.025em}.legs i{color:var(--mute);font-style:normal;font-weight:680}.legs span{grid-column:1/-1;color:var(--mute);font-size:16px}
.steps{gap:9px;margin-top:12px;border-radius:0}.steps li{padding-left:27px;position:relative;counter-increment:n}.steps li:before{content:counter(n) ".";position:absolute;left:0;font-weight:800}.dots{display:grid;gap:9px}.dots li{position:relative;padding-left:24px}.dots li:before{content:"";position:absolute;left:2px;top:.5em;width:10px;height:10px;border-radius:3px;background:var(--strong);transform:rotate(45deg)}
table{width:100%;border-collapse:separate;border-spacing:0 2px;table-layout:fixed}th{padding:0 14px 6px;color:var(--mute);font-size:15px;text-align:left}td{padding:12px 14px;background:var(--soft);font-size:16px;line-height:1.4}td:last-child{background:var(--page);color:var(--on);font-weight:700}
.danger{margin-top:9px;padding:17px 18px;border-radius:24px;background:#ffe3dd;color:#7c1a12}.danger strong{display:block;margin:8px 0 3px;font:400 21px/1.25 Dela,Geist,sans-serif}.danger p:last-child{color:${NIGHT}}
.sms{margin-top:9px}.sms small{display:block;margin:0 0 4px 6px;color:var(--mute);font-size:15px;font-weight:640}.sms p{padding:14px 18px;border-radius:22px 22px 22px 7px;background:var(--soft)}.facts{display:grid;gap:2px;border-radius:24px;overflow:hidden}.facts li>a,.facts li:not(:has(a)){display:grid;gap:3px;padding:14px 17px;background:var(--soft);text-decoration:none}.facts strong{font:400 22px/1.2 Dela,Geist,sans-serif}.facts span{color:var(--mute);font-size:16px}.facts b{color:var(--text)}
.keep{padding:20px 20px 21px;border-radius:26px;background:var(--night);color:var(--day)}.keep ul{display:grid;gap:10px}.keep li{position:relative;padding-left:26px;font-weight:600}.keep li:before{content:"";position:absolute;left:3px;top:.42em;width:12px;height:6px;border:solid var(--tick);border-width:0 0 3.5px 3.5px;transform:rotate(-45deg)}
.lead+.lead,ol+.lead{margin-top:12px}.src summary{display:inline-block;padding-right:26px;color:var(--mute);font-weight:680}.src summary:after{top:.5em;right:3px}.src[open]>summary:after{top:.8em}.src li{margin-top:9px;font-size:16px}.src p{margin-top:12px;color:var(--mute);font-size:15px}
.frame{position:relative;aspect-ratio:16/9;overflow:hidden;border-radius:22px;background:var(--soft)}.frame.sound{aspect-ratio:auto;height:232px}.frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}.marks{display:grid;gap:2px;border-radius:24px;overflow:hidden}.marks a{display:flex;gap:14px;padding:13px 16px;background:var(--soft);text-decoration:none}.marks b{flex:none;min-width:3.1em;font-variant-numeric:tabular-nums}
.kin ul{display:grid;gap:8px}.kin a{display:flex;align-items:center;gap:13px;padding:9px 16px 9px 9px;border-radius:22px;background:var(--soft);line-height:1.3;text-decoration:none}.kin img{flex:none;width:60px;height:60px;object-fit:contain}.kin b{display:block;letter-spacing:-.03em}.kin small{color:var(--mute);font-size:15px}
.foot{padding:6px 0 calc(104px + env(safe-area-inset-bottom));color:var(--mute);font-size:15px}.foot a{font-weight:680}.foot p+p{margin-top:8px}
main>.in-w>.bar{position:fixed;inset:auto 0 0;margin:0;padding:12px 20px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--paper) 34%)}.go{max-width:620px;margin:0 auto;background:#ff5a3c;color:#2a0800;box-shadow:0 10px 24px #24124d33}a:focus-visible,summary:focus-visible{outline:3px solid var(--strong);outline-offset:3px}
.bags{display:grid;gap:30px}.bags h2{display:flex;align-items:center;gap:10px}.bags h2 img{width:40px;height:40px;object-fit:contain}.bags li{border-top:1px solid var(--line)}.bags li:first-child{border-top:0}.bags a{display:block;padding:12px 0;text-decoration:none}.bags a b{display:block;line-height:1.35;letter-spacing:-.025em}.bags a small{color:var(--mute);font-size:15px}
@media(prefers-color-scheme:dark){.keep li:before{border-color:var(--tick-dark)}.dots li:before{background:var(--dot-dark)}}`;
const light=(hex:string)=>[1,3,5].map(at=>parseInt(hex.slice(at,at+2),16)/255).map(part=>part<=.04045?part/12.92:((part+.055)/1.055)**2.4).reduce((sum,part,at)=>sum+part*[.2126,.7152,.0722][at]!,0);
/** Dấu tích và dấu đầu dòng lấy màu của túi. Màu đó chìm vào nền thì lấy màu nhạt hoặc màu đậm của cùng túi. */
const seen=(colour:string,ground:string,other:string)=>{const [a,b]=[light(colour),light(ground)];return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=3?colour:other;};
const colours=(tone:string)=>{const {page,on,strong,ink}=toneColours(tone);return `--page:${page};--on:${on};--strong:${strong};--ink:${ink};--tick:${seen(strong,NIGHT,page)};--tick-dark:${seen(strong,PALE,on)};--dot-dark:${seen(strong,DARK,page)}`;};
const FOOT=`<footer class="foot"><p><a href="/">Tôi Tự Lập</a> là ứng dụng cho người mới ra ở riêng: chi tiêu, bếp núc, nhà cửa, giấy tờ và những việc nhỏ mỗi ngày.</p><p><a href="/kham-pha/">Xem hết các bài</a>, <a href="/dieu-khoan">Điều khoản</a>, <a href="/quyen-rieng-tu">Quyền riêng tư</a></p></footer>`;

/** Khung chung của mọi trang. Ảnh hiện dưới link phải là địa chỉ đầy đủ thì Zalo, Messenger mới đọc được. */
function shell({title,about,path,tone,cover,kind,top,body,data}:{title:string;about:string;path:string;tone:string;cover:string;kind:'article'|'website';top:string;body:string;data:object}){
 const short=about.length>180?about.slice(0,177).replace(/\s+\S*$/,'')+'…':about,url=SITE+path,image=SITE+cover;
 return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(title)} | Tôi Tự Lập</title><meta name="description" content="${esc(short)}"><link rel="canonical" href="${url}"><meta name="theme-color" content="${toneColours(tone).strong}"><meta property="og:type" content="${kind}"><meta property="og:site_name" content="Tôi Tự Lập"><meta property="og:locale" content="vi_VN"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(short)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/favicon-32.png" sizes="32x32"><link rel="icon" href="/favicon-96.png" sizes="96x96"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="preload" href="/fonts/dela-gothic-one-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/dela-gothic-one-vietnamese.woff2" as="font" type="font/woff2" crossorigin><style>${STYLE}</style><script type="application/ld+json">${JSON.stringify(data).replace(/</g,'\\u003c')}</script></head><body style="${colours(tone)}">${top}<main><div class="in-w">${body}${FOOT}</div></main></body></html>`;
}
const publisher={'@type':'Organization',name:'Tôi Tự Lập',url:SITE+'/'};
function pageOf(item:Item):ExplorePage{
 const path=linkPath(item.id);
 return {path,html:shell({title:item.title,about:item.about,path,tone:item.tone,cover:item.cover,kind:'article',data:{'@context':'https://schema.org','@type':'Article',headline:item.title,description:item.about,image:[SITE+item.cover],dateModified:item.reviewed,inLanguage:'vi',mainEntityOfPage:SITE+path,author:publisher,publisher},
  top:`<header class="top"><div class="in-w"><a class="brand" href="/">Tôi Tự Lập</a><div class="head"><div><p>${esc(item.kind)}</p><h1>${say(item.title)}</h1></div><img src="${item.art}" alt="" width="128" height="128"></div></div></header>`,
  body:`<p class="intro">${say(item.about)}</p>${item.body}${item.kin.length?`<section class="kin">${head(item.kinTitle)}<ul>${item.kin.map(other=>`<li><a href="${linkPath(other.id)}"><img src="${other.art}" alt="" width="60" height="60" loading="lazy"><span><b>${say(other.title)}</b><small>${esc(other.note)}</small></span></a></li>`).join('')}</ul></section>`:''}<div class="bar">${openLink(item.id,item.open,'go')}</div>`})};
}
/** Trang liệt kê mọi món, để người đọc và Google lần ra được từng trang. */
function indexPage(items:readonly Item[]):ExplorePage{
 const row=(id:string)=>{const item=items.find(entry=>entry.id===id)!;return `<li><a href="${linkPath(id)}"><b>${say(item.title)}</b><small>${esc(item.kind.split(', túi')[0])}</small></a></li>`;},group=(name:string,art:string,ids:readonly string[])=>`<section><h2><img src="${art}" alt="" width="40" height="40" loading="lazy">${esc(name)}</h2><ul>${ids.map(row).join('')}</ul></section>`;
 const about=`${items.length} bài, video, podcast và hướng dẫn cho người mới ra ở riêng. Mở là đọc được ngay, không cần cài hay đăng nhập.`;
 return {path:'/kham-pha/',html:shell({title:'Khám phá: mẹo nhỏ cho người tự lập',about,path:'/kham-pha/',tone:'rhythm',cover:'/og.jpg?v=2',kind:'website',data:{'@context':'https://schema.org','@type':'CollectionPage',name:'Khám phá',description:about,url:SITE+'/kham-pha/',inLanguage:'vi',publisher},
  top:`<header class="top"><div class="in-w"><a class="brand" href="/">Tôi Tự Lập</a><div class="head"><div><p>${items.length} món, mở là đọc được ngay</p><h1>Khám phá</h1></div><img src="/explore-bags/today.webp" alt="" width="128" height="128"></div></div></header>`,
  body:`<div class="bags">${EXPLORE_TOPICS.map(topic=>group(topic.name,topic.art,[...EXPLORE_EDITORIAL,...EXPLORE_VIDEOS,...EXPLORE_PODCASTS].filter(item=>item.topic===topic.name).map(item=>item.id))).join('')}${group('Hướng dẫn từng bước','/library-art/ky-nang.webp',GUIDES.map(guide=>guide.id))}${LIBRARY_TOPICS.map(topic=>group(`Đọc kỹ: ${topic}`,LIBRARY_LOOK[topic].art,LIBRARY.filter(article=>article.topic===topic).map(article=>article.id))).join('')}</div><div class="bar"><a class="go" href="/">Mở ứng dụng Tôi Tự Lập</a></div>`})};
}

/** Mọi trang nhẹ của Khám phá vào ngày `today`. Bài nào chưa có tên trong content/explore-links.ts thì dừng, để không ra link xấu. */
export function explorePages(today:string):ExplorePage[]{
 const items=[...EXPLORE_EDITORIAL.map(item=>editorialItem(item,today)),...EXPLORE_VIDEOS.map(videoItem),...EXPLORE_PODCASTS.map(podcastItem),...GUIDES.map(guideItem),...LIBRARY.map(articleItem)];
 for(const item of items)if(slugOf(item.id)===item.id&&!LIBRARY.some(article=>article.id===item.id))throw new Error(`Chưa có tên link cho ${item.id}: thêm một dòng vào content/explore-links.ts`);
 return [...items.map(pageOf),indexPage(items)];
}
/** Các ảnh hiện dưới link mà trang cần tới. */
export const coverNames=()=>[...EXPLORE_EDITORIAL,...EXPLORE_VIDEOS,...EXPLORE_PODCASTS].map(item=>slugOf(item.id)).concat([...new Set(GUIDES.map(guide=>guideLook(guide.category)))].map(tone=>'tung-buoc-'+tone),LIBRARY_TOPICS.map(topic=>'doc-ky-'+LIBRARY_LOOK[topic].tone));
export const sitemapXml=(pages:readonly ExplorePage[],today:string)=>`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/',...pages.map(page=>page.path)].map(path=>` <url><loc>${SITE}${path}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`;
export const robotsTxt=()=>`User-agent: *\nDisallow: /api/\nDisallow: /quan-tri/\nDisallow: /*?${OPEN_PARAM}=\n\nSitemap: ${SITE}/sitemap.xml\n`;
/** Tên link cũ của bài đã gỡ vẫn nằm trong LINKS; ở đây chỉ để đếm. */
export const linkCount=()=>Object.keys(LINKS).length;
