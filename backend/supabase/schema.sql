-- DropZenta PostgreSQL Schema for Supabase
-- Run this in Supabase SQL Editor (https://palomsomjpeuhlxeliwr.supabase.co)

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Suppliers
CREATE TABLE IF NOT EXISTS public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact_info text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Products
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text NOT NULL DEFAULT '',
  category_3d text NOT NULL DEFAULT 'box_unboxing'
    CHECK (category_3d IN ('earphones_case', 'phone_case', 'perfume_bottle', 'box_unboxing', 'generic_showcase')),
  price_usd numeric(12,2) NOT NULL CHECK (price_usd >= 0),
  cost_usd numeric(12,2) NOT NULL CHECK (cost_usd >= 0),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  restock_qty integer NOT NULL DEFAULT 0 CHECK (restock_qty >= 0),
  low_stock_threshold integer NOT NULL DEFAULT 3 CHECK (low_stock_threshold >= 0),
  image_url text NOT NULL DEFAULT '',
  gallery_images jsonb NOT NULL DEFAULT '[]'::jsonb,
  model_3d_url text,
  is_active boolean NOT NULL DEFAULT true,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Payment Methods (account_details_enc uses single-layer AES-256-GCM encryption)
CREATE TABLE IF NOT EXISTS public.payment_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('pago_movil', 'binance', 'zelle', 'efectivo', 'otro')),
  account_details_enc text NOT NULL,
  instructions text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Orders
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code text UNIQUE NOT NULL,
  customer_first_name text NOT NULL,
  customer_last_name text NOT NULL,
  customer_phone_enc text NOT NULL,
  customer_id_doc_enc text NOT NULL DEFAULT '',
  customer_age integer CHECK (customer_age IS NULL OR (customer_age >= 10 AND customer_age <= 120)),
  delivery_lat numeric(10,7),
  delivery_lng numeric(10,7),
  delivery_address_enc text NOT NULL DEFAULT '',
  payment_method_id uuid REFERENCES public.payment_methods(id) ON DELETE SET NULL,
  payment_method_name text NOT NULL,
  voucher_url text NOT NULL,
  total_usd numeric(12,2) NOT NULL CHECK (total_usd >= 0),
  total_cost_usd numeric(12,2) NOT NULL CHECK (total_cost_usd >= 0),
  profit_usd numeric(12,2) GENERATED ALWAYS AS (total_usd - total_cost_usd) STORED,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'dispatched', 'delivered', 'cancelled')),
  handled_by text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Order Items
CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  product_name text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price_usd numeric(12,2) NOT NULL CHECK (unit_price_usd >= 0),
  unit_cost_usd numeric(12,2) NOT NULL CHECK (unit_cost_usd >= 0)
);

-- 7. Store Settings (singleton)
CREATE TABLE IF NOT EXISTS public.store_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name text NOT NULL DEFAULT 'DropZenta',
  contact_phone text NOT NULL DEFAULT '+58 04243580005',
  contact_email text NOT NULL DEFAULT 'ventas@dropzenta.com',
  instagram_handle text NOT NULL DEFAULT '@dropzenta',
  order_auto_delete_days integer NOT NULL DEFAULT 0 CHECK (order_auto_delete_days >= 0),
  batch_reinvestment_target_usd numeric(12,2) NOT NULL DEFAULT 0 CHECK (batch_reinvestment_target_usd >= 0),
  reinvestment_percent numeric(5,2) NOT NULL DEFAULT 30 CHECK (reinvestment_percent >= 0 AND reinvestment_percent <= 100),
  partner_1_name text NOT NULL DEFAULT 'Diego',
  partner_1_pct numeric(5,2) NOT NULL DEFAULT 33.34 CHECK (partner_1_pct >= 0 AND partner_1_pct <= 100),
  partner_2_name text NOT NULL DEFAULT 'Sebastian',
  partner_2_pct numeric(5,2) NOT NULL DEFAULT 33.33 CHECK (partner_2_pct >= 0 AND partner_2_pct <= 100),
  partner_3_name text NOT NULL DEFAULT 'Operador 3',
  partner_3_pct numeric(5,2) NOT NULL DEFAULT 33.33 CHECK (partner_3_pct >= 0 AND partner_3_pct <= 100),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Indexes
CREATE INDEX IF NOT EXISTS idx_products_active ON public.products(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);

-- 9. Updated-at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_suppliers_updated_at ON public.suppliers;
CREATE TRIGGER trg_suppliers_updated_at BEFORE UPDATE ON public.suppliers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_payment_methods_updated_at ON public.payment_methods;
CREATE TRIGGER trg_payment_methods_updated_at BEFORE UPDATE ON public.payment_methods
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. Atomic Order Creation RPC (locks product rows FOR UPDATE to prevent overselling)
CREATE OR REPLACE FUNCTION public.create_order_atomic(
  p_order_code text,
  p_customer_first_name text,
  p_customer_last_name text,
  p_customer_phone_enc text,
  p_delivery_lat numeric,
  p_delivery_lng numeric,
  p_delivery_address_enc text,
  p_payment_method_id uuid,
  p_payment_method_name text,
  p_voucher_url text,
  p_items jsonb,
  p_customer_id_doc_enc text DEFAULT '',
  p_customer_age integer DEFAULT NULL
)
RETURNS TABLE(order_id uuid, order_code text, total_usd numeric, status text, created_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_order_id uuid;
  v_total_usd numeric(12,2) := 0;
  v_total_cost_usd numeric(12,2) := 0;
  v_item jsonb;
  v_product record;
  v_qty integer;
BEGIN
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'El pedido debe incluir al menos un producto';
  END IF;

  -- First pass: lock rows & verify stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::integer;
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Cantidad inválida';
    END IF;

    SELECT id, name, price_usd, cost_usd, stock, is_active
    INTO v_product
    FROM public.products
    WHERE id = (v_item->>'productId')::uuid
    FOR UPDATE;

    IF NOT FOUND OR NOT v_product.is_active THEN
      RAISE EXCEPTION 'Producto no disponible';
    END IF;

    IF v_product.stock < v_qty THEN
      RAISE EXCEPTION 'Stock insuficiente para % (disponible: %)', v_product.name, v_product.stock;
    END IF;

    v_total_usd := v_total_usd + (v_product.price_usd * v_qty);
    v_total_cost_usd := v_total_cost_usd + (v_product.cost_usd * v_qty);
  END LOOP;

  -- Insert order
  INSERT INTO public.orders (
    order_code, customer_first_name, customer_last_name, customer_phone_enc,
    customer_id_doc_enc, customer_age,
    delivery_lat, delivery_lng, delivery_address_enc,
    payment_method_id, payment_method_name, voucher_url,
    total_usd, total_cost_usd, status
  )
  VALUES (
    p_order_code, p_customer_first_name, p_customer_last_name, p_customer_phone_enc,
    COALESCE(p_customer_id_doc_enc, ''), p_customer_age,
    p_delivery_lat, p_delivery_lng, p_delivery_address_enc,
    p_payment_method_id, p_payment_method_name, p_voucher_url,
    v_total_usd, v_total_cost_usd, 'pending'
  )
  RETURNING id INTO v_order_id;

  -- Second pass: decrement stock & insert order_items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::integer;
    SELECT id, name, price_usd, cost_usd INTO v_product
    FROM public.products WHERE id = (v_item->>'productId')::uuid;

    UPDATE public.products
    SET stock = stock - v_qty
    WHERE id = v_product.id;

    INSERT INTO public.order_items (
      order_id, product_id, product_name, quantity, unit_price_usd, unit_cost_usd
    )
    VALUES (
      v_order_id, v_product.id, v_product.name, v_qty, v_product.price_usd, v_product.cost_usd
    );
  END LOOP;

  RETURN QUERY
  SELECT o.id, o.order_code, o.total_usd, o.status, o.created_at
  FROM public.orders o
  WHERE o.id = v_order_id;
END;
$$;

-- 11. Atomic Order Status Update & Stock Restoration RPC
CREATE OR REPLACE FUNCTION public.update_order_status_atomic(
  p_order_id uuid,
  p_new_status text,
  p_handled_by text
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_order public.orders;
  v_item record;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pedido no encontrado';
  END IF;

  -- Restore stock only when transitioning from non-cancelled to cancelled
  IF v_order.status <> 'cancelled' AND p_new_status = 'cancelled' THEN
    FOR v_item IN SELECT product_id, quantity FROM public.order_items WHERE order_id = p_order_id
    LOOP
      UPDATE public.products
      SET stock = stock + v_item.quantity
      WHERE id = v_item.product_id;
    END LOOP;
  -- Re-deduct stock if un-cancelling
  ELSIF v_order.status = 'cancelled' AND p_new_status <> 'cancelled' THEN
    FOR v_item IN SELECT product_id, quantity FROM public.order_items WHERE order_id = p_order_id
    LOOP
      UPDATE public.products
      SET stock = stock - v_item.quantity
      WHERE id = v_item.product_id AND stock >= v_item.quantity;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Stock insuficiente para reactivar el pedido';
      END IF;
    END LOOP;
  END IF;

  UPDATE public.orders
  SET status = p_new_status,
      handled_by = COALESCE(NULLIF(p_handled_by, ''), handled_by)
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  RETURN v_order;
END;
$$;

-- 12. Row Level Security (RLS) & Explicit Role Grants
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
GRANT SELECT ON public.products, public.store_settings TO anon, authenticated;

ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- Public read only for active products and store settings (service_role bypasses RLS for API)
DROP POLICY IF EXISTS "Public read active products" ON public.products;
CREATE POLICY "Public read active products" ON public.products
  FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Public read store settings" ON public.store_settings;
CREATE POLICY "Public read store settings" ON public.store_settings
  FOR SELECT USING (true);

-- 13. Realtime publication for Multi-Admin Sync
ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.payment_methods;
ALTER PUBLICATION supabase_realtime ADD TABLE public.suppliers;
ALTER PUBLICATION supabase_realtime ADD TABLE public.store_settings;

-- 14. Storage Buckets (run if not already created)
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('payment-vouchers', 'payment-vouchers', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('product-models', 'product-models', true)
ON CONFLICT (id) DO NOTHING;

-- 15. Initial Seed Data (6 iPhone AirPods + Store Settings)
INSERT INTO public.store_settings (id, store_name, contact_phone, contact_email, instagram_handle)
VALUES (1, 'DropZenta', '+58 04243580005', 'ventas@dropzenta.com', '@dropzenta')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.suppliers (name, contact_info, notes)
SELECT 'Importadora Zenta Tech', 'Proveedor inicial AirPods', 'Lote inicial de 6 unidades'
WHERE NOT EXISTS (SELECT 1 FROM public.suppliers);

INSERT INTO public.products (name, slug, description, category_3d, price_usd, cost_usd, stock, image_url, is_active, supplier_id)
SELECT
  'AirPods Pro (2da Gen) para iPhone',
  'airpods-pro-iphone',
  'Audífonos inalámbricos con estuche de carga MagSafe, cancelación activa de ruido y audio espacial. ¡Abre el estuche en 3D y detállalos!',
  'earphones_case',
  35.00,
  18.00,
  6,
  '/images/dropzenta-logo.jpg',
  true,
  (SELECT id FROM public.suppliers LIMIT 1)
WHERE NOT EXISTS (SELECT 1 FROM public.products WHERE slug = 'airpods-pro-iphone');
