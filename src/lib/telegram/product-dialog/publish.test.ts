import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  data: {} as any,
  callTelegram: vi.fn(async (..._args: any[]) => ({ ok: true, result: {} })),
  download: vi.fn(),
  upload: vi.fn(),
  create: vi.fn(),
}));

vi.mock("@/lib/prisma", () => {
  const tx = {
    telegramDialog: {
      createMany: async () => ({ count: 0 }),
      update: async (args: any) => {
        mocks.data = structuredClone(args.data.data);
      },
    },
    $queryRaw: async () => [{ data: structuredClone(mocks.data) }],
  };
  // М'ютекс замість блокування рядка.
  let lock: Promise<unknown> = Promise.resolve();
  return {
    prisma: {
      $transaction: (fn: any) => {
        const run = lock.then(() => fn(tx));
        lock = run.catch(() => undefined);
        return run;
      },
      category: { findMany: async () => [{ id: "bags", name: "Сумки", parentId: null }] },
      color: { findMany: async () => [{ id: "black", name: "Чорний" }] },
      size: {
        findMany: async () => [
          { id: "s36", value: "36" },
          { id: "s37", value: "37" },
        ],
      },
    },
  };
});
vi.mock("@/lib/telegram/bot-api", () => ({
  callTelegram: mocks.callTelegram,
  downloadTelegramFile: mocks.download,
}));
vi.mock("@/lib/admin/product-image-storage", () => ({ uploadProductImage: mocks.upload }));
vi.mock("@/lib/admin/create-product", () => ({ createProduct: mocks.create }));

import { handleProductUpdate } from "./handle";
import { emptyState } from "./state";

const draftId = "a".repeat(32);
const chat = { id: 7, type: "private" as const };
const press = (updateId: number) =>
  handleProductUpdate({
    update_id: updateId,
    callback_query: {
      id: "cb",
      from: { id: 7 },
      message: { message_id: 1, chat },
      data: `p:${draftId.slice(0, 8)}:pub:`,
    },
  });
const sent = () =>
  mocks.callTelegram.mock.calls.filter((c) => c[0] === "sendMessage").map((c) => c[1].text as string);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.data = {
    ...emptyState(),
    step: "review",
    draftId,
    photos: [
      { fileId: "f1", messageId: 1 },
      { fileId: "f2", messageId: 2 },
    ],
    name: "Туфлі Аврора",
    categoryId: "bags",
    price: 1500,
    colorIds: ["black"],
    sizesByColor: { black: ["s37"] },
  };
  mocks.download.mockResolvedValue(new Uint8Array([0xff, 0xd8, 0xff, 0]));
  mocks.upload.mockImplementation(async ({ path }) => ({ ok: true, url: `https://x/${path}` }));
  mocks.create.mockResolvedValue({ ok: true, product: { slug: "tufli" }, alreadyExisted: false });
});

describe("публікація", () => {
  it("створює товар з нульовими залишками і очищає чернетку", async () => {
    await press(1);
    expect(mocks.upload.mock.calls.map((c) => [c[0].path, c[0].upsert])).toEqual([
      [`tg-${draftId}-1.jpg`, true],
      [`tg-${draftId}-2.jpg`, true],
    ]);
    const [values, options] = mocks.create.mock.calls[0];
    expect(options).toEqual({ id: draftId });
    expect(values).toMatchObject({ isPublished: true, isNew: false, discountPrice: null });
    expect(values.images[0].alt).toBe("Туфлі Аврора");
    expect(values.variants).toEqual([
      { colorId: "black", sizeId: "s36", stock: 0 },
      { colorId: "black", sizeId: "s37", stock: 1 },
    ]);
    expect(mocks.data.step).toBe("idle");
    expect(mocks.data.recentUpdateIds).toEqual([1]);
    expect(sent().at(-1)).toContain("/product/tufli");
  });

  it("два натискання і повтор апдейта дають один виклик створення", async () => {
    await Promise.all([press(1), press(2)]);
    await press(1);
    expect(mocks.create).toHaveBeenCalledTimes(1);
  });

  it("вже створений товар вважається успіхом", async () => {
    mocks.create.mockResolvedValue({ ok: true, product: { slug: "tufli" }, alreadyExisted: true });
    await press(1);
    expect(mocks.data.step).toBe("idle");
  });

  it.each([
    ["не скачалось", () => mocks.download.mockResolvedValueOnce(null)],
    ["не JPEG", () => mocks.download.mockResolvedValueOnce(new Uint8Array([1, 2, 3]))],
    ["не завантажилось", () => mocks.upload.mockResolvedValueOnce({ ok: false, reason: "storage" })],
  ])("фото %s: товар не створюється, чернетка лишається", async (_name, fail) => {
    fail();
    await press(1);
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.data).toMatchObject({ step: "review", draftId, name: "Туфлі Аврора" });
    expect(mocks.data.photos).toHaveLength(2);
    expect(sent()).toContain("Не вдалося опублікувати. Натисніть «Опублікувати» ще раз");
  });

  it("прибраний в адмінці колір: не публікує, повертає на вибір кольорів", async () => {
    mocks.data = { ...mocks.data, colorIds: ["gone"], sizesByColor: { gone: ["s37"] } };
    await press(1);
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.data).toMatchObject({ step: "colors", colorIds: [] });
    expect(sent()[0]).toContain("На сайті вже немає");
  });

  it("після обриву нова спроба використовує той самий draftId", async () => {
    mocks.data = { ...mocks.data, step: "publishing", publishStartedAt: Date.now() - 91_000 };
    await press(1);
    expect(mocks.create.mock.calls[0][1]).toEqual({ id: draftId });
  });
});
