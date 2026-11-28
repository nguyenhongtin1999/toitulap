export const EXPLORE_PREFERENCE_TOPICS=['Bữa ăn','Nhà cửa','Tiền bạc','Nếp sống','Ở ghép','Tâm trạng'];
const unique=(value,valid,max=500)=>Array.isArray(value)?[...new Set(value.filter(v=>typeof v==='string'&&valid(v)))].slice(0,max):[];
export function normalizeExplorePreferences(input={}) {
 const value=input&&typeof input==='object'?input:{};
 return {topics:unique(value.topics,v=>EXPLORE_PREFERENCE_TOPICS.includes(v),3),lessTopics:unique(value.lessTopics,v=>EXPLORE_PREFERENCE_TOPICS.includes(v),6),hidden:unique(value.hidden,v=>/^(editorial|video|podcast|post):[a-z0-9-]{1,80}$/.test(v))};
}
export function vietnamDay(at=Date.now()) {return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(at));}
export function curateExplore(items,preferences,day=vietnamDay()) {
 const p=normalizeExplorePreferences(preferences),seed=[...day].reduce((n,c)=>n+c.charCodeAt(0),0),size=items.length||1;
 return items.map((item,i)=>({item,rank:(p.topics.includes(item.topic)?100:0)-(p.lessTopics.includes(item.topic)?200:0)-(item.topic==='Tâm trạng'?15:0),order:(i+seed)%size})).filter(({item})=>!p.hidden.includes(item.id)).sort((a,b)=>b.rank-a.rank||a.order-b.order).map(({item})=>item);
}
export function estimateExploreRead(item) {const words=[item.intro,...item.steps].join(' ').split(/\s+/).length;return `~${Math.max(20,Math.ceil(words/3/10)*10)} giây đọc`;}
export function mediaDuration(seconds) {if(!Number.isFinite(seconds)||seconds<=0)return '';const total=Math.ceil(seconds),minutes=Math.floor(total/60);return `${minutes}:${String(total%60).padStart(2,'0')}`;}
