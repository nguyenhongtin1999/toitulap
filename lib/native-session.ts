// App native (Capacitor) gọi API của máy chủ bằng token Firebase trong header Authorization.
// Bản web không dùng gì ở đây: mọi giá trị chỉ được đặt từ mobile/main.tsx.
type CapacitorGlobal = { isNativePlatform?: () => boolean; getPlatform?: () => string };
export const nativePlatform = (): string | null => {
  const cap = (globalThis as { Capacitor?: CapacitorGlobal }).Capacitor;
  return cap?.isNativePlatform?.() ? cap.getPlatform?.() ?? 'native' : null;
};

let apiOrigin: string | null = null;
/** Nguồn máy chủ, ví dụ https://toi-tu-lap.nguyenhongtin1999.workers.dev. Chỉ nhận https và không có đường dẫn. */
export function configureNativeApi(origin: unknown) {
  apiOrigin = typeof origin === 'string' && /^https:\/\/[a-z0-9.-]+(:\d+)?\/?$/i.test(origin.trim()) ? origin.trim().replace(/\/$/, '') : null;
  return apiOrigin;
}
export const nativeApiOrigin = () => apiOrigin;
/** Địa chỉ /api/... của chính app (https://localhost) → đường dẫn trên máy chủ, hoặc null. */
export function nativeApiTarget(url: string, origin: string | null, appOrigin: string) {
  if (!origin) return null;
  const parsed = new URL(url, appOrigin);
  return parsed.origin === appOrigin && parsed.pathname.startsWith('/api/') ? origin + parsed.pathname + parsed.search : null;
}
/** Nơi mở liên kết trong email (xác minh, đặt lại mật khẩu): trang web thật, không phải https://localhost của app. */
export const appLinkOrigin = () => apiOrigin ?? (typeof location === 'undefined' ? '' : location.origin);

let tokenProvider: (() => Promise<string | null>) | null = null;
export const setNativeTokenProvider = (provider: (() => Promise<string | null>) | null) => { tokenProvider = provider; };
export async function nativeIdToken() {
  try { return tokenProvider ? await tokenProvider() : null; } catch { return null; }
}

// Đăng nhập Google native dùng plugin @capgo/capacitor-social-login (cài trên máy build). Không có plugin
// hoặc chưa cấu hình Web client ID thì nút Google bị ẩn trong app; email và số điện thoại vẫn dùng được.
type SocialLogin = {
  initialize(options: { google: { webClientId: string; mode?: 'online' } }): Promise<void>;
  login(options: { provider: 'google'; options?: Record<string, unknown> }): Promise<{ result?: { idToken?: string | null; responseType?: string } }>;
  logout?(options: { provider: 'google' }): Promise<void>;
};
type GoogleSetup = { registerPlugin: <T>(name: string) => T; isPluginAvailable: (name: string) => boolean; webClientId: unknown };
let google: { plugin: SocialLogin; ready: Promise<void> } | null = null;
export function configureNativeGoogle({ registerPlugin, isPluginAvailable, webClientId }: GoogleSetup) {
  google = null;
  if (typeof webClientId !== 'string' || !/^[\w-]+\.apps\.googleusercontent\.com$/.test(webClientId) || !isPluginAvailable('SocialLogin')) return false;
  const plugin = registerPlugin<SocialLogin>('SocialLogin');
  google = { plugin, ready: plugin.initialize({ google: { webClientId, mode: 'online' } }) };
  google.ready.catch(() => { google = null; });
  return true;
}
export const nativeGoogleAvailable = () => !!google;
export async function nativeGoogleIdToken() {
  if (!google) throw new Error('Bản app này chưa có đăng nhập Google. Hãy dùng email hoặc số điện thoại.');
  await google.ready;
  let response;
  try { response = await google.plugin.login({ provider: 'google', options: {} }); }
  catch (error) {
    const code = (error as { code?: string; message?: string })?.code || (error as { message?: string })?.message || '';
    if (/USER_CANCELLED|cancel/i.test(code)) throw Object.assign(new Error('Bạn đã huỷ đăng nhập Google.'), { code: 'auth/popup-closed-by-user' });
    throw new Error('Chưa đăng nhập được bằng Google. Hãy thử lại hoặc dùng email.');
  }
  const idToken = response?.result?.idToken;
  if (!idToken) throw new Error('Google chưa trả về thông tin đăng nhập. Hãy thử lại.');
  return idToken;
}
export async function nativeGoogleLogout() { try { await google?.plugin.logout?.({ provider: 'google' }); } catch { /* đã đăng xuất */ } }
