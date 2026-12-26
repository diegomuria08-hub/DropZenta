import { decryptField, encryptField } from "@backend/lib/crypto";
import type { Order, PaymentMethod, Supplier } from "@backend/types/database";

export function generateOrderCode(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `DZ-${y}${m}${d}-${rand}`;
}

export function mapPaymentMethodFromDb(
  row: Record<string, unknown>,
  encryptionKey?: string
): PaymentMethod {
  return {
    id: String(row.id),
    name: String(row.name),
    type: row.type as PaymentMethod["type"],
    account_details: decryptField(
      String(row.account_details_enc ?? ""),
      encryptionKey
    ),
    instructions: String(row.instructions ?? ""),
    is_active: Boolean(row.is_active),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export function mapSupplierFromDb(
  row: Record<string, unknown>,
  encryptionKey?: string
): Supplier {
  return {
    id: String(row.id),
    name: String(row.name),
    contact_info: decryptField(String(row.contact_info ?? ""), encryptionKey),
    notes: String(row.notes ?? ""),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export function mapOrderFromDb(
  row: Record<string, unknown>,
  encryptionKey?: string
): Order {
  return {
    id: String(row.id),
    order_code: String(row.order_code),
    customer_first_name: String(row.customer_first_name),
    customer_last_name: String(row.customer_last_name),
    customer_phone: decryptField(
      String(row.customer_phone_enc ?? ""),
      encryptionKey
    ),
    customer_id_doc: decryptField(
      String(row.customer_id_doc_enc ?? ""),
      encryptionKey
    ),
    customer_age:
      row.customer_age !== null && row.customer_age !== undefined
        ? Number(row.customer_age)
        : null,
    delivery_lat:
      row.delivery_lat !== null && row.delivery_lat !== undefined
        ? Number(row.delivery_lat)
        : null,
    delivery_lng:
      row.delivery_lng !== null && row.delivery_lng !== undefined
        ? Number(row.delivery_lng)
        : null,
    delivery_address: decryptField(
      String(row.delivery_address_enc ?? ""),
      encryptionKey
    ),
    payment_method_id: row.payment_method_id ? String(row.payment_method_id) : null,
    payment_method_name: String(row.payment_method_name ?? ""),
    voucher_url: String(row.voucher_url ?? ""),
    total_usd: Number(row.total_usd ?? 0),
    total_cost_usd: Number(row.total_cost_usd ?? 0),
    profit_usd: Number(row.profit_usd ?? 0),
    status: row.status as Order["status"],
    handled_by: String(row.handled_by ?? ""),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    items: Array.isArray(row.order_items)
      ? (row.order_items as Order["items"])
      : undefined,
  };
}

export function prepareEncryptedOrderFields(
  input: { customerPhone: string; customerIdDoc?: string; deliveryAddress: string },
  encryptionKey?: string
) {
  return {
    customer_phone_enc: encryptField(input.customerPhone.trim(), encryptionKey),
    customer_id_doc_enc: encryptField(
      (input.customerIdDoc ?? "").trim(),
      encryptionKey
    ),
    delivery_address_enc: encryptField(
      (input.deliveryAddress ?? "").trim(),
      encryptionKey
    ),
  };
}
