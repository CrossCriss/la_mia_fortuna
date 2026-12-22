import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  colorFind: vi.fn(),
  colorDelete: vi.fn(),
  productFind: vi.fn(),
  count: vi.fn(),
  deleteMany: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    color: { findUnique: mocks.colorFind, delete: mocks.colorDelete },
    product: { findMany: mocks.productFind },
    $transaction: mocks.transaction,
  },
}));

import { DELETE, GET } from "./route";

const context = { params: { id: "c1" } };
const request = (query = "") => new Request(`http://test/api/admin/colors/c1${query}`);
const prismaError = (code: string) => Object.assign(new Error(code), { code });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.transaction.mockImplementation((run: (tx: unknown) => unknown) =>
    run({
      productVariant: { count: mocks.count, deleteMany: mocks.deleteMany },
      color: { delete: mocks.colorDelete },
    })
  );
});

describe("GET /api/admin/colors/[id]", () => {
  it("рахує варіанти, сортує товари і позначає ті, що втратять усі варіанти", async () => {
    mocks.colorFind.mockResolvedValue({ name: "Чорний" });
    mocks.productFind.mockResolvedValue([
      { id: "p2", name: "Туфлі", variants: [{ colorId: "c1" }, { colorId: "c2" }] },
      { id: "p1", name: "Босоніжки", variants: [{ colorId: "c1" }, { colorId: "c1" }] },
    ]);

    const response = await GET(request(), context);

    expect(await response.json()).toEqual({
      name: "Чорний",
      variantCount: 3,
      products: [
        { id: "p1", name: "Босоніжки", losesAllVariants: true },
        { id: "p2", name: "Туфлі", losesAllVariants: false },
      ],
    });
  });

  it("404, якщо кольору немає", async () => {
    mocks.colorFind.mockResolvedValue(null);
    expect((await GET(request(), context)).status).toBe(404);
  });
});

describe("DELETE /api/admin/colors/[id]", () => {
  it("видаляє невикористаний колір без підтвердження", async () => {
    const response = await DELETE(request(), context);
    expect(response.status).toBe(200);
    expect(mocks.colorDelete).toHaveBeenCalledWith({ where: { id: "c1" } });
    expect(mocks.deleteMany).not.toHaveBeenCalled();
  });

  it("409 без підтвердження, якщо колір використовується", async () => {
    mocks.colorDelete.mockRejectedValue(prismaError("P2003"));
    const response = await DELETE(request(), context);
    expect(response.status).toBe(409);
    expect((await response.json()).error).toBe(
      "Не можна видалити колір, поки є товари з цим кольором"
    );
    expect(mocks.deleteMany).not.toHaveBeenCalled();
  });

  it("видаляє варіанти і колір після підтвердження", async () => {
    mocks.count.mockResolvedValue(3);
    mocks.deleteMany.mockResolvedValue({ count: 3 });
    const response = await DELETE(request("?confirmVariants=3"), context);
    expect(response.status).toBe(200);
    expect(mocks.deleteMany).toHaveBeenCalledWith({ where: { colorId: "c1" } });
    expect(mocks.colorDelete).toHaveBeenCalledWith({ where: { id: "c1" } });
  });

  it("нічого не видаляє, якщо кількість варіантів інша", async () => {
    mocks.count.mockResolvedValue(4);
    const response = await DELETE(request("?confirmVariants=3"), context);
    expect(response.status).toBe(409);
    expect(mocks.deleteMany).not.toHaveBeenCalled();
    expect(mocks.colorDelete).not.toHaveBeenCalled();
  });

  it("409, якщо варіант з'явився під час видалення", async () => {
    mocks.count.mockResolvedValue(1);
    mocks.deleteMany.mockResolvedValue({ count: 1 });
    mocks.colorDelete.mockRejectedValue(prismaError("P2003"));
    const response = await DELETE(request("?confirmVariants=1"), context);
    expect(response.status).toBe(409);
    expect((await response.json()).error).toContain("змінився");
  });

  it.each(["0", "-1", "1.5", "abc", "", "1e2"])("400 для confirmVariants=%s", async (value) => {
    const response = await DELETE(request(`?confirmVariants=${value}`), context);
    expect(response.status).toBe(400);
    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(mocks.colorDelete).not.toHaveBeenCalled();
  });

  it("404, якщо кольору вже немає", async () => {
    mocks.colorDelete.mockRejectedValue(prismaError("P2025"));
    expect((await DELETE(request(), context)).status).toBe(404);
  });
});
