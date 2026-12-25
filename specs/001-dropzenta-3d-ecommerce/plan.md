# Implementation Plan: DropZenta Interactive 3D E-Commerce & Admin Platform

**Branch**: `001-dropzenta-3d-ecommerce` | **Date**: 2026-12-25 | **Spec**: [spec.md](file:///C:/Users/Diego%20Muria/OneDrive/Codigos_Antigravity/DropZenta/specs/001-dropzenta-3d-ecommerce/spec.md)

**Input**: Feature specification from `/specs/001-dropzenta-3d-ecommerce/spec.md`

## Summary

Build **DropZenta**, a Vercel-compatible Next.js (App Router + React + TypeScript) full-stack e-commerce platform for Venezuela featuring:
1. A mobile-first, obsidian-black & neon-green **customer storefront** with the DropZenta logo in the top-left header, scroll-triggered animations, an interactive **Three.js / React Three Fiber 3D product viewer** (including interactive AirPods case opening & earbud extraction), and a complete local checkout (Pago Móvil, Binance, payment voucher upload, and GPS delivery coordinates).
2. A **unified, real-time synchronous Admin control room** (`/admin`) protected by server-side credentials (`Diego_Admin`, `Admin_Sebastian`, `Admin_3`), allowing all 3 operators to collaborate live via Supabase Realtime Presence & Broadcast while managing inventory (seeded with 6 iPhone AirPods), suppliers, payment methods, orders/vouchers/GPS, and daily + trailing 3-day sales/profit analytics.
3. **Supabase PostgreSQL + Storage** (`https://palomsomjpeuhlxeliwr.supabase.co`) with atomic stock RPCs and single-layer AES-256-GCM encryption (`enc:v1:`) preventing double encryption.

## Technical Context

**Language/Version**: TypeScript 5.x, Node.js 20.x, Next.js 15 (App Router), React 19
**Primary Dependencies**: `three`, `@react-three/fiber`, `@react-three/drei`, `framer-motion`, `lucide-react`, `@supabase/supabase-js`, `tailwindcss`
**Storage**: Supabase PostgreSQL + Supabase Storage (`product-images`, `payment-vouchers`)
**Testing**: Vitest (`vitest`) — minimum 10+ automated unit/integration tests covering encryption, auth, APIs, services, stock atomicity, and profit reporting
**Target Platform**: Web (Mobile-first responsive: iOS Safari, Android Chrome, Desktop) deployed on Vercel
**Project Type**: Full-stack Web Application (Next.js App Router frontend + API route handlers)
**Performance Goals**: 60fps 3D interaction on mobile/desktop, `< 1s` real-time multi-admin sync, `< 3 min` end-to-end checkout
**Constraints**: Single-layer encryption only (no double encryption), zero non-functional/mock buttons, secrets exclusively in `.env` / Vercel env vars, domestic Venezuela operations
**Scale/Scope**: Storefront + 3D Viewer + Checkout + Unified Real-Time Multi-Admin Dashboard (Inventory, Suppliers, Payment Methods, Orders/Vouchers/GPS, Daily & 3-Day Analytics)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Principle I (Mobile-First, Brand-Aligned & 100% Functional UI)**: PASS — Tailwind mobile-first layout, DropZenta logo top-left, obsidian/neon-green palette, every button wired to real state/API.
- **Principle II (Interactive 3D & Dynamic Storefront)**: PASS — R3F/Three.js category-aware 3D viewer (`earphones_case`, `perfume_bottle`, `box_unboxing`, `generic_showcase`) + Framer Motion scroll reveals + live Supabase catalog.
- **Principle III (Security-First & Single-Layer Encryption)**: PASS — `Diego_Admin`, `Admin_Sebastian`, `Admin_3` verified server-side; `enc:v1:` AES-256-GCM guard prevents double encryption.
- **Principle IV (Full-Stack CRUD & Relational Data)**: PASS — 6 normalized Supabase tables + atomic stock RPCs + complete CRUD APIs.
- **Principle V (Practical Venezuelan Commerce & Multi-Admin Sync)**: PASS — Unified `/admin` with Supabase Realtime Presence/Broadcast + Pago Móvil/Binance + GPS + daily/3-day profit.
- **Mandatory Test Gate**: PASS — 10+ Vitest unit & integration tests planned and required before delivery.

## Project Structure

### Documentation (this feature)

```text
specs/001-dropzenta-3d-ecommerce/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── api-contracts.md
└── tasks.md             # Phase 2 output (/speckit-tasks)
```

### Source Code (repository root)

```text
public/
└── images/
    └── dropzenta-logo.jpg
supabase/
└── schema.sql
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                  # Storefront (Hero, 3D Catalog, Checkout, Contact)
│   ├── admin/
│   │   └── page.tsx              # Unified Real-Time Multi-Admin Panel
│   └── api/
│       ├── storefront/route.ts
│       ├── orders/route.ts
│       ├── upload/voucher/route.ts
│       └── admin/
│           ├── auth/route.ts
│           ├── dashboard/route.ts
│           ├── products/route.ts
│           ├── products/[id]/route.ts
│           ├── suppliers/route.ts
│           ├── suppliers/[id]/route.ts
│           ├── payment-methods/route.ts
│           ├── payment-methods/[id]/route.ts
│           ├── orders/[id]/route.ts
│           ├── settings/route.ts
│           └── upload/product/route.ts
├── components/
│   ├── storefront/               # Header, Hero3D, ProductCard, Product3DModal, CheckoutModal, Footer
│   └── admin/                    # AdminLogin, AdminWorkspace, LivePresenceBar, InventoryTab, OrdersTab, PaymentsTab, SuppliersTab, AnalyticsCards
├── lib/
│   ├── crypto.ts                 # Single-layer AES-256-GCM (enc:v1:)
│   ├── auth.ts                   # Multi-admin env verification & signed cookie
│   ├── supabase-server.ts        # Server-side Supabase client
│   ├── supabase-client.ts        # Browser Supabase client (Realtime only)
│   ├── analytics.ts              # Daily & trailing 3-day sales/profit calculator
│   └── validation.ts             # Input, phone, GPS & file validation
└── types/
    └── database.ts               # Shared TypeScript interfaces
tests/
└── dropzenta.test.ts             # 10+ unit & API/service integration tests
```

**Structure Decision**: Next.js App Router monolith at repository root for seamless Vercel deployment, shared TypeScript types between UI and API routes, and zero-config testing with Vitest.

## Complexity Tracking

No constitution violations; no extra complexity justifications required.
