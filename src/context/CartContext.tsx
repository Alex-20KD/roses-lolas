import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { STORAGE_KEYS } from '../lib/assets';
import type { CartLine, Product } from '../lib/types';
import { useStore } from './StoreContext';

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  add: (product: Product, quantity?: number) => void;
  setQty: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const MAX_QTY = 99;

function clampQty(qty: number): number {
  if (!Number.isFinite(qty)) return 1;
  return Math.min(MAX_QTY, Math.max(1, Math.trunc(qty)));
}

function readLines(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.cart);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: CartLine[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const productId = (entry as { product_id?: unknown }).product_id;
      const quantity = Number((entry as { quantity?: unknown }).quantity);
      if (typeof productId === 'string' && Number.isFinite(quantity) && quantity > 0) {
        out.push({ product_id: productId, quantity: clampQty(quantity) });
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { data } = useStore();
  const [lines, setLines] = useState<CartLine[]>(() => readLines());
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(lines));
    } catch {
      // Sin almacenamiento disponible: el carrito funciona solo en memoria
    }
  }, [lines]);

  const items = useMemo<CartItem[]>(() => {
    const products = data?.products ?? [];
    const byId = new Map(products.map((p) => [p.id, p]));
    const out: CartItem[] = [];
    for (const line of lines) {
      const product = byId.get(line.product_id);
      if (product) out.push({ product, quantity: line.quantity });
    }
    return out;
  }, [lines, data]);

  const count = useMemo(() => items.reduce((sum, it) => sum + it.quantity, 0), [items]);
  const subtotal = useMemo(
    () => Math.round(items.reduce((sum, it) => sum + it.product.price * it.quantity, 0) * 100) / 100,
    [items],
  );

  const add = useCallback((product: Product, quantity = 1) => {
    const qty = clampQty(quantity);
    setLines((prev) => {
      const existing = prev.find((l) => l.product_id === product.id);
      if (existing) {
        return prev.map((l) =>
          l.product_id === product.id ? { ...l, quantity: clampQty(l.quantity + qty) } : l,
        );
      }
      return [...prev, { product_id: product.id, quantity: qty }];
    });
  }, []);

  const setQty = useCallback((productId: string, quantity: number) => {
    setLines((prev) => {
      if (!Number.isFinite(quantity) || quantity <= 0) {
        return prev.filter((l) => l.product_id !== productId);
      }
      const qty = clampQty(quantity);
      return prev.map((l) => (l.product_id === productId ? { ...l, quantity: qty } : l));
    });
  }, []);

  const remove = useCallback((productId: string) => {
    setLines((prev) => prev.filter((l) => l.product_id !== productId));
  }, []);

  const clear = useCallback(() => {
    setLines([]);
  }, []);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  const value = useMemo<CartContextValue>(
    () => ({ items, count, subtotal, add, setQty, remove, clear, isOpen, open, close }),
    [items, count, subtotal, add, setQty, remove, clear, isOpen, open, close],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart debe usarse dentro de CartProvider');
  return ctx;
}
