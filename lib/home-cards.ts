import {RECIPES} from '../content/meal-catalog';
import {MEAL_STARTER_PICKS} from '../content/meal-discovery';
import {INCIDENT_BY_ID} from '../content/incident-catalog';

export type HomeCardId='calendar'|'meal'|'departure'|'space'|'situations'|'tasks'|'pro'|'bill'|'gift'|'repair';
export type HomeSourceApp='pack'|'clothing'|'documents';
export const HOME_CARD_LAYOUT_VERSION='home-moments-v4';
export const ADDED_HOME_CARDS:HomeCardId[]=['tasks','pro','bill','gift','repair'];
export const DEFAULT_HOME_CARDS:HomeCardId[]=['calendar','meal','departure','space','situations',...ADDED_HOME_CARDS];
export const HOME_CARD_CATALOG=[
 {id:'calendar',title:'Lịch nhỏ đời sống',note:'Những mốc đời sống hay quên',tone:'blue'},
 {id:'meal',title:'Bữa này, ăn gì?',note:'Chọn món và mở ngay công thức trong Ăn uống',tone:'coral'},
 {id:'departure',title:'Trước khi ra ngoài',note:'Soạn đồ, chọn trang phục và xem giấy tờ',tone:'blue'},
 {id:'space',title:'Góc nhỏ, dễ chịu hơn',note:'Tham khảo decor hoặc bắt đầu dọn một vùng',tone:'mint'},
 {id:'situations',title:'Chuyện phát sinh?',note:'Mở đúng tình huống trong Trung tâm Sự Cố',tone:'violet'},
 {id:'tasks',title:'Việc về một nơi',note:'Tiếp tục công việc từ tất cả nguồn trong trang Việc',tone:'violet'},
 {id:'pro',title:'Tôi Tự Lập Pro',note:'Khám phá gói Pro và quyền lợi thành viên',tone:'ink'},
 {id:'bill',title:'Chia hoá đơn',note:'Chia theo khoản và người tham gia trong Ví',tone:'mint'},
 {id:'gift',title:'Chọn quà vừa ý',note:'Chọn hướng quà và lưu dự định vào Việc',tone:'pink'},
 {id:'repair',title:'Sổ sửa chữa',note:'Ghi tình trạng, báo giá và bước cần xử lý tiếp',tone:'coral'},
] as const;

/** Migrate the replaced deck once, then preserve the user's valid order and hidden cards. */
export function restoreHomeCards(raw:string|null,version:string|null):HomeCardId[]{
 if(version!==HOME_CARD_LAYOUT_VERSION&&version!=='home-moments-v3')return [...DEFAULT_HOME_CARDS];
 try{const parsed=JSON.parse(raw||'null');if(Array.isArray(parsed)){const ids=parsed.filter((id):id is HomeCardId=>DEFAULT_HOME_CARDS.includes(id));if(ids.length)return [...new Set(version==='home-moments-v3'?[...ids,...ADDED_HOME_CARDS]:ids)];}}catch{}
 return [...DEFAULT_HOME_CARDS];
}

/** Titles, times and links come from the same recipe records used by Ăn uống. */
/** Bốn món trên thẻ "Bữa này, ăn gì?" (lưới 2×2). Ảnh lấy từ bộ Món khởi đầu, không có thì dùng ảnh công thức. */
export const HOME_MEAL_PICKS=['com-trung','dauhu','yenmach-sua-chua','goicuon'].flatMap(id=>{
 const recipe=RECIPES.find(row=>row.id===id),image=MEAL_STARTER_PICKS.find(row=>row.recipeId===id)?.image||(recipe as {image?:string}|undefined)?.image;
 return recipe&&image?[{id:recipe.id,title:recipe.title,minutes:recipe.minutes,image}]:[];
});
export const HOME_DEPARTURE_TOOLS:{id:HomeSourceApp;label:string}[]=[
 {id:'pack',label:'Soạn đồ'},{id:'clothing',label:'Mặc gì'},{id:'documents',label:'Giấy tờ'},
];
export const HOME_INCIDENT_PICKS=[
 {id:'key',label:'Quên chìa',image:'/incident-art/key-v1.webp'},
 {id:'vehicle',label:'Xe trục trặc',image:'/incident-art/vehicle-v1.webp'},
 {id:'lost-documents',label:'Mất giấy tờ',image:'/incident-art/lost-documents-v1.webp'},
 {id:'late',label:'Trễ lịch',image:'/incident-art/late-v1.webp'},
].flatMap(row=>INCIDENT_BY_ID[row.id]?[{...row,title:INCIDENT_BY_ID[row.id].title}]:[]);

export type HomeCardAction=
 |{kind:'tasks'}|{kind:'membership';plan:'Pro'}|{kind:'bill'}|{kind:'tool';tool:'gift'|'repair'}
 |{kind:'recipe';id:string}|{kind:'meal-library'}
 |{kind:'app';app:HomeSourceApp}
 |{kind:'house';view:'decor'|'clean'}
 |{kind:'incident';id:string}|{kind:'incident-library'};
