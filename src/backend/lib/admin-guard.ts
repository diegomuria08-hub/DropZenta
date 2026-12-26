import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifySessionToken } from "@/backend/lib/auth";
import type { AdminOperator } from "@/shared/types/database";

export async function requireAdminOperator(): Promise<
  { operator: AdminOperator; errorResponse?: never } | { operator?: never; errorResponse: NextResponse }
> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const operator = verifySessionToken(token);

  if (!operator) {
    return {
      errorResponse: NextResponse.json(
        { error: "No autorizado. Inicia sesión como administrador." },
        { status: 401 }
      ),
    };
  }

  return { operator };
}
