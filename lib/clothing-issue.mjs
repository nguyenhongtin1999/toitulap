// Số tuần này của Lookbook: tuần nào ra số nào, và một bộ trong tủ hợp với chủ đề của tuần.
// Lịch tính ngay trên máy từ ngày và vùng đang ở, nên không cần mạng và không ghi gì thêm: cùng một tuần, cùng một vùng thì ai cũng thấy cùng một số.
import {CLOTHING_ISSUES,clothingIssue} from '../content/clothing-issues.ts';
import {feltSky,suggestOutfits,wearsStyle} from './clothing-match.mjs';
import {tetSeason} from './clothing-tet.mjs';

/** @typedef {import('../content/clothing-issues').ClothingIssue} Issue */
/** @typedef {import('../content/clothing-issues').IssueRegion} Region */

const DAY=86400000,at=day=>Date.parse(day+'T00:00:00Z'),plus=(day,count)=>new Date(at(day)+count*DAY).toISOString().slice(0,10);
/** Thứ Hai của tuần có ngày này. @param {string} day */
export const issueMonday=day=>plus(day,-((new Date(at(day)).getUTCDay()+6)%7));
/** Tuần ra số đầu tiên. */
const FIRST='2026-12-21';
/** @type {Record<string,Region>} */
const REGIONS={'ha-noi':'bac',hue:'trung','da-nang':'trung','ho-chi-minh':'nam','can-tho':'nam','da-lat':'cao'};
/** @param {string} [city] @returns {Region} */
export const issueRegion=city=>REGIONS[city||'']||'nam';

/** Mùng Một của từng năm dương lịch, tính một lần rồi nhớ. @type {Map<number,number>} */
const NEW_YEARS=new Map(),newYear=year=>{if(!NEW_YEARS.has(year))NEW_YEARS.set(year,at(tetSeason(year+'-01-15').first));return /** @type {number} */(NEW_YEARS.get(year));};
/** Cách mùng Một gần nhất bao nhiêu ngày: âm là chưa tới, dương là đã qua. @param {string} day */
function fromTet(day){const year=Number(day.slice(0,4)),gaps=[year,year+1].map(value=>Math.round((at(day)-newYear(value))/DAY));return gaps.sort((a,b)=>Math.abs(a)-Math.abs(b))[0];}
/** Lịch đã xếp của từng vùng; tuần sau xếp nối tiếp vào, không tính lại từ đầu. @type {Record<string,{last:Map<string,number>,run:{monday:string,id:string}[]}>} */
const RUNS={};
/** Một số có hợp với ngày này ở vùng này không. Số quanh năm thì lúc nào cũng hợp. @param {Issue} issue @param {string} day @param {Region} region */
export function issueFits(issue,day,region){
 if(issue.tet){const gap=fromTet(day);return gap>=issue.tet[0]&&gap<=issue.tet[1];}
 if(!issue.season)return true;const range=issue.season[region];if(!range)return false;
 const now=day.slice(5),[from,to]=range;return from<=to?now>=from&&now<=to:now>=from||now<=to;
}
/**
 * Số của từng tuần, từ tuần đầu tiên tới tuần có ngày này cộng thêm `ahead` tuần. Số đúng mùa đứng trước, số lâu nhất chưa ra đứng trước;
 * số của Tết chắc chắn ra trong khoảng của nó, số mới viết ra đúng tuần đã hẹn (`debut`), và không số nào quay lại khi chưa đủ bốn tuần.
 * @param {string} day @param {Region} region @param {number} [ahead] @returns {{monday:string,id:string}[]}
 */
export function issueRun(day,region,ahead=0){
 const count=Math.max(0,Math.round((at(issueMonday(day))-at(FIRST))/(7*DAY)))+ahead,{last,run}=RUNS[region]||(RUNS[region]={last:new Map(),run:[]});
 for(let week=run.length;week<=count;week++){
  // Tuần thuộc mùa nào thì xét theo thứ Năm, ngày giữa tuần.
  const monday=plus(FIRST,week*7),middle=plus(monday,3),ready=CLOTHING_ISSUES.filter(issue=>issueFits(issue,middle,region)&&week-(last.get(issue.id)??-99)>3&&(!issue.debut||issue.debut<=monday));
  const worth=issue=>Math.min(30,week-(last.get(issue.id)??-30))+(issue.tet&&week-(last.get(issue.id)??-99)>12?60:0)+(issue.season?9:0),best=week?ready.find(issue=>issue.debut===monday)||ready.reduce((top,issue)=>worth(issue)>worth(top)?issue:top):CLOTHING_ISSUES[0];
  last.set(best.id,week);run.push({monday,id:best.id});
 }
 return run.slice(0,count+1);
}
/**
 * Số của tuần này, của tuần sau, và vài số vừa qua để đọc lại (mỗi số một lần, số mới nhất đứng trước).
 * @param {string} day @param {string} [city]
 */
export function issueWeek(day,city){
 const region=issueRegion(city),run=issueRun(day,region,1),next=run.at(-1),now=run.at(-2)||next,issue=id=>/** @type {Issue} */(clothingIssue(id));
 const past=[...new Set(run.slice(0,-2).reverse().map(row=>row.id))].filter(id=>id!==now.id&&id!==next.id).slice(0,6).map(issue);
 return {region,monday:now.monday,sunday:plus(now.monday,6),now:issue(now.id),next:issue(next.id),past};
}

const on=(parts,slot)=>parts.find(part=>part.piece.slot===slot),pale=part=>part.tone.light>.86&&part.tone.chroma<.035,dark=part=>part.tone.light<.62,stark=part=>part.tone.chroma<.045&&(part.tone.light>.86||part.tone.light<.45);
const red=part=>{const {chroma,hue}=part.tone;return chroma>=.075&&(hue>=335||hue<=45);},flat=part=>!part.type&&part.dress<=1.5||['sport','sandal'].includes(part.type);
/**
 * Chủ đề của từng số đọc thành điều kiện cho một bộ trong tủ: buổi nào, trời nào, và món nào phải có mặt.
 * `near` là điều kiện dễ hơn, dùng khi tủ chưa có đúng món.
 * @typedef {{pair?:(top:any,bottom:any)=>boolean,test:(parts:any[])=>boolean}} Rule
 * @type {Record<string,{occasion:string,sky:import('./clothing-match.mjs').Sky,rule?:Rule,near?:Rule}>}
 */
const THEMES={
 'so-mi-trang':{occasion:'Đi làm',sky:{t:null},rule:{pair:top=>top.type==='shirt'&&pale(top),test:()=>true},near:{pair:top=>top.type==='shirt'||pale(top),test:()=>true}},
 jean:{occasion:'Đi chơi',sky:{t:null},rule:{pair:(top,bottom)=>bottom?.type==='denim',test:()=>true}},
 'den-trang':{occasion:'Đi chơi',sky:{t:null},rule:{test:parts=>parts.every(stark)&&Math.max(...parts.map(part=>part.tone.light))-Math.min(...parts.map(part=>part.tone.light))>.4},near:{pair:top=>stark(top),test:parts=>!on(parts,'layer')}},
 'di-lam':{occasion:'Đi làm',sky:{t:null}},
 douyin:{occasion:'Đi chơi',sky:{t:null},rule:{test:parts=>wearsStyle('Douyin',parts)},near:{test:parts=>parts.filter(part=>part.piece.slot!=='bag'&&part.tags.has('Douyin')).length>=2}},
 concert:{occasion:'Đi chơi',sky:{t:null},rule:{test:parts=>{const shoes=on(parts,'shoes');return (flat(shoes)&&shoes.type!=='sandal'||shoes.type==='boot')&&!['dress','aodai'].includes(on(parts,'top').type);}}},
 'se-lanh':{occasion:'Đi chơi',sky:{t:19},rule:{test:parts=>!!on(parts,'layer')}},
 'tiec-cuoi-nam':{occasion:'Dự tiệc',sky:{t:null}},
 tet:{occasion:'Hẹn gặp',sky:{t:null},rule:{test:parts=>on(parts,'top').type==='aodai'||parts.filter(red).length===1}},
 'du-xuan':{occasion:'Đi chơi',sky:{t:null},rule:{test:parts=>flat(on(parts,'shoes'))&&on(parts,'shoes').type!=='sandal'}},
 'mua-phun':{occasion:'Đi chơi',sky:{t:20,rain:true},rule:{pair:(top,bottom)=>!!bottom&&dark(bottom),test:parts=>dark(on(parts,'shoes'))}},
 'nang-nong':{occasion:'Đi chơi',sky:{t:34},rule:{pair:top=>top.tone.light>.72,test:parts=>!on(parts,'layer')}},
 'di-bien':{occasion:'Đi chơi',sky:{t:32},rule:{test:parts=>!on(parts,'layer')&&(on(parts,'shoes').type==='sandal'||on(parts,'bottom')?.type==='shorts')}},
 'mua-rao':{occasion:'Đi chơi',sky:{t:30,rain:true},rule:{test:parts=>on(parts,'shoes').type==='sandal'||on(parts,'bottom')?.type==='shorts'}}
};
export const issueTheme=id=>THEMES[id]||{occasion:'Đi chơi',sky:feltSky('')};
/**
 * Một bộ từ tủ đúng chủ đề của số. Tủ chưa có món hợp thì vẫn đưa bộ gần nhất và nói rõ (`miss`); tủ chưa thành bộ nào thì trả về rỗng.
 * @param {{issue:Issue}&Omit<Parameters<typeof suggestOutfits>[0],'occasion'|'sky'|'rule'|'limit'|'sample'>} input
 */
export function issueOutfit({issue,...input}){
 const {occasion,sky,rule,near}=issueTheme(issue.id),pick=test=>suggestOutfits({...input,occasion,sky,limit:1,rule:test||null})[0]||null,right=pick(rule),close=right?.exact?null:near&&pick(near);
 const best=right?.exact?right:close?.exact?close:pick(null)||right;
 return best?{selection:best.selection,title:best.title,reasons:best.reasons,occasion,miss:!right?.exact}:null;
}
/**
 * Một lượt quẹt chọn gu: mười hai bộ mỗi ngày, hôm sau là mười hai bộ khác; `turn` là lượt lấy thêm trong ngày.
 * Danh sách xếp theo từng gu nên lượt bước cách quãng để hôm nào cũng có nhiều gu; đi hết vòng vẫn đủ mọi bộ.
 * Bộ có người mặc thật đứng đầu lượt vì dễ hình dung nhất.
 * @template {{id:string}} T
 * @param {T[]} looks @param {string} day @param {{turn?:number,size?:number,lead?:string[]}} [options] @returns {T[]}
 */
export function dealLooks(looks,day,{turn=0,size=12,lead=[]}={}){
 if(looks.length<=size)return looks;
 const share=(a,b)=>b?share(b,a%b):a,step=[37,41,31,29,23,19,17,13,11,7,1].find(value=>value===1||value<looks.length&&share(looks.length,value)===1)||1;
 const from=(Math.round((at(day)-at(FIRST))/DAY)+turn)*size,hand=Array.from({length:size},(_,index)=>looks[((((from+index)*step)%looks.length)+looks.length)%looks.length]);
 return [...hand.filter(look=>lead.includes(look.id)),...hand.filter(look=>!lead.includes(look.id))];
}
