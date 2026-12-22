import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ updateMany: vi.fn(), findUnique: vi.fn() }));

vi.mock("@/lib/prisma", () => ({
  prisma: { order: { updateMany: mocks.updateMany, findUnique: mocks.findUnique } },
}));

import { handleOrderUpdate } from "./order-actions";
import type { TelegramUpdate } from "./types";

const CHAT = -100500;
const ADMIN = 42;
const BOT = 123456;
const fetchMock = vi.fn();

// Імітація одного замовлення з умовним updateMany.
let order: {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  trackingNumber: string | null;
} | null;

const calls = () =>
  fetchMock.mock.calls.map(([url, init]) => ({
    method: String(url).split("/").pop()!,
    body: JSON.parse(init.body),
  }));
const sent = () => calls().filter((c) => c.method === "sendMessage").map((c) => c.body);
const edits = () => calls().filter((c) => c.method === "editMessageReplyMarkup").map((c) => c.body);
const answers = () => calls().filter((c) => c.method === "answerCallbackQuery").map((c) => c.body);
const buttons = (markup: { inline_keyboard: { text: string }[][] }) => markup.inline_keyboard.flat().map((b) => b.text);

function press(action: string, { from = ADMIN, chat = CHAT, message = true } = {}): TelegramUpdate {
  return {
    update_id: 1,
    callback_query: {
      id: "cb1",
      from: { id: from, first_name: "Оля" },
      data: `o:${action}:ord1`,
      message: message ? { message_id: 7, chat: { id: chat, type: "supergroup" } } : undefined,
    },
  };
}

const PROMPT = "Напишіть номер ТТН для замовлення LMF-261222-AB23 у відповідь на це повідомлення";

function reply(text: string, { from = ADMIN, chat = CHAT, author = BOT, source = PROMPT } = {}): TelegramUpdate {
  const chatInfo = { id: chat, type: "supergroup" as const };
  return {
    update_id: 2,
    message: {
      message_id: 9,
      chat: chatInfo,
      from: { id: from, first_name: "Оля" },
      text,
      reply_to_message: { message_id: 8, chat: chatInfo, from: { id: author }, text: source },
    },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("TELEGRAM_BOT_TOKEN", `${BOT}:fake`);
  vi.stubEnv("TELEGRAM_CHAT_ID", String(CHAT));
  vi.stubEnv("TELEGRAM_ADMIN_IDS", String(ADMIN));
  fetchMock.mockImplementation(async () => new Response(JSON.stringify({ ok: true, result: true }), { status: 200 }));
  order = { id: "ord1", orderNumber: "LMF-261222-AB23", status: "NEW", paymentStatus: "PENDING", trackingNumber: null };
  mocks.findUnique.mockImplementation(async () => (order ? { ...order } : null));
  mocks.updateMany.mockImplementation(async ({ where, data }) => {
    if (!order || !where.status.in.includes(order.status)) return { count: 0 };
    Object.assign(order, data);
    return { count: 1 };
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("кнопки статусу", () => {
  it.each([
    ["c", "NEW", "CONFIRMED", "Підтверджено"],
    ["d", "SHIPPED", "DELIVERED", "Доставлено"],
    ["y", "NEW", "CANCELED", "Скасовано"],
    ["y", "CONFIRMED", "CANCELED", "Скасовано"],
    ["y", "SHIPPED", "CANCELED", "Скасовано"],
  ])("дія %s: %s -> %s", async (action, from, to, name) => {
    order!.status = from;
    await expect(handleOrderUpdate(press(action))).resolves.toBe(true);

    expect(order!.status).toBe(to);
    expect(Object.keys(mocks.updateMany.mock.calls[0][0].data)).toEqual(["status"]);
    expect(sent()).toEqual([{ chat_id: String(CHAT), text: `Замовлення LMF-261222-AB23: ${name} (Оля)` }]);
    expect(edits()).toHaveLength(1);
    expect(answers()).toHaveLength(1);
  });

  it.each([
    ["c", "CONFIRMED", "Підтверджено"],
    ["d", "NEW", "Новий"],
    ["y", "DELIVERED", "Доставлено"],
    ["s", "SHIPPED", "Відправлено"],
    ["x", "CANCELED", "Скасовано"],
  ])("недопустимий перехід %s з %s", async (action, status, name) => {
    order!.status = status;
    await handleOrderUpdate(press(action));

    expect(order!.status).toBe(status);
    expect(sent()).toEqual([]);
    expect(answers()[0].text).toBe(`Уже: ${name}`);
    expect(edits()).toHaveLength(1);
  });

  it("повтор того самого апдейту не змінює замовлення і не пише в групу", async () => {
    await handleOrderUpdate(press("c"));
    fetchMock.mockClear();
    await handleOrderUpdate(press("c"));

    expect(order!.status).toBe("CONFIRMED");
    expect(sent()).toEqual([]);
    expect(answers()[0].text).toBe("Уже: Підтверджено");
  });

  it("замовлення не знайдено", async () => {
    order = null;
    await handleOrderUpdate(press("c"));
    expect(answers()[0].text).toBe("Замовлення не знайдено");
    expect(sent()).toEqual([]);
  });

  it.each([{ from: 1 }, { chat: -1 }])("чужий користувач або чат: %o", async (options) => {
    await expect(handleOrderUpdate(press("c", options))).resolves.toBe(true);
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(sent()).toEqual([]);
    expect(edits()).toEqual([]);
    expect(answers()).toEqual([{ callback_query_id: "cb1" }]);
  });

  it("без callback message статус змінюється, клавіатура ні", async () => {
    await handleOrderUpdate(press("c", { message: false }));
    expect(order!.status).toBe("CONFIRMED");
    expect(edits()).toEqual([]);
  });

  it("не чужий callback повертає false", async () => {
    const update = press("c");
    update.callback_query!.data = "p:x";
    await expect(handleOrderUpdate(update)).resolves.toBe(false);
  });

  it("помилка БД летить нагору", async () => {
    mocks.updateMany.mockRejectedValue(new Error("db"));
    await expect(handleOrderUpdate(press("c"))).rejects.toThrow("db");
  });

  it("скасування: спершу підтвердження, 'Ні' повертає кнопки", async () => {
    await handleOrderUpdate(press("x"));
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(buttons(edits()[0].reply_markup)).toEqual(["Так, скасувати", "Ні"]);

    await handleOrderUpdate(press("n"));
    expect(buttons(edits()[1].reply_markup)).toEqual(["Підтвердити", "Відправлено", "Скасувати"]);
    expect(order!.status).toBe("NEW");
    expect(sent()).toEqual([]);
  });

  it("скасування оплаченого: нагадування про гроші, paymentStatus не змінюється", async () => {
    order!.paymentStatus = "PAID";
    await handleOrderUpdate(press("y"));
    expect(sent()[0].text).toContain("Гроші покупцю бот не повертає, зробіть це окремо");
    expect(order!.paymentStatus).toBe("PAID");
  });
});

describe("ТТН", () => {
  it("'Відправлено' лише просить ТТН", async () => {
    await handleOrderUpdate(press("s"));
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(sent()).toEqual([{ chat_id: String(CHAT), text: PROMPT, reply_markup: { force_reply: true } }]);
  });

  it("правильний ТТН: SHIPPED і кнопки; повтор мовчить", async () => {
    await expect(handleOrderUpdate(reply("2045 0000-0000 01"))).resolves.toBe(true);

    expect(order).toMatchObject({ status: "SHIPPED", trackingNumber: "20450000000001" });
    expect(sent()).toHaveLength(1);
    expect(sent()[0].text).toContain("ТТН: 20450000000001");
    expect(buttons(sent()[0].reply_markup)).toEqual(["Доставлено", "Скасувати"]);

    fetchMock.mockClear();
    await handleOrderUpdate(reply("20450000000001"));
    expect(calls()).toEqual([]);
  });

  it("правильний ТТН для підтвердженого: SHIPPED і ТТН збережено", async () => {
    order!.status = "CONFIRMED";
    await expect(handleOrderUpdate(reply("2045 0000-0000 01"))).resolves.toBe(true);

    expect(order).toMatchObject({ status: "SHIPPED", trackingNumber: "20450000000001" });
    expect(sent()[0].text).toContain("ТТН: 20450000000001");
  });

  it("інший ТТН для відправленого не записується", async () => {
    order!.status = "SHIPPED";
    order!.trackingNumber = "20450000000001";
    await handleOrderUpdate(reply("20450000000002"));
    expect(order!.trackingNumber).toBe("20450000000001");
    expect(sent()[0].text).toBe("ТТН уже збережено. Змінити його можна в адмінці");
  });

  it.each(["123", "204500000000012", "2045000000000a", ""])("неправильний ТТН '%s'", async (text) => {
    await handleOrderUpdate(reply(text));
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(sent()).toHaveLength(2);
    expect(sent()[1]).toMatchObject({ text: PROMPT, reply_markup: { force_reply: true } });
  });

  it.each([{ author: ADMIN }, { source: `x ${PROMPT}` }, { source: `${PROMPT}!` }])(
    "підроблене повідомлення ігнорується: %o",
    async (options) => {
      await expect(handleOrderUpdate(reply("20450000000001", options))).resolves.toBe(false);
      expect(mocks.updateMany).not.toHaveBeenCalled();
      expect(calls()).toEqual([]);
    }
  );

  it.each([{ from: 1 }, { chat: -1 }])("чужий користувач або чат: %o", async (options) => {
    await handleOrderUpdate(reply("20450000000001", options));
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(calls()).toEqual([]);
  });
});
