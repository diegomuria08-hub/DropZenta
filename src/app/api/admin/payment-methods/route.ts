import { NextRequest, NextResponse } from "next/server";
import { requireAdminOperator } from "@/backend/lib/admin-guard";
import { encryptField } from "@/backend/lib/crypto";
import { mapPaymentMethodFromDb } from "@/backend/lib/store-service";
import { getSupabaseServerClient } from "@/backend/lib/supabase-server";
import { isValidPaymentType } from "@/shared/lib/validation";

export async function GET() {
  const { errorResponse } = await requireAdminOperator();
  if (errorResponse) return errorResponse;

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("payment_methods")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({
    paymentMethods: (data ?? []).map((row) => mapPaymentMethodFromDb(row)),
  });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireAdminOperator();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const accountDetails = String(body.account_details ?? "").trim();
    if (!name || !accountDetails) {
      return NextResponse.json(
        { error: "Nombre y datos de cuenta son obligatorios." },
        { status: 400 }
      );
    }

    const type = isValidPaymentType(String(body.type ?? ""))
      ? body.type
      : "pago_movil";

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("payment_methods")
      .insert({
        name,
        type,
        account_details_enc: encryptField(accountDetails),
        instructions: String(body.instructions ?? "").trim(),
        is_active: body.is_active !== false,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(
      { paymentMethod: mapPaymentMethodFromDb(data) },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error creando método de pago";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
