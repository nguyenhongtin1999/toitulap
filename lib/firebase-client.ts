import { initializeApp, getApps, type FirebaseOptions } from 'firebase/app';
import { getAuth, initializeAuth, indexedDBLocalPersistence, signInWithCredential, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, sendEmailVerification, sendPasswordResetEmail, RecaptchaVerifier, signInWithPhoneNumber, onIdTokenChanged, signOut, type Auth, type User, type ConfirmationResult } from 'firebase/auth';
import { appLinkOrigin, nativeGoogleIdToken, nativeGoogleLogout, nativePlatform, setNativeTokenProvider } from './native-session';

let instance: Promise<Auth | null> | null = null;
let phoneVerifier: RecaptchaVerifier | null = null;
let phoneConfirmation: ConfirmationResult | null = null;
export async function browserAuth(): Promise<Auth | null> {
  if (!instance) instance = (async () => {
    const response = await fetch('/api/account/auth-config', { cache: 'no-store', signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('Chưa tải được dịch vụ đăng nhập. Hãy thử lại.');
    const config = await response.json() as { ready: boolean; firebase: FirebaseOptions | null };
    if (!config.ready || !config.firebase) { instance = null; return null; }
    const app = getApps().find(item => item.name === 'toi-tu-lap') || initializeApp(config.firebase, 'toi-tu-lap');
    // Trong app native, bỏ phần mở cửa sổ Google của bản web (không chạy trong WebView) và giữ phiên trong IndexedDB.
    const native = !!nativePlatform();
    let auth: Auth;
    if (native) { try { auth = initializeAuth(app, { persistence: indexedDBLocalPersistence }); } catch { auth = getAuth(app); } }
    else auth = getAuth(app);
    auth.languageCode = 'vi';
    await auth.authStateReady();
    if (native) setNativeTokenProvider(() => auth.currentUser ? auth.currentUser.getIdToken() : Promise.resolve(null));
    return auth;
  })().catch(error => { instance = null; throw error; });
  return instance;
}
async function requiredAuth() {
  const auth = await browserAuth();
  if (!auth) throw new Error('Đăng nhập chưa được kích hoạt. Bạn vẫn có thể sử dụng chế độ xem thử.');
  return auth;
}
export async function observeIdentity(callback: (user: User | null) => void) {
  const auth = await browserAuth();
  return auth ? onIdTokenChanged(auth, callback) : null;
}
export async function loginGoogle() {
  const auth = await requiredAuth();
  if (nativePlatform()) return signInWithCredential(auth, GoogleAuthProvider.credential(await nativeGoogleIdToken()));
  const provider = new GoogleAuthProvider(); provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, provider);
}
export async function loginEmail(email: string, password: string) { return signInWithEmailAndPassword(await requiredAuth(), email.trim(), password); }
export async function registerEmail(name: string, email: string, password: string) {
  const result = await createUserWithEmailAndPassword(await requiredAuth(), email.trim(), password);
  await updateProfile(result.user, { displayName: name.trim() });
  // Verification is an explicit, retryable step in the account screen.
  return result;
}
export async function sendVerification() {
  const auth = await requiredAuth();
  if (!auth.currentUser) throw new Error('Hãy đăng nhập trước.');
  return sendEmailVerification(auth.currentUser, { url: `${appLinkOrigin()}/tai-khoan` });
}
export async function refreshVerifiedUser() {
  const auth = await requiredAuth();
  if (!auth.currentUser) throw new Error('Hãy đăng nhập lại.');
  await auth.currentUser.reload(); await auth.currentUser.getIdToken(true);
  if (!auth.currentUser.emailVerified && !auth.currentUser.phoneNumber) throw new Error('Email chưa được xác minh. Hãy mở liên kết trong email rồi thử lại.');
}
export async function resetEmailPassword(email: string) {
  try { await sendPasswordResetEmail(await requiredAuth(), email.trim(), { url: `${appLinkOrigin()}/tai-khoan` }); }
  catch (error) { if ((error as {code?:string}).code !== 'auth/user-not-found') throw error; }
}
export function normalizePhone(input: string) {
  let value = input.replace(/[\s().-]/g, '');
  if (value.startsWith('0')) value = `+84${value.slice(1)}`;
  if (!/^\+[1-9]\d{7,14}$/.test(value)) throw new Error('Nhập số điện thoại hợp lệ, ví dụ 0912 345 678 hoặc +84 912 345 678.');
  return value;
}
export function clearPhoneChallenge() {
  phoneVerifier?.clear(); phoneVerifier = null; phoneConfirmation = null;
}
export async function requestPhoneCode(phone: string, container: HTMLElement) {
  const auth = await requiredAuth();
  const previous = phoneConfirmation;
  phoneVerifier?.clear(); phoneVerifier = null;
  phoneVerifier = new RecaptchaVerifier(auth, container, { size: 'normal' });
  try { phoneConfirmation = await signInWithPhoneNumber(auth, normalizePhone(phone), phoneVerifier); }
  catch (error) { phoneVerifier?.clear(); phoneVerifier = null; phoneConfirmation = previous; throw error; }
}
export async function confirmPhoneCode(code: string) {
  if (!phoneConfirmation) throw new Error('Hãy yêu cầu mã xác minh mới.');
  if (!/^\d{6}$/.test(code)) throw new Error('Mã xác minh gồm 6 chữ số.');
  const result = await phoneConfirmation.confirm(code); clearPhoneChallenge(); return result;
}
export async function logoutIdentity() { const auth = await browserAuth(); clearPhoneChallenge(); if (nativePlatform()) await nativeGoogleLogout(); if (auth) await signOut(auth); }
export function authErrorMessage(error: unknown) {
  const messages: Record<string, string> = {
    'auth/invalid-credential': 'Email hoặc mật khẩu chưa đúng. Vui lòng kiểm tra lại.',
    'auth/wrong-password': 'Email hoặc mật khẩu chưa đúng. Vui lòng kiểm tra lại.',
    'auth/user-not-found': 'Email hoặc mật khẩu chưa đúng. Vui lòng kiểm tra lại.',
    'auth/email-already-in-use': 'Email này đã có tài khoản. Hãy đăng nhập hoặc chọn Quên mật khẩu.',
    'auth/invalid-email': 'Địa chỉ email chưa đúng định dạng.',
    'auth/weak-password': 'Mật khẩu chưa đủ mạnh. Hãy dùng ít nhất 12 ký tự.',
    'auth/password-does-not-meet-requirements': 'Mật khẩu chưa đáp ứng yêu cầu. Hãy dùng ít nhất 12 ký tự, có chữ hoa, chữ thường và số.',
    'auth/too-many-requests': 'Bạn đã thử nhiều lần. Hãy đợi một lúc rồi thử lại.',
    'auth/popup-closed-by-user': 'Bạn đã đóng cửa sổ Google. Có thể đăng nhập lại khi sẵn sàng.',
    'auth/popup-blocked': 'Trình duyệt đã chặn cửa sổ Google. Hãy cho phép cửa sổ bật lên rồi thử lại.',
    'auth/cancelled-popup-request': 'Một cửa sổ đăng nhập khác đang mở.',
    'auth/account-exists-with-different-credential': 'Email này đang dùng phương thức đăng nhập khác. Hãy dùng phương thức đã đăng ký.',
    'auth/network-request-failed': 'Kết nối bị gián đoạn. Hãy kiểm tra mạng và thử lại.',
    'auth/operation-not-allowed': 'Phương thức đăng nhập này chưa được kích hoạt.',
    'auth/unauthorized-domain': 'Đăng nhập chưa được kích hoạt cho địa chỉ ứng dụng này.',
    'auth/invalid-verification-code': 'Mã xác minh chưa đúng. Hãy kiểm tra SMS và nhập lại.',
    'auth/code-expired': 'Mã đã hết hạn. Hãy yêu cầu mã mới.',
    'auth/captcha-check-failed': 'Chưa xác minh được reCAPTCHA. Hãy thử lại.',
    'auth/invalid-phone-number': 'Số điện thoại chưa hợp lệ. Hãy kiểm tra mã quốc gia và số điện thoại.',
    'auth/quota-exceeded': 'Dịch vụ SMS đã đạt giới hạn. Hãy dùng Google hoặc email.',
    'auth/user-disabled': 'Tài khoản đã bị vô hiệu hóa.',
  };
  const value = error as { code?: string; message?: string };
  return messages[value?.code || ''] || (value?.code ? 'Chưa hoàn tất được đăng nhập. Hãy thử lại hoặc chọn phương thức khác.' : value?.message || 'Có lỗi kết nối. Hãy thử lại.');
}
