'use client';
// Kho nền cho đầu trang Đăng nhập, xem ở Quản trị nội dung, mục Trang đăng nhập, nhóm Đăng nhập.
// App chưa dùng nền nào ở đây: đầu trang đang chạy (mẫu 614) vẽ bằng .brand-hero trong app/account-pages.css.
//
// Mỗi nền là một tệp SVG phẳng rộng 414, cao 380 điểm: 66 điểm trên cùng dành cho phần tai thỏ, bên dưới là đầu trang cao 314 điểm, tâm thẻ chìa khoá ở (318, 120).
// Khi dùng một nền cho app:
// 1. Đặt tệp vào nền của .brand-hero, neo right bottom/414px 380px; màn hình rộng hơn thì phóng theo bề ngang. Giao diện tối nhân thêm màu dusk.
// 2. Bóng của thẻ chìa khoá đổi sang màu shadow, đậm gấp shade lần mức thường (mức thường là .3). Màu và độ đậm đặt bằng --key-shadow trên .key-stage.
// 3. Nền có ink là white thì tiêu đề, tiêu đề phụ, logo và nhãn của thẻ chưa chọn chuyển sang màu trắng.
// 4. Xem lại trên máy hẹp hơn 414 điểm để hình không chạm chữ. Riêng 658 từng chạy trên app, bản đã chỉnh cho máy hẹp nằm ở commit 2ad17afb.
import type { CSSProperties } from 'react';
import { ArrowLeft, KeyRound, LockKeyhole, Mail, UserRound, UserRoundPlus } from 'lucide-react';
import { EyeButton, Field, Fields, Google, Guest, Icon, Methods, Submit, type SignInPageData } from './auth-page-designs';
import { BrandWordmark } from './brand-wordmark';

export type AuthBackdrop = { id: string; name: string; note: string; dusk: string; shadow: string; shade: number; ink?: 'white' };
export type BackdropSide = 'signin' | 'signup';
export type BackdropTheme = 'light' | 'dark';
/** Bóng nâu vàng và mức dịu của các nền màu vàng, giống đầu trang đang chạy. */
const AMBER = { dusk: '#f1dfb4', shadow: '#a86b0f', shade: 1 };

/** Mười hai nền được chọn ngày 23/12/2026 từ ba vòng thiết kế 606 đến 665. */
export const AUTH_BACKDROPS: readonly AuthBackdrop[] = [
  { id: '623', name: 'Hoạ tiết chìa khoá', note: 'Chìa khoá, ngôi nhà, trái tim, tách cà phê bằng nét mảnh.', ...AMBER },
  { id: '627', name: 'Trống đồng', note: 'Hoa văn trống đồng với đàn chim Lạc bay vòng quanh thẻ.', ...AMBER },
  { id: '631', name: 'Vịnh sớm', note: 'Vịnh biển xanh ngọc với núi đá và thuyền buồm.', dusk: '#eae2cc', shadow: '#736b3d', shade: .8 },
  { id: '637', name: 'Đầm sen', note: 'Hoa sen hồng, lá xanh và chuồn chuồn bên mặt nước.', dusk: '#eae2cc', shadow: '#736b3d', shade: .85 },
  { id: '640', name: 'Kẻ ca rô', note: 'Ca rô vàng trắng như khăn trải bàn, nghiêng cùng góc với logo.', ...AMBER },
  { id: '643', name: 'Đêm thả đèn', note: 'Trời đêm tím và những chiếc đèn trời. Tiêu đề và logo màu trắng.', dusk: '#e2e2ee', shadow: '#0d0829', shade: 1.7, ink: 'white' },
  { id: '645', name: 'Xuân hoa mai', note: 'Nền đỏ và hoa mai vàng, hợp dịp Tết. Tiêu đề và logo màu trắng.', dusk: '#eadada', shadow: '#4d0505', shade: 1.7, ink: 'white' },
  { id: '649', name: 'Oải hương', note: 'Khóm oải hương trên nền tím nhạt, dịu dàng.', dusk: '#e6dbf7', shadow: '#6b5270', shade: .8 },
  { id: '650', name: 'Mây bông', note: 'Mây trắng và khinh khí cầu trên trời vàng nhạt.', dusk: '#fbe2ae', shadow: '#9e6b1f', shade: .75 },
  { id: '658', name: 'Kệ sách và mèo', note: 'Kệ sách, tranh treo tường và một chú mèo.', ...AMBER },
  { id: '659', name: 'Thành phố buổi chiều', note: 'Những toà nhà cao tầng trong nắng chiều.', dusk: '#f8e2be', shadow: '#b3571f', shade: .75 },
  { id: '662', name: 'Hoa văn logo', note: 'Logo in lặp lại thật nhạt, như giấy gói quà.', ...AMBER },
];
export const backdropArt = (id: string) => `/auth-backdrops/${id}-v1.svg`;
/** Thẻ chìa khoá không bóng, và lớp bóng vẽ riêng ở mức đậm gấp đôi mức thường để tô được màu của từng nền. */
const TAG = '/auth-backdrops/key-tag-v1.webp', TAG_SHADOW = '/auth-backdrops/key-tag-shadow-v1.webp';

const TITLES = {
  signin: ['Trang Đăng nhập', 'Chào mừng\nbạn trở lại', 'Mở cửa vào không gian\ncủa riêng bạn.'],
  signup: ['Trang Đăng ký', 'Bắt đầu\ntheo cách bạn', 'Nhận chìa khoá không gian\ncủa riêng bạn.'],
} as const;

/** Trang Đăng nhập hoặc Đăng ký với một nền trong kho. head: chỉ vẽ đầu trang và hai thẻ, dùng cho hình nhỏ. */
export function BackdropPage({ backdrop, side, theme, head, data }: { backdrop: AuthBackdrop; side: BackdropSide; theme: BackdropTheme; head?: boolean; data: SignInPageData }) {
  const [label, title, note] = TITLES[side], signUp = side === 'signup';
  // Giao diện tối: một lớp màu dusk nhân lên trên hình (background-blend-mode trong auth-backdrops.css).
  const art = `url("${backdropArt(backdrop.id)}")`, mask = `url("${TAG_SHADOW}")`, wall: CSSProperties = { backgroundImage: theme === 'dark' ? `linear-gradient(${backdrop.dusk},${backdrop.dusk}),${art}` : art };
  return <section className="ap apb" data-theme={theme} data-ink={backdrop.ink} aria-label={label}>
    <header className="apb-hero" style={wall}>
      <i className="apb-shade" style={{ background: backdrop.shadow, opacity: backdrop.shade / 2, WebkitMaskImage: mask, maskImage: mask }}/>
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, trang mẫu không cần bộ xử lý ảnh */}
      <img className="apb-tag" src={TAG} alt="" width={169} height={296} loading="lazy" decoding="async" draggable={false}/>
      <div className="ap-top"><button type="button" className="ap-back" aria-label="Quay lại" onClick={data.onBack}><Icon of={ArrowLeft} size={21}/></button><BrandWordmark className="apb-logo"/></div>
      <h1>{title}</h1><p className="apb-note">{note}</p>
    </header>
    <div className={`apb-sheet${signUp ? ' is-right' : ''}`}>
      <div className="apb-tabs" role="group" aria-label="Chọn đăng nhập hoặc đăng ký"><i aria-hidden="true"/>
        <button type="button" aria-pressed={!signUp}><span><Icon of={KeyRound} size={21}/></span><strong>Đăng nhập</strong><small>Đã có tài khoản</small></button>
        <button type="button" aria-pressed={signUp} onClick={data.onRegister}><span><Icon of={UserRoundPlus} size={21}/></span><strong>Đăng ký</strong><small>Lần đầu đến đây</small></button></div>
      {!head && <><Google data={data}/><div className="ap-or">hoặc sử dụng</div><Methods data={data}/>
        {signUp ? <><Field icon={UserRound} label="Tên hiển thị" hint="Tên của bạn"/><Field icon={Mail} label="Email" hint="ban@example.com"/><Field icon={LockKeyhole} label="Mật khẩu" hint="Ít nhất 12 ký tự" end={<EyeButton/>}/><p className="apb-tip">Kết hợp chữ hoa, chữ thường và số để bảo vệ tài khoản.</p><button type="button" className="ap-cta" onClick={data.onSubmit}>Tạo tài khoản</button></>
          : <><Fields data={data}/><Submit data={data}/></>}
        <Guest data={data}/></>}
    </div>
  </section>;
}
