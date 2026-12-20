'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronRight, CloudCheck, Download, Eye, EyeOff, FolderHeart, Info, LoaderCircle, LockKeyhole, LogOut, Mail, RefreshCw, ShieldCheck, Smartphone, UserRound } from 'lucide-react';
import { AccountSyncNotice, useAccount, type AccountMode } from './account-provider';
import { MembershipPlans } from './membership-plans';
import {useSystemBack} from './use-system-back';
import { appStorage, readGuestRecords } from '../lib/app-storage';
import {AvatarPhoto} from './avatar-photo';
import { nativeGoogleAvailable, nativePlatform } from '../lib/native-session';
import { loginGoogle, loginEmail, registerEmail, sendVerification, refreshVerifiedUser, resetEmailPassword, requestPhoneCode, confirmPhoneCode, clearPhoneChallenge, authErrorMessage, normalizePhone } from '../lib/firebase-client';
import { SESSION_REVOKED_MESSAGE } from '../lib/account-sessions.mjs';
const DRAFT_KEY = 'ttl-signup-name';
function GoogleMark() {
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C44.4 38.03 46.98 31.89 46.98 24.55Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.78-4.59l-7.97-6.19A23.86 23.86 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.97 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>;
}
const providerLabel = (provider?: string) => provider === 'google.com' ? 'Google' : provider === 'phone' ? 'Số điện thoại' : 'Email và mật khẩu';
type AccountPanelProps={onProfile:()=>void;onData:()=>void;onSaved:()=>void};
export function AccountPanel(props:AccountPanelProps){
  const account=useAccount();
  return account.accountScreen==='plans'?<MembershipPlans/>:<AccountAuthPanel {...props}/>;
}
function AccountAuthPanel({ onProfile, onData, onSaved }: AccountPanelProps) {
  const a = useAccount();
  // App native chỉ hiện Google khi đã cài plugin đăng nhập Google; web luôn có.
  const googleShown = !nativePlatform() || nativeGoogleAvailable();
  const registering = a.accountScreen === 'register', resetting = a.accountScreen === 'reset';
  const root = useRef<HTMLElement>(null), scroll = useRef<HTMLDivElement>(null), captcha = useRef<HTMLDivElement>(null);
  const [name, setName] = useState(a.session.identity?.name || '');
  const [method, setMethod] = useState<'email'|'phone'>('email');
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState(''), [otp, setOtp] = useState(''), [otpSent, setOtpSent] = useState(false), [smsConsent, setSmsConsent] = useState(false);
  const [cooldown, setCooldown] = useState(0), [message, setMessage] = useState('');
  const [importGuest, setImportGuest] = useState(false), [hasGuestData, setHasGuestData] = useState(false);
  const [working, setWorking] = useState(false), [error, setError] = useState(''), [confirmLogout, setConfirmLogout] = useState(false);
  const busy = working || a.authBusy;
  useSystemBack(root,()=>{if(!busy)a.closeAccount();});
  let profile: { name?: string; avatar?: string } = {};
  try { profile = JSON.parse(appStorage.getItem('ttl-os-user-profile') || '{}'); } catch {}
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('mode') === 'register') void a.navigate('register');
    setHasGuestData(Object.keys(readGuestRecords()).some(key => ['ttl-os-quick-captures','ttl-os-completed','ttl-os-user-profile','ttl-os-tool-state'].includes(key)));
    try { const draft = sessionStorage.getItem(DRAFT_KEY); if (draft) setName(draft.slice(0,60)); } catch {}
    root.current?.focus(); return clearPhoneChallenge;
  }, []);
  useEffect(() => {
    const viewport = scroll.current;
    if (!viewport) return;
    let startX = 0, startY = 0, previousY = 0;
    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      startX = event.touches[0].clientX;
      startY = previousY = event.touches[0].clientY;
    };
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      const pullingDown = touch.clientY > previousY;
      previousY = touch.clientY;
      if (pullingDown && viewport.scrollTop <= 0 &&
          Math.abs(touch.clientY - startY) > Math.abs(touch.clientX - startX) && event.cancelable) {
        event.preventDefault();
      }
    };
    viewport.addEventListener('touchstart', onTouchStart, { passive: true });
    viewport.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      viewport.removeEventListener('touchstart', onTouchStart);
      viewport.removeEventListener('touchmove', onTouchMove);
    };
  }, []);
  useEffect(() => { if (!cooldown) return; const timer = window.setTimeout(() => setCooldown(value => Math.max(0,value-1)),1000); return () => clearTimeout(timer); }, [cooldown]);
  const run = async (action: () => Promise<unknown>) => {
    if (busy) return; setWorking(true); setError(''); setMessage('');
    try { await action(); } catch (failure) { setError(authErrorMessage(failure)); } finally { setWorking(false); }
  };
  const draftName = () => { try { sessionStorage.setItem(DRAFT_KEY,name.trim()); } catch {} };
  const switchMode = (mode: AccountMode) => { if(busy)return;setError('');setMessage('');setOtpSent(false);setOtp('');clearPhoneChallenge();void a.navigate(mode);scroll.current?.scrollTo({top:0}); };
  const submitEmail = (event: FormEvent) => { event.preventDefault();void run(async () => {
    if (resetting) { await resetEmailPassword(email);setMessage('Nếu email này có tài khoản, bạn sẽ nhận được liên kết đặt lại mật khẩu. Hãy kiểm tra cả thư mục thư rác.');setCooldown(60);return; }
    if (registering) { if(name.trim().length<2)throw new Error('Tên hiển thị cần ít nhất 2 ký tự.');draftName();await a.authAction(()=>registerEmail(name,email,password)); }
    else await a.authAction(()=>loginEmail(email,password));
  }); };
  const sendCode = async () => {
    if (!smsConsent) throw new Error('Hãy đồng ý nhận mã SMS để tiếp tục.');
    if (!captcha.current) throw new Error('Hãy mở lại mục Số điện thoại.');
    const normalized=normalizePhone(phone);setPhone(normalized);
    await requestPhoneCode(normalized,captcha.current);setOtpSent(true);setCooldown(60);setOtp('');
  };
  const submitPhone = (event: FormEvent) => { event.preventDefault();draftName();void run(()=>otpSent?a.authAction(()=>confirmPhoneCode(otp)):sendCode()); };
  const completeProfile = (event: FormEvent) => { event.preventDefault();void run(async()=>{if(name.trim().length<2)throw new Error('Tên hiển thị cần ít nhất 2 ký tự.');await a.register(name.trim(),importGuest);try{sessionStorage.removeItem(DRAFT_KEY);}catch{}}); };
  const pending=a.session.kind==='unverified'||a.session.kind==='unregistered';
  const heroTitle=a.session.kind==='unverified'?'Chỉ còn\nmột bước nữa.':a.session.kind==='unregistered'?'Rất vui\nđược gặp bạn.':resetting?'Lấy lại\nmật khẩu.':registering?'Bắt đầu\ntheo cách bạn.':'Chào mừng\nbạn trở lại.';
  const notice=<>{error&&<p className="account-inline-error" role="alert"><Info size={18}/>{error}</p>}{message&&<p className="account-success" role="status"><Check size={18}/>{message}</p>}</>;
  const submitIcon=busy?<LoaderCircle className="auth-spinner" size={19}/>:<ArrowRight size={19}/>;
  return <section ref={root} tabIndex={-1} className="account-panel" role="dialog" aria-modal="true" aria-labelledby="account-title" onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()} onKeyDown={event=>{
    if(event.key==='Escape'&&!busy){event.stopPropagation();a.closeAccount();}
    if(event.key==='Tab'){
      const items=[...(root.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),summary,iframe')||[])].filter(item=>item.offsetParent!==null);
      if(!items.length)return;
      if(event.shiftKey&&(document.activeElement===items[0]||document.activeElement===root.current)){event.preventDefault();items.at(-1)?.focus();}
      else if(!event.shiftKey&&document.activeElement===items.at(-1)){event.preventDefault();items[0].focus();}
    }
  }}>
    <div ref={scroll} className="account-panel-scroll">
      <header className={`auth-brand-hero ${a.isMember?'is-member':''}`}>
        <nav className="auth-topbar" aria-label="Điều hướng tài khoản"><button aria-label="Quay lại ứng dụng" disabled={busy} onClick={a.closeAccount}><ArrowLeft size={21}/></button><span>Tôi Tự Lập<span className="auth-brand-period">.</span></span><ShieldCheck size={21}/></nav>
        {a.isMember?<div className="auth-member-heading"><div className="account-member-avatar"><AvatarPhoto src={a.appearance.avatar} alt="Ảnh đại diện của tôi"><UserRound size={38}/></AvatarPhoto><span><Check size={13}/></span></div><span className="auth-hero-eyebrow">{a.session.account?.role==='admin'?'TÀI KHOẢN ADMIN':'TÀI KHOẢN CÁ NHÂN'}</span><h1 id="account-title">{profile.name||a.session.account?.name}</h1><p>{a.session.account?.email||a.session.account?.phone}</p></div>:<div className="auth-welcome"><div><span className="auth-hero-eyebrow">KHÔNG GIAN CÁ NHÂN</span><h1 id="account-title">{heroTitle}</h1></div><img src="/tro-ly-mascot-transparent.webp" alt="Cò Vàng"/></div>}
      </header>
      <div className="account-surface">
        {a.connectionError&&<div className="account-inline-alert" role="alert"><Info size={18}/><div><p>{a.connectionError}</p>{a.connectionError!==SESSION_REVOKED_MESSAGE&&<button disabled={busy} onClick={()=>void run(a.retrySession)}><RefreshCw size={15}/>Kết nối lại</button>}</div></div>}
        {a.isMember?<>
          <div className="auth-member-status"><span><ShieldCheck size={17}/>{a.session.account?.role==='admin'?'Admin · truy cập đầy đủ':'Thành viên'}</span><small>{a.status==='saved'?'Đã đồng bộ':a.status==='pending'||a.status==='saving'?'Đang lưu…':'Cần kiểm tra đồng bộ'}</small></div>
          <h2 className="account-section-heading">Tài khoản của tôi</h2>
          <section className="account-settings-group" aria-label="Quản lý tài khoản"><button onClick={onProfile}><span><UserRound size={21}/></span><div><strong>Hồ sơ cá nhân</strong><small>Tên, avatar và giới thiệu</small></div><ChevronRight size={18}/></button><button onClick={onSaved}><span><FolderHeart size={21}/></span><div><strong>Nội dung đã lưu</strong><small>Tiếp tục những điều bạn quan tâm</small></div><ChevronRight size={18}/></button><button onClick={onData}><span><CloudCheck size={21}/></span><div><strong>Dữ liệu của tôi</strong><small>Quản lý và xuất dữ liệu</small></div><ChevronRight size={18}/></button></section>
          <div className="account-provider-details"><span><LockKeyhole size={18}/>Đăng nhập bằng</span><strong>{providerLabel(a.session.account?.provider)}</strong><small>Tham gia {new Date(a.session.account?.createdAt||0).toLocaleDateString('vi-VN')}</small></div>
          <button className="account-secondary account-wide" onClick={a.exportData}><Download size={18}/>Tải bản dữ liệu dự phòng</button>
          {a.status==='saved'&&a.error&&<p className="account-inline-error" role="alert">{a.error}</p>}
          {confirmLogout?<div className="account-logout-confirm"><strong>Đăng xuất khỏi Tôi Tự Lập?</strong><p>Dữ liệu đã đồng bộ vẫn được giữ trong tài khoản.</p><div><button className="account-secondary" disabled={busy} onClick={()=>setConfirmLogout(false)}>Ở lại</button><button className="account-danger" disabled={busy} onClick={()=>void run(a.logout)}>{busy?'Đang lưu…':'Đăng xuất'}</button></div></div>:<button className="account-logout" onClick={()=>setConfirmLogout(true)}><LogOut size={18}/>Đăng xuất</button>}{notice}
        </>:pending?<>
          <div className="auth-step-heading"><span>{a.session.kind==='unverified'?<Mail size={28}/>:<ShieldCheck size={28}/>}</span><small>{a.session.kind==='unverified'?'XÁC MINH EMAIL':'HOÀN TẤT HỒ SƠ'}</small><h2>{a.session.kind==='unverified'?'Xác nhận đây là bạn':'Bạn muốn được gọi là gì?'}</h2></div>
          {a.session.kind==='unverified'?<><p className="auth-description">Xác minh email để mở không gian riêng và lưu dữ liệu của bạn.</p><p className="auth-contact">{a.session.identity?.email}</p>{notice}<button className="account-primary account-wide" disabled={busy||cooldown>0} onClick={()=>void run(async()=>{await sendVerification();setMessage('Đã gửi email. Hãy mở liên kết xác minh, rồi quay lại ứng dụng.');setCooldown(60);})}>{cooldown?`Gửi lại sau ${cooldown}s`:'Gửi email xác minh'}<Mail size={18}/></button><button className="account-secondary account-wide auth-check-email" disabled={busy} onClick={()=>void run(()=>a.authAction(refreshVerifiedUser))}>Tôi đã xác minh<Check size={18}/></button></>:<form onSubmit={completeProfile}><p className="auth-description">Tên này sẽ hiển thị trong hồ sơ cá nhân của bạn.</p><label className="account-field">Tên hiển thị<div className="auth-input-wrap"><UserRound size={19}/><input name="name" autoComplete="name" required minLength={2} maxLength={60} value={name} onChange={event=>setName(event.target.value)} placeholder="Tên của bạn" disabled={busy}/></div></label><div className="auth-verified-contact"><ShieldCheck size={18}/><div><strong>{a.session.identity?.email||a.session.identity?.phone}</strong><small>Đã xác minh · {providerLabel(a.session.identity?.provider)}</small></div></div>{hasGuestData&&<label className="account-transfer"><input type="checkbox" checked={importGuest} onChange={event=>setImportGuest(event.target.checked)} disabled={busy}/><span>Mang theo dữ liệu xem thử<small>Chỉ chọn nếu ghi chú và hồ sơ trên trình duyệt này là của bạn.</small></span></label>}{notice}<button className="account-primary account-wide" disabled={busy}>Tạo tài khoản{submitIcon}</button></form>}
          <button className="account-link" disabled={busy} onClick={()=>void run(a.logout)}>Dùng tài khoản khác</button>
        </>:<>
          {resetting?<div className="auth-reset-heading"><button className="account-link" onClick={()=>switchMode('login')}><ArrowLeft size={16}/>Đăng nhập</button><h2>Quên mật khẩu?</h2><p className="auth-description">Nhập email đã đăng ký. Bạn sẽ nhận được liên kết đặt lại mật khẩu.</p></div>:<><div className="account-tabs" role="group" aria-label="Chọn đăng nhập hoặc đăng ký"><button disabled={busy} aria-pressed={!registering} onClick={()=>switchMode('login')}>Đăng nhập</button><button disabled={busy} aria-pressed={registering} onClick={()=>switchMode('register')}>Đăng ký</button></div>{googleShown&&<><button className="auth-google" disabled={busy||!a.authReady} onClick={()=>{draftName();void run(()=>a.authAction(loginGoogle));}}><GoogleMark/><span>Tiếp tục với Google</span></button><div className="auth-divider"><span>hoặc sử dụng</span></div></>}<div className="auth-methods" role="group" aria-label="Phương thức đăng nhập"><button aria-pressed={method==='email'} disabled={busy} onClick={()=>{setMethod('email');setError('');setMessage('');setOtpSent(false);clearPhoneChallenge();}}><Mail size={17}/>Email</button><button aria-pressed={method==='phone'} disabled={busy} onClick={()=>{setMethod('phone');setError('');setMessage('');}}><Smartphone size={17}/>Số điện thoại</button></div></>}
          {method==='email'||resetting?<form onSubmit={submitEmail} aria-label={resetting?'Khôi phục mật khẩu':registering?'Đăng ký bằng email':'Đăng nhập bằng email'}>
            {registering&&!resetting&&<label className="account-field">Tên hiển thị<div className="auth-input-wrap"><UserRound size={19}/><input name="name" autoComplete="name" required minLength={2} maxLength={60} value={name} onChange={event=>setName(event.target.value)} placeholder="Tên của bạn" disabled={busy||!a.authReady}/></div></label>}
            <label className="account-field">Email<div className="auth-input-wrap"><Mail size={19}/><input name="email" type="email" autoComplete="email" autoCapitalize="none" required maxLength={254} value={email} onChange={event=>setEmail(event.target.value)} placeholder="ban@example.com" disabled={busy||!a.authReady}/></div></label>
            {!resetting&&<div className="account-field"><div className="auth-field-heading"><label htmlFor="account-password">Mật khẩu</label>{!registering&&<button type="button" onClick={()=>switchMode('reset')} disabled={busy}>Quên mật khẩu?</button>}</div><div className="auth-input-wrap"><LockKeyhole size={19}/><input id="account-password" name="password" type={showPassword?'text':'password'} autoComplete={registering?'new-password':'current-password'} required minLength={registering?12:1} maxLength={128} value={password} onChange={event=>setPassword(event.target.value)} placeholder={registering?'Ít nhất 12 ký tự':'Nhập mật khẩu'} disabled={busy||!a.authReady}/><button type="button" aria-label={showPassword?'Ẩn mật khẩu':'Hiện mật khẩu'} aria-pressed={showPassword} onClick={()=>setShowPassword(value=>!value)}>{showPassword?<EyeOff size={19}/>:<Eye size={19}/>}</button></div>{registering&&<p className="auth-field-note">Kết hợp chữ hoa, chữ thường và số để bảo vệ tài khoản.</p>}</div>}
            {notice}<button className="account-primary account-wide auth-submit" disabled={busy||!a.authReady||(resetting&&cooldown>0)}>{busy?'Đang xử lý…':resetting?(cooldown?`Gửi lại sau ${cooldown}s`:'Gửi liên kết khôi phục'):registering?'Tạo tài khoản':'Đăng nhập'}{submitIcon}</button>
          </form>:<form onSubmit={submitPhone} aria-label="Đăng nhập bằng số điện thoại"><label className="account-field">Số điện thoại<div className="auth-input-wrap"><Smartphone size={19}/><input type="tel" name="phone" autoComplete="tel" inputMode="tel" required value={phone} onChange={event=>setPhone(event.target.value)} placeholder="0912 345 678" disabled={busy||otpSent||!a.authReady}/></div></label>{otpSent?<><div className="auth-otp-heading"><p>Nhập mã 6 số vừa gửi đến <strong>{phone}</strong>.</p><button type="button" disabled={busy} onClick={()=>{setOtpSent(false);setOtp('');clearPhoneChallenge();}}>Đổi số</button></div><label className="account-field" htmlFor="account-otp">Mã xác minh</label><input id="account-otp" className="auth-otp-input" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={event=>setOtp(event.target.value.replace(/\D/g,''))} placeholder="000000" disabled={busy}/></>:<><p className="auth-field-note">Số Việt Nam bắt đầu bằng 0. Số quốc tế cần có mã quốc gia, ví dụ +84.</p><label className="account-transfer auth-sms-consent"><input type="checkbox" checked={smsConsent} onChange={event=>setSmsConsent(event.target.checked)} required disabled={busy||!a.authReady}/><span>Tôi đồng ý nhận mã xác minh qua SMS.<small>Số điện thoại được gửi tới Google để xác thực và chống lạm dụng. Có thể phát sinh cước SMS.</small></span></label></>}<div ref={captcha} className="auth-captcha"/>{notice}<button className="account-primary account-wide auth-submit" disabled={busy||!a.authReady}>{busy?'Đang xác minh…':otpSent?'Xác nhận và tiếp tục':'Gửi mã xác minh'}{submitIcon}</button>{otpSent&&<button className="account-link" type="button" disabled={busy||cooldown>0} onClick={()=>void run(sendCode)}>{cooldown?`Gửi lại mã sau ${cooldown}s`:'Gửi lại mã SMS'}</button>}</form>}
          {!a.authReady&&<p className="auth-service-notice" role="status"><Info size={17}/><span>Dịch vụ đăng nhập chưa được kích hoạt. Bạn có thể tiếp tục xem thử. <button className="auth-retry-config" disabled={busy} onClick={()=>void run(a.retrySession)}>Thử lại</button></span></p>}
        </>}
        {!a.isMember&&<div className="account-guest-option"><button disabled={busy} onClick={a.closeAccount}>Khám phá trước, đăng nhập sau<ChevronRight size={17}/></button><p>Dữ liệu xem thử chỉ lưu trên trình duyệt này.</p></div>}
        <p className="account-footer"><ShieldCheck size={15}/>{a.isMember?'Hồ sơ và dữ liệu riêng theo tài khoản':'Tài khoản của bạn. Không gian của riêng bạn.'}</p>
      </div>
    </div>
    <AccountSyncNotice/>
  </section>;
}
