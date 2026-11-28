export type PaperCategory='identity'|'travel'|'health'|'education'|'work'|'housing'|'civil'|'other';
export type PaperItem={id:string;title:string;category:PaperCategory;format:'original'|'copy'|'digital'|'unknown';state:'have'|'prepare'|'lost';place:string;expiry:string;note:string;archived:boolean};
export type DossierStage='preparing'|'submitted'|'supplement'|'received';
export type DossierTracking={stage:DossierStage;followUp:string;recipient:string;note:string};
export type DossierRecord={checks:string[];applies:string[];saved:boolean;tracking?:DossierTracking};
export type Papers={version:1;updatedAt:number;items:PaperItem[];dossiers:Record<string,DossierRecord>};
