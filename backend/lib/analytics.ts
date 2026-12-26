import type { AdminAnalytics, Order, Product } from "@backend/types/database";

const CARACAS_OFFSET_MS = -4 * 60 * 60 * 1000; // America/Caracas (UTC-4)

function getCaracasDayKey(date: Date): string {
  const shifted = new Date(date.getTime() + CARACAS_OFFSET_MS);
  return shifted.toISOString().slice(0, 10);
}

/**
 * Computes daily (today) and trailing 3-day sales & profit in America/Caracas time,
 * excluding cancelled orders.
 */
export function computeAdminAnalytics(
  orders: Array<Pick<Order, "total_usd" | "total_cost_usd" | "profit_usd" | "status" | "created_at">>,
  products: Array<Pick<Product, "stock" | "is_active" | "low_stock_threshold">>,
  now: Date = new Date()
): AdminAnalytics {
  const todayKey = getCaracasDayKey(now);
  const threeDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
  const threeDayMinKey = getCaracasDayKey(threeDaysAgo);

  let todaySalesUsd = 0;
  let todayProfitUsd = 0;
  let todayOrdersCount = 0;
  let last3DaysSalesUsd = 0;
  let last3DaysProfitUsd = 0;
  let last3DaysOrdersCount = 0;

  for (const order of orders) {
    if (order.status === "cancelled") continue;

    const orderDate = new Date(order.created_at);
    if (Number.isNaN(orderDate.getTime())) continue;

    const orderDayKey = getCaracasDayKey(orderDate);
    const total = Number(order.total_usd) || 0;
    const profit =
      typeof order.profit_usd === "number"
        ? order.profit_usd
        : total - (Number(order.total_cost_usd) || 0);

    if (orderDayKey === todayKey) {
      todaySalesUsd += total;
      todayProfitUsd += profit;
      todayOrdersCount += 1;
    }

    if (orderDayKey >= threeDayMinKey && orderDayKey <= todayKey) {
      last3DaysSalesUsd += total;
      last3DaysProfitUsd += profit;
      last3DaysOrdersCount += 1;
    }
  }

  const lowStockCount = products.filter(
    (p) => p.is_active && p.stock <= (p.low_stock_threshold ?? 3)
  ).length;

  return {
    todaySalesUsd: Number(todaySalesUsd.toFixed(2)),
    todayProfitUsd: Number(todayProfitUsd.toFixed(2)),
    todayOrdersCount,
    last3DaysSalesUsd: Number(last3DaysSalesUsd.toFixed(2)),
    last3DaysProfitUsd: Number(last3DaysProfitUsd.toFixed(2)),
    last3DaysOrdersCount,
    lowStockCount,
  };
}
