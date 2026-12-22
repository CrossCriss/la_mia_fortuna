import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  updateMany: vi.fn(),
  sendTelegram: vi.fn(),
  sendEmail: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { order: { findUnique: mocks.findUnique, updateMany: mocks.updateMany } },
}));
vi.mock("@/lib/notify/telegram", async () => {
  const actual = await vi.importActual<typeof import("@/lib/notify/telegram")>("@/lib/notify/telegram");
  return { ...actual, sendTelegramMessage: mocks.sendTelegram };
});
vi.mock("@/lib/notify/email", () => ({ sendOrderEmail: mocks.sendEmail }));

import { applyPaymentWebhook } from "@/lib/payment/apply-webhook";
import { notifyPaidCardOrder } from "./notify-paid-order";

const baseOrder = {
  id: "ord1",
  orderNumber: "LMF-1",
  status: "NEW",
  paymentStatus: "PENDING",
  paymentMethod: "MONOBANK",
  total: 1000,
  paymentProviderInvoiceId: "inv1",
  customerName: "Марія Іваненко",
  phone: "+380501234567",
  items: [{ productName: "Туфлі", size: "38", color: "Чорний", quantity: 1, price: 1000, total: 1000 }],
};

const paid = {
  orderNumber: "LMF-1",
  invoiceId: "inv1",
  status: "PAID" as const,
  amount: 1000,
  rawPayload: {},
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.findUnique.mockResolvedValue(baseOrder);
});

describe("applyPaymentWebhook + notifyPaidCardOrder", () => {
  it("перехід у PAID шле Telegram і лист рівно один раз", async () => {
    mocks.updateMany.mockResolvedValue({ count: 1 });
    const res = await applyPaymentWebhook(paid);
    expect(res?.becamePaid).toBe(true);
    expect(mocks.sendTelegram).toHaveBeenCalledTimes(1);
    expect(mocks.sendEmail).toHaveBeenCalledTimes(1);
    expect(mocks.sendTelegram.mock.calls[0][0]).toContain("/admin/orders/ord1");
  });

  it("повторний вебхук (count 0) не дублює сповіщення", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });
    await applyPaymentWebhook(paid);
    expect(mocks.sendTelegram).not.toHaveBeenCalled();
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("збій сповіщення не ламає вебхук", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.updateMany.mockResolvedValue({ count: 1 });
    mocks.sendEmail.mockRejectedValue(new Error("boom"));
    await expect(applyPaymentWebhook(paid)).resolves.toMatchObject({ becamePaid: true });
  });
});

describe("notifyPaidCardOrder", () => {
  it("повідомлення містить позначку про оплату карткою", async () => {
    mocks.findUnique.mockResolvedValue({ ...baseOrder, paymentStatus: "PAID" });
    await notifyPaidCardOrder("ord1");
    expect(mocks.sendTelegram.mock.calls[0][0]).toContain("оплачено");
  });

  it("передає id і поточний статус для кнопок", async () => {
    mocks.findUnique.mockResolvedValue({ ...baseOrder, status: "CONFIRMED" });
    await notifyPaidCardOrder("ord1");
    expect(mocks.sendTelegram.mock.calls[0][1]).toEqual({ order: { id: "ord1", status: "CONFIRMED" } });
  });
});
