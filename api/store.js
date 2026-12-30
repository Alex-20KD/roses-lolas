import { query } from './_lib/db.js';
import { getSettings, mapProduct } from './_lib/shop.js';
import { handleError, json, methodNotAllowed } from './_lib/http.js';

// GET /api/store — datos públicos de la tienda (ajustes, categorías y productos activos)
export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  try {
    const [settings, categories, products] = await Promise.all([
      getSettings(),
      query('select id, name, slug, description, sort_order from categories order by sort_order asc, name asc'),
      query(
        `select id, category_id, name, slug, tag, description, price, images, active, featured, sort_order
         from products where active = true order by sort_order asc, name asc`
      ),
    ]);
    json(res, 200, {
      settings,
      categories: categories.rows,
      products: products.rows.map((r) => mapProduct(r)),
    });
  } catch (err) {
    handleError(res, err);
  }
}
