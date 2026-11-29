import type {HealthGuide,HealthTool} from './health-catalog';

/** One coherent art family across home cards, tool covers, search and dialogs. */
export const HEALTH_TOOL_ILLUSTRATIONS:Record<HealthTool,string>={
 daily:'/health-art/daily-studio-v5.webp',
 records:'/health-art/privacy-studio-v5.webp',
 visit:'/health-art/visit-studio-v5.webp',
 online:'/health-art/online-studio-v5.webp',
 insurance:'/health-art/insurance-studio-v5.webp',
 medicine:'/health-art/medicine-studio-v5.webp',
 prevent:'/health-art/prevent-studio-v5.webp',
 emergency:'/health-art/emergency-studio-v5.webp',
 learn:'/health-art/learn-studio-v5.webp',
};

const GUIDE_ILLUSTRATIONS:Record<string,string>={
 sleep:'/health-art/quiet-night-v1.webp',
 move:'/health-art/move-studio-v5.webp',
 food:'/health-art/food-studio-v5.webp',
 dengue:'/health-art/dengue-studio-v5.webp',
 vaccine:'/health-art/vaccine-studio-v5.webp',
 privacy:'/health-art/privacy-studio-v5.webp',
 family:'/health-art/family-studio-v5.webp',
};

export function healthGuideIllustration(guide:Pick<HealthGuide,'id'|'tool'>){
 return GUIDE_ILLUSTRATIONS[guide.id]??HEALTH_TOOL_ILLUSTRATIONS[guide.tool];
}
