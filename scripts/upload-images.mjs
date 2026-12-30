// Sube las imágenes procesadas del catálogo inicial a Vercel Blob y genera scripts/seed-data.json
// Uso: node scripts/upload-images.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { put } from '@vercel/blob';
import { loadEnv } from './migrate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
loadEnv();

const SRC = '/tmp/opencode/rl_seed';
const catalog = JSON.parse(fs.readFileSync(path.join(SRC, 'catalog.json'), 'utf8'));

const IMG_DIRS = [
  { dir: path.join(SRC, 'img'), prefix: 'productos' },
  { dir: path.join(SRC, 'site'), prefix: 'sitio' },
];

const urlByFile = {};
const jobs = [];
for (const { dir, prefix } of IMG_DIRS) {
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.webp')) continue;
    jobs.push({ dir, prefix, file });
  }
}

const CONCURRENCY = 5;
let index = 0;
async function worker() {
  while (index < jobs.length) {
    const job = jobs[index++];
    const body = fs.readFileSync(path.join(job.dir, job.file));
    const blob = await put(`${job.prefix}/${job.file}`, body, {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'image/webp',
      cacheControlMaxAge: 31536000,
    });
    urlByFile[job.file] = blob.url;
    if (index % 15 === 0) console.log(`  subidas ${index}/${jobs.length}`);
  }
}

console.log(`Subiendo ${jobs.length} imágenes a Vercel Blob...`);
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
console.log('✓ Imágenes subidas');

const products = catalog.products.map((p) => ({
  ...p,
  image_urls: p.images.map((f) => urlByFile[f]),
}));
const site = {};
for (const [k, f] of Object.entries(catalog.site_images || {})) {
  if (urlByFile[f]) site[k] = urlByFile[f];
}

const seed = {
  categories: catalog.categories,
  products,
  settings: catalog.settings,
  site,
};
fs.writeFileSync(path.join(root, 'scripts', 'seed-data.json'), JSON.stringify(seed, null, 1));
console.log(`✓ scripts/seed-data.json generado (${products.length} productos)`);
