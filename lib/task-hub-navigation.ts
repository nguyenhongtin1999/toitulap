import type {WardrobeTarget} from './wardrobe-types';
import type {HousingTarget} from './housing-types';
import type {HubLink} from './task-hub';
import type {HouseView} from './house-types';
import type {ClothingView} from '../content/clothing-catalog';
import {HUB_APP_IDS} from './task-hub';

export type HouseTaskTarget={kind:'plan'|'project'|'essentials'|'clean-run'|'desk-decor';id?:string;status?:'need'|'later'};
type AppLaunch={wardrobeScopeId?:string;wardrobeBoxId?:string;wardrobe?:WardrobeTarget;housing?:HousingTarget;paymentId?:string;meal?:{kind:'meal'|'portion';id:string};packingItemId?:string;reminderId?:string;laundryRunId?:string;laundryReceiptId?:string;petHub?:{petId:string;view?:string};paper?:{kind:'paper'|'dossier';id:string};movingView?:'rooms'|'plan'|'handover';roomId?:string;houseView?:HouseView;houseTask?:HouseTaskTarget;clothingView?:ClothingView};
export type HubDestination={kind:'checklist';id?:string;runId?:string}|{kind:'incident';id:string}|{kind:'guide';id:string}|{kind:'app';app:string;walletView?:string;mealView?:'plan';homeZone?:string;launch?:AppLaunch};

/** Resolve navigation only. Opening a task never edits its source record. */
export function resolveHubDestination(link:HubLink):HubDestination|null{
 if(!HUB_APP_IDS.includes(link.app))return null;
 if(link.app==='checklist')return {kind:'checklist',id:link.recordId,runId:link.runId};
 if(link.app==='incident'&&link.incidentId)return {kind:'incident',id:link.incidentId};
 if(link.app==='explore'&&link.kind==='guide'&&link.recordId)return {kind:'guide',id:link.recordId};
 let launch:AppLaunch|undefined;
 if(link.app==='money'&&link.kind==='cycle'&&link.recordId)launch={paymentId:'cycle:'+link.recordId};
 else if(link.app==='money'&&link.kind==='payment'&&link.recordId)launch={paymentId:link.recordId};
 else if(link.app==='meal'&&link.kind==='meal'&&link.recordId)launch={meal:{kind:'meal',id:link.recordId}};
 else if(link.app==='meal'&&link.kind==='portion'&&link.recordId)launch={meal:{kind:'portion',id:link.recordId}};
 else if(link.app==='pack'&&link.recordId)launch={packingItemId:link.recordId};
 else if(link.app==='calendar'&&link.recordId)launch={reminderId:link.recordId};
 else if(link.app==='laundry'&&link.kind==='laundry-run'&&link.recordId)launch={laundryRunId:link.recordId};
 else if(link.app==='laundry'&&link.recordId)launch={laundryReceiptId:link.recordId};
 else if(link.app==='pets'&&link.petId)launch={petHub:{petId:link.petId,view:link.view}};
 else if(link.app==='documents'&&link.recordId&&(link.kind==='paper'||link.kind==='dossier'))launch={paper:{kind:link.kind,id:link.recordId}};
 else if(link.app==='moving')launch={...(link.kind==='wardrobe-box'&&link.recordId?{wardrobeBoxId:link.recordId,...(link.wardrobeLocationId?{wardrobeScopeId:link.wardrobeLocationId}:{})}:{}),movingView:link.view==='rooms'||link.view==='handover'?link.view:'plan',...(link.kind==='room'&&link.recordId?{roomId:link.recordId}:{}),...(link.kind?.startsWith('housing-')&&link.recordId&&['visit','question','observation','session','lease','inventory','meter','commute'].includes(link.kind.slice(8))?{housing:{kind:link.kind.slice(8) as HousingTarget['kind'],id:link.recordId}}:{})};
 else if(link.app==='homecare'){
  const allowed:HouseView[]=['home','decor','clean','essentials','organize','objects','chores','fix','guides'];
  launch={houseView:allowed.includes(link.view as HouseView)?link.view as HouseView:'home'};
  if(link.kind==='desk-decor')launch.houseTask={kind:'desk-decor'};
  else if(link.kind==='clean-run'&&link.recordId)launch.houseTask={kind:'clean-run',id:link.recordId};
  else if(link.kind==='plan'&&link.recordId)launch.houseTask={kind:'plan',id:link.recordId};
  else if(link.kind==='project')launch.houseTask={kind:'project'};
  else if(link.kind==='essentials')launch.houseTask={kind:'essentials',status:link.status==='later'?'later':'need'};
 }else if(link.app==='clothing'){
  const allowed:ClothingView[]=['home','looks','mix','occasion','palette','capsule','care','prepare','guides','saved'];
  launch={clothingView:allowed.includes(link.view as ClothingView)?link.view as ClothingView:'home'};
  if(link.recordId&&['wardrobe-garment','wardrobe-organize','wardrobe-care'].includes(link.kind||''))launch.wardrobe={kind:link.kind==='wardrobe-organize'?'organize':link.kind==='wardrobe-care'?'care-session':'garment',id:link.recordId};
 }
 return {kind:'app',app:link.app,...(link.app==='money'?{walletView:link.view}:{}),...(link.app==='meal'?{mealView:'plan' as const}:{}),...(link.app==='homecare'&&link.kind==='zone'?{homeZone:link.recordId}:{}),...(launch?{launch}:{})};
}
