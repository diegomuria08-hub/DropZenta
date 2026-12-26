"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Package,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import {
  computeSimpleFinance,
  type FinancePeriod,
} from "@backend/lib/finance";
import type { Order, Product, StoreSettings } from "@backend/types/database";

interface FinanceTabProps {
  orders: Order[];
  products: Product[];
  settings: StoreSettings | null;
  onSaved: (summary: string) => Promise<void>;
}

export function FinanceTab({
  orders,
  products,
  settings,
  onSaved,
}: FinanceTabProps) {
  const [period, setPeriod] = useState<FinancePeriod>("all");
  // Instant optimistic map of restock quantities (0ms UI response)
  const [localQty, setLocalQty] = useState<Record<string, string>>({});
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  // Sync local map only when products change from server (never overriding active typing)
  useEffect(() => {
    setLocalQty((prev) => {
      const next = { ...prev };
      for (const p of products) {
        if (!timersRef.current[p.id]) {
          next[p.id] = String(p.restock_qty ?? 0);
        }
      }
      return next;
    });
  }, [products]);

  // Clear pending timers on unmount
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  // Merge optimistic quantities into products for instant calculation
  const optimisticProducts = useMemo(
    () =>
      products.map((p) => {
        const raw = localQty[p.id];
        if (raw === undefined) return p;
        const parsed = Math.max(0, Math.floor(Number(raw) || 0));
        return { ...p, restock_qty: parsed };
      }),
    [products, localQty]
  );

  const summary = useMemo(
    () => computeSimpleFinance(orders, optimisticProducts, settings, period),
    [orders, optimisticProducts, settings, period]
  );

  const schedulePersist = (productId: string, productName: string, qty: number) => {
    if (timersRef.current[productId]) {
      clearTimeout(timersRef.current[productId]);
    }
    timersRef.current[productId] = setTimeout(async () => {
      try {
        await fetch(`/api/admin/products/${productId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ restock_qty: qty }),
        });
        await onSaved(`ajustó reposición de ${productName} a ${qty} uds`);
      } finally {
        delete timersRef.current[productId];
      }
    }, 300);
  };

  const handleSetQty = (productId: string, productName: string, rawValue: string) => {
    // Allow clearing the input briefly while typing without locking the cursor
    const sanitized = rawValue.replace(/[^0-9]/g, "");
    setLocalQty((prev) => ({ ...prev, [productId]: sanitized }));
    const qty = Math.max(0, Math.floor(Number(sanitized) || 0));
    schedulePersist(productId, productName, qty);
  };

  const handleStepQty = (productId: string, productName: string, current: number, delta: number) => {
    const nextQty = Math.max(0, current + delta);
    setLocalQty((prev) => ({ ...prev, [productId]: String(nextQty) }));
    schedulePersist(productId, productName, nextQty);
  };

  const isDeficit = summary.cashAfterRestockUsd < 0;

  return (
    <section className="space-y-6">
      {/* Encabezado + Selector de Período */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-white">
            Control de Caja, Reposición y Reparto
          </h2>
          <p className="text-xs text-zinc-400">
            Cálculo instantáneo en vivo: inversión, ventas, ganancia neta, reposición y reparto.
          </p>
        </div>

        <div className="flex w-full sm:w-auto gap-1.5 rounded-xl border border-[#1e2923] bg-[#0a0c0b] p-1">
          {(
            [
              { id: "today", label: "Hoy" },
              { id: "last3days", label: "3 Días" },
              { id: "all", label: "Todo" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPeriod(item.id)}
              className={`flex-1 sm:flex-none rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                period === item.id
                  ? "bg-[#39ff14] text-black"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* PASO 1: Resumen Directo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>1. Invertimos</span>
            <Wallet className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-1.5 text-2xl font-black text-white">
            ${summary.investedSoldUsd.toFixed(2)}
          </p>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            En stock actual: ${summary.currentInventoryCostUsd.toFixed(2)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>2. Vendimos</span>
            <ShoppingCart className="h-4 w-4 text-[#39ff14]" />
          </div>
          <p className="mt-1.5 text-2xl font-black text-white">
            ${summary.grossRevenueUsd.toFixed(2)}
          </p>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            {summary.ordersCount} {summary.ordersCount === 1 ? "pedido válido" : "pedidos válidos"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>3. Ganancia Neta</span>
            <TrendingUp className="h-4 w-4 text-[#39ff14]" />
          </div>
          <p className="mt-1.5 text-2xl font-black text-[#39ff14]">
            ${summary.netProfitUsd.toFixed(2)}
          </p>
          <p className="text-[11px] text-emerald-400 mt-0.5">
            Ventas − Costo de lo vendido
          </p>
        </div>

        <div className="rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>4. Vamos a Reinvertir</span>
            <Package className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-1.5 text-2xl font-black text-amber-300">
            ${summary.totalRestockUsd.toFixed(2)}
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Según la lista de reposición abajo
          </p>
        </div>
      </div>

      {/* PASO 2: Lista de Reposición Instantánea */}
      <div className="rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#39ff14] flex items-center gap-2">
              <RefreshCw className="h-4 w-4" /> Lista de Reposición por Producto
            </h3>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Escribe o usa - / +: el cálculo es inmediato y se guarda solo en segundo plano.
            </p>
          </div>
          <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
            Total reposición: ${summary.totalRestockUsd.toFixed(2)}
          </span>
        </div>

        {summary.restockItems.length === 0 ? (
          <p className="text-xs text-zinc-500 py-4 text-center">
            No hay productos registrados todavía.
          </p>
        ) : (
          <div className="space-y-2.5">
            {summary.restockItems.map((item) => (
              <div
                key={item.productId}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-black/50 p-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-11 w-11 rounded-lg object-cover border border-zinc-800 flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-white truncate">
                      {item.name}
                    </h4>
                    <p className="text-[11px] text-zinc-400">
                      Costo al mayor: <strong className="text-zinc-200">${item.unitCostUsd.toFixed(2)}</strong> c/u · Stock actual: {item.currentStock} uds
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-zinc-400 mr-1">Reponer:</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleStepQty(item.productId, item.name, item.restockQty, -1)
                      }
                      className="h-9 w-9 rounded-lg border border-zinc-700 bg-zinc-900 text-base font-bold text-white hover:border-[#39ff14] active:scale-95"
                    >
                      -
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={localQty[item.productId] ?? String(item.restockQty)}
                      onChange={(e) =>
                        handleSetQty(item.productId, item.name, e.target.value)
                      }
                      className="h-9 w-16 rounded-lg border border-zinc-700 bg-zinc-900 text-center text-sm font-black text-[#39ff14] focus:border-[#39ff14] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleStepQty(item.productId, item.name, item.restockQty, 1)
                      }
                      className="h-9 w-9 rounded-lg border border-zinc-700 bg-zinc-900 text-base font-bold text-white hover:border-[#39ff14] active:scale-95"
                    >
                      +
                    </button>
                  </div>

                  <div className="text-right min-w-[78px]">
                    <span className="block text-[10px] text-zinc-500">Subtotal</span>
                    <span className="text-sm font-black text-amber-300">
                      ${item.subtotalUsd.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* PASO 3: Resultado Final */}
      <div
        className={`rounded-2xl border p-5 space-y-4 ${
          isDeficit
            ? "border-red-500/40 bg-red-500/5"
            : "border-[#39ff14]/40 bg-[#39ff14]/5"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            {isDeficit ? (
              <AlertTriangle className="h-6 w-6 text-red-400 flex-shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-6 w-6 text-[#39ff14] flex-shrink-0 mt-0.5" />
            )}
            <div>
              <h3 className="text-base sm:text-lg font-black text-white">
                {isDeficit
                  ? `Faltan $${summary.outOfPocketTotalUsd.toFixed(2)} para reponer`
                  : `Quedan $${summary.cashAfterRestockUsd.toFixed(2)} libres para repartir`}
              </h3>
              <p className="text-xs text-zinc-300 mt-0.5">
                Cálculo: Vendimos <strong>${summary.grossRevenueUsd.toFixed(2)}</strong> − Reposición{" "}
                <strong>${summary.totalRestockUsd.toFixed(2)}</strong> ={" "}
                <strong className={isDeficit ? "text-red-400" : "text-[#39ff14]"}>
                  {isDeficit ? "-" : ""}${Math.abs(summary.cashAfterRestockUsd).toFixed(2)}
                </strong>
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-black/50 px-3 py-1.5 text-xs font-bold text-zinc-200 w-fit">
            <Users className="h-3.5 w-3.5 text-[#39ff14]" />
            División entre 3 socios
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {summary.partnerNames.map((name, idx) => (
            <div
              key={`${name}-${idx}`}
              className="rounded-xl border border-zinc-800 bg-black/60 p-4 flex items-center justify-between sm:block"
            >
              <span className="block text-sm font-bold text-white">{name}</span>
              <div className="sm:mt-2 text-right sm:text-left">
                <span className="block text-[10px] uppercase tracking-wider text-zinc-400">
                  {isDeficit ? "Debe aportar" : "Le toca recibir"}
                </span>
                <span
                  className={`text-2xl font-black ${
                    isDeficit ? "text-red-400" : "text-[#39ff14]"
                  }`}
                >
                  ${summary.perPartnerUsd.toFixed(2)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
