import type { OrderStatus, Prisma } from "@prisma/client";
import { ORDER_STATUS_LABELS } from "@/lib/admin/order-labels";
import { prisma } from "@/lib/prisma";
import { callTelegram } from "@/lib/telegram/bot-api";
import { parseAdminIds } from "@/lib/telegram/init-data";
import { buildCancelConfirmKeyboard, buildOrderKeyboard, ORDER_ACTIONS } from "@/lib/telegram/order-keyboard";
import type {
  InlineKeyboard,
  TelegramCallbackQuery,
  TelegramMessage,
  TelegramUpdate,
  TelegramUser,
} from "@/lib/telegram/types";

// Кнопки статусу замовлення в групі і відповідь з ТТН.
// Помилки БД летять нагору (route відповість 500), callTelegram сам нічого не кидає.
// paymentStatus, залишки і листи тут не змінюються, як і в адмінці.

const TRANSITIONS: Record<string, { from: OrderStatus[]; to: OrderStatus }> = {
  [ORDER_ACTIONS.confirm]: { from: ["NEW"], to: "CONFIRMED" },
  [ORDER_ACTIONS.deliver]: { from: ["SHIPPED"], to: "DELIVERED" },
  [ORDER_ACTIONS.cancelYes]: { from: ["NEW", "CONFIRMED", "SHIPPED"], to: "CANCELED" },
};
const SHIP_FROM: OrderStatus[] = ["NEW", "CONFIRMED"];

const NOT_FOUND = "Замовлення не знайдено";
const TTN_PROMPT = /^Напишіть номер ТТН для замовлення (LMF-[A-Z0-9-]+) у відповідь на це повідомлення$/;

function ttnPrompt(orderNumber: string): string {
  return `Напишіть номер ТТН для замовлення ${orderNumber} у відповідь на це повідомлення`;
}

const label = (status: string) => ORDER_STATUS_LABELS[status] ?? status;
const actor = (user: TelegramUser) => user.first_name || user.username || "адміністратор";

const isAdmin = (user: TelegramUser | undefined) =>
  !!user && parseAdminIds(process.env.TELEGRAM_ADMIN_IDS).includes(String(user.id));

const isShopChat = (message: TelegramMessage) => String(message.chat.id) === process.env.TELEGRAM_CHAT_ID;

async function sendToGroup(text: string, replyMarkup?: InlineKeyboard | { force_reply: true }): Promise<void> {
  await callTelegram("sendMessage", {
    chat_id: process.env.TELEGRAM_CHAT_ID,
    text,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

// callback.message може бути відсутнім: тоді клавіатуру не чіпаємо.
async function setKeyboard(message: TelegramMessage | undefined, keyboard: InlineKeyboard): Promise<void> {
  if (!message) return;
  await callTelegram("editMessageReplyMarkup", {
    chat_id: message.chat.id,
    message_id: message.message_id,
    reply_markup: keyboard,
  });
}

const findById = (id: string) =>
  prisma.order.findUnique({
    where: { id },
    select: { id: true, orderNumber: true, status: true, paymentStatus: true },
  });

async function handleCallback(query: TelegramCallbackQuery, action: string, orderId: string): Promise<void> {
  const answer = async (text?: string) => {
    await callTelegram("answerCallbackQuery", { callback_query_id: query.id, ...(text ? { text } : {}) });
  };
  const { message } = query;

  // Сторонніх і чужі чати ігноруємо мовчки: лише прибираємо "годинник" на кнопці.
  if (!isAdmin(query.from) || !process.env.TELEGRAM_CHAT_ID || (message && !isShopChat(message))) {
    return answer();
  }

  const transition = TRANSITIONS[action];
  if (transition) {
    const data: Prisma.OrderUpdateManyMutationInput = { status: transition.to };
    const { count } = await prisma.order.updateMany({
      where: { id: orderId, status: { in: transition.from } },
      data,
    });
    const order = await findById(orderId);
    if (!order) return answer(NOT_FOUND);
    await setKeyboard(message, buildOrderKeyboard(order.id, order.status));
    if (count !== 1) return answer(`Уже: ${label(order.status)}`);

    await answer();
    let text = `Замовлення ${order.orderNumber}: ${label(transition.to)} (${actor(query.from)})`;
    if (transition.to === "CANCELED" && order.paymentStatus === "PAID") {
      text += "\nГроші покупцю бот не повертає, зробіть це окремо";
    }
    return sendToGroup(text);
  }

  // Дії без зміни статусу: запит ТТН, запит і відмова від скасування.
  const known: string[] = [ORDER_ACTIONS.ship, ORDER_ACTIONS.cancel, ORDER_ACTIONS.cancelNo];
  if (!known.includes(action)) return answer();

  const order = await findById(orderId);
  if (!order) return answer(NOT_FOUND);

  if (action === ORDER_ACTIONS.cancelNo) {
    await setKeyboard(message, buildOrderKeyboard(order.id, order.status));
    return answer();
  }

  const allowed =
    action === ORDER_ACTIONS.ship ? SHIP_FROM : TRANSITIONS[ORDER_ACTIONS.cancelYes].from;
  if (!allowed.includes(order.status)) {
    await setKeyboard(message, buildOrderKeyboard(order.id, order.status));
    return answer(`Уже: ${label(order.status)}`);
  }

  if (action === ORDER_ACTIONS.ship) {
    await answer();
    return sendToGroup(ttnPrompt(order.orderNumber), { force_reply: true });
  }

  // Без повідомлення нема де показати підтвердження.
  if (!message) return answer("Скасуйте замовлення в адмінці");
  await setKeyboard(message, buildCancelConfirmKeyboard(order.id));
  return answer();
}

async function handleTtnReply(message: TelegramMessage, orderNumber: string): Promise<void> {
  if (!isAdmin(message.from) || !isShopChat(message)) return;

  const trackingNumber = (message.text ?? "").replace(/[\s-]/g, "");
  if (!/^\d{14}$/.test(trackingNumber)) {
    await sendToGroup("Номер ТТН це 14 цифр. Перевірте номер і напишіть ще раз.");
    return sendToGroup(ttnPrompt(orderNumber), { force_reply: true });
  }

  const where = { orderNumber };
  const { count } = await prisma.order.updateMany({
    where: { ...where, status: { in: SHIP_FROM } },
    data: { status: "SHIPPED", trackingNumber },
  });
  const order = await prisma.order.findUnique({
    where,
    select: { id: true, status: true, trackingNumber: true },
  });
  if (!order) return sendToGroup(NOT_FOUND);

  if (count === 1) {
    return sendToGroup(
      `Замовлення ${orderNumber}: ${label("SHIPPED")} (${actor(message.from!)})\nТТН: ${trackingNumber}`,
      buildOrderKeyboard(order.id, "SHIPPED")
    );
  }

  // Повтор того самого ТТН: мовчимо.
  if (order.trackingNumber === trackingNumber && order.status !== "CANCELED") return;
  if (order.trackingNumber && order.status !== "CANCELED") {
    return sendToGroup("ТТН уже збережено. Змінити його можна в адмінці");
  }
  return sendToGroup(`Замовлення ${orderNumber}. Уже: ${label(order.status)}`);
}

// Повертає true, якщо це кнопка замовлення або відповідь з ТТН.
export async function handleOrderUpdate(update: TelegramUpdate): Promise<boolean> {
  const query = update.callback_query;
  if (query) {
    if (!query.data?.startsWith("o:")) return false;
    const [, action = "", orderId = ""] = query.data.split(":");
    await handleCallback(query, action, orderId);
    return true;
  }

  const message = update.message;
  const source = message?.reply_to_message;
  const botId = process.env.TELEGRAM_BOT_TOKEN?.split(":")[0];
  if (!message || !source?.from || !botId || String(source.from.id) !== botId) return false;

  const match = TTN_PROMPT.exec(source.text ?? "");
  if (!match) return false;
  await handleTtnReply(message, match[1]);
  return true;
}
