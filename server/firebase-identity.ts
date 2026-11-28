// Firebase owns credentials, OTP delivery and token verification. Never trust
// an email, phone number, user id or OpenAI identity header from the browser.
export type FirebaseEnv = { FIREBASE_API_KEY?: string; FIREBASE_AUTH_DOMAIN?: string; FIREBASE_PROJECT_ID?: string; FIREBASE_APP_ID?: string; ADMIN_GOOGLE_EMAIL?: string };
export class IdentityError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
export function publicAuthConfig(env: FirebaseEnv) {
  const ready = !!(env.FIREBASE_API_KEY && env.FIREBASE_PROJECT_ID && env.FIREBASE_AUTH_DOMAIN && env.FIREBASE_APP_ID);
  return { ready, firebase: ready ? { apiKey: env.FIREBASE_API_KEY!, authDomain: env.FIREBASE_AUTH_DOMAIN!, projectId: env.FIREBASE_PROJECT_ID!, appId: env.FIREBASE_APP_ID! } : null };
}
const COOKIE = '__Host-ttl-session';
export function sessionCookie(token: string, expires = 0) {
  const age = Math.max(0, Math.min(3600, Math.floor(expires - Date.now() / 1000)));
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
}
export function requestToken(request: Request) {
  const bearer = request.headers.get('Authorization');
  if (bearer?.startsWith('Bearer ')) return bearer.slice(7);
  return request.headers.get('Cookie')?.split(';').map(part => part.trim()).find(part => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) || '';
}
export async function verifyFirebaseToken(token: string, env: FirebaseEnv) {
  if (!publicAuthConfig(env).ready) throw new IdentityError(503, 'Đăng nhập chưa được kích hoạt. Bạn vẫn có thể sử dụng chế độ xem thử.');
  const invalid = () => new IdentityError(401, 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Hãy đăng nhập lại.');
  if (token.length > 12000 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) throw invalid();
  let claims: Record<string, any>, header: Record<string, any>;
  try {
    const decode = (part: string) => JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
    header = decode(token.split('.')[0]); claims = decode(token.split('.')[1]);
  } catch { throw invalid(); }
  const now = Date.now() / 1000;
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || claims.aud !== env.FIREBASE_PROJECT_ID || claims.iss !== `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}` || typeof claims.sub !== 'string' || !claims.sub || claims.sub.length > 128 || typeof claims.exp !== 'number' || claims.exp <= now || typeof claims.iat !== 'number' || claims.iat > now + 30 || typeof claims.auth_time !== 'number' || claims.auth_time > now + 30) throw invalid();
  // Decoding above is only an early rejection. This trusted HTTPS endpoint
  // validates the actual token and returns the current authoritative account.
  let response: Response;
  try { response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(env.FIREBASE_API_KEY!)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }), signal: AbortSignal.timeout(8000) }); }
  catch { throw new IdentityError(503, 'Chưa kết nối được dịch vụ xác thực. Hãy thử lại.'); }
  if (!response.ok) { if (response.status >= 500 || response.status === 429) throw new IdentityError(503, 'Dịch vụ xác thực đang bận. Hãy thử lại sau.'); throw invalid(); }
  const body = await response.json() as { users?: Array<{ localId: string; email?: string; emailVerified?: boolean; phoneNumber?: string; displayName?: string; disabled?: boolean; validSince?: string }> };
  const user = body.users?.[0];
  if (!user || user.localId !== claims.sub || user.disabled || (user.validSince && claims.auth_time < Number(user.validSince))) throw invalid();
  const provider = claims.firebase?.sign_in_provider;
  if (!['google.com', 'password', 'phone'].includes(provider)) throw invalid();
  const phone = user.phoneNumber || '';
  const verified = provider === 'phone' ? /^\+[1-9]\d{7,14}$/.test(phone) : !!(user.email && user.emailVerified);
  return { id: `firebase:${env.FIREBASE_PROJECT_ID}:${user.localId}`, email: user.email || '', phone, provider, name: (user.displayName || '').trim().slice(0, 60), verified, authTime: claims.auth_time as number, expires: claims.exp as number };
}
export async function requestIdentity(request: Request, env: FirebaseEnv) {
  const token = requestToken(request);
  return token ? verifyFirebaseToken(token, env) : null;
}

// The privileged identity is never inferred from browser-supplied profile data.
// Only the currently verified Google account in the trusted Firebase response
// may receive the test/admin entitlement. Leaving the env value empty disables it.
export function isAdminIdentity(identity: {email:string;provider:string;verified:boolean}, env: FirebaseEnv) {
  const allowed = env.ADMIN_GOOGLE_EMAIL?.trim().toLowerCase();
  return !!allowed && identity.verified && identity.provider === 'google.com' && identity.email.trim().toLowerCase() === allowed;
}
