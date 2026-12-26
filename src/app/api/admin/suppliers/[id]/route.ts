import { NextRequest, NextResponse } from "next/server";
import { requireAdminOperator } from "@/backend/lib/admin-guard";
import { encryptField } from "@/backend/lib/crypto";
import { mapSupplierFromDb } from "@/backend/lib/store-service";
import { getSupabaseServerClient } from "@/backend/lib/supabase-server";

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
    if (body.contact_info !== undefined) {
      const val = String(body.contact_info).trim();
      updates.contact_info = val ? encryptField(val) : "";
    }
    if (body.notes !== undefined) updates.notes = String(body.notes).trim();

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("suppliers")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ supplier: mapSupplierFromDb(data) });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error actualizando proveedor";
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
  const { error } = await supabase.from("suppliers").delete().eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
