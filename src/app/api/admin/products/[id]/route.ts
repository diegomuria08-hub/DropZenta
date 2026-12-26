import { NextRequest, NextResponse } from "next/server";
import { requireAdminOperator } from "@backend/lib/admin-guard";
import { getSupabaseServerClient } from "@backend/lib/supabase-server";
import { isValidCategory3D } from "@frontend/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminOperator();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const updates: Record<string, unknown> = {};

    if (body.name !== undefined) updates.name = String(body.name).trim();
    if (body.description !== undefined) updates.description = String(body.description).trim();
    if (body.category_3d !== undefined && isValidCategory3D(String(body.category_3d))) {
      updates.category_3d = body.category_3d;
    }
    if (body.price_usd !== undefined) updates.price_usd = Math.max(0, Number(body.price_usd));
    if (body.cost_usd !== undefined) updates.cost_usd = Math.max(0, Number(body.cost_usd));
    if (body.stock !== undefined) updates.stock = Math.max(0, Math.floor(Number(body.stock)));
    if (body.restock_qty !== undefined) {
      updates.restock_qty = Math.max(0, Math.floor(Number(body.restock_qty) || 0));
    }
    if (body.low_stock_threshold !== undefined) {
      updates.low_stock_threshold = Math.max(0, Math.floor(Number(body.low_stock_threshold)));
    }
    if (body.image_url !== undefined) updates.image_url = String(body.image_url).trim();
    if (body.gallery_images !== undefined) {
      updates.gallery_images = Array.isArray(body.gallery_images) ? body.gallery_images : [];
    }
    if (body.model_3d_url !== undefined) {
      updates.model_3d_url = body.model_3d_url ? String(body.model_3d_url).trim() : null;
    }
    if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);
    if (body.supplier_id !== undefined) updates.supplier_id = body.supplier_id || null;

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("products")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ product: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error actualizando producto";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminOperator();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from("products").delete().eq("id", id);

  if (error) {
    return NextResponse.json(
      { error: "No se pudo eliminar (puede tener pedidos asociados; desactívalo en su lugar)." },
      { status: 400 }
    );
  }
  return NextResponse.json({ ok: true });
}
