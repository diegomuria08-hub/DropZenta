import { NextRequest, NextResponse } from "next/server";
import { requireAdminOperator } from "@/backend/lib/admin-guard";
import { encryptField } from "@/backend/lib/crypto";
import { mapPaymentMethodFromDb } from "@/backend/lib/store-service";
import { getSupabaseServerClient } from "@/backend/lib/supabase-server";
import { isValidPaymentType } from "@/shared/lib/validation";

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
    if (body.type !== undefined && isValidPaymentType(String(body.type))) {
      updates.type = body.type;
    }
    if (body.account_details !== undefined) {
      updates.account_details_enc = encryptField(String(body.account_details).trim());
    }
    if (body.instructions !== undefined) {
      updates.instructions = String(body.instructions).trim();
    }
    if (body.is_active !== undefined) {
      updates.is_active = Boolean(body.is_active);
    }

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("payment_methods")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ paymentMethod: mapPaymentMethodFromDb(data) });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error actualizando método de pago";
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
  const { error } = await supabase.from("payment_methods").delete().eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
