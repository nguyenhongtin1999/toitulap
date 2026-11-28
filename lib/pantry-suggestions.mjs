import {foldText} from './everyday-math.mjs';
export const MEAL_IDEAS=[
 {title:'Cơm cùng trứng và rau',ingredients:['cơm','trứng','rau'],equipment:'Bếp / nồi'},
 {title:'Mì với rau và đậu hũ',ingredients:['mì','rau','đậu hũ'],equipment:'Bếp / nồi'},
 {title:'Bánh mì cùng trứng',ingredients:['bánh mì','trứng'],equipment:'Bếp / chảo'},
 {title:'Yến mạch cùng chuối',ingredients:['yến mạch','chuối'],equipment:'Theo hướng dẫn chế biến trên bao bì'},
 {title:'Cơm cùng đậu hũ và rau',ingredients:['cơm','đậu hũ','rau'],equipment:'Bếp / nồi'},
 {title:'Khoai cùng trứng',ingredients:['khoai','trứng'],equipment:'Bếp / nồi'},
];
export function mealSuggestions(pantry,today,yesterday){
 const present=pantry.items.filter(i=>!i.used);
 const matches=(item,ingredient)=>{const title=foldText(item.title);return (' '+title+' ').includes(' '+foldText(ingredient)+' ')&&(ingredient!=='mì'||!title.includes('banh mi'));};
 const avoid=pantry.avoid.split(/[,;\n]/).map(s=>foldText(s.trim())).filter(Boolean);
 const recent=new Set(pantry.meals.filter(m=>m.day===yesterday&&m.status==='eaten').map(m=>foldText(m.title)));
 return MEAL_IDEAS.filter(m=>!avoid.some(a=>foldText(m.title+' '+m.ingredients.join(' ')).includes(a))).map(m=>({
  ...m,
  missing:m.ingredients.filter(ingredient=>!present.some(item=>matches(item,ingredient))),
  needsCheck:m.ingredients.filter(ingredient=>present.some(item=>matches(item,ingredient)&&item.expiry&&item.expiry<=today)),
  recentlyEaten:recent.has(foldText(m.title)),
 })).filter(m=>m.missing.length<m.ingredients.length).sort((a,b)=>(pantry.repeat?0:Number(a.recentlyEaten)-Number(b.recentlyEaten))||a.missing.length-b.missing.length).slice(0,3);
}
