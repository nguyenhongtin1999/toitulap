// Khám phá · Link riêng của từng món. Trang nhẹ ở /kham-pha/<tên> dựng sẵn lúc build (scripts/build-explore-pages.mjs); nút “Mở trong app” dẫn về /?mo=<tên>.
import {LINKS} from '../content/explore-links.ts';

/** Địa chỉ đang dùng để gửi link. Đổi tên miền thì sửa ở đây và ở metadataBase (app/layout.tsx); link cũ vẫn mở được khi địa chỉ cũ còn chạy. */
export const SITE='https://toi-tu-lap.nguyenhongtin1999.workers.dev';
const OWN_HOST=/(^|\.)toitulap\.(com|vn)$|(^|-)?toi-tu-lap\.[a-z0-9-]+\.workers\.dev$/;
export type LinkTarget={kind:'entry'|'guide'|'article';id:string};

const slugs=new Map(Object.entries(LINKS).map(([slug,id])=>[id,slug]));
/** Tên trên link của một món. Bài trong Thư viện dùng luôn mã của bài. */
export const slugOf=(id:string)=>slugs.get(id)||id;
/** Link này dẫn tới món nào. Tên lạ thì coi là một bài trong Thư viện, Thư viện tự kiểm tra tiếp. */
export function linkTarget(slug:string|null|undefined):LinkTarget|null{
 if(!slug||!/^[a-z0-9][a-z0-9-]{2,80}$/.test(slug))return null;
 const id=LINKS[slug];
 return !id?{kind:'article',id:slug}:{kind:id.startsWith('cnt_')?'guide':'entry',id};
}
export const linkPath=(id:string)=>'/kham-pha/'+slugOf(id);
/** Bản cài trên điện thoại và bản khách chạy ở địa chỉ khác, nên link gửi đi luôn trỏ về trang chính. */
export function siteOrigin(){return typeof location!=='undefined'&&location.protocol==='https:'&&OWN_HOST.test(location.hostname)?location.origin:SITE;}
export const shareLink=(id:string)=>siteOrigin()+linkPath(id);
/** Tên miền để in lên thẻ chia sẻ. Địa chỉ tạm dài quá thì không in. */
export function siteName(){const host=siteOrigin().replace(/^https:\/\/(www\.)?/,'');return host.length<=18?host:'';}
export {OPEN_PARAM} from './open-link.ts';
