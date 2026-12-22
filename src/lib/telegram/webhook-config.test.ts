import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ call: vi.fn() }));

vi.mock("@/lib/telegram/bot-api", () => ({ callTelegram: mocks.call }));

import { getWebhookSecret, getWebhookUrl, isValidWebhookSecret, isWebhookEnabled } from "./webhook-config";

const TOKEN = "123456:fake-test-token";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("webhook-config", () => {
  it("секрет підходить Telegram і залежить від токена", () => {
    expect(getWebhookSecret(TOKEN)).toMatch(/^[A-Za-z0-9_-]{1,256}$/);
    expect(getWebhookSecret(TOKEN)).not.toBe(getWebhookSecret("інший"));
  });

  it("перевірка секрету", () => {
    expect(isValidWebhookSecret(getWebhookSecret(TOKEN), TOKEN)).toBe(true);
    for (const header of [null, "", "x", "0".repeat(64), "ї".repeat(64)]) {
      expect(isValidWebhookSecret(header, TOKEN)).toBe(false);
    }
  });

  it("адреса webhook", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://shop.example/");
    expect(getWebhookUrl()).toBe("https://shop.example/api/telegram/webhook");
  });

  it("isWebhookEnabled: лише за збігу адреси", async () => {
    mocks.call.mockResolvedValueOnce({ ok: true, result: { url: getWebhookUrl() } });
    expect(await isWebhookEnabled()).toBe(true);
    mocks.call.mockResolvedValueOnce({ ok: true, result: { url: "https://other.example" } });
    expect(await isWebhookEnabled()).toBe(false);
    mocks.call.mockResolvedValueOnce({ ok: false });
    expect(await isWebhookEnabled({ timeoutMs: 100 })).toBe(false);
  });
});
