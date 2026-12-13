// App Android/iOS (Capacitor) chạy giao diện từ https://localhost (Android) hoặc capacitor://localhost (iOS)
// và gọi API của máy chủ bằng token Firebase trong header Authorization, không dùng cookie.
// Chỉ các nguồn này được phép gọi chéo nguồn; trình duyệt thường vẫn chỉ dùng cùng nguồn như trước.
export const NATIVE_ORIGINS = ['https://localhost', 'capacitor://localhost'] as const;
const NATIVE_API = ['/api/account/', '/api/community/', '/api/life/', '/api/assistant/checklist/', '/api/widgets/'];
const ALLOW_HEADERS = 'Authorization, Content-Type, X-TTL-Request, X-TTL-Account';
const ALLOW_METHODS = 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS';

export function nativeOrigin(request: Request): string | null {
  const origin = request.headers.get('Origin');
  return origin && (NATIVE_ORIGINS as readonly string[]).includes(origin) ? origin : null;
}
export const isNativeApiPath = (path: string, lifeApi = '/api/life/') => NATIVE_API.some(prefix => path.startsWith(prefix)) || path.startsWith(lifeApi);
const hasBearer = (request: Request) => /^Bearer [A-Za-z0-9._-]+$/.test(request.headers.get('Authorization') || '');

/** Một yêu cầu thay đổi dữ liệu từ app native chỉ hợp lệ khi kèm token, không dựa vào cookie. */
export const nativeBearerRequest = (request: Request) => !!nativeOrigin(request) && hasBearer(request);

export function nativePreflight(request: Request, lifeApi?: string): Response | null {
  if (request.method !== 'OPTIONS') return null;
  const origin = nativeOrigin(request), path = new URL(request.url).pathname;
  if (!origin || !isNativeApiPath(path, lifeApi)) return null;
  return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': ALLOW_METHODS, 'Access-Control-Allow-Headers': ALLOW_HEADERS, 'Access-Control-Max-Age': '600', Vary: 'Origin' } });
}

export function withNativeCors(request: Request, response: Response, lifeApi?: string): Response {
  const origin = nativeOrigin(request), path = new URL(request.url).pathname;
  if (!origin || !isNativeApiPath(path, lifeApi)) return response;
  const headers = new Headers(response.headers);
  headers.set('Access-Control-Allow-Origin', origin);
  headers.append('Vary', 'Origin');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
