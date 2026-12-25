# Data Model & PostgreSQL Schema: DropZenta

**Feature**: `001-dropzenta-3d-ecommerce` | **Database**: Supabase PostgreSQL (`https://palomsomjpeuhlxeliwr.supabase.co`)

## Entity Relationship Overview

```text
suppliers (1) ──< (N) products (1) ──< (N) order_items (N) >── (1) orders (N) >── (1) payment_methods
store_settings (singleton row id = 1)
```

## Tables & Column Types

### 1. `suppliers`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `name` | `text` | `NOT NULL` | Supplier name |
| `contact_info` | `text` | `NOT NULL DEFAULT ''` | Encrypted `enc:v1:` if sensitive |
| `notes` | `text` | `DEFAULT ''` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### 2. `products`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `name` | `text` | `NOT NULL` | e.g., `AirPods Pro / iPhone` |
| `slug` | `text` | `UNIQUE NOT NULL` | URL-safe identifier |
| `description` | `text` | `NOT NULL DEFAULT ''` | |
| `category_3d` | `text` | `NOT NULL DEFAULT 'earphones_case'` | `earphones_case` \| `perfume_bottle` \| `box_unboxing` \| `generic_showcase` |
| `price_usd` | `numeric(12,2)` | `NOT NULL CHECK (price_usd >= 0)` | Selling price |
| `cost_usd` | `numeric(12,2)` | `NOT NULL CHECK (cost_usd >= 0)` | Unit cost for profit calc |
| `stock` | `integer` | `NOT NULL DEFAULT 0 CHECK (stock >= 0)` | Atomic inventory count (initial seed: `6`) |
| `image_url` | `text` | `NOT NULL DEFAULT ''` | Supabase Storage public URL |
| `is_active` | `boolean` | `NOT NULL DEFAULT true` | Controls storefront visibility |
| `supplier_id` | `uuid` | `REFERENCES suppliers(id) ON DELETE SET NULL` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### 3. `payment_methods`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `name` | `text` | `NOT NULL` | e.g., `Pago Móvil`, `Binance Pay` |
| `type` | `text` | `NOT NULL` | `pago_movil` \| `binance` \| `zelle` \| `efectivo` \| `otro` |
| `account_details_enc` | `text` | `NOT NULL` | Single-layer AES-256-GCM encrypted JSON/text (bank, CI/RIF, phone, Binance ID/email) |
| `instructions` | `text` | `NOT NULL DEFAULT ''` | Customer-facing instructions |
| `is_active` | `boolean` | `NOT NULL DEFAULT true` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### 4. `orders`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `order_code` | `text` | `UNIQUE NOT NULL` | Human-readable e.g. `DZ-20261225-0001` |
| `customer_first_name` | `text` | `NOT NULL` | |
| `customer_last_name` | `text` | `NOT NULL` | |
| `customer_phone_enc` | `text` | `NOT NULL` | Single-layer encrypted Venezuelan phone |
| `delivery_lat` | `numeric(10,7)` | `NULL` | Optional if manual fallback used |
| `delivery_lng` | `numeric(10,7)` | `NULL` | |
| `delivery_address_enc` | `text` | `NOT NULL DEFAULT ''` | Single-layer encrypted address/GPS note |
| `payment_method_id` | `uuid` | `REFERENCES payment_methods(id) ON DELETE SET NULL` | |
| `payment_method_name` | `text` | `NOT NULL` | Snapshot at order time |
| `voucher_url` | `text` | `NOT NULL` | Supabase Storage URL/path |
| `total_usd` | `numeric(12,2)` | `NOT NULL CHECK (total_usd >= 0)` | |
| `total_cost_usd` | `numeric(12,2)` | `NOT NULL CHECK (total_cost_usd >= 0)` | |
| `profit_usd` | `numeric(12,2)` | `GENERATED ALWAYS AS (total_usd - total_cost_usd) STORED` | |
| `status` | `text` | `NOT NULL DEFAULT 'pending'` | `pending` \| `confirmed` \| `dispatched` \| `delivered` \| `cancelled` |
| `handled_by` | `text` | `DEFAULT ''` | Operator name (`Diego`, `Sebastian`, `Operador 3`) |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### 5. `order_items`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `order_id` | `uuid` | `NOT NULL REFERENCES orders(id) ON DELETE CASCADE` | |
| `product_id` | `uuid` | `NOT NULL REFERENCES products(id) ON DELETE RESTRICT` | |
| `product_name` | `text` | `NOT NULL` | Snapshot |
| `quantity` | `integer` | `NOT NULL CHECK (quantity > 0)` | |
| `unit_price_usd` | `numeric(12,2)` | `NOT NULL` | |
| `unit_cost_usd` | `numeric(12,2)` | `NOT NULL` | |

### 6. `store_settings`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `integer` | `PRIMARY KEY DEFAULT 1 CHECK (id = 1)` | Singleton row |
| `store_name` | `text` | `NOT NULL DEFAULT 'DropZenta'` | |
| `contact_phone` | `text` | `NOT NULL DEFAULT ''` | WhatsApp / Phone |
| `contact_email` | `text` | `DEFAULT ''` | |
| `instagram_handle` | `text` | `DEFAULT ''` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

## Indexes & Concurrency
- `CREATE INDEX idx_products_active ON products(is_active) WHERE is_active = true;`
- `CREATE INDEX idx_orders_created_at ON orders(created_at DESC);`
- `CREATE INDEX idx_orders_status ON orders(status);`
- `CREATE INDEX idx_order_items_order_id ON order_items(order_id);`
- **Atomic Stock RPC**: `create_order_atomic(...)` locks target `products` rows with `FOR UPDATE`, verifies `stock >= quantity`, decrements `stock`, and inserts `orders` + `order_items` in a single ACID transaction.
- **Stock Restoration**: Updating an order to `cancelled` (from a non-cancelled state) atomically increments `products.stock` back.

## Security & RLS
- Row-Level Security (`RLS`) enabled on all tables.
- All Next.js server Route Handlers use `SUPABASE_SERVICE_ROLE_KEY` server-side after verifying admin session cookies (for `/api/admin/*`) or validating public checkout/catalog requests.
- `orders`, `suppliers`, and `payment_methods.account_details_enc` are never exposed directly to anonymous client-side Supabase queries.
