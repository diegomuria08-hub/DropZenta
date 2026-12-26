"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CreditCard,
  DollarSign,
  ExternalLink,
  Loader2,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  PiggyBank,
  Plus,
  Radio,
  RefreshCw,
  Settings,
  Shield,
  ShoppingCart,
  Trash2,
  Truck,
  Upload,
  Users,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@frontend/lib/supabase-client";
import { FinanceTab } from "@frontend/components/admin/FinanceTab";
import {
  ORDER_STATUS_LABELS,
  buildCustomerWhatsAppUrl,
} from "@frontend/lib/whatsapp";
import type {
  AdminAnalytics,
  AdminOperator,
  Category3D,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentMethodType,
  Product,
  StoreSettings,
  Supplier,
} from "@backend/types/database";

type AdminTab = "orders" | "finance" | "products" | "payments" | "suppliers" | "settings";

interface PresencePeer {
  operatorId: string;
  operatorName: string;
  activeTab: AdminTab;
  focusLabel: string;
}

export default function AdminPage() {
  const [operator, setOperator] = useState<AdminOperator | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("orders");
  const [focusLabel, setFocusLabel] = useState("Revisando pedidos");
  const [showStockModal, setShowStockModal] = useState(false);
  const [stockSearch, setStockSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<"all" | "low">("all");
  const [autoDeleteDays, setAutoDeleteDays] = useState<string>("0");
  const [savingAutoDelete, setSavingAutoDelete] = useState(false);
  const [peers, setPeers] = useState<PresencePeer[]>([]);
  const [syncNotice, setSyncNotice] = useState("");

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  // Forms state
  const [newProd, setNewProd] = useState({
    name: "",
    description: "",
    category_3d: "box_unboxing" as Category3D,
    price_usd: "35",
    cost_usd: "18",
    stock: "6",
    low_stock_threshold: "3",
    image_url: "/images/dropzenta-logo.jpg",
    gallery_images: [] as string[],
    model_3d_url: "",
    supplier_id: "",
  });
  const [uploadingProdImg, setUploadingProdImg] = useState(false);
  const [uploadingModel, setUploadingModel] = useState(false);
  const [modelUploadError, setModelUploadError] = useState("");

  const [newPayment, setNewPayment] = useState({
    name: "",
    type: "pago_movil" as PaymentMethodType,
    account_details: "",
    instructions: "",
  });

  const [newSupplier, setNewSupplier] = useState({
    name: "",
    contact_info: "",
    notes: "",
  });

  const [settingsForm, setSettingsForm] = useState({
    store_name: "DropZenta",
    contact_phone: "",
    contact_email: "",
    instagram_handle: "",
  });

  const channelRef = useRef<ReturnType<
    NonNullable<ReturnType<typeof getSupabaseBrowserClient>>["channel"]
  > | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        setOperator(null);
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setOperator(data.operator);
      setProducts(data.products ?? []);
      setOrders(data.orders ?? []);
      setPaymentMethods(data.paymentMethods ?? []);
      setSuppliers(data.suppliers ?? []);
      setSettings(data.settings ?? null);
      setAnalytics(data.analytics ?? null);
      if (data.settings) {
        setSettingsForm({
          store_name: data.settings.store_name ?? "DropZenta",
          contact_phone: data.settings.contact_phone ?? "",
          contact_email: data.settings.contact_email ?? "",
          instagram_handle: data.settings.instagram_handle ?? "",
        });
        setAutoDeleteDays(String(data.settings.order_auto_delete_days ?? 0));
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/auth", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setOperator(data.operator);
          await loadDashboard();
        }
      } finally {
        setCheckingAuth(false);
      }
    })();
  }, [loadDashboard]);

  // Real-time Multi-Admin Sync via Supabase Realtime (Presence + Broadcast + Postgres Changes)
  useEffect(() => {
    if (!operator) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase.channel("dropzenta-admin-sync", {
      config: { presence: { key: operator.id } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<PresencePeer>();
        const byId = new Map<string, PresencePeer>();
        for (const peer of Object.values(state).flat()) {
          if (peer?.operatorId) {
            byId.set(peer.operatorId, peer);
          }
        }
        setPeers(Array.from(byId.values()));
      })
      .on("broadcast", { event: "sync_event" }, ({ payload }) => {
        if (payload?.actor && payload.actor !== operator.name) {
          setSyncNotice(`${payload.actor}: ${payload.action}`);
          setTimeout(() => setSyncNotice(""), 3500);
        }
        loadDashboard();
      })
      .on(
        "postgres_changes",
        { event: "*", schema: "public" },
        () => {
          loadDashboard();
        }
      )
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            operatorId: operator.id,
            operatorName: operator.name,
            activeTab,
            focusLabel,
          });
        }
      });

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [operator, loadDashboard]);

  // Broadcast live presence when tab/focus changes
  useEffect(() => {
    if (channelRef.current && operator) {
      channelRef.current.track({
        operatorId: operator.id,
        operatorName: operator.name,
        activeTab,
        focusLabel,
      });
    }
  }, [activeTab, focusLabel, operator]);

  const broadcastSync = async (action: string) => {
    if (channelRef.current && operator) {
      await channelRef.current.send({
        type: "broadcast",
        event: "sync_event",
        payload: { actor: operator.name, action },
      });
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Acceso denegado");
        return;
      }
      setOperator(data.operator);
      setPassword("");
      await loadDashboard();
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setOperator(null);
  };

  const handleProductImageUpload = async (file: File) => {
    setUploadingProdImg(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload/product", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setNewProd((p) => ({ ...p, image_url: data.url }));
      }
    } finally {
      setUploadingProdImg(false);
    }
  };

  const handleExistingProductCoverUpload = async (product: Product, file: File) => {
    setUploadingProdImg(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const upRes = await fetch("/api/admin/upload/product", {
        method: "POST",
        body: fd,
      });
      const upData = await upRes.json();
      if (!upRes.ok || !upData.url) return;

      await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_url: upData.url }),
      });
      await loadDashboard();
      await broadcastSync(`actualizó portada de ${product.name}`);
    } finally {
      setUploadingProdImg(false);
    }
  };

  const handleNewGalleryUpload = async (files: FileList) => {
    setUploadingProdImg(true);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files).slice(0, 6)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/admin/upload/product", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (res.ok && data.url) urls.push(data.url);
      }
      if (urls.length > 0) {
        setNewProd((p) => ({
          ...p,
          gallery_images: [...p.gallery_images, ...urls].slice(0, 6),
        }));
      }
    } finally {
      setUploadingProdImg(false);
    }
  };

  const handleNewModelUpload = async (file: File) => {
    setModelUploadError("");
    setUploadingModel(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload/model", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setModelUploadError(data.error || "Error subiendo modelo 3D.");
        return;
      }
      if (data.url) {
        setNewProd((p) => ({ ...p, model_3d_url: data.url }));
      }
    } finally {
      setUploadingModel(false);
    }
  };

  const handleExistingModelUpload = async (product: Product, file: File) => {
    setModelUploadError("");
    setUploadingModel(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const upRes = await fetch("/api/admin/upload/model", {
        method: "POST",
        body: fd,
      });
      const upData = await upRes.json();
      if (!upRes.ok || !upData.url) {
        setModelUploadError(upData.error || "Error subiendo modelo 3D.");
        return;
      }
      await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model_3d_url: upData.url }),
      });
      await loadDashboard();
      await broadcastSync(`subió modelo 3D (.glb) de ${product.name}`);
    } finally {
      setUploadingModel(false);
    }
  };

  const handleRemoveExistingModel = async (product: Product) => {
    await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model_3d_url: null }),
    });
    await loadDashboard();
    await broadcastSync(`quitó el modelo 3D de ${product.name}`);
  };

  const handleExistingGalleryUpload = async (product: Product, files: FileList) => {
    setUploadingProdImg(true);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files).slice(0, 6)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/admin/upload/product", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (res.ok && data.url) urls.push(data.url);
      }
      if (urls.length > 0) {
        const updated = [...(product.gallery_images ?? []), ...urls].slice(0, 6);
        await fetch(`/api/admin/products/${product.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ gallery_images: updated }),
        });
        await loadDashboard();
        await broadcastSync(`agregó fotos reales a ${product.name}`);
      }
    } finally {
      setUploadingProdImg(false);
    }
  };

  const handleRemoveGalleryImage = async (product: Product, idx: number) => {
    const updated = (product.gallery_images ?? []).filter((_, i) => i !== idx);
    await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gallery_images: updated }),
    });
    await loadDashboard();
    await broadcastSync(`actualizó galería de ${product.name}`);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newProd,
        price_usd: Number(newProd.price_usd),
        cost_usd: Number(newProd.cost_usd),
        stock: Number(newProd.stock),
        low_stock_threshold: Number(newProd.low_stock_threshold),
        gallery_images: newProd.gallery_images,
        model_3d_url: newProd.model_3d_url.trim() || null,
      }),
    });
    if (res.ok) {
      setNewProd({
        name: "",
        description: "",
        category_3d: "earphones_case",
        price_usd: "0",
        cost_usd: "0",
        stock: "1",
        low_stock_threshold: "3",
        image_url: "/images/dropzenta-logo.jpg",
        gallery_images: [],
        model_3d_url: "",
        supplier_id: "",
      });
      await loadDashboard();
      await broadcastSync("agregó un producto");
    }
  };

  const stockTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const handleUpdateStock = (product: Product, delta: number) => {
    const nextStock = Math.max(0, product.stock + delta);
    // 0ms optimistic UI update
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, stock: nextStock } : p))
    );
    if (stockTimersRef.current[product.id]) {
      clearTimeout(stockTimersRef.current[product.id]);
    }
    stockTimersRef.current[product.id] = setTimeout(async () => {
      try {
        await fetch(`/api/admin/products/${product.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stock: nextStock }),
        });
        await broadcastSync(`actualizó stock de ${product.name} a ${nextStock}`);
      } finally {
        delete stockTimersRef.current[product.id];
      }
    }, 250);
  };

  const handleUpdateThreshold = async (product: Product, threshold: number) => {
    const clean = Math.max(0, Math.floor(threshold));
    await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ low_stock_threshold: clean }),
    });
    await loadDashboard();
    await broadcastSync(`ajustó alerta de ${product.name} a ≤${clean}`);
  };

  const handleToggleProductActive = async (product: Product) => {
    await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !product.is_active }),
    });
    await loadDashboard();
    await broadcastSync(`cambió visibilidad de ${product.name}`);
  };

  const handleDeleteProduct = async (id: string) => {
    await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    await loadDashboard();
    await broadcastSync("eliminó un producto");
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await loadDashboard();
    await broadcastSync(`actualizó pedido a ${status}`);
  };

  const handleDeleteOrder = async (order: Order) => {
    if (!window.confirm(`¿Eliminar el pedido ${order.order_code} de ${order.customer_first_name}?`)) {
      return;
    }
    const res = await fetch(`/api/admin/orders/${order.id}`, { method: "DELETE" });
    if (res.ok) {
      await loadDashboard();
      await broadcastSync(`eliminó el pedido ${order.order_code}`);
    }
  };

  const handleCleanupOrders = async (mode: "completed" | "all") => {
    const msg =
      mode === "all"
        ? "¿Vaciar TODOS los pedidos de la pantalla? Esta acción no se puede deshacer."
        : "¿Eliminar todos los pedidos Entregados y Cancelados?";
    if (!window.confirm(msg)) return;
    const res = await fetch(`/api/admin/orders/cleanup?mode=${mode}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadDashboard();
      await broadcastSync(
        mode === "all" ? "vacío todos los pedidos" : "limpió pedidos entregados/cancelados"
      );
    }
  };

  const handleSaveAutoDeleteDays = async () => {
    setSavingAutoDelete(true);
    try {
      const days = Math.max(0, Math.floor(Number(autoDeleteDays) || 0));
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_auto_delete_days: days }),
      });
      if (res.ok) {
        await loadDashboard();
        await broadcastSync(
          days > 0 ? `activó auto-borrado de pedidos a ${days} días` : "desactivó auto-borrado de pedidos"
        );
      }
    } finally {
      setSavingAutoDelete(false);
    }
  };

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/payment-methods", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newPayment),
    });
    if (res.ok) {
      setNewPayment({
        name: "",
        type: "pago_movil",
        account_details: "",
        instructions: "",
      });
      await loadDashboard();
      await broadcastSync("agregó un método de pago");
    }
  };

  const handleTogglePayment = async (pm: PaymentMethod) => {
    await fetch(`/api/admin/payment-methods/${pm.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !pm.is_active }),
    });
    await loadDashboard();
    await broadcastSync(`actualizó método ${pm.name}`);
  };

  const handleDeletePayment = async (id: string) => {
    await fetch(`/api/admin/payment-methods/${id}`, { method: "DELETE" });
    await loadDashboard();
    await broadcastSync("eliminó un método de pago");
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/suppliers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newSupplier),
    });
    if (res.ok) {
      setNewSupplier({ name: "", contact_info: "", notes: "" });
      await loadDashboard();
      await broadcastSync("registró un proveedor");
    }
  };

  const handleDeleteSupplier = async (id: string) => {
    await fetch(`/api/admin/suppliers/${id}`, { method: "DELETE" });
    await loadDashboard();
    await broadcastSync("eliminó un proveedor");
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settingsForm),
    });
    if (res.ok) {
      await loadDashboard();
      await broadcastSync("actualizó datos de contacto");
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050505]">
        <Loader2 className="h-8 w-8 animate-spin text-[#39ff14]" />
      </div>
    );
  }

  if (!operator) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-[#050505]">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-3xl border border-[#1e2923] bg-[#0a0c0b] p-7 space-y-5 shadow-2xl"
        >
          <div className="flex items-center gap-3">
            <img
              src="/images/dropzenta-logo.jpg"
              alt="DropZenta"
              className="h-12 w-12 rounded-xl border border-[#39ff14]/40 object-cover"
            />
            <div>
              <h1 className="text-xl font-black text-white">
                DropZenta <span className="text-[#39ff14]">Admin</span>
              </h1>
              <p className="text-xs text-zinc-400">
                Acceso protegido multi-operador en tiempo real
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-300">
              Clave de Operador (Diego / Sebastian / Operador 3)
            </label>
            <input
              type="password"
              required
              placeholder="Ingresa tu credencial..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-[#39ff14] focus:outline-none"
            />
          </div>

          {authError && (
            <p className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={loggingIn}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#39ff14] py-3 text-sm font-extrabold text-black transition hover:brightness-110"
          >
            {loggingIn ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Shield className="h-4 w-4" />
            )}
            Entrar al Panel Sincronizado
          </button>

          <Link
            href="/"
            className="block text-center text-xs text-zinc-400 hover:text-[#39ff14]"
          >
            ← Volver a la tienda
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white pb-16">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#1e2923] bg-black/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <img
                src="/images/dropzenta-logo.jpg"
                alt="DropZenta"
                className="h-10 w-10 rounded-xl border border-[#39ff14]/40 object-cover"
              />
              <div>
                <span className="block text-sm font-black">
                  Drop<span className="text-[#39ff14]">Zenta</span> Control
                </span>
                <span className="block text-[11px] text-zinc-400">
                  Operador: <strong className="text-[#39ff14]">{operator.name}</strong>
                </span>
              </div>
            </Link>
          </div>

          {/* Live Multi-Admin Indicator (compact, sin saturar la pantalla) */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              title={
                peers.length > 0
                  ? peers.map((p) => p.operatorName).join(", ")
                  : operator.name
              }
              className="flex items-center gap-1.5 rounded-full border border-[#39ff14]/30 bg-[#39ff14]/10 px-3 py-1 text-xs"
            >
              <Radio className="h-3.5 w-3.5 animate-pulse text-[#39ff14]" />
              <span className="text-[#39ff14] font-semibold">En vivo</span>
            </div>

            <button
              type="button"
              onClick={loadDashboard}
              className="rounded-xl border border-zinc-700 bg-zinc-900 p-2 text-zinc-300 hover:border-[#39ff14] hover:text-[#39ff14]"
              title="Sincronizar ahora"
            >
              <RefreshCw className={`h-4 w-4 ${loadingData ? "animate-spin" : ""}`} />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 hover:border-red-500 hover:text-red-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              Salir
            </button>
          </div>
        </div>
      </header>

      {syncNotice && (
        <div className="mx-auto max-w-7xl px-4 pt-3">
          <div className="rounded-xl border border-[#39ff14]/40 bg-[#39ff14]/15 px-4 py-2 text-xs font-semibold text-[#39ff14]">
            Sincronización en vivo — {syncNotice}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 pt-6 space-y-6">
        {/* Analytics Cards (Hoy & Últimos 3 Días) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-4">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Ventas de Hoy</span>
              <DollarSign className="h-4 w-4 text-[#39ff14]" />
            </div>
            <p className="mt-2 text-2xl font-black text-white">
              ${(analytics?.todaySalesUsd ?? 0).toFixed(2)}
            </p>
            <p className="text-xs text-[#39ff14] mt-1">
              Ganancia hoy: ${(analytics?.todayProfitUsd ?? 0).toFixed(2)} ({analytics?.todayOrdersCount ?? 0} pedidos)
            </p>
          </div>

          <div className="rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-4">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Últimos 3 Días</span>
              <Activity className="h-4 w-4 text-[#39ff14]" />
            </div>
            <p className="mt-2 text-2xl font-black text-white">
              ${(analytics?.last3DaysSalesUsd ?? 0).toFixed(2)}
            </p>
            <p className="text-xs text-emerald-400 mt-1">
              Ganancia 3 días: ${(analytics?.last3DaysProfitUsd ?? 0).toFixed(2)} ({analytics?.last3DaysOrdersCount ?? 0} pedidos)
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowStockModal(true)}
            className="w-full text-left rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-4 transition hover:border-[#39ff14]/60 active:scale-[0.99]"
          >
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Stock por Producto</span>
              <Package className="h-4 w-4 text-[#39ff14]" />
            </div>
            <div className="mt-2 space-y-1">
              {products.length === 0 ? (
                <p className="text-xs text-zinc-500">Sin productos</p>
              ) : (
                products.slice(0, 2).map((p) => {
                  const limit = p.low_stock_threshold ?? 3;
                  const isLow = p.stock <= limit;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="truncate max-w-[140px] text-zinc-200">
                        {p.name}
                      </span>
                      <span
                        className={`font-bold ${
                          isLow ? "text-amber-400" : "text-[#39ff14]"
                        }`}
                      >
                        {p.stock} uds {isLow ? `(≤${limit})` : ""}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
            <p className="mt-2 text-[11px] font-semibold text-[#39ff14]">
              {products.length > 2
                ? `+${products.length - 2} más · Ver todo →`
                : "Toca para ver en grande →"}
            </p>
          </button>

          <div className="rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-4">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Pedidos Totales</span>
              <ShoppingCart className="h-4 w-4 text-[#39ff14]" />
            </div>
            <p className="mt-2 text-2xl font-black text-white">{orders.length}</p>
            <p className="text-xs text-amber-400 mt-1">
              {orders.filter((o) => o.status === "pending").length} pendientes por verificar
            </p>
          </div>
        </section>

        {/* Low Stock Alert Banner */}
        {products.some((p) => p.is_active && p.stock <= (p.low_stock_threshold ?? 3)) && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong className="text-amber-400">Alerta de Stock Bajo:</strong>{" "}
              {products
                .filter((p) => p.is_active && p.stock <= (p.low_stock_threshold ?? 3))
                .map((p) => `${p.name} (${p.stock} uds / alerta ≤${p.low_stock_threshold ?? 3})`)
                .join(" · ")}
            </div>
          </div>
        )}

        {/* Navigation Tabs (mobile-first horizontal scroll, zero awkward wrapping) */}
        <div className="flex overflow-x-auto gap-2 border-b border-[#1e2923] pb-3 -mx-4 px-4 sm:mx-0 sm:px-0">
          {(
            [
              { id: "orders", label: "Pedidos & Vouchers", icon: ShoppingCart },
              { id: "finance", label: "Finanzas & Socios", icon: PiggyBank },
              { id: "products", label: "Inventario 3D", icon: Package },
              { id: "payments", label: "Métodos de Pago", icon: CreditCard },
              { id: "suppliers", label: "Proveedores", icon: Truck },
              { id: "settings", label: "Contacto Tienda", icon: Settings },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setFocusLabel(`En ${tab.label}`);
              }}
              className={`flex-shrink-0 inline-flex items-center gap-2 rounded-xl px-3.5 sm:px-4 py-2.5 text-xs font-bold transition ${
                activeTab === tab.id
                  ? "bg-[#39ff14] text-black"
                  : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-[#39ff14]/50"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab: Finance, Reinvestment & 3-Partner Profit Split */}
        {activeTab === "finance" && (
          <FinanceTab
            orders={orders}
            products={products}
            settings={settings}
            onSaved={async (msg) => {
              await broadcastSync(msg);
            }}
          />
        )}

        {/* Tab: Orders */}
        {activeTab === "orders" && (
          <section className="space-y-4">
            {/* Cleanup & Auto-Delete Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                <span className="font-semibold text-white">Auto-borrar (entregados/cancelados):</span>
                <input
                  type="number"
                  min="0"
                  value={autoDeleteDays}
                  onChange={(e) => setAutoDeleteDays(e.target.value)}
                  className="w-16 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-[#39ff14] font-bold text-center"
                />
                <span className="text-zinc-400">días (0 = nunca)</span>
                <button
                  type="button"
                  disabled={savingAutoDelete}
                  onClick={handleSaveAutoDeleteDays}
                  className="rounded-lg bg-[#39ff14]/15 border border-[#39ff14]/40 px-3 py-1.5 text-xs font-bold text-[#39ff14] hover:bg-[#39ff14]/25 disabled:opacity-50"
                >
                  {savingAutoDelete ? "Guardando..." : "Guardar"}
                </button>
              </div>

              {orders.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCleanupOrders("completed")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Limpiar Finalizados
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCleanupOrders("all")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-400 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Vaciar Todo
                  </button>
                </div>
              )}
            </div>

            {orders.length === 0 ? (
              <p className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center text-sm text-zinc-400">
                Aún no hay pedidos registrados.
              </p>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  onClick={() => setFocusLabel(`Revisando pedido ${order.order_code}`)}
                  className="rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#39ff14]">
                        {order.order_code}
                      </span>
                      <h3 className="text-lg font-bold text-white">
                        {order.customer_first_name} {order.customer_last_name}
                      </h3>
                      <p className="text-xs text-zinc-400">
                        Tel: <strong className="text-zinc-200">{order.customer_phone}</strong>
                        {order.customer_id_doc && (
                          <> · C.I.: <strong className="text-zinc-200">{order.customer_id_doc}</strong></>
                        )}
                        {order.customer_age !== null && order.customer_age !== undefined && (
                          <> · Edad: <strong className="text-zinc-200">{order.customer_age}</strong></>
                        )}
                        {" "}· Método: {order.payment_method_name}
                      </p>
                      {order.handled_by && (
                        <p className="text-[11px] text-emerald-400 mt-0.5">
                          Atendido por: {order.handled_by}
                        </p>
                      )}
                    </div>

                    <div className="text-right">
                      <p className="text-xl font-black text-[#39ff14]">
                        ${Number(order.total_usd).toFixed(2)}
                      </p>
                      <p className="text-xs text-emerald-400">
                        Ganancia: ${Number(order.profit_usd).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {/* Items */}
                  {order.items && order.items.length > 0 && (
                    <div className="rounded-xl bg-black/50 p-3 text-xs text-zinc-300 space-y-1">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between">
                          <span>
                            {item.quantity}x {item.product_name}
                          </span>
                          <span>${(item.unit_price_usd * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* GPS & Voucher */}
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    {order.delivery_lat !== null && order.delivery_lng !== null && (
                      <a
                        href={`https://maps.google.com/?q=${order.delivery_lat},${order.delivery_lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#39ff14]/40 bg-[#39ff14]/10 px-3 py-1.5 font-semibold text-[#39ff14]"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        Ver GPS en Mapa
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {order.delivery_address && (
                      <span className="text-zinc-300">
                        Dir: {order.delivery_address}
                      </span>
                    )}
                    {order.voucher_url && (
                      <a
                        href={order.voucher_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 font-semibold text-white hover:border-[#39ff14]"
                      >
                        Ver Voucher de Pago
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  {/* Status Buttons + WhatsApp Notification */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-800">
                    <div className="flex flex-wrap items-center gap-2">
                      {(
                        ["pending", "confirmed", "dispatched", "delivered", "cancelled"] as const
                      ).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleOrderStatus(order.id, st)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                            order.status === st
                              ? st === "cancelled"
                                ? "bg-red-500 text-white"
                                : "bg-[#39ff14] text-black"
                              : "border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
                          }`}
                        >
                          {ORDER_STATUS_LABELS[st]}
                        </button>
                      ))}
                    </div>

                    <a
                      href={buildCustomerWhatsAppUrl(order)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#39ff14]/40 bg-[#39ff14]/15 px-3 py-1.5 text-xs font-bold text-[#39ff14] transition hover:bg-[#39ff14]/25"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Avisar ({ORDER_STATUS_LABELS[order.status]})
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeleteOrder(order)}
                      title="Eliminar este pedido"
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-bold text-zinc-400 transition hover:border-red-500/50 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* Tab: Products */}
        {activeTab === "products" && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCreateProduct}
              className="lg:col-span-5 rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-5 space-y-3 h-fit"
            >
              <h3 className="text-base font-bold text-[#39ff14] flex items-center gap-2">
                <Plus className="h-4 w-4" /> Nuevo Producto
              </h3>
              <input
                type="text"
                required
                placeholder="Nombre del producto"
                value={newProd.name}
                onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
              <textarea
                placeholder="Descripción"
                value={newProd.description}
                onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
              <select
                value={newProd.category_3d}
                onChange={(e) =>
                  setNewProd({ ...newProd, category_3d: e.target.value as Category3D })
                }
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              >
                <option value="box_unboxing">Caja Unboxing General (3D interactivo)</option>
                <option value="earphones_case">Audífonos en Estuche (3D interactivo)</option>
                <option value="phone_case">Forro / Funda de iPhone (3D interactivo)</option>
                <option value="perfume_bottle">Perfume / Botella (3D interactivo)</option>
                <option value="generic_showcase">Vitrina General 3D</option>
              </select>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="Precio $"
                  value={newProd.price_usd}
                  onChange={(e) => setNewProd({ ...newProd, price_usd: e.target.value })}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="Costo $"
                  value={newProd.cost_usd}
                  onChange={(e) => setNewProd({ ...newProd, cost_usd: e.target.value })}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
                <input
                  type="number"
                  required
                  placeholder="Stock"
                  value={newProd.stock}
                  onChange={(e) => setNewProd({ ...newProd, stock: e.target.value })}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
                <input
                  type="number"
                  min="0"
                  required
                  title="Alerta stock bajo"
                  placeholder="Alerta ≤"
                  value={newProd.low_stock_threshold}
                  onChange={(e) =>
                    setNewProd({ ...newProd, low_stock_threshold: e.target.value })
                  }
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/5 p-2.5 text-xs text-emerald-200 hover:border-[#39ff14]">
                <Upload className="h-4 w-4 text-[#39ff14]" />
                <span>
                  {uploadingModel
                    ? "Subiendo modelo 3D (.glb)..."
                    : newProd.model_3d_url
                      ? "✓ Modelo 3D (.glb) cargado"
                      : "3. Subir Modelo 3D (.glb / .gltf, máx. 30MB)"}
                </span>
                <input
                  type="file"
                  accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleNewModelUpload(f);
                  }}
                />
              </label>
              {modelUploadError && (
                <p className="text-[11px] text-red-400">{modelUploadError}</p>
              )}

              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#39ff14]/50 bg-[#39ff14]/5 p-3 text-xs text-white hover:border-[#39ff14]">
                <Upload className="h-4 w-4 text-[#39ff14]" />
                <span>
                  {uploadingProdImg
                    ? "Subiendo fotos..."
                    : newProd.image_url !== "/images/dropzenta-logo.jpg"
                      ? "✓ Foto Portada lista"
                      : "1. Subir Foto Portada del Catálogo"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleProductImageUpload(f);
                  }}
                />
              </label>

              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 p-2.5 text-xs text-zinc-300 hover:border-[#39ff14]">
                <Upload className="h-4 w-4 text-[#39ff14]" />
                <span>
                  {newProd.gallery_images.length > 0
                    ? `✓ ${newProd.gallery_images.length} fotos en galería`
                    : "2. Subir Fotos Reales para Galería (hasta 6)"}
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) handleNewGalleryUpload(e.target.files);
                  }}
                />
              </label>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#39ff14] py-2.5 text-sm font-extrabold text-black hover:brightness-110"
              >
                Guardar Producto
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-4"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={p.image_url || "/images/dropzenta-logo.jpg"}
                      alt={p.name}
                      className="h-14 w-14 rounded-xl object-cover border border-zinc-800"
                    />
                    <div>
                      <h4 className="font-bold text-white text-sm">{p.name}</h4>
                      <p className="text-xs text-zinc-400">
                        Venta: ${Number(p.price_usd).toFixed(2)} · Costo: ${Number(p.cost_usd).toFixed(2)}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-400">
                        <span>Alerta stock ≤</span>
                        <input
                          type="number"
                          min="0"
                          defaultValue={p.low_stock_threshold ?? 3}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val !== (p.low_stock_threshold ?? 3)) {
                              handleUpdateThreshold(p, val);
                            }
                          }}
                          className="w-14 rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-xs text-amber-300"
                        />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#39ff14]/40 bg-[#39ff14]/10 px-2.5 py-1 text-[10px] font-semibold text-[#39ff14] hover:bg-[#39ff14]/20">
                          <Upload className="h-3 w-3" />
                          Cambiar Portada
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleExistingProductCoverUpload(p, f);
                            }}
                          />
                        </label>
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[10px] font-semibold text-zinc-200 hover:border-[#39ff14] hover:text-[#39ff14]">
                          <Plus className="h-3 w-3" />
                          Fotos Galería ({p.gallery_images?.length ?? 0}/6)
                          <input
                            type="file"
                            multiple
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files?.length) handleExistingGalleryUpload(p, e.target.files);
                            }}
                          />
                        </label>
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300 hover:border-[#39ff14]">
                          <Upload className="h-3 w-3" />
                          {p.model_3d_url ? "Cambiar .glb" : "Subir .glb 3D"}
                          <input
                            type="file"
                            accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleExistingModelUpload(p, f);
                            }}
                          />
                        </label>
                        {p.model_3d_url && (
                          <button
                            type="button"
                            onClick={() => handleRemoveExistingModel(p)}
                            className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1 text-[10px] font-semibold text-red-300 hover:bg-red-500/20"
                          >
                            Quitar .glb
                          </button>
                        )}
                      </div>
                      {p.gallery_images && p.gallery_images.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {p.gallery_images.map((gUrl, gIdx) => (
                            <div key={`${gUrl}-${gIdx}`} className="relative group">
                              <img
                                src={gUrl}
                                alt={`Galería ${gIdx + 1}`}
                                className="h-9 w-9 rounded-lg object-cover border border-zinc-700"
                              />
                              <button
                                type="button"
                                onClick={() => handleRemoveGalleryImage(p, gIdx)}
                                title="Quitar foto"
                                className="absolute -right-1 -top-1 hidden group-hover:flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[9px] text-white"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleUpdateStock(p, -1)}
                      className="h-8 w-8 rounded-lg border border-zinc-700 bg-zinc-900 font-bold"
                    >
                      -
                    </button>
                    <span className="min-w-[44px] text-center text-sm font-black text-[#39ff14]">
                      {p.stock}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateStock(p, 1)}
                      className="h-8 w-8 rounded-lg border border-zinc-700 bg-zinc-900 font-bold"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleProductActive(p)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                        p.is_active
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {p.is_active ? "Activo" : "Oculto"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id)}
                      className="rounded-lg border border-zinc-800 p-2 text-zinc-400 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tab: Payment Methods */}
        {activeTab === "payments" && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCreatePayment}
              className="lg:col-span-5 rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-5 space-y-3 h-fit"
            >
              <h3 className="text-base font-bold text-[#39ff14]">
                Nuevo Método de Pago
              </h3>
              <input
                type="text"
                required
                placeholder="Nombre (ej. Pago Móvil Banesco / Binance Pay)"
                value={newPayment.name}
                onChange={(e) => setNewPayment({ ...newPayment, name: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
              <select
                value={newPayment.type}
                onChange={(e) =>
                  setNewPayment({
                    ...newPayment,
                    type: e.target.value as PaymentMethodType,
                  })
                }
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              >
                <option value="pago_movil">Pago Móvil</option>
                <option value="binance">Binance Pay</option>
                <option value="zelle">Zelle</option>
                <option value="efectivo">Efectivo</option>
                <option value="otro">Otro</option>
              </select>
              <textarea
                required
                placeholder="Datos de cuenta (Banco, Cédula, Teléfono o Binance ID)"
                value={newPayment.account_details}
                onChange={(e) =>
                  setNewPayment({ ...newPayment, account_details: e.target.value })
                }
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                placeholder="Instrucciones adicionales para el cliente"
                value={newPayment.instructions}
                onChange={(e) =>
                  setNewPayment({ ...newPayment, instructions: e.target.value })
                }
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#39ff14] py-2.5 text-sm font-extrabold text-black"
              >
                Guardar Método de Pago
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {paymentMethods.map((pm) => (
                <div
                  key={pm.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-4"
                >
                  <div>
                    <h4 className="font-bold text-white text-sm">{pm.name}</h4>
                    <p className="whitespace-pre-line font-mono text-xs text-zinc-300 mt-1">
                      {pm.account_details}
                    </p>
                    {pm.instructions && (
                      <p className="text-xs text-zinc-500 mt-1">{pm.instructions}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleTogglePayment(pm)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        pm.is_active
                          ? "bg-[#39ff14]/20 text-[#39ff14]"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {pm.is_active ? "Activo" : "Inactivo"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePayment(pm.id)}
                      className="rounded-lg border border-zinc-800 p-2 text-zinc-400 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tab: Suppliers */}
        {activeTab === "suppliers" && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCreateSupplier}
              className="lg:col-span-5 rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-5 space-y-3 h-fit"
            >
              <h3 className="text-base font-bold text-[#39ff14] flex items-center gap-2">
                <Users className="h-4 w-4" /> Registrar Proveedor
              </h3>
              <input
                type="text"
                required
                placeholder="Nombre del proveedor"
                value={newSupplier.name}
                onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                placeholder="Teléfono / Contacto"
                value={newSupplier.contact_info}
                onChange={(e) =>
                  setNewSupplier({ ...newSupplier, contact_info: e.target.value })
                }
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
              <textarea
                placeholder="Notas (tiempos, garantías, precios)"
                value={newSupplier.notes}
                onChange={(e) => setNewSupplier({ ...newSupplier, notes: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#39ff14] py-2.5 text-sm font-extrabold text-black"
              >
                Guardar Proveedor
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {suppliers.map((s) => (
                <div
                  key={s.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-4"
                >
                  <div>
                    <h4 className="font-bold text-white text-sm">{s.name}</h4>
                    <p className="text-xs text-[#39ff14] mt-0.5">{s.contact_info}</p>
                    {s.notes && <p className="text-xs text-zinc-400 mt-1">{s.notes}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteSupplier(s.id)}
                    className="rounded-lg border border-zinc-800 p-2 text-zinc-400 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tab: Settings */}
        {activeTab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-lg rounded-2xl border border-[#1e2923] bg-[#0a0c0b] p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-[#39ff14]">
              Contacto Público de la Tienda
            </h3>
            <input
              type="text"
              placeholder="Nombre de la tienda"
              value={settingsForm.store_name}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, store_name: e.target.value })
              }
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white"
            />
            <input
              type="text"
              placeholder="WhatsApp / Teléfono (+58 412-...)"
              value={settingsForm.contact_phone}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, contact_phone: e.target.value })
              }
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white"
            />
            <input
              type="email"
              placeholder="Correo"
              value={settingsForm.contact_email}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, contact_email: e.target.value })
              }
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white"
            />
            <input
              type="text"
              placeholder="Instagram (@dropzenta)"
              value={settingsForm.instagram_handle}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, instagram_handle: e.target.value })
              }
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#39ff14] py-2.5 text-sm font-extrabold text-black"
            >
              Guardar Configuración
            </button>
          </form>
        )}
      </main>

      {/* Modal Ampliado: Stock por Producto */}
      {showStockModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 p-0 sm:p-4 backdrop-blur-md">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-[#1e2923] bg-[#0a0c0b] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#1e2923] px-5 py-4">
              <div>
                <h3 className="text-lg font-extrabold text-white">
                  Stock por Producto
                </h3>
                <p className="text-xs text-zinc-400">
                  {products.length} productos registrados ·{" "}
                  <span className="text-amber-400">
                    {products.filter((p) => p.stock <= (p.low_stock_threshold ?? 3)).length} con alerta
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowStockModal(false)}
                className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-bold text-zinc-200 hover:border-[#39ff14] hover:text-[#39ff14]"
              >
                Cerrar
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-b border-[#1e2923] px-5 py-3">
              <input
                type="search"
                placeholder="Buscar producto..."
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                className="flex-1 min-w-[180px] rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-[#39ff14] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setStockFilter("all")}
                className={`rounded-xl px-3 py-2 text-xs font-bold ${
                  stockFilter === "all"
                    ? "bg-[#39ff14] text-black"
                    : "border border-zinc-800 bg-zinc-900 text-zinc-300"
                }`}
              >
                Todos
              </button>
              <button
                type="button"
                onClick={() => setStockFilter("low")}
                className={`rounded-xl px-3 py-2 text-xs font-bold ${
                  stockFilter === "low"
                    ? "bg-amber-500 text-black"
                    : "border border-zinc-800 bg-zinc-900 text-amber-300"
                }`}
              >
                Stock Bajo
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {products
                .filter((p) =>
                  p.name.toLowerCase().includes(stockSearch.trim().toLowerCase())
                )
                .filter((p) =>
                  stockFilter === "low"
                    ? p.stock <= (p.low_stock_threshold ?? 3)
                    : true
                )
                .map((p) => {
                  const limit = p.low_stock_threshold ?? 3;
                  const isLow = p.stock <= limit;
                  return (
                    <div
                      key={p.id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                        isLow
                          ? "border-amber-500/40 bg-amber-500/5"
                          : "border-[#1e2923] bg-black/50"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={p.image_url || "/images/dropzenta-logo.jpg"}
                          alt={p.name}
                          className="h-12 w-12 rounded-xl object-cover border border-zinc-800 flex-shrink-0"
                        />
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-white truncate">
                            {p.name}
                          </h4>
                          <p className="text-[11px] text-zinc-400">
                            ${Number(p.price_usd).toFixed(2)} · Alerta ≤ {limit}
                            {isLow && (
                              <span className="ml-1.5 font-bold text-amber-400">
                                • Stock bajo
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdateStock(p, -1)}
                          className="h-8 w-8 rounded-lg border border-zinc-700 bg-zinc-900 font-bold text-white hover:border-[#39ff14]"
                        >
                          -
                        </button>
                        <span
                          className={`min-w-[52px] text-center text-sm font-black ${
                            isLow ? "text-amber-400" : "text-[#39ff14]"
                          }`}
                        >
                          {p.stock} uds
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateStock(p, 1)}
                          className="h-8 w-8 rounded-lg border border-zinc-700 bg-zinc-900 font-bold text-white hover:border-[#39ff14]"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
