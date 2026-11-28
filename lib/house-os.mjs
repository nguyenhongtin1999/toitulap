import {HOME_APP_NAME} from './app-names.mjs';
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const text=(x,max)=>typeof x==='string'&&x.length<=max;
const ids=(x,max)=>Array.isArray(x)&&x.length<=max&&new Set(x).size===x.length&&x.every(s=>text(s,80)&&/^[a-z][a-z0-9-]*$/.test(s));
export const HOUSE_SPACE_IDS=['bedroom','desk','porch','living','kitchen','entry','bath','balcony'];
export function emptyHouseOS(){return {version:1,room:'bedroom',palette:'blue',pins:[],checks:{},essentials:{},objects:[],project:{name:'',note:'',budget:'',items:[]}};}
export function validHouseOS(v){
 return object(v)&&v.version===1&&HOUSE_SPACE_IDS.includes(v.room)&&['blue','clay','green','mono','sun','berry'].includes(v.palette)&&ids(v.pins,24)&&ids(v.objects,24)&&object(v.checks)&&Object.keys(v.checks).length<=48&&Object.entries(v.checks).every(([key,values])=>text(key,80)&&/^[a-z][a-z0-9-]*$/.test(key)&&Array.isArray(values)&&values.length<=10&&new Set(values).size===values.length&&values.every(s=>text(s,300)))&&object(v.essentials)&&Object.keys(v.essentials).length<=40&&Object.entries(v.essentials).every(([key,status])=>text(key,80)&&/^[a-z][a-z0-9-]*$/.test(key)&&['have','need','later'].includes(status))&&object(v.project)&&text(v.project.name,80)&&text(v.project.note,1500)&&text(v.project.budget,18)&&Array.isArray(v.project.items)&&v.project.items.length<=30&&new Set(v.project.items.map(i=>i?.id)).size===v.project.items.length&&v.project.items.every(i=>object(i)&&text(i.id,120)&&i.id.trim()&&text(i.name,80)&&i.name.trim()&&Number.isInteger(i.quantity)&&i.quantity>=1&&i.quantity<=99&&text(i.price,18)&&typeof i.owned==='boolean')&&JSON.stringify(v).length<=50000;
}
export function foldHouse(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim();}
export function searchHouse(query,looks,guides,apps){
 const tokens=foldHouse(query).split(/\s+/).filter(Boolean);
 const rows=[...looks.map(l=>({kind:'decor',id:l.id,title:l.title,note:l.note,body:l.room+' '+l.style+' '+l.steps.join(' ')})),...guides.map(g=>({kind:'guide',id:g.id,title:g.title,note:g.editorialHint||g.note,body:g.category+' '+g.steps.join(' ')+(g.editorialTerms?' '+g.note+' '+g.editorialTerms.join(' '):'')})),...apps.map(a=>({kind:'app',id:a.id,title:a.title,note:a.note,body:''}))];
 return rows.filter(r=>tokens.every(t=>foldHouse(r.title+' '+r.note+' '+r.body).includes(t)));
}
export function houseAmount(raw){
 const s=String(raw??'').trim();
 if(!s)return null;
 if(!/^(?:\d{1,12}|\d{1,3}([., ])\d{3}(?:\1\d{3}){0,2})$/.test(s))return NaN;
 const n=Number(s.replace(/[., ]/g,''));
 return Number.isSafeInteger(n)&&n>=0&&n<=999999999999?n:NaN;
}
export function houseCosts(project){
 const budget=houseAmount(project.budget),active=project.items.filter(i=>!i.owned);
 let subtotal=0,unknown=0,invalid=0;
 for(const i of active){if(!Number.isInteger(i.quantity)||i.quantity<1||i.quantity>99){invalid++;continue;}const p=houseAmount(i.price);if(p===null){unknown++;continue;}if(!Number.isFinite(p)){invalid++;continue;}subtotal+=p*i.quantity;}
 if(!Number.isSafeInteger(subtotal))invalid++;
 return {subtotal:invalid?null:subtotal,unknown,invalid,owned:project.items.length-active.length,budget,budgetInvalid:Number.isNaN(budget),remaining:!invalid&&unknown===0&&budget!==null&&Number.isFinite(budget)?budget-subtotal:null};
}
export function addHouseObjects(items,chosen,catalog){
 const current=items.map(i=>({...i})),known=new Set(current.map(i=>i.id));
 const candidates=catalog.filter(o=>chosen.includes(o.id)&&!known.has('object-'+o.id));
 if(current.length+candidates.length>30)return {ok:false,items:current};
 return {ok:true,items:[...current,...candidates.map(o=>({id:'object-'+o.id,name:o.name,quantity:1,price:'',owned:false}))]};
}
export function houseExport(os,looks,essentials,objects,plans,spaces){
 const room=spaces.find(s=>s.id===os.room)?.title||os.room;
 const status={have:'Đã có',need:'Cần chuẩn bị',later:'Để sau'};
 const rows=['TÔI TỰ LẬP · '+HOME_APP_NAME.toLocaleUpperCase('vi-VN'),os.project.name.trim()||'Bản decor của mình','Góc tham khảo: '+room,'Ghi chú: '+(os.project.note.trim()||'Chưa ghi'),'Ảnh là cảm hứng; tự đo, kiểm tra điều kiện nơi ở trước khi áp dụng.'];
 const pinned=looks.filter(l=>os.pins.includes(l.id));if(pinned.length)rows.push('DECOR ĐÃ GHIM\n'+pinned.map(l=>'- '+l.title+' · '+l.room+'\n  '+l.steps.join('\n  ')).join('\n'));
 const chosen=objects.filter(o=>os.objects.includes(o.id));if(chosen.length)rows.push('ĐỒ TRANG TRÍ ĐÃ CHỌN\n'+chosen.map(o=>'- '+o.name).join('\n'));
 const inventory=essentials.filter(e=>os.essentials[e.id]);if(inventory.length)rows.push('ĐỒ THIẾT YẾU · BẠN TỰ GHI\n'+inventory.map(e=>'- '+e.name+': '+status[os.essentials[e.id]]).join('\n'));
 for(const p of plans){const checked=p.steps.filter(s=>(os.checks[p.id]||[]).includes(s));if(checked.length)rows.push('ĐÃ TỰ ĐÁNH DẤU · '+p.title+'\n'+checked.map(s=>'- '+s).join('\n'));}
 if(os.project.items.length){rows.push('DỰ TÍNH DECOR · GIÁ BẠN NHẬP\n'+os.project.items.map(i=>'- '+i.name+' × '+i.quantity+': '+(i.owned?'Đã có, không tính mua mới':i.price.trim()||'Chưa biết giá')+(i.owned?'':' đ / món')).join('\n'));const c=houseCosts(os.project);rows.push(c.invalid?'Chưa tính: có giá hoặc số lượng không hợp lệ.':'Tổng phần đã biết: '+c.subtotal.toLocaleString('vi-VN')+' đ · '+c.unknown+' món chưa biết giá.');}
 if(os.project.budget.trim())rows.push('Mức dự tính tự đặt: '+os.project.budget+' đ');
 return rows.join('\n\n');
}
