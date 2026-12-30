// Carga el catálogo inicial en la base de datos (idempotente, upsert por slug).
// Uso: node scripts/seed.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { loadEnv } from './migrate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
loadEnv();

const seed = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed-data.json'), 'utf8'));

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@roseslolas.com').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });

try {
  const client = await pool.connect();
  try {
    await client.query('begin');

    // Admin
    const existingAdmin = await client.query('select id from admin_users where email = $1', [ADMIN_EMAIL]);
    if (existingAdmin.rowCount === 0) {
      if (ADMIN_PASSWORD.length < 8) {
        throw new Error('Define ADMIN_PASSWORD (mínimo 8 caracteres) en el entorno o en .env.local para crear la administradora.');
      }
      await client.query('insert into admin_users (email, password_hash) values ($1, $2)', [ADMIN_EMAIL, hashPassword(ADMIN_PASSWORD)]);
      console.log(`✓ Administradora creada: ${ADMIN_EMAIL}`);
    } else {
      console.log(`• Administradora ya existe: ${ADMIN_EMAIL}`);
    }

    // Ajustes
    await client.query(
      `insert into settings (key, value) values ('shop', $1::jsonb)
       on conflict (key) do update set value = excluded.value, updated_at = now()`,
      [JSON.stringify(seed.settings)]
    );
    console.log('✓ Ajustes de la tienda guardados');

    // Categorías
    const catIds = new Map();
    for (const c of seed.categories) {
      const r = await client.query(
        `insert into categories (slug, name, description, sort_order) values ($1, $2, $3, $4)
         on conflict (slug) do update set name = excluded.name, description = excluded.description, sort_order = excluded.sort_order
         returning id`,
        [c.slug, c.name, c.description || '', c.sort_order || 0]
      );
      catIds.set(c.slug, r.rows[0].id);
    }
    console.log(`✓ ${seed.categories.length} categorías`);

    // Productos
    let n = 0;
    for (const p of seed.products) {
      const categoryId = catIds.get(p.category) || null;
      await client.query(
        `insert into products (slug, category_id, name, tag, description, price, images, active, featured, sort_order)
         values ($1, $2, $3, $4, $5, $6, $7::jsonb, true, $8, $9)
         on conflict (slug) do update set
           category_id = excluded.category_id,
           name = excluded.name,
           tag = excluded.tag,
           description = excluded.description,
           price = excluded.price,
           images = excluded.images,
           featured = excluded.featured,
           sort_order = excluded.sort_order`,
        [p.slug, categoryId, p.name, p.tag || 'Ramo', p.description, p.price, JSON.stringify(p.image_urls || []), !!p.featured, p.sort_order || 0]
      );
      n++;
    }
    console.log(`✓ ${n} productos`);

    await client.query('commit');
  } catch (err) {
    await client.query('rollback');
    throw err;
  } finally {
    client.release();
  }
  console.log('✓ Catálogo inicial cargado');
} catch (err) {
  console.error('✗ Error en seed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
