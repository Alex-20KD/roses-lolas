import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Check,
  Flower2,
  LayoutGrid,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';
import type { Category, Product } from '../lib/types';
import { errorMessage, type ActionFn } from './shared';

interface AdminCategoriesProps {
  categories: Category[];
  products: Product[];
  action: ActionFn;
  onCategorySaved: (category: Category) => void;
  onCategoryDeleted: (id: string) => void;
}

interface CategoryEditorProps {
  category: Category | null;
  nextSortOrder: number;
  action: ActionFn;
  onClose: () => void;
  onSaved: (category: Category, created: boolean) => void;
}

function CategoryEditor({
  category,
  nextSortOrder,
  action,
  onClose,
  onSaved,
}: CategoryEditorProps) {
  const [name, setName] = useState(category?.name ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const [sortOrder, setSortOrder] = useState(
    String(category ? category.sort_order : nextSortOrder),
  );
  const [nameError, setNameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, saving]);

  const requestClose = () => {
    if (saving) return;
    onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    if (name.trim().length < 2) {
      setNameError('Escribe el nombre de la categoría.');
      document.getElementById('ce-name')?.focus();
      return;
    }
    setNameError(null);

    const parsedSort = Number.parseInt(sortOrder, 10);
    setSaving(true);
    setError(null);
    try {
      const res = await action('save_category', {
        ...(category ? { id: category.id } : {}),
        name: name.trim(),
        description: description.trim(),
        sort_order: Number.isFinite(parsedSort) ? parsedSort : 0,
      });
      onSaved(res.category as Category, !category);
    } catch (err) {
      setError(errorMessage(err, 'No pudimos guardar la categoría. Inténtalo de nuevo.'));
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-editor-title"
    >
      <button
        type="button"
        className="animate-fade-in absolute inset-0 cursor-default bg-wine-dark/60 backdrop-blur-sm"
        onClick={requestClose}
        aria-label="Cerrar"
        tabIndex={-1}
      />

      <form
        id="category-editor-form"
        onSubmit={handleSubmit}
        noValidate
        className="animate-sheet-up relative z-10 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-cream shadow-2xl sm:animate-scale-in sm:rounded-[28px]"
      >
        <header className="flex items-center justify-between gap-3 border-b border-line bg-white/85 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="font-script text-xl leading-none text-brand">
              {category ? 'Editar' : 'Nueva'}
            </p>
            <h2
              id="category-editor-title"
              className="mt-0.5 font-display text-2xl leading-tight font-semibold text-wine"
            >
              {category ? 'Editar categoría' : 'Agregar categoría'}
            </h2>
          </div>
          <button
            type="button"
            onClick={requestClose}
            disabled={saving}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream text-wine transition hover:bg-blush disabled:opacity-50"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          <div>
            <label htmlFor="ce-name" className="label-rl">
              Nombre de la categoría <span className="text-brand">*</span>
            </label>
            <input
              id="ce-name"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (nameError) setNameError(null);
              }}
              maxLength={60}
              placeholder="Ej.: Ramos de rosas"
              aria-invalid={Boolean(nameError)}
              className={`input-rl ${nameError ? 'input-error' : ''}`}
            />
            {nameError && (
              <p className="field-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {nameError}
              </p>
            )}
            {category && (
              <p className="mt-1.5 text-xs text-muted">
                Su enlace en el catálogo es{' '}
                <span className="font-medium text-ink/70">/catalogo?categoria={category.slug}</span>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="ce-description" className="label-rl">
              Descripción <span className="font-normal text-muted">(opcional)</span>
            </label>
            <textarea
              id="ce-description"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={300}
              placeholder="Una frase corta que invite a ver esta colección…"
              className="input-rl resize-y leading-relaxed"
            />
            <p className="mt-1.5 text-xs text-muted">
              Se muestra debajo del título cuando tu clienta filtra por esta categoría.
            </p>
          </div>

          <div>
            <label htmlFor="ce-sort" className="label-rl">
              Orden
            </label>
            <input
              id="ce-sort"
              type="number"
              step={1}
              inputMode="numeric"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
              className="hide-number-spin input-rl sm:max-w-40"
            />
            <p className="mt-1.5 text-xs text-muted">
              Las categorías con número menor aparecen primero en la tienda.
            </p>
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
            disabled={saving}
            className="flex-1 rounded-full border border-line bg-white px-5 py-3 text-sm font-medium text-ink/75 transition hover:border-brand/40 hover:text-brand disabled:opacity-50 sm:flex-none"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-primary flex-1 py-3 disabled:pointer-events-none disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {saving ? 'Guardando…' : category ? 'Guardar cambios' : 'Crear categoría'}
          </button>
        </footer>
      </form>
    </div>,
    document.body,
  );
}

export default function AdminCategories({
  categories,
  products,
  action,
  onCategorySaved,
  onCategoryDeleted,
}: AdminCategoriesProps) {
  const { toast } = useToast();
  const [editor, setEditor] = useState<{ category: Category | null } | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const stats = useMemo(() => {
    const map = new Map<string, { count: number; cover: string }>();
    for (const category of categories) map.set(category.id, { count: 0, cover: '' });
    for (const product of products) {
      if (!product.category_id) continue;
      const entry = map.get(product.category_id);
      if (!entry) continue;
      entry.count += 1;
      if (!entry.cover && product.images[0]) entry.cover = product.images[0];
    }
    return map;
  }, [categories, products]);

  const nextSortOrder = useMemo(
    () => categories.reduce((max, category) => Math.max(max, category.sort_order), 0) + 1,
    [categories],
  );

  const uncategorized = useMemo(
    () => products.filter((product) => product.category_id === null).length,
    [products],
  );

  const handleSaved = (category: Category, created: boolean) => {
    onCategorySaved(category);
    setEditor(null);
    toast(created ? 'Categoría creada' : 'Categoría actualizada');
  };

  const deletingCount = deleting ? (stats.get(deleting.id)?.count ?? 0) : 0;

  const confirmDelete = async () => {
    if (!deleting || deletingBusy) return;
    setDeletingBusy(true);
    try {
      await action('delete_category', { id: deleting.id });
      onCategoryDeleted(deleting.id);
      toast('Categoría eliminada');
      setDeleting(null);
    } catch (err) {
      toast(errorMessage(err, 'No se pudo eliminar la categoría.'), 'error');
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <section>
      {/* Encabezado */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-script text-2xl leading-none text-brand">Colecciones</p>
          <h1 className="mt-1 font-display text-3xl leading-tight font-semibold text-wine sm:text-4xl">
            Categorías
          </h1>
          <p className="mt-1 text-sm text-muted">
            {categories.length} {categories.length === 1 ? 'categoría' : 'categorías'}
            {uncategorized > 0 &&
              ` · ${uncategorized} ${uncategorized === 1 ? 'producto' : 'productos'} sin categoría`}
          </p>
        </div>
        <button type="button" onClick={() => setEditor({ category: null })} className="btn-primary">
          <Plus className="h-4 w-4" />
          Nueva categoría
        </button>
      </div>

      <p className="mt-4 rounded-2xl border border-line/80 bg-white/70 px-4 py-3 text-xs leading-relaxed text-muted sm:text-[13px]">
        Las categorías organizan tu catálogo y aparecen como colecciones en la página de inicio.
        Al eliminar una categoría, sus productos no se borran: quedan como «Sin categoría» y se
        siguen viendo en «Todos».
      </p>

      {categories.length > 0 ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => {
            const info = stats.get(category.id) ?? { count: 0, cover: '' };
            return (
              <article
                key={category.id}
                className="flex flex-col overflow-hidden rounded-[26px] border border-line/80 bg-white shadow-[0_18px_40px_-34px_rgba(109,22,51,0.45)]"
              >
                <div className="flex gap-3 p-4">
                  {info.cover ? (
                    <img
                      src={info.cover}
                      alt=""
                      loading="lazy"
                      className="h-20 w-16 shrink-0 rounded-2xl bg-blush object-cover"
                    />
                  ) : (
                    <span className="flex h-20 w-16 shrink-0 items-center justify-center rounded-2xl bg-blush text-brand/45">
                      <Flower2 className="h-7 w-7" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-xl leading-tight font-semibold text-wine">
                        {category.name}
                      </h3>
                      <span className="shrink-0 rounded-full bg-blush px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-brand">
                        {info.count} {info.count === 1 ? 'producto' : 'productos'}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-muted">/catalogo?categoria={category.slug}</p>
                    {category.description && (
                      <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-ink/70">
                        {category.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-line/70 px-4 py-3">
                  <span className="text-xs text-muted">Orden {category.sort_order}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditor({ category })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-xs font-medium text-wine transition hover:border-brand/40 hover:text-brand"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(category)}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-muted transition hover:bg-blush hover:text-brand"
                      aria-label={`Eliminar categoría ${category.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Eliminar
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-5 rounded-[30px] border border-dashed border-brand/25 bg-white/70 px-6 py-14 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blush text-brand">
            <LayoutGrid className="h-7 w-7" />
          </span>
          <h2 className="mt-4 font-display text-3xl leading-tight font-semibold text-wine">
            Aún no hay categorías
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Crea categorías como «Ramos de rosas», «Boxes y detalles» o «Money Bouquet» para que tus
            clientas encuentren más fácil lo que buscan.
          </p>
          <button
            type="button"
            onClick={() => setEditor({ category: null })}
            className="btn-primary mt-6"
          >
            <Plus className="h-4 w-4" /> Crear mi primera categoría
          </button>
        </div>
      )}

      {editor && (
        <CategoryEditor
          category={editor.category}
          nextSortOrder={nextSortOrder}
          action={action}
          onClose={() => setEditor(null)}
          onSaved={handleSaved}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="¿Eliminar esta categoría?"
        message={
          deleting
            ? deletingCount > 0
              ? `La categoría «${deleting.name}» tiene ${deletingCount} ${
                  deletingCount === 1 ? 'producto' : 'productos'
                }. Si la eliminas, esos productos seguirán en la tienda pero quedarán sin categoría (solo se verán en «Todos»). No se elimina ningún producto.`
              : `Se eliminará la categoría «${deleting.name}». No tiene productos asignados.`
            : ''
        }
        confirmLabel="Eliminar categoría"
        loading={deletingBusy}
        onCancel={() => {
          if (!deletingBusy) setDeleting(null);
        }}
        onConfirm={() => void confirmDelete()}
      />
    </section>
  );
}
