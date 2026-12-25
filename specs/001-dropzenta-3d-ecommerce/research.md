# Phase 0 Research: DropZenta Interactive 3D E-Commerce & Admin Platform

**Feature**: `001-dropzenta-3d-ecommerce` | **Date**: 2026-12-25

## 1. Full-Stack Framework & Deployment Target
- **Decision**: Next.js 15 (App Router, React 19, TypeScript) deployed on Vercel.
- **Rationale**: Single codebase for both the customer-facing 3D storefront (`/`), checkout flow, and the unified Admin control room (`/admin`), with serverless Route Handlers (`/api/*`) for all CRUD, authentication, encryption, and Supabase interactions. Zero CORS issues, native Vercel compatibility, and fast SSR/ISR for public catalog pages.
- **Alternatives considered**: Separate Vite SPA + Express backend (adds deployment complexity and CORS overhead).

## 2. Interactive 3D Product Engine
- **Decision**: Three.js with `@react-three/fiber` and `@react-three/drei`, paired with `framer-motion` for scroll-triggered animations and micro-interactions.
- **Rationale**:
  - Works natively in mobile and desktop browsers via WebGL without plugins.
  - Supports **intelligent category-aware 3D templates** (`earphones_case`, `perfume_bottle`, `box_unboxing`, `generic_showcase`):
    - For `earphones_case` (e.g., the initial 6 iPhone AirPods): renders an interactive 3D charging case with an articulated lid and extractable left/right earbuds—customers can rotate/zoom, tap "Abrir Estuche / Sacar Audífonos", and inspect the product texture/image dynamically mapped onto the showcase/badge.
    - For `perfume_bottle`: interactive cap removal + glass/metallic reflections.
    - For `box_unboxing` / `generic_showcase`: interactive 3D box/card with product photo texture mapped cleanly and smooth orbit/zoom.
  - Includes graceful fallback if WebGL is unavailable on very old devices.
- **Alternatives considered**: Static 360-image carousels (doesn't allow real interactive opening/extracting of earphones or true 3D play).

## 3. Database, Storage & Atomic Stock Control
- **Decision**: Supabase (`https://palomsomjpeuhlxeliwr.supabase.co`) using PostgreSQL, Supabase Storage (`product-images` and `payment-vouchers` buckets), and PostgreSQL RPC functions (`create_order_atomic`, `cancel_order_restore_stock`).
- **Rationale**:
  - Strict relational schema (`products`, `suppliers`, `payment_methods`, `orders`, `order_items`, `store_settings`) with `NUMERIC(12,2)` for currency/profit precision, `INTEGER` with `CHECK (stock >= 0)` for inventory, and `TIMESTAMPTZ` for accurate daily & 3-day reporting in Venezuela time (`America/Caracas`, UTC-4).
  - Atomic stock decrement inside a PostgreSQL transaction (`SELECT ... FOR UPDATE`) prevents overselling when two customers buy the last AirPods simultaneously.
- **Alternatives considered**: Client-side Supabase queries (rejected because it exposes database structure and cannot safely enforce single-layer server encryption or `Diego_Admin` / `Admin_Sebastian` / `Admin_3` password checks).

## 4. Single-Layer Encryption Architecture
- **Decision**: Server-side AES-256-GCM authenticated encryption in `src/lib/crypto.ts` using `ENCRYPTION_KEY` from `.env`, with a deterministic versioned envelope prefix (`enc:v1:<iv>:<authTag>:<ciphertext>`).
- **Rationale**:
  - **Prevents double encryption**: `encryptField(value)` checks if `value` already starts with `enc:v1:` before encrypting; `decryptField(value)` cleanly returns plaintext if not prefixed, or decrypts once if prefixed.
  - Applied at the API/service boundary before writing sensitive fields (`customer_phone`, `delivery_gps`, `delivery_address`, `payment_methods.account_details`) to Supabase, and decrypted only for authorized Admin API responses.
  - Transport is encrypted via HTTPS/TLS on Vercel & Supabase.
- **Alternatives considered**: Database-level `pgcrypto` + app-level encryption (risks double encryption and complicates key rotation).

## 5. Multi-Admin Authentication & Real-Time Synchronous Collaboration
- **Decision**:
  - **Auth**: Server-side credential verification against `.env` variables `Diego_Admin` (operator `"Diego"`), `Admin_Sebastian` (operator `"Sebastian"`), and `Admin_3` (operator `"Operador 3"`). On valid login, `/api/admin/auth` issues an `HttpOnly`, `Secure`, `SameSite=Lax` HMAC-SHA256 signed session cookie containing the operator ID and expiry.
  - **Real-Time Sync**: Supabase Realtime (`postgres_changes` on `products`, `orders`, `payment_methods`, `suppliers`, `store_settings` + Supabase Realtime `Presence` & `Broadcast` channel `dropzenta-admin-sync`).
  - **Rationale**: When Diego, Sebastian, or Operator 3 are online together in `/admin`, any tab switch, selected order, or edit immediately broadcasts via Presence/Broadcast, while DB mutations trigger live state refresh across all connected admins in `< 1s` without page reload.

## 6. Testing Strategy (Mandatory 10+ Unit/Integration Tests)
- **Decision**: Vitest (`vitest`) with TypeScript support for fast unit and API route/service integration tests.
- **Coverage**: Minimum 10+ automated tests covering:
  1. Single-layer AES-256-GCM encryption & decryption round-trip.
  2. Double-encryption prevention guard (`enc:v1:` idempotency).
  3. Multi-admin credential verification (`Diego_Admin`, `Admin_Sebastian`, `Admin_3`) & invalid password rejection.
  4. Signed session cookie generation, verification, tampering rejection, and expiration.
  5. Product CRUD validation & 3D category mapping.
  6. Payment method masking/encryption & active-only public projection.
  7. Order creation atomic stock decrement & oversell rejection (`stock < qty`).
  8. Order cancellation stock restoration.
  9. Daily & trailing 3-day sales and profit calculation accuracy (`America/Caracas`).
  10. Voucher file validation (MIME type, max size) & Venezuelan GPS/phone validation.
