import type { OrderStatus } from './types';

export const ORDER_STATUSES: OrderStatus[] = [
  'nuevo',
  'confirmado',
  'preparando',
  'enviado',
  'entregado',
  'cancelado',
];

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; badge: string; dot: string }> = {
  nuevo: {
    label: 'Nuevo',
    badge: 'border-[#f3c4d0] bg-[#fde8ee] text-brand',
    dot: 'bg-brand',
  },
  confirmado: {
    label: 'Confirmado',
    badge: 'border-[#c7cff5] bg-[#eef2ff] text-[#3f4ba8]',
    dot: 'bg-[#4f5fc7]',
  },
  preparando: {
    label: 'Preparando',
    badge: 'border-[#f0d3a1] bg-[#fff4e0] text-[#8f5606]',
    dot: 'bg-[#d18f24]',
  },
  enviado: {
    label: 'Enviado',
    badge: 'border-[#b9dcf7] bg-[#e8f4ff] text-[#175e9c]',
    dot: 'bg-[#2e86d1]',
  },
  entregado: {
    label: 'Entregado',
    badge: 'border-[#b9e3ca] bg-[#e8f7ee] text-[#1e7a45]',
    dot: 'bg-[#2f9b5b]',
  },
  cancelado: {
    label: 'Cancelado',
    badge: 'border-[#e1d8db] bg-[#f3f0f1] text-[#7a6a70]',
    dot: 'bg-[#9c8b92]',
  },
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as string[]).includes(value);
}

/** Opciones de horario preferido (deben coincidir con las aceptadas por /api/orders) */
export const DELIVERY_TIME_OPTIONS = [
  { value: '', label: 'Sin preferencia' },
  { value: 'Mañana (10:00 - 13:00)', label: 'Mañana (10:00 - 13:00)' },
  { value: 'Tarde (15:00 - 19:00)', label: 'Tarde (15:00 - 19:00)' },
  { value: 'Noche (19:00 - 21:00)', label: 'Noche (19:00 - 21:00)' },
];
