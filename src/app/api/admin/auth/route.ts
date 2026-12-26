import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  verifyAdminCredential,
} from "@/backend/lib/auth";
import { requireAdminOperator } from "@/backend/lib/admin-guard";

export async function GET() {
  const { operator, errorResponse } = await requireAdminOperator();
  if (errorResponse) return errorResponse;
  return NextResponse.json({ operator });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { password?: string };
    const operator = verifyAdminCredential(body.password ?? "");

    if (!operator) {
      return NextResponse.json(
        { error: "Credencial de administrador inválida." },
        { status: 401 }
      );
    }

    const token = createSessionToken(operator);
    const res = NextResponse.json({ operator }, { status: 200 });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error de autenticación";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
