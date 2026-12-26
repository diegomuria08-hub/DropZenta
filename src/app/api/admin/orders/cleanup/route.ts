import { NextRequest, NextResponse } from "next/server";
import { requireAdminOperator } from "@/backend/lib/admin-guard";
import { getSupabaseServerClient } from "@/backend/lib/supabase-server";

export async function DELETE(req: NextRequest) {
  const { errorResponse } = await requireAdminOperator();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("mode") ?? "completed"; // "completed" | "all"
    const supabase = getSupabaseServerClient();

    if (mode === "all") {
      // Deletes all orders (order_items cascades automatically)
      const { error } = await supabase
        .from("orders")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true, mode: "all" });
    }

    const { error } = await supabase
      .from("orders")
      .delete()
      .in("status", ["delivered", "cancelled"]);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, mode: "completed" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error vaciando pedidos";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
