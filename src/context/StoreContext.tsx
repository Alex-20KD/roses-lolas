import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { getStore } from '../lib/api';
import type { StoreData } from '../lib/types';

interface StoreContextValue {
  data: StoreData | null;
  loading: boolean;
  error: string | null;
  /** Vuelve a cargar los datos sin mostrar el loader (para después de guardar en el panel) */
  refresh: () => Promise<void>;
  /** Reintenta la carga inicial desde cero */
  retry: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (silent: boolean) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const next = await getStore();
      setData(next);
      setError(null);
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'No pudimos cargar la tienda.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  const refresh = useCallback(async () => {
    await load(true);
  }, [load]);

  const retry = useCallback(() => {
    void load(false);
  }, [load]);

  const value = useMemo<StoreContextValue>(
    () => ({ data, loading, error, refresh, retry }),
    [data, loading, error, refresh, retry],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore debe usarse dentro de StoreProvider');
  return ctx;
}

/** Para componentes que solo se renderizan cuando la tienda ya cargó */
export function useStoreData(): StoreData {
  const { data } = useStore();
  if (!data) throw new Error('La tienda aún no ha cargado');
  return data;
}
