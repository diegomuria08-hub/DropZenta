"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Copy,
  Loader2,
  MapPin,
  Upload,
  X,
} from "lucide-react";
import type { PaymentMethod, PublicProduct } from "@backend/types/database";

interface CheckoutModalProps {
  product: PublicProduct | null;
  paymentMethods: PaymentMethod[];
  contactPhone?: string;
  onClose: () => void;
  onOrderSuccess: () => void;
}

export function CheckoutModal({
  product,
  paymentMethods,
  contactPhone = "+58 04243580005",
  onClose,
  onOrderSuccess,
}: CheckoutModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [idDoc, setIdDoc] = useState("");
  const [age, setAge] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedPaymentId, setSelectedPaymentId] = useState(
    paymentMethods[0]?.id ?? ""
  );
  const [deliveryLat, setDeliveryLat] = useState<number | null>(null);
  const [deliveryLng, setDeliveryLng] = useState<number | null>(null);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [gpsStatus, setGpsStatus] = useState<string>("");
  const [voucherFile, setVoucherFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [successOrder, setSuccessOrder] = useState<{
    orderCode: string;
    totalUsd: number;
    voucherUrl: string;
  } | null>(null);

  if (!product) return null;

  const activePayment =
    paymentMethods.find((p) => p.id === selectedPaymentId) ?? paymentMethods[0];
  const totalUsd = Number((product.price_usd * quantity).toFixed(2));

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus("Tu navegador no soporta GPS; escribe tu dirección abajo.");
      return;
    }
    setGpsStatus("Obteniendo ubicación GPS...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDeliveryLat(Number(pos.coords.latitude.toFixed(7)));
        setDeliveryLng(Number(pos.coords.longitude.toFixed(7)));
        setGpsStatus(
          `GPS capturado (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`
        );
      },
      () => {
        setGpsStatus(
          "No se pudo obtener permiso GPS. Ingresa tu dirección o referencia manualmente."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleCopyDetails = async (pm: PaymentMethod) => {
    await navigator.clipboard.writeText(pm.account_details);
    setCopiedId(pm.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!activePayment) {
      setError("No hay métodos de pago activos configurados.");
      return;
    }
    if (!voucherFile) {
      setError("Debes subir la captura o voucher de pago.");
      return;
    }
    if (deliveryLat === null && !deliveryAddress.trim()) {
      setError("Captura tu ubicación GPS o escribe tu dirección de entrega.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("file", voucherFile);
      const uploadRes = await fetch("/api/upload/voucher", {
        method: "POST",
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) {
        throw new Error(uploadData.error || "Error subiendo voucher");
      }

      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerFirstName: firstName,
          customerLastName: lastName,
          customerIdDoc: idDoc,
          customerAge: Number(age),
          customerPhone: phone,
          deliveryLat,
          deliveryLng,
          deliveryAddress,
          paymentMethodId: activePayment.id,
          voucherUrl: uploadData.url,
          items: [{ productId: product.id, quantity }],
        }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.error || "Error registrando pedido");
      }

      setSuccessOrder({
        orderCode: orderData.order.orderCode,
        totalUsd: orderData.order.totalUsd,
        voucherUrl: uploadData.url,
      });
      onOrderSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-md">
      <div className="relative max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[#1e2923] bg-[#0a0c0b] p-4 sm:p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar checkout"
          className="absolute right-4 top-4 rounded-full border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {successOrder ? (
          <div className="py-6 text-center space-y-4">
            <CheckCircle2 className="mx-auto h-14 w-14 text-[#39ff14]" />
            <h3 className="text-2xl font-bold text-white">
              ¡Pedido Recibido!
            </h3>
            <p className="text-sm text-zinc-300">
              Tu código de pedido es{" "}
              <span className="font-mono font-bold text-[#39ff14]">
                {successOrder.orderCode}
              </span>{" "}
              por{" "}
              <span className="font-bold text-white">
                ${successOrder.totalUsd.toFixed(2)}
              </span>
              . Notifica tu compra por WhatsApp para agilizar el envío.
            </p>
            <a
              href={`https://wa.me/${contactPhone.replace(/[^0-9]/g, "").replace(/^580/, "58")}?text=${encodeURIComponent(
                `Hola DropZenta, notifico mi compra:\n` +
                  `• Código: ${successOrder.orderCode}\n` +
                  `• Cliente: ${firstName} ${lastName}\n` +
                  `• C.I.: ${idDoc} · Edad: ${age} años\n` +
                  `• Teléfono: ${phone}\n` +
                  `• Producto: ${quantity}x ${product.name}\n` +
                  `• Total: $${successOrder.totalUsd.toFixed(2)} (${activePayment?.name ?? ""})\n` +
                  (deliveryLat !== null && deliveryLng !== null
                    ? `• GPS: https://maps.google.com/?q=${deliveryLat},${deliveryLng}\n`
                    : "") +
                  (deliveryAddress ? `• Dirección: ${deliveryAddress}` : "")
              )}`}
              target="_blank"
              rel="noreferrer"
              className="block w-full rounded-xl bg-[#39ff14] py-3.5 text-sm font-extrabold text-black transition hover:brightness-110"
            >
              Notificar Compra y Voucher por WhatsApp
            </a>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-3 text-xs font-bold text-zinc-300 transition hover:text-white"
            >
              Volver al Catálogo
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#39ff14]">
                Checkout Seguro DropZenta
              </span>
              <h3 className="text-xl font-bold text-white mt-0.5">
                {product.name}
              </h3>
              <p className="text-sm text-zinc-400">
                Precio unitario: ${Number(product.price_usd).toFixed(2)} · Disponible: {product.stock}
              </p>
            </div>

            {/* Cantidad */}
            <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
              <span className="text-sm font-medium text-zinc-200">Cantidad</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="h-8 w-8 rounded-lg border border-zinc-700 bg-zinc-800 font-bold text-white"
                >
                  -
                </button>
                <span className="w-6 text-center font-bold text-[#39ff14]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="h-8 w-8 rounded-lg border border-zinc-700 bg-zinc-800 font-bold text-white"
                >
                  +
                </button>
              </div>
            </div>

            {/* Datos del cliente */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Nombre"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#39ff14] focus:outline-none"
              />
              <input
                type="text"
                required
                placeholder="Apellido"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#39ff14] focus:outline-none"
              />
              <input
                type="text"
                required
                placeholder="Cédula (ej. V-12345678)"
                value={idDoc}
                onChange={(e) => setIdDoc(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#39ff14] focus:outline-none"
              />
              <input
                type="number"
                required
                min={10}
                max={120}
                placeholder="Edad"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#39ff14] focus:outline-none"
              />
            </div>

            <input
              type="tel"
              required
              placeholder="Teléfono WhatsApp (ej. 0412-1234567)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#39ff14] focus:outline-none"
            />

            {/* GPS Ubicación */}
            <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-900/50 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-300">
                  Ubicación de Entrega (Venezuela)
                </span>
                <button
                  type="button"
                  onClick={handleCaptureGps}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#39ff14]/15 border border-[#39ff14]/40 px-3 py-1.5 text-xs font-semibold text-[#39ff14] hover:bg-[#39ff14]/25"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Usar mi GPS
                </button>
              </div>
              {gpsStatus && (
                <p className="text-xs text-emerald-400">{gpsStatus}</p>
              )}
              <input
                type="text"
                placeholder="Dirección o punto de referencia (ej. Valencia, Av. Bolívar...)"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-black/50 px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-[#39ff14] focus:outline-none"
              />
            </div>

            {/* Métodos de Pago */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Método de Pago
              </label>
              {paymentMethods.length === 0 ? (
                <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
                  El administrador aún no ha activado métodos de pago.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {paymentMethods.map((pm) => (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setSelectedPaymentId(pm.id)}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          activePayment?.id === pm.id
                            ? "border-[#39ff14] bg-[#39ff14]/15 text-[#39ff14]"
                            : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600"
                        }`}
                      >
                        {pm.name}
                      </button>
                    ))}
                  </div>
                  {activePayment && (
                    <div className="rounded-xl border border-[#1e2923] bg-black/60 p-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#39ff14]">
                          Datos para {activePayment.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyDetails(activePayment)}
                          className="inline-flex items-center gap-1 text-xs text-zinc-300 hover:text-[#39ff14]"
                        >
                          <Copy className="h-3 w-3" />
                          {copiedId === activePayment.id ? "¡Copiado!" : "Copiar"}
                        </button>
                      </div>
                      <p className="whitespace-pre-line text-xs font-mono text-zinc-200">
                        {activePayment.account_details}
                      </p>
                      {activePayment.instructions && (
                        <p className="text-[11px] text-zinc-400">
                          {activePayment.instructions}
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Subida de Voucher */}
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-zinc-700 bg-zinc-900/40 p-3 hover:border-[#39ff14]">
              <div className="flex items-center gap-2.5">
                <Upload className="h-5 w-5 text-[#39ff14]" />
                <div>
                  <p className="text-xs font-semibold text-white">
                    {voucherFile ? voucherFile.name : "Subir captura / voucher de pago"}
                  </p>
                  <p className="text-[11px] text-zinc-400">JPG, PNG o WebP (máx. 5MB)</p>
                </div>
              </div>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => setVoucherFile(e.target.files?.[0] ?? null)}
              />
            </label>

            {error && (
              <p className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || paymentMethods.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#39ff14] py-3.5 text-sm font-extrabold text-black transition hover:brightness-110 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirmar Pedido · ${totalUsd.toFixed(2)}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
