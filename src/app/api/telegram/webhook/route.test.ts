import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ order: vi.fn(), product: vi.fn() }));

vi.mock("@/lib/telegram/order-actions", () => ({ handleOrderUpdate: mocks.order }));
vi.mock("@/lib/telegram/product-dialog/handle", () => ({ handleProductUpdate: mocks.product }));

import { getWebhookSecret } from "@/lib/telegram/webhook-config";
import { POST } from "./route";

const TOKEN = "123456:fake-test-token";
const fetchMock = vi.fn();

const update = (userId = 42, extra: Record<string, unknown> = {}) => ({
  update_id: 5,
  message: { message_id: 1, from: { id: userId }, chat: { id: userId }, text: "секретний текст", ...extra },
});

const post = (body: unknown, secret: string | null = getWebhookSecret(TOKEN)) =>
  POST(
    new Request("http://localhost/api/telegram/webhook", {
      method: "POST",
      headers: secret === null ? {} : { "X-Telegram-Bot-Api-Secret-Token": secret },
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  );

function expectIgnored() {
  expect(mocks.order).not.toHaveBeenCalled();
  expect(mocks.product).not.toHaveBeenCalled();
  expect(fetchMock).not.toHaveBeenCalled();
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("TELEGRAM_BOT_TOKEN", TOKEN);
  vi.stubEnv("TELEGRAM_ADMIN_IDS", "42, 77");
  mocks.order.mockResolvedValue(false);
  mocks.product.mockResolvedValue(true);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("POST /api/telegram/webhook", () => {
  it.each([null, "", "wrong"])("401: секрет %j", async (secret) => {
    expect((await post(update(), secret)).status).toBe(401);
    expectIgnored();
  });

  it("401: немає токена бота", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    expect((await post(update())).status).toBe(401);
    expectIgnored();
  });

  it.each([
    "not json",
    "null",
    { message: { from: { id: 42 } } },
    { update_id: 1.5, message: { from: { id: 42 } } },
    { update_id: 1 },
    update(43),
    update(42, { from: { id: 42, is_bot: true } }),
  ])("200 без дій: %j", async (body) => {
    expect((await post(body)).status).toBe(200);
    expectIgnored();
  });

  it.each(["", "abc"])("порожній список id нікого не пускає (%j)", async (ids) => {
    vi.stubEnv("TELEGRAM_ADMIN_IDS", ids);
    expect((await post(update())).status).toBe(200);
    expectIgnored();
  });

  it("спочатку замовлення, потім товар", async () => {
    const res = await post(update());
    expect(await res.json()).toEqual({ ok: true });
    expect(mocks.order.mock.invocationCallOrder[0]).toBeLessThan(mocks.product.mock.invocationCallOrder[0]);
  });

  it("оброблене замовленням до товару не доходить", async () => {
    mocks.order.mockResolvedValue(true);
    await post({ update_id: 6, callback_query: { id: "c", from: { id: 77 } } });
    expect(mocks.order).toHaveBeenCalledOnce();
    expect(mocks.product).not.toHaveBeenCalled();
  });

  it("500 при винятку, у лозі немає тексту апдейта", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.product.mockRejectedValue(new TypeError("секретний текст"));
    expect((await post(update())).status).toBe(500);
    const logged = JSON.stringify(log.mock.calls);
    expect(logged).toContain("5");
    expect(logged).toContain("TypeError");
    expect(logged).not.toContain("секретний");
  });
});
