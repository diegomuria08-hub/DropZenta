import { NextRequest, NextResponse } from "next/server";
import { requireAdminOperator } from "@/backend/lib/admin-guard";
import { mapOrderFromDb } from "@/backend/lib/store-service";
import { getSupabaseServerClient } from "@/backend/lib/supabase-server";
import { isValidOrderStatus } from "@/shared/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { operator, errorResponse } = await requireAdminOperator();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const newStatus = String(body.status ?? "");

    if (!isValidOrderStatus(newStatus)) {
      return NextResponse.json({ error: "Estado de pedido inválido." }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase.rpc("update_order_status_atomic", {
      p_order_id: id,
      p_new_status: newStatus,
      p_handled_by: operator.name,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ order: mapOrderFromDb(data) });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error actualizando pedido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminOperator();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const supabase = getSupabaseServerClient();
    const { error } = await supabase.from("orders").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error eliminando pedido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
