// Ejecuta db/schema.sql contra la base de datos configurada en .env.local / proceso
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

export function loadEnv() {
  const file = path.join(root, '.env.local');
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      if (!line || line.startsWith('#') || !line.includes('=')) continue;
      const i = line.indexOf('=');
      const key = line.slice(0, i).trim();
      let val = line.slice(i + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
      if (!(key in process.env)) process.env[key] = val;
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  loadEnv();
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  try {
    const sql = fs.readFileSync(path.join(root, 'db', 'schema.sql'), 'utf8');
    await pool.query(sql);
    console.log('✓ Esquema aplicado correctamente');
  } catch (err) {
    console.error('✗ Error aplicando esquema:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
