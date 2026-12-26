// Khám phá · Màu của từng túi cho những chỗ không dùng CSS của app: thẻ chia sẻ (lib/explore-card.ts) và trang đọc nhẹ (scripts/build-explore-pages.mjs).
// Đúng bằng bốn màu nền trang, chữ, màu túi, chữ trên túi của bản sáng trong app/explore-bags.css; tests/explore-share.test.mjs canh hai nơi luôn khớp nhau.
export type ToneColours={page:string;on:string;strong:string;ink:string};
const tone=(page:string,on:string,strong:string,ink:string):ToneColours=>({page,on,strong,ink});
export const CARD_TONES:Record<string,ToneColours>={
 meal:tone('#ffe0ba','#4a2000','#ff9a2b','#3b1800'),home:tone('#d0e1ff','#12316f','#2f6fe4','#ffffff'),money:tone('#c5f0da','#04371f','#23b777','#04301c'),share:tone('#e3f4bf','#2a4300','#a4d64f','#1f3300'),
 mood:tone('#f4d6ff','#4a0d6b','#e07bff','#3b0758'),rhythm:tone('#c1eff3','#003e46','#1fc4d0','#003238'),first:tone('#ffd5cf','#5a1009','#ff6f61','#430804'),
 work:tone('#dcdffb','#20265f','#2c3380','#ffe07a'),health:tone('#ffdae1','#5c0a20','#ff6c86','#4a0418'),tet:tone('#ffd9cf','#7a0d17','#c91d27','#fff3d6'),
};
/** Màu tím đậm của thẻ “mực”, cùng chữ trắng. */
export const NIGHT='#24124d';
export const toneColours=(name:string)=>CARD_TONES[name]||CARD_TONES.first;
