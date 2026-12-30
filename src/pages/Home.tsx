import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Flower2,
  Gift,
  Heart,
  MessageCircle,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
} from 'lucide-react';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import SectionHeading from '../components/SectionHeading';
import { InstagramIcon, WhatsAppIcon } from '../components/Icons';
import { useStoreData } from '../context/StoreContext';
import { GALLERY, HERO_IMAGE, HERO_IMAGE_ALT, SITE_IMAGES } from '../lib/assets';
import { formatPrice } from '../lib/format';
import type { Product } from '../lib/types';
import { generalInquiry, waLink } from '../lib/whatsapp';

const TRUST_ITEMS = [
  {
    icon: Flower2,
    title: 'Flores frescas',
    text: 'Seleccionadas una a una para cada detalle.',
  },
  {
    icon: MessageCircle,
    title: 'Pedido por WhatsApp',
    text: 'Sin pagos en línea: armas tu pedido y lo confirmas con nosotras.',
  },
  {
    icon: Truck,
    title: 'Delivery coordinado',
    text: 'Entregamos en Manta con taxi o motorizado según tu ubicación.',
  },
  {
    icon: Gift,
    title: 'Detalles únicos',
    text: 'Para cumpleaños, aniversarios y sorpresas inolvidables.',
  },
];

const ORDER_STEPS = [
  {
    icon: Flower2,
    title: 'Elige tus favoritos',
    text: 'Recorre el catálogo, abre cada detalle y agrégalo a tu pedido con la cantidad que desees.',
  },
  {
    icon: ShoppingBag,
    title: 'Completa tus datos',
    text: 'Indícanos tu nombre, WhatsApp, si lo retiras o quieres delivery, la fecha y algún detalle especial.',
  },
  {
    icon: MessageCircle,
    title: 'Envía por WhatsApp',
    text: 'Se abrirá nuestro chat con el resumen listo. Confirmamos disponibilidad, forma de pago y entrega.',
  },
];

export default function Home() {
  const { settings, categories, products } = useStoreData();
  const [selected, setSelected] = useState<Product | null>(null);
  const closeModal = useCallback(() => setSelected(null), []);

  const waHref = waLink(settings.whatsapp, generalInquiry(settings));
  const instagramHandle = settings.instagram.replace(/^@/, '').trim();

  const heroParts = useMemo(() => {
    const clean = settings.hero_title.trim() || 'Flores y detalles que enamoran';
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length > 2) {
      return { main: words.slice(0, -2).join(' '), accent: words.slice(-2).join(' ') };
    }
    return { main: clean, accent: '' };
  }, [settings.hero_title]);

  const categoryCards = useMemo(
    () =>
      categories.map((cat) => {
        const items = products.filter((p) => p.category_id === cat.id);
        const cover = items.find((p) => p.images.length > 0)?.images[0] ?? '';
        return { ...cat, count: items.length, cover };
      }),
    [categories, products],
  );

  const featured = useMemo(
    () =>
      products
        .filter((p) => p.featured)
        .slice(0, 8),
    [products],
  );

  const minPrice = useMemo(
    () => (products.length ? Math.min(...products.map((p) => p.price)) : 0),
    [products],
  );

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-28 -right-24 h-[420px] w-[420px] rounded-full bg-blush opacity-80 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-[#F8E4D5] opacity-70 blur-3xl"
          aria-hidden="true"
        />

        <div className="container-rl relative grid items-center gap-10 py-11 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-20">
          <div className="animate-fade-up text-center lg:text-left">
            <p className="flex items-center justify-center gap-2 font-script text-3xl leading-none text-brand sm:text-4xl lg:justify-start">
              <Sparkles className="h-5 w-5 text-gold" aria-hidden="true" />
              {settings.tagline}
            </p>
            <h1 className="mt-3 font-display text-[42px] leading-[1.02] font-semibold tracking-[-0.015em] text-wine sm:text-[58px] lg:text-[66px]">
              {heroParts.main}{' '}
              {heroParts.accent && <span className="text-brand italic">{heroParts.accent}</span>}
            </h1>
            <p className="mx-auto mt-5 max-w-lg text-[15px] leading-relaxed text-ink/70 sm:text-base lg:mx-0">
              {settings.hero_subtitle}
            </p>

            <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
              <Link to="/catalogo" className="btn-primary px-7 py-3.5">
                Ver catálogo
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a href={waHref} target="_blank" rel="noreferrer" className="btn-outline px-7 py-3.5">
                <WhatsAppIcon className="h-[18px] w-[18px]" />
                Pedir por WhatsApp
              </a>
            </div>

            <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13px] text-ink/65 lg:justify-start">
              <li className="inline-flex items-center gap-1.5">
                <Heart className="h-3.5 w-3.5 text-brand" /> Hecho a mano en Manta
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-brand" /> Delivery coordinado
              </li>
              <li className="inline-flex items-center gap-1.5">
                <WhatsAppIcon className="h-3.5 w-3.5 text-brand" /> Pedidos por WhatsApp
              </li>
            </ul>
          </div>

          <div className="animate-fade-up relative mx-auto w-full max-w-[420px] [animation-delay:120ms] lg:max-w-[460px]">
            <div className="relative mx-auto aspect-[4/5] w-[82%] overflow-hidden rounded-[999px_999px_36px_36px] border-[6px] border-white bg-blush shadow-[0_45px_80px_-42px_rgba(109,22,51,0.65)]">
              <img
                src={HERO_IMAGE}
                alt={HERO_IMAGE_ALT}
                loading="eager"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="absolute bottom-7 -left-1 flex items-center gap-3 rounded-2xl border border-white/70 bg-white/95 px-4 py-3 shadow-xl backdrop-blur sm:left-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blush text-brand">
                <Heart className="h-4 w-4 fill-current" />
              </span>
              <div>
                <p className="text-[10px] font-medium tracking-[0.16em] text-muted uppercase">Desde</p>
                <p className="font-display text-2xl leading-none font-semibold text-wine">
                  {formatPrice(minPrice)}
                </p>
              </div>
            </div>

            <div className="absolute top-9 -right-1 flex items-center gap-2 rounded-full bg-wine px-4 py-2.5 text-xs font-medium text-cream shadow-xl sm:right-2">
              <Sparkles className="h-4 w-4 text-gold" />
              +{products.length} diseños para sorprender
            </div>
          </div>
        </div>
      </section>

      {/* CONFIANZA */}
      <section className="border-y border-line/70 bg-white/70">
        <div className="container-rl grid grid-cols-2 gap-x-4 gap-y-6 py-8 sm:py-9 lg:grid-cols-4">
          {TRUST_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blush text-brand">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-medium text-wine">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{item.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* CATEGORÍAS */}
      <section id="categorias" className="container-rl py-14 sm:py-20">
        <SectionHeading
          align="left"
          eyebrow="Colecciones"
          title="Explora por categoría"
          subtitle="Encuentra el detalle perfecto para cada momento especial."
        />

        <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 lg:grid-cols-4">
          {categoryCards.map((cat) => (
            <Link
              key={cat.id}
              to={`/catalogo?categoria=${cat.slug}`}
              className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[26px] bg-wine transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_50px_-28px_rgba(109,22,51,0.6)] sm:rounded-[30px]"
            >
              {cat.cover ? (
                <img
                  src={cat.cover}
                  alt={cat.name}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center bg-blush text-brand/30">
                  <Flower2 className="h-14 w-14" />
                </span>
              )}
              <span
                className="absolute inset-0 bg-gradient-to-t from-wine-dark/90 via-wine-dark/35 to-transparent"
                aria-hidden="true"
              />
              <div className="relative p-4 text-cream sm:p-5">
                <p className="text-[11px] font-medium tracking-[0.16em] text-blush/85 uppercase">
                  {cat.count} {cat.count === 1 ? 'detalle' : 'detalles'}
                </p>
                <h3 className="mt-1 font-display text-[22px] leading-[1.05] font-semibold sm:text-[26px]">
                  {cat.name}
                </h3>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blush/95">
                  Ver colección <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* DESTACADOS */}
      {featured.length > 0 && (
        <section className="border-y border-line/60 bg-white/60 py-14 sm:py-20">
          <div className="container-rl">
            <SectionHeading
              eyebrow="Favoritos"
              title="Los más pedidos"
              subtitle="Los detalles que más enamoran a nuestras clientas."
            />
            <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {featured.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onOpen={setSelected}
                  priority={index < 4}
                />
              ))}
            </div>
            <div className="mt-9 flex justify-center">
              <Link to="/catalogo" className="btn-outline px-7">
                Ver todo el catálogo
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* CÓMO PEDIR */}
      <section id="como-pedir" className="relative overflow-hidden bg-blush/55 py-14 sm:py-20">
        <div
          className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-white/60 blur-3xl"
          aria-hidden="true"
        />
        <div className="container-rl relative">
          <SectionHeading
            eyebrow="Así de fácil"
            title="¿Cómo hacer tu pedido?"
            subtitle="Sin registros ni pagos en línea: eliges, completas tus datos y confirmas por WhatsApp."
          />

          <ol className="mt-9 grid gap-4 sm:mt-11 md:grid-cols-3 md:gap-5">
            {ORDER_STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.title}
                  className="relative rounded-[28px] border border-white/80 bg-white/85 p-6 shadow-[0_20px_45px_-36px_rgba(109,22,51,0.55)] backdrop-blur-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-script text-4xl leading-none text-brand">0{index + 1}</span>
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blush text-brand">
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-2xl leading-tight font-semibold text-wine">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink/70">{step.text}</p>
                </li>
              );
            })}
          </ol>

          <div className="mt-8 flex justify-center">
            <Link to="/catalogo" className="btn-primary px-7">
              Quiero armar mi pedido
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* PAGOS Y ENVÍOS */}
      <section id="envios" className="container-rl py-14 sm:py-20">
        <SectionHeading
          eyebrow="Pagos y entregas"
          title="Formas de pago y entrega"
          subtitle="Te acompañamos para que tu sorpresa llegue perfecta y a tiempo."
        />

        <div className="mt-8 grid gap-5 sm:mt-11 lg:grid-cols-2">
          <article className="overflow-hidden rounded-[30px] border border-line/70 bg-white shadow-[0_24px_50px_-38px_rgba(109,22,51,0.5)]">
            <div className="h-44 w-full overflow-hidden bg-blush sm:h-52">
              <img
                src={SITE_IMAGES.pago}
                alt="Formas de pago en Roses Lolas"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-7">
              <p className="font-script text-2xl leading-none text-brand">Pagos flexibles</p>
              <h3 className="mt-1 font-display text-[28px] leading-tight font-semibold text-wine">
                Formas de pago
              </h3>
              <ul className="mt-4 space-y-2.5">
                {settings.payment_methods.map((method) => (
                  <li key={method} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink/80">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blush text-brand">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    <span>{method}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-muted">
                Te compartimos los datos de pago por WhatsApp al confirmar tu pedido.
              </p>
            </div>
          </article>

          <article className="overflow-hidden rounded-[30px] border border-line/70 bg-white shadow-[0_24px_50px_-38px_rgba(109,22,51,0.5)]">
            <div className="h-44 w-full overflow-hidden bg-blush sm:h-52">
              <img
                src={SITE_IMAGES.entrega}
                alt="Entrega de ramos y detalles en Roses Lolas"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-7">
              <p className="font-script text-2xl leading-none text-brand">Entrega y retiro</p>
              <h3 className="mt-1 font-display text-[28px] leading-tight font-semibold text-wine">
                Recibe tu detalle
              </h3>
              <div className="mt-4 space-y-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blush text-brand">
                    <Store className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-wine">Retiro en tienda</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-ink/70">{settings.location}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blush text-brand">
                    <Truck className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-wine">Delivery coordinado</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-ink/70">
                      {settings.delivery_note}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* GALERÍA */}
      <section className="bg-wine bg-[radial-gradient(900px_380px_at_15%_0%,rgba(176,46,85,0.55),transparent_60%)] py-14 text-cream sm:py-20">
        <div className="container-rl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-script text-2xl leading-none text-blush sm:text-3xl">Galería</p>
            <h2 className="mt-2 font-display text-[32px] leading-tight font-semibold sm:text-4xl lg:text-[44px]">
              Momentos que hemos hecho florecer
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-cream/70">
              Cada ramo cuenta una historia. Estas son algunas de las sorpresas que hemos creado con
              amor en Manta.
            </p>
          </div>

          <div className="mt-9 grid grid-cols-2 gap-3 sm:mt-11 sm:gap-4 md:grid-cols-3">
            {GALLERY.map((image) => (
              <figure
                key={image.src}
                className="group relative overflow-hidden rounded-[22px] bg-wine-dark sm:rounded-[26px]"
              >
                <img
                  src={image.src}
                  alt={image.alt}
                  loading="lazy"
                  decoding="async"
                  className="aspect-square h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <span
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-wine-dark/45 to-transparent opacity-0 transition duration-300 group-hover:opacity-100"
                  aria-hidden="true"
                />
              </figure>
            ))}
          </div>

          {instagramHandle && (
            <div className="mt-8 text-center">
              <a
                href={`https://instagram.com/${instagramHandle}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-sm font-medium text-cream transition hover:border-white/60 hover:bg-white/10"
              >
                <InstagramIcon className="h-4 w-4" />
                Síguenos en Instagram · @{instagramHandle}
              </a>
            </div>
          )}
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="container-rl py-14 sm:py-20">
        <div className="relative overflow-hidden rounded-[34px] bg-gradient-to-br from-wine via-[#7C1B3B] to-brand px-6 py-12 text-center shadow-[0_40px_70px_-40px_rgba(109,22,51,0.8)] sm:px-12 sm:py-16">
          <div
            className="pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full border border-white/10"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-12 -bottom-24 h-72 w-72 rounded-full border border-white/10"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute top-5 right-8 font-script text-5xl text-white/10 sm:text-6xl"
            aria-hidden="true"
          >
            Roses Lolas
          </div>
          <p className="font-script text-3xl leading-none text-blush sm:text-4xl">
            ¿Lista para sorprender?
          </p>
          <h2 className="mx-auto mt-2 max-w-2xl font-display text-[34px] leading-[1.05] font-semibold text-white sm:text-5xl">
            Hagamos que ese momento sea inolvidable
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-cream/80 sm:text-[15px]">
            Elige tus flores o detalles favoritos, arma tu pedido y envíanoslo por WhatsApp. Nosotras
            nos encargamos del resto.
          </p>
          <div className="relative mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link
              to="/catalogo"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-medium text-wine shadow-lg transition hover:bg-blush active:scale-[0.98]"
            >
              Ver catálogo
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/35 px-7 py-3.5 text-sm font-medium text-white transition hover:border-white/70 hover:bg-white/10 active:scale-[0.98]"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              Escríbenos por WhatsApp
            </a>
          </div>
        </div>
      </section>

      {selected && <ProductModal product={selected} onClose={closeModal} />}
    </>
  );
}
