import { beforeEach, describe, expect, it, vi } from "vitest";

const product = vi.hoisted(() => ({
  findMany: vi.fn(),
  findUnique: vi.fn(),
  create: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: { product } }));

import { createProduct } from "./create-product";
import type { ProductFormValues } from "./product-schema";

const values = {
  name: "Test",
  images: [
    { url: "https://example.com/1.jpg", alt: "a" },
    { url: "https://example.com/2.jpg", alt: "b" },
  ],
  variants: [{ sizeId: "s1", colorId: "c1", stock: 2 }],
} as unknown as ProductFormValues;

const p2002 = Object.assign(new Error("unique"), { code: "P2002" });

beforeEach(() => {
  vi.resetAllMocks();
  product.findMany.mockResolvedValue([]);
  product.create.mockResolvedValue({ id: "p1" });
});

describe("createProduct", () => {
  it("creates a product with generated slug and sku", async () => {
    const result = await createProduct(values);
    expect(result).toEqual({ ok: true, product: { id: "p1" }, alreadyExisted: false });
    const { data } = product.create.mock.calls[0][0];
    expect(data.slug).toBe("test");
    expect(data.sku).toMatch(/^LMF-/);
    expect(data).not.toHaveProperty("id");
    expect(data.variants.create).toEqual([{ sizeId: "s1", colorId: "c1", stock: 2 }]);
  });

  it("sets image positions in order", async () => {
    await createProduct(values);
    const { data } = product.create.mock.calls[0][0];
    expect(data.images.create.map((image: { position: number }) => image.position)).toEqual([0, 1]);
  });

  it("retries when the slug is taken", async () => {
    product.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([{ slug: "test" }]);
    product.create.mockRejectedValueOnce(p2002);
    const result = await createProduct(values);
    expect(result.ok).toBe(true);
    expect(product.create).toHaveBeenCalledTimes(2);
    expect(product.create.mock.calls[1][0].data.slug).not.toBe("test");
  });

  it("returns conflict after 5 attempts with generated values", async () => {
    product.create.mockRejectedValue(p2002);
    expect(await createProduct(values)).toEqual({ ok: false, reason: "conflict" });
    expect(product.create).toHaveBeenCalledTimes(5);
  });

  it("returns conflict at once for explicit sku and slug", async () => {
    product.create.mockRejectedValue(p2002);
    const result = await createProduct({ ...values, slug: "taken", sku: "TAKEN" });
    expect(result).toEqual({ ok: false, reason: "conflict" });
    expect(product.create).toHaveBeenCalledTimes(1);
  });

  it("returns the existing product when the id is repeated", async () => {
    product.create.mockRejectedValue(p2002);
    product.findUnique.mockResolvedValue({ id: "draft" });
    const result = await createProduct(values, { id: "draft" });
    expect(result).toEqual({ ok: true, product: { id: "draft" }, alreadyExisted: true });
    expect(product.create.mock.calls[0][0].data.id).toBe("draft");
    expect(product.findUnique).toHaveBeenCalledWith({
      where: { id: "draft" },
      include: { images: true, variants: true },
    });
  });

  it("retries with the same id when the id is free", async () => {
    product.create.mockRejectedValueOnce(p2002).mockResolvedValueOnce({ id: "draft" });
    product.findUnique.mockResolvedValue(null);
    const result = await createProduct(values, { id: "draft" });
    expect(result).toEqual({ ok: true, product: { id: "draft" }, alreadyExisted: false });
  });

  it("rethrows unknown errors", async () => {
    product.create.mockRejectedValue(new Error("boom"));
    await expect(createProduct(values)).rejects.toThrow("boom");
  });
});
