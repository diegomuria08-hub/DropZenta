"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Box,
  Images,
  MessageCircle,
  Package,
  X,
} from "lucide-react";
import { Product3DViewer } from "@frontend/components/storefront/Product3DViewer";
import { CheckoutModal } from "@frontend/components/storefront/CheckoutModal";
import { ProductGalleryModal } from "@frontend/components/storefront/ProductGalleryModal";
import type {
  PaymentMethod,
  PublicProduct,
  StoreSettings,
} from "@backend/types/database";

export default function StorefrontPage() {
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewer3DProduct, setViewer3DProduct] =
    useState<PublicProduct | null>(null);
  const [checkoutProduct, setCheckoutProduct] =
    useState<PublicProduct | null>(null);
  const [galleryProduct, setGalleryProduct] =
    useState<PublicProduct | null>(null);

  const loadStorefront = useCallback(async () => {
    try {
      const res = await fetch("/api/storefront", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setProducts(data.products ?? []);
      setPaymentMethods(data.paymentMethods ?? []);
      setSettings(data.settings ?? null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStorefront();
  }, [loadStorefront]);

  const rawPhone = settings?.contact_phone ?? "+58 04243580005";
  const phoneDigits = rawPhone.replace(/[^0-9]/g, "").replace(/^580/, "58");
  const whatsappUrl = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(
    "Hola DropZenta, quiero notificar mi pago / consultar el estado de mi pedido."
  )}`;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header con Logo Arriba a la Izquierda */}
      <header className="sticky top-0 z-40 border-b border-[#1e2923] bg-black/85 backdrop-blur-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <a href="#top" className="flex items-center gap-3 group">
            <img
              src="/images/dropzenta-logo.jpg"
              alt="DropZenta Logo"
              className="h-11 w-11 rounded-xl border border-[#39ff14]/40 object-cover transition group-hover:scale-105"
            />
            <div>
              <span className="block text-lg font-extrabold tracking-tight text-white">
                Drop<span className="text-[#39ff14]">Zenta</span>
              </span>
              <span className="block text-[10px] tracking-[0.22em] text-zinc-400 uppercase">
                Compra · Disfruta · Repite
              </span>
            </div>
          </a>

          <div className="flex items-center gap-2">
            <a
              href="#catalogo"
              className="hidden sm:inline-flex items-center rounded-xl px-3 py-2 text-xs font-semibold text-zinc-300 hover:text-[#39ff14] transition"
            >
              Catálogo
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#39ff14]/40 bg-[#39ff14]/10 px-3 py-2 text-xs font-semibold text-[#39ff14] hover:bg-[#39ff14]/20"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
          </div>
        </div>
      </header>

      {/* Catálogo Directo (3D solo dentro de cada producto al pulsar "Ver en 3D") */}
      <main id="top" className="flex-1">
        <section
          id="catalogo"
          className="mx-auto max-w-6xl px-4 py-8 sm:py-12"
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-2"
          >
            <div>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
                Catálogo <span className="text-[#39ff14] dz-neon-text">DropZenta</span>
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                Toca la portada de cualquier producto para ver más fotos reales o pulsa &quot;Ver en 3D&quot;.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#39ff14]">
              {products.length} {products.length === 1 ? "producto disponible" : "productos disponibles"}
            </span>
          </motion.div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-96 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-10 text-center">
              <Package className="mx-auto h-10 w-10 text-zinc-500 mb-3" />
              <p className="text-sm text-zinc-300">
                No hay productos disponibles en este momento.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product, idx) => (
                <motion.article
                  key={product.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: idx * 0.06 }}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#1e2923] bg-[#0c0f0d] transition hover:border-[#39ff14]/60"
                >
                  <button
                    type="button"
                    onClick={() => setGalleryProduct(product)}
                    className="group relative h-64 w-full bg-black overflow-hidden text-left focus:outline-none"
                  >
                    <img
                      src={product.image_url || "/images/dropzenta-logo.jpg"}
                      alt={product.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span
                      className={`absolute top-3 right-3 rounded-full px-3 py-1 text-xs font-bold ${
                        product.stock > 0
                          ? "bg-[#39ff14] text-black"
                          : "bg-red-500/90 text-white"
                      }`}
                    >
                      {product.stock > 0 ? `${product.stock} disponibles` : "Agotado"}
                    </span>
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/75 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm group-hover:border-[#39ff14] group-hover:text-[#39ff14]">
                      <Images className="h-3.5 w-3.5" />
                      Ver Fotos ({1 + (product.gallery_images?.length ?? 0)})
                    </span>
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                    <div className="space-y-1.5">
                      <h2 className="text-lg font-bold text-white">{product.name}</h2>
                      <p className="text-xs text-zinc-400 line-clamp-2">
                        {product.description}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-baseline justify-between">
                        <span className="text-2xl font-black text-[#39ff14]">
                          ${Number(product.price_usd).toFixed(2)}
                        </span>
                        <span className="text-[11px] text-zinc-500 uppercase">
                          Envío Nacional
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setViewer3DProduct(product)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 text-xs font-bold text-white transition hover:border-[#39ff14] hover:text-[#39ff14]"
                        >
                          <Box className="h-3.5 w-3.5" />
                          Ver en 3D
                        </button>
                        <button
                          type="button"
                          disabled={product.stock <= 0}
                          onClick={() => setCheckoutProduct(product)}
                          className="rounded-xl bg-[#39ff14] py-2.5 text-xs font-extrabold text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
                        >
                          {product.stock > 0 ? "Comprar" : "Sin Stock"}
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Footer / Contacto */}
      <footer
        id="contacto"
        className="border-t border-[#1e2923] bg-black/90 py-8 px-4"
      >
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
          <div className="flex items-center gap-3">
            <img
              src="/images/dropzenta-logo.jpg"
              alt="DropZenta"
              className="h-9 w-9 rounded-lg object-cover"
            />
            <div>
              <p className="font-bold text-white">
                {settings?.store_name ?? "DropZenta"} · Venezuela
              </p>
              <p>
                Tel: {settings?.contact_phone ?? "+58 04243580005"} ·{" "}
                {settings?.instagram_handle ?? "@dropzenta"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-[#39ff14]/40 bg-[#39ff14]/10 px-3 py-2 font-semibold text-[#39ff14] hover:bg-[#39ff14]/20"
            >
              WhatsApp Directo
            </a>
          </div>
        </div>
      </footer>

      {/* Modal 3D (se abre solo al pulsar "Ver en 3D" dentro de un producto) */}
      {viewer3DProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-2 sm:p-6 backdrop-blur-md">
          <div className="relative max-h-[94dvh] w-full max-w-2xl overflow-y-auto space-y-3 rounded-3xl border border-[#1e2923] bg-[#0a0c0b] p-4 sm:p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white">
                  Vista 3D · {viewer3DProduct.name}
                </h3>
                <p className="text-xs text-[#39ff14] font-semibold">
                  ${Number(viewer3DProduct.price_usd).toFixed(2)} · {viewer3DProduct.stock} disponibles
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewer3DProduct(null)}
                aria-label="Cerrar vista 3D"
                className="rounded-full border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <Product3DViewer
              category={viewer3DProduct.category_3d}
              productName={viewer3DProduct.name}
              modelUrl={viewer3DProduct.model_3d_url ?? null}
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setViewer3DProduct(null)}
                className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-xs font-bold text-zinc-300 hover:text-white"
              >
                Cerrar
              </button>
              <button
                type="button"
                disabled={viewer3DProduct.stock <= 0}
                onClick={() => {
                  const target = viewer3DProduct;
                  setViewer3DProduct(null);
                  setCheckoutProduct(target);
                }}
                className="rounded-xl bg-[#39ff14] px-5 py-2.5 text-xs font-extrabold text-black hover:brightness-110 disabled:opacity-50"
              >
                Comprar Ahora
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gallery Modal */}
      {galleryProduct && (
        <ProductGalleryModal
          product={galleryProduct}
          onClose={() => setGalleryProduct(null)}
          onBuy={(p) => setCheckoutProduct(p)}
          onOpen3D={(p) => setViewer3DProduct(p)}
        />
      )}

      {/* Checkout Modal */}
      {checkoutProduct && (
        <CheckoutModal
          product={checkoutProduct}
          paymentMethods={paymentMethods}
          contactPhone={rawPhone}
          onClose={() => setCheckoutProduct(null)}
          onOrderSuccess={loadStorefront}
        />
      )}
    </div>
  );
}
