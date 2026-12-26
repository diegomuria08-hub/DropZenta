import crypto from "node:crypto";
import type { AdminOperator } from "@/shared/types/database";

export const ADMIN_COOKIE_NAME = "dz_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

interface SessionPayload {
  id: AdminOperator["id"];
  name: string;
  exp: number;
}

function getSessionSecret(explicitSecret?: string): string {
  const secret =
    explicitSecret ?? process.env.SESSION_SECRET ?? process.env.ENCRYPTION_KEY;
  if (!secret || secret.trim().length === 0) {
    throw new Error("SESSION_SECRET or ENCRYPTION_KEY must be configured");
  }
  return secret.trim();
}

function safeCompare(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Verifies an admin password against the configured environment credentials:
 * Diego_Admin, Admin_Sebastian, and Admin_3.
 */
export function verifyAdminCredential(
  password: string,
  env: Record<string, string | undefined> = process.env
): AdminOperator | null {
  if (!password || password.trim().length === 0) return null;

  const candidates: Array<{ envKey: string; operator: AdminOperator }> = [
    { envKey: "Diego_Admin", operator: { id: "diego", name: "Diego" } },
    { envKey: "Admin_Sebastian", operator: { id: "sebastian", name: "Sebastian" } },
    { envKey: "Admin_3", operator: { id: "admin3", name: "Operador 3" } },
  ];

  for (const candidate of candidates) {
    const expected = env[candidate.envKey];
    if (expected && expected.trim().length > 0 && safeCompare(password, expected)) {
      return candidate.operator;
    }
  }

  return null;
}

export function createSessionToken(
  operator: AdminOperator,
  explicitSecret?: string,
  nowSeconds = Math.floor(Date.now() / 1000)
): string {
  const payload: SessionPayload = {
    id: operator.id,
    name: operator.name,
    exp: nowSeconds + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret(explicitSecret))
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined | null,
  explicitSecret?: string,
  nowSeconds = Math.floor(Date.now() / 1000)
): AdminOperator | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;

  try {
    const expectedSig = crypto
      .createHmac("sha256", getSessionSecret(explicitSecret))
      .update(encoded)
      .digest("base64url");

    if (!safeCompare(providedSig, expectedSig)) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;

    if (!payload.id || !payload.name || typeof payload.exp !== "number") {
      return null;
    }
    if (payload.exp < nowSeconds) {
      return null;
    }

    return { id: payload.id, name: payload.name };
  } catch {
    return null;
  }
}
