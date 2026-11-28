export type RhythmPhase='overnight'|'early'|'morning'|'noon'|'afternoon'|'homeward'|'evening'|'winddown'|'nightshift'|'dayrest';
export type RhythmSettings={mode:'general'|'student'|'worker'|'flexible'|'night';wakeAt:string;startAt:string;endAt:string;sleepAt:string;commuteMinutes:number;days:number[];questions:boolean};
export type RhythmAnswer={day:string;question:string;answer:string;at:number;food?:string;origin?:'review'};
export type DayRhythm={version:1;settings:RhythmSettings;answers:RhythmAnswer[]};
export type RhythmContext={day:string;time:string;minute:number;phase:RhythmPhase;clockPhase:RhythmPhase;label:string;range:string;quiet:boolean;personal:boolean;intent:string|null};
export type RhythmCountdown={key:string;title:string;target:number;start:number;time:string;departure:string|null;remaining:number;prepareRemaining:number;source:string;action:{id:string;kind:string;appId:string;recordId?:string;title:string;label:string;reason:string;source:string}};
