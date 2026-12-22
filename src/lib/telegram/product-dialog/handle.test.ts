import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  callTelegram: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: mocks.transaction } }));
vi.mock("@/lib/telegram/bot-api", () => ({
  callTelegram: mocks.callTelegram,
  downloadTelegramFile: vi.fn(),
}));

import { handleProductUpdate } from "./handle";
import { askCancel, askContinue, stepView, subcategoryKeyboard } from "./messages";
import { emptyState, type Catalog, type DialogState, type Reply } from "./state";

describe("handleProductUpdate", () => {
  it("повідомлення з групи не чіпає", async () => {
    const chat = { id: -1, type: "supergroup" as const };
    const message = { message_id: 1, chat, from: { id: 7 }, text: "/start" };
    expect(await handleProductUpdate({ update_id: 1, message })).toBe(false);
    expect(
      await handleProductUpdate({
        update_id: 2,
        callback_query: { id: "c", from: { id: 7 }, message, data: "p:x:pub:" },
      })
    ).toBe(false);
    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(mocks.callTelegram).not.toHaveBeenCalled();
  });
});

describe("callback_data", () => {
  it("не довше 64 байт на всіх кроках", () => {
    const id = (i: number) => `c${String(i).padStart(24, "0")}`;
    const catalog: Catalog = {
      categories: [
        { id: id(1), name: "Розділ", parentId: null },
        { id: id(2), name: "Підрозділ", parentId: id(1) },
      ],
      colors: Array.from({ length: 100 }, (_, i) => ({ id: id(i), name: `Колір ${i}` })),
      sizes: [{ id: id(3), value: "36" }],
    };
    const base: DialogState = {
      ...emptyState(),
      draftId: "f".repeat(32),
      name: "Назва",
      categoryId: id(2),
      price: 100,
      description: "опис",
      colorIds: Array.from({ length: 90 }, (_, i) => id(i)),
      colorIndex: 89,
    };
    const steps = ["photos", "name", "category", "price", "colors", "sizes", "description", "review"] as const;
    const replies: Reply[] = steps.flatMap((step) => stepView({ ...base, step }, catalog));
    replies.push(askCancel(base), askContinue(base));
    const keyboards = replies.flatMap((r) =>
      r.type === "send" && r.markup && "inline_keyboard" in r.markup ? [r.markup] : []
    );
    keyboards.push(subcategoryKeyboard({ ...base, step: "category" }, catalog.categories));
    const data = keyboards.flatMap((k) => k.inline_keyboard.flat().map((b) => b.callback_data!));
    expect(data.length).toBeGreaterThan(100);
    for (const value of data) expect(Buffer.byteLength(value)).toBeLessThanOrEqual(64);
  });
});
