import { formatDateYMD, formatPrice } from './format';
import type { Order, Settings } from './types';

/** Normaliza a dígitos internacionales para wa.me (Ecuador: 09xxxxxxxx → 5939xxxxxxxx) */
function waDigits(phone: string): string {
  let digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('0')) {
    digits = `593${digits.slice(1)}`;
  } else if (digits.length === 9 && digits.startsWith('9')) {
    digits = `593${digits}`;
  }
  return digits;
}

/** Enlace wa.me con el número en dígitos y mensaje opcional */
export function waLink(phone: string, text?: string): string {
  const digits = waDigits(phone);
  const base = `https://wa.me/${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** Mensaje de consulta general para la tienda */
export function generalInquiry(settings: Settings): string {
  return `¡Hola ${settings.shop_name}! 🌹 Quisiera información sobre sus flores y detalles.`;
}

/** Consulta por un producto específico */
export function productInquiry(settings: Settings, productName: string, price: number): string {
  return `¡Hola ${settings.shop_name}! 🌹 Me interesa "${productName}" (${formatPrice(price)}). ¿Me ayudan con más información?`;
}

/** Mensaje completo del pedido para enviar al WhatsApp de la tienda */
export function buildOrderMessage(order: Order, settings: Settings): string {
  const lines: string[] = [];

  lines.push(`✨ *Nuevo pedido · ${settings.shop_name}*`);
  lines.push('');
  lines.push(`*Pedido:* ${order.code}`);
  lines.push(`*Cliente:* ${order.customer_name}`);
  lines.push(`*WhatsApp:* ${order.customer_phone}`);

  if (order.delivery_type === 'delivery') {
    lines.push('*Entrega:* Delivery');
    if (order.address) lines.push(`*Dirección:* ${order.address}`);
    if (order.location_ref) lines.push(`*Referencia:* ${order.location_ref}`);
  } else {
    lines.push('*Entrega:* Retiro en Barrio San Agustín');
  }

  if (order.delivery_date || order.delivery_time) {
    const when = [order.delivery_date ? formatDateYMD(order.delivery_date) : '', order.delivery_time]
      .filter(Boolean)
      .join(' · ');
    lines.push(`*Fecha deseada:* ${when}`);
  }

  if (order.note) {
    lines.push(`*Nota:* ${order.note}`);
  }

  lines.push('');
  lines.push('*Detalle del pedido:*');
  order.items.forEach((item, index) => {
    const lineTotal = item.price * item.quantity;
    lines.push(`${index + 1}. ${item.name} × ${item.quantity} — ${formatPrice(lineTotal)}`);
  });

  lines.push('');
  lines.push(`*Total en productos:* ${formatPrice(order.total)}`);
  if (order.delivery_type === 'delivery') {
    lines.push('_El valor del delivery se cotiza por WhatsApp según la ubicación._');
  }
  lines.push('');
  lines.push(`¡Hola! Quisiera confirmar mi pedido ${order.code} 🌹`);

  return lines.join('\n');
}

/** Mensaje para escribirle a una clienta sobre su pedido */
export function customerOrderMessage(shopName: string, order: Order): string {
  return `¡Hola ${order.customer_name}! 🌹 Te escribimos de ${shopName} por tu pedido *${order.code}*.`;
}
