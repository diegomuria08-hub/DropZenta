import crypto from "node:crypto";

const PREFIX = "enc:v1:";
const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

function resolveKey(explicitKey?: string): Buffer {
  const raw = explicitKey ?? process.env.ENCRYPTION_KEY;
  if (!raw || raw.trim().length === 0) {
    throw new Error("ENCRYPTION_KEY is not configured");
  }
  const trimmed = raw.trim();
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    return Buffer.from(trimmed, "hex");
  }
  return crypto.createHash("sha256").update(trimmed, "utf8").digest();
}

/**
 * Checks whether a string already carries the DropZenta single-layer encryption envelope.
 */
export function isEncrypted(value: string): boolean {
  if (!value || !value.startsWith(PREFIX)) return false;
  const parts = value.slice(PREFIX.length).split(":");
  return parts.length === 3 && parts.every((p) => p.length > 0);
}

/**
 * Encrypts plaintext with AES-256-GCM once.
 * If the input is already encrypted (`enc:v1:...`), returns it unchanged to prevent double encryption.
 */
export function encryptField(plaintext: string, explicitKey?: string): string {
  if (!plaintext) return "";
  if (isEncrypted(plaintext)) {
    return plaintext;
  }

  const key = resolveKey(explicitKey);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

/**
 * Decrypts a single-layer `enc:v1:` payload.
 * Returns plaintext unchanged if the value is not encrypted.
 */
export function decryptField(payload: string, explicitKey?: string): string {
  if (!payload) return "";
  if (!isEncrypted(payload)) {
    return payload;
  }

  const [ivB64, tagB64, dataB64] = payload.slice(PREFIX.length).split(":");
  const key = resolveKey(explicitKey);
  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(tagB64, "base64");
  const ciphertext = Buffer.from(dataB64, "base64");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString("utf8");
}
