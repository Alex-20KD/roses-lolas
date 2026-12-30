import { Link } from 'react-router-dom';
import { MapPin, Phone } from 'lucide-react';
import { useStoreData } from '../context/StoreContext';
import { LOGO_LIGHT } from '../lib/assets';
import { generalInquiry, waLink } from '../lib/whatsapp';
import { InstagramIcon, WhatsAppIcon } from './Icons';

export default function Footer() {
  const { settings, categories } = useStoreData();
  const year = new Date().getFullYear();
  const instagramHandle = settings.instagram.replace(/^@/, '').trim();
  const waHref = waLink(settings.whatsapp, generalInquiry(settings));
  const waSecondaryHref = waLink(settings.whatsapp_secondary, generalInquiry(settings));

  return (
    <footer className="bg-wine bg-[radial-gradient(1100px_420px_at_88%_-10%,rgba(176,46,85,0.55),transparent_62%)] text-cream/75">
      <div className="container-rl grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.8fr_1fr_1.15fr] lg:gap-12 lg:py-16">
        <div>
          <img
            src={LOGO_LIGHT}
            alt={settings.shop_name}
            width={562}
            height={280}
            className="h-16 w-auto sm:h-[72px]"
          />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-cream/70">
            {settings.tagline}. Ramos, boxes y detalles hechos con amor en Manta para sorprender a
            quien más quieres.
          </p>
          <div className="mt-5 flex items-center gap-3">
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-cream transition hover:border-white/40 hover:bg-white/10"
              aria-label="WhatsApp de Roses Lolas"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
            </a>
            {instagramHandle && (
              <a
                href={`https://instagram.com/${instagramHandle}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-cream transition hover:border-white/40 hover:bg-white/10"
                aria-label={`Instagram @${instagramHandle}`}
              >
                <InstagramIcon className="h-[18px] w-[18px]" />
              </a>
            )}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium tracking-[0.18em] text-cream/45 uppercase">Explora</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/" className="transition hover:text-white">
                Inicio
              </Link>
            </li>
            <li>
              <Link to="/catalogo" className="transition hover:text-white">
                Catálogo completo
              </Link>
            </li>
            <li>
              <Link to="/#como-pedir" className="transition hover:text-white">
                Cómo pedir
              </Link>
            </li>
            <li>
              <Link to="/#envios" className="transition hover:text-white">
                Pagos y envíos
              </Link>
            </li>
            <li>
              <Link to="/checkout" className="transition hover:text-white">
                Finalizar pedido
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-medium tracking-[0.18em] text-cream/45 uppercase">Categorías</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {categories.slice(0, 6).map((cat) => (
              <li key={cat.id}>
                <Link to={`/catalogo?categoria=${cat.slug}`} className="transition hover:text-white">
                  {cat.name}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/catalogo" className="font-medium text-blush transition hover:text-white">
                Ver todas →
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-medium tracking-[0.18em] text-cream/45 uppercase">Contacto</p>
          <ul className="mt-4 space-y-3 text-sm">
            <li>
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-2.5 transition hover:text-white"
              >
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>
                  {settings.whatsapp_display}
                  <span className="block text-xs text-cream/45">WhatsApp principal</span>
                </span>
              </a>
            </li>
            {settings.whatsapp_secondary && (
              <li>
                <a
                  href={waSecondaryHref}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-start gap-2.5 transition hover:text-white"
                >
                  <WhatsAppIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <span>
                    {settings.whatsapp_secondary_display || settings.whatsapp_secondary}
                    <span className="block text-xs text-cream/45">WhatsApp alterno</span>
                  </span>
                </a>
              </li>
            )}
            {instagramHandle && (
              <li>
                <a
                  href={`https://instagram.com/${instagramHandle}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2.5 transition hover:text-white"
                >
                  <InstagramIcon className="h-4 w-4 shrink-0 text-gold" />
                  <span>@{instagramHandle}</span>
                </a>
              </li>
            )}
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <span>
                Manta, Ecuador
                <span className="block text-xs text-cream/45">Retiro en Barrio San Agustín</span>
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-rl flex flex-col items-center justify-between gap-3 py-5 text-xs text-cream/45 sm:flex-row">
          <p>
            © {year} {settings.shop_name} · Hecho con amor en Manta, Ecuador
          </p>
          <Link to="/admin" className="transition hover:text-cream/80">
            Acceso administración
          </Link>
        </div>
      </div>
    </footer>
  );
}
