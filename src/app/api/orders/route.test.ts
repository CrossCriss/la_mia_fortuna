import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  sendTelegram: vi.fn(),
  sendEmail: vi.fn(),
  orderCreate: vi.fn(),
  orderUpdate: vi.fn(),
  createPayment: vi.fn(),
  method: "ONLINE_CARD" as string,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    productVariant: { findMany: vi.fn().mockResolvedValue([]) },
    order: { create: mocks.orderCreate, update: mocks.orderUpdate, count: vi.fn().mockResolvedValue(0) },
    blockedPhone: { findUnique: vi.fn().mockResolvedValue(null) },
  },
}));
vi.mock("@/lib/checkout-schema", () => ({
  createOrderSchema: {
    safeParse: () => ({
      success: true,
      data: {
        items: [{ variantId: "v1", quantity: 1 }],
        email: "a@example.com",
        comment: "",
        paymentMethod: mocks.method,
        customerName: "Марія Іваненко",
        phone: "380501234567",
        shippingCity: "Харків",
        shippingCityRef: "c",
        shippingWarehouse: "1",
        shippingWarehouseRef: "w",
      },
    }),
  },
}));
vi.mock("@/lib/payment", () => ({
  getActivePaymentMethod: () => "MONOBANK",
  getPaymentProvider: () => ({ createPayment: mocks.createPayment }),
  isOnlinePaymentEnabled: () => true,
}));
vi.mock("@/lib/orders/build-order", () => ({
  buildOrderItems: () => ({ ok: true, orderItems: [], subtotal: 1000 }),
  generateOrderNumber: () => "LMF-1",
}));
vi.mock("@/lib/notify/telegram", () => ({
  formatNewOrderMessage: () => "msg",
  sendTelegramMessage: mocks.sendTelegram,
}));
vi.mock("@/lib/notify/email", () => ({ sendOrderEmail: mocks.sendEmail }));
vi.mock("@/lib/rate-limit", () => ({
  getClientIp: () => "1.1.1.1",
  rateLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
}));
vi.mock("@/lib/antibot/form-guard", () => ({ checkFormGuard: () => ({ ok: true }) }));
vi.mock("@/lib/antibot/turnstile", () => ({ verifyTurnstileToken: async () => "disabled" }));
vi.mock("@/lib/delivery/nova-poshta", () => ({ verifyNovaPoshtaAddress: async () => "ok" }));
vi.mock("@/lib/email-domain", () => ({ checkEmailDomain: async () => "ok" }));

import { POST } from "./route";

const order = { id: "o1", orderNumber: "LMF-1", status: "NEW", total: 1000, items: [] };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.orderCreate.mockResolvedValue(order);
  mocks.orderUpdate.mockResolvedValue(order);
  mocks.createPayment.mockResolvedValue({
    invoiceId: "inv1",
    init: { kind: "redirect", url: "https://pay.example.com" },
  });
});

const req = () => new Request("http://localhost/api/orders", { method: "POST", body: "{}" });

describe("POST /api/orders", () => {
  it("ONLINE_CARD не шле Telegram і лист при створенні", async () => {
    mocks.method = "ONLINE_CARD";
    const res = await POST(req());
    expect(res.status).toBe(201);
    expect(mocks.sendTelegram).not.toHaveBeenCalled();
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("накладений платіж шле Telegram і лист як раніше", async () => {
    mocks.method = "CASH_ON_DELIVERY";
    const res = await POST(req());
    expect(res.status).toBe(201);
    expect(mocks.sendTelegram).toHaveBeenCalledTimes(1);
    expect(mocks.sendTelegram).toHaveBeenCalledWith("msg", { order: { id: "o1", status: "NEW" } });
    expect(mocks.sendEmail).toHaveBeenCalledTimes(1);
  });
});
