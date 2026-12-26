import { NextRequest, NextResponse } from "next/server";
import { requireAdminOperator } from "@backend/lib/admin-guard";
import { getSupabaseServerClient } from "@backend/lib/supabase-server";

const MAX_MODEL_SIZE_BYTES = 30 * 1024 * 1024; // 30 MB

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireAdminOperator();
  if (errorResponse) return errorResponse;

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No se recibió el archivo del modelo 3D." },
        { status: 400 }
      );
    }

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (ext !== "glb" && ext !== "gltf") {
      return NextResponse.json(
        { error: "Formato inválido. Sube un archivo .glb o .gltf." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_MODEL_SIZE_BYTES) {
      return NextResponse.json(
        { error: "El modelo 3D supera el límite máximo de 30 MB." },
        { status: 400 }
      );
    }

    const filePath = `models/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const contentType =
      ext === "glb" ? "model/gltf-binary" : "model/gltf+json";

    const supabase = getSupabaseServerClient();
    const { error: uploadError } = await supabase.storage
      .from("product-models")
      .upload(filePath, buffer, {
        contentType,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Error subiendo modelo 3D: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: publicUrlData } = supabase.storage
      .from("product-models")
      .getPublicUrl(filePath);

    return NextResponse.json({ url: publicUrlData.publicUrl }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error interno";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
