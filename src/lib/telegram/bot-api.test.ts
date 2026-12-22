import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { callTelegram, downloadTelegramFile } from "./bot-api";

const TOKEN = "123456:fake-test-token";
const MAX = 5 * 1024 * 1024;
const fetchMock = vi.fn();
const errorLog = vi.fn();

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const fileInfo = (file_size?: number) =>
  json({ ok: true, result: { file_path: "photos/a.jpg", file_size } });

beforeEach(() => {
  fetchMock.mockReset();
  errorLog.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(errorLog);
  vi.stubEnv("TELEGRAM_BOT_TOKEN", TOKEN);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("callTelegram", () => {
  it("успіх", async () => {
    fetchMock.mockResolvedValue(json({ ok: true, result: { id: 1 } }));
    expect(await callTelegram("getMe", {})).toEqual({ ok: true, result: { id: 1 } });
  });

  it("помилка мережі: не кидає і ховає токен", async () => {
    fetchMock.mockRejectedValue(new Error(`fail https://api.telegram.org/bot${TOKEN}/getMe`));
    const res = await callTelegram("getMe", {});
    expect(res.ok).toBe(false);
    expect(JSON.stringify(res)).toContain("***");
    expect(JSON.stringify(res)).not.toContain(TOKEN);
    expect(JSON.stringify(errorLog.mock.calls)).not.toContain(TOKEN);
  });

  it("відмова Telegram: статус і опис без токена", async () => {
    fetchMock.mockResolvedValue(json({ ok: false, description: `bad ${TOKEN}` }, 400));
    expect(await callTelegram("sendMessage", {})).toEqual({
      ok: false,
      status: 400,
      description: "bad ***",
    });
    expect(JSON.stringify(errorLog.mock.calls)).not.toContain(TOKEN);
  });

  it("без токена не ходить у мережу", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    expect((await callTelegram("getMe", {})).ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("downloadTelegramFile", () => {
  it("повертає байти", async () => {
    fetchMock.mockResolvedValueOnce(fileInfo(3)).mockResolvedValueOnce(new Response(new Uint8Array([1, 2, 3])));
    expect(await downloadTelegramFile("f")).toEqual(new Uint8Array([1, 2, 3]));
    expect(fetchMock.mock.calls[1][0]).toBe(`https://api.telegram.org/file/bot${TOKEN}/photos/a.jpg`);
  });

  it("відхиляє за file_size без скачування", async () => {
    fetchMock.mockResolvedValueOnce(fileInfo(MAX + 1));
    expect(await downloadTelegramFile("f")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("відхиляє за реальною довжиною", async () => {
    fetchMock.mockResolvedValueOnce(fileInfo()).mockResolvedValueOnce(new Response(new Uint8Array(MAX + 1)));
    expect(await downloadTelegramFile("f")).toBeNull();
  });

  it("помилка скачування: null і токен прихований", async () => {
    fetchMock.mockResolvedValueOnce(fileInfo(3)).mockRejectedValueOnce(new Error(`x ${TOKEN}`));
    expect(await downloadTelegramFile("f")).toBeNull();
    expect(JSON.stringify(errorLog.mock.calls)).not.toContain(TOKEN);
  });
});
