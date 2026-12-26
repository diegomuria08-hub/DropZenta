"use client";

import React, { useState } from "react";
import { Box, ChevronLeft, ChevronRight, ShoppingBag, X } from "lucide-react";
import type { PublicProduct } from "@backend/types/database";

interface ProductGalleryModalProps {
  product: PublicProduct | null;
  onClose: () => void;
  onBuy: (product: PublicProduct) => void;
  onOpen3D?: (product: PublicProduct) => void;
}

export function ProductGalleryModal({
  product,
  onClose,
  onBuy,
  onOpen3D,
}: ProductGalleryModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (!product) return null;

  const images = [
    product.image_url || "/images/dropzenta-logo.jpg",
    ...(product.gallery_images ?? []).filter(
      (url) => url && url !== product.image_url
    ),
  ];

  const safeIndex = Math.min(activeIndex, images.length - 1);
  const currentImg = images[safeIndex];

  const handlePrev = () =>
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
  const handleNext = () =>
    setActiveIndex((prev) => (prev + 1) % images.length);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-2 sm:p-6 backdrop-blur-md">
      <div className="relative flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#1e2923] bg-[#0a0c0b] shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-[#1e2923] px-5 py-3.5">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white">
              {product.name}
            </h3>
            <p className="text-xs text-[#39ff14] font-semibold">
              Foto {safeIndex + 1} de {images.length} · ${Number(product.price_usd).toFixed(2)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar galería"
            className="rounded-full border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Main HD Image */}
        <div className="relative flex h-72 sm:h-[420px] w-full items-center justify-center bg-black">
          <img
            src={currentImg}
            alt={`${product.name} - foto ${safeIndex + 1}`}
            className="max-h-full max-w-full object-contain"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Foto anterior"
                className="absolute left-3 rounded-full border border-zinc-700 bg-black/75 p-2 text-white hover:border-[#39ff14] hover:text-[#39ff14]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Siguiente foto"
                className="absolute right-3 rounded-full border border-zinc-700 bg-black/75 p-2 text-white hover:border-[#39ff14] hover:text-[#39ff14]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {/* Thumbnails */}
        {images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto border-t border-[#1e2923] bg-black/60 px-4 py-3">
            {images.map((img, idx) => (
              <button
                key={`${img}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`h-14 w-14 flex-shrink-0 overflow-hidden rounded-xl border-2 transition ${
                  idx === safeIndex
                    ? "border-[#39ff14]"
                    : "border-zinc-800 opacity-60 hover:opacity-100"
                }`}
              >
                <img
                  src={img}
                  alt={`Miniatura ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        {/* Footer CTA */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1e2923] px-5 py-3.5">
          <span className="text-xs text-zinc-400">
            {product.stock > 0
              ? `${product.stock} unidades disponibles`
              : "Agotado"}
          </span>
          <div className="flex items-center gap-2">
            {onOpen3D && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpen3D(product);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-xs font-bold text-white transition hover:border-[#39ff14] hover:text-[#39ff14]"
              >
                <Box className="h-3.5 w-3.5" />
                Ver en 3D
              </button>
            )}
            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => {
                onClose();
                onBuy(product);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#39ff14] px-5 py-2.5 text-xs font-extrabold text-black transition hover:brightness-110 disabled:opacity-50"
            >
              <ShoppingBag className="h-4 w-4" />
              {product.stock > 0 ? "Comprar Ahora" : "Sin Stock"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
