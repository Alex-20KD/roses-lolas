import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ClipboardList,
  ExternalLink,
  LayoutGrid,
  LogOut,
  Package,
  RefreshCw,
  Settings as SettingsIcon,
} from 'lucide-react';
import { SplashScreen } from '../components/PublicLayout';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import {
  adminAction,
  adminGetAll,
  ApiError,
  changePassword,
  getAuth,
  logout,
  uploadImage,
} from '../lib/api';
import { LOGO } from '../lib/assets';
import type { AdminData, Category, Order, Product, Settings } from '../lib/types';
import AdminCategories from './AdminCategories';
import AdminLogin from './AdminLogin';
import AdminOrders from './AdminOrders';
import AdminProducts from './AdminProducts';
import AdminSettings from './AdminSettings';
import { errorMessage } from './shared';
import type { ActionFn, ChangePassFn, UploadFn } from './shared';

type AdminTab = 'pedidos' | 'productos' | 'categorias' | 'ajustes';

interface TabDef {
  key: AdminTab;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

const TABS: TabDef[] = [
  { key: 'pedidos', label: 'Pedidos', icon: ClipboardList },
  { key: 'productos', label: 'Productos', icon: Package },
  { key: 'categorias', label: 'Categorías', icon: LayoutGrid },
  { key: 'ajustes', label: 'Ajustes', icon: SettingsIcon },
];

function isAdminTab(value: string | null): value is AdminTab {
  return value === 'pedidos' || value === 'productos' || value === 'categorias' || value === 'ajustes';
}

function ConnectionError({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#FBF6F3] px-6 text-center">
      <img src={LOGO} alt="Roses Lolas" width={562} height={280} className="h-16 w-auto" />
      <span className="mt-6 inline-flex h-14 w-14 items-center justify-center rounded-full bg-blush text-brand">
        <AlertCircle className="h-6 w-6" />
      </span>
      <h1 className="mt-4 font-display text-3xl font-semibold text-wine">{title}</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{message}</p>
      <button type="button" onClick={onRetry} className="btn-primary mt-6">
        <RefreshCw className="h-4 w-4" />
        Reintentar
      </button>
    </div>
  );
}

export default function Admin() {
  const { toast } = useToast();
  const { refresh: refreshStore } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = searchParams.get('tab');
  const tab: AdminTab = isAdminTab(rawTab) ? rawTab : 'pedidos';

  // Autenticación
  const [checking, setChecking] = useState(true);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [authAttempt, setAuthAttempt] = useState(0);
  const [email, setEmail] = useState<string | null>(null);

  // Datos del panel
  const [data, setData] = useState<AdminData | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    document.title = 'Panel de administración · Roses Lolas';
  }, []);

  // 1. ¿Hay sesión iniciada?
  useEffect(() => {
    let cancelled = false;
    setChecking(true);
    setCheckError(null);
    getAuth()
      .then((res) => {
        if (!cancelled) setEmail(res.authenticated ? (res.email ?? '') : null);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setCheckError(
            errorMessage(err, 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authAttempt]);

  const handleAuthError = useCallback(
    (err: unknown): boolean => {
      if (err instanceof ApiError && err.status === 401) {
        setEmail(null);
        setData(null);
        setDataError(null);
        toast('Tu sesión expiró. Vuelve a ingresar.', 'error');
        return true;
      }
      return false;
    },
    [toast],
  );

  // 2. Cargar datos del panel cuando hay sesión
  useEffect(() => {
    if (!email) return;
    let cancelled = false;
    setDataError(null);
    adminGetAll()
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (!handleAuthError(err)) {
          setDataError(errorMessage(err, 'No pudimos cargar el panel. Inténtalo de nuevo.'));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [email, loadAttempt, handleAuthError]);

  const handleLoggedIn = useCallback((value: string) => {
    setData(null);
    setDataError(null);
    setEmail(value);
  }, []);

  const reload = useCallback(async () => {
    try {
      const next = await adminGetAll();
      setData(next);
      setDataError(null);
    } catch (err) {
      handleAuthError(err);
      throw err;
    }
  }, [handleAuthError]);

  const runAction = useCallback(
    async (action: string, payload: Record<string, unknown> = {}) => {
      try {
        return await adminAction(action, payload);
      } catch (err) {
        handleAuthError(err);
        throw err;
      }
    },
    [handleAuthError],
  );
  const action: ActionFn = runAction;

  const runUpload = useCallback(
    async (dataUrl: string) => {
      try {
        return await uploadImage(dataUrl);
      } catch (err) {
        handleAuthError(err);
        throw err;
      }
    },
    [handleAuthError],
  );
  const upload: UploadFn = runUpload;

  const runChangePass = useCallback(
    async (current: string, next: string) => {
      try {
        await changePassword(current, next);
      } catch (err) {
        handleAuthError(err);
        throw err;
      }
    },
    [handleAuthError],
  );
  const changePass: ChangePassFn = runChangePass;

  const handleLogout = useCallback(async () => {
    try {
      await logout();
    } catch {
      // Sin conexión: igual cerramos la sesión en este dispositivo
    }
    setEmail(null);
    setData(null);
    setDataError(null);
    toast('Sesión cerrada', 'info');
  }, [toast]);

  // 3. Actualizaciones locales + refresco de la tienda pública
  const upsertProduct = useCallback(
    (product: Product) => {
      setData((prev) => {
        if (!prev) return prev;
        const exists = prev.products.some((p) => p.id === product.id);
        return {
          ...prev,
          products: exists
            ? prev.products.map((p) => (p.id === product.id ? product : p))
            : [product, ...prev.products],
        };
      });
      void refreshStore();
    },
    [refreshStore],
  );

  const removeProduct = useCallback(
    (id: string) => {
      setData((prev) =>
        prev ? { ...prev, products: prev.products.filter((p) => p.id !== id) } : prev,
      );
      void refreshStore();
    },
    [refreshStore],
  );

  const upsertCategory = useCallback(
    (category: Category) => {
      setData((prev) => {
        if (!prev) return prev;
        const exists = prev.categories.some((c) => c.id === category.id);
        return {
          ...prev,
          categories: exists
            ? prev.categories.map((c) => (c.id === category.id ? { ...c, ...category } : c))
            : [...prev.categories, category],
        };
      });
      void refreshStore();
    },
    [refreshStore],
  );

  const removeCategory = useCallback(
    (id: string) => {
      setData((prev) =>
        prev
          ? {
              ...prev,
              categories: prev.categories.filter((c) => c.id !== id),
              products: prev.products.map((p) =>
                p.category_id === id ? { ...p, category_id: null } : p,
              ),
            }
          : prev,
      );
      void refreshStore();
    },
    [refreshStore],
  );

  const updateOrder = useCallback((order: Order) => {
    setData((prev) =>
      prev ? { ...prev, orders: prev.orders.map((o) => (o.id === order.id ? order : o)) } : prev,
    );
  }, []);

  const removeOrder = useCallback((id: string) => {
    setData((prev) =>
      prev ? { ...prev, orders: prev.orders.filter((o) => o.id !== id) } : prev,
    );
  }, []);

  const applySettings = useCallback(
    (settings: Settings) => {
      setData((prev) => (prev ? { ...prev, settings } : prev));
      void refreshStore();
    },
    [refreshStore],
  );

  const nuevosCount = useMemo(
    () => (data ? data.orders.filter((order) => order.status === 'nuevo').length : 0),
    [data],
  );

  const setTab = (next: AdminTab) => {
    if (next === tab) return;
    setSearchParams(next === 'pedidos' ? {} : { tab: next }, { replace: true });
  };

  // ---------- Pantallas previas ----------
  if (checking) return <SplashScreen />;

  if (checkError) {
    return (
      <ConnectionError
        title="No pudimos conectar con el panel"
        message={checkError}
        onRetry={() => setAuthAttempt((n) => n + 1)}
      />
    );
  }

  if (!email) return <AdminLogin onLoggedIn={handleLoggedIn} />;

  if (!data) {
    if (dataError) {
      return (
        <ConnectionError
          title="No pudimos cargar el panel"
          message={dataError}
          onRetry={() => {
            setDataError(null);
            setLoadAttempt((n) => n + 1);
          }}
        />
      );
    }
    return <SplashScreen />;
  }

  return (
    <div className="min-h-dvh bg-[#FBF6F3]">
      {/* Cabecera */}
      <header className="sticky top-0 z-40 border-b border-line/70 bg-cream/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link to="/admin" className="flex shrink-0 items-center gap-2.5" aria-label="Panel de Roses Lolas">
            <img
              src={LOGO}
              alt="Roses Lolas"
              width={562}
              height={280}
              className="h-10 w-auto sm:h-11"
            />
            <span className="hidden rounded-full bg-blush px-2.5 py-1 text-[10px] font-semibold tracking-[0.14em] text-brand uppercase sm:inline">
              Admin
            </span>
          </Link>

          <nav
            className="hidden items-center gap-1 rounded-full border border-line/80 bg-white/80 p-1 lg:flex"
            aria-label="Secciones del panel"
          >
            {TABS.map((item) => {
              const active = item.key === tab;
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition ${
                    active
                      ? 'bg-brand text-white shadow-[0_10px_20px_-12px_rgba(176,46,85,0.8)]'
                      : 'text-ink/70 hover:bg-blush hover:text-brand'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                  {item.key === 'pedidos' && nuevosCount > 0 && (
                    <span
                      className={`ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold ${
                        active ? 'bg-white/25 text-white' : 'bg-brand text-white'
                      }`}
                    >
                      {nuevosCount > 99 ? '99+' : nuevosCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              to="/"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[13px] font-medium text-wine transition hover:border-brand/40 hover:text-brand"
              title="Ver tienda"
            >
              <ExternalLink className="h-4 w-4" />
              <span className="hidden sm:inline">Ver tienda</span>
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-muted transition hover:bg-blush hover:text-brand"
              title="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      {/* Contenido */}
      <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-16">
        <div key={tab} className="animate-fade-in">
          {tab === 'pedidos' && (
            <AdminOrders
              orders={data.orders}
              shopName={data.settings.shop_name}
              action={action}
              onOrderUpdated={updateOrder}
              onOrderDeleted={removeOrder}
              onRefresh={reload}
            />
          )}

          {tab === 'productos' && (
            <AdminProducts
              products={data.products}
              categories={data.categories}
              action={action}
              upload={upload}
              onProductSaved={upsertProduct}
              onProductDeleted={removeProduct}
            />
          )}

          {tab === 'categorias' && (
            <AdminCategories
              categories={data.categories}
              products={data.products}
              action={action}
              onCategorySaved={upsertCategory}
              onCategoryDeleted={removeCategory}
            />
          )}

          {tab === 'ajustes' && (
            <AdminSettings
              settings={data.settings}
              email={email}
              action={action}
              changePass={changePass}
              onSettingsSaved={applySettings}
            />
          )}
        </div>
      </main>

      {/* Navegación inferior (móvil) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-16px_36px_-26px_rgba(109,22,51,0.45)] backdrop-blur-md lg:hidden"
        aria-label="Secciones del panel"
      >
        <div className="mx-auto grid max-w-xl grid-cols-4">
          {TABS.map((item) => {
            const active = item.key === tab;
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-medium transition ${
                  active ? 'text-brand' : 'text-muted hover:text-brand'
                }`}
              >
                {active && (
                  <span
                    className="absolute top-0 h-0.5 w-8 rounded-full bg-brand"
                    aria-hidden="true"
                  />
                )}
                <span className="relative">
                  <Icon className="h-5 w-5" />
                  {item.key === 'pedidos' && nuevosCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] leading-none font-semibold text-white">
                      {nuevosCount > 99 ? '99+' : nuevosCount}
                    </span>
                  )}
                </span>
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
