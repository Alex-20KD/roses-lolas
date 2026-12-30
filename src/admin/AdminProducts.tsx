import { useCallback, useMemo, useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Flower2,
  Heart,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';
import { formatPrice, normalizeText } from '../lib/format';
import type { Category, Product } from '../lib/types';
import ProductEditor from './ProductEditor';
import { errorMessage, productPayload, Switch } from './shared';
import type { ActionFn, UploadFn } from './shared';

interface AdminProductsProps {
  products: Product[];
  categories: Category[];
  action: ActionFn;
  upload: UploadFn;
  onProductSaved: (product: Product) => void;
  onProductDeleted: (id: string) => void;
}

type StatusFilter = 'all' | 'active' | 'hidden';

function statusChipClass(activeState: boolean): string {
  return `inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition ${
    activeState
      ? 'border-brand bg-brand text-white shadow-[0_10px_20px_-12px_rgba(176,46,85,0.8)]'
      : 'border-line bg-white text-ink/70 hover:border-brand/40 hover:text-brand'
  }`;
}

export default function AdminProducts({
  products,
  categories,
  action,
  upload,
  onProductSaved,
  onProductDeleted,
}: AdminProductsProps) {
  const { toast } = useToast();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [editor, setEditor] = useState<{ product: Product | null } | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);

  const categoryMap = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  const activeCount = useMemo(() => products.filter((p) => p.active).length, [products]);
  const hiddenCount = products.length - activeCount;

  const filtered = useMemo(() => {
    const words = normalizeText(query).split(/\s+/).filter(Boolean);
    return products.filter((product) => {
      if (categoryFilter === 'none') {
        if (product.category_id !== null) return false;
      } else if (categoryFilter !== 'all' && product.category_id !== categoryFilter) {
        return false;
      }
      if (statusFilter === 'active' && !product.active) return false;
      if (statusFilter === 'hidden' && product.active) return false;
      if (!words.length) return true;
      const haystack = normalizeText(
        `${product.name} ${product.description} ${product.tag} ${
          product.category_id ? (categoryMap.get(product.category_id) ?? '') : 'sin categoria'
        }`,
      );
      return words.every((word) => haystack.includes(word));
    });
  }, [products, categoryFilter, statusFilter, query, categoryMap]);

  const hasFilters = Boolean(query.trim()) || categoryFilter !== 'all' || statusFilter !== 'all';
  const clearFilters = () => {
    setQuery('');
    setCategoryFilter('all');
    setStatusFilter('all');
  };

  const closeEditor = useCallback(() => setEditor(null), []);

  const handleSaved = (saved: Product) => {
    const wasEditing = editor?.product !== null && editor?.product !== undefined;
    onProductSaved(saved);
    setEditor(null);
    toast(wasEditing ? 'Producto actualizado' : 'Producto creado');
  };

  const toggleField = async (product: Product, field: 'active' | 'featured', value: boolean) => {
    const key = `${product.id}:${field}`;
    if (toggling) return;
    setToggling(key);
    try {
      const overrides: Partial<Product> = field === 'active' ? { active: value } : { featured: value };
      const res = await action('save_product', productPayload(product, overrides));
      onProductSaved(res.product as Product);
      if (field === 'active') {
        toast(value ? 'Producto visible en la tienda' : 'Producto oculto en la tienda');
      } else {
        toast(value ? 'Producto destacado en inicio' : 'Producto quitado de destacados');
      }
    } catch (err) {
      toast(errorMessage(err, 'No se pudo actualizar el producto.'), 'error');
    } finally {
      setToggling(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting || deletingBusy) return;
    setDeletingBusy(true);
    try {
      await action('delete_product', { id: deleting.id });
      onProductDeleted(deleting.id);
      toast('Producto eliminado');
      setDeleting(null);
    } catch (err) {
      toast(errorMessage(err, 'No se pudo eliminar el producto.'), 'error');
    } finally {
      setDeletingBusy(false);
    }
  };

  const categoryLabel = (product: Product) =>
    product.category_id ? (categoryMap.get(product.category_id) ?? 'Sin categoría') : 'Sin categoría';

  return (
    <section>
      {/* Encabezado */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-script text-2xl leading-none text-brand">Catálogo</p>
          <h1 className="mt-1 font-display text-3xl leading-tight font-semibold text-wine sm:text-4xl">
            Productos
          </h1>
          <p className="mt-1 text-sm text-muted">
            {activeCount} {activeCount === 1 ? 'visible' : 'visibles'} de {products.length}
            {hiddenCount > 0 && ` · ${hiddenCount} ${hiddenCount === 1 ? 'oculto' : 'ocultos'}`}
          </p>
        </div>
        <button type="button" onClick={() => setEditor({ product: null })} className="btn-primary">
          <Plus className="h-4 w-4" />
          Nuevo producto
        </button>
      </div>

      {/* Filtros */}
      <div className="mt-5 rounded-3xl border border-line/80 bg-white p-3 shadow-sm sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-[18px] w-[18px] -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por nombre, etiqueta o categoría…"
              aria-label="Buscar productos"
              className="input-rl rounded-full py-2.5 pr-10 pl-10"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-3 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-blush hover:text-brand"
                aria-label="Limpiar búsqueda"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filtrar por categoría"
            className="input-rl w-full rounded-full py-2.5 lg:w-60"
          >
            <option value="all">Todas las categorías</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
            <option value="none">Sin categoría</option>
          </select>
        </div>

        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={statusChipClass(statusFilter === 'all')}
            aria-pressed={statusFilter === 'all'}
          >
            Todos
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                statusFilter === 'all' ? 'bg-white/20 text-white' : 'bg-blush text-brand'
              }`}
            >
              {products.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('active')}
            className={statusChipClass(statusFilter === 'active')}
            aria-pressed={statusFilter === 'active'}
          >
            <Eye className="h-3.5 w-3.5" />
            Visibles
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                statusFilter === 'active' ? 'bg-white/20 text-white' : 'bg-blush text-brand'
              }`}
            >
              {activeCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('hidden')}
            className={statusChipClass(statusFilter === 'hidden')}
            aria-pressed={statusFilter === 'hidden'}
          >
            <EyeOff className="h-3.5 w-3.5" />
            Ocultos
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                statusFilter === 'hidden' ? 'bg-white/20 text-white' : 'bg-blush text-brand'
              }`}
            >
              {hiddenCount}
            </span>
          </button>
        </div>
      </div>

      {/* Lista */}
      {filtered.length > 0 ? (
        <>
          <p className="mt-5 text-sm text-muted" aria-live="polite">
            Mostrando <span className="font-medium text-wine">{filtered.length}</span>{' '}
            {filtered.length === 1 ? 'producto' : 'productos'}
          </p>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            {filtered.map((product) => {
              const activeKey = `${product.id}:active`;
              const featuredKey = `${product.id}:featured`;
              const image = product.images[0];
              return (
                <article
                  key={product.id}
                  className={`flex flex-col rounded-[26px] border bg-white p-3 shadow-[0_18px_40px_-34px_rgba(109,22,51,0.45)] transition sm:p-4 ${
                    product.active ? 'border-line/80' : 'border-dashed border-line bg-[#FCF7F5]'
                  }`}
                >
                  <div className="flex gap-3">
                    {image ? (
                      <img
                        src={image}
                        alt={product.name}
                        loading="lazy"
                        className={`h-24 w-20 shrink-0 rounded-2xl bg-blush object-cover sm:h-28 sm:w-24 ${
                          product.active ? '' : 'opacity-60'
                        }`}
                      />
                    ) : (
                      <span className="flex h-24 w-20 shrink-0 items-center justify-center rounded-2xl bg-blush text-brand/45 sm:h-28 sm:w-24">
                        <Flower2 className="h-8 w-8" />
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-medium tracking-[0.14em] text-muted uppercase">
                            {product.tag} · {categoryLabel(product)}
                          </p>
                          <h3 className="mt-0.5 font-display text-[21px] leading-[1.1] font-semibold text-wine">
                            {product.name}
                          </h3>
                        </div>
                        <span className="shrink-0 text-[15px] font-semibold text-brand">
                          {formatPrice(product.price)}
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={product.active}
                            onChange={(value) => void toggleField(product, 'active', value)}
                            label={`Mostrar ${product.name} en la tienda`}
                            disabled={toggling !== null}
                          />
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-ink/75">
                            Visible
                            {toggling === activeKey && (
                              <Loader2 className="h-3 w-3 animate-spin text-brand" />
                            )}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={product.featured}
                            onChange={(value) => void toggleField(product, 'featured', value)}
                            label={`Destacar ${product.name} en inicio`}
                            disabled={toggling !== null}
                          />
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-ink/75">
                            <Heart
                              className={`h-3 w-3 ${
                                product.featured ? 'fill-brand text-brand' : 'text-muted'
                              }`}
                            />
                            Destacado
                            {toggling === featuredKey && (
                              <Loader2 className="h-3 w-3 animate-spin text-brand" />
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/70 pt-3">
                    <span className="text-xs text-muted">
                      Orden {product.sort_order}
                      {!product.active && (
                        <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[#F3ECEA] px-2 py-0.5 text-[10px] font-medium text-muted">
                          <AlertCircle className="h-3 w-3" /> No visible
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditor({ product })}
                        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-xs font-medium text-wine transition hover:border-brand/40 hover:text-brand"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(product)}
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-muted transition hover:bg-blush hover:text-brand"
                        aria-label={`Eliminar ${product.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Eliminar
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : products.length === 0 ? (
        <div className="mt-6 rounded-[30px] border border-dashed border-brand/25 bg-white/70 px-6 py-14 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blush text-brand">
            <Flower2 className="h-7 w-7" />
          </span>
          <h2 className="mt-4 font-display text-3xl leading-tight font-semibold text-wine">
            Aún no tienes productos
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Agrega tu primer ramo, box o detalle para que tus clientas puedan verlo y pedirlo por
            WhatsApp.
          </p>
          <button
            type="button"
            onClick={() => setEditor({ product: null })}
            className="btn-primary mt-6"
          >
            <Plus className="h-4 w-4" /> Agregar mi primer producto
          </button>
        </div>
      ) : (
        <div className="mt-6 rounded-[30px] border border-dashed border-brand/25 bg-white/70 px-6 py-14 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blush text-brand">
            <Search className="h-7 w-7" />
          </span>
          <h2 className="mt-4 font-display text-3xl leading-tight font-semibold text-wine">
            No encontramos productos
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Prueba con otra palabra o quita los filtros para ver todo tu catálogo.
          </p>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="btn-primary mt-6">
              Limpiar filtros
            </button>
          )}
        </div>
      )}

      {/* Modal de producto */}
      {editor && (
        <ProductEditor
          product={editor.product}
          categories={categories}
          action={action}
          upload={upload}
          onClose={closeEditor}
          onSaved={handleSaved}
        />
      )}

      {/* Confirmar eliminación */}
      <ConfirmDialog
        open={deleting !== null}
        title="¿Eliminar este producto?"
        message={
          deleting
            ? `Se eliminará «${deleting.name}» del catálogo. Los pedidos que ya se hicieron no cambian. Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Eliminar producto"
        loading={deletingBusy}
        onCancel={() => {
          if (!deletingBusy) setDeleting(null);
        }}
        onConfirm={() => void confirmDelete()}
      />
    </section>
  );
}
