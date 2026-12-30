import { query } from './_lib/db.js';
import { handleError, HttpError, json, methodNotAllowed, readJson } from './_lib/http.js';
import { assert, requireAdmin } from './_lib/auth.js';
import { getSettings, mapProduct, normalizeSettings, randomCode, SETTINGS_KEYS, slugify } from './_lib/shop.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ORDER_STATUSES = ['nuevo', 'confirmado', 'preparando', 'enviado', 'entregado', 'cancelado'];

function text(value, max) {
  return String(value ?? '').replace(/\r\n/g, '\n').trim().slice(0, max);
}

function uuid(value, field = 'id') {
  const v = String(value || '');
  assert(UUID_RE.test(v), `Identificador inválido (${field}).`);
  return v;
}

function mapOrder(row) {
  return {
    id: row.id,
    code: row.code,
    customer_name: row.customer_name,
    customer_phone: row.customer_phone,
    delivery_type: row.delivery_type,
    address: row.address || '',
    location_ref: row.location_ref || '',
    delivery_date: row.delivery_date || '',
    delivery_time: row.delivery_time || '',
    note: row.note || '',
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal),
    total: Number(row.total),
    status: row.status,
    admin_notes: row.admin_notes || '',
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

const ORDER_COLS = `id, code, customer_name, customer_phone, delivery_type, address, location_ref,
  to_char(delivery_date, 'YYYY-MM-DD') as delivery_date, delivery_time, note, items, subtotal, total,
  status, admin_notes, created_at, updated_at`;

async function getAllData() {
  const [settings, categories, products, orders] = await Promise.all([
    getSettings(),
    query('select id, name, slug, description, sort_order, created_at, updated_at from categories order by sort_order asc, name asc'),
    query('select * from products order by sort_order asc, name asc'),
    query(`select ${ORDER_COLS} from orders order by created_at desc limit 500`),
  ]);
  return {
    settings,
    categories: categories.rows,
    products: products.rows.map((r) => mapProduct(r, { admin: true })),
    orders: orders.rows.map(mapOrder),
  };
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return methodNotAllowed(res, ['GET', 'POST']);
  try {
    const admin = await requireAdmin(req, res);
    if (!admin) return;

    if (req.method === 'GET') {
      return json(res, 200, await getAllData());
    }

    const body = await readJson(req);
    const action = String(body.action || '');

    // ---------------- Productos ----------------
    if (action === 'save_product') {
      const name = text(body.name, 120);
      assert(name.length >= 2, 'El nombre del producto es obligatorio.');
      const price = Number(body.price);
      assert(Number.isFinite(price) && price >= 0 && price <= 100000, 'Ingresa un precio válido.');
      const tag = text(body.tag, 30) || 'Ramo';
      const description = text(body.description, 4000);
      const images = (Array.isArray(body.images) ? body.images : [])
        .filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u))
        .slice(0, 8);
      const active = body.active !== false;
      const featured = !!body.featured;
      const sortOrder = Number.isFinite(Number(body.sort_order)) ? Math.trunc(Number(body.sort_order)) : 0;
      let categoryId = body.category_id ? String(body.category_id) : null;
      if (categoryId) {
        uuid(categoryId, 'category_id');
        const c = await query('select id from categories where id = $1', [categoryId]);
        assert(c.rowCount, 'La categoría seleccionada no existe.');
      } else {
        categoryId = null;
      }

      if (body.id) {
        const id = uuid(body.id);
        const r = await query(
          `update products set name=$1, tag=$2, description=$3, price=$4, images=$5::jsonb, active=$6,
             featured=$7, sort_order=$8, category_id=$9
           where id=$10 returning *`,
          [name, tag, description, price, JSON.stringify(images), active, featured, sortOrder, categoryId, id]
        );
        assert(r.rowCount, 'Producto no encontrado.');
        return json(res, 200, { ok: true, product: mapProduct(r.rows[0], { admin: true }) });
      }

      const slug = `${slugify(name)}-${randomCode(4).toLowerCase()}`;
      const r = await query(
        `insert into products (slug, category_id, name, tag, description, price, images, active, featured, sort_order)
         values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10) returning *`,
        [slug, categoryId, name, tag, description, price, JSON.stringify(images), active, featured, sortOrder]
      );
      return json(res, 201, { ok: true, product: mapProduct(r.rows[0], { admin: true }) });
    }

    if (action === 'delete_product') {
      const id = uuid(body.id);
      await query('delete from products where id = $1', [id]);
      return json(res, 200, { ok: true });
    }

    // ---------------- Categorías ----------------
    if (action === 'save_category') {
      const name = text(body.name, 60);
      assert(name.length >= 2, 'El nombre de la categoría es obligatorio.');
      const description = text(body.description, 300);
      const sortOrder = Number.isFinite(Number(body.sort_order)) ? Math.trunc(Number(body.sort_order)) : 0;

      if (body.id) {
        const id = uuid(body.id);
        const r = await query(
          'update categories set name=$1, description=$2, sort_order=$3 where id=$4 returning *',
          [name, description, sortOrder, id]
        );
        assert(r.rowCount, 'Categoría no encontrada.');
        return json(res, 200, { ok: true, category: r.rows[0] });
      }

      const base = slugify(name);
      let slug = base;
      for (let i = 2; i < 50; i++) {
        const exists = await query('select 1 from categories where slug = $1', [slug]);
        if (!exists.rowCount) break;
        slug = `${base}-${i}`;
      }
      const r = await query(
        'insert into categories (name, slug, description, sort_order) values ($1,$2,$3,$4) returning *',
        [name, slug, description, sortOrder]
      );
      return json(res, 201, { ok: true, category: r.rows[0] });
    }

    if (action === 'delete_category') {
      const id = uuid(body.id);
      await query('delete from categories where id = $1', [id]);
      return json(res, 200, { ok: true });
    }

    // ---------------- Pedidos ----------------
    if (action === 'update_order') {
      const id = uuid(body.id);
      const sets = [];
      const params = [];
      if (body.status !== undefined) {
        const status = String(body.status);
        assert(ORDER_STATUSES.includes(status), 'Estado de pedido inválido.');
        params.push(status);
        sets.push(`status = $${params.length}`);
      }
      if (body.admin_notes !== undefined) {
        params.push(text(body.admin_notes, 2000) || null);
        sets.push(`admin_notes = $${params.length}`);
      }
      assert(sets.length > 0, 'Nada que actualizar.');
      params.push(id);
      const r = await query(`update orders set ${sets.join(', ')} where id = $${params.length} returning ${ORDER_COLS}`, params);
      assert(r.rowCount, 'Pedido no encontrado.');
      return json(res, 200, { ok: true, order: mapOrder(r.rows[0]) });
    }

    if (action === 'delete_order') {
      const id = uuid(body.id);
      await query('delete from orders where id = $1', [id]);
      return json(res, 200, { ok: true });
    }

    // ---------------- Ajustes ----------------
    if (action === 'save_settings') {
      const current = await getSettings();
      const incoming = body.settings && typeof body.settings === 'object' ? body.settings : {};
      const merged = { ...current };
      for (const key of SETTINGS_KEYS) {
        if (incoming[key] === undefined) continue;
        if (key === 'payment_methods') {
          merged[key] = Array.isArray(incoming[key])
            ? incoming[key].map((s) => String(s).trim()).filter(Boolean).slice(0, 10)
            : String(incoming[key]).split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 10);
        } else {
          merged[key] = String(incoming[key] ?? '').trim().slice(0, 600);
        }
      }
      const normalized = normalizeSettings(merged);
      assert(normalized.whatsapp.length >= 9, 'El número de WhatsApp debe incluir código de país (ej. 593961083000).');
      await query(
        `insert into settings (key, value) values ('shop', $1::jsonb)
         on conflict (key) do update set value = excluded.value, updated_at = now()`,
        [JSON.stringify(normalized)]
      );
      return json(res, 200, { ok: true, settings: normalized });
    }

    return json(res, 400, { error: 'Acción no reconocida.' });
  } catch (err) {
    if (err instanceof HttpError) return handleError(res, err);
    handleError(res, err);
  }
}
