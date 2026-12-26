import { NextResponse } from "next/server";
import { requireAdminOperator } from "@/backend/lib/admin-guard";
import { computeAdminAnalytics } from "@/backend/lib/analytics";
import {
  mapOrderFromDb,
  mapPaymentMethodFromDb,
  mapSupplierFromDb,
} from "@/backend/lib/store-service";
import { getSupabaseServerClient } from "@/backend/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const { operator, errorResponse } = await requireAdminOperator();
  if (errorResponse) return errorResponse;

  try {
    const supabase = getSupabaseServerClient();

    // Auto-purge delivered/cancelled orders older than configured order_auto_delete_days
    const { data: settingsCheck } = await supabase
      .from("store_settings")
      .select("order_auto_delete_days")
      .eq("id", 1)
      .maybeSingle();

    const autoDays = Number(settingsCheck?.order_auto_delete_days ?? 0);
    if (autoDays > 0) {
      const cutoffIso = new Date(
        Date.now() - autoDays * 24 * 60 * 60 * 1000
      ).toISOString();
      await supabase
        .from("orders")
        .delete()
        .in("status", ["delivered", "cancelled"])
        .lt("created_at", cutoffIso);
    }

    const [productsRes, suppliersRes, paymentsRes, ordersRes, settingsRes] =
      await Promise.all([
        supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("suppliers")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("payment_methods")
          .select("*")
          .order("created_at", { ascending: true }),
        supabase
          .from("orders")
          .select("*, order_items(*)")
          .order("created_at", { ascending: false }),
        supabase.from("store_settings").select("*").eq("id", 1).maybeSingle(),
      ]);

    if (productsRes.error) throw productsRes.error;
    if (suppliersRes.error) throw suppliersRes.error;
    if (paymentsRes.error) throw paymentsRes.error;
    if (ordersRes.error) throw ordersRes.error;
    if (settingsRes.error) throw settingsRes.error;

    const products = productsRes.data ?? [];
    const suppliers = (suppliersRes.data ?? []).map((row) =>
      mapSupplierFromDb(row)
    );
    const paymentMethods = (paymentsRes.data ?? []).map((row) =>
      mapPaymentMethodFromDb(row)
    );
    const orders = (ordersRes.data ?? []).map((row) => mapOrderFromDb(row));
    const analytics = computeAdminAnalytics(orders, products);

    return NextResponse.json({
      operator,
      products,
      suppliers,
      paymentMethods,
      orders,
      settings: settingsRes.data,
      analytics,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error cargando panel";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
