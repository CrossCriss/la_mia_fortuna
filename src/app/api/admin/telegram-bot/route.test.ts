import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ count: vi.fn() }));

vi.mock("@/lib/prisma", () => ({ prisma: { telegramDialog: { count: mocks.count } } }));

import { getWebhookSecret } from "@/lib/telegram/webhook-config";
import { DELETE, GET, POST } from "./route";

const TOKEN = "123456:fake-test-token";
const WEBHOOK = "https://shop.example/api/telegram/webhook";
const fetchMock = vi.fn();

const reply = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));

async function expectNoSecrets(res: Response) {
  const text = await res.text();
  expect(text).not.toContain(TOKEN);
  expect(text).not.toContain(getWebhookSecret(TOKEN));
  return JSON.parse(text);
}

beforeEach(() => {
  vi.clearAllMocks();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("TELEGRAM_BOT_TOKEN", TOKEN);
  vi.stubEnv("TELEGRAM_ADMIN_IDS", "42");
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://shop.example");
  mocks.count.mockResolvedValue(0);
  reply({ ok: true, result: true });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("POST", () => {
  it("параметри setWebhook і відповідь без секретів", async () => {
    const res = await POST();
    expect(res.status).toBe(200);
    expect(await expectNoSecrets(res)).toEqual({ configured: true, enabled: true, hasError: false });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`https://api.telegram.org/bot${TOKEN}/setWebhook`);
    expect(JSON.parse(init.body)).toEqual({
      url: WEBHOOK,
      secret_token: getWebhookSecret(TOKEN),
      allowed_updates: ["message", "callback_query"],
      max_connections: 10,
      drop_pending_updates: true,
    });
  });

  it.each([
    ["VERCEL_ENV", "preview"],
    ["TELEGRAM_BOT_TOKEN", ""],
    ["TELEGRAM_ADMIN_IDS", ""],
    ["NEXT_PUBLIC_SITE_URL", "http://shop.example"],
  ])("409 без fetch: %s=%j", async (name, value) => {
    vi.stubEnv(name, value);
    const res = await POST();
    expect(res.status).toBe(409);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("409: таблиця недоступна", async () => {
    mocks.count.mockRejectedValue(new Error("no table"));
    const res = await POST();
    expect(res.status).toBe(409);
    expect((await res.json()).error).toContain("База ще не готова");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("502: відмова Telegram без токена у відповіді", async () => {
    reply({ ok: false, description: TOKEN }, 400);
    const res = await POST();
    expect(res.status).toBe(502);
    await expectNoSecrets(res);
  });
});

describe("GET", () => {
  const now = () => Math.floor(Date.now() / 1000);

  it.each([
    [{ url: WEBHOOK }, true, false],
    [{ url: WEBHOOK, last_error_date: now() - 60 }, true, true],
    [{ url: "", last_error_date: now() - 7200 }, false, false],
  ])("стан %j", async (result, enabled, hasError) => {
    reply({ ok: true, result });
    expect(await expectNoSecrets(await GET())).toEqual({ configured: true, enabled, hasError });
  });

  it("немає токена: не налаштовано, без fetch", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    expect(await (await GET()).json()).toEqual({ configured: false, enabled: false, hasError: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("502: Telegram не відповідає", async () => {
    fetchMock.mockRejectedValue(new Error(TOKEN));
    const res = await GET();
    expect(res.status).toBe(502);
    await expectNoSecrets(res);
  });
});

describe("DELETE", () => {
  it("deleteWebhook з drop_pending_updates", async () => {
    const res = await DELETE();
    expect(await res.json()).toEqual({ configured: true, enabled: false, hasError: false });
    expect(fetchMock.mock.calls[0][0]).toContain("/deleteWebhook");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ drop_pending_updates: true });
  });

  it("409 не в production, без fetch", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    expect((await DELETE()).status).toBe(409);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
