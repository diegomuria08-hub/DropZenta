<div align="center">
  <img src="public/images/dropzenta-logo.jpg" alt="DropZenta Logo" width="160" style="border-radius: 20px;" />
  <h1>DropZenta</h1>
  <p><strong>COMPRA · DISFRUTA · REPITE</strong></p>
  <p>Tienda online interactiva 3D diseñada para el comercio moderno en Venezuela.</p>
</div>

---

## Sobre DropZenta

**DropZenta** es un emprendimiento venezolano de comercio electrónico enfocado en ofrecer tecnología y accesorios seleccionados con una experiencia de compra rápida, transparente y confiable.

A través de nuestra plataforma web mobile-first, los clientes pueden:
- Explorar el **catálogo dinámico en tiempo real** con fotos reales y stock actualizado al instante.
- Abrir la **galería HD** de cada producto tocando su portada.
- Interactuar con **modelos 3D por categoría** (audífonos en estuche, fundas MagSafe, frascos de perfume, cajas unboxing o modelos `.glb` personalizados).
- Pagar directamente con métodos locales de Venezuela (**Pago Móvil, Binance Pay, Zelle, etc.**).
- Subir su **comprobante/voucher de pago** y compartir su **ubicación GPS** (o dirección de referencia) para coordinar entregas ágiles.
- Notificar su compra y recibir actualizaciones por fase de pedido vía **WhatsApp**.

---

## Arquitectura & Tecnologías

| Capa | Tecnología |
|------|------------|
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v3 |
| **3D & Animaciones** | Three.js, React Three Fiber, `@react-three/drei`, Framer Motion |
| **Backend & APIs** | Next.js Serverless Route Handlers (compatible con Vercel) |
| **Base de Datos & Storage** | Supabase (PostgreSQL, Storage, Realtime & RPCs atómicos) |
| **Seguridad** | Encriptación AES-256-GCM de una sola capa (`enc:v1:`), cookies `HttpOnly` firmadas (HMAC-SHA256) |
| **Pruebas** | Vitest (13 pruebas unitarias y de integración) |

---

## Características Principales

### Tienda del Cliente (`/`)
- **Identidad visual DropZenta**: negro obsidiana, verde neón y alto contraste, 100% responsive (móvil, tablet y escritorio).
- **Galería de fotos reales**: al tocar la portada de cualquier producto se abre un visor HD con navegación por flechas y miniaturas.
- **Visor 3D inteligente**: se abre bajo demanda desde cada producto (`Ver en 3D`), detectando la categoría automáticamente e incluyendo soporte para modelos `.glb`.
- **Checkout venezolano completo**: datos de pago dinámicos, captura GPS, carga de voucher con validación de formato/tamaño y notificación instantánea por WhatsApp.

### Gestión Operativa en Tiempo Real
- **Sincronización multi-operador** vía Supabase Realtime (presencia en vivo y actualización instantánea de datos).
- **Control de stock por producto** con alertas de stock bajo configurables por artículo y vista ampliada con buscador/filtros.
- **Analítica financiera**: ventas y ganancias del día y de los últimos 3 días (zona horaria `America/Caracas`).
- **Gestión de pedidos y notificaciones**: estados en español (`Pendiente`, `Confirmado`, `Despachado`, `Entregado`, `Cancelado`) con mensaje personalizado de WhatsApp por fase, limpieza manual y auto-borrado configurable por días.
- **Control atómico de inventario**: transacciones `FOR UPDATE` en PostgreSQL para evitar sobreventa y restauración automática de stock al cancelar pedidos.

---

## Configuración Local

1. **Clonar e instalar dependencias**
   ```bash
   git clone https://github.com/diegomuria08-hub/DropZenta.git
   cd DropZenta
   npm install
   ```

2. **Variables de entorno**
   Copia `.env.example` a `.env` y completa tus credenciales (nunca subas `.env` al repositorio):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   ENCRYPTION_KEY=
   SESSION_SECRET=
   Diego_Admin=
   Admin_Sebastian=
   Admin_3=
   ```

3. **Base de datos**
   Ejecuta `supabase/schema.sql` en el SQL Editor de tu proyecto Supabase.

4. **Ejecutar pruebas y servidor**
   ```bash
   npm test
   npm run dev
   ```

---

## Despliegue

El proyecto está preparado para desplegarse en **Vercel** configurando las mismas variables de entorno de `.env.example` en **Project Settings → Environment Variables**.

---

<p align="center"><sub>© 2026 DropZenta · Compra · Disfruta · Repite</sub></p>
