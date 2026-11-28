export type ActivityGroup='pantry'|'shopping'|'packing'|'home'|'finance'|'diary';
export type ActivityKind='meal-eaten'|'water'|'bought'|'packed'|'pack-ready'|'home-step'|'home-done'|'paid'|'reminder-seen';
export type ActivityEvent={id:string;kind:ActivityKind;ref:string;day:string;at:number};
export type ActivityLog={version:1;events:ActivityEvent[]};
export type ActivityPart='overnight'|'morning'|'noon'|'afternoon'|'evening'|'day';
export type DayActivityRow={id:string;day:string;title:string;detail:string;category:string;origin:'app'|'confirmed';part:ActivityPart;at:number|null;app:string;kind:string;recordId?:string;question?:string;eventId?:string;group?:ActivityGroup};
