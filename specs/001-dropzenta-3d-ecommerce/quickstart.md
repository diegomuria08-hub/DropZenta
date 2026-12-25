# Quickstart & Validation Guide: DropZenta

**Feature**: `001-dropzenta-3d-ecommerce`

## 1. Environment Variables (`.env.local` / Vercel)
```env
NEXT_PUBLIC_SUPABASE_URL=https://palomsomjpeuhlxeliwr.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
ENCRYPTION_KEY=<32-byte-hex-or-base64-key>
SESSION_SECRET=<random-secret-for-admin-cookies>
Diego_Admin=<password-for-diego>
Admin_Sebastian=<password-for-sebastian>
Admin_3=<password-for-operator-3>
```

## 2. Database Setup
Apply `supabase/schema.sql` to `https://palomsomjpeuhlxeliwr.supabase.co` (creates all 6 tables, indexes, atomic stock RPCs, storage buckets, and seeds the initial 6 units of iPhone AirPods).

## 3. Automated Test Suite (10+ Unit & Integration Tests)
```bash
npm test
```
Expected: All 10+ tests in `tests/` pass (encryption/decryption, no-double-encryption guard, multi-admin auth, session token signing, stock atomicity, order cancellation stock restore, daily & 3-day profit calculation, input/voucher/GPS validation, CRUD service contracts).

## 4. Local Run & End-to-End Verification
```bash
npm run dev
```
1. **Storefront (`/`)**: Verify DropZenta logo top-left, obsidian/neon-green theme, scroll animations, 6 AirPods in stock, interactive 3D viewer (rotate/zoom/open case & extract earbuds), and 100% functional buttons.
2. **Checkout**: Select Pago Móvil/Binance, enter name/phone, capture GPS location, upload voucher, submit order -> verify stock drops from 6 to 5.
3. **Multi-Admin Sync (`/admin`)**: Sign in on two browsers with `Diego_Admin` and `Admin_Sebastian`, verify both see live presence, the new order, voucher preview, GPS link, daily/3-day profit totals, and instant real-time updates across both screens.
