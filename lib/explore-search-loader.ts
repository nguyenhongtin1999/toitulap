// Ô tìm của app chỉ tải phần tìm trong Khám phá (gần hai trăm bài) khi người dùng bắt đầu gõ. Mở Khám phá thì phần này về cùng màn hình đó.
import {moduleLoader} from './module-loader';

export const exploreSearchLoader=moduleLoader(()=>import('./explore-search'));
