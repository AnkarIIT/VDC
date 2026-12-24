import crypto from 'node:crypto';

// Cached on globalThis so hot reloads in development do not rotate the
// ephemeral signing secret and invalidate live sessions on every edit.
const globalRef = globalThis as unknown as { __vdcJwtSecret?: string };

function jwtSecret(): string {
  if (!globalRef.__vdcJwtSecret) {
    const configured = process.env.VDC_JWT_SECRET?.trim() ?? '';
    // Ephemeral CSPRNG fallback strictly for local development when the env
    // var is omitted; production must set VDC_JWT_SECRET.
    globalRef.__vdcJwtSecret =
      configured.length > 0 ? configured : crypto.randomBytes(32).toString('hex');
  }
  return globalRef.__vdcJwtSecret;
}

export function hashPassword(
  password: string,
  saltHex?: string
): { hash: string; salt: string } {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(
  password: string,
  salt: string,
  expectedHash: string
): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

export function signToken(payload: { sub: string; email: string }): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(
    JSON.stringify({
      sub: payload.sub,
      email: payload.email,
      aud: 'authenticated',
      iat: now,
      exp: now + 60 * 60 * 24 * 7,
    })
  );
  const sig = crypto
    .createHmac('sha256', jwtSecret())
    .update(`${header}.${body}`)
    .digest();
  return `${header}.${body}.${base64UrlEncode(sig)}`;
}

export function verifyToken(
  token: string
): { sub: string; email: string } | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', jwtSecret()).update(`${header}.${body}`).digest()
  );
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8')) as {
      sub?: string;
      email?: string;
      exp?: number;
    };
    if (!decoded.sub || !decoded.email || !decoded.exp) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return { sub: decoded.sub, email: decoded.email };
  } catch {
    return null;
  }
}
