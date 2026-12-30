import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Flower2, Heart, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStoreData } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { formatPrice } from '../lib/format';
import type { Product } from '../lib/types';
import { productInquiry, waLink } from '../lib/whatsapp';
import { WhatsAppIcon } from './Icons';

interface ProductModalProps {
  product: Product;
  onClose: () => void;
}

export default function ProductModal({ product, onClose }: ProductModalProps) {
  const { settings } = useStoreData();
  const { add, open: openCart } = useCart();
  const { toast } = useToast();
  const [index, setIndex] = useState(0);
  const [qty, setQty] = useState(1);

  const images = product.images;
  const currentImage = images[Math.min(index, Math.max(images.length - 1, 0))];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const showPrev = () => setIndex((i) => (i - 1 + images.length) % images.length);
  const showNext = () => setIndex((i) => (i + 1) % images.length);

  const handleAdd = () => {
    add(product, qty);
    toast('Se agregó a tu pedido 🌹');
    onClose();
    openCart();
  };

  const total = product.price * qty;
  const waHref = waLink(settings.whatsapp, productInquiry(settings, product.name, product.price));

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        className="animate-fade-in absolute inset-0 cursor-default bg-wine-dark/60 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Cerrar detalle del producto"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        className="animate-sheet-up relative z-10 flex max-h-[93dvh] w-full max-w-4xl flex-col overflow-y-auto rounded-t-[32px] bg-cream shadow-2xl sm:animate-scale-in sm:rounded-[32px] md:grid md:max-h-[88dvh] md:grid-cols-[0.95fr_1.05fr] md:overflow-hidden"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-wine shadow-md transition hover:bg-white hover:text-brand"
          aria-label="Cerrar"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Galería */}
        <div className="relative bg-blush md:flex md:flex-col md:overflow-y-auto">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-blush sm:aspect-[16/10] md:aspect-[4/5]">
            {currentImage ? (
              <img
                src={currentImage}
                alt={`${product.name} — foto ${index + 1}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-brand/40">
                <Flower2 className="h-16 w-16" />
              </span>
            )}

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={showPrev}
                  className="absolute top-1/2 left-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-wine shadow-md transition hover:bg-white"
                  aria-label="Foto anterior"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  className="absolute top-1/2 right-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-wine shadow-md transition hover:bg-white"
                  aria-label="Foto siguiente"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                  {images.map((_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 rounded-full transition-all ${
                        i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/60'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="no-scrollbar flex gap-2 overflow-x-auto p-3">
              {images.map((src, i) => (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  onClick={() => setIndex(i)}
                  className={`relative h-16 w-14 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition ${
                    i === index ? 'border-brand' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                  aria-label={`Ver foto ${i + 1}`}
                  aria-current={i === index}
                >
                  <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Información */}
        <div className="flex flex-col p-5 pb-7 sm:p-7 md:overflow-y-auto md:p-8">
          <div className="flex flex-wrap items-center gap-2 pr-10">
            <span className="rounded-full bg-blush px-3 py-1 text-[11px] font-medium tracking-[0.14em] text-brand uppercase">
              {product.tag}
            </span>
            {product.featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF1E4] px-3 py-1 text-[11px] font-medium tracking-[0.12em] text-[#8A5F2B] uppercase">
                <Heart className="h-3 w-3 fill-current" /> Favorito
              </span>
            )}
          </div>

          <h2
            id="product-modal-title"
            className="mt-3 font-display text-[30px] leading-[1.05] font-semibold text-wine sm:text-[38px]"
          >
            {product.name}
          </h2>
          <p className="mt-2.5 text-2xl font-semibold text-brand">{formatPrice(product.price)}</p>

          <p className="mt-4 text-[15px] leading-relaxed whitespace-pre-line text-ink/80">
            {product.description}
          </p>

          <div className="mt-5 rounded-2xl bg-blush/60 px-4 py-3 text-[13px] leading-relaxed text-ink/70">
            <strong className="font-medium text-wine">¿Cómo pedir?</strong> Agrega este detalle a tu
            pedido y envíalo por WhatsApp. Te confirmamos disponibilidad, pago y entrega.
          </div>

          <div className="mt-auto pt-6">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-12 shrink-0 items-center rounded-full border border-line bg-white">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={qty <= 1}
                  className="inline-flex h-12 w-10 items-center justify-center rounded-l-full text-wine transition hover:bg-blush disabled:opacity-40"
                  aria-label="Quitar una unidad"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-7 text-center text-base font-medium text-wine" aria-live="polite">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(99, q + 1))}
                  disabled={qty >= 99}
                  className="inline-flex h-12 w-10 items-center justify-center rounded-r-full text-wine transition hover:bg-blush disabled:opacity-40"
                  aria-label="Agregar una unidad"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button type="button" onClick={handleAdd} className="btn-primary h-12 flex-1 px-4">
                <ShoppingBag className="h-[18px] w-[18px] shrink-0" />
                <span className="sm:hidden">Agregar · {formatPrice(total)}</span>
                <span className="hidden sm:inline">Agregar al pedido · {formatPrice(total)}</span>
              </button>
            </div>

            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="mt-3 flex items-center justify-center gap-2 text-sm text-muted transition hover:text-brand"
            >
              <WhatsAppIcon className="h-4 w-4" />
              ¿Tienes dudas? Escríbenos por WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
