import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => {
  const fake = {
    data: {} as unknown,
    sql: [] as string[],
    options: undefined as unknown,
    // М'ютекс замість блокування рядка.
    lock: Promise.resolve() as Promise<unknown>,
    tx: {
      telegramDialog: {
        createMany: vi.fn(async (_args: unknown) => ({ count: 0 })),
        update: vi.fn(async (args: { data: { data: unknown } }) => {
          await new Promise((resolve) => setTimeout(resolve, 1));
          fake.data = structuredClone(args.data.data);
        }),
      },
      $queryRaw: vi.fn(async (strings: TemplateStringsArray, ..._values: unknown[]) => {
        fake.sql.push(strings.join("?"));
        return [{ data: structuredClone(fake.data) }];
      }),
    },
    transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>, options: unknown) => {
      fake.options = options;
      const run = fake.lock.then(() => fn(fake.tx));
      fake.lock = run.catch(() => undefined);
      return run;
    }),
  };
  return fake;
});

// Глобальний prisma навмисно не має моделей: можна лише tx.
vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: db.transaction } }));

import { reduce } from "./state";
import { withDialog } from "./store";

const catalog = { categories: [], colors: [], sizes: [] };
const addPhoto = (updateId: number) =>
  withDialog("1", "1", updateId, (state) => {
    const event = { at: 0, type: "photo" as const, fileId: `f${updateId}`, messageId: updateId, albumId: "a" };
    return { state: reduce(state, event, catalog).state, result: null };
  });

beforeEach(() => {
  db.data = {};
  db.sql = [];
});

describe("withDialog", () => {
  it("блокує рядок через FOR UPDATE і працює через tx", async () => {
    await addPhoto(1);
    expect(db.sql[0]).toContain("FOR UPDATE");
    expect(db.tx.$queryRaw.mock.calls[0].slice(1)).toEqual(["1", "1"]);
    expect(db.tx.telegramDialog.createMany).toHaveBeenCalledWith(
      expect.objectContaining({ skipDuplicates: true })
    );
    expect(db.tx.telegramDialog.update).toHaveBeenCalled();
    expect(db.options).toEqual({ maxWait: 10000, timeout: 10000 });
  });

  it("повтор updateId не викликає fn і нічого не пише", async () => {
    await addPhoto(1);
    db.tx.telegramDialog.update.mockClear();
    const fn = vi.fn();
    expect(await withDialog("1", "1", 1, fn)).toEqual({ duplicate: true });
    expect(fn).not.toHaveBeenCalled();
    expect(db.tx.telegramDialog.update).not.toHaveBeenCalled();
  });

  it("зберігає всі шість паралельних фото", async () => {
    await Promise.all([1, 2, 3, 4, 5, 6].map(addPhoto));
    expect((db.data as { photos: unknown[] }).photos).toHaveLength(6);
  });

  it("тримає лише останні 50 update_id", async () => {
    for (let id = 1; id <= 55; id += 1) await withDialog("1", "1", id, (state) => ({ state, result: null }));
    const ids = (db.data as { recentUpdateIds: number[] }).recentUpdateIds;
    expect(ids).toHaveLength(50);
    expect(ids[0]).toBe(6);
  });
});
