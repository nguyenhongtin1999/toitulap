/** Ảnh 3D của từng chủ đề Sự Cố. Đổi ảnh thì tăng số phiên bản để trình duyệt không giữ ảnh cũ. */
const VERSION: Record<string, number> = {overload: 2};
export const incidentArt = (id: string) => `/incident-art/${id}-v${VERSION[id] ?? 1}.webp`;
