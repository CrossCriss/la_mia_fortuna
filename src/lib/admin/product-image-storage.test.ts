import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const storage = vi.hoisted(() => ({
  upload: vi.fn(),
  getPublicUrl: vi.fn(),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ storage: { from: () => storage } }),
}));

import { uploadProductImage } from "./product-image-storage";

const body = new Uint8Array([1, 2, 3]);

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-key");
  storage.upload.mockResolvedValue({ error: null });
  storage.getPublicUrl.mockImplementation((path: string) => ({
    data: { publicUrl: `https://cdn.example.com/${path}` },
  }));
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("uploadProductImage", () => {
  it("uploads with a random path and no upsert by default", async () => {
    const result = await uploadProductImage({ body, contentType: "image/png" });
    const [path, , options] = storage.upload.mock.calls[0];
    expect(path).toMatch(/^[0-9a-f-]{36}\.png$/);
    expect(options).toEqual({ contentType: "image/png", upsert: false });
    expect(result).toEqual({ ok: true, url: `https://cdn.example.com/${path}` });
  });

  it("uses a custom path and upsert", async () => {
    await uploadProductImage({ body, contentType: "image/jpeg", path: "draft/0.jpg", upsert: true });
    expect(storage.upload).toHaveBeenCalledWith("draft/0.jpg", body, {
      contentType: "image/jpeg",
      upsert: true,
    });
  });

  it("reports not_configured", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    const result = await uploadProductImage({ body, contentType: "image/png" });
    expect(result).toEqual({ ok: false, reason: "not_configured" });
    expect(storage.upload).not.toHaveBeenCalled();
  });

  it("reports unsupported_type", async () => {
    const result = await uploadProductImage({ body, contentType: "image/gif" });
    expect(result).toEqual({ ok: false, reason: "unsupported_type" });
    expect(storage.upload).not.toHaveBeenCalled();
  });

  it("reports too_large for bytes and blobs", async () => {
    const big = new Uint8Array(5 * 1024 * 1024 + 1);
    for (const file of [big, new Blob([big])]) {
      const result = await uploadProductImage({ body: file, contentType: "image/png" });
      expect(result).toEqual({ ok: false, reason: "too_large" });
    }
    expect(storage.upload).not.toHaveBeenCalled();
  });

  it("reports storage errors", async () => {
    storage.upload.mockResolvedValue({ error: { message: "denied" } });
    const result = await uploadProductImage({ body, contentType: "image/png" });
    expect(result).toEqual({ ok: false, reason: "storage", message: "denied" });
  });
});
