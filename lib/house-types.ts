export type HouseView='home'|'decor'|'clean'|'essentials'|'organize'|'objects'|'chores'|'homebook'|'fix'|'guides';
export type HouseSpace='bedroom'|'desk'|'porch'|'living'|'kitchen'|'entry'|'bath'|'balcony';
export type HouseItemStatus='have'|'need'|'later';
export type HouseCostItem={id:string;name:string;quantity:number;price:string;owned:boolean};
export type HouseOSState={version:1;room:HouseSpace;palette:string;pins:string[];checks:Record<string,string[]>;essentials:Record<string,HouseItemStatus>;objects:string[];project:{name:string;note:string;budget:string;items:HouseCostItem[]}};

export type CleaningStep={id:string;title:string};
export type CleaningProfile={id:string;kind:'ready'|'concentrate';name:string;bottle:string;purpose:string;notes:string;unit:'ml'|'cap';product:string;capMl:string;basis:''|'water'|'final';base:string;baseUnit:'ml'|'l';updatedAt:number};
export type CleaningCloths={clean:number|null;used:number|null;updatedAt:number};
export type CleaningGuide={issue:'crumbs'|'residue'|'crevice'|'soft'|'stubborn'|'hazard';tool:'unknown'|'bucket'|'spray'|'vacuum'|'cloth';sourceName:string;sourceUrl:string;reviewed:boolean;checks:string[]};
export type CleaningPointCare={maker:'unknown'|'apple'|'samsung'|'other';model:string;sourceName:string;sourceUrl:string;reviewed:boolean;checks:number[]};
export type CleaningInputDraft={version:1;runId:string;runRevision:number;updatedAt:number;context:{region:string;material:CleaningRun['material'];method:CleaningRun['method'];careConfirmed:boolean}|null;day:string;clock:string;modal:'none'|'labels'|'cloths'|'shopping'|'timer'|'guide'|'point'|'note';payload:string};
export type CleaningHistory={id:string;at:number;reason:string;region:string;material:CleaningRun['material'];method:CleaningRun['method'];careConfirmed:boolean;step:number;steps:CleaningStep[];checks:string[];note:string;labelSnapshot:CleaningProfile|null;timer:CleaningRun['timer'];guide?:CleaningGuide;pointCare?:Record<string,CleaningPointCare>};
export type CleaningRun={id:string;planId:string;planVersion:1;kind:'table'|'floor';region:string;material:'unknown'|'tile'|'wood'|'other';method:'unknown'|'dry'|'label';careConfirmed:boolean;steps:CleaningStep[];checks:string[];step:number;stage:'doing'|'waiting'|'done';towel:'ready'|'changed'|'none';points?:string[];guide?:CleaningGuide;pointCare?:Record<string,CleaningPointCare>;note?:string;history?:CleaningHistory[];timer:{purpose:'label'|'dry';minutes:number;deadline:number;confirmed:boolean}|null;labelSnapshot?:CleaningProfile|null;showInTasks:boolean;workDay:string;workTime?:string;reminderId?:string;revision:number;createdAt:number;updatedAt:number;completedAt:number|null};
export type CleaningState={version:1;revision:number;runs:CleaningRun[];operations:string[];profiles?:CleaningProfile[];cloths?:CleaningCloths|null;inputDraft?:CleaningInputDraft|null};
export type CleaningLaundryContext={runId:string;region:string};
