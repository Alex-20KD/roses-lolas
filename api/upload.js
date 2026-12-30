import { put } from '@vercel/blob';
import { handleError, json, methodNotAllowed, readJson } from './_lib/http.js';
import { assert, requireAdmin } from './_lib/auth.js';

const MIME_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// POST /api/upload — sube una imagen (data URL ya comprimida en el navegador) a Vercel Blob
export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  try {
    const admin = await requireAdmin(req, res);
    if (!admin) return;

    const body = await readJson(req);
    const dataUrl = String(body.dataUrl || '');
    const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/);
    assert(match, 'Formato de imagen no válido. Usa JPG, PNG o WebP.');
    const mime = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
    const buffer = Buffer.from(match[2].replace(/\s/g, ''), 'base64');
    assert(buffer.length > 100, 'La imagen está vacía.');
    assert(buffer.length <= 4 * 1024 * 1024, 'La imagen es demasiado grande (máximo 4 MB).');

    const ext = MIME_EXT[mime];
    const rand = Math.random().toString(36).slice(2, 10);
    const pathname = `uploads/${new Date().toISOString().slice(0, 10)}/${Date.now()}-${rand}.${ext}`;
    const blob = await put(pathname, buffer, {
      access: 'public',
      contentType: mime,
      addRandomSuffix: false,
      allowOverwrite: false,
      cacheControlMaxAge: 31536000,
    });
    json(res, 201, { ok: true, url: blob.url });
  } catch (err) {
    handleError(res, err);
  }
}
