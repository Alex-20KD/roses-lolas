import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { ApiError } from '../lib/api';
import { formatPrice, parsePriceInput } from '../lib/format';
import { fileToCompressedDataUrl } from '../lib/image';
import type { Category, Product } from '../lib/types';
import { errorMessage, MAX_PRODUCT_IMAGES, PRODUCT_TAGS, Switch } from './shared';
import type { ActionFn, UploadFn } from './shared';

interface ProductEditorProps {
  product: Product | null;
  categories: Category[];
  action: ActionFn;
  upload: UploadFn;
  onClose: () => void;
  onSaved: (product: Product) => void;
}

interface FieldErrors {
  name?: string;
  price?: string;
}

interface UploadProgress {
  done: number;
  total: number;
}

function priceToText(price: number): string {
  if (!Number.isFinite(price)) return '';
  return Number.isInteger(price) ? String(price) : String(price).replace('.', ',');
}

export default function ProductEditor({
  product,
  categories,
  action,
  upload,
  onClose,
  onSaved,
}: ProductEditorProps) {
  const [name, setName] = useState(product?.name ?? '');
  const [categoryId, setCategoryId] = useState(product?.category_id ?? '');
  const [tag, setTag] = useState(product?.tag ?? PRODUCT_TAGS[0]);
  const [priceText, setPriceText] = useState(product ? priceToText(product.price) : '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [active, setActive] = useState(product?.active ?? true);
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [sortOrder, setSortOrder] = useState(String(product?.sort_order ?? 0));

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const busy = saving || uploading !== null;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, busy]);

  const requestClose = () => {
    if (busy) return;
    onClose();
  };

  const parsedPrice = parsePriceInput(priceText);
  const pricePreview =
    Number.isFinite(parsedPrice) && parsedPrice >= 0 && parsedPrice <= 100000 ? parsedPrice : null;

  const tagOptions = PRODUCT_TAGS.includes(tag) ? PRODUCT_TAGS : [tag, ...PRODUCT_TAGS];

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!picked.length) return;

    const remaining = MAX_PRODUCT_IMAGES - images.length;
    if (remaining <= 0) {
      setUploadError(`Ya tienes el máximo de ${MAX_PRODUCT_IMAGES} fotos. Quita una para agregar otra.`);
      return;
    }

    const batch = picked.slice(0, remaining);
    if (picked.length > remaining) {
      setUploadError(
        `Solo puedes agregar ${remaining} ${remaining === 1 ? 'foto más' : 'fotos más'} (máximo ${MAX_PRODUCT_IMAGES} por producto).`,
      );
    } else {
      setUploadError(null);
    }

    setUploading({ done: 0, total: batch.length });
    let latest = [...images];

    for (let i = 0; i < batch.length; i++) {
      try {
        const dataUrl = await fileToCompressedDataUrl(batch[i]);
        const res = await upload(dataUrl);
        latest = [...latest, res.url];
        setImages(latest);
      } catch (err) {
        setUploadError(errorMessage(err, `No se pudo subir "${batch[i].name}". Inténtalo de nuevo.`));
        if (err instanceof ApiError && err.status === 401) break;
      }
      setUploading({ done: i + 1, total: batch.length });
    }

    setUploading(null);
  };

  const removeImage = (index: number) => {
    if (uploading) return;
    setImages((prev) => prev.filter((_, i) => i !== index));
    setUploadError(null);
  };

  const makeCover = (index: number) => {
    if (uploading || index <= 0) return;
    setImages((prev) => {
      if (index >= prev.length) return prev;
      const next = [...prev];
      const [picked] = next.splice(index, 1);
      return [picked, ...next];
    });
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    if (uploading) return;
    setImages((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || uploading) return;

    const errors: FieldErrors = {};
    if (name.trim().length < 2) {
      errors.name = 'Escribe el nombre del producto.';
    }
    const price = parsePriceInput(priceText);
    if (!Number.isFinite(price) || price < 0) {
      errors.price = 'Escribe un precio válido. Ej.: 32,00';
    } else if (price > 100000) {
      errors.price = 'El precio máximo permitido es $100.000,00.';
    }
    setFieldErrors(errors);
    if (errors.name || errors.price) {
      document.getElementById(errors.name ? 'pe-name' : 'pe-price')?.focus();
      return;
    }

    const parsedSort = Number.parseInt(sortOrder, 10);
    setSaving(true);
    setError(null);
    try {
      const res = await action('save_product', {
        ...(product ? { id: product.id } : {}),
        category_id: categoryId || null,
        name: name.trim(),
        tag,
        description: description.trim(),
        price,
        images,
        active,
        featured,
        sort_order: Number.isFinite(parsedSort) ? parsedSort : 0,
      });
      onSaved(res.product as Product);
    } catch (err) {
      setError(errorMessage(err, 'No pudimos guardar el producto. Inténtalo de nuevo.'));
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-editor-title"
    >
      <button
        type="button"
        className="animate-fade-in absolute inset-0 cursor-default bg-wine-dark/60 backdrop-blur-sm"
        onClick={requestClose}
        aria-label="Cerrar"
        tabIndex={-1}
      />

      <form
        id="product-editor-form"
        onSubmit={handleSubmit}
        noValidate
        className="animate-sheet-up relative z-10 flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] bg-cream shadow-2xl sm:animate-scale-in sm:rounded-[28px]"
      >
        <header className="flex items-center justify-between gap-3 border-b border-line bg-white/85 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="font-script text-xl leading-none text-brand">
              {product ? 'Editar' : 'Nuevo'}
            </p>
            <h2
              id="product-editor-title"
              className="mt-0.5 font-display text-2xl leading-tight font-semibold text-wine"
            >
              {product ? 'Editar producto' : 'Agregar producto'}
            </h2>
          </div>
          <button
            type="button"
            onClick={requestClose}
            disabled={busy}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream text-wine transition hover:bg-blush disabled:opacity-50"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Nombre */}
          <div>
            <label htmlFor="pe-name" className="label-rl">
              Nombre del producto <span className="text-brand">*</span>
            </label>
            <input
              id="pe-name"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
              }}
              maxLength={120}
              placeholder="Ej.: Ramo de rosas rojas premium"
              aria-invalid={Boolean(fieldErrors.name)}
              className={`input-rl ${fieldErrors.name ? 'input-error' : ''}`}
            />
            {fieldErrors.name && (
              <p className="field-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {fieldErrors.name}
              </p>
            )}
          </div>

          {/* Categoría y etiqueta */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pe-category" className="label-rl">
                Categoría
              </label>
              <select
                id="pe-category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className="input-rl"
              >
                <option value="">Sin categoría</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              {categories.length === 0 && (
                <p className="mt-1.5 text-xs text-muted">
                  Todavía no hay categorías. Puedes crearlas en la pestaña «Categorías».
                </p>
              )}
            </div>

            <div>
              <label htmlFor="pe-tag" className="label-rl">
                Etiqueta
              </label>
              <select
                id="pe-tag"
                value={tag}
                onChange={(event) => setTag(event.target.value)}
                className="input-rl"
              >
                {tagOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-muted">Se muestra como distintivo sobre la foto.</p>
            </div>
          </div>

          {/* Precio y orden */}
          <div className="grid gap-4 sm:grid-cols-[1.2fr_0.8fr]">
            <div>
              <label htmlFor="pe-price" className="label-rl">
                Precio <span className="text-brand">*</span>
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base font-medium text-brand">
                  $
                </span>
                <input
                  id="pe-price"
                  type="text"
                  inputMode="decimal"
                  value={priceText}
                  onChange={(event) => {
                    setPriceText(event.target.value);
                    if (fieldErrors.price) setFieldErrors((prev) => ({ ...prev, price: undefined }));
                  }}
                  maxLength={14}
                  placeholder="32,00"
                  aria-invalid={Boolean(fieldErrors.price)}
                  className={`input-rl pl-8 ${fieldErrors.price ? 'input-error' : ''}`}
                />
              </div>
              {fieldErrors.price ? (
                <p className="field-error">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {fieldErrors.price}
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-muted">
                  {pricePreview !== null ? (
                    <>
                      Se mostrará como{' '}
                      <span className="font-medium text-brand">{formatPrice(pricePreview)}</span>
                    </>
                  ) : priceText.trim() ? (
                    'Usa solo números y coma decimal. Ej.: 32,00'
                  ) : (
                    'Precio en dólares. Ej.: 32,00'
                  )}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="pe-sort" className="label-rl">
                Orden
              </label>
              <input
                id="pe-sort"
                type="number"
                step={1}
                inputMode="numeric"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                className="hide-number-spin input-rl"
              />
              <p className="mt-1.5 text-xs text-muted">Menor número aparece primero.</p>
            </div>
          </div>

          {/* Descripción */}
          <div>
            <label htmlFor="pe-description" className="label-rl">
              Descripción
            </label>
            <textarea
              id="pe-description"
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={4000}
              placeholder="Cuéntales a tus clientas qué incluye, tamaños, colores disponibles o si es personalizable…"
              className="input-rl resize-y leading-relaxed"
            />
            <p className="mt-1.5 text-xs text-muted">
              Aparece en la tarjeta del producto y en su detalle.
            </p>
          </div>

          {/* Fotos */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="label-rl mb-0">
                Fotos ({images.length}/{MAX_PRODUCT_IMAGES})
              </span>
              <span className="text-xs text-muted">La primera es la portada</span>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {images.map((url, index) => (
                <div
                  key={`${url}-${index}`}
                  className="relative aspect-square overflow-hidden rounded-2xl border border-line bg-blush"
                >
                  <img
                    src={url}
                    alt={`Foto ${index + 1} de ${name || 'producto'}`}
                    className="h-full w-full object-cover"
                  />
                  {index === 0 ? (
                    <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-[10px] font-medium text-white shadow-sm">
                      <Star className="h-2.5 w-2.5 fill-current" /> Portada
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => makeCover(index)}
                      disabled={Boolean(uploading)}
                      className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-[10px] font-medium text-wine shadow-sm transition hover:bg-white hover:text-brand disabled:opacity-60"
                      title="Usar como portada"
                    >
                      <Star className="h-2.5 w-2.5" /> Portada
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    disabled={Boolean(uploading)}
                    className="absolute top-1.5 right-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-wine-dark/70 text-white backdrop-blur transition hover:bg-brand disabled:opacity-60"
                    aria-label={`Quitar foto ${index + 1}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>

                  {images.length > 1 && (
                    <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => moveImage(index, -1)}
                        disabled={index === 0 || Boolean(uploading)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-wine shadow-sm transition hover:bg-white disabled:opacity-0"
                        aria-label={`Mover foto ${index + 1} hacia atrás`}
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(index, 1)}
                        disabled={index === images.length - 1 || Boolean(uploading)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-wine shadow-sm transition hover:bg-white disabled:opacity-0"
                        aria-label={`Mover foto ${index + 1} hacia adelante`}
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {uploading && (
                <div className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-brand/40 bg-blush/40 text-[11px] font-medium text-brand">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Subiendo {Math.min(uploading.done + 1, uploading.total)}/{uploading.total}
                </div>
              )}

              {images.length < MAX_PRODUCT_IMAGES && !uploading && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={saving}
                  className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-brand/35 bg-blush/30 px-2 text-center text-xs font-medium text-brand transition hover:border-brand hover:bg-blush disabled:opacity-60"
                >
                  <ImagePlus className="h-5 w-5" />
                  Agregar fotos
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleFiles}
            />

            {uploadError && (
              <p className="field-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {uploadError}
              </p>
            )}
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Toma la foto o elígela de tu galería. Se optimiza automáticamente antes de subirla
              (hasta {MAX_PRODUCT_IMAGES} fotos por producto).
            </p>
          </div>

          {/* Visibilidad */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-wine">Visible en la tienda</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  Si lo apagas, tus clientas no lo verán en el catálogo.
                </p>
              </div>
              <Switch
                checked={active}
                onChange={setActive}
                label={`Mostrar ${name || 'producto'} en la tienda`}
                disabled={saving}
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-wine">Destacado en inicio</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  Aparece en la sección «Los más pedidos» de la página principal.
                </p>
              </div>
              <Switch
                checked={featured}
                onChange={setFeatured}
                label={`Destacar ${name || 'producto'} en inicio`}
                disabled={saving}
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-[#f3c4d0] bg-[#fdecef] px-4 py-3 text-sm leading-relaxed text-[#9b1c3a]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <footer className="flex items-center gap-3 border-t border-line bg-white/90 px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={requestClose}
            disabled={busy}
            className="flex-1 rounded-full border border-line bg-white px-5 py-3 text-sm font-medium text-ink/75 transition hover:border-brand/40 hover:text-brand disabled:opacity-50 sm:flex-none"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={busy}
            className="btn-primary flex-1 py-3 disabled:pointer-events-none disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            {saving ? 'Guardando…' : product ? 'Guardar cambios' : 'Crear producto'}
          </button>
        </footer>
      </form>
    </div>,
    document.body,
  );
}
