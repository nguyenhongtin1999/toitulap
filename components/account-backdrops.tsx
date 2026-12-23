'use client';
// Kho nền cho đầu trang Tài khoản, xem ở Quản trị nội dung, mục Trang đăng nhập, nhóm Tài khoản.
// App chưa dùng nền nào ở đây: trang đang chạy (mẫu 734) vẽ bằng .brand-hero.is-member trong app/account-pages.css.
//
// Mỗi nền là một tệp SVG phẳng rộng 414 điểm: 66 điểm trên cùng dành cho phần tai thỏ, bên dưới là đầu trang cao 184 điểm với tâm ảnh đại diện ở (207, 154).
// Riêng 678 cao 336 điểm vì tên, email và hai nhãn cũng nằm trên hình, tâm ảnh đại diện ở (207, 132).
// Khi dùng một nền cho app:
// 1. Đặt tệp vào nền của .brand-hero.is-member, canh giữa, đẩy lên 66 điểm trừ phần tai thỏ; màn hình rộng hơn 414 điểm thì phóng theo bề ngang. Giao diện tối nhân thêm màu dusk.
// 2. Bỏ lớp nhạt dần (::before) của mẫu 734 và đưa tấm trắng bo tròn trở lại. Cỡ đầu trang, tấm trắng, ảnh đại diện và tên lấy theo app/account-backdrops.css.
// 3. Nền có tall thì cả khối tên nằm trên hình; có ink là white thì tiêu đề, tên và nút quay lại chuyển sang màu trắng. Mẫu 684 có thêm đuôi mèo vẽ trên tấm trắng.
// 4. Xem lại trên máy hẹp hơn 414 điểm để hình hai bên không chạm ảnh đại diện.
import type { CSSProperties } from 'react';
import { ArrowLeft, CircleCheck, Download, LogOut, ShieldCheck, UserRound } from 'lucide-react';
import type { BackdropTheme } from './auth-backdrops';
import { Icon, MainRows, type AccountPageData } from './auth-page-designs';

export type AccountBackdrop = {
  id: string; name: string; note: string;
  /** Màu nhân lên hình ở giao diện tối. */
  dusk: string;
  /** Cả ảnh đại diện, tên, email và hai nhãn nằm trên hình; tấm trắng bắt đầu ngay trên ba dòng. */
  tall?: true;
  ink?: 'white';
  /** Đuôi mèo thả xuống tấm trắng. */
  tail?: true;
};
const GOLD = { dusk: '#f1dfb4' };

/** Tám nền được chọn ngày 23/12/2026 từ vòng thiết kế 676 đến 695. */
export const ACCOUNT_BACKDROPS: readonly AccountBackdrop[] = [
  { id: '678', name: 'Đêm trăng rằm', note: 'Ảnh đại diện trước vầng trăng tròn, mây và đèn trời bay quanh. Tên và tiêu đề màu trắng.', dusk: '#e4e4f0', tall: true, ink: 'white' },
  { id: '680', name: 'Phố lồng đèn', note: 'Mái ngói, tường vàng, hoa giấy và lồng đèn lụa như một góc Hội An.', ...GOLD },
  { id: '684', name: 'Mèo trên kệ', note: 'Mép tấm trắng thành chiếc kệ: chú mèo thả đuôi xuống trang, bên kia là sách, cây và đèn.', ...GOLD, tail: true },
  { id: '685', name: 'Vườn hướng dương', note: 'Khóm hướng dương mọc lên hai bên ảnh, trời trong và mấy chú ong nhỏ.', dusk: '#e6e4da' },
  { id: '687', name: 'Mai đào', note: 'Đào hồng miền Bắc bên trái, mai vàng miền Nam bên phải. Hợp dịp Tết.', dusk: '#ebdccb' },
  { id: '688', name: 'Đầm sen', note: 'Sen hồng nở hai bên, lá xanh và đôi chuồn chuồn. Cùng họ với nền 637 của trang Đăng nhập.', dusk: '#eae2cc' },
  { id: '691', name: 'Đồi oải hương', note: 'Những luống oải hương chạy về phía chân trời, ngôi nhà nhỏ và khinh khí cầu.', dusk: '#e2dcea' },
  { id: '692', name: 'Cây cầu chiều', note: 'Cầu dây văng nối hai bên ảnh, thành phố xa trong nắng chiều.', ...GOLD },
];
export const accountBackdropArt = (id: string) => `/account-backdrops/${id}-v1.svg`;

/** Trang Tài khoản với một nền trong kho. photo: đã có ảnh đại diện; chưa có thì hiện hai chữ cái của tên. head: chỉ vẽ tới hai nhãn, dùng cho hình nhỏ. */
export function AccountBackdropPage({ backdrop, theme, photo, head, data }: { backdrop: AccountBackdrop; theme: BackdropTheme; photo?: boolean; head?: boolean; data: AccountPageData }) {
  const { id, dusk, tall, ink, tail } = backdrop, initials = data.name.trim().split(/\s+/).slice(-2).map(word => word[0] || '').join('').toLocaleUpperCase('vi-VN');
  // Giao diện tối: một lớp màu dusk nhân lên trên hình (background-blend-mode trong account-backdrops.css).
  const art = `url("${accountBackdropArt(id)}")`, wall: CSSProperties = { backgroundImage: theme === 'dark' ? `linear-gradient(${dusk},${dusk}),${art}` : art };
  return <section className="ap aab" data-theme={theme} data-ink={ink} data-tall={tall} aria-label="Trang Tài khoản">
    <header className="aab-hero" style={wall}><div className="ap-top"><button type="button" className="ap-back" aria-label="Quay lại" onClick={data.onBack}><Icon of={ArrowLeft} size={21}/></button><b>Tài khoản</b></div></header>
    <div className="aab-sheet">
      {tail && <svg className="aab-tail" viewBox="0 0 44 60" width="44" height="60" aria-hidden="true"><path d="M10 -6C24 0 27 14 20 28C14 40 22 50 32 43"/></svg>}
      <div className="aab-me">
        <span className="aab-photo"><span>{photo ? data.avatar : initials || <Icon of={UserRound} size={42}/>}</span></span>
        <h1>{data.name}</h1><p>{data.contact}</p>
        <div className="ap-chips"><span className={`ap-chip ${data.admin ? 'ap-chip-admin' : 'aab-chip'}`}><Icon of={ShieldCheck} size={14}/>{data.admin ? 'Admin' : 'Thành viên'}</span><span className="ap-chip ap-chip-ok"><Icon of={CircleCheck} size={15}/>{data.status}</span></div>
      </div>
      {!head && <>
        <div className="aab-rows"><MainRows data={data} tiles={['y', 'p', 'b']}/></div>
        <dl className="aab-facts"><div><dt>Đăng nhập bằng</dt><dd>{data.provider}</dd></div><div><dt>Tham gia</dt><dd>{data.joined}</dd></div></dl>
        <div className="aab-actions"><button type="button" onClick={data.onExport}><Icon of={Download} size={18}/>Tải bản dự phòng</button><button type="button" className="aab-logout" onClick={data.onLogout}><Icon of={LogOut} size={18}/>Đăng xuất</button></div>
        <p className="aab-foot"><Icon of={ShieldCheck} size={15}/>Hồ sơ và dữ liệu riêng theo tài khoản</p>
      </>}
    </div>
  </section>;
}
