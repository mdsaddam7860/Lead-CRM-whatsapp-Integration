import crypto from 'crypto';
import { cookies } from 'next/headers';

const SECRET = process.env.JWT_SECRET || 'super_secret_lead_radar_key_2026';
const COOKIE_NAME = 'crm_session';

export interface UserSession {
  id: number;
  name: string;
  email: string;
  role: 'OWNER' | 'MANAGER' | 'CALLER';
}

export function createToken(payload: UserSession): string {
  const data = JSON.stringify({ ...payload, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  const dataB64 = Buffer.from(data).toString('base64url');
  const signature = crypto.createHmac('sha256', SECRET).update(dataB64).digest('base64url');
  return `${dataB64}.${signature}`;
}

export function verifyToken(token: string): UserSession | null {
  try {
    const [dataB64, signature] = token.split('.');
    if (!dataB64 || !signature) return null;

    const expectedSig = crypto.createHmac('sha256', SECRET).update(dataB64).digest('base64url');
    if (signature !== expectedSig) return null;

    const parsed = JSON.parse(Buffer.from(dataB64, 'base64url').toString('utf8'));
    if (Date.now() > parsed.exp) return null;

    return {
      id: parsed.id,
      name: parsed.name,
      email: parsed.email,
      role: parsed.role,
    };
  } catch {
    return null;
  }
}

export function getSessionUser(req?: { cookies?: any }): UserSession | null {
  let token: string | undefined;

  // 1. Try reading directly from NextRequest object
  if (req && req.cookies) {
    if (typeof req.cookies.get === 'function') {
      token = req.cookies.get(COOKIE_NAME)?.value;
    } else if (req.cookies[COOKIE_NAME]) {
      token = req.cookies[COOKIE_NAME];
    }
  }

  // 2. Fallback to cookies() from next/headers
  if (!token) {
    try {
      const cookieStore = cookies();
      token = cookieStore.get(COOKIE_NAME)?.value;
    } catch {}
  }

  if (!token) return null;
  return verifyToken(token);
}

export function setSessionCookie(user: UserSession): void {
  const token = createToken(user);
  cookies().set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    path: '/',
  });
}

export function clearSessionCookie(): void {
  cookies().set(COOKIE_NAME, '', {
    httpOnly: true,
    maxAge: 0,
    path: '/',
  });
}
