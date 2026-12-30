import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStoreData } from '../context/StoreContext';
import { LOGO } from '../lib/assets';
import { generalInquiry, waLink } from '../lib/whatsapp';
import { WhatsAppIcon } from './Icons';

interface NavItem {
  to: string;
  label: string;
  match: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Inicio', match: (p) => p === '/' },
  { to: '/catalogo', label: 'Catálogo', match: (p) => p.startsWith('/catalogo') },
  { to: '/#como-pedir', label: 'Cómo pedir', match: () => false },
  { to: '/#envios', label: 'Pagos y envíos', match: () => false },
];

export default function Header() {
  const { settings } = useStoreData();
  const { count, open } = useCart();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const waHref = waLink(settings.whatsapp, generalInquiry(settings));
  const itemWord = count === 1 ? 'producto' : 'productos';

  return (
    <>
      {settings.announcement && (
        <div className="bg-wine px-4 py-2 text-center text-[11px] leading-snug tracking-[0.05em] text-cream/95 sm:text-xs">
          {settings.announcement}
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-line/70 bg-cream/90 backdrop-blur-md">
        <div className="container-rl grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-3 sm:h-[72px] lg:grid-cols-[auto_1fr_auto]">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex h-11 w-11 items-center justify-center justify-self-start rounded-full text-wine transition hover:bg-blush lg:hidden"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link
            to="/"
            className="justify-self-center lg:justify-self-start"
            aria-label={`${settings.shop_name} · Inicio`}
          >
            <img
              src={LOGO}
              alt={settings.shop_name}
              width={562}
              height={280}
              className="h-11 w-auto sm:h-12 lg:h-[52px]"
            />
          </Link>

          <nav className="hidden items-center justify-center gap-7 lg:flex" aria-label="Navegación principal">
            {NAV_ITEMS.map((item) => {
              const active = item.match(location.pathname);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative py-1 text-[15px] transition after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-brand after:transition after:duration-300 hover:text-brand hover:after:scale-x-100 ${
                    active ? 'font-medium text-brand after:scale-x-100' : 'text-ink/80'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center justify-self-end gap-2">
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="hidden h-11 w-11 items-center justify-center rounded-full border border-brand/20 text-brand transition hover:border-brand hover:bg-white sm:inline-flex"
              aria-label="Escríbenos por WhatsApp"
              title="Escríbenos por WhatsApp"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
            </a>
            <button
              type="button"
              onClick={open}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-brand pr-2 pl-3.5 text-white shadow-[0_14px_28px_-14px_rgba(176,46,85,0.85)] transition hover:bg-brand-dark sm:pr-2.5"
              aria-label={`Abrir mi pedido: ${count} ${itemWord}`}
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              <span className="hidden text-sm font-medium sm:inline">Mi pedido</span>
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-white/20 px-1.5 text-xs font-semibold">
                {count}
              </span>
            </button>
          </div>
        </div>

        {menuOpen && (
          <div
            id="mobile-menu"
            className="animate-fade-in absolute inset-x-0 top-full border-t border-line bg-cream px-4 pt-2 pb-6 shadow-[0_28px_40px_-26px_rgba(109,22,51,0.45)] lg:hidden"
          >
            <nav className="flex flex-col" aria-label="Navegación móvil">
              {NAV_ITEMS.map((item) => {
                const active = item.match(location.pathname);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center justify-between border-b border-line/70 py-3.5 text-base transition ${
                      active ? 'font-medium text-brand' : 'text-ink/85 hover:text-brand'
                    }`}
                  >
                    {item.label}
                    <ChevronRight className="h-4 w-4 text-muted" />
                  </Link>
                );
              })}
            </nav>
            <a href={waHref} target="_blank" rel="noreferrer" className="btn-wa mt-5 w-full">
              <WhatsAppIcon className="h-5 w-5" />
              Escríbenos por WhatsApp
            </a>
            <p className="mt-3 text-center text-xs text-muted">
              {settings.whatsapp_display} · Manta, Ecuador
            </p>
          </div>
        )}
      </header>
    </>
  );
}
