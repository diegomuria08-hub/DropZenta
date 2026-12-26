import { NextRequest, NextResponse } from "next/server";
import { requireAdminOperator } from "@/backend/lib/admin-guard";
import { getSupabaseServerClient } from "@/backend/lib/supabase-server";

export async function PATCH(req: NextRequest) {
  const { errorResponse } = await requireAdminOperator();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const supabase = getSupabaseServerClient();

    const updates: Record<string, unknown> = { id: 1 };
    if (body.store_name !== undefined) updates.store_name = String(body.store_name).trim();
    if (body.contact_phone !== undefined) updates.contact_phone = String(body.contact_phone).trim();
    if (body.contact_email !== undefined) updates.contact_email = String(body.contact_email).trim();
    if (body.instagram_handle !== undefined) updates.instagram_handle = String(body.instagram_handle).trim();
    if (body.order_auto_delete_days !== undefined) {
      updates.order_auto_delete_days = Math.max(
        0,
        Math.floor(Number(body.order_auto_delete_days) || 0)
      );
    }

    const { data, error } = await supabase
      .from("store_settings")
      .upsert(updates)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ settings: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error guardando configuración";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
