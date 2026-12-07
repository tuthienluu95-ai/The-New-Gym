import crypto from 'crypto';

const SECRET = () => process.env.SESSION_SECRET || 'doi-secret-nay-tren-vercel';
export const ADMIN_COOKIE = 'tng_admin';

export function signToken(payload, ttlSec) {
  const body = { ...payload, exp: Date.now() + ttlSec * 1000 };
  const data = Buffer.from(JSON.stringify(body)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET()).update(data).digest('base64url');
  return data + '.' + sig;
}

export function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expect = crypto.createHmac('sha256', SECRET()).update(data).digest('base64url');
  if (sig !== expect) return null;
  try {
    const body = JSON.parse(Buffer.from(data, 'base64url').toString());
    if (body.exp && Date.now() > body.exp) return null;
    return body;
  } catch {
    return null;
  }
}

export const PHIEN_GIAY = 60 * 60 * 12;

// Chìa khoá khẩn cấp (ADMIN_PASSWORD cũ) = chủ hệ thống
export function adminToken() {
  return signToken({ role: 'admin' }, PHIEN_GIAY);
}

// Tài khoản riêng: id + số phiên (đổi mật khẩu / khoá -> phiên cũ hết hiệu lực)
export function taiKhoanToken(id, phien) {
  return signToken({ kind: 'tk', id, p: phien }, PHIEN_GIAY);
}

// Chỉ kiểm chữ ký; quyền thật kiểm ở lib/guard.js (đọc DB)
export function isAdminToken(token) {
  const p = verifyToken(token);
  return !!(p && (p.role === 'admin' || p.kind === 'tk'));
}
