'use client';
// Kho mẫu cho hai trang Đăng nhập và Tài khoản, xem ở Quản trị nội dung, mục Trang đăng nhập.
// App chưa dùng mẫu nào ở đây: trang đang chạy nằm ở components/account-panel.tsx.
// Mỗi mẫu có hai thành phần, SignIn và Account, nhận dữ liệu và thao tác qua data nên có thể gắn vào trang thật.
// Ô email và mật khẩu ở đây chỉ là hình vẽ, để trình duyệt không tự điền tài khoản thật vào trang mẫu.
// Kiểu của từng mẫu nằm trong app/auth-page-designs.css (lớp ap387, ap393, ...), vẽ cho màn hình rộng 414 điểm.
import { useId, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, CalendarDays, Check, ChevronRight, CircleCheck, CloudCheck, Download, Eye, FolderHeart, Heart, House, KeyRound, ListChecks, LockKeyhole, LogOut, Mail, NotebookPen, ShieldCheck, Smartphone, UserRound, Wallet, type LucideIcon } from 'lucide-react';

type Handlers<K extends string> = Record<K, () => void>;
export type SignInPageData = Handlers<'onBack' | 'onSubmit' | 'onGoogle' | 'onEmail' | 'onPhone' | 'onForgot' | 'onRegister' | 'onGuest'> & {
  /** Ngày trên khối lịch của mẫu 425: "Thứ Ba", 22, và vị trí trong tuần tính từ Chủ nhật (0 đến 6). */
  today: { weekday: string; day: number; index: number };
};
export type AccountPageData = Handlers<'onBack' | 'onProfile' | 'onSaved' | 'onData' | 'onExport' | 'onLogout'> & {
  name: string; contact: string; provider: string;
  /** "21/10/2026" */
  joined: string;
  /** "Đã đồng bộ", "Đang lưu", ... */
  status: string;
  admin: boolean;
  /** Ảnh đại diện, tự lấp đầy khung chứa nó. */
  avatar: ReactNode;
  today: SignInPageData['today'];
};
type SignInProps = { data: SignInPageData };
type AccountProps = { data: AccountPageData };
export type AuthPageDesign = {
  id: string; name: string; note: string;
  SignIn: (props: SignInProps) => ReactNode;
  Account: (props: AccountProps) => ReactNode;
};
/** Khung vẽ của mỗi trang mẫu, tính bằng điểm CSS. */
export const AUTH_PAGE_SIZE = { width: 414, height: 800 } as const;

const cx = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(' ');
const ART = {
  bird: '/tro-ly-mascot-transparent.webp', birdHello: '/onboarding/co-vang-welcome-v167.webp', birdFace: '/tro-ly-icon-v1.webp',
  profile: '/health-art/online-studio-v5.webp', saved: '/growth-art/project-v1.webp', data: '/incident-art/lost-documents-v1.webp', backup: '/moving-art/new-chapter-v1.webp',
  calendar: '/explore-topics/rhythm.webp', key: '/explore-topics/first.webp', meal: '/today-art/meal-v1.webp', night: '/reflect-art/week-v1.webp',
  letter: '/writing-art/messages-v1.webp', phoneLock: '/task-template-art/phone-v1.webp', room: '/roommate-art/shared-corner-v1.webp', house: '/incident-art/rent-v1.webp',
  health: '/library-art/suc-khoe.webp', wallet: '/library-art/tai-chinh.webp', shirt: '/fix-art/t-shirt.webp', backpack: '/fix-art/t-backpack.webp',
} as const;
/** Hình dựng riêng cho kho mẫu: ống màu, khối lập phương, bóng bay, lông xù, máy ảnh, thuỷ tinh, thêu, chrome, chậu cây và kẹo dẻo. Chưa nơi nào khác trong app dùng thư mục auth-art. */
const RENDER = {
  tubesSignIn: '/auth-art/tubes-signin-v1.webp', tubesAccount: '/auth-art/tubes-account-v1.webp', cubesSignIn: '/auth-art/cubes-signin-v1.webp', cubesAccount: '/auth-art/cubes-account-v1.webp',
  house: '/auth-art/balloon-house-v1.webp', heart: '/auth-art/balloon-heart-v1.webp', star: '/auth-art/balloon-star-v1.webp', cloud: '/auth-art/balloon-cloud-v1.webp', key: '/auth-art/balloon-key-v1.webp',
  user: '/auth-art/balloon-user-v1.webp', folder: '/auth-art/balloon-folder-v1.webp', download: '/auth-art/balloon-download-v1.webp', check: '/auth-art/balloon-check-v1.webp',
  furHouse: '/auth-art/fur-house-v1.webp', furHeart: '/auth-art/fur-heart-v1.webp', furStar: '/auth-art/fur-star-v1.webp', furCloud: '/auth-art/fur-cloud-v1.webp', furKey: '/auth-art/fur-key-v1.webp',
  furUser: '/auth-art/fur-user-v1.webp', furFolder: '/auth-art/fur-folder-v1.webp', furDownload: '/auth-art/fur-download-v1.webp', furRing: '/auth-art/fur-ring-v1.webp', furButton: '/auth-art/fur-button-v1.webp',
  cameraSignIn: '/auth-art/camera-signin-v1.webp', cameraAccount: '/auth-art/camera-account-v1.webp',
  glassHouse: '/auth-art/glass-house-v1.webp', glassHeart: '/auth-art/glass-heart-v1.webp', glassStar: '/auth-art/glass-star-v1.webp', glassCloud: '/auth-art/glass-cloud-v1.webp', glassKey: '/auth-art/glass-key-v1.webp',
  glassCheck: '/auth-art/glass-check-v1.webp', glassUser: '/auth-art/glass-user-v1.webp', glassFolder: '/auth-art/glass-folder-v1.webp', glassDownload: '/auth-art/glass-download-v1.webp',
  denimWeave: '/auth-art/denim-weave-v1.webp', denimShade: '/auth-art/denim-shade-v1.webp', patchBird: '/auth-art/patch-bird-v1.webp', patchRing: '/auth-art/patch-ring-v1.webp',
  patchHouse: '/auth-art/patch-house-v1.webp', patchHeart: '/auth-art/patch-heart-v1.webp', patchSun: '/auth-art/patch-sun-v1.webp', patchKey: '/auth-art/patch-key-v1.webp', patchUser: '/auth-art/patch-user-v1.webp', patchFolder: '/auth-art/patch-folder-v1.webp', patchDownload: '/auth-art/patch-download-v1.webp',
  chromeSignIn: '/auth-art/chrome-signin-v1.webp', chromeAccount: '/auth-art/chrome-account-v1.webp', chromePearl: '/auth-art/chrome-pearl-v1.webp',
  plantsSignIn: '/auth-art/plants-signin-v1.webp', plantsAccount: '/auth-art/plants-account-v1.webp',
  gummySignIn: '/auth-art/gummy-signin-v1.webp', gummyRing: '/auth-art/gummy-ring-v1.webp', gummyUser: '/auth-art/gummy-user-v1.webp', gummyHeart: '/auth-art/gummy-heart-v1.webp', gummyCloud: '/auth-art/gummy-cloud-v1.webp', gummyDownload: '/auth-art/gummy-download-v1.webp',
} as const;

/* ---- Phần dùng chung. Những phần có export dùng cả cho hai kho nền trong auth-backdrops.tsx và account-backdrops.tsx. ---- */
function Page({ id, account, children }: { id: string; account?: boolean; children: ReactNode }) {
  return <section className={cx('ap', 'ap' + id, account ? 'is-account' : 'is-signin')} aria-label={account ? 'Trang Tài khoản' : 'Trang Đăng nhập'}>{children}</section>;
}
export function Icon({ of: Glyph, size = 20, stroke = 2 }: { of: LucideIcon; size?: number; stroke?: number }) {
  return <Glyph className="ap-i" size={size} strokeWidth={stroke} aria-hidden="true"/>;
}
function Art({ src, className, style }: { src: string; className?: string; style?: CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, trang mẫu không cần bộ xử lý ảnh
  return <img src={src} alt="" className={className} style={style} loading="lazy" decoding="async" draggable={false}/>;
}
function GoogleMark() {
  return <svg className="ap-gmark" width="21" height="21" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C44.4 38.03 46.98 31.89 46.98 24.55Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.78-4.59l-7.97-6.19A23.86 23.86 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.97 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>;
}
function Top({ title = 'Tôi Tự Lập', onBack }: { title?: string; onBack: () => void }) {
  return <div className="ap-top"><button type="button" className="ap-back" aria-label="Quay lại" onClick={onBack}><Icon of={ArrowLeft} size={21}/></button><b>{title}</b></div>;
}
const HELLO = 'Chào mừng bạn trở lại';
const Hello = () => <h1>{HELLO}</h1>;
const Hello2 = () => <h1>Chào mừng<br/>bạn trở lại</h1>;
export const Submit = ({ data }: SignInProps) => <button type="button" className="ap-cta" onClick={data.onSubmit}>Đăng nhập</button>;
const Forgot = ({ data }: SignInProps) => <button type="button" className="ap-link" onClick={data.onForgot}>Quên mật khẩu?</button>;
const PhoneLink = ({ data }: SignInProps) => <button type="button" className="ap-link" onClick={data.onPhone}>Dùng số điện thoại</button>;
export const EyeButton = () => <button type="button" className="ap-eye" aria-label="Hiện mật khẩu"><Icon of={Eye}/></button>;
export const Google = ({ data }: SignInProps) => <button type="button" className="ap-google" onClick={data.onGoogle}><GoogleMark/>Tiếp tục với Google</button>;
const SignUp = ({ data }: SignInProps) => <p className="ap-signup">Chưa có tài khoản?<button type="button" onClick={data.onRegister}>Đăng ký</button></p>;
export const Guest = ({ data }: SignInProps) => <div className="ap-guest"><button type="button" onClick={data.onGuest}>Khám phá trước, đăng nhập sau<Icon of={ChevronRight} size={17}/></button><small>Dữ liệu xem thử chỉ lưu trên trình duyệt này.</small></div>;
/** Hai cách đăng nhập còn lại, cạnh nhau dưới nút Đăng nhập. */
const Duo = ({ data, className = 'ap-duo' }: SignInProps & { className?: string }) => <div className={className}>
  <button type="button" onClick={data.onGoogle}><GoogleMark/>Google</button><button type="button" onClick={data.onPhone}><Icon of={Smartphone} size={19}/>Số điện thoại</button></div>;
/** Email và mật khẩu trong một khung hai dòng. */
const Group = () => <div className="ap-group"><div><Icon of={Mail}/><span>Email của bạn</span></div><div><Icon of={LockKeyhole}/><span>Mật khẩu</span><EyeButton/></div></div>;
const ForgotRight = ({ data }: SignInProps) => <div className="ap-ends"><span/><Forgot data={data}/></div>;
const Tabs = ({ data }: SignInProps) => <div className="ap-seg" role="group" aria-label="Chọn đăng nhập hoặc đăng ký"><button type="button" className="ap-on" aria-pressed="true">Đăng nhập</button><button type="button" aria-pressed="false" onClick={data.onRegister}>Đăng ký</button></div>;
export const Methods = ({ data }: SignInProps) => <div className="ap-seg" role="group" aria-label="Phương thức đăng nhập"><button type="button" className="ap-on" aria-pressed="true" onClick={data.onEmail}><Icon of={Mail} size={18}/>Email</button><button type="button" aria-pressed="false" onClick={data.onPhone}><Icon of={Smartphone} size={18}/>Số điện thoại</button></div>;
/** Một ô nhập, chỉ là hình vẽ. */
export const Field = ({ icon, label, hint, side, end }: { icon: LucideIcon; label: string; hint: string; side?: ReactNode; end?: ReactNode }) => <div className="ap-field"><div className="ap-field-head"><span>{label}</span>{side}</div><div className="ap-input"><Icon of={icon} size={19}/><span>{hint}</span>{end}</div></div>;
export const Fields = ({ data }: SignInProps) => <><Field icon={Mail} label="Email" hint="ban@example.com"/><Field icon={LockKeyhole} label="Mật khẩu" hint="Nhập mật khẩu" side={<Forgot data={data}/>} end={<EyeButton/>}/></>;

type RowProps = { icon: LucideIcon; tile?: string; title: string; sub?: string; end?: ReactNode; red?: boolean; onClick?: () => void; lead?: ReactNode };
function Row({ icon, tile, title, sub, end, red, onClick, lead }: RowProps) {
  const body = <>{lead ?? (tile ? <span className={`ap-tile ap-tile-${tile}`}><Icon of={icon}/></span> : <Icon of={icon} size={22} stroke={1.9}/>)}
    <span className="ap-row-text"><strong>{title}</strong>{sub && <small>{sub}</small>}</span>{end === undefined ? <Icon of={ChevronRight} size={18}/> : end}</>;
  return onClick ? <button type="button" className={cx('ap-row', red && 'ap-red')} onClick={onClick}>{body}</button> : <div className="ap-row">{body}</div>;
}
const MENU = { profile: ['Hồ sơ cá nhân', 'Tên, avatar và giới thiệu'], saved: ['Nội dung đã lưu', 'Tiếp tục những điều bạn quan tâm'], data: ['Dữ liệu của tôi', 'Quản lý và xuất dữ liệu'] } as const;
export function MainRows({ data, tiles }: AccountProps & { tiles: [string, string, string] }) {
  return <>
    <Row icon={UserRound} tile={tiles[0]} title={MENU.profile[0]} sub={MENU.profile[1]} onClick={data.onProfile}/>
    <Row icon={FolderHeart} tile={tiles[1]} title={MENU.saved[0]} sub={MENU.saved[1]} onClick={data.onSaved}/>
    <Row icon={CloudCheck} tile={tiles[2]} title={MENU.data[0]} sub={MENU.data[1]} onClick={data.onData}/>
  </>;
}
const Value = ({ children }: { children: ReactNode }) => <span className="ap-row-value">{children}</span>;
const ProviderRow = ({ data }: AccountProps) => <Row icon={KeyRound} title={`Đăng nhập bằng ${data.provider}`} end={<Value>Từ {data.joined}</Value>}/>;
const BackupRow = ({ data, tile }: AccountProps & { tile?: string }) => <Row icon={Download} tile={tile} title="Tải bản dữ liệu dự phòng" onClick={data.onExport}/>;
const LogoutRow = ({ data, tile }: AccountProps & { tile?: string }) => <Row icon={LogOut} tile={tile} title="Đăng xuất" red end={null} onClick={data.onLogout}/>;
/** Cách đăng nhập, bản dự phòng và đăng xuất trong một thẻ. */
const SessionCard = ({ data }: AccountProps) => <div className="ap-card"><ProviderRow data={data}/><BackupRow data={data}/><LogoutRow data={data}/></div>;
/** Cách đăng nhập và nút Đăng xuất trên một thanh. */
const SessionBar = ({ data }: AccountProps) => <div className="ap-bar"><div><small>Đăng nhập bằng {data.provider}</small><b>Từ {data.joined}</b></div><button type="button" onClick={data.onLogout}>Đăng xuất</button></div>;
/** Cách đăng nhập và ngày tham gia, mỗi thứ một dòng, rồi tới nút Đăng xuất rộng cả hàng. */
const SessionFacts = ({ data }: AccountProps) => <><dl className="ap-facts"><div><dt>Đăng nhập bằng</dt><dd>{data.provider}</dd></div><div><dt>Thành viên từ</dt><dd>{data.joined}</dd></div></dl>
  <button type="button" className="ap-logout" onClick={data.onLogout}>Đăng xuất</button></>;
const AdminChip = ({ data }: AccountProps) => data.admin ? <span className="ap-chip ap-chip-admin"><Icon of={ShieldCheck} size={14} stroke={2.2}/>Admin</span> : null;
const StatusChip = ({ data }: AccountProps) => <span className="ap-chip ap-chip-ok"><Icon of={CircleCheck} size={15} stroke={2.2}/>{data.status}</span>;
const Chips = ({ data }: AccountProps) => <div className="ap-chips"><AdminChip data={data}/><StatusChip data={data}/></div>;
const Foot = () => <p className="ap-foot"><Icon of={ShieldCheck} size={15}/>Hồ sơ và dữ liệu riêng theo tài khoản</p>;
const Avatar = ({ data, size }: AccountProps & { size: number }) => <span className="ap-ring"><span className="ap-av" style={{ width: size, height: size }}>{data.avatar}</span></span>;
const Name = ({ data }: AccountProps) => <><h1>{data.name}</h1><p>{data.contact}</p></>;

/** Bốn mục của trang Tài khoản khi nhãn xếp hai dòng dưới một hình: icon, hai dòng chữ, thao tác. */
const shortMenu = (data: AccountPageData): [LucideIcon, string, string, () => void][] => [[UserRound, 'Hồ sơ', 'cá nhân', data.onProfile], [FolderHeart, 'Nội dung', 'đã lưu', data.onSaved], [CloudCheck, 'Dữ liệu', 'của tôi', data.onData], [Download, 'Bản', 'dự phòng', data.onExport]];
/** Một món đồ rời trong cảnh, đặt theo tâm. */
function Piece({ src, x, y, width, turn = 0, glow }: { src: string; x: number; y: number; width: number; turn?: number; glow?: string }) {
  return <Art src={src} className="ap-piece" style={{ left: x - width / 2, top: y - width / 2, width, transform: `rotate(${turn}deg)`, filter: glow && `drop-shadow(0 18px 16px ${glow})` }}/>;
}

/** Biểu tượng kính bóng như ở Màn hình chính. */
type Tone = 'yellow' | 'blue' | 'violet' | 'mint' | 'coral' | 'ink' | 'pink';
function Gloss({ icon, tone, size, glyph }: { icon: LucideIcon; tone: Tone; size: number; glyph: number }) {
  return <span className={`ap-gloss ap-gloss-${tone}`} style={{ width: size, height: size }}><Icon of={icon} size={glyph} stroke={2.15}/><i/></span>;
}
function GlossBird({ size }: { size: number }) {
  return <span className="ap-gloss ap-gloss-yellow" style={{ width: size, height: size }}><i/><Art src={ART.birdFace}/></span>;
}

/* ---- Mẫu 387 · Biểu tượng bóng ---- */
function SignIn387({ data }: SignInProps) {
  return <Page id="387"><Top onBack={data.onBack}/>
    <div className="ap-cluster" aria-hidden="true"><Gloss icon={House} tone="blue" size={46} glyph={22}/><Gloss icon={ListChecks} tone="violet" size={54} glyph={26}/><GlossBird size={74}/><Gloss icon={Wallet} tone="mint" size={54} glyph={26}/><Gloss icon={Heart} tone="coral" size={46} glyph={22}/></div>
    <div className="ap-mid"><Hello/><p className="ap-sub">Một tài&nbsp;khoản cho mọi công&nbsp;cụ của bạn.</p></div>
    <div className="ap-panel"><Tabs data={data}/><Google data={data}/><div className="ap-or">hoặc sử dụng</div>
      <div className="ap-field"><div className="ap-input"><Gloss icon={Mail} tone="blue" size={38} glyph={19}/><span>ban@example.com</span></div></div>
      <div className="ap-field"><div className="ap-input"><Gloss icon={LockKeyhole} tone="violet" size={38} glyph={19}/><span>Nhập mật khẩu</span><EyeButton/></div></div>
      <div className="ap-ends"><PhoneLink data={data}/><Forgot data={data}/></div><Submit data={data}/></div>
    <Guest data={data}/></Page>;
}
function Account387({ data }: AccountProps) {
  const row = (icon: LucideIcon, tone: Tone, title: string, sub: string, onClick?: () => void, end?: null) =>
    <Row icon={icon} lead={<Gloss icon={icon} tone={tone} size={44} glyph={22}/>} title={title} sub={sub} onClick={onClick} end={end}/>;
  return <Page id="387" account><Top title="Tài khoản" onBack={data.onBack}/>
    <div className="ap-panel ap-who"><Avatar data={data} size={72}/><div><Name data={data}/><Chips data={data}/></div></div>
    <div className="ap-panel">{row(UserRound, 'yellow', ...MENU.profile, data.onProfile)}{row(FolderHeart, 'pink', ...MENU.saved, data.onSaved)}{row(CloudCheck, 'blue', ...MENU.data, data.onData)}</div>
    <div className="ap-panel">{row(KeyRound, 'violet', `Đăng nhập bằng ${data.provider}`, `Tham gia ${data.joined}`, undefined, null)}{row(Download, 'mint', 'Tải bản dữ liệu dự phòng', '', data.onExport)}{row(LogOut, 'ink', 'Đăng xuất', '', data.onLogout, null)}</div>
    <Foot/></Page>;
}

/* ---- Mẫu 393 · Ánh bạc ---- */
function SignIn393({ data }: SignInProps) {
  return <Page id="393">
    <div className="ap-hero"><Top onBack={data.onBack}/><Hello2/><p className="ap-sub">Đăng&nbsp;nhập để lưu và tiếp&nbsp;tục trên thiết&nbsp;bị khác.</p><Art src={ART.bird} className="ap-mascot"/></div>
    <div className="ap-sheet"><Tabs data={data}/><Google data={data}/><div className="ap-or">hoặc sử dụng</div><Methods data={data}/><Fields data={data}/><Submit data={data}/><Guest data={data}/></div></Page>;
}
function Account393({ data }: AccountProps) {
  const fact = (icon: LucideIcon, label: string, value: string) => <div><span className="ap-fact-icon"><Icon of={icon} size={16}/></span><dt>{label}</dt><dd>{value}</dd></div>;
  return <Page id="393" account>
    <div className="ap-hero"><Top title="Tài khoản" onBack={data.onBack}/></div>
    <div className="ap-panel"><div className="ap-profile"><span className="ap-photo"><Avatar data={data} size={62}/>{data.admin && <span className="ap-role">Admin</span>}</span><div><Name data={data}/></div></div>
      <dl className="ap-facts">{fact(KeyRound, 'Đăng nhập', data.provider)}{fact(CalendarDays, 'Tham gia', data.joined)}{fact(CloudCheck, 'Trạng thái', data.status)}</dl></div>
    <h2>Tài khoản của tôi</h2>
    <div className="ap-card"><MainRows data={data} tiles={['g', 'g', 'g']}/></div>
    <div className="ap-card"><BackupRow data={data} tile="g"/><LogoutRow data={data} tile="g"/></div><Foot/></Page>;
}

/* ---- Mẫu 414 · Dải màu ---- */
const RIBBONS: readonly [string, LucideIcon, number][] = [['#ff8574', Heart, 148], ['#ff8dba', NotebookPen, 196], ['#a78bff', ListChecks, 122], ['#6faaff', CalendarDays, 172], ['#5cc896', Wallet, 212], ['#ffcf1c', House, 140]];
const Ribbons = ({ scale = 1 }: { scale?: number }) => <div className="ap-ribbons" aria-hidden="true">{RIBBONS.map(([color, icon, height]) => <i key={color} style={{ height: Math.round(height * scale), background: color }}><Icon of={icon} size={18} stroke={2.2}/></i>)}</div>;
function SignIn414({ data }: SignInProps) {
  return <Page id="414"><Ribbons/><Top onBack={data.onBack}/><div className="ap-head"><Hello2/></div>
    <div className="ap-body"><Google data={data}/><div className="ap-or">hoặc sử dụng</div><Methods data={data}/><Fields data={data}/><Submit data={data}/><SignUp data={data}/><Guest data={data}/></div></Page>;
}
function Account414({ data }: AccountProps) {
  return <Page id="414" account><Ribbons scale={.94}/><Top title="Tài khoản" onBack={data.onBack}/><div className="ap-head"><Avatar data={data} size={72}/><Name data={data}/></div>
    <div className="ap-body"><Chips data={data}/><div className="ap-card ap-tinted"><MainRows data={data} tiles={['y', 'p', 'b']}/></div>
      <div className="ap-card"><Row icon={KeyRound} title={`Đăng nhập bằng ${data.provider}`} sub={`Tham gia ${data.joined}`} end={null}/><BackupRow data={data}/><LogoutRow data={data}/></div></div></Page>;
}

/* ---- Mẫu 419 · Bức tường biểu tượng ---- */
const WALL = [ART.calendar, ART.meal, ART.key, ART.saved, ART.health, ART.wallet, ART.birdFace, ART.shirt, ART.data, ART.profile, ART.backup, ART.room, ART.letter, ART.backpack, ART.night, ART.phoneLock, ART.house, ART.meal, ART.calendar, ART.key];
const WALL_COLORS = ['#ffd84a', '#ffc9dc', '#cfe0ff', '#d9cfff', '#c6edd8', '#ffd9c7', '#fff0ad'];
/** Năm cột ô màu, nghiêng 13 độ, tràn qua mép màn hình. */
function Wall({ tile, height, x, y }: { tile: number; height: number; x: number; y: number }) {
  return <div className="ap-wall" style={{ height }} aria-hidden="true"><div style={{ gridTemplateColumns: `repeat(5,${tile}px)`, transform: `translate(${x}px,${y}px) rotate(-13deg)` }}>
    {WALL.map((src, index) => <i key={index} style={{ background: WALL_COLORS[(index * 3 + Math.floor(index / 5)) % 7] }}><Art src={src} className={src === ART.birdFace ? 'ap-wall-bird' : undefined}/></i>)}</div></div>;
}
function SignIn419({ data }: SignInProps) {
  return <Page id="419"><Wall tile={106} height={292} x={-74} y={18}/><Top onBack={data.onBack}/>
    <div className="ap-block"><Hello/><p className="ap-sub">Mọi góc của cuộc sống, trong một tài&nbsp;khoản.</p><Group/><div className="ap-ends"><PhoneLink data={data}/><Forgot data={data}/></div><Submit data={data}/><div className="ap-or">hoặc</div><Google data={data}/><SignUp data={data}/><Guest data={data}/></div></Page>;
}
function Account419({ data }: AccountProps) {
  const tile = (src: string, color: string, top: string, bottom: string, onClick: () => void) => <button type="button" style={{ background: color }} onClick={onClick}><Art src={src}/>{top}<br/>{bottom}</button>;
  return <Page id="419" account><Wall tile={92} height={236} x={-40} y={4}/><Top title="Tài khoản" onBack={data.onBack}/>
    <div className="ap-mid"><Avatar data={data} size={108}/><Name data={data}/><Chips data={data}/></div>
    <div className="ap-block"><div className="ap-quad">{tile(ART.profile, '#e9e2ff', 'Hồ sơ', 'cá nhân', data.onProfile)}{tile(ART.saved, '#ffdfea', 'Nội dung', 'đã lưu', data.onSaved)}{tile(ART.data, '#dbe8ff', 'Dữ liệu', 'của tôi', data.onData)}{tile(ART.backup, '#fff0b8', 'Bản', 'dự phòng', data.onExport)}</div>
      <div className="ap-card"><Row icon={KeyRound} title="Đăng nhập bằng" end={<Value>{data.provider}</Value>}/><Row icon={CalendarDays} title="Tham gia" end={<Value>{data.joined}</Value>}/><LogoutRow data={data}/></div><Foot/></div></Page>;
}

/* ---- Mẫu 424 · Vòng chọn ---- */
const rad = (degrees: number) => degrees * Math.PI / 180;
/** Một múi của vòng: bán kính trong và ngoài, từ góc này đến góc kia (độ). Góc múi bo tròn nhờ nét viền dày. */
function wedge(cx0: number, cy0: number, inner: number, outer: number, from: number, to: number) {
  const round = 13, r0 = inner + round, r1 = outer - round, e0 = round / r0 * 180 / Math.PI, e1 = round / r1 * 180 / Math.PI;
  const at = (radius: number, angle: number) => `${(cx0 + radius * Math.cos(rad(angle))).toFixed(1)} ${(cy0 + radius * Math.sin(rad(angle))).toFixed(1)}`;
  return `M${at(r1, from + e1)}A${r1} ${r1} 0 0 1 ${at(r1, to - e1)}L${at(r0, to - e0)}A${r0} ${r0} 0 0 0 ${at(r0, from + e0)}Z`;
}
const Wedge = ({ d, color, lift }: { d: string; color: string; lift?: boolean }) => <path d={d} fill={color} stroke={color} strokeWidth={26} strokeLinejoin="round" transform={lift ? 'translate(0 9)' : undefined}/>;
/** 72 vạch như mặt đồng hồ, cứ 6 vạch có một vạch dài. */
function ticks(cx0: number, cy0: number, radius: number) {
  return Array.from({ length: 72 }, (_, k) => {
    const a = 2 * Math.PI * k / 72, end = radius + (k % 6 === 0 ? 9 : 5);
    return `M${(cx0 + radius * Math.cos(a)).toFixed(1)} ${(cy0 + radius * Math.sin(a)).toFixed(1)}L${(cx0 + end * Math.cos(a)).toFixed(1)} ${(cy0 + end * Math.sin(a)).toFixed(1)}`;
  }).join('');
}
const Ticks = ({ d }: { d: string }) => <path className="ap-ticks" d={d} fill="none" stroke="#b9c0ce" strokeWidth={1.6} strokeLinecap="round"/>;
const GAP = 2.4, SIGNIN_WEDGES = [150, 270, 30].map(from => wedge(207, 204, 74, 134, from + GAP, from + 120 - GAP)), SIGNIN_TICKS = ticks(207, 204, 140);
const ACCOUNT_WEDGES = ['#ffd93b', '#ffc0d6', '#bcd6ff', '#b5ead0', '#d5c8ff'].map((color, k) => ({ color, d: wedge(207, 268, 86, 178, -126 + 72 * k + GAP, -54 + 72 * k - GAP) })), ACCOUNT_TICKS = ticks(207, 268, 185);
/** Biểu tượng và tên nằm giữa một múi. */
function DialItem({ x, y, width = 88, icon, children, onClick }: { x: number; y: number; width?: number; icon: ReactNode; children: ReactNode; onClick?: () => void }) {
  const style = { left: Math.round(x - width / 2), top: Math.round(y - 31), width };
  return onClick ? <button type="button" className="ap-dial-item" style={style} onClick={onClick}>{icon}<b>{children}</b></button> : <div className="ap-dial-item" style={style}>{icon}<b>{children}</b></div>;
}
const dialIcon = (icon: LucideIcon) => <Icon of={icon} size={25} stroke={2.1}/>;
function SignIn424({ data }: SignInProps) {
  return <Page id="424"><svg className="ap-dial" width="414" height="360" viewBox="0 0 414 360" aria-hidden="true"><Ticks d={SIGNIN_TICKS}/><Wedge d={SIGNIN_WEDGES[0]} color="#ffffff"/><Wedge d={SIGNIN_WEDGES[1]} color="#ffffff"/><Wedge d={SIGNIN_WEDGES[2]} color="#ffd62f" lift/></svg>
    <Top onBack={data.onBack}/><span className="ap-dial-face"><Art src={ART.birdFace}/></span>
    <DialItem x={112.5} y={153.8} width={64} icon={<GoogleMark/>} onClick={data.onGoogle}>Google</DialItem><DialItem x={299.7} y={152.6} width={64} icon={dialIcon(Smartphone)} onClick={data.onPhone}>Số điện<br/>thoại</DialItem><DialItem x={207} y={318} icon={dialIcon(Mail)} onClick={data.onEmail}>Email</DialItem>
    <div className="ap-lower"><Hello/><Group/><ForgotRight data={data}/><Submit data={data}/><SignUp data={data}/><Guest data={data}/></div></Page>;
}
function Account424({ data }: AccountProps) {
  return <Page id="424" account><svg className="ap-dial" width="414" height="470" viewBox="0 0 414 470" aria-hidden="true"><Ticks d={ACCOUNT_TICKS}/>{ACCOUNT_WEDGES.map(item => <Wedge key={item.color} {...item}/>)}</svg>
    <Top title="Tài khoản" onBack={data.onBack}/><span className="ap-dial-face">{data.avatar}</span>
    <DialItem x={207} y={134} icon={dialIcon(UserRound)} onClick={data.onProfile}>Hồ sơ<br/>cá nhân</DialItem><DialItem x={333.4} y={226.9} icon={dialIcon(FolderHeart)} onClick={data.onSaved}>Nội dung<br/>đã lưu</DialItem>
    <DialItem x={285.2} y={375.6} icon={dialIcon(CloudCheck)} onClick={data.onData}>Dữ liệu<br/>của tôi</DialItem><DialItem x={128.8} y={375.6} icon={dialIcon(Download)} onClick={data.onExport}>Bản<br/>dự phòng</DialItem><DialItem x={80.6} y={226.9} icon={dialIcon(KeyRound)}>Đăng nhập<br/>{data.provider}</DialItem>
    <div className="ap-lower"><Name data={data}/><Chips data={data}/><div className="ap-pair"><div><small>Tham gia từ</small><b>{data.joined}</b></div><button type="button" onClick={data.onLogout}><Icon of={LogOut}/>Đăng xuất</button></div></div></Page>;
}

/* ---- Mẫu 425 · Widget nghiêng ---- */
type WidgetProps = { x: number; y: number; width?: number; height?: number; fill: string; edge: string; light?: boolean; children: ReactNode };
function Widget({ x, y, width = 152, height = 152, fill, edge, light, children }: WidgetProps) {
  return <div className={cx('ap-widget', light && 'ap-light')} style={{ left: x, top: y, width, height, background: fill, '--ap-edge': edge } as CSSProperties}>{children}</div>;
}
const YELLOW = 'linear-gradient(150deg,#ffe25a,#ffcb14)';
const DayWidget = ({ x, y, today }: { x: number; y: number; today: SignInPageData['today'] }) => <Widget x={x} y={y} fill="#fff" edge="#cfd6e8"><small>{today.weekday}</small><strong className="ap-widget-day">{today.day}</strong><span className="ap-widget-week">{[0, 1, 2, 3, 4, 5, 6].map(day => <i key={day} className={day === today.index ? 'ap-on' : undefined}/>)}</span></Widget>;
function SignIn425({ data }: SignInProps) {
  return <Page id="425"><div className="ap-scene" aria-hidden="true"><div className="ap-iso">
    <DayWidget x={0} y={0} today={data.today}/>
    <Widget x={172} y={0} fill={YELLOW} edge="#d79f00"><Icon of={Wallet} size={27} stroke={2.1}/><span className="ap-widget-bars">{[38, 62, 46, 84, 58].map(height => <i key={height} style={{ height: `${height}%` }}/>)}</span><b>Ví</b></Widget>
    <Widget x={344} y={0} fill="#ffc9dc" edge="#e393b2"><Art src={ART.meal} style={{ padding: 12 }}/></Widget>
    <Widget x={0} y={172} fill="linear-gradient(150deg,#9c82ff,#6a48ea)" edge="#4a2cc0" light>{[74, 56, 66].map((width, index) => <span key={width} className={cx('ap-widget-todo', index < 2 && 'ap-done')}>{index < 2 && <Icon of={Check} size={13} stroke={3.2}/>}<u style={{ width }}/></span>)}<b>Việc</b></Widget>
    <Widget x={172} y={172} fill="linear-gradient(145deg,#fff06b,#ffc400 56%,#ff9a00)" edge="#d98600"><Art src={ART.birdFace} className="ap-bird"/></Widget>
    <Widget x={344} y={172} fill="#bdeed5" edge="#7cc7a1"><Art src={ART.key} style={{ padding: 18 }}/></Widget></div></div>
    <Top onBack={data.onBack}/><div className="ap-lower"><Hello/><p className="ap-sub">Lịch, ví và việc của bạn đang chờ.</p><Group/><ForgotRight data={data}/><Submit data={data}/><Duo data={data}/><SignUp data={data}/><Guest data={data}/></div></Page>;
}
function Account425({ data }: AccountProps) {
  const art = (src: string) => <Art src={src} style={{ padding: 14 }}/>;
  return <Page id="425" account><div className="ap-scene" aria-hidden="true"><div className="ap-iso">
    <Widget x={0} y={0} width={324} height={140} fill={YELLOW} edge="#d79f00"><span className="ap-widget-photo">{data.avatar}</span><span className="ap-widget-name"><strong>{data.name}</strong>{data.admin && <em>Admin</em>}</span></Widget>
    <Widget x={344} y={-6} fill="#ffc9dc" edge="#e393b2">{art(ART.saved)}</Widget><Widget x={0} y={160} fill="#d9e6ff" edge="#9fb9ea">{art(ART.data)}</Widget>
    <DayWidget x={172} y={160} today={data.today}/><Widget x={344} y={166} fill="#e3dbff" edge="#b09ce8">{art(ART.backup)}</Widget></div></div>
    <Top title="Tài khoản" onBack={data.onBack}/><div className="ap-lower"><div className="ap-name"><div><Name data={data}/></div><StatusChip data={data}/></div>
      <div className="ap-card"><MainRows data={data} tiles={['y', 'p', 'b']}/></div><SessionCard data={data}/></div></Page>;
}

/* ---- Mẫu 429 · Tia sáng ---- */
function SignIn429({ data }: SignInProps) {
  return <Page id="429"><Top onBack={data.onBack}/><div className="ap-badge"><GlossBird size={92}/></div><div className="ap-greet"><Hello2/></div>
    <div className="ap-form ap-lit"><div className="ap-line ap-focus"><Icon of={Mail}/><span>Email của bạn</span></div><div className="ap-line"><Icon of={LockKeyhole}/><span>Mật khẩu</span><EyeButton/></div>
      <ForgotRight data={data}/><Submit data={data}/><Duo data={data} className="ap-duo-dark"/></div><SignUp data={data}/><Guest data={data}/></Page>;
}
function Account429({ data }: AccountProps) {
  const tile = (icon: LucideIcon, title: string, sub: string, color: string, onClick: () => void) => <button type="button" className="ap-glow-tile" style={{ '--ap-glow': color } as CSSProperties} onClick={onClick}><Icon of={icon} size={24}/><strong>{title}</strong><small>{sub}</small></button>;
  return <Page id="429" account><Top title="Tài khoản" onBack={data.onBack}/><div className="ap-badge"><span className="ap-badge-photo">{data.avatar}</span></div><div className="ap-greet"><Name data={data}/><Chips data={data}/></div>
    <div className="ap-tiles">{tile(UserRound, MENU.profile[0], 'Tên, avatar, giới thiệu', '#ffd84a', data.onProfile)}{tile(FolderHeart, MENU.saved[0], 'Điều bạn quan tâm', '#ff8dba', data.onSaved)}{tile(CloudCheck, MENU.data[0], MENU.data[1], '#7fb2ff', data.onData)}{tile(Download, 'Bản dự phòng', 'Tải dữ liệu về máy', '#6fdca6', data.onExport)}</div>
    <div className="ap-list ap-lit"><ProviderRow data={data}/><LogoutRow data={data}/></div></Page>;
}

/* ---- Mẫu 434 · Thẻ ánh cầu vồng ---- */
const HOUSE_PRINT = 'M10 22 21 12 32 22M13 20V33H29V20M19 33V26H23V33';
/** Mã riêng cho màu chuyển trong SVG, vì một trang có thể vẽ cùng mẫu nhiều lần. */
const useSvgId = () => 'ap' + useId().replace(/[^\w-]/g, '');
function Foil({ children }: { children: ReactNode }) {
  const id = useSvgId();
  return <><div className="ap-foil-glow"/><div className="ap-foil"><i className="ap-foil-color"/>
    <svg className="ap-foil-print" width="100%" height="100%" aria-hidden="true"><defs><pattern id={id} width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)"><g fill="none" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path transform="translate(1 1.2)" stroke="#6b54a6" strokeOpacity=".28" d={HOUSE_PRINT}/><path stroke="#fff" strokeOpacity=".78" d={HOUSE_PRINT}/></g></pattern></defs><rect width="100%" height="100%" fill={`url(#${id})`}/></svg>
    <i className="ap-foil-lines"/><i className="ap-foil-shine"/><div className="ap-foil-text ap-foil-brand"><Icon of={House} stroke={2.3}/>Tôi Tự Lập</div>{children}<i className="ap-foil-edge"/></div></>;
}
function SignIn434({ data }: SignInProps) {
  return <Page id="434"><Top onBack={data.onBack}/><Foil><Art src={ART.bird} className="ap-foil-bird"/><div className="ap-foil-text ap-foil-title"><Hello2/></div></Foil>
    <div className="ap-lower"><Group/><ForgotRight data={data}/><Submit data={data}/><Duo data={data}/><SignUp data={data}/><Guest data={data}/></div></Page>;
}
function Account434({ data }: AccountProps) {
  return <Page id="434" account><Top title="Tài khoản" onBack={data.onBack}/><Foil><span className="ap-foil-photo">{data.avatar}</span><Chips data={data}/><div className="ap-foil-text ap-foil-title"><Name data={data}/></div></Foil>
    <div className="ap-lower"><div className="ap-card"><MainRows data={data} tiles={['v', 'p', 'b']}/></div><SessionCard data={data}/></div></Page>;
}

/* ---- Mẫu 435 · Sân khấu 3D ---- */
/** Bục tròn hai bậc. hole: miệng bục để Cò Vàng nhô lên. */
function Stage({ hole }: { hole?: boolean }) {
  const id = useSvgId(), url = (part: string) => `url(#${id}${part})`;
  const across = (part: string, stops: [number, string][]) => <linearGradient id={id + part} x1="0" x2="1">{stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color}/>)}</linearGradient>;
  const down = (part: string, from: string, to: string) => <linearGradient id={id + part} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={from}/><stop offset="1" stopColor={to}/></linearGradient>;
  return <svg className="ap-stage" viewBox="0 0 414 360" width="414" height="360" aria-hidden="true"><defs>
    {across('a', [[0, '#ffb48e'], [.3, '#fff1e2'], [.62, '#ffd9bf'], [1, '#f08f6d']])}{across('b', [[0, '#ff9a78'], [.32, '#ffdcc6'], [.65, '#ffb898'], [1, '#dd7257']])}{down('c', '#a23b2c', '#e57a58')}{down('d', '#ffe3d0', '#fff9f2')}
    <radialGradient id={id + 'e'}><stop offset="0" stopColor="#b3402c" stopOpacity=".42"/><stop offset="1" stopColor="#b3402c" stopOpacity="0"/></radialGradient></defs>
    <ellipse cx="207" cy="346" rx="210" ry="30" fill={url('e')}/><path d="M29 296V322A178 34 0 0 0 385 322V296Z" fill={url('b')}/><ellipse cx="207" cy="296" rx="178" ry="34" fill={url('d')}/><ellipse cx="207" cy="296" rx="140" ry="25" fill="#ec8b6a" opacity=".32"/>
    <path d="M77 250V286A130 26 0 0 0 337 286V250Z" fill={url('a')}/><ellipse cx="207" cy="250" rx="130" ry="26" fill={url('d')}/>{hole && <ellipse cx="207" cy="250" rx="94" ry="19" fill={url('c')}/>}</svg>;
}
/** Đồ vật bay quanh: càng xa càng mờ. */
function Float({ src, x, y, width, turn, blur = 0 }: { src: string; x: number; y: number; width: number; turn: number; blur?: number }) {
  return <Art src={src} className="ap-float" style={{ left: x, top: y, width, transform: `rotate(${turn}deg)`, filter: `drop-shadow(0 12px 12px #a53f2a3d)${blur ? ` blur(${blur}px)` : ''}` }}/>;
}
function SignIn435({ data }: SignInProps) {
  return <Page id="435"><i className="ap-sun"/><Float src={ART.key} x={26} y={96} width={72} turn={-10}/><Float src={ART.saved} x={316} y={84} width={78} turn={12}/><Float src={ART.calendar} x={330} y={176} width={50} turn={-8} blur={1.2}/><Float src={ART.profile} x={36} y={190} width={50} turn={10} blur={1.2}/>
    <Stage hole/><Art src={ART.birdHello} className="ap-stage-bird"/><Float src={ART.data} x={-48} y={226} width={118} turn={-16} blur={5}/><Float src={ART.backup} x={336} y={232} width={128} turn={10} blur={5}/>
    <Top onBack={data.onBack}/><div className="ap-glass"><Hello/><Group/><ForgotRight data={data}/><Submit data={data}/><Duo data={data}/></div><SignUp data={data}/><Guest data={data}/></Page>;
}
function Account435({ data }: AccountProps) {
  const tile = (src: string, title: string, sub: string, onClick: () => void) => <button type="button" className="ap-art-tile" onClick={onClick}><Art src={src}/><span><strong>{title}</strong><small>{sub}</small></span></button>;
  return <Page id="435" account><i className="ap-sun"/><Float src={ART.key} x={30} y={92} width={70} turn={-10}/><Float src={ART.calendar} x={314} y={84} width={74} turn={10}/><Float src={ART.meal} x={334} y={176} width={50} turn={-8} blur={1.2}/><Float src={ART.night} x={34} y={186} width={52} turn={8} blur={1.2}/>
    <Stage/><span className="ap-coin"><span>{data.avatar}</span></span><Float src={ART.letter} x={-48} y={226} width={118} turn={-16} blur={5}/><Float src={ART.phoneLock} x={340} y={228} width={120} turn={14} blur={5}/>
    <Top title="Tài khoản" onBack={data.onBack}/><div className="ap-glass"><div className="ap-who"><Name data={data}/><Chips data={data}/></div>
      <div className="ap-tiles">{tile(ART.profile, MENU.profile[0], 'Tên, avatar', data.onProfile)}{tile(ART.saved, MENU.saved[0], 'Điều bạn thích', data.onSaved)}{tile(ART.data, MENU.data[0], 'Quản lý, xuất', data.onData)}{tile(ART.backup, 'Bản dự phòng', 'Tải về máy', data.onExport)}</div>
      <SessionBar data={data}/></div></Page>;
}

/* ---- Mẫu 437 · Ống màu 3D ---- */
// Ống và bốn ô biểu tượng nằm sẵn trong ảnh; chữ và nút là HTML đặt đúng chỗ trên ảnh.
function SignIn437({ data }: SignInProps) {
  return <Page id="437"><Art src={ART.birdHello} className="ap-tube-bird"/><i className="ap-tube-plate"/><Art src={RENDER.tubesSignIn} className="ap-tubes"/><Top onBack={data.onBack}/>
    <div className="ap-tube-form"><Hello/><Group/><ForgotRight data={data}/><Submit data={data}/><Duo data={data}/><SignUp data={data}/></div><Guest data={data}/></Page>;
}
function Account437({ data }: AccountProps) {
  const item = (x: number, top: string, bottom: string, onClick: () => void) => <button type="button" className="ap-tube-item" style={{ left: x - 48 }} onClick={onClick}><b>{top}<br/>{bottom}</b></button>;
  return <Page id="437" account><span className="ap-tube-photo">{data.avatar}</span><Art src={RENDER.tubesAccount} className="ap-tubes"/><Top title="Tài khoản" onBack={data.onBack}/>
    <div className="ap-tube-name"><Name data={data}/><Chips data={data}/></div>
    {item(62, 'Hồ sơ', 'cá nhân', data.onProfile)}{item(159, 'Nội dung', 'đã lưu', data.onSaved)}{item(255, 'Dữ liệu', 'của tôi', data.onData)}{item(352, 'Bản', 'dự phòng', data.onExport)}
    <div className="ap-card"><Row icon={KeyRound} title="Đăng nhập bằng" end={<Value>{data.provider}</Value>}/><Row icon={CalendarDays} title="Tham gia" end={<Value>{data.joined}</Value>}/><LogoutRow data={data}/></div></Page>;
}

/* ---- Mẫu 439 · Khối lập phương ---- */
function SignIn439({ data }: SignInProps) {
  return <Page id="439"><Art src={RENDER.cubesSignIn} className="ap-cubes"/><Top onBack={data.onBack}/>
    <div className="ap-lower"><Hello/><Group/><ForgotRight data={data}/><Submit data={data}/><Duo data={data}/><SignUp data={data}/><Guest data={data}/></div></Page>;
}
function Account439({ data }: AccountProps) {
  // Nhãn nằm dưới khối của nó; vùng chạm của nhãn trùm lên cả khối.
  const label = (x: number, y: number, name: string, onClick: () => void) => <button type="button" className="ap-cube-label" style={{ left: x, top: y }} onClick={onClick}>{name}</button>;
  return <Page id="439" account><Art src={RENDER.cubesAccount} className="ap-cubes"/><span className="ap-cube-photo">{data.avatar}</span><Top title="Tài khoản" onBack={data.onBack}/>
    {label(84, 137, MENU.profile[0], data.onProfile)}{label(330, 137, MENU.saved[0], data.onSaved)}{label(84, 286, MENU.data[0], data.onData)}{label(330, 286, 'Bản dự phòng', data.onExport)}
    <div className="ap-lower"><Name data={data}/><Chips data={data}/><div className="ap-card"><ProviderRow data={data}/><LogoutRow data={data}/></div></div></Page>;
}

/* ---- Mẫu 443 · Vòng thẻ 3D ---- */
type SlideProps = {
  /** Vị trí ngang, độ sâu và góc xoay của thẻ trong vòng; thẻ đang chọn đứng ở giữa và gần nhất. */
  x: number; depth: number; turn: number; width?: number; height?: number; fade?: number;
  fill: string; art: ReactNode; title: string; sub: string;
  /** Tên đầy đủ khi chữ trên thẻ đã rút gọn. */
  name?: string;
  /** Không có thao tác thì thẻ chỉ để trang trí. */
  onClick?: () => void;
};
/** Một tấm thẻ và bóng của nó trên mặt sàn. */
function Slide({ x, depth, turn, width = 150, height = 196, fade, fill, art, title, sub, name, onClick }: SlideProps) {
  const className = cx('ap-slide-card', x > 0 && 'ap-slide-right', height < 200 && 'ap-slide-low'), style = { width, height, background: fill };
  const face = <>{art}<span className="ap-slide-text"><strong>{title}</strong><small>{sub}</small></span></>;
  return <div className="ap-slide" style={{ width, marginLeft: -width / 2, opacity: fade, transform: `translateX(${x}px) translateZ(${depth}px) rotateY(${turn}deg)` }} aria-hidden={onClick ? undefined : true}>
    {onClick ? <button type="button" className={className} style={style} aria-label={name} onClick={onClick}>{face}</button> : <div className={className} style={style}>{face}</div>}
    <div className="ap-slide-mirror" aria-hidden="true"><div className={className} style={style}>{art}</div></div></div>;
}
const slideArt = (src: string) => <Art src={src} className="ap-slide-art"/>;
const Dots = ({ count, on }: { count: number; on: number }) => <div className="ap-dots" aria-hidden="true">{Array.from({ length: count }, (_, index) => <i key={index} className={index === on ? 'ap-on' : undefined}/>)}</div>;
function SignIn443({ data }: SignInProps) {
  return <Page id="443"><div className="ap-slides">
    <Slide x={-152} depth={-120} turn={40} fade={.96} fill="linear-gradient(160deg,#fff,#eef1ff)" art={<GoogleMark/>} title="Google" sub="Một chạm là vào" onClick={data.onGoogle}/>
    <Slide x={152} depth={-120} turn={-40} fade={.96} fill="linear-gradient(160deg,#bfe0ff,#6aa8ff)" art={slideArt(ART.phoneLock)} title="Số điện thoại" sub="Mã qua tin nhắn" onClick={data.onPhone}/>
    <Slide x={0} depth={40} turn={0} width={164} height={212} fill="linear-gradient(160deg,#ffe97a,#ffc414)" art={slideArt(ART.letter)} title="Email" sub="Email và mật khẩu" onClick={data.onEmail}/></div>
    <Top onBack={data.onBack}/><Dots count={3} on={1}/><div className="ap-lower"><Hello/><Group/><ForgotRight data={data}/><Submit data={data}/><SignUp data={data}/><Guest data={data}/></div></Page>;
}
function Account443({ data }: AccountProps) {
  return <Page id="443" account><div className="ap-slides">
    <Slide x={-226} depth={-330} turn={58} fade={.9} fill="linear-gradient(160deg,#ffe27a,#ffbf14)" art={slideArt(ART.backup)} title="Dự phòng" sub="Tải về máy"/>
    <Slide x={226} depth={-330} turn={-58} fade={.9} fill="linear-gradient(160deg,#d9ccff,#a78bff)" art={slideArt(ART.key)} title={data.provider} sub="Cách đăng nhập"/>
    <Slide x={-150} depth={-130} turn={40} width={158} height={206} fill="linear-gradient(160deg,#ffd0e2,#ff93bb)" art={slideArt(ART.saved)} title="Đã lưu" sub="Điều bạn thích" name={MENU.saved[0]} onClick={data.onSaved}/>
    <Slide x={150} depth={-130} turn={-40} width={158} height={206} fill="linear-gradient(160deg,#c4dcff,#74a9ff)" art={slideArt(ART.data)} title="Dữ liệu" sub="Quản lý, xuất" name={MENU.data[0]} onClick={data.onData}/>
    <Slide x={0} depth={40} turn={0} width={180} height={238} fill="linear-gradient(170deg,#fff,#f3f5ff)" art={<span className="ap-slide-photo">{data.avatar}</span>} title={MENU.profile[0]} sub="Tên, avatar, giới thiệu" onClick={data.onProfile}/></div>
    <Top title="Tài khoản" onBack={data.onBack}/><Dots count={5} on={2}/><div className="ap-lower"><Name data={data}/><Chips data={data}/><div className="ap-card"><BackupRow data={data}/></div><SessionBar data={data}/></div></Page>;
}

/* ---- Mẫu 452 · Bóng bay ---- */
/** Một quả bóng, đặt theo tâm. Quả ở xa thì mờ. */
function Balloon({ src, x, y, width, turn, blur = 0 }: { src: string; x: number; y: number; width: number; turn: number; blur?: number }) {
  return <Art src={src} className="ap-balloon" style={{ left: x - width / 2, top: y - width / 2, width, transform: `rotate(${turn}deg)`, filter: `drop-shadow(0 14px 14px #a33a6b38)${blur ? ` blur(${blur}px)` : ''}` }}/>;
}
/** Dây bóng: chỗ buộc và độ cong, tất cả chụm dần về giữa. */
const STRINGS = ([[82, 212, 6], [334, 212, -6], [207, 199, 0], [80, 112, 8], [366, 104, -10]] as const)
  .map(([x, y, bend]) => `M${x} ${y}C${x + bend} ${y + 50} ${(207 + (x - 207) * .55 - bend).toFixed(1)} 290 ${(207 + (x - 207) * .34).toFixed(1)} 360`).join('');
function SignIn452({ data }: SignInProps) {
  return <Page id="452"><svg className="ap-strings" width="414" height="360" viewBox="0 0 414 360" aria-hidden="true"><path d={STRINGS} fill="none" stroke="#c98aa8" strokeWidth="1.4" strokeLinecap="round"/></svg>
    <Balloon src={RENDER.heart} x={80} y={196} width={126} turn={-13}/><Balloon src={RENDER.star} x={338} y={192} width={122} turn={14}/><Balloon src={RENDER.cloud} x={356} y={84} width={96} turn={6}/><Balloon src={RENDER.key} x={104} y={84} width={98} turn={-8}/><Balloon src={RENDER.house} x={208} y={176} width={196} turn={2}/>
    <Top onBack={data.onBack}/><div className="ap-sheet"><Hello/><Group/><ForgotRight data={data}/><Submit data={data}/><Duo data={data}/><SignUp data={data}/><Guest data={data}/></div></Page>;
}
function Account452({ data }: AccountProps) {
  const tile = (src: string, color: string, title: string, sub: string, onClick: () => void) => <button type="button" className="ap-balloon-tile" style={{ background: color }} onClick={onClick}><Art src={src}/><strong>{title}</strong><small>{sub}</small></button>;
  return <Page id="452" account><Balloon src={RENDER.star} x={62} y={136} width={86} turn={-16}/><Balloon src={RENDER.house} x={352} y={130} width={96} turn={12}/><Balloon src={RENDER.check} x={330} y={226} width={54} turn={10} blur={1.2}/><Balloon src={RENDER.key} x={70} y={214} width={58} turn={-20} blur={1.2}/><Balloon src={RENDER.cloud} x={128} y={62} width={60} turn={-6} blur={1.2}/><Balloon src={RENDER.heart} x={284} y={60} width={54} turn={12} blur={1.2}/>
    <span className="ap-balloon-photo">{data.avatar}</span><Top title="Tài khoản" onBack={data.onBack}/><div className="ap-lower"><Name data={data}/><Chips data={data}/>
      <div className="ap-tiles">{tile(RENDER.user, '#ece6ff', MENU.profile[0], 'Tên, avatar', data.onProfile)}{tile(RENDER.heart, '#ffe1ec', MENU.saved[0], 'Điều bạn thích', data.onSaved)}{tile(RENDER.folder, '#e0ecff', MENU.data[0], 'Quản lý, xuất', data.onData)}{tile(RENDER.download, '#d9f5e7', 'Bản dự phòng', 'Tải về máy', data.onExport)}</div>
      <SessionBar data={data}/></div></Page>;
}

/* ---- Mẫu 459 · Lông xù ---- */
function SignIn459({ data }: SignInProps) {
  return <Page id="459"><Piece src={RENDER.furCloud} x={346} y={86} width={116} turn={6}/><Piece src={RENDER.furKey} x={82} y={98} width={108} turn={-10}/><Piece src={RENDER.furHeart} x={72} y={214} width={118} turn={-12}/><Piece src={RENDER.furStar} x={346} y={204} width={116} turn={12}/><Piece src={RENDER.furHouse} x={208} y={164} width={216} turn={2}/>
    <Top onBack={data.onBack}/><div className="ap-lower"><Hello/><Group/><ForgotRight data={data}/><div className="ap-fur-cta"><Art src={RENDER.furButton}/><Submit data={data}/></div><Duo data={data}/><SignUp data={data}/><Guest data={data}/></div></Page>;
}
function Account459({ data }: AccountProps) {
  const tile = (src: string, color: string, title: string, sub: string, onClick: () => void) => <button type="button" className="ap-fur-tile" style={{ background: color }} onClick={onClick}><Art src={src}/><strong>{title}</strong><small>{sub}</small></button>;
  return <Page id="459" account><Piece src={RENDER.furCloud} x={346} y={96} width={72} turn={6}/><Piece src={RENDER.furStar} x={66} y={174} width={62} turn={-12}/><Piece src={RENDER.furHeart} x={348} y={196} width={56} turn={14}/>
    <span className="ap-fur-photo">{data.avatar}</span><Art src={RENDER.furRing} className="ap-fur-ring"/><Top title="Tài khoản" onBack={data.onBack}/><div className="ap-lower"><Name data={data}/><Chips data={data}/>
      <div className="ap-tiles">{tile(RENDER.furUser, '#eee6ff', MENU.profile[0], 'Tên, avatar', data.onProfile)}{tile(RENDER.furHeart, '#ffe3ee', MENU.saved[0], 'Điều bạn thích', data.onSaved)}{tile(RENDER.furFolder, '#e0edff', MENU.data[0], 'Quản lý, xuất', data.onData)}{tile(RENDER.furDownload, '#d9f6e8', 'Bản dự phòng', 'Tải về máy', data.onExport)}</div>
      <SessionBar data={data}/></div></Page>;
}

/* ---- Mẫu 463 · Máy ảnh lấy liền ---- */
// Khe nhả ảnh nằm sẵn trong hình máy; tấm giấy là HTML đặt khít vào khe nên chữ luôn sắc nét và bấm được.
function SignIn463({ data }: SignInProps) {
  return <Page id="463"><Art src={RENDER.cameraSignIn} className="ap-cam"/><div className="ap-cam-paper"><Hello/><Group/><ForgotRight data={data}/><Submit data={data}/><Duo data={data}/><SignUp data={data}/></div><Top onBack={data.onBack}/><Guest data={data}/></Page>;
}
function Account463({ data }: AccountProps) {
  const tones = [['#ffe06a', '#4a3500'], ['#ffc3da', '#8f1450'], ['#bfdcff', '#0f4aa0'], ['#bdeed6', '#0c5a36']];
  return <Page id="463" account><Art src={RENDER.cameraAccount} className="ap-cam"/><Top title="Tài khoản" onBack={data.onBack}/>
    <div className="ap-lower"><div className="ap-cam-print"><span className="ap-cam-photo">{data.avatar}</span><h1>{data.name}</h1></div><p>{data.contact}</p><Chips data={data}/>
      <div className="ap-cam-menu">{shortMenu(data).map(([icon, top, bottom, onClick], index) => <button key={bottom} type="button" onClick={onClick}><span style={{ background: tones[index][0], color: tones[index][1] }}><Icon of={icon} size={23} stroke={2.1}/></span><b>{top}<br/>{bottom}</b></button>)}</div>
      <SessionBar data={data}/></div></Page>;
}

/* ---- Mẫu 467 · Thuỷ tinh màu ---- */
function SignIn467({ data }: SignInProps) {
  return <Page id="467"><Piece src={RENDER.glassCloud} x={334} y={92} width={124} turn={5} glow="#6aa8ff66"/><Piece src={RENDER.glassStar} x={72} y={112} width={104} turn={-12} glow="#ff5a3659"/><Piece src={RENDER.glassHouse} x={207} y={164} width={208} glow="#ff9d0073"/><Piece src={RENDER.glassHeart} x={88} y={222} width={126} turn={-10} glow="#f0327e66"/><Piece src={RENDER.glassKey} x={336} y={214} width={118} turn={6} glow="#ff8a0059"/><Piece src={RENDER.glassCheck} x={268} y={262} width={74} turn={8} glow="#12b57366"/>
    <Top onBack={data.onBack}/><div className="ap-lower"><Hello/><Group/><ForgotRight data={data}/><Submit data={data}/><Duo data={data}/><SignUp data={data}/><Guest data={data}/></div></Page>;
}
function Account467({ data }: AccountProps) {
  const item = (src: string, color: string, glow: string, title: string, sub: string, onClick: () => void) => <button type="button" className="ap-glass-row" style={{ background: color }} onClick={onClick}><Art src={src} style={{ filter: `drop-shadow(0 10px 9px ${glow})` }}/><span><strong>{title}</strong><small>{sub}</small></span><Icon of={ChevronRight}/></button>;
  return <Page id="467" account><Piece src={RENDER.glassStar} x={62} y={128} width={62} turn={-14} glow="#ff5a3659"/><Piece src={RENDER.glassCloud} x={356} y={120} width={74} turn={6} glow="#6aa8ff66"/>
    <div className="ap-glass-frame"><span className="ap-glass-photo">{data.avatar}</span></div><Top title="Tài khoản" onBack={data.onBack}/><div className="ap-lower"><Name data={data}/><Chips data={data}/>
      {item(RENDER.glassUser, '#f1ebff', '#6a35ec59', MENU.profile[0], MENU.profile[1], data.onProfile)}{item(RENDER.glassHeart, '#ffe8f1', '#f0327e59', MENU.saved[0], 'Những điều bạn quan tâm', data.onSaved)}{item(RENDER.glassFolder, '#e6efff', '#2467f059', MENU.data[0], MENU.data[1], data.onData)}{item(RENDER.glassDownload, '#e1f8ec', '#0fa56b59', 'Bản dự phòng', 'Tải dữ liệu về máy', data.onExport)}
      <SessionBar data={data}/></div></Page>;
}

/* ---- Mẫu 472 · Thêu trên vải jean ---- */
/** Nền vải: ô dệt nhỏ lặp lại, phủ lớp loang sáng tối và một lớp xanh đậm cho chữ dễ đọc. */
const Denim = () => <i className="ap-denim" style={{ backgroundImage: `linear-gradient(#08183c8c,#08183c8c),url("${RENDER.denimShade}"),url("${RENDER.denimWeave}")` }}/>;
function SignIn472({ data }: SignInProps) {
  return <Page id="472"><Denim/><Piece src={RENDER.patchKey} x={56} y={128} width={78} turn={-12}/><Piece src={RENDER.patchHeart} x={66} y={232} width={86} turn={8}/><Piece src={RENDER.patchSun} x={356} y={124} width={82} turn={10}/><Piece src={RENDER.patchHouse} x={350} y={228} width={88} turn={-8}/><Piece src={RENDER.patchBird} x={207} y={170} width={204} turn={-4}/>
    <Top onBack={data.onBack}/><div className="ap-cloth"><Hello/><Group/><ForgotRight data={data}/><Submit data={data}/><Duo data={data}/><SignUp data={data}/></div><Guest data={data}/></Page>;
}
function Account472({ data }: AccountProps) {
  const patches = [[RENDER.patchUser, -5], [RENDER.patchHeart, 4], [RENDER.patchFolder, -3], [RENDER.patchDownload, 6]] as const;
  return <Page id="472" account><Denim/><Piece src={RENDER.patchSun} x={58} y={166} width={62} turn={-12}/><Piece src={RENDER.patchKey} x={356} y={160} width={62} turn={12}/>
    <span className="ap-patch-photo">{data.avatar}</span><Art src={RENDER.patchRing} className="ap-patch-ring"/><Top title="Tài khoản" onBack={data.onBack}/><div className="ap-lower"><Name data={data}/><Chips data={data}/>
      <div className="ap-patch-menu">{shortMenu(data).map(([, top, bottom, onClick], index) => <button key={bottom} type="button" onClick={onClick}><Art src={patches[index][0]} style={{ transform: `rotate(${patches[index][1]}deg)` }}/><b>{top}<br/>{bottom}</b></button>)}</div>
      <SessionBar data={data}/></div></Page>;
}

/* ---- Mẫu 478 · Chrome lỏng ---- */
function SignIn478({ data }: SignInProps) {
  return <Page id="478"><Art src={RENDER.chromeSignIn} className="ap-chrome"/><Top onBack={data.onBack}/>
    <div className="ap-chrome-card"><Hello/><Group/><ForgotRight data={data}/><Submit data={data}/><Duo data={data}/><SignUp data={data}/><Guest data={data}/></div></Page>;
}
function Account478({ data }: AccountProps) {
  return <Page id="478" account><span className="ap-chrome-photo">{data.avatar}</span><Art src={RENDER.chromeAccount} className="ap-chrome"/><Top title="Tài khoản" onBack={data.onBack}/>
    <div className="ap-lower"><Name data={data}/><Chips data={data}/>
      <div className="ap-chrome-menu">{shortMenu(data).map(([icon, top, bottom, onClick]) => <button key={bottom} type="button" onClick={onClick}><span><Art src={RENDER.chromePearl}/><Icon of={icon} size={28} stroke={2.1}/></span><b>{top}<br/>{bottom}</b></button>)}</div>
      <SessionFacts data={data}/></div></Page>;
}

/* ---- Mẫu 488 · Chậu cây ---- */
function SignIn488({ data }: SignInProps) {
  return <Page id="488"><Art src={RENDER.plantsSignIn} className="ap-plants"/><Top onBack={data.onBack}/>
    <div className="ap-lower"><Hello/><Group/><ForgotRight data={data}/><Submit data={data}/><Duo data={data}/><SignUp data={data}/><Guest data={data}/></div></Page>;
}
function Account488({ data }: AccountProps) {
  // Biểu tượng nằm trên thân chậu, thẻ tên treo dưới kệ; vùng chạm của thẻ trùm lên cả chậu.
  const pots = [[47, '#4a3500', '#e0a400'], [154, '#5a0b32', '#ec4f86'], [260, '#04214f', '#2f7df0'], [367, '#043b26', '#199a63']] as const, menu = shortMenu(data);
  return <Page id="488" account><span className="ap-plant-photo">{data.avatar}</span><Top title="Tài khoản" onBack={data.onBack}/><div className={cx('ap-plant-name', data.name.length > 22 && 'is-long')}><Name data={data}/><Chips data={data}/></div><Art src={RENDER.plantsAccount} className="ap-plants"/>
    {pots.map(([x, color], index) => <span key={x} className="ap-pot" style={{ left: x, color }}><Icon of={menu[index][0]} size={29} stroke={2.2}/></span>)}
    <div className="ap-plant-tags">{menu.map(([, top, bottom, onClick], index) => <button key={bottom} type="button" onClick={onClick}><i style={{ background: pots[index][2] }}/><b>{top}<br/>{bottom}</b></button>)}</div>
    <div className="ap-lower"><SessionFacts data={data}/></div></Page>;
}

/* ---- Mẫu 490 · Kẹo dẻo ---- */
/** Hình kẹo và vệt màu phía sau: cùng một hình, làm mờ rồi dịch xuống như ánh sáng xuyên qua kẹo. */
const Gummy = ({ src, className }: { src: string; className: string }) => <><Art src={src} className={cx(className, 'ap-gummy-light')}/><Art src={src} className={className}/></>;
function SignIn490({ data }: SignInProps) {
  return <Page id="490"><Gummy src={RENDER.gummySignIn} className="ap-gummy"/><Top onBack={data.onBack}/>
    <div className="ap-lower"><Hello/><Group/><ForgotRight data={data}/><Submit data={data}/><Duo data={data}/><SignUp data={data}/><Guest data={data}/></div></Page>;
}
function Account490({ data }: AccountProps) {
  const tile = (tone: string, src: string, title: string, sub: string, onClick: () => void) => <button type="button" className={`ap-gummy-tile ap-gummy-${tone}`} onClick={onClick}><strong>{title}</strong><small>{sub}</small><Art src={src}/></button>;
  return <Page id="490" account><Piece src={RENDER.gummyHeart} x={54} y={124} width={64} turn={-12}/><Piece src={RENDER.gummyCloud} x={362} y={122} width={72} turn={8}/><Piece src={RENDER.gummyDownload} x={356} y={216} width={52} turn={12}/><Piece src={RENDER.gummyUser} x={54} y={220} width={48} turn={-8}/>
    <span className="ap-gummy-photo">{data.avatar}</span><Gummy src={RENDER.gummyRing} className="ap-gummy-ring"/><Top title="Tài khoản" onBack={data.onBack}/><div className="ap-lower"><Name data={data}/><Chips data={data}/>
      <div className="ap-tiles">{tile('yellow', RENDER.gummyUser, MENU.profile[0], 'Tên, avatar', data.onProfile)}{tile('pink', RENDER.gummyHeart, MENU.saved[0], 'Điều bạn thích', data.onSaved)}{tile('blue', RENDER.gummyCloud, MENU.data[0], 'Quản lý, xuất', data.onData)}{tile('mint', RENDER.gummyDownload, 'Bản dự phòng', 'Tải về máy', data.onExport)}</div>
      <SessionBar data={data}/></div></Page>;
}

/** Hai mươi mẫu được chọn ngày 22/12/2026 từ các vòng thiết kế 376 đến 495. Khi dùng một mẫu cho app, cần làm thêm: đăng ký, quên mật khẩu, nhập mã điện thoại, xác minh email, báo lỗi và giao diện tối. */
export const AUTH_PAGE_DESIGNS: readonly AuthPageDesign[] = [
  { id: '387', name: 'Biểu tượng bóng', note: 'Dùng đúng kiểu biểu tượng kính bóng của Màn hình chính và nút Trợ lý.', SignIn: SignIn387, Account: Account387 },
  { id: '393', name: 'Ánh bạc', note: 'Nền trắng bạc có ánh kim, trầm và lịch sự. Màu vàng chỉ dành cho nút chính và Cò Vàng.', SignIn: SignIn393, Account: Account393 },
  { id: '414', name: 'Dải màu', note: 'Sáu dải màu là sáu nhóm công cụ của app, thả từ mép trên xuống. Vui mắt mà vẫn sạch.', SignIn: SignIn414, Account: Account414 },
  { id: '419', name: 'Bức tường biểu tượng', note: 'Bức tường ô màu nghiêng tràn ra ngoài mép màn hình, nhìn là thấy app chăm lo những gì.', SignIn: SignIn419, Account: Account419 },
  { id: '424', name: 'Vòng chọn', note: 'Các mục xếp quanh ảnh của bạn như một mặt đồng hồ, chạm múi nào mở mục đó.', SignIn: SignIn424, Account: Account424 },
  { id: '425', name: 'Widget nghiêng', note: 'Lịch, ví và việc cần làm hiện thành các khối nghiêng nổi, thấy ngay thứ đang chờ.', SignIn: SignIn425, Account: Account425 },
  { id: '429', name: 'Tia sáng', note: 'Nền tối sâu, một luồng sáng vàng rọi từ trên xuống, viền thẻ bắt sáng.', SignIn: SignIn429, Account: Account429 },
  { id: '434', name: 'Thẻ ánh cầu vồng', note: 'Tài khoản là tấm thẻ phủ phim bảy sắc, nghiêng nhẹ như đang cầm trên tay.', SignIn: SignIn434, Account: Account434 },
  { id: '435', name: 'Sân khấu 3D', note: 'Cò Vàng bước lên bục giữa hoàng hôn, đồ vật bay quanh có xa có gần.', SignIn: SignIn435, Account: Account435 },
  { id: '437', name: 'Ống màu 3D', note: 'Ống nhựa bóng chạy quanh khung đăng nhập. Vào trong, bốn ống nối thẳng từ ảnh của bạn tới bốn mục.', SignIn: SignIn437, Account: Account437 },
  { id: '439', name: 'Khối lập phương', note: 'Mỗi công cụ là một khối nhựa bóng nhô lên khỏi mặt sàn. Ảnh của bạn đứng trên khối cao nhất.', SignIn: SignIn439, Account: Account439 },
  { id: '443', name: 'Vòng thẻ 3D', note: 'Các lựa chọn là những tấm thẻ xếp vòng cung trên mặt sàn bóng, thẻ đang chọn đứng ở giữa.', SignIn: SignIn443, Account: Account443 },
  { id: '452', name: 'Bóng bay', note: 'Biểu tượng của app được thổi thành bóng kim loại, có nếp nhăn và ánh phản chiếu như thật.', SignIn: SignIn452, Account: Account452 },
  { id: '459', name: 'Lông xù', note: 'Biểu tượng mềm như thú bông, nhìn rõ từng sợi lông. Cả nút Đăng nhập cũng phủ lông vàng.', SignIn: SignIn459, Account: Account459 },
  { id: '463', name: 'Máy ảnh lấy liền', note: 'Khung đăng nhập là tấm ảnh đang nhả ra từ máy. Vào trong, tấm ảnh in chân dung và tên của bạn.', SignIn: SignIn463, Account: Account463 },
  { id: '467', name: 'Thuỷ tinh màu', note: 'Biểu tượng như khối thuỷ tinh màu trong veo, bắt sáng ở mép và đổ bóng màu xuống nền trắng. Sạch và hiện đại.', SignIn: SignIn467, Account: Account467 },
  { id: '472', name: 'Thêu trên vải jean', note: 'Huy hiệu thêu từng mũi chỉ, đính trên nền vải jean. Khung đăng nhập là miếng vải may viền chỉ cam.', SignIn: SignIn472, Account: Account472 },
  { id: '478', name: 'Chrome lỏng', note: 'Ngôi nhà kim loại soi bóng như gương, có vòng quỹ đạo và giọt kim loại lỏng. Bốn mục là bốn viên ngọc.', SignIn: SignIn478, Account: Account478 },
  { id: '488', name: 'Chậu cây', note: 'Kệ cây xanh trong nắng sớm. Bốn chậu men màu là bốn mục, thẻ tên treo ngay dưới kệ.', SignIn: SignIn488, Account: Account488 },
  { id: '490', name: 'Kẹo dẻo', note: 'Biểu tượng trong như kẹo dẻo, để lại vệt màu phía sau. Nút Đăng nhập cũng mọng như một viên kẹo.', SignIn: SignIn490, Account: Account490 },
];
