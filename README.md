# Roses Lolas

**Tienda en línea de flores y detalles en Manta, Ecuador.** Catálogo público con carrito y pedidos enviados por WhatsApp, más un panel de administración privado para gestionar productos, categorías, ajustes y pedidos desde el celular.

[**Ver tienda**](https://roses-lolas.vercel.app) · [**Panel de administración**](https://roses-lolas.vercel.app/admin)

## Qué incluye

### Tienda pública

- **Catálogo inicial** con 61 productos, 8 categorías, 10 destacados, descripciones, precios en formato `$32,00` y galería de fotos por producto.
- **Inicio** con hero, categorías, destacados, galería, sección de pedidos personalizados y preguntas frecuentes.
- **Catálogo** con búsqueda, filtros por categoría, orden y carga de más productos.
- **Detalle de producto** con galería, cantidad, productos relacionados y consulta directa por WhatsApp.
- **Carrito** persistente en el navegador (`localStorage`) con cantidades y subtotal.
- **Checkout** con datos de la clienta, retiro en tienda o delivery, fecha, horario y notas. Sin pagos en línea.
- Al confirmar un pedido:
  1. Se guarda en la base de datos con un código `RL-XXXXX`.
  2. Se abre WhatsApp con un mensaje prearmado (cliente, entrega, detalle, total y código) al número configurado en la tienda.
  3. En escritorio se abre en una pestaña nueva; en móvil navega en la misma pestaña para usar la app de WhatsApp.
- **Diseño mobile-first** en español, con tipografías Cormorant Garamond, Jost y Great Vibes, y paleta rosa/vino.

### Panel de administración (`/admin`)

- **Login** para una única administradora: contraseña con hash `scrypt`, sesión de 30 días en cookie `HttpOnly`, `SameSite=Lax` y `Secure` en HTTPS, y límite de intentos por IP.
- **Pedidos:** listado con filtros y contadores por estado (`nuevo`, `confirmado`, `preparando`, `enviado`, `entregado`, `cancelado`), detalle completo, cambio de estado, notas internas, enlace directo al WhatsApp de la clienta (normaliza celulares ecuatorianos como `0991234567` → `593991234567`) y eliminación.
- **Productos:** alta, edición, eliminación, fotos (comprimidas en el navegador y subidas a Vercel Blob), precio, categoría, etiqueta, descripción, orden, destacado y visibilidad en la tienda.
- **Categorías:** alta, edición, eliminación (con protección si tiene productos), descripción y orden.
- **Ajustes:** nombre, eslogan, anuncio, textos del inicio, WhatsApp principal y secundario, Instagram, ubicación, nota de delivery, métodos de pago y cambio de contraseña.

## Stack

| Capa | Tecnología |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router 7, lucide-react |
| Backend | Vercel Functions (Node.js ESM) en `api/` |
| Base de datos | PostgreSQL (Neon) con `pg` |
| Imágenes | Vercel Blob (tienda público) |
| Despliegue | Vercel (build estático + funciones serverless) |
| Pruebas | Flujos E2E con Playwright sobre la build y producción |

## Estructura del proyecto

```text
api/                    Funciones serverless
  _lib/                 Utilidades compartidas: db, http, auth, shop
  admin.js              CRUD de productos, categorías, pedidos y ajustes (requiere sesión)
  auth.js               Login, logout, sesión y cambio de contraseña
  orders.js             Creación pública de pedidos con validación y cálculo de precios
  store.js              Lectura pública de productos, categorías y ajustes
  upload.js             Subida de imágenes a Vercel Blob (requiere sesión)
db/schema.sql           Esquema PostgreSQL (tablas, índices y trigger updated_at)
scripts/
  migrate.mjs           Aplica db/schema.sql
  seed.mjs              Carga catálogo, ajustes y administradora inicial (idempotente)
  upload-images.mjs     Importación inicial de imágenes y generación de seed-data.json
  seed-data.json        Catálogo inicial (8 categorías, 61 productos, ajustes)
public/                 Logos, favicons y manifiesto
src/
  admin/                Panel de administración
  components/           Header, footer, modal de producto, carrito, diálogos, etc.
  context/              Tienda, carrito y toasts
  lib/                  API, formato, tipos, estado de pedidos, WhatsApp, imágenes
  pages/                Inicio, catálogo, checkout y 404
  index.css             Tokens de tema y clases base de Tailwind v4
vercel.json             Build, salida y rewrites de SPA
```

## Puesta en marcha local

Requisitos: Node.js 20 o superior y una base de datos PostgreSQL (Neon) con extensión `pgcrypto`.

```bash
npm install
cp .env.example .env.local   # completa las variables
npm run db:migrate           # crea las tablas
npm run db:seed              # carga el catálogo y la administradora inicial
npm run dev                  # inicia la SPA en http://localhost:5173
```

`npm run dev` levanta solo la SPA. Para probar las funciones de `api/` localmente puedes usar Vercel CLI (`vercel dev`) o desplegar un preview en Vercel.

### Variables de entorno

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | Conexión PostgreSQL usada por la API y los scripts. |
| `BLOB_READ_WRITE_TOKEN` | Token de lectura/escritura de Vercel Blob para subir imágenes. |
| `SESSION_SECRET` | Secreto para firmar la cookie de sesión del panel. |
| `ADMIN_EMAIL` | Solo para `db:seed`: correo de la administradora inicial. |
| `ADMIN_PASSWORD` | Solo para `db:seed`: contraseña inicial (mínimo 8 caracteres). |

No subas `.env.local` ni `.vercel/` al repositorio: ya están incluidos en `.gitignore` y `.vercelignore`.

### Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo de Vite. |
| `npm run build` | Chequeo de tipos (`tsc --noEmit`) y build de producción en `dist/`. |
| `npm run preview` | Sirve la build localmente. |
| `npm run typecheck` | Solo chequeo de tipos. |
| `npm run db:migrate` | Aplica `db/schema.sql` a la base configurada. |
| `npm run db:seed` | Carga categorías, productos, ajustes y administradora (idempotente). |

## API

| Ruta | Método | Descripción |
| --- | --- | --- |
| `/api/store` | `GET` | Productos activos, categorías y ajustes públicos. |
| `/api/orders` | `POST` | Crea un pedido. El servidor valida datos, productos activos y recalcula precios y total. |
| `/api/auth` | `GET` | Estado de la sesión actual. |
| `/api/auth` | `POST` | Acciones `login`, `logout` y `change_password`. |
| `/api/admin` | `GET` | Datos completos del panel (requiere sesión). |
| `/api/admin` | `POST` | Acciones `save_product`, `delete_product`, `save_category`, `delete_category`, `update_order`, `delete_order` y `save_settings` (requieren sesión). |
| `/api/upload` | `POST` | Sube una imagen en data URL a Vercel Blob (requiere sesión, máximo 4 MB). |

Los pedidos guardan una copia del nombre y precio de cada producto al momento de la compra, por lo que editar o eliminar productos no altera pedidos pasados.

## Despliegue en Vercel

1. Importa el repositorio en Vercel o ejecuta `vercel --prod` desde la raíz.
2. Configura las variables `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN` y `SESSION_SECRET` en Production (y Preview si lo usas).
3. Vercel ejecuta `npm run build`, publica `dist/` y expone `api/` como funciones serverless. Los rewrites de `vercel.json` envían cualquier ruta que no empiece por `/api/` a `index.html` para el enrutado de la SPA.

## Seguridad y privacidad

- Solo existe una cuenta de administración; no hay registro público.
- Las contraseñas se guardan con `scrypt` y salt aleatorio.
- La sesión se firma con HMAC-SHA256 y se invalida al cerrar sesión o cambiar la contraseña.
- Los endpoints de administración y subida exigen sesión válida.
- Los límites de intentos de login son por IP y por proceso.
- La tienda no procesa pagos ni guarda datos de tarjetas.
- Las imágenes subidas desde el panel se comprimen en el cliente (WebP/JPEG) antes de enviarse.

## Catálogo inicial

El catálogo de lanzamiento se importó del sitio de Canva de Roses Lolas: 8 categorías, 61 productos y 10 destacados. Las imágenes optimizadas viven en Vercel Blob y el catálogo base en `scripts/seed-data.json`.
