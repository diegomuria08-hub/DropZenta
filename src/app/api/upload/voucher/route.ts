import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@backend/lib/supabase-server";
import { validateImageFile } from "@frontend/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No se recibió el archivo del comprobante." },
        { status: 400 }
      );
    }

    const check = validateImageFile(file.type, file.size);
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath = `vouchers/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const supabase = getSupabaseServerClient();
    const { error: uploadError } = await supabase.storage
      .from("payment-vouchers")
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Error subiendo comprobante: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: publicUrlData } = supabase.storage
      .from("payment-vouchers")
      .getPublicUrl(filePath);

    return NextResponse.json({ url: publicUrlData.publicUrl }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error interno";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
