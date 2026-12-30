import { useState } from 'react';
import { Flower2, Heart, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatPrice } from '../lib/format';
import type { Product } from '../lib/types';

interface ProductCardProps {
  product: Product;
  onOpen: (product: Product) => void;
  priority?: boolean;
}

export default function ProductCard({ product, onOpen, priority = false }: ProductCardProps) {
  const { add } = useCart();
  const { toast } = useToast();
  const [imageBroken, setImageBroken] = useState(false);
  const image = !imageBroken ? product.images[0] : undefined;

  const handleQuickAdd = () => {
    add(product, 1);
    toast('Se agregó a tu pedido 🌹');
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-[26px] border border-line/70 bg-white shadow-[0_18px_40px_-32px_rgba(109,22,51,0.5)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_50px_-30px_rgba(109,22,51,0.55)] sm:rounded-[30px]">
      <button
        type="button"
        onClick={() => onOpen(product)}
        className="relative block aspect-[4/5] w-full overflow-hidden bg-blush text-left"
        aria-label={`Ver detalle de ${product.name}`}
      >
        {image ? (
          <img
            src={image}
            alt={product.name}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setImageBroken(true)}
            className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.06]"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-brand/40">
            <Flower2 className="h-12 w-12" />
          </span>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-white/92 px-3 py-1 text-[10px] font-medium tracking-[0.14em] text-wine uppercase backdrop-blur">
          {product.tag}
        </span>
        {product.featured && (
          <span
            className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/92 text-brand backdrop-blur"
            title="Favorito de nuestras clientas"
          >
            <Heart className="h-4 w-4 fill-current" />
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col p-3.5 sm:p-5">
        <button
          type="button"
          onClick={() => onOpen(product)}
          className="text-left font-display text-[20px] leading-[1.12] font-semibold text-wine transition hover:text-brand sm:text-[23px]"
        >
          {product.name}
        </button>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted sm:text-[13px]">
          {product.description}
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <span className="text-[17px] font-semibold tracking-tight text-brand sm:text-lg">
            {formatPrice(product.price)}
          </span>
          <button
            type="button"
            onClick={handleQuickAdd}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blush text-brand transition hover:bg-brand hover:text-white active:scale-95"
            aria-label={`Agregar ${product.name} al pedido`}
            title="Agregar al pedido"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </div>
    </article>
  );
}
