import type { Category3D, OrderStatus, PaymentMethodType } from "@backend/types/database";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateVenezuelanPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, "");
  // Matches 0412/0414/0424/0416/0426xxxxxxx or +58412xxxxxxx or 58412xxxxxxx
  return /^(\+?58|0)?(412|414|424|416|426|2\d{2})\d{7}$/.test(cleaned);
}

export function validateVenezuelanIdDoc(idDoc: string): boolean {
  const cleaned = idDoc.replace(/[\s.\-]/g, "").toUpperCase();
  return /^[VEJ]?\d{6,9}$/.test(cleaned);
}

export function validateCustomerAge(age: number): boolean {
  return Number.isInteger(age) && age >= 10 && age <= 120;
}

export function validateCoordinates(
  lat: number | null | undefined,
  lng: number | null | undefined
): boolean {
  if (lat === null || lat === undefined || lng === null || lng === undefined) {
    return true; // Optional if manual address provided
  }
  if (Number.isNaN(lat) || Number.isNaN(lng)) return false;
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

export function validateImageFile(
  mimeType: string,
  sizeBytes: number
): { valid: boolean; error?: string } {
  if (!ALLOWED_IMAGE_TYPES.has(mimeType)) {
    return {
      valid: false,
      error: "Formato no soportado. Usa JPG, PNG o WebP.",
    };
  }
  if (sizeBytes <= 0 || sizeBytes > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: "La imagen supera el límite máximo de 5 MB.",
    };
  }
  return { valid: true };
}

export function isValidCategory3D(value: string): value is Category3D {
  return [
    "earphones_case",
    "phone_case",
    "perfume_bottle",
    "box_unboxing",
    "generic_showcase",
  ].includes(value);
}

export function inferCategory3DFromName(
  name: string,
  fallback: Category3D = "box_unboxing"
): Category3D {
  const n = name.toLowerCase();
  if (/(airpod|aud[ií]fon|auricular|earbud|earphone|headphone)/.test(n)) {
    return "earphones_case";
  }
  if (/(forro|funda|carcasa|case|protector)/.test(n)) {
    return "phone_case";
  }
  if (/(perfume|colonia|fragancia|splash|eau de)/.test(n)) {
    return "perfume_bottle";
  }
  return fallback;
}

export function isValidPaymentType(value: string): value is PaymentMethodType {
  return ["pago_movil", "binance", "zelle", "efectivo", "otro"].includes(value);
}

export function isValidOrderStatus(value: string): value is OrderStatus {
  return [
    "pending",
    "confirmed",
    "dispatched",
    "delivered",
    "cancelled",
  ].includes(value);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}
