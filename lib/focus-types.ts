import type {HubLink} from './task-hub';
export type FocusSound='Không âm thanh'|'Mưa nhẹ'|'Quán nhỏ';
export type FocusSource={id:string;title:string;app:string;link:HubLink;taskId?:string};
export type FocusGoal={objective:string;source:FocusSource|null;mode:'focus'|'external'|'untimed';minutes:string;sound:FocusSound};
export type FocusSession={id:string;objective:string;source:FocusSource|null;mode:FocusGoal['mode'];state:'ready'|'running'|'paused'|'expired'|'ended'|'review';duration:number;remaining:number;deadline:number|null;startedAt:number|null;createdAt:number;updatedAt:number};
export type FocusRecord={version:1;revision:number;updatedAt:number;sound:FocusSound;draft:FocusGoal|null;session:FocusSession|null;ops:string[]};
export type FocusChoice={source:FocusSource;available:boolean;status:string};
