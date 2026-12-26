export type Category3D =
  | "earphones_case"
  | "phone_case"
  | "perfume_bottle"
  | "box_unboxing"
  | "generic_showcase";

export type PaymentMethodType =
  | "pago_movil"
  | "binance"
  | "zelle"
  | "efectivo"
  | "otro";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "dispatched"
  | "delivered"
  | "cancelled";

export interface Supplier {
  id: string;
  name: string;
  contact_info: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  category_3d: Category3D;
  price_usd: number;
  cost_usd: number;
  stock: number;
  restock_qty?: number;
  low_stock_threshold?: number;
  image_url: string;
  gallery_images?: string[];
  model_3d_url?: string | null;
  is_active: boolean;
  supplier_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  category_3d: Category3D;
  price_usd: number;
  stock: number;
  image_url: string;
  gallery_images?: string[];
  model_3d_url?: string | null;
}

export interface PaymentMethod {
  id: string;
  name: string;
  type: PaymentMethodType;
  account_details: string;
  instructions: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price_usd: number;
  unit_cost_usd: number;
}

export interface Order {
  id: string;
  order_code: string;
  customer_first_name: string;
  customer_last_name: string;
  customer_phone: string;
  customer_id_doc?: string;
  customer_age?: number | null;
  delivery_lat: number | null;
  delivery_lng: number | null;
  delivery_address: string;
  payment_method_id: string | null;
  payment_method_name: string;
  voucher_url: string;
  total_usd: number;
  total_cost_usd: number;
  profit_usd: number;
  status: OrderStatus;
  handled_by: string;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface StoreSettings {
  id: number;
  store_name: string;
  contact_phone: string;
  contact_email: string;
  instagram_handle: string;
  order_auto_delete_days?: number;
  batch_reinvestment_target_usd?: number;
  reinvestment_percent?: number;
  partner_1_name?: string;
  partner_1_pct?: number;
  partner_2_name?: string;
  partner_2_pct?: number;
  partner_3_name?: string;
  partner_3_pct?: number;
  updated_at: string;
}

export interface AdminOperator {
  id: "diego" | "sebastian" | "admin3";
  name: string;
}

export interface AdminAnalytics {
  todaySalesUsd: number;
  todayProfitUsd: number;
  todayOrdersCount: number;
  last3DaysSalesUsd: number;
  last3DaysProfitUsd: number;
  last3DaysOrdersCount: number;
  lowStockCount: number;
}
