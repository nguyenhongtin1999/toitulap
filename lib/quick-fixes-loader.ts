// Dữ liệu Gỡ rối nhanh (hơn 100 bài) nằm ngoài gói chính. Màn Hôm nay, bảng tác vụ nhanh và ô tìm kiếm
// chỉ tải khi cần; mở Gỡ rối nhanh thì dữ liệu về cùng màn hình đó.
import { moduleLoader } from './module-loader';

export const quickFixesLoader = moduleLoader(() => import('./quick-fixes'));
