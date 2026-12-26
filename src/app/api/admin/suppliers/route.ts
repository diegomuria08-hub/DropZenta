import { NextRequest, NextResponse } from "next/server";
import { requireAdminOperator } from "@/backend/lib/admin-guard";
import { encryptField } from "@/backend/lib/crypto";
import { mapSupplierFromDb } from "@/backend/lib/store-service";
import { getSupabaseServerClient } from "@/backend/lib/supabase-server";

export async function GET() {
  const { errorResponse } = await requireAdminOperator();
  if (errorResponse) return errorResponse;

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("suppliers")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({
    suppliers: (data ?? []).map((row) => mapSupplierFromDb(row)),
  });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireAdminOperator();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    if (!name) {
      return NextResponse.json({ error: "Nombre del proveedor requerido." }, { status: 400 });
    }

    const contactInfo = String(body.contact_info ?? "").trim();
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("suppliers")
      .insert({
        name,
        contact_info: contactInfo ? encryptField(contactInfo) : "",
        notes: String(body.notes ?? "").trim(),
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ supplier: mapSupplierFromDb(data) }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error creando proveedor";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
