import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import { WhatsAppIcon } from '../components/Icons';
import { useStoreData } from '../context/StoreContext';
import { normalizeText } from '../lib/format';
import type { Product } from '../lib/types';
import { generalInquiry, waLink } from '../lib/whatsapp';

function chipClass(active: boolean): string {
  return `inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition ${
    active
      ? 'border-brand bg-brand text-white shadow-[0_10px_20px_-12px_rgba(176,46,85,0.8)]'
      : 'border-line bg-white text-ink/75 hover:border-brand/40 hover:text-brand'
  }`;
}

export default function Catalog() {
  const { settings, categories, products } = useStoreData();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Product | null>(null);
  const closeModal = useCallback(() => setSelected(null), []);

  const categorySlug = params.get('categoria') ?? '';
  const activeCategory = categories.find((c) => c.slug === categorySlug) ?? null;

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const product of products) {
      if (product.category_id) {
        map.set(product.category_id, (map.get(product.category_id) ?? 0) + 1);
      }
    }
    return map;
  }, [products]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    const words = q.split(/\s+/).filter(Boolean);
    return products.filter((product) => {
      if (activeCategory && product.category_id !== activeCategory.id) return false;
      if (!words.length) return true;
      const haystack = normalizeText(`${product.name} ${product.description} ${product.tag}`);
      return words.every((word) => haystack.includes(word));
    });
  }, [products, activeCategory, query]);

  const setCategory = (slug: string) => {
    if (slug) setParams({ categoria: slug }, { replace: true });
    else setParams({}, { replace: true });
  };

  const clearFilters = () => {
    setQuery('');
    setParams({}, { replace: true });
  };

  const hasFilters = Boolean(activeCategory || query.trim());
  const waHref = waLink(settings.whatsapp, generalInquiry(settings));

  return (
    <>
      <section className="border-b border-line/60 bg-blush/45 bg-[radial-gradient(640px_260px_at_50%_0%,rgba(255,255,255,0.9),transparent_72%)]">
        <div className="container-rl py-10 text-center sm:py-14">
          <p className="eyebrow">Catálogo</p>
          <h1 className="mt-2 font-display text-[38px] leading-[1.05] font-semibold text-wine sm:text-5xl">
            Nuestros detalles
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-ink/70">
            Flores, boxes y sorpresas hechas con amor. Elige tus favoritos y arma tu pedido para
            enviarlo por WhatsApp.
          </p>
        </div>
      </section>

      <section className="container-rl py-8 sm:py-10">
        {/* Buscador y filtros */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-[18px] w-[18px] -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar rosas, girasoles, boxes…"
                aria-label="Buscar productos"
                className="input-rl rounded-full py-3 pr-11 pl-11"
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

            <p className="text-sm text-muted sm:text-right" aria-live="polite">
              <span className="font-medium text-wine">{filtered.length}</span>{' '}
              {filtered.length === 1 ? 'detalle' : 'detalles'}
              {activeCategory && (
                <>
                  {' '}
                  en <span className="font-medium text-wine">{activeCategory.name}</span>
                </>
              )}
            </p>
          </div>

          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <button type="button" onClick={() => setCategory('')} className={chipClass(activeCategory === null)}>
              Todos
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                  activeCategory === null ? 'bg-white/20 text-white' : 'bg-blush text-brand'
                }`}
              >
                {products.length}
              </span>
            </button>
            {categories.map((cat) => {
              const active = activeCategory?.id === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.slug)}
                  className={chipClass(active)}
                  aria-pressed={active}
                >
                  {cat.name}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                      active ? 'bg-white/20 text-white' : 'bg-blush text-brand'
                    }`}
                  >
                    {counts.get(cat.id) ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          {activeCategory?.description && !query.trim() && (
            <p className="text-sm leading-relaxed text-muted">{activeCategory.description}</p>
          )}
        </div>

        {/* Resultados */}
        {filtered.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
            {filtered.map((product, index) => (
              <ProductCard key={product.id} product={product} onOpen={setSelected} priority={index < 4} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-[30px] border border-dashed border-brand/25 bg-white/70 px-6 py-14 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blush text-brand">
              <Search className="h-7 w-7" />
            </span>
            <h2 className="mt-4 font-display text-3xl leading-tight font-semibold text-wine">
              No encontramos ese detalle
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              Prueba con otra palabra o revisa todas nuestras categorías. Si buscas algo especial,
              escríbenos y lo hacemos realidad.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button type="button" onClick={clearFilters} className="btn-primary">
                Ver todo el catálogo
              </button>
              <a href={waHref} target="_blank" rel="noreferrer" className="btn-outline">
                <WhatsAppIcon className="h-[18px] w-[18px]" />
                Preguntar por WhatsApp
              </a>
            </div>
          </div>
        )}

        {hasFilters && filtered.length > 0 && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-muted transition hover:text-brand"
            >
              <X className="h-4 w-4" /> Limpiar búsqueda y filtros
            </button>
          </div>
        )}
      </section>

      {selected && <ProductModal product={selected} onClose={closeModal} />}
    </>
  );
}
