import type { Order, Product, StoreSettings } from "@backend/types/database";

export type FinancePeriod = "today" | "last3days" | "all";

export interface RestockItemSummary {
  productId: string;
  name: string;
  imageUrl: string;
  currentStock: number;
  unitCostUsd: number;
  restockQty: number;
  subtotalUsd: number;
}

export interface SimpleFinanceSummary {
  period: FinancePeriod;
  ordersCount: number;
  grossRevenueUsd: number;
  investedSoldUsd: number;
  currentInventoryCostUsd: number;
  totalInvestedUsd: number;
  netProfitUsd: number;
  restockItems: RestockItemSummary[];
  totalRestockUsd: number;
  /** Dinero en caja después de pagar la reposición: Ventas - Reposición */
  cashAfterRestockUsd: number;
  /** Si cashAfterRestockUsd < 0, cuánto falta poner en total */
  outOfPocketTotalUsd: number;
  /** Cuánto le toca (o debe poner) a cada uno de los 3 socios en partes iguales */
  perPartnerUsd: number;
  partnerNames: [string, string, string];
}

const CARACAS_OFFSET_MS = -4 * 60 * 60 * 1000;

function getCaracasDayKey(date: Date): string {
  return new Date(date.getTime() + CARACAS_OFFSET_MS).toISOString().slice(0, 10);
}

function round2(n: number): number {
  return Number(n.toFixed(2));
}

export function computeSimpleFinance(
  orders: Array<
    Pick<Order, "total_usd" | "total_cost_usd" | "status" | "created_at">
  >,
  products: Array<
    Pick<Product, "id" | "name" | "image_url" | "stock" | "cost_usd" | "restock_qty">
  >,
  settings: Partial<StoreSettings> | null | undefined,
  period: FinancePeriod = "all",
  now: Date = new Date()
): SimpleFinanceSummary {
  const todayKey = getCaracasDayKey(now);
  const threeDaysAgoKey = getCaracasDayKey(
    new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)
  );

  let ordersCount = 0;
  let grossRevenueUsd = 0;
  let investedSoldUsd = 0;

  for (const order of orders) {
    if (order.status === "cancelled") continue;

    const orderDate = new Date(order.created_at);
    if (Number.isNaN(orderDate.getTime())) continue;
    const key = getCaracasDayKey(orderDate);

    if (period === "today" && key !== todayKey) continue;
    if (period === "last3days" && (key < threeDaysAgoKey || key > todayKey)) {
      continue;
    }

    grossRevenueUsd += Number(order.total_usd) || 0;
    investedSoldUsd += Number(order.total_cost_usd) || 0;
    ordersCount += 1;
  }

  let currentInventoryCostUsd = 0;
  let totalRestockUsd = 0;

  const restockItems: RestockItemSummary[] = products.map((p) => {
    const unitCost = Math.max(0, Number(p.cost_usd) || 0);
    const currentStock = Math.max(0, Number(p.stock) || 0);
    const restockQty = Math.max(0, Math.floor(Number(p.restock_qty ?? 0)));
    const subtotalUsd = round2(unitCost * restockQty);

    currentInventoryCostUsd += currentStock * unitCost;
    totalRestockUsd += subtotalUsd;

    return {
      productId: p.id,
      name: p.name,
      imageUrl: p.image_url || "/images/dropzenta-logo.jpg",
      currentStock,
      unitCostUsd: round2(unitCost),
      restockQty,
      subtotalUsd,
    };
  });

  const netProfitUsd = round2(grossRevenueUsd - investedSoldUsd);
  const totalInvestedUsd = round2(investedSoldUsd + currentInventoryCostUsd);
  const roundedRestock = round2(totalRestockUsd);

  // Caja real disponible después de pagar la reposición planificada
  const cashAfterRestockUsd = round2(grossRevenueUsd - roundedRestock);
  const outOfPocketTotalUsd =
    cashAfterRestockUsd < 0 ? round2(Math.abs(cashAfterRestockUsd)) : 0;
  const perPartnerUsd = round2(Math.abs(cashAfterRestockUsd) / 3);

  return {
    period,
    ordersCount,
    grossRevenueUsd: round2(grossRevenueUsd),
    investedSoldUsd: round2(investedSoldUsd),
    currentInventoryCostUsd: round2(currentInventoryCostUsd),
    totalInvestedUsd,
    netProfitUsd,
    restockItems,
    totalRestockUsd: roundedRestock,
    cashAfterRestockUsd,
    outOfPocketTotalUsd,
    perPartnerUsd,
    partnerNames: [
      settings?.partner_1_name?.trim() || "Diego",
      settings?.partner_2_name?.trim() || "Sebastian",
      settings?.partner_3_name?.trim() || "Operador 3",
    ],
  };
}
