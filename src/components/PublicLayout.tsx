import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { LOGO } from '../lib/assets';
import Header from './Header';
import Footer from './Footer';
import CartDrawer from './CartDrawer';

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      const frame = requestAnimationFrame(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      return () => cancelAnimationFrame(frame);
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

export function SplashScreen() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-cream px-6 text-center">
      <img src={LOGO} alt="Roses Lolas" width={562} height={280} className="h-20 w-auto animate-pulse" />
      <p className="mt-4 font-script text-2xl text-brand">Flores y detalles</p>
      <p className="mt-1 text-xs tracking-[0.18em] text-muted uppercase">Cargando…</p>
    </div>
  );
}

function ErrorScreen({ message, onRetry }: { message: string | null; onRetry: () => void }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-cream px-6 text-center">
      <img src={LOGO} alt="Roses Lolas" width={562} height={280} className="h-16 w-auto" />
      <span className="mt-6 inline-flex h-14 w-14 items-center justify-center rounded-full bg-blush text-brand">
        <AlertCircle className="h-6 w-6" />
      </span>
      <h1 className="mt-4 font-display text-3xl font-semibold text-wine">No pudimos cargar la tienda</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
        {message ?? 'Revisa tu conexión a internet e inténtalo de nuevo.'}
      </p>
      <button type="button" onClick={onRetry} className="btn-primary mt-6">
        <RefreshCw className="h-4 w-4" />
        Reintentar
      </button>
    </div>
  );
}

export default function PublicLayout() {
  const { data, loading, error, retry } = useStore();

  if (loading && !data) return <SplashScreen />;
  if (!data) return <ErrorScreen message={error} onRetry={retry} />;

  return (
    <div className="flex min-h-dvh flex-col">
      <ScrollManager />
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </div>
  );
}
