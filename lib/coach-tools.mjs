import {ASSISTANT_APPS,ASSISTANT_GROUPS} from './assistant-catalog.mjs';
import {foldText} from './everyday-math.mjs';

/** Search only the authored app catalog. Saved records and private text are not
 * indexed here; selecting a result still uses its canonical read-only action. */
export function coachToolGroups(query='',group='Tất cả'){
 const terms=foldText(query).replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(/\s+/).filter(Boolean);
 const apps=ASSISTANT_APPS.filter(app=>{
  if(app.id==='coach'||group!=='Tất cả'&&app.group!==group)return false;
  const text=foldText([app.title,app.note,...app.keywords].join(' '));
  return terms.every(term=>text.includes(term));
 });
 return ASSISTANT_GROUPS.map(name=>({name,apps:apps.filter(app=>app.group===name)})).filter(group=>group.apps.length);
}

/** Show only states that need explanation; ordinary tools keep a compact row.
 * A source opt-out never disables navigation to the user's own app. */
export function coachToolStatus(source){
 if(!source?.scope)return null;
 const states={
  disabled:{label:'Cò Vàng không đọc',icon:'shield'},
  conflict:{label:'Cần chọn bản lưu',icon:'database'},
  unavailable:{label:'Chưa có dữ liệu mới',icon:'history'},
  loading:{label:'Đang mở dữ liệu',icon:'database'},
 };
 return Object.hasOwn(states,source.state)?states[source.state]:null;
}
