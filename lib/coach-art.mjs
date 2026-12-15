/** 3D art for Cò Vàng start tiles and the support-mode pill. Purely decorative
 * (always rendered with alt=""); anything without art falls back to the line icon. */
const ICON_ART = {
 sun:'/wallet-art/compare-v2.webp',lightbulb:'/wallet-art/compare-v2.webp',compass:'/wallet-art/compare-v2.webp',search:'/wallet-art/compare-v2.webp',
 meal:'/fix-art/t-lunchbox.webp',basket:'/fix-art/t-groceries.webp',
 wallet:'/fix-art/t-shared-bill.webp',receipt:'/fix-art/t-shared-bill.webp',
 message:'/writing-art/messages-v1.webp',
 smile:'/fix-art/t-headphones.webp',music:'/fix-art/t-headphones.webp',
 list:'/fix-art/t-goals.webp',check:'/fix-art/t-notepad.webp',
 calendar:'/fix-art/t-calendar.webp',bell:'/fix-art/t-alarm.webp',timer:'/fix-art/t-alarm.webp',
 backpack:'/fix-art/t-backpack.webp',file:'/fix-art/t-documents.webp',house:'/fix-art/t-key.webp',
 shield:'/fix-art/t-safety.webp',users:'/fix-art/t-friends.webp',shirt:'/fix-art/t-shirt.webp',
 history:'/reflect-art/memory-v1.webp',
};
const MODE_ART = {
 help:'/fix-art/t-key.webp',choose:'/wallet-art/compare-v2.webp',prepare:'/fix-art/t-backpack.webp',write:'/writing-art/messages-v1.webp',
 split:'/fix-art/t-planner.webp',check:'/fix-art/t-notepad.webp',review:'/reflect-art/memory-v1.webp',incident:'/fix-art/t-safety.webp',
};

/** @param {string|undefined} icon */
export const coachIconArt = icon => ICON_ART[icon||''] || null;
/** @param {string|undefined} mode */
export const coachModeArt = mode => MODE_ART[mode||''] || null;
export const COACH_ART_FILES = [...new Set([...Object.values(ICON_ART),...Object.values(MODE_ART)])];
