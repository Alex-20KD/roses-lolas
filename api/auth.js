import { query } from './_lib/db.js';
import { handleError, json, methodNotAllowed, readJson } from './_lib/http.js';
import {
  assert,
  checkLoginRate,
  clearSessionCookie,
  getAdminFromRequest,
  hashPassword,
  requireAdmin,
  resetLoginRate,
  setSessionCookie,
  signSession,
  verifyPassword,
} from './_lib/auth.js';

function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const admin = await getAdminFromRequest(req);
      return json(res, 200, { authenticated: !!admin, email: admin?.email || null });
    }

    if (req.method !== 'POST') return methodNotAllowed(res, ['GET', 'POST']);
    const body = await readJson(req);
    const action = String(body.action || '');

    if (action === 'login') {
      const ip = clientIp(req);
      if (!checkLoginRate(ip)) return json(res, 429, { error: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.' });
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      assert(email && password, 'Escribe tu correo y contraseña.');
      const r = await query('select id, email, password_hash from admin_users where lower(email) = $1', [email]);
      if (!r.rowCount || !verifyPassword(password, r.rows[0].password_hash)) {
        return json(res, 401, { error: 'Correo o contraseña incorrectos.' });
      }
      resetLoginRate(ip);
      const admin = r.rows[0];
      setSessionCookie(req, res, signSession(admin));
      return json(res, 200, { ok: true, authenticated: true, email: admin.email });
    }

    if (action === 'logout') {
      clearSessionCookie(req, res);
      return json(res, 200, { ok: true });
    }

    if (action === 'change_password') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const current = String(body.current_password || '');
      const next = String(body.new_password || '');
      assert(current && next, 'Completa tu contraseña actual y la nueva.');
      assert(next.length >= 8, 'La nueva contraseña debe tener al menos 8 caracteres.');
      assert(next.length <= 100, 'La contraseña es demasiado larga.');
      const r = await query('select password_hash from admin_users where id = $1', [admin.id]);
      if (!r.rowCount || !verifyPassword(current, r.rows[0].password_hash)) {
        return json(res, 400, { error: 'Tu contraseña actual no es correcta.' });
      }
      const newHash = hashPassword(next);
      await query('update admin_users set password_hash = $1 where id = $2', [newHash, admin.id]);
      setSessionCookie(req, res, signSession(admin));
      return json(res, 200, { ok: true });
    }

    return json(res, 400, { error: 'Acción no reconocida.' });
  } catch (err) {
    handleError(res, err);
  }
}
