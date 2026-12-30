import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Flower2,
  Loader2,
  NotebookPen,
  RefreshCw,
  Save,
  Search,
  StickyNote,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import { WhatsAppIcon } from '../components/Icons';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';
import { formatDateYMD, formatDateTime, formatPrice, normalizeText } from '../lib/format';
import { ORDER_STATUSES, ORDER_STATUS_META } from '../lib/orderStatus';
import type { Order, OrderStatus } from '../lib/types';
import { customerOrderMessage, waLink } from '../lib/whatsapp';
import { errorMessage, type ActionFn } from './shared';

interface AdminOrdersProps {
  orders: Order[];
  shopName: string;
  action: ActionFn;
  onOrderUpdated: (order: Order) => void;
  onOrderDeleted: (id: string) => void;
  onRefresh: () => Promise<void>;
}

type StatusFilter = 'todos' | OrderStatus;

interface OrderCardProps {
  order: Order;
  shopName: string;
  action: ActionFn;
  onUpdated: (order: Order) => void;
  onDeleteRequest: (order: Order) => void;
}

function chipClass(active: boolean): string {
  return `inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-medium transition ${
    active
      ? 'border-brand bg-brand text-white shadow-[0_10px_20px_-12px_rgba(176,46,85,0.8)]'
      : 'border-line bg-white text-ink/70 hover:border-brand/40 hover:text-brand'
  }`;
}

function OrderCard({ order, shopName, action, onUpdated, onDeleteRequest }: OrderCardProps) {
  const { toast } = useToast();
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [statusBusy, setStatusBusy] = useState(false);
  const [notes, setNotes] = useState(order.admin_notes ?? '');
  const [notesBusy, setNotesBusy] = useState(false);

  useEffect(() => {
    setStatus(order.status);
  }, [order.status]);

  useEffect(() => {
    setNotes(order.admin_notes ?? '');
  }, [order.admin_notes]);

  const meta = ORDER_STATUS_META[status] ?? ORDER_STATUS_META.nuevo;
  const notesDirty = notes.trim() !== (order.admin_notes ?? '').trim();
  const waHref = waLink(order.customer_phone, customerOrderMessage(shopName, order));
  const when = [
    order.delivery_date ? formatDateYMD(order.delivery_date) : '',
    order.delivery_time,
  ]
    .filter(Boolean)
    .join(' · ');

  const handleStatusChange = async (next: OrderStatus) => {
    if (next === status || statusBusy) return;
    const previous = status;
    setStatus(next);
    setStatusBusy(true);
    try {
      const res = await action('update_order', { id: order.id, status: next });
      onUpdated(res.order as Order);
      toast(`Pedido ${order.code} marcado como «${ORDER_STATUS_META[next].label}»`);
    } catch (err) {
      setStatus(previous);
      if (!(err instanceof ApiError && err.status === 401)) {
        toast(errorMessage(err, 'No se pudo cambiar el estado del pedido.'), 'error');
      }
    } finally {
      setStatusBusy(false);
    }
  };

  const saveNotes = async () => {
    if (!notesDirty || notesBusy) return;
    setNotesBusy(true);
    try {
      const res = await action('update_order', { id: order.id, admin_notes: notes.trim() });
      onUpdated(res.order as Order);
      toast('Nota guardada');
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 401)) {
        toast(errorMessage(err, 'No se pudo guardar la nota.'), 'error');
      }
    } finally {
      setNotesBusy(false);
    }
  };

  return (
    <article
      className={`overflow-hidden rounded-[26px] border bg-white shadow-[0_20px_45px_-38px_rgba(109,22,51,0.5)] ${
        status === 'nuevo' ? 'border-brand/35 ring-1 ring-brand/10' : 'border-line/80'
      }`}
    >
      {/* Cabecera */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/70 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-2xl leading-none font-semibold text-wine">
              #{order.code}
            </h3>
            {status === 'nuevo' && (
              <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-white uppercase">
                Nuevo
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-muted">Recibido el {formatDateTime(order.created_at)}</p>
        </div>

        <div className="relative inline-flex items-center">
          <select
            value={status}
            disabled={statusBusy}
            onChange={(event) => void handleStatusChange(event.target.value as OrderStatus)}
            aria-label={`Estado del pedido ${order.code}`}
            className={`appearance-none rounded-full border py-1.5 pr-8 pl-3.5 text-xs font-semibold transition focus:outline-none focus:ring-4 focus:ring-brand/10 disabled:opacity-70 ${meta.badge}`}
          >
            {ORDER_STATUSES.map((option) => (
              <option key={option} value={option}>
                {ORDER_STATUS_META[option].label}
              </option>
            ))}
          </select>
          {statusBusy ? (
            <Loader2 className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 animate-spin" />
          ) : (
            <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5" />
          )}
        </div>
      </div>

      <div className="space-y-4 px-4 py-4 sm:px-5">
        {/* Clienta */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-[0.14em] text-muted uppercase">Clienta</p>
            <p className="mt-0.5 font-medium text-wine">{order.customer_name}</p>
            <p className="text-sm text-ink/70">{order.customer_phone}</p>
          </div>
          <a href={waHref} target="_blank" rel="noreferrer" className="btn-wa px-4 py-2.5 text-[13px]">
            <WhatsAppIcon className="h-4 w-4" />
            Escribir por WhatsApp
          </a>
        </div>

        {/* Entrega */}
        <div className="grid gap-3 rounded-2xl bg-blush/45 p-3.5 text-sm sm:grid-cols-2">
          <div className="flex items-start gap-2.5">
            {order.delivery_type === 'delivery' ? (
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            ) : (
              <Store className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            )}
            <div className="min-w-0">
              <p className="font-medium text-wine">
                {order.delivery_type === 'delivery' ? 'Delivery' : 'Retiro en tienda'}
              </p>
              {order.delivery_type === 'delivery' ? (
                <>
                  <p className="text-ink/75">{order.address}</p>
                  {order.location_ref && (
                    <p className="mt-0.5 text-xs break-words text-muted">
                      Ref.: {order.location_ref}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-xs text-muted">Barrio San Agustín, Manta</p>
              )}
            </div>
          </div>

          {when && (
            <div className="flex items-start gap-2.5">
              <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <div className="min-w-0">
                <p className="font-medium text-wine">Fecha deseada</p>
                <p className="text-ink/75">{when}</p>
              </div>
            </div>
          )}
        </div>

        {/* Nota de la clienta */}
        {order.note && (
          <div className="rounded-2xl border border-[#F0D9A8] bg-[#FFF9EC] px-3.5 py-3 text-sm text-[#6f4d12]">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-[#a06b12] uppercase">
              <StickyNote className="h-3.5 w-3.5" /> Nota de la clienta
            </p>
            <p className="mt-1 leading-relaxed whitespace-pre-line">{order.note}</p>
          </div>
        )}

        {/* Productos */}
        <ul className="divide-y divide-line/70">
          {order.items.map((item, index) => (
            <li
              key={`${item.product_id}-${index}`}
              className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              {item.image ? (
                <img
                  src={item.image}
                  alt=""
                  loading="lazy"
                  className="h-12 w-10 shrink-0 rounded-xl bg-blush object-cover"
                />
              ) : (
                <span className="flex h-12 w-10 shrink-0 items-center justify-center rounded-xl bg-blush text-brand/45">
                  <Flower2 className="h-5 w-5" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-snug font-medium text-wine">{item.name}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {formatPrice(item.price)} × {item.quantity}
                </p>
              </div>
              <p className="shrink-0 text-sm font-semibold text-brand">
                {formatPrice(item.price * item.quantity)}
              </p>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between border-t border-line pt-3">
          <span className="text-sm text-muted">
            Total en productos
            {order.delivery_type === 'delivery' && (
              <span className="block text-[11px]">Delivery se cotiza por WhatsApp</span>
            )}
          </span>
          <span className="font-display text-2xl leading-none font-semibold text-brand">
            {formatPrice(order.total)}
          </span>
        </div>

        {/* Nota interna */}
        <div className="rounded-2xl border border-line bg-cream/70 p-3.5">
          <label
            htmlFor={`order-notes-${order.id}`}
            className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-muted uppercase"
          >
            <NotebookPen className="h-3.5 w-3.5" /> Nota interna (solo la ves tú)
          </label>
          <textarea
            id={`order-notes-${order.id}`}
            rows={2}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={2000}
            placeholder="Ej.: Confirmado por WhatsApp, pagó por transferencia, entregar a las 17:00…"
            className="input-rl mt-2 resize-y py-2.5 text-sm"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onDeleteRequest(order)}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-muted transition hover:bg-blush hover:text-brand"
            >
              <Trash2 className="h-3.5 w-3.5" /> Eliminar pedido
            </button>
            {notesDirty && (
              <button
                type="button"
                onClick={() => void saveNotes()}
                disabled={notesBusy}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-medium text-white transition hover:bg-brand-dark disabled:opacity-60"
              >
                {notesBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Guardar nota
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function AdminOrders({
  orders,
  shopName,
  action,
  onOrderUpdated,
  onOrderDeleted,
  onRefresh,
}: AdminOrdersProps) {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState<Order | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const counts = useMemo(() => {
    const base: Record<OrderStatus, number> = {
      nuevo: 0,
      confirmado: 0,
      preparando: 0,
      enviado: 0,
      entregado: 0,
      cancelado: 0,
    };
    for (const order of orders) {
      if (order.status in base) base[order.status] += 1;
    }
    return base;
  }, [orders]);

  const filtered = useMemo(() => {
    const words = normalizeText(query).split(/\s+/).filter(Boolean);
    return orders.filter((order) => {
      if (statusFilter !== 'todos' && order.status !== statusFilter) return false;
      if (!words.length) return true;
      const haystack = normalizeText(
        `${order.code} ${order.customer_name} ${order.customer_phone} ${
          order.delivery_date ? formatDateYMD(order.delivery_date) : ''
        } ${order.items.map((item) => item.name).join(' ')}`,
      );
      return words.every((word) => haystack.includes(word));
    });
  }, [orders, statusFilter, query]);

  const hasFilters = statusFilter !== 'todos' || query.trim().length > 0;
  const clearFilters = () => {
    setStatusFilter('todos');
    setQuery('');
  };

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
      toast('Pedidos actualizados', 'info');
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 401)) {
        toast(errorMessage(err, 'No pudimos actualizar los pedidos.'), 'error');
      }
    } finally {
      setRefreshing(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting || deletingBusy) return;
    setDeletingBusy(true);
    try {
      await action('delete_order', { id: deleting.id });
      onOrderDeleted(deleting.id);
      toast('Pedido eliminado');
      setDeleting(null);
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 401)) {
        toast(errorMessage(err, 'No se pudo eliminar el pedido.'), 'error');
      }
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <section>
      {/* Encabezado */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-script text-2xl leading-none text-brand">Bandeja</p>
          <h1 className="mt-1 font-display text-3xl leading-tight font-semibold text-wine sm:text-4xl">
            Pedidos
          </h1>
          <p className="mt-1 text-sm text-muted">
            {orders.length === 0
              ? 'Aquí llegarán los pedidos de tus clientas.'
              : `${orders.length} ${orders.length === 1 ? 'pedido registrado' : 'pedidos registrados'} · ${counts.nuevo} ${counts.nuevo === 1 ? 'nuevo' : 'nuevos'} por atender`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={refreshing}
          className="btn-outline px-5 py-2.5"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {/* Filtros */}
      <div className="mt-5 rounded-3xl border border-line/80 bg-white p-3 shadow-sm sm:p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-[18px] w-[18px] -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por código, clienta, teléfono o producto…"
            aria-label="Buscar pedidos"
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

        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setStatusFilter('todos')}
            className={chipClass(statusFilter === 'todos')}
            aria-pressed={statusFilter === 'todos'}
          >
            Todos
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                statusFilter === 'todos' ? 'bg-white/20 text-white' : 'bg-blush text-brand'
              }`}
            >
              {orders.length}
            </span>
          </button>
          {ORDER_STATUSES.map((statusOption) => {
            const meta = ORDER_STATUS_META[statusOption];
            const active = statusFilter === statusOption;
            return (
              <button
                key={statusOption}
                type="button"
                onClick={() => setStatusFilter(statusOption)}
                className={chipClass(active)}
                aria-pressed={active}
              >
                <span
                  className={`h-2 w-2 rounded-full ${active ? 'bg-white' : meta.dot}`}
                  aria-hidden="true"
                />
                {meta.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                    active ? 'bg-white/20 text-white' : 'bg-blush text-brand'
                  }`}
                >
                  {counts[statusOption]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lista */}
      {filtered.length > 0 ? (
        <>
          {hasFilters && (
            <div className="mt-5 flex items-center justify-between gap-3">
              <p className="text-sm text-muted" aria-live="polite">
                Mostrando <span className="font-medium text-wine">{filtered.length}</span>{' '}
                {filtered.length === 1 ? 'pedido' : 'pedidos'}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-muted transition hover:bg-blush hover:text-brand"
              >
                <X className="h-3.5 w-3.5" /> Limpiar filtros
              </button>
            </div>
          )}
          <div className="mt-3 grid gap-4 xl:grid-cols-2">
            {filtered.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                shopName={shopName}
                action={action}
                onUpdated={onOrderUpdated}
                onDeleteRequest={setDeleting}
              />
            ))}
          </div>
        </>
      ) : orders.length === 0 ? (
        <div className="mt-6 rounded-[30px] border border-dashed border-brand/25 bg-white/70 px-6 py-14 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blush text-brand">
            <ClipboardList className="h-7 w-7" />
          </span>
          <h2 className="mt-4 font-display text-3xl leading-tight font-semibold text-wine">
            Aún no hay pedidos
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Cuando una clienta arme su pedido en la web y lo envíe, aparecerá aquí al instante con
            todos sus datos y el resumen de lo que quiere.
          </p>
        </div>
      ) : (
        <div className="mt-6 rounded-[30px] border border-dashed border-brand/25 bg-white/70 px-6 py-14 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blush text-brand">
            <Search className="h-7 w-7" />
          </span>
          <h2 className="mt-4 font-display text-3xl leading-tight font-semibold text-wine">
            No hay pedidos con ese filtro
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Prueba con otro estado o busca por el nombre de tu clienta.
          </p>
          <button type="button" onClick={clearFilters} className="btn-primary mt-6">
            Ver todos los pedidos
          </button>
        </div>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="¿Eliminar este pedido?"
        message={
          deleting
            ? `Se eliminará el pedido ${deleting.code} de ${deleting.customer_name}. Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Eliminar pedido"
        loading={deletingBusy}
        onCancel={() => {
          if (!deletingBusy) setDeleting(null);
        }}
        onConfirm={() => void confirmDelete()}
      />
    </section>
  );
}
