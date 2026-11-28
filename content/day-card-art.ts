/** Decorative artwork only. No user state, progress or inferred recommendations. */
export const DAY_CARD_ART = {
 keys: {src:'/today-art/keys-v1.webp'},
 meal: {src:'/today-art/meal-v1.webp'},
 work: {position:'50% 0%'},
 pack: {position:'100% 0%'},
 rest: {position:'0% 50%'},
 home: {position:'50% 50%'},
 words: {position:'100% 50%'},
 money: {position:'0% 100%'},
 papers: {position:'50% 100%'},
 event: {position:'100% 100%'},
 planner: {src:'/task-template-art/planner-v1.webp'},
 phone: {src:'/task-template-art/phone-v1.webp'},
} as const;
export type DayStickerKind=keyof typeof DAY_CARD_ART;
export const DAY_STICKER_ATLAS='/checklist-art/sticker-atlas-v1.webp';
