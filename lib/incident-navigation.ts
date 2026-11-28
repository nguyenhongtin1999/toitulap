import {backAppNavigation,openAppNavigation,type AppNavigation,type AppRoute} from './app-navigation.ts';
import type {IncidentTab} from './incident-types';

export type IncidentScreen={kind:'list'}|{kind:'detail';id:string;tab:IncidentTab};
export function readIncidentScreen(view?:string):IncidentScreen{
 const match=/^incident\/([a-z][a-z-]*)\/(guide|ticket)$/.exec(view||'');
 return match?{kind:'detail',id:match[1],tab:match[2] as IncidentTab}:{kind:'list'};
}
export function incidentDetailView(id:string,tab:IncidentTab='guide'){
 if(!/^[a-z][a-z-]*$/.test(id))throw new Error('Unknown incident route');
 return `incident/${id}/${tab}`;
}

/** A detail always has its catalogue below it. Tabs replace the detail, without adding Back steps. */
export function openIncidentScreen<AppId extends string>(state:AppNavigation<AppId>,source:AppRoute<AppId>,app:AppId,id:string,tab:IncidentTab='guide'):AppNavigation<AppId>{
 const view=incidentDetailView(id,tab);
 if(state.current.app===app&&readIncidentScreen(state.current.view).kind==='detail'){
  return state.current.view===view?state:{...state,current:{...state.current,view,scrollTop:0}};
 }
 const base=state.current.app===app?state:openAppNavigation(state,source,{app,homePage:source.homePage,view:'home',entryView:'home',scrollTop:0});
 const list=state.current.app===app&&source.app===app?{...source,view:'home',entryView:base.current.entryView}:base.current;
 return {...base,current:{...base.current,view,scrollTop:0},history:[...base.history,list].slice(-32)};
}

/** Reopening the app icon from a detail consumes its catalogue return instead of duplicating it. */
export function incidentCatalogueNavigation<AppId extends string>(state:AppNavigation<AppId>,app:AppId):AppNavigation<AppId>{
 if(state.current.app!==app||readIncidentScreen(state.current.view).kind==='list')return state;
 const previous=state.history.at(-1);
 return previous?.app===app&&readIncidentScreen(previous.view).kind==='list'?backAppNavigation(state):{...state,current:{...state.current,view:'home',scrollTop:0}};
}
