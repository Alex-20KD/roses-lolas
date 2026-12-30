import crypto from 'node:crypto';
import { query } from './db.js';
import { HttpError, json, parseCookies, serializeCookie } from './http.js';

export const SESSION_COOKIE = 'rl_session';
const SESSION_DAYS = 30;

function getSecret() {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error('SESSION_SECRET no configurado');
  return s;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, stored) {
  try {
    const [scheme, salt, hash] = String(stored).split('$');
    if (scheme !== 'scrypt' || !salt || !hash) return false;
    const expected = Buffer.from(hash, 'hex');
    const actual = crypto.scryptSync(password, salt, expected.length);
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export function signSession(user) {
  const payload = Buffer.from(
    JSON.stringify({ uid: user.id, email: user.email, exp: Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token) {
  try {
    const [payload, sig] = String(token).split('.');
    if (!payload || !sig) return null;
    const expected = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data?.uid || !data?.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

function isSecure(req) {
  return (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

export function setSessionCookie(req, res, token) {
  res.setHeader(
    'Set-Cookie',
    serializeCookie(SESSION_COOKIE, token, { maxAge: SESSION_DAYS * 24 * 60 * 60, secure: isSecure(req) })
  );
}

export function clearSessionCookie(req, res) {
  res.setHeader('Set-Cookie', serializeCookie(SESSION_COOKIE, '', { maxAge: 0, secure: isSecure(req) }));
}

export async function getAdminFromRequest(req) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const data = verifySessionToken(token);
  if (!data) return null;
  const r = await query('select id, email from admin_users where id = $1', [data.uid]);
  if (!r.rowCount) return null;
  return { id: r.rows[0].id, email: r.rows[0].email };
}

export async function requireAdmin(req, res) {
  const admin = await getAdminFromRequest(req);
  if (!admin) {
    json(res, 401, { error: 'Tu sesión expiró. Inicia sesión de nuevo.' });
    return null;
  }
  return admin;
}

// Límite simple de intentos de inicio de sesión (por proceso)
const attempts = new Map();
export function checkLoginRate(ip) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const entry = attempts.get(ip) || { count: 0, start: now };
  if (now - entry.start > windowMs) {
    entry.count = 0;
    entry.start = now;
  }
  if (entry.count >= 12) return false;
  entry.count += 1;
  attempts.set(ip, entry);
  return true;
}
export function resetLoginRate(ip) {
  attempts.delete(ip);
}

export function assert(condition, message, status = 400) {
  if (!condition) throw new HttpError(status, message);
}
