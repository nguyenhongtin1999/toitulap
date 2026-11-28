export type WalletSourceRef={app:string;type:string;id:string;revision:number};
export type BudgetTone='mint'|'blue'|'peach'|'lavender'|'yellow'|'rose';
export type BudgetEnvelope={id:string;key:string;name:string;priority:number;plannedVnd:number|null;tone:BudgetTone;usedSnapshot?:{totalVnd:number;throughDay:string;entries:{id:string;amountVnd:number}[]}};
export type BudgetCycle={id:string;title:string;startDate:string;endDate:string;status:'active'|'closed';openingVnd:number|null;balanceSnapshotVnd:number|null;reconciledAt:number|null;reconciledStamp:string;revision:number;envelopes:BudgetEnvelope[];transfers:{id:string;at:number;destinationId:string;sources:{id:string;amountVnd:number}[]}[];createdAt:number;updatedAt:number;closedAt?:number;closedText?:string};
export type BudgetDraft={id:string;cycleId:string|null;step:number;title:string;startDate:string;endDate:string;sourceVnd:number|null;envelopes:BudgetEnvelope[];assignments:{lineId:string;envelopeId:string|null;amountVnd?:number|null}[];baseRevision:number;updatedAt:number};
export type WalletBudget={version:1;revision:number;activeId:string|null;cycles:BudgetCycle[];commands:string[];draft?:BudgetDraft;legacySnapshot?:string;documents?:WalletDocument[];notes?:WalletReview[]};
export type FundEntry={id:string;amount:string;day:string;kind?:'contribution'|'use';note?:string;operationId?:string;budget?:{cycleId:string;envelopeId:string|null}};
export type BudgetImportCandidate={sourceRef:WalletSourceRef;title:string;amountVnd:number|null;dueDate:string;envelopeKey:string;note:string};
export type BudgetEnvelopeSummary=BudgetEnvelope&{used:number;spent:number;contributed:number;entries:{id:string;amountVnd:number|null;day:string}[];unknown:number;needsReview:boolean;items:import('./everyday').MoneyLine[];committed:number;unknownItems:number;keep:number|null;floor:number;overspent:boolean;overcommitted:boolean};
export type BudgetCycleSummary={cycle:BudgetCycle;envelopes:BudgetEnvelopeSummary[];unassigned:import('./everyday').MoneyLine[];unassignedVnd:number;planned:number;keep:number;unknown:number;needsReview:boolean;reconciled:boolean;balance:number|null;difference:number|null;remaining:number|null;days:number|null;used:number};

export type WalletDocument={id:string;cycleId:string;title:string;text:string;createdAt:number};
export type WalletReview={id:string;cycleId:string;title:string;text:string;updatedAt:number};
