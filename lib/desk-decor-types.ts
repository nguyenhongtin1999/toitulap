export type DeskDecorDesign={style:string;palette:string;surface:string;lighting:string;layout:string;setting:string;accents:string[];conditions?:string[];owned?:string[];name:string;note:string};
export type DeskDecorState={version:1;draft:DeskDecorDesign;saved:DeskDecorDesign|null;savedAt:number;updatedAt:number};
export type DeskDecorAction={type:'patch';patch:Partial<DeskDecorDesign>}|{type:'preset';id:string}|{type:'save'}|{type:'restore'};
