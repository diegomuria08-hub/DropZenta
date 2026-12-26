import type { Order, OrderStatus } from "@backend/types/database";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  dispatched: "Despachado",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

export function normalizeVePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, "");
  if (digits.startsWith("580")) {
    return `58${digits.slice(3)}`;
  }
  if (digits.startsWith("58")) {
    return digits;
  }
  if (digits.startsWith("0")) {
    return `58${digits.slice(1)}`;
  }
  return `58${digits}`;
}

export function buildOrderStatusWhatsAppMessage(order: Order): string {
  const firstName = order.customer_first_name;
  const code = order.order_code;
  const total = Number(order.total_usd).toFixed(2);
  const itemsText =
    order.items && order.items.length > 0
      ? order.items.map((i) => `${i.quantity}x ${i.product_name}`).join(", ")
      : "tu pedido";

  switch (order.status) {
    case "pending":
      return `Hola ${firstName}, recibimos tu pedido *${code}* en DropZenta (${itemsText}) por *$${total}*. Estamos verificando tu comprobante de pago (${order.payment_method_name}). ¡En breve te confirmamos!`;
    case "confirmed":
      return `¡Hola ${firstName}! Tu pago fue verificado ✅. Tu pedido *${code}* (${itemsText}) ya está *CONFIRMADO* y en preparación para ser despachado.`;
    case "dispatched":
      return `¡Hola ${firstName}! Tu pedido *${code}* (${itemsText}) ya fue *DESPACHADO* y va en camino a tu ubicación 🚚. Por favor mantente atento a tu teléfono.`;
    case "delivered":
      return `¡Hola ${firstName}! Confirmamos que tu pedido *${code}* (${itemsText}) fue *ENTREGADO* 🎉. ¡Gracias por comprar en DropZenta! Compra · Disfruta · Repite.`;
    case "cancelled":
      return `Hola ${firstName}, te informamos que tu pedido *${code}* (${itemsText}) fue *CANCELADO*. Si deseas información o realizar una nueva compra, escríbenos por aquí.`;
    default:
      return `Hola ${firstName}, te escribimos de DropZenta sobre tu pedido *${code}*.`;
  }
}

export function buildCustomerWhatsAppUrl(order: Order): string {
  const phone = normalizeVePhoneForWhatsApp(order.customer_phone);
  const message = buildOrderStatusWhatsAppMessage(order);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
