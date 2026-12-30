import { query } from './_lib/db.js';
import { handleError, HttpError, json, methodNotAllowed, readJson } from './_lib/http.js';
import { assert } from './_lib/auth.js';
import { randomCode } from './_lib/shop.js';

const DELIVERY_TIMES = ['', 'Sin preferencia', 'Mañana (10:00 - 13:00)', 'Tarde (15:00 - 19:00)', 'Noche (19:00 - 21:00)'];

function cleanText(value, max) {
  return String(value ?? '').replace(/\r\n/g, '\n').trim().slice(0, max);
}

// POST /api/orders — registra un pedido y devuelve el pedido con precios oficiales
export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  try {
    const body = await readJson(req);

    const customer_name = cleanText(body.customer_name, 100);
    const customer_phone = cleanText(body.customer_phone, 30);
    const delivery_type = body.delivery_type === 'delivery' ? 'delivery' : body.delivery_type === 'pickup' ? 'pickup' : null;
    const address = cleanText(body.address, 300);
    const location_ref = cleanText(body.location_ref, 500);
    const delivery_time = DELIVERY_TIMES.includes(cleanText(body.delivery_time, 60)) ? cleanText(body.delivery_time, 60) : '';
    const note = cleanText(body.note, 800);
    let delivery_date = cleanText(body.delivery_date, 10);
    if (delivery_date && !/^\d{4}-\d{2}-\d{2}$/.test(delivery_date)) delivery_date = '';

    assert(customer_name.length >= 2, 'Escribe tu nombre completo.');
    assert(customer_phone.replace(/\D/g, '').length >= 7, 'Escribe un número de WhatsApp válido.');
    assert(delivery_type, 'Elige cómo quieres recibir tu pedido.');
    if (delivery_type === 'delivery') {
      assert(address.length >= 5, 'Escribe la dirección de entrega.');
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    assert(rawItems.length > 0, 'Tu pedido está vacío.');
    assert(rawItems.length <= 60, 'El pedido tiene demasiados productos distintos.');

    const wanted = new Map();
    for (const it of rawItems) {
      const qty = Number(it?.quantity);
      const id = String(it?.product_id || '');
      if (!/^[0-9a-f-]{36}$/i.test(id)) continue;
      if (!Number.isInteger(qty) || qty < 1 || qty > 99) throw new HttpError(400, 'Cantidad inválida en el pedido.');
      wanted.set(id, (wanted.get(id) || 0) + qty);
    }
    assert(wanted.size > 0, 'Tu pedido está vacío.');
    for (const qty of wanted.values()) assert(qty <= 99, 'La cantidad máxima por producto es 99.');

    const ids = [...wanted.keys()];
    const prodRes = await query(
      `select id, name, tag, price, images from products where active = true and id = any($1::uuid[])`,
      [ids]
    );
    assert(prodRes.rowCount === ids.length, 'Algún producto de tu pedido ya no está disponible. Actualiza tu pedido e inténtalo de nuevo.');

    const items = prodRes.rows.map((p) => {
      const quantity = wanted.get(p.id);
      return {
        product_id: p.id,
        name: p.name,
        tag: p.tag || 'Ramo',
        price: Number(p.price),
        quantity,
        image: Array.isArray(p.images) && p.images.length ? p.images[0] : '',
      };
    });
    const subtotal = Math.round(items.reduce((sum, it) => sum + it.price * it.quantity, 0) * 100) / 100;

    let inserted = null;
    let lastErr = null;
    for (let attempt = 0; attempt < 6 && !inserted; attempt++) {
      const code = `RL-${randomCode(5)}`;
      try {
        const r = await query(
          `insert into orders (code, customer_name, customer_phone, delivery_type, address, location_ref,
             delivery_date, delivery_time, note, items, subtotal, total)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$11)
           returning id, code, created_at, status`,
          [
            code,
            customer_name,
            customer_phone,
            delivery_type,
            delivery_type === 'delivery' ? address : null,
            delivery_type === 'delivery' ? location_ref || null : null,
            delivery_date || null,
            delivery_time || null,
            note || null,
            JSON.stringify(items),
            subtotal,
          ]
        );
        inserted = r.rows[0];
      } catch (err) {
        lastErr = err;
        if (err.code !== '23505') throw err; // reintentar solo si el código se repite
      }
    }
    if (!inserted) throw lastErr || new Error('No se pudo generar el código del pedido');

    json(res, 201, {
      ok: true,
      order: {
        id: inserted.id,
        code: inserted.code,
        created_at: inserted.created_at,
        status: inserted.status,
        customer_name,
        customer_phone,
        delivery_type,
        address: delivery_type === 'delivery' ? address : '',
        location_ref: delivery_type === 'delivery' ? location_ref : '',
        delivery_date: delivery_date || '',
        delivery_time,
        note,
        items,
        subtotal,
        total: subtotal,
      },
    });
  } catch (err) {
    handleError(res, err);
  }
}
