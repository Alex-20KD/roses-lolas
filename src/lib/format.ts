const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** Formatea un número como precio en dólares: 32 -> "$32,00"; 1250.5 -> "$1.250,50" */
export function formatPrice(value: number): string {
  const n = Number.isFinite(value) ? value : 0;
  const [intPart, decPart] = Math.abs(n).toFixed(2).split('.');
  const withDots = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 ? '-' : ''}$${withDots},${decPart}`;
}

/** Convierte lo escrito por la administradora ("32,00", "32.00", "1.250,50") a número */
export function parsePriceInput(raw: string): number {
  let s = raw.trim().replace(/\s/g, '').replace(/\$/g, '');
  if (!s) return NaN;
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if ((s.match(/\./g) ?? []).length > 1) {
    s = s.replace(/\./g, '');
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return NaN;
  return Number(s);
}

/** "2026-12-30" -> "30 de diciembre de 2026" (sin problemas de zona horaria) */
export function formatDateYMD(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return ymd;
  const month = MONTHS[Number(m[2]) - 1];
  if (!month) return ymd;
  return `${Number(m[3])} de ${month} de ${m[1]}`;
}

/** Fecha y hora local legibles a partir de un ISO: "29 dic 2026 · 22:30" */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()} · ${hh}:${mm}`;
}

/** Fecha de hoy en formato YYYY-MM-DD (hora local) */
export function todayYMD(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Normaliza un texto para búsquedas (sin tildes, minúsculas) */
export function normalizeText(text: string): string {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Iniciales para avatares */
export function initials(name: string): string {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase();
}
