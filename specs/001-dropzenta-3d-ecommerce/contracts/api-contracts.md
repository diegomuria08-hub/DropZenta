# API & Realtime Contracts: DropZenta

**Feature**: `001-dropzenta-3d-ecommerce`

## Public Storefront Endpoints

### `GET /api/storefront`
Returns active products (`is_active = true`), active payment methods (decrypted for customer display at checkout), and `store_settings`.
- **Response `200`**: `{ products, paymentMethods, settings }`

### `POST /api/upload/voucher`
Accepts `multipart/form-data` with `file` (JPG, PNG, WebP, max 5MB). Uploads to Supabase Storage bucket `payment-vouchers` and returns `{ url }`.

### `POST /api/orders`
Creates an order atomically:
- **Body**: `{ customerFirstName, customerLastName, customerPhone, deliveryLat, deliveryLng, deliveryAddress, paymentMethodId, voucherUrl, items: [{ productId, quantity }] }`
- **Behavior**:
  1. Validates required fields, phone format, voucher URL, and items.
  2. Encrypts `customerPhone` and `deliveryAddress` once (`enc:v1:`).
  3. Calls `create_order_atomic` RPC to lock stock, verify `stock >= quantity`, decrement stock, and insert order.
- **Response `201`**: `{ order: { id, orderCode, totalUsd, status, createdAt } }`
- **Response `409`**: `{ error: "Stock insuficiente..." }` if stock is depleted.

## Admin Endpoints (Requires Signed `dz_admin_session` Cookie)

### `POST /api/admin/auth`
- **Body**: `{ password: string }`
- **Behavior**: Compares `password` using constant-time comparison against `Diego_Admin`, `Admin_Sebastian`, and `Admin_3`. Sets `HttpOnly` signed cookie with operator identity (`Diego`, `Sebastian`, `Operador 3`).
- **Response `200`**: `{ operator: { id, name } }` | **`401`**: `{ error: "Credencial inválida" }`

### `GET /api/admin/auth` & `DELETE /api/admin/auth`
- `GET`: Returns current authenticated operator `{ operator }` or `401`.
- `DELETE`: Clears session cookie (logout).

### `GET /api/admin/dashboard`
Returns decrypted orders, all products, suppliers, payment methods (decrypted), store settings, and computed analytics:
- `todaySalesUsd`, `todayProfitUsd`, `todayOrdersCount`
- `last3DaysSalesUsd`, `last3DaysProfitUsd`, `last3DaysOrdersCount`
- `lowStockProducts` (stock <= 3)

### Products CRUD (`/api/admin/products` & `/api/admin/products/[id]`)
- `GET`, `POST`, `PATCH`, `DELETE` — full management including image upload (`/api/admin/upload/product`).

### Suppliers CRUD (`/api/admin/suppliers` & `/api/admin/suppliers/[id]`)
- `GET`, `POST`, `PATCH`, `DELETE` — supplier management (encrypts sensitive contact info once).

### Payment Methods CRUD (`/api/admin/payment-methods` & `/api/admin/payment-methods/[id]`)
- `GET`, `POST`, `PATCH`, `DELETE` — encrypts `account_details` once (`enc:v1:`), toggles `is_active`.

### Orders Management (`/api/admin/orders/[id]`)
- `PATCH`: Updates `status` (`pending` | `confirmed` | `dispatched` | `delivered` | `cancelled`) and `handled_by`. Automatically restores stock if transitioned to `cancelled`.

### Store Settings (`/api/admin/settings`)
- `PATCH`: Updates `store_name`, `contact_phone`, `contact_email`, `instagram_handle`.

## Real-Time Multi-Admin Sync Contract
- **Channel**: Supabase Realtime `dropzenta-admin-sync`
- **Presence**: Tracks `{ operatorId, operatorName, activeTab, viewingOrderId, editingProductId, updatedAt }`
- **Broadcast / Postgres Changes**: Emits `sync_event` on any mutation (`order_created`, `order_updated`, `product_updated`, `payment_updated`, `supplier_updated`, `settings_updated`) so all connected admins refresh immediately (`< 1s`).
