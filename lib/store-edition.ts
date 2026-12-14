// Bản phát hành theo cửa hàng. Bản Google Play đăng bằng tài khoản Cá nhân nên chỉ giữ tính năng
// thuộc nhóm "Sức khoẻ & thể chất" của Google (Nhịp sống, cân nặng, giấc ngủ, nước) và nút gọi cấp cứu.
// Các phần thuộc nhóm "Y tế" (thuốc, lịch khám, tiêm chủng, BHYT, triệu chứng, cẩm nang, hướng dẫn cấp cứu)
// bị ẩn. Bản web và iOS giữ nguyên ('full'). Lọc danh mục nằm ở lib/store-edition-apply.ts.
export type StoreEdition = 'full' | 'play';
let edition: StoreEdition = 'full';
export const storeEdition = () => edition;
export const isPlayEdition = () => edition === 'play';
export const setStoreEdition = (next: StoreEdition) => { edition = next === 'play' ? 'play' : 'full'; };

export const PLAY_HEALTH_TOOLS = ['daily', 'records'] as const;
export const PLAY_RECORD_TABS = ['water', 'sleep', 'metrics'] as const;
export const PLAY_METRIC_TYPES = ['weight'] as const;
export const PLAY_HEALTH_GUIDES = ['sleep', 'move', 'food'] as const;
export const PLAY_HIDDEN_FIXES = ['R09-04', 'R11-03'] as const;
export const PLAY_HIDDEN_ARTICLES = ['the-khan-cap', 'uong-thuoc-dung-buoi', 'lich-kham-dinh-ky'] as const;
// Cẩm nang guides about symptoms, medicines and first aid belong to Google's "Y tế" group, so the Play edition leaves them out.
export const PLAY_HIDDEN_EXPLORE_GUIDES = ['cnt_health_sick_alone_v1', 'cnt_health_first_aid_kit_v1'] as const;
export const PLAY_RECORDS_APP = { title: 'Cân nặng & giấc ngủ', note: 'Ghi cân nặng, giấc ngủ, nước' };

const has = (list: readonly string[], value: string) => list.includes(value);
export const playKeepsHealthTool = (id: string) => has(PLAY_HEALTH_TOOLS, id);
export const playKeepsGuide = (id: string) => has(PLAY_HEALTH_GUIDES, id);
export const playKeepsFix = (ref: string) => !has(PLAY_HIDDEN_FIXES, ref);
export const playKeepsArticle = (id: string) => !has(PLAY_HIDDEN_ARTICLES, id);
export const playKeepsExploreGuide = (id: string) => !has(PLAY_HIDDEN_EXPLORE_GUIDES, id);
