import { useCallback, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  Flower2,
  Info,
  Loader2,
  Lock,
  Pencil,
  ShoppingBag,
  Store,
  Truck,
} from 'lucide-react';
import { WhatsAppIcon } from '../components/Icons';
import { useCart } from '../context/CartContext';
import { useStoreData } from '../context/StoreContext';
import { createOrder } from '../lib/api';
import { STORAGE_KEYS } from '../lib/assets';
import { formatDateYMD, formatPrice, todayYMD } from '../lib/format';
import { DELIVERY_TIME_OPTIONS } from '../lib/orderStatus';
import type { CreateOrderPayload, Order } from '../lib/types';
import { buildOrderMessage, waLink } from '../lib/whatsapp';

interface FormState {
  customer_name: string;
  customer_phone: string;
  delivery_type: '' | 'pickup' | 'delivery';
  address: string;
  location_ref: string;
  delivery_date: string;
  delivery_time: string;
  note: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const EMPTY_FORM: FormState = {
  customer_name: '',
  customer_phone: '',
  delivery_type: '',
  address: '',
  location_ref: '',
  delivery_date: '',
  delivery_time: '',
  note: '',
};

function loadSavedContact(): { customer_name: string; customer_phone: string } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.contact);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const name = (parsed as { customer_name?: unknown }).customer_name;
    const phone = (parsed as { customer_phone?: unknown }).customer_phone;
    if (typeof name !== 'string' || typeof phone !== 'string') return null;
    return { customer_name: name, customer_phone: phone };
  } catch {
    return null;
  }
}

function loadLastOrder(): Order | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEYS.lastOrder);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Order;
    if (
      parsed &&
      typeof parsed.code === 'string' &&
      Array.isArray(parsed.items) &&
      typeof parsed.total === 'number' &&
      parsed.items.every((it) => it && typeof it.name === 'string')
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function validate(form: FormState): FormErrors {
  const errors: FormErrors = {};
  if (form.customer_name.trim().length < 2) {
    errors.customer_name = 'Escribe tu nombre y apellido.';
  }
  if (form.customer_phone.replace(/\D/g, '').length < 7) {
    errors.customer_phone = 'Escribe un número de WhatsApp válido (ej. 099 999 9999).';
  }
  if (form.delivery_type !== 'pickup' && form.delivery_type !== 'delivery') {
    errors.delivery_type = 'Elige cómo quieres recibir tu pedido.';
  }
  if (form.delivery_type === 'delivery' && form.address.trim().length < 5) {
    errors.address = 'Escribe la dirección de entrega.';
  }
  if (form.delivery_date && form.delivery_date < todayYMD()) {
    errors.delivery_date = 'Elige una fecha de hoy en adelante.';
  }
  return errors;
}

function EmptyCheckout() {
  return (
    <section className="container-rl py-16 sm:py-24">
      <div className="mx-auto max-w-lg rounded-[32px] border border-line/70 bg-white px-6 py-12 text-center shadow-[0_30px_60px_-44px_rgba(109,22,51,0.5)] sm:px-10">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-blush text-brand">
          <ShoppingBag className="h-8 w-8" />
        </span>
        <p className="mt-5 font-script text-3xl leading-none text-brand">Tu pedido</p>
        <h1 className="mt-2 font-display text-3xl leading-tight font-semibold text-wine sm:text-4xl">
          Tu pedido está vacío
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">
          Agrega tus flores y detalles favoritos y vuelve aquí para enviar tu pedido por WhatsApp.
        </p>
        <Link to="/catalogo" className="btn-primary mt-7 px-7">
          Explorar catálogo
        </Link>
      </div>
    </section>
  );
}

function SuccessView({ order, onDone }: { order: Order; onDone: () => void }) {
  const { settings } = useStoreData();
  const waUrl = waLink(settings.whatsapp, buildOrderMessage(order, settings));

  return (
    <section className="container-rl py-10 sm:py-16">
      <div className="animate-fade-up mx-auto max-w-2xl overflow-hidden rounded-[32px] border border-line/70 bg-white shadow-[0_30px_60px_-40px_rgba(109,22,51,0.5)]">
        <div className="bg-gradient-to-br from-wine via-[#7C1B3B] to-brand px-6 py-8 text-center text-white sm:px-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/15">
            <Check className="h-7 w-7" strokeWidth={2.5} />
          </span>
          <p className="mt-4 font-script text-3xl leading-none text-blush sm:text-4xl">
            ¡Pedido registrado!
          </p>
          <h1 className="mt-1.5 font-display text-3xl leading-tight font-semibold sm:text-4xl">
            Ya casi lo confirmamos contigo
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-cream/85">
            Tu pedido quedó guardado con el código
          </p>
          <p className="mt-2 inline-block rounded-full bg-white/15 px-5 py-1.5 text-lg font-semibold tracking-[0.18em] text-white">
            {order.code}
          </p>
        </div>

        <div className="p-5 sm:p-8">
          <div className="flex items-start gap-3 rounded-2xl bg-blush/60 p-4 text-sm leading-relaxed text-ink/80">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
            <p>
              Te abrimos WhatsApp con el resumen de tu pedido. Si no se abrió automáticamente, toca
              el botón para enviarlo y confirma con nosotras la disponibilidad, el pago y la entrega.
            </p>
          </div>

          <a href={waUrl} target="_blank" rel="noreferrer" className="btn-wa mt-5 w-full py-3.5 text-base">
            <WhatsAppIcon className="h-5 w-5" />
            Abrir WhatsApp y enviar mi pedido
          </a>

          <div className="mt-7 rounded-3xl border border-line/80 bg-cream/70 p-4 sm:p-5">
            <p className="text-xs font-medium tracking-[0.16em] text-muted uppercase">
              Resumen de tu pedido
            </p>
            <ul className="mt-3 space-y-2.5">
              {order.items.map((item) => (
                <li key={item.product_id} className="flex items-start justify-between gap-3 text-sm">
                  <span className="text-ink/80">
                    {item.name} <span className="text-muted">× {item.quantity}</span>
                  </span>
                  <span className="shrink-0 font-medium text-wine">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between border-t border-line pt-3.5">
              <span className="text-sm text-muted">Total en productos</span>
              <span className="font-display text-2xl font-semibold text-brand">
                {formatPrice(order.total)}
              </span>
            </div>
            <div className="mt-3 grid gap-1.5 text-xs text-muted sm:grid-cols-2">
              <span>
                Cliente: <span className="text-ink/75">{order.customer_name}</span>
              </span>
              <span>
                Entrega:{' '}
                <span className="text-ink/75">
                  {order.delivery_type === 'delivery' ? 'Delivery' : 'Retiro en tienda'}
                </span>
              </span>
              {order.delivery_date && (
                <span>
                  Fecha deseada:{' '}
                  <span className="text-ink/75">{formatDateYMD(order.delivery_date)}</span>
                </span>
              )}
              {order.delivery_time && (
                <span>
                  Horario: <span className="text-ink/75">{order.delivery_time}</span>
                </span>
              )}
            </div>
          </div>

          <p className="mt-4 text-center text-xs leading-relaxed text-muted">
            ¿Prefieres escribirnos directo? Hazlo al WhatsApp {settings.whatsapp_display} mencionando
            tu código <span className="font-medium text-wine">{order.code}</span>.
          </p>

          <div className="mt-5 flex justify-center">
            <button type="button" onClick={onDone} className="btn-primary px-7">
              Volver al catálogo
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Checkout() {
  const { settings } = useStoreData();
  const { items, subtotal, clear, open: openCart } = useCart();
  const navigate = useNavigate();

  const [form, setForm] = useState<FormState>(() => {
    const contact = loadSavedContact();
    return {
      ...EMPTY_FORM,
      customer_name: contact?.customer_name ?? '',
      customer_phone: contact?.customer_phone ?? '',
    };
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastOrder, setLastOrder] = useState<Order | null>(() => loadLastOrder());

  const minDate = useMemo(() => todayYMD(), []);

  const handleDone = useCallback(() => {
    try {
      window.sessionStorage.removeItem(STORAGE_KEYS.lastOrder);
    } catch {
      // sin almacenamiento de sesión
    }
    setLastOrder(null);
    navigate('/catalogo');
  }, [navigate]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setSubmitError(null);
      const firstKey = Object.keys(found)[0] as keyof FormState;
      const targetId = firstKey === 'delivery_type' ? 'field-delivery_type' : `field-${firstKey}`;
      document.getElementById(targetId)?.focus();
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    // En pantallas grandes abrimos una pestaña para WhatsApp dentro del gesto del clic.
    // En móvil navegamos en la misma pestaña (más confiable con la app de WhatsApp).
    const wantsPopup = window.matchMedia('(min-width: 768px)').matches;
    let waWindow: Window | null = null;
    if (wantsPopup) {
      try {
        waWindow = window.open('about:blank', '_blank');
      } catch {
        waWindow = null;
      }
    }

    try {
      const deliveryType = form.delivery_type === 'delivery' ? 'delivery' : 'pickup';
      const payload: CreateOrderPayload = {
        customer_name: form.customer_name.trim(),
        customer_phone: form.customer_phone.trim(),
        delivery_type: deliveryType,
        address: deliveryType === 'delivery' ? form.address.trim() : '',
        location_ref: deliveryType === 'delivery' ? form.location_ref.trim() : '',
        delivery_date: form.delivery_date,
        delivery_time: form.delivery_time,
        note: form.note.trim(),
        items: items.map(({ product, quantity }) => ({ product_id: product.id, quantity })),
      };

      const { order } = await createOrder(payload);
      const url = waLink(settings.whatsapp, buildOrderMessage(order, settings));

      try {
        window.sessionStorage.setItem(STORAGE_KEYS.lastOrder, JSON.stringify(order));
      } catch {
        // sin almacenamiento de sesión
      }
      try {
        window.localStorage.setItem(
          STORAGE_KEYS.contact,
          JSON.stringify({ customer_name: order.customer_name, customer_phone: order.customer_phone }),
        );
      } catch {
        // sin almacenamiento local
      }

      setLastOrder(order);
      clear();
      setForm(EMPTY_FORM);
      setErrors({});

      if (waWindow && !waWindow.closed) {
        waWindow.location.href = url;
      } else {
        window.location.href = url;
      }
    } catch (err) {
      if (waWindow && !waWindow.closed) waWindow.close();
      setSubmitError(
        err instanceof Error ? err.message : 'No pudimos registrar tu pedido. Inténtalo de nuevo.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (lastOrder && items.length === 0) {
    return <SuccessView order={lastOrder} onDone={handleDone} />;
  }

  if (items.length === 0) {
    return <EmptyCheckout />;
  }

  const isDelivery = form.delivery_type === 'delivery';

  return (
    <section className="container-rl py-8 sm:py-12">
      <div className="mb-6">
        <Link
          to="/catalogo"
          className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-brand"
        >
          <ArrowLeft className="h-4 w-4" /> Volver al catálogo
        </Link>
        <p className="eyebrow mt-4">Tu pedido</p>
        <h1 className="mt-1.5 font-display text-[36px] leading-[1.05] font-semibold text-wine sm:text-[44px]">
          Finaliza tu pedido
        </h1>
        <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink/70">
          Completa tus datos y te llevaremos a WhatsApp para confirmar disponibilidad, pago y
          entrega con nosotras.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1.12fr_0.88fr] lg:gap-8">
        {/* Resumen (primero en móvil, a la derecha en escritorio) */}
        <aside className="order-first rounded-[28px] border border-line/80 bg-blush/40 p-5 sm:p-6 lg:sticky lg:top-24 lg:order-last">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl leading-none font-semibold text-wine">
              Resumen de tu pedido
            </h2>
            <button
              type="button"
              onClick={openCart}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-white/70 px-3 py-1.5 text-xs font-medium text-brand transition hover:border-brand hover:bg-white"
            >
              <Pencil className="h-3.5 w-3.5" /> Editar
            </button>
          </div>

          <ul className="mt-4 space-y-3.5">
            {items.map(({ product, quantity }) => (
              <li key={product.id} className="flex items-center gap-3">
                {product.images[0] ? (
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    loading="lazy"
                    className="h-16 w-14 shrink-0 rounded-xl bg-white object-cover"
                  />
                ) : (
                  <span className="flex h-16 w-14 shrink-0 items-center justify-center rounded-xl bg-white text-brand/40">
                    <Flower2 className="h-6 w-6" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[17px] leading-tight font-semibold text-wine">
                    {product.name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatPrice(product.price)} × {quantity}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold text-brand">
                  {formatPrice(product.price * quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between gap-3 text-ink/75">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between gap-3 text-ink/75">
              <span>Delivery</span>
              <span className="text-muted">Se cotiza por WhatsApp</span>
            </div>
            <div className="flex items-end justify-between gap-3 pt-1.5">
              <span className="pb-1 font-medium text-wine">Total en productos</span>
              <span className="font-display text-[32px] leading-none font-semibold text-brand">
                {formatPrice(subtotal)}
              </span>
            </div>
          </div>

          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-white/70 px-3.5 py-3 text-xs leading-relaxed text-muted">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <span>{settings.checkout_note}</span>
          </p>
        </aside>

        {/* Formulario */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="order-last rounded-[28px] border border-line/80 bg-white p-5 shadow-[0_24px_50px_-40px_rgba(109,22,51,0.45)] sm:p-7 lg:order-first"
        >
          {/* 1. Datos */}
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blush font-display text-lg font-semibold text-brand">
              1
            </span>
            <h2 className="font-display text-2xl leading-none font-semibold text-wine">Tus datos</h2>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="field-customer_name" className="label-rl">
                Nombre y apellido <span className="text-brand">*</span>
              </label>
              <input
                id="field-customer_name"
                name="name"
                type="text"
                autoComplete="name"
                value={form.customer_name}
                onChange={(event) => setField('customer_name', event.target.value)}
                placeholder="Ej.: María López"
                maxLength={100}
                aria-invalid={Boolean(errors.customer_name)}
                className={`input-rl ${errors.customer_name ? 'input-error' : ''}`}
              />
              {errors.customer_name && (
                <p className="field-error">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.customer_name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="field-customer_phone" className="label-rl">
                Tu WhatsApp <span className="text-brand">*</span>
              </label>
              <input
                id="field-customer_phone"
                name="tel"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={form.customer_phone}
                onChange={(event) => setField('customer_phone', event.target.value)}
                placeholder="Ej.: 099 999 9999"
                maxLength={30}
                aria-invalid={Boolean(errors.customer_phone)}
                className={`input-rl ${errors.customer_phone ? 'input-error' : ''}`}
              />
              {errors.customer_phone && (
                <p className="field-error">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.customer_phone}
                </p>
              )}
            </div>
          </div>

          {/* 2. Entrega */}
          <div className="mt-8 flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blush font-display text-lg font-semibold text-brand">
              2
            </span>
            <h2 className="font-display text-2xl leading-none font-semibold text-wine">
              ¿Cómo lo recibes?
            </h2>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Tipo de entrega">
            <label
              className={`relative flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition focus-within:ring-4 focus-within:ring-brand/15 ${
                form.delivery_type === 'pickup'
                  ? 'border-brand bg-blush/50 ring-4 ring-brand/10'
                  : 'border-line bg-white hover:border-brand/40'
              }`}
            >
              <input
                id="field-delivery_type"
                type="radio"
                name="delivery_type"
                value="pickup"
                checked={form.delivery_type === 'pickup'}
                onChange={() => setField('delivery_type', 'pickup')}
                className="sr-only"
              />
              <span
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  form.delivery_type === 'pickup' ? 'bg-brand text-white' : 'bg-blush text-brand'
                }`}
              >
                <Store className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0 pr-4">
                <span className="block text-sm font-medium text-wine">Retiro en tienda</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                  Barrio San Agustín, Manta. Sin costo de envío.
                </span>
              </span>
              <span
                className={`absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full border ${
                  form.delivery_type === 'pickup'
                    ? 'border-brand bg-brand text-white'
                    : 'border-line bg-white'
                }`}
                aria-hidden="true"
              >
                {form.delivery_type === 'pickup' && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
            </label>

            <label
              className={`relative flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition focus-within:ring-4 focus-within:ring-brand/15 ${
                form.delivery_type === 'delivery'
                  ? 'border-brand bg-blush/50 ring-4 ring-brand/10'
                  : 'border-line bg-white hover:border-brand/40'
              }`}
            >
              <input
                type="radio"
                name="delivery_type"
                value="delivery"
                checked={form.delivery_type === 'delivery'}
                onChange={() => setField('delivery_type', 'delivery')}
                className="sr-only"
              />
              <span
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  form.delivery_type === 'delivery' ? 'bg-brand text-white' : 'bg-blush text-brand'
                }`}
              >
                <Truck className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0 pr-4">
                <span className="block text-sm font-medium text-wine">Delivery</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                  Coordinado por taxi o motorizado. Costo según ubicación.
                </span>
              </span>
              <span
                className={`absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full border ${
                  form.delivery_type === 'delivery'
                    ? 'border-brand bg-brand text-white'
                    : 'border-line bg-white'
                }`}
                aria-hidden="true"
              >
                {form.delivery_type === 'delivery' && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
            </label>
          </div>
          {errors.delivery_type && (
            <p className="field-error">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.delivery_type}
            </p>
          )}

          {isDelivery && (
            <div className="mt-4 grid gap-4 rounded-2xl bg-blush/35 p-4 sm:p-5">
              <div>
                <label htmlFor="field-address" className="label-rl">
                  Dirección de entrega <span className="text-brand">*</span>
                </label>
                <input
                  id="field-address"
                  name="street-address"
                  type="text"
                  autoComplete="street-address"
                  value={form.address}
                  onChange={(event) => setField('address', event.target.value)}
                  placeholder="Ej.: Av. 4 y Calle 5, Barrio Córdova"
                  maxLength={300}
                  aria-invalid={Boolean(errors.address)}
                  className={`input-rl ${errors.address ? 'input-error' : ''}`}
                />
                {errors.address && (
                  <p className="field-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.address}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="field-location_ref" className="label-rl">
                  Referencia o ubicación GPS
                </label>
                <input
                  id="field-location_ref"
                  type="text"
                  value={form.location_ref}
                  onChange={(event) => setField('location_ref', event.target.value)}
                  placeholder="Ej.: Casa de portón verde, frente a la tienda…"
                  maxLength={500}
                  className="input-rl"
                />
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  Puedes pegarnos un enlace de Google Maps o contarnos una referencia. También nos
                  la puedes enviar por WhatsApp.
                </p>
              </div>
            </div>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="field-delivery_date" className="label-rl">
                Fecha deseada <span className="font-normal text-muted">(opcional)</span>
              </label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="field-delivery_date"
                  type="date"
                  min={minDate}
                  value={form.delivery_date}
                  onChange={(event) => setField('delivery_date', event.target.value)}
                  aria-invalid={Boolean(errors.delivery_date)}
                  className={`input-rl pl-11 ${errors.delivery_date ? 'input-error' : ''}`}
                />
              </div>
              {errors.delivery_date && (
                <p className="field-error">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.delivery_date}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="field-delivery_time" className="label-rl">
                Horario preferido <span className="font-normal text-muted">(opcional)</span>
              </label>
              <div className="relative">
                <Clock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted" />
                <select
                  id="field-delivery_time"
                  value={form.delivery_time}
                  onChange={(event) => setField('delivery_time', event.target.value)}
                  className="input-rl appearance-none pr-10 pl-11"
                >
                  {DELIVERY_TIME_OPTIONS.map((option) => (
                    <option key={option.value || 'none'} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 3. Nota */}
          <div className="mt-8 flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blush font-display text-lg font-semibold text-brand">
              3
            </span>
            <h2 className="font-display text-2xl leading-none font-semibold text-wine">
              ¿Algo especial?
            </h2>
          </div>

          <div className="mt-4">
            <label htmlFor="field-note" className="label-rl">
              Nota para tu pedido <span className="font-normal text-muted">(opcional)</span>
            </label>
            <textarea
              id="field-note"
              rows={3}
              value={form.note}
              onChange={(event) => setField('note', event.target.value)}
              placeholder="Ej.: Rosas rojas, cinta que diga «Feliz cumpleaños», dedicatoria especial…"
              maxLength={800}
              className="input-rl resize-y"
            />
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Cuéntanos colores, el mensaje de la cinta o cualquier detalle que debamos saber.
            </p>
          </div>

          {submitError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#f3c4d0] bg-[#fdecef] px-4 py-3 text-sm leading-relaxed text-[#9b1c3a]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-wa mt-6 w-full py-4 text-base">
            {submitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Registrando tu pedido…
              </>
            ) : (
              <>
                <WhatsAppIcon className="h-5 w-5" />
                Enviar pedido por WhatsApp
              </>
            )}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs leading-relaxed text-muted">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            No se realiza ningún cobro en la web. Se abrirá WhatsApp para confirmar tu pedido.
          </p>
        </form>
      </div>
    </section>
  );
}
