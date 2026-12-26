// Các bản thiết kế của trang Khám phá. Bản nào cũng chạy cùng một phần xử lý (components/home-explore.tsx), chỉ khác cách trình bày,
// nên đổi qua lại không mất dữ liệu nào. Người quản trị chọn bản đang dùng ở Quản trị nội dung, mục Trang Khám phá; máy chủ giữ
// lựa chọn đó (server/explore-design.ts), app đọc lại mỗi lần mở (lib/explore-design-live.ts). Thêm bản mới thì thêm một dòng ở đây.
export const EXPLORE_DESIGNS = [
  { id: 'tui-mu', name: 'Túi mù', note: 'Xé một túi để nhận một món đọc, xem hoặc nghe. Bên dưới là sáu túi chọn sẵn và các túi theo chủ đề.' },
  { id: 'canh-cua', name: 'Năm cánh cửa', note: 'Bốn ô lớn Đọc, Xem, Nghe, Chơi, một ô Góc cộng đồng và hàng nút chủ đề. Bản app dùng tới ngày 26/12/2026.' },
] as const;
export type ExploreDesign = typeof EXPLORE_DESIGNS[number]['id'];
/** Bản dùng khi người quản trị chưa đổi lần nào, khi mất mạng ở lần mở đầu, và ở các bản không có máy chủ. */
export const EXPLORE_DESIGN_DEFAULT: ExploreDesign = 'tui-mu';
export const isExploreDesign = (value: unknown): value is ExploreDesign => EXPLORE_DESIGNS.some(item => item.id === value);
export const exploreDesign = (id: ExploreDesign) => EXPLORE_DESIGNS.find(item => item.id === id)!;

/** Đường đọc công khai: bản đang dùng, không kèm thông tin người quản trị. */
export const EXPLORE_DESIGN_READ = '/api/content/v1/explore-design';
export const EXPLORE_DESIGN_ADMIN = '/api/admin/explore-design';
/** Trang chỉ để xem thử một bản, mở trong khung ở Quản trị nội dung. */
export const EXPLORE_DESIGN_PREVIEW = '/quan-tri/noi-dung/xem-kham-pha';
export const explorePreviewHref = (id: ExploreDesign, dark = false) => `${EXPLORE_DESIGN_PREVIEW}?ban=${id}${dark ? '&nen=toi' : ''}`;

/** revision 0: chưa đổi lần nào, app đang dùng bản mặc định. */
export type ExploreDesignLive = { schemaVersion: 1; design: ExploreDesign; revision: number };
export type ExploreDesignChange = { design: ExploreDesign; revision: number; publishedAt: number };
export type ExploreDesignDesk = { live: ExploreDesignLive; history: ExploreDesignChange[]; authenticator: 'setup' | 'enabled'; mfaReady: boolean };

export function parseExploreDesignLive(value: unknown): ExploreDesignLive | null {
  if (!value || typeof value !== 'object') return null;
  const { schemaVersion, design, revision } = value as Partial<ExploreDesignLive>;
  return schemaVersion === 1 && isExploreDesign(design) && Number.isSafeInteger(revision) && revision! >= 0 ? { schemaVersion, design, revision: revision! } : null;
}
