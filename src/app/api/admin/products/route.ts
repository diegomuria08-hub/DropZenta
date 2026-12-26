import { NextRequest, NextResponse } from "next/server";
import { requireAdminOperator } from "@/backend/lib/admin-guard";
import { getSupabaseServerClient } from "@/backend/lib/supabase-server";
import { inferCategory3DFromName, isValidCategory3D, slugify } from "@/shared/lib/validation";

export async function GET() {
  const { errorResponse } = await requireAdminOperator();
  if (errorResponse) return errorResponse;

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ products: data });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireAdminOperator();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    if (!name) {
      return NextResponse.json(
        { error: "El nombre del producto es obligatorio." },
        { status: 400 }
      );
    }

    const category_3d = isValidCategory3D(String(body.category_3d ?? ""))
      ? (body.category_3d as ReturnType<typeof inferCategory3DFromName>)
      : inferCategory3DFromName(name, "box_unboxing");
    const price_usd = Number(body.price_usd ?? 0);
    const cost_usd = Number(body.cost_usd ?? 0);
    const stock = Math.max(0, Math.floor(Number(body.stock ?? 0)));
    const low_stock_threshold = Math.max(0, Math.floor(Number(body.low_stock_threshold ?? 3)));

    if (price_usd < 0 || cost_usd < 0 || Number.isNaN(price_usd) || Number.isNaN(cost_usd)) {
      return NextResponse.json(
        { error: "Precio y costo deben ser valores válidos." },
        { status: 400 }
      );
    }

    const slug = `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`;
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("products")
      .insert({
        name,
        slug,
        description: String(body.description ?? "").trim(),
        category_3d,
        price_usd,
        cost_usd,
        stock,
        low_stock_threshold,
        image_url: String(body.image_url ?? "/images/dropzenta-logo.jpg").trim(),
        gallery_images: Array.isArray(body.gallery_images) ? body.gallery_images : [],
        model_3d_url: body.model_3d_url ? String(body.model_3d_url).trim() : null,
        is_active: body.is_active !== false,
        supplier_id: body.supplier_id || null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ product: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error creando producto";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
