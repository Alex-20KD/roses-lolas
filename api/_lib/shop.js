import { query } from './db.js';

export const DEFAULT_SETTINGS = {
  shop_name: 'Roses Lolas',
  tagline: 'Flores y detalles',
  announcement: 'Pedidos por WhatsApp · Retiro en Barrio San Agustín o delivery coordinado',
  hero_title: 'Flores y detalles que enamoran',
  hero_subtitle: 'Ramos, boxes y sorpresas hechas con amor en Manta. Arma tu pedido y envíalo directo a nuestro WhatsApp.',
  whatsapp: '593961083000',
  whatsapp_display: '+593 96 108 3000',
  whatsapp_secondary: '593963924026',
  whatsapp_secondary_display: '+593 96 392 4026',
  instagram: 'roseslolas',
  location: 'Somos una tienda online. Puedes retirar tus detalles en Barrio San Agustín, Manta (pide la ubicación GPS por WhatsApp).',
  delivery_note: 'Envíanos la ubicación GPS donde deseas la entrega para cotizar con un taxi o motorizado según el tamaño del detalle.',
  payment_methods: [
    'Pago con tarjeta de crédito (Payphone)',
    'Western Union',
    'Transferencias',
    'Efectivo (mínimo 50% del pago para agendar tu pedido o el valor total)',
  ],
  checkout_note: 'Los pedidos se confirman por WhatsApp. Los valores de delivery se cotizan según tu ubicación y el tamaño del detalle.',
};

export const SETTINGS_KEYS = Object.keys(DEFAULT_SETTINGS);

export function normalizeSettings(value) {
  const merged = { ...DEFAULT_SETTINGS, ...(value && typeof value === 'object' ? value : {}) };
  if (typeof merged.payment_methods === 'string') {
    merged.payment_methods = merged.payment_methods.split('\n').map((s) => s.trim()).filter(Boolean);
  }
  if (!Array.isArray(merged.payment_methods)) merged.payment_methods = [...DEFAULT_SETTINGS.payment_methods];
  for (const key of ['whatsapp', 'whatsapp_secondary']) {
    merged[key] = String(merged[key] || '').replace(/\D/g, '');
  }
  for (const key of SETTINGS_KEYS) {
    if (merged[key] === undefined || merged[key] === null) merged[key] = DEFAULT_SETTINGS[key];
  }
  return merged;
}

export async function getSettings() {
  const r = await query("select value from settings where key = 'shop'");
  if (!r.rowCount) return normalizeSettings({});
  return normalizeSettings(r.rows[0].value);
}

export function mapProduct(row, { admin = false } = {}) {
  const base = {
    id: row.id,
    category_id: row.category_id,
    name: row.name,
    tag: row.tag || 'Ramo',
    description: row.description || '',
    price: Number(row.price),
    images: Array.isArray(row.images) ? row.images : [],
    active: !!row.active,
    featured: !!row.featured,
    sort_order: Number(row.sort_order) || 0,
  };
  if (admin) {
    return { ...base, slug: row.slug, created_at: row.created_at, updated_at: row.updated_at };
  }
  return { ...base, slug: row.slug };
}

export function slugify(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'item';
}

export function randomCode(length = 5) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < length; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}
