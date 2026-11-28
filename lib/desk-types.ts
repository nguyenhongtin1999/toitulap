import type {FocusGoal} from './focus-types';
export type DeskStatus='untried'|'tried'|'adjust'|'later'|'na';
export type DeskData={name:string;context:string;work:string;obstacle:string;chair:string;feet:string;device:string;keyboard:string;pointer:string;raised:string;support:string;phone:string;hazard:string;contact:string;action:string;issue:string;trial:string};
export type DeskPlace={id:string;title:string;place:string};
export type DeskProfile={id:string;data:DeskData;step:number;steps:{id:string;title:string;version:number;status:DeskStatus;note:string}[];goal:FocusGoal;places:DeskPlace[];placeDraft:DeskPlace;purchaseDraft:{item:string;quantity:string;need:'now'|'soon'|'later'};paperRefs:{id:string;kind:'paper'|'dossier'}[];finished:boolean;updatedAt:number};
export type DeskWorkspace={version:1;revision:number;updatedAt:number;selected:string|null;open:boolean;scrollTop:number;profiles:DeskProfile[]};
