import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/backend/lib/supabase-server";
import { mapPaymentMethodFromDb } from "@/backend/lib/store-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = getSupabaseServerClient();

    const [productsRes, paymentsRes, settingsRes] = await Promise.all([
      supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false }),
      supabase
        .from("payment_methods")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: true }),
      supabase.from("store_settings").select("*").eq("id", 1).maybeSingle(),
    ]);

    if (productsRes.error) throw productsRes.error;
    if (paymentsRes.error) throw paymentsRes.error;
    if (settingsRes.error) throw settingsRes.error;

    const paymentMethods = (paymentsRes.data ?? []).map((row) =>
      mapPaymentMethodFromDb(row)
    );

    const publicProducts = (productsRes.data ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      category_3d: p.category_3d,
      price_usd: p.price_usd,
      stock: p.stock,
      image_url: p.image_url,
      gallery_images: Array.isArray(p.gallery_images) ? p.gallery_images : [],
      model_3d_url: p.model_3d_url ?? null,
    }));

    return NextResponse.json({
      products: publicProducts,
      paymentMethods,
      settings: settingsRes.data ?? {
        id: 1,
        store_name: "DropZenta",
        contact_phone: "+58 04243580005",
        contact_email: "ventas@dropzenta.com",
        instagram_handle: "@dropzenta",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error cargando tienda";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
