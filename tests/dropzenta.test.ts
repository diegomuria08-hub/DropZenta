import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { decryptField, encryptField, isEncrypted } from "@backend/lib/crypto";
import {
  createSessionToken,
  verifyAdminCredential,
  verifySessionToken,
} from "@backend/lib/auth";
import {
  isValidCategory3D,
  isValidOrderStatus,
  validateCoordinates,
  validateImageFile,
  validateVenezuelanPhone,
} from "@frontend/lib/validation";
import { computeAdminAnalytics } from "@backend/lib/analytics";
import { computeSimpleFinance } from "@backend/lib/finance";
import {
  generateOrderCode,
  mapOrderFromDb,
  mapPaymentMethodFromDb,
  mapSupplierFromDb,
  prepareEncryptedOrderFields,
} from "@backend/lib/store-service";
import {
  buildCustomerWhatsAppUrl,
  buildOrderStatusWhatsAppMessage,
  normalizeVePhoneForWhatsApp,
} from "@frontend/lib/whatsapp";

const TEST_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const TEST_SECRET = "dropzenta-test-session-secret";

describe("DropZenta Core Services & APIs (12 Tests)", () => {
  beforeEach(() => {
    process.env.ENCRYPTION_KEY = TEST_KEY;
    process.env.SESSION_SECRET = TEST_SECRET;
    process.env.Diego_Admin = "diego-pass-123";
    process.env.Admin_Sebastian = "sebas-pass-456";
    process.env.Admin_3 = "op3-pass-789";
  });

  // 1. Encryption & Decryption round-trip
  it("1. encryptField and decryptField perform AES-256-GCM round-trip", () => {
    const plain = "0412-9876543 | Pago Móvil Banesco V-12345678";
    const encrypted = encryptField(plain, TEST_KEY);
    expect(isEncrypted(encrypted)).toBe(true);
    expect(encrypted).not.toContain(plain);
    expect(decryptField(encrypted, TEST_KEY)).toBe(plain);
  });

  // 2. Single-layer encryption guard (prevents double encryption)
  it("2. encryptField prevents double encryption on already encrypted values", () => {
    const plain = "Av. Bolívar Norte, Valencia";
    const once = encryptField(plain, TEST_KEY);
    const twice = encryptField(once, TEST_KEY);
    expect(twice).toBe(once);
    expect(decryptField(twice, TEST_KEY)).toBe(plain);
  });

  // 3. Multi-admin credential verification
  it("3. verifyAdminCredential authenticates Diego_Admin, Admin_Sebastian, and Admin_3", () => {
    expect(verifyAdminCredential("diego-pass-123")?.name).toBe("Diego");
    expect(verifyAdminCredential("sebas-pass-456")?.name).toBe("Sebastian");
    expect(verifyAdminCredential("op3-pass-789")?.name).toBe("Operador 3");
    expect(verifyAdminCredential("wrong-pass")).toBeNull();
  });

  // 4. Signed session cookie token verification & tamper/expiry rejection
  it("4. createSessionToken and verifySessionToken reject tampering and expiration", () => {
    const now = 1_700_000_000;
    const token = createSessionToken({ id: "diego", name: "Diego" }, TEST_SECRET, now);
    expect(verifySessionToken(token, TEST_SECRET, now + 60)).toEqual({
      id: "diego",
      name: "Diego",
    });
    expect(verifySessionToken(`${token}tamper`, TEST_SECRET, now + 60)).toBeNull();
    expect(verifySessionToken(token, TEST_SECRET, now + 60 * 60 * 24)).toBeNull();
  });

  // 5. Venezuelan phone validation
  it("5. validateVenezuelanPhone accepts valid VE mobile numbers and rejects invalid ones", () => {
    expect(validateVenezuelanPhone("0412-5551234")).toBe(true);
    expect(validateVenezuelanPhone("+58 424 5551234")).toBe(true);
    expect(validateVenezuelanPhone("04161234567")).toBe(true);
    expect(validateVenezuelanPhone("12345")).toBe(false);
    expect(validateVenezuelanPhone("0999-1234567")).toBe(false);
  });

  // 6. GPS coordinate validation
  it("6. validateCoordinates validates lat/lng ranges properly", () => {
    expect(validateCoordinates(10.4806, -66.9036)).toBe(true); // Caracas
    expect(validateCoordinates(null, null)).toBe(true);
    expect(validateCoordinates(95, -66)).toBe(false);
    expect(validateCoordinates(10, -200)).toBe(false);
  });

  // 7. Image upload validation (MIME + 5MB limit)
  it("7. validateImageFile enforces JPG/PNG/WebP and 5MB size limit", () => {
    expect(validateImageFile("image/jpeg", 1024 * 500).valid).toBe(true);
    expect(validateImageFile("image/png", 1024 * 1024).valid).toBe(true);
    expect(validateImageFile("application/pdf", 1024).valid).toBe(false);
    expect(validateImageFile("image/webp", 6 * 1024 * 1024).valid).toBe(false);
    expect(isValidCategory3D("earphones_case")).toBe(true);
    expect(isValidOrderStatus("confirmed")).toBe(true);
  });

  // 8. Daily & trailing 3-day sales and profit calculation
  it("8. computeAdminAnalytics calculates today and 3-day sales & profit excluding cancelled", () => {
    const now = new Date("2026-12-25T16:00:00Z"); // 12:00 PM Caracas
    const orders = [
      {
        total_usd: 35,
        total_cost_usd: 18,
        profit_usd: 17,
        status: "confirmed" as const,
        created_at: "2026-12-25T15:00:00Z", // Today
      },
      {
        total_usd: 70,
        total_cost_usd: 36,
        profit_usd: 34,
        status: "delivered" as const,
        created_at: "2026-12-23T15:00:00Z", // 2 days ago (within 3-day window)
      },
      {
        total_usd: 35,
        total_cost_usd: 18,
        profit_usd: 17,
        status: "cancelled" as const, // Excluded
        created_at: "2026-12-25T14:00:00Z",
      },
      {
        total_usd: 100,
        total_cost_usd: 50,
        profit_usd: 50,
        status: "confirmed" as const,
        created_at: "2026-12-10T15:00:00Z", // Older than 3 days
      },
    ];
    const products = [{ stock: 2, is_active: true }, { stock: 6, is_active: true }];

    const result = computeAdminAnalytics(orders, products, now);
    expect(result.todaySalesUsd).toBe(35);
    expect(result.todayProfitUsd).toBe(17);
    expect(result.todayOrdersCount).toBe(1);
    expect(result.last3DaysSalesUsd).toBe(105);
    expect(result.last3DaysProfitUsd).toBe(51);
    expect(result.last3DaysOrdersCount).toBe(2);
    expect(result.lowStockCount).toBe(1);
  });

  // 9. Store service encrypted mapping for Orders, PaymentMethods, Suppliers
  it("9. store-service maps and decrypts Order, PaymentMethod, and Supplier records cleanly", () => {
    const encFields = prepareEncryptedOrderFields(
      { customerPhone: "0414-1112233", deliveryAddress: "Maracaibo, Zulia" },
      TEST_KEY
    );
    expect(isEncrypted(encFields.customer_phone_enc)).toBe(true);

    const mappedOrder = mapOrderFromDb(
      {
        id: "ord-1",
        order_code: generateOrderCode(),
        customer_first_name: "Carlos",
        customer_last_name: "Pérez",
        customer_phone_enc: encFields.customer_phone_enc,
        delivery_lat: 10.654,
        delivery_lng: -71.612,
        delivery_address_enc: encFields.delivery_address_enc,
        payment_method_id: "pm-1",
        payment_method_name: "Pago Móvil",
        voucher_url: "https://example.com/v.jpg",
        total_usd: 35,
        total_cost_usd: 18,
        profit_usd: 17,
        status: "pending",
        handled_by: "Diego",
        created_at: "2026-12-25T10:00:00Z",
        updated_at: "2026-12-25T10:00:00Z",
      },
      TEST_KEY
    );
    expect(mappedOrder.customer_phone).toBe("0414-1112233");
    expect(mappedOrder.delivery_address).toBe("Maracaibo, Zulia");

    const mappedPm = mapPaymentMethodFromDb(
      {
        id: "pm-1",
        name: "Pago Móvil",
        type: "pago_movil",
        account_details_enc: encryptField("0412-0001122 V-20123456 0134", TEST_KEY),
        instructions: "Enviar captura",
        is_active: true,
        created_at: "",
        updated_at: "",
      },
      TEST_KEY
    );
    expect(mappedPm.account_details).toBe("0412-0001122 V-20123456 0134");

    const mappedSup = mapSupplierFromDb(
      {
        id: "sup-1",
        name: "Zenta Imports",
        contact_info: encryptField("+58 424-9998877", TEST_KEY),
        notes: "Lote 6 AirPods",
        created_at: "",
        updated_at: "",
      },
      TEST_KEY
    );
    expect(mappedSup.contact_info).toBe("+58 424-9998877");
  });

  // 10. API route test: POST /api/admin/auth
  it("10. POST /api/admin/auth issues session cookie for valid multi-admin credentials", async () => {
    const { POST } = await import("@/app/api/admin/auth/route");

    const badReq = new NextRequest("http://localhost/api/admin/auth", {
      method: "POST",
      body: JSON.stringify({ password: "bad" }),
    });
    const badRes = await POST(badReq);
    expect(badRes.status).toBe(401);

    const goodReq = new NextRequest("http://localhost/api/admin/auth", {
      method: "POST",
      body: JSON.stringify({ password: "sebas-pass-456" }),
    });
    const goodRes = await POST(goodReq);
    expect(goodRes.status).toBe(200);
    const json = await goodRes.json();
    expect(json.operator.name).toBe("Sebastian");
    expect(goodRes.cookies.get("dz_admin_session")?.value).toBeTruthy();
  });

  // 11. API route test: GET /api/admin/dashboard blocks unauthenticated access
  it("11. GET /api/admin/dashboard rejects unauthenticated requests with 401", async () => {
    vi.resetModules();
    vi.doMock("next/headers", () => ({
      cookies: async () => ({ get: () => undefined }),
    }));
    const { GET } = await import("@/app/api/admin/dashboard/route");
    const res = await GET();
    expect(res.status).toBe(401);
    vi.doUnmock("next/headers");
  });

  // 12. API route test: POST /api/orders validates input and handles atomic stock conflict (409)
  it("12. POST /api/orders validates Venezuelan phone and returns 409 on stock depletion", async () => {
    vi.resetModules();
    vi.doMock("@backend/lib/supabase-server", () => ({
      getSupabaseServerClient: () => ({
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: "pm-1", name: "Pago Móvil", is_active: true },
                error: null,
              }),
            }),
          }),
        }),
        rpc: async () => ({
          data: null,
          error: { message: "Stock insuficiente para AirPods Pro (disponible: 0)" },
        }),
      }),
    }));

    const { POST } = await import("@/app/api/orders/route");

    const invalidPhoneReq = new NextRequest("http://localhost/api/orders", {
      method: "POST",
      body: JSON.stringify({
        customerFirstName: "Ana",
        customerLastName: "Gómez",
        customerIdDoc: "V-12345678",
        customerAge: 24,
        customerPhone: "123",
        paymentMethodId: "pm-1",
        voucherUrl: "https://example.com/v.jpg",
        items: [{ productId: "prod-1", quantity: 1 }],
      }),
    });
    const invalidRes = await POST(invalidPhoneReq);
    expect(invalidRes.status).toBe(400);

    const stockConflictReq = new NextRequest("http://localhost/api/orders", {
      method: "POST",
      body: JSON.stringify({
        customerFirstName: "Ana",
        customerLastName: "Gómez",
        customerIdDoc: "V-12345678",
        customerAge: 24,
        customerPhone: "0412-5559988",
        deliveryLat: 10.48,
        deliveryLng: -66.9,
        paymentMethodId: "pm-1",
        voucherUrl: "https://example.com/v.jpg",
        items: [{ productId: "prod-1", quantity: 2 }],
      }),
    });
    const conflictRes = await POST(stockConflictReq);
    expect(conflictRes.status).toBe(409);

    vi.doUnmock("@backend/lib/supabase-server");
  });

  // 13. WhatsApp order status notification messages & VE phone normalization
  it("13. whatsapp helper formats VE phone and distinct status messages per phase", () => {
    expect(normalizeVePhoneForWhatsApp("0412-142-2167")).toBe("584121422167");
    expect(normalizeVePhoneForWhatsApp("+58 04243580005")).toBe("584243580005");

    const baseOrder = {
      id: "ord-1",
      order_code: "DZ-20261225-4624",
      customer_first_name: "Maria",
      customer_last_name: "Flores",
      customer_phone: "0412-142-2167",
      delivery_lat: null,
      delivery_lng: null,
      delivery_address: "",
      payment_method_id: null,
      payment_method_name: "Binance (USDT)",
      voucher_url: "",
      total_usd: 22,
      total_cost_usd: 6.47,
      profit_usd: 15.53,
      status: "dispatched" as const,
      handled_by: "Diego",
      created_at: "2026-12-25T10:00:00Z",
      updated_at: "2026-12-25T10:00:00Z",
      items: [
        {
          id: "i1",
          order_id: "ord-1",
          product_id: "p1",
          product_name: "Airpods Pro 2",
          quantity: 1,
          unit_price_usd: 22,
          unit_cost_usd: 6.47,
        },
      ],
    };

    const msgPending = buildOrderStatusWhatsAppMessage({ ...baseOrder, status: "pending" });
    const msgConfirmed = buildOrderStatusWhatsAppMessage({ ...baseOrder, status: "confirmed" });
    const msgDispatched = buildOrderStatusWhatsAppMessage({ ...baseOrder, status: "dispatched" });
    const msgDelivered = buildOrderStatusWhatsAppMessage({ ...baseOrder, status: "delivered" });
    const msgCancelled = buildOrderStatusWhatsAppMessage({ ...baseOrder, status: "cancelled" });

    expect(new Set([msgPending, msgConfirmed, msgDispatched, msgDelivered, msgCancelled]).size).toBe(5);
    expect(msgDispatched).toContain("DESPACHADO");
    expect(buildCustomerWhatsAppUrl(baseOrder)).toContain("https://wa.me/584121422167?text=");
  });

  // 14. Simple dollar-based finance: restock plan & 3-partner split / out-of-pocket
  it("14. computeSimpleFinance computes net profit, restock plan, and equal 3-partner split or deficit", () => {
    const orders = [
      {
        total_usd: 100,
        total_cost_usd: 40,
        status: "delivered" as const,
        created_at: "2026-12-25T15:00:00Z",
      },
      {
        total_usd: 50,
        total_cost_usd: 20,
        status: "cancelled" as const, // excluded
        created_at: "2026-12-25T15:10:00Z",
      },
    ];
    const products = [
      { id: "p1", name: "Airpods Pro 2", image_url: "", stock: 2, cost_usd: 10, restock_qty: 4 },
      { id: "p2", name: "Forros iPhone", image_url: "", stock: 5, cost_usd: 4, restock_qty: 5 },
    ];
    const settings = {
      partner_1_name: "Diego",
      partner_2_name: "Sebastian",
      partner_3_name: "Operador 3",
    };

    // Surplus case: 100 sales - (4*10 + 5*4 = 60 restock) = 40 left
    const surplus = computeSimpleFinance(orders, products, settings, "all");
    expect(surplus.grossRevenueUsd).toBe(100);
    expect(surplus.investedSoldUsd).toBe(40);
    expect(surplus.netProfitUsd).toBe(60);
    expect(surplus.totalRestockUsd).toBe(60);
    expect(surplus.cashAfterRestockUsd).toBe(40);
    expect(surplus.outOfPocketTotalUsd).toBe(0);
    expect(surplus.perPartnerUsd).toBe(13.33);

    // Deficit case: restock 12 Airpods ($120) with only $100 sales -> $20 out-of-pocket
    const deficit = computeSimpleFinance(
      orders,
      [{ id: "p1", name: "Airpods Pro 2", image_url: "", stock: 2, cost_usd: 10, restock_qty: 12 }],
      settings,
      "all"
    );
    expect(deficit.cashAfterRestockUsd).toBe(-20);
    expect(deficit.outOfPocketTotalUsd).toBe(20);
    expect(deficit.perPartnerUsd).toBe(6.67);
  });
});
