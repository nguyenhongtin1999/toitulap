'use client';
import { browserAuth } from './firebase-client';

// The admin pages share the app's sign-in. The session cookie follows the Firebase ID token
// (about one hour), so an expired cookie is renewed once from the signed-in browser before
// a request is reported as locked.
let renewing: Promise<boolean> | null = null;

export function renewEditorialSession(): Promise<boolean> {
  renewing ??= (async () => {
    try {
      const user = (await browserAuth())?.currentUser;
      if (!user) return false;
      const response = await fetch('/api/account/auth-session', {
        method: 'POST', credentials: 'same-origin', cache: 'no-store',
        headers: { 'Content-Type': 'application/json', 'X-TTL-Request': '1' },
        body: JSON.stringify({ idToken: await user.getIdToken() }),
      });
      return response.ok;
    } catch {
      return false;
    }
  })().finally(() => { renewing = null; });
  return renewing;
}

export async function editorialFetch(input: string | URL, init?: RequestInit): Promise<Response> {
  const first = await fetch(input, init);
  if (first.status !== 401 || init?.signal?.aborted || init?.body instanceof ReadableStream) return first;
  return (await renewEditorialSession()) ? fetch(input, init) : first;
}

export const EDITORIAL_SIGN_IN_HINT = 'Mở ứng dụng, đăng nhập bằng tài khoản Google quản trị rồi quay lại trang này.';
export const EDITORIAL_APP_HOME = '/';
