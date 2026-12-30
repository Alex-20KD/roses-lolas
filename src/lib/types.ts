export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  slug?: string;
  tag: string;
  description: string;
  price: number;
  images: string[];
  active: boolean;
  featured: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Settings {
  shop_name: string;
  tagline: string;
  announcement: string;
  hero_title: string;
  hero_subtitle: string;
  whatsapp: string;
  whatsapp_display: string;
  whatsapp_secondary: string;
  whatsapp_secondary_display: string;
  instagram: string;
  location: string;
  delivery_note: string;
  payment_methods: string[];
  checkout_note: string;
}

export type SettingsTextField = Exclude<keyof Settings, 'payment_methods'>;

export interface StoreData {
  settings: Settings;
  categories: Category[];
  products: Product[];
}

export type OrderStatus = 'nuevo' | 'confirmado' | 'preparando' | 'enviado' | 'entregado' | 'cancelado';

export interface OrderItem {
  product_id: string;
  name: string;
  tag: string;
  price: number;
  quantity: number;
  image?: string;
}

export interface Order {
  id: string;
  code: string;
  customer_name: string;
  customer_phone: string;
  delivery_type: 'pickup' | 'delivery';
  address: string;
  location_ref: string;
  delivery_date: string;
  delivery_time: string;
  note: string;
  items: OrderItem[];
  subtotal: number;
  total: number;
  status: OrderStatus;
  admin_notes: string;
  created_at: string;
  updated_at?: string;
}

export interface AdminData {
  settings: Settings;
  categories: Category[];
  products: Product[];
  orders: Order[];
}

export interface CartLine {
  product_id: string;
  quantity: number;
}

export interface CreateOrderPayload {
  customer_name: string;
  customer_phone: string;
  delivery_type: 'pickup' | 'delivery';
  address: string;
  location_ref: string;
  delivery_date: string;
  delivery_time: string;
  note: string;
  items: { product_id: string; quantity: number }[];
}
