import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Flower2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../lib/format';

export default function CartDrawer() {
  const { isOpen, close, items, count, subtotal, setQty, remove } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, close]);

  if (!isOpen) return null;

  const goCheckout = () => {
    close();
    navigate('/checkout');
  };

  return createPortal(
    <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-labelledby="cart-title">
      <button
        type="button"
        className="animate-fade-in absolute inset-0 cursor-default bg-wine-dark/55 backdrop-blur-sm"
        onClick={close}
        aria-label="Cerrar pedido"
      />

      <aside className="animate-slide-in-right absolute top-0 right-0 flex h-full w-full max-w-md flex-col bg-cream shadow-2xl">
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <p className="font-script text-2xl leading-none text-brand">Tu pedido</p>
            <h2 id="cart-title" className="mt-0.5 font-display text-2xl leading-tight font-semibold text-wine">
              {count === 0
                ? 'Aún no hay detalles'
                : `${count} ${count === 1 ? 'detalle seleccionado' : 'detalles seleccionados'}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={close}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-wine shadow-sm transition hover:bg-blush"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-blush text-brand">
              <ShoppingBag className="h-8 w-8" />
            </span>
            <h3 className="mt-5 font-display text-2xl font-semibold text-wine">Tu pedido está vacío</h3>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
              Explora el catálogo y agrega esos detalles que quieres regalar.
            </p>
            <Link to="/catalogo" onClick={close} className="btn-primary mt-6">
              Ver catálogo
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-6">
              {items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="flex gap-3 rounded-3xl border border-line/70 bg-white p-3"
                >
                  {product.images[0] ? (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      loading="lazy"
                      className="h-24 w-20 shrink-0 rounded-2xl bg-blush object-cover"
                    />
                  ) : (
                    <span className="flex h-24 w-20 shrink-0 items-center justify-center rounded-2xl bg-blush text-brand/40">
                      <Flower2 className="h-8 w-8" />
                    </span>
                  )}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium tracking-[0.14em] text-muted uppercase">
                          {product.tag}
                        </p>
                        <h3 className="font-display text-lg leading-tight font-semibold text-wine">
                          {product.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(product.id)}
                        className="rounded-full p-1.5 text-muted transition hover:bg-blush hover:text-brand"
                        aria-label={`Quitar ${product.name} del pedido`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <div className="inline-flex items-center rounded-full border border-line bg-cream">
                        <button
                          type="button"
                          onClick={() => setQty(product.id, quantity - 1)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-l-full text-wine transition hover:bg-blush"
                          aria-label={`Quitar una unidad de ${product.name}`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-sm font-medium text-wine">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => setQty(product.id, quantity + 1)}
                          disabled={quantity >= 99}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-r-full text-wine transition hover:bg-blush disabled:opacity-40"
                          aria-label={`Agregar una unidad de ${product.name}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-sm font-semibold text-brand">
                        {formatPrice(product.price * quantity)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <footer className="border-t border-line bg-white/70 px-5 py-5 sm:px-6">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-muted">Subtotal en productos</span>
                <span className="font-display text-[28px] leading-none font-semibold text-wine">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                El valor del delivery se cotiza por WhatsApp según tu ubicación. No se realiza ningún
                pago en la web.
              </p>
              <button type="button" onClick={goCheckout} className="btn-primary mt-4 w-full">
                Continuar con mis datos
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={close}
                className="mt-1 w-full rounded-full py-2.5 text-sm font-medium text-muted transition hover:text-brand"
              >
                Seguir eligiendo
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>,
    document.body,
  );
}
