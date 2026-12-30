// Imágenes fijas del sitio (galería e imágenes informativas alojadas en Vercel Blob)
const BLOB_BASE = 'https://ahv0e7wvw0czawy3.public.blob.vercel-storage.com/sitio';

export const GALLERY: { src: string; alt: string }[] = [
  { src: `${BLOB_BASE}/galeria-1.webp`, alt: 'Canasta de regalo con flores y detalles de Roses Lolas' },
  { src: `${BLOB_BASE}/galeria-2.webp`, alt: 'Clienta feliz con su ramo de flores' },
  { src: `${BLOB_BASE}/galeria-3.webp`, alt: 'Ramo corazón de rosas rojas con corona y mariposas' },
  { src: `${BLOB_BASE}/galeria-4.webp`, alt: 'Ramo de rosas rosadas en forma de corazón' },
  { src: `${BLOB_BASE}/galeria-5.webp`, alt: 'Ramo gigante de rosas de colores' },
  { src: `${BLOB_BASE}/galeria-6.webp`, alt: 'Preparando ramos y detalles en Roses Lolas' },
];

export const SITE_IMAGES = {
  pago: `${BLOB_BASE}/pago.webp`,
  entrega: `${BLOB_BASE}/entrega.webp`,
};

export const HERO_IMAGE = `${BLOB_BASE}/galeria-3.webp`;
export const HERO_IMAGE_ALT = 'Ramo corazón de rosas rojas con corona de piedras y mariposas';

export const LOGO = '/logo-roses-lolas.webp';
export const LOGO_LIGHT = '/logo-roses-lolas-light.webp';

export const STORAGE_KEYS = {
  cart: 'rl_cart_v1',
  lastOrder: 'rl_last_order_v1',
  contact: 'rl_contact_v1',
};
