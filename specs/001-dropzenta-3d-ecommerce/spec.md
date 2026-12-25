# Feature Specification: DropZenta Interactive 3D E-Commerce & Admin Platform

**Feature Branch**: `001-dropzenta-3d-ecommerce`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User description: "Interactive 3D e-commerce storefront and practical admin operations platform for DropZenta in Venezuela, starting with 6 iPhone AirPods, featuring scroll animations, interactive 3D product inspection/unboxing, local payment methods (Pago Móvil, Binance), voucher upload, GPS delivery location, password-protected admin dashboard (inventory, suppliers, daily & 3-day profit reports, order fulfillment), and single-layer encrypted persistence."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse Dynamic Catalog & Inspect Products in Interactive 3D (Priority: P1)

A customer visits the DropZenta storefront on their smartphone, tablet, or desktop. They see the DropZenta logo in the top-left corner, the brand's obsidian-black and electric neon-green visual identity, and smooth scroll-triggered animations as they explore available products (starting with 6 iPhone AirPods). On any product card or detail view, the customer can interactively rotate, zoom, and manipulate a 3D representation of the product—including category-aware interactions such as opening an earphone case to take out and inspect the earbuds, or inspecting a perfume bottle—alongside real-time price, available stock count, and store contact options.

**Why this priority**: The interactive 3D storefront is DropZenta's core differentiator and primary customer acquisition channel; without a live, trustworthy, mobile-first catalog, no sales can occur.

**Independent Test**: Can be fully tested by opening the storefront on mobile and desktop viewports, scrolling through the catalog, interacting with the 3D viewer (rotating, zooming, and triggering the open/extract interaction on an AirPods product), and verifying every visible button performs a real action.

**Acceptance Scenarios**:

1. **Given** the store has active products with stock greater than zero, **When** a customer opens the storefront on a mobile or desktop device, **Then** they see the DropZenta logo in the top-left header, scroll-triggered reveal animations, and each product's photo, price, available stock quantity, and store contact information.
2. **Given** a customer selects a product with interactive 3D inspection (such as iPhone AirPods), **When** they drag, pinch/zoom, or trigger the interactive unboxing/extraction control, **Then** the 3D product responds smoothly in real time, allowing the customer to open the case/packaging and inspect the item from all angles.
3. **Given** any button or navigation control is visible on the storefront, **When** a customer taps or clicks it, **Then** it executes a real, working action (scrolling to catalog, opening 3D view, initiating checkout, or contacting the store) with zero dead or non-functional controls.

---

### User Story 2 - Complete Venezuelan Checkout with Payment Voucher & GPS Location (Priority: P1)

A customer decides to buy a product (e.g., iPhone AirPods) directly on the storefront. At checkout, they see the active payment methods configured by the store owner (such as Pago Móvil or Binance) with the exact payment details needed to transfer. The customer enters their first name, last name, and mobile phone number, captures or confirms their GPS delivery location within Venezuela, uploads their payment voucher/receipt image, and submits the order. Available stock is updated accordingly and the customer receives immediate order confirmation.

**Why this priority**: Completing purchases end-to-end with local Venezuelan payment methods, voucher verification, and GPS delivery coordinates is essential to generate revenue from day one.

**Independent Test**: Can be fully tested by selecting an in-stock product, choosing an active payment method (e.g., Pago Móvil), filling in customer details, capturing a GPS location, attaching a voucher image, submitting the order, and verifying the order is recorded and stock decreases.

**Acceptance Scenarios**:

1. **Given** a customer initiates checkout for an in-stock product, **When** the checkout view opens, **Then** it displays all currently active payment methods and their exact account/transfer details as configured by the administrator.
2. **Given** a customer is filling out the checkout form, **When** they tap the location button and grant location permission, **Then** their GPS coordinates (and readable delivery location reference) are captured and attached to the order; if permission is denied, they can enter a delivery reference manually.
3. **Given** a customer enters their first name, last name, phone number, selects a payment method, attaches a payment voucher, and confirms the order, **When** they submit, **Then** the order is saved securely, the product's available stock decreases by the ordered quantity, and a clear confirmation summary is shown.
4. **Given** a product has zero available stock, **When** a customer views it, **Then** the purchase action is clearly disabled/marked as sold out so overselling cannot occur.

---

### User Story 3 - Multi-Admin Authentication & Inventory / Storefront Configuration (Priority: P2)

One of up to three authorized store operators (e.g., Diego via `Diego_Admin`, Sebastian via `Admin_Sebastian`, or the third operator via `Admin_3`) navigates to the Admin panel and signs in using their personal protected admin password credential. Once authenticated, all admins share the exact same unified Admin workspace (no siloed per-user views) and can create, edit, and delete products (uploading product photos, setting price, cost, stock quantity, and 3D interaction category), manage suppliers, configure store contact details, and add, edit, or toggle active payment methods (such as Pago Móvil and Binance). Any change saved in Admin immediately reflects on the customer storefront.

**Why this priority**: The three business operators need shared, self-service control over inventory, prices, suppliers, and payment accounts without touching code.

**Independent Test**: Can be fully tested by attempting to access Admin without credentials (blocked), signing in with `Diego_Admin`, `Admin_Sebastian`, and the third admin credential, adding/updating a product and a payment method, and verifying both appear immediately on the customer storefront.

**Acceptance Scenarios**:

1. **Given** an unauthenticated visitor attempts to access the Admin panel or perform admin operations, **When** they do not provide a valid admin credential (`Diego_Admin`, `Admin_Sebastian`, or `Admin_3`), **Then** access is denied and no admin data is exposed.
2. **Given** any authorized admin is authenticated in the Admin panel, **When** they create or update a product with a photo, price, cost, stock count, and category, **Then** the product immediately appears in the customer storefront with its updated details and interactive 3D mode.
3. **Given** an admin adds or toggles a payment method (e.g., Pago Móvil or Binance) or updates store contact details, **When** a customer opens the storefront or checkout, **Then** only the active payment methods and updated contact details are displayed.

---

### User Story 4 - Order Fulfillment, Voucher Review & Daily / 3-Day Profit Analytics (Priority: P2)

In the Admin panel, the store owner reviews incoming customer orders, inspects each customer's full name, phone number, uploaded payment voucher, and GPS delivery location (with a direct way to open/navigate to the coordinates), and updates order fulfillment status (e.g., pending verification, confirmed/paid, dispatched, delivered, or cancelled). The owner also views a practical financial summary showing daily sales and profit as well as trailing 3-day sales and profit.

**Why this priority**: Tracking who paid, verifying vouchers, knowing where to deliver, and monitoring daily and 3-day profits are critical for running a disciplined small business.

**Independent Test**: Can be fully tested by placing test orders across different dates, opening the Admin orders and analytics views, verifying the voucher and GPS location are viewable, updating an order status, and confirming daily and 3-day revenue/profit totals match the recorded orders and product costs.

**Acceptance Scenarios**:

1. **Given** a customer has submitted an order with a payment voucher and GPS coordinates, **When** the owner opens the order in the Admin panel, **Then** they see the customer's full name, phone number, ordered items, payment method, uploaded voucher image, and GPS delivery location.
2. **Given** the owner reviews an order, **When** they update its status (e.g., from pending to confirmed or dispatched, or cancel to restore stock), **Then** the new status is persisted and reflected in reporting.
3. **Given** confirmed orders exist within today and the last 3 days, **When** the owner views the Admin analytics dashboard, **Then** they see accurate totals for today's sales and profit and the last 3 days' sales and profit, alongside current stock levels and supplier records.

---

### User Story 5 - Real-Time Synchronous Multi-Admin Collaboration (Priority: P2)

While two or three admins (e.g., Diego and Sebastian) are logged into the unified Admin panel simultaneously from different devices, every operational action is synchronized in real time like a shared live control room. When one admin switches tabs, opens an order or voucher, edits stock, changes an order status, or updates a payment method, all other connected admins immediately see those live updates, active focus/presence indicators, and data changes on their screens without refreshing.

**Why this priority**: Because 3 operators run DropZenta together, real-time synchronization prevents duplicate order processing, conflicting stock edits, and miscommunication during active sales.

**Independent Test**: Can be fully tested by opening two browser sessions logged in as `Diego_Admin` and `Admin_Sebastian`, performing actions in one session (viewing an order, updating stock, changing order status), and verifying the second session reflects both the live presence/focus and the updated data automatically in real time.

**Acceptance Scenarios**:

1. **Given** Diego (`Diego_Admin`) and Sebastian (`Admin_Sebastian`) are both signed into the Admin panel, **When** Diego views or updates an order, product, or payment method, **Then** Sebastian's screen updates automatically in real time showing the exact current state and who is active.
2. **Given** multiple admins are online simultaneously, **When** a new customer order arrives on the storefront, **Then** all connected admin panels receive and display the new order and updated stock count immediately without manual reload.

### Edge Cases

- What happens when two customers attempt to purchase the last remaining unit of a product at the same time? The system MUST validate stock atomically so only one order succeeds and the second customer receives a clear out-of-stock message.
- What happens when a customer denies browser GPS permission or is in an area with weak GPS signal? The checkout form MUST allow entering a manual delivery address/reference within Venezuela while still clearly indicating GPS capture status.
- What happens when a customer uploads an invalid file type or oversized file as a payment voucher? The system MUST reject unsupported formats or oversized files with a clear, user-friendly message before submission.
- What happens when an order is cancelled by the admin after stock was reserved? The system MUST restore the reserved quantity back to the product's available stock.
- What happens when sensitive customer or payment data is stored or transmitted? Data MUST be encrypted using a single authenticated encryption layer—never double-encrypted—so authorized admin views decrypt cleanly without corruption.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The storefront MUST display the DropZenta logo in the top-left header and apply the brand's obsidian-black, neon-green, and white/silver color scheme consistently across all views.
- **FR-002**: The storefront MUST be mobile-first and fully responsive across smartphone, tablet, and desktop screen sizes, featuring scroll-triggered reveal animations.
- **FR-003**: Every visible button, link, and interactive control in both the storefront and Admin panel MUST perform a real, working action; non-functional placeholder controls are prohibited.
- **FR-004**: The storefront MUST dynamically display all active products from the catalog, including photo, title, description, price, available stock quantity, and store contact information.
- **FR-005**: The storefront MUST provide an interactive 3D product viewer allowing customers to rotate, zoom, and trigger category-appropriate product interactions (e.g., opening an earphone case and extracting earbuds, or inspecting packaged items like perfumes).
- **FR-006**: The system MUST support full CRUD management in the Admin panel for products (including photo upload, price, unit cost, stock quantity, and 3D interaction category), suppliers, payment methods (Pago Móvil, Binance, etc.), and store contact details.
- **FR-007**: The checkout flow MUST display all active admin-configured payment methods with their exact payment instructions, and require customer first name, last name, mobile phone number, payment method selection, payment voucher image upload, and delivery location (GPS coordinates with manual fallback).
- **FR-008**: The system MUST enforce atomic stock validation on order submission so orders cannot exceed available inventory, and MUST restore stock if an order is cancelled.
- **FR-009**: The Admin panel MUST be protected by server-side password verification supporting the three operator credentials in environment configuration (`Diego_Admin`, `Admin_Sebastian`, and a third operator credential `Admin_3`), identifying the active operator while granting all three unified access to the same shared Admin panel.
- **FR-010**: The Admin panel MUST display all orders with customer details, payment voucher preview, GPS delivery coordinates/map link, and status management, plus real-time stock alerts, supplier records, and daily and trailing 3-day sales and profit summaries.
- **FR-011**: All sensitive customer, payment, and operational data MUST be protected in transit and persisted with single-layer encryption, strictly preventing double encryption.
- **FR-012**: The system MUST support domestic Venezuelan commerce workflows (local payment methods, Venezuelan phone numbers, and local delivery coordinates) and launch seeded with the initial inventory of 6 iPhone AirPods units.
- **FR-013**: The Admin panel MUST operate synchronously in real time across all connected admin sessions: live data mutations (new orders, stock changes, order status updates, payment method edits, supplier updates) and live operator presence/focus (which section or record each online admin is viewing or editing) MUST broadcast and render automatically on all other connected admin screens without requiring a page refresh.

### Key Entities *(include if feature involves data)*

- **Product**: Represents a sellable item in the catalog; attributes include name, description, category / 3D interaction type, selling price, unit cost, available stock quantity, primary image, active status, and supplier reference.
- **Supplier**: Represents a product vendor/source; attributes include supplier name, contact info, notes, and associated products.
- **PaymentMethod**: Represents an admin-configured payment option (e.g., Pago Móvil, Binance); attributes include method name, type, account/payment details (encrypted at rest), instructions, and active toggle.
- **Order**: Represents a customer purchase; attributes include order number, customer first name, last name, phone number (encrypted), delivery GPS latitude/longitude and address notes (encrypted), selected payment method, voucher image reference, total amount, total cost/profit snapshot, fulfillment status, and timestamps.
- **OrderItem**: Represents a line item within an order linking Order and Product with quantity, unit price, and unit cost at time of purchase.
- **StoreSettings**: Represents global store configuration such as store contact phone/WhatsApp and business details.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Customers on mobile and desktop can browse the catalog, interact with a product's 3D view (rotate, zoom, and open/extract), and complete a full checkout submission in under 3 minutes.
- **SC-002**: 100% of visible buttons and interactive controls across both the storefront and Admin panel execute a verified, working behavior with zero dead links or mock-only actions.
- **SC-003**: Products, stock updates, and payment methods created or modified in the Admin panel appear on the customer storefront within 5 seconds of saving.
- **SC-004**: Unauthenticated requests to Admin views or protected management actions are blocked 100% of the time.
- **SC-005**: Concurrent or repeated order attempts never reduce product stock below zero, and daily / 3-day profit calculations match confirmed order totals minus unit costs with 100% accuracy.
- **SC-006**: When multiple admins are connected simultaneously, any action or data change performed by one admin appears on all other connected admin screens in under 1 second without manual refresh.

## Assumptions

- The store operates exclusively within Venezuela, using USD-referenced pricing and/or local Venezuelan payment methods (Pago Móvil, Binance) configured by the administrator.
- Product photos and customer payment vouchers are uploaded as standard web image formats (e.g., JPG, PNG, WebP) with reasonable size limits (e.g., up to 5 MB per image).
- The administrator supplies the database URL (`https://palomsomjpeuhlxeliwr.supabase.co`), corresponding database credentials, encryption key, and `Diego_Admin` password in environment configuration prior to deployment.
- Interactive 3D product inspection works smoothly on modern mobile and desktop browsers without requiring native app installation, using intelligent category templates (e.g., earphones-in-case, bottle/perfume, generic box/device) paired with the product's uploaded image/branding.
