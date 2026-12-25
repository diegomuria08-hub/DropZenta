<!--
Sync Impact Report
- Version change: 1.1.0 -> 1.2.0
- Added gates:
  - Database Sync Gate: Agent MUST apply schema/database migrations directly in Supabase whenever data structures change.
  - GitHub & Vercel Deployment Gate: Always keep files saved, tests passing, and changes cleanly committed when pushing to GitHub for Vercel.
-->
# DropZenta Constitution

## Core Principles

### I. Mobile-First, Brand-Aligned & 100% Functional UI (NON-NEGOTIABLE)
Every user-facing and admin interface MUST be designed mobile-first and remain fully responsive
across smartphones, tablets, and desktop viewports with smooth touch and scroll behavior.
The visual identity MUST align with the official DropZenta brand palette (deep obsidian black,
electric neon green accents, and crisp white/silver contrast), and the DropZenta logo MUST
appear in the top-left header of the customer storefront. Every button, navigation link, form,
and control MUST be 100% functional and wired to real application state and backend endpoints;
placeholder, decorative-only, or non-functional buttons are strictly prohibited.

### II. Interactive 3D Product Experience & Dynamic Storefront
The customer storefront MUST deliver a dynamic, engaging experience featuring scroll-triggered
reveal animations and interactive 3D product inspection (rotation, zoom, and category-aware
interactive states such as unboxing or extracting items like earphones from their case).
All catalog items, prices, stock counts, contact details, and product imagery managed in the
Admin panel MUST propagate dynamically to the customer storefront without requiring code
deployments.

### III. Security-First Architecture & Single-Layer Encryption
The Admin panel MUST be protected by server-side authentication verified against the
operator credentials in environment variables (`Diego_Admin`, `Admin_Sebastian`, and
`Admin_3`). Sensitive operational, customer, and payment data MUST be protected in transit
over HTTPS/TLS and encrypted at the application/storage boundary using authenticated
encryption, strictly enforcing a single-encryption policy so payloads and database fields are
never double-encrypted. All secrets (`Diego_Admin`, `Admin_Sebastian`, `Admin_3`, Supabase
credentials, and encryption keys) MUST reside exclusively in `.env` (excluded from version
control) and server-side deployment environment variables, never exposed in client-side bundles.

### IV. Full-Stack CRUD Integrity & Relational Data Discipline
The application MUST be architected as a Vercel-compatible Next.js (React + App Router)
full-stack system backed by Supabase (PostgreSQL and Storage). Database schemas MUST use
strict, appropriate column types, primary/foreign keys, and constraints. All API endpoints MUST
implement complete, validated CRUD operations for products, stock, suppliers, payment methods,
orders, and payment vouchers, guaranteeing atomic stock consistency and clean error handling.

### V. Practical Venezuelan Commerce & Operational Clarity
While the storefront prioritizes visual impact, the Admin panel MUST prioritize speed and
operational clarity for a growing Venezuelan domestic business operated by up to three
administrators simultaneously. All admins MUST share a single unified, real-time synchronous
Admin workspace where data mutations, new orders, and active operator focus/presence sync
live across connected sessions. It MUST support real-time inventory tracking, supplier
management, configurable local payment methods (such as Pago Móvil and Binance) reflected
dynamically at checkout, daily and trailing 3-day sales and profit reporting, and complete
order fulfillment tracking (customer full name, phone number, payment voucher, and GPS
delivery location).

## Technical Stack & Environment Constraints

- **Frontend & UI**: React with Next.js (App Router), responsive mobile-first styling, scroll
  animations, and WebGL/Three.js (React Three Fiber) for interactive 3D product models.
- **Backend & Hosting**: Next.js API Routes / Server Actions deployed on Vercel serverless
  infrastructure.
- **Database & Storage**: Supabase (PostgreSQL for relational data; Supabase Storage for product
  images and customer payment vouchers).
- **Geolocation**: GPS / Geolocation API integration to capture and persist customer delivery
  coordinates and address details within Venezuela.
- **Environment Variables**: `Diego_Admin`, `Admin_Sebastian`, `Admin_3` (operator
  admin credentials), Supabase URL (`https://palomsomjpeuhlxeliwr.supabase.co`) and keys,
  and server-side encryption key MUST be configured in `.env` locally and in Vercel project
  settings.

## Development Workflow & Quality Gates

- **Spec-Driven Execution**: Features MUST progress through `/speckit-specify`,
  `/speckit-plan`, `/speckit-tasks`, and `/speckit-implement` before code is written.
- **Zero-Dead-Control Gate**: No feature or PR passes review if any visible button or action
  lacks real end-to-end functionality.
- **Security & Schema Gate**: Admin routes and mutating API endpoints MUST verify
  operator session authorization (`Diego_Admin`, `Admin_Sebastian`, or `Admin_3`), validate
  inputs, enforce single-layer encryption, and match typed Supabase schemas.
- **Mandatory Test Gate (NON-NEGOTIABLE)**: At least 10 automated unit/integration tests
  covering API routes, services, single-layer encryption/decryption, multi-admin auth,
  stock atomicity, and profit calculations MUST pass before any implementation is delivered.
- **Database Sync Gate (NON-NEGOTIABLE)**: Whenever data models or columns change,
  the Supabase database MUST be updated directly via migration/MCP alongside
  `supabase/schema.sql` so production DB and code never drift out of sync.
- **GitHub & Vercel Sync Gate (NON-NEGOTIABLE)**: Before pushing or deploying, all
  changes MUST be saved, verified with `npm test` and `npm run build`, and cleanly
  committed so Vercel deploys without errors.
- **Responsive Verification Gate**: Every page and 3D viewport MUST be verified on mobile,
  tablet, and desktop breakpoints.

## Governance

This Constitution supersedes all other project practices and ad-hoc decisions. Any amendment to
these principles or technical constraints requires updating this document with a semantic
version increment:
- **MAJOR**: Removal or incompatible redefinition of a core principle or stack constraint.
- **MINOR**: Addition of a new principle/section or material expansion of existing guidance.
- **PATCH**: Clarifications, wording improvements, or non-semantic refinements.

All specifications, implementation plans, tasks, and code reviews MUST verify compliance with
this Constitution before work is considered complete.

**Version**: 1.2.0 | **Ratified**: 2026-12-25 | **Last Amended**: 2026-12-25
