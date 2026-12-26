import { NextRequest, NextResponse } from "next/server";
import { requireAdminOperator } from "@backend/lib/admin-guard";
import { getSupabaseServerClient } from "@backend/lib/supabase-server";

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
    if (body.batch_reinvestment_target_usd !== undefined) {
      updates.batch_reinvestment_target_usd = Math.max(
        0,
        Number(body.batch_reinvestment_target_usd) || 0
      );
    }
    if (body.reinvestment_percent !== undefined) {
      updates.reinvestment_percent = Math.min(
        100,
        Math.max(0, Number(body.reinvestment_percent) || 0)
      );
    }
    if (body.partner_1_name !== undefined) {
      updates.partner_1_name = String(body.partner_1_name).trim() || "Diego";
    }
    if (body.partner_2_name !== undefined) {
      updates.partner_2_name = String(body.partner_2_name).trim() || "Sebastian";
    }
    if (body.partner_3_name !== undefined) {
      updates.partner_3_name = String(body.partner_3_name).trim() || "Operador 3";
    }
    if (body.partner_1_pct !== undefined) {
      updates.partner_1_pct = Math.min(100, Math.max(0, Number(body.partner_1_pct) || 0));
    }
    if (body.partner_2_pct !== undefined) {
      updates.partner_2_pct = Math.min(100, Math.max(0, Number(body.partner_2_pct) || 0));
    }
    if (body.partner_3_pct !== undefined) {
      updates.partner_3_pct = Math.min(100, Math.max(0, Number(body.partner_3_pct) || 0));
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
