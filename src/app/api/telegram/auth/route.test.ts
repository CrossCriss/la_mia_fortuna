import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findFirst: vi.fn() }));

vi.mock("@/lib/prisma", () => ({ prisma: { adminUser: { findFirst: mocks.findFirst } } }));

import { ADMIN_SESSION_COOKIE, verifySessionToken } from "@/lib/admin-session";
import { resetRateLimitStore } from "@/lib/rate-limit";
import { POST } from "./route";

const TOKEN = "123456:fake-test-token";
const SECRET = "test-session-secret";
const EMAIL = "admin@la-mia-fortuna.local";

function initData(userId = 42): string {
  const fields: Record<string, string> = {
    auth_date: String(Math.floor(Date.now() / 1000)),
    user: JSON.stringify({ id: userId }),
  };
  const checkString = `auth_date=${fields.auth_date}\nuser=${fields.user}`;
  const secret = createHmac("sha256", "WebAppData").update(TOKEN).digest();
  const hash = createHmac("sha256", secret).update(checkString).digest("hex");
  return new URLSearchParams({ ...fields, hash }).toString();
}

const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/telegram/auth", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  );

beforeEach(() => {
  vi.clearAllMocks();
  resetRateLimitStore();
  vi.stubEnv("TELEGRAM_BOT_TOKEN", TOKEN);
  vi.stubEnv("TELEGRAM_ADMIN_IDS", "42, 77");
  vi.stubEnv("ADMIN_SESSION_SECRET", SECRET);
  mocks.findFirst.mockResolvedValue({ email: EMAIL });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("POST /api/telegram/auth", () => {
  it("200: ставить cookie з дійсним токеном", async () => {
    const res = await post({ initData: initData() });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });

    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toContain(`${ADMIN_SESSION_COOKIE}=`);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=lax/i);
    expect(cookie).toMatch(/Path=\//i);
    expect(cookie).toMatch(/Max-Age=86400/i);
    expect(cookie).not.toMatch(/Secure/i);

    const token = cookie.split(";")[0].split("=")[1];
    expect(await verifySessionToken(token, SECRET)).toBe(EMAIL);
    expect(mocks.findFirst).toHaveBeenCalledWith({
      where: { isActive: true },
      orderBy: { createdAt: "asc" },
    });
  });

  it("у production cookie має Secure", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const res = await post({ initData: initData() });
    expect(res.headers.get("set-cookie")).toMatch(/Secure/i);
  });

  it.each([{}, { initData: "" }, { initData: 1 }, "not json", "null"])("400: %j", async (body) => {
    expect((await post(body)).status).toBe(400);
  });

  it("401: невірний підпис", async () => {
    const res = await post({ initData: `${initData()}&extra=1` });
    expect(res.status).toBe(401);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("403: чужий id", async () => {
    const res = await post({ initData: initData(43) });
    expect(res.status).toBe(403);
    expect(mocks.findFirst).not.toHaveBeenCalled();
  });

  it.each(["", "abc"])("403: порожній список id (%j)", async (ids) => {
    vi.stubEnv("TELEGRAM_ADMIN_IDS", ids);
    expect((await post({ initData: initData() })).status).toBe(403);
  });

  it("403: немає токена бота", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    expect((await post({ initData: initData() })).status).toBe(403);
  });

  it("403: немає активного адміна", async () => {
    mocks.findFirst.mockResolvedValue(null);
    expect((await post({ initData: initData() })).status).toBe(403);
  });

  it("500: немає ADMIN_SESSION_SECRET", async () => {
    vi.stubEnv("ADMIN_SESSION_SECRET", "");
    expect((await post({ initData: initData() })).status).toBe(500);
  });

  it("429 з Retry-After після 10 спроб, до розбору тіла", async () => {
    for (let i = 0; i < 10; i++) expect((await post({})).status).toBe(400);
    const res = await post({ initData: initData() });
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
  });
});
