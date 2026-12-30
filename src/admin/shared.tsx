import type { Product } from '../lib/types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ActionFn = (action: string, payload?: Record<string, unknown>) => Promise<any>;
export type UploadFn = (dataUrl: string) => Promise<{ ok: boolean; url: string }>;
export type ChangePassFn = (current: string, next: string) => Promise<void>;

export const PRODUCT_TAGS = ['Ramo', 'Combo', 'Picadita', 'Box', 'Envoltura'];

export const MAX_PRODUCT_IMAGES = 8;

export function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

/** Arma el cuerpo que espera la acción save_product (sin campos de más) */
export function productPayload(product: Product, overrides: Partial<Product> = {}) {
  const merged = { ...product, ...overrides };
  return {
    id: merged.id,
    category_id: merged.category_id,
    name: merged.name,
    tag: merged.tag,
    description: merged.description,
    price: merged.price,
    images: merged.images,
    active: merged.active,
    featured: merged.featured,
    sort_order: merged.sort_order,
  };
}

interface SwitchProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}

export function Switch({ checked, onChange, label, disabled = false }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
        checked ? 'bg-brand' : 'bg-line'
      } disabled:opacity-60`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}
