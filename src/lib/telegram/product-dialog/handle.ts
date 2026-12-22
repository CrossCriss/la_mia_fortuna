import { prisma } from "@/lib/prisma";
import { callTelegram } from "@/lib/telegram/bot-api";
import type { TelegramMessage, TelegramUpdate } from "@/lib/telegram/types";
import { ADD_BUTTON, MAIN_KEYBOARD } from "./messages";
import { publishDraft } from "./publish";
import { reduce, type Catalog, type DialogEvent, type Reply } from "./state";
import { withDialog } from "./store";

// Діалог додавання товару в особистому чаті. Права перевіряє route.

async function loadCatalog(): Promise<Catalog> {
  const [categories, colors, sizes] = await Promise.all([
    prisma.category.findMany({
      where: { kind: "REGULAR", isVisible: true },
      select: { id: true, name: true, parentId: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.color.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.size.findMany({ select: { id: true, value: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  return { categories, colors, sizes };
}

function messageEvent(message: TelegramMessage, at: number): DialogEvent {
  if (message.photo?.length) {
    const largest = message.photo.reduce((best, size) =>
      size.width * size.height > best.width * best.height ? size : best
    );
    return {
      at,
      type: "photo",
      fileId: largest.file_id,
      messageId: message.message_id,
      albumId: message.media_group_id,
    };
  }
  if (message.document) return { at, type: "document" };
  const text = message.text?.trim();
  if (!text) return { at, type: "other" };
  if (text === ADD_BUTTON || text === "/start" || text.startsWith("/start ")) {
    return { at, type: "start" };
  }
  return { at, type: "text", text };
}

// Помилка відправки лише логується в callTelegram: стан уже записано.
async function send(chatId: number, replies: Reply[]): Promise<void> {
  for (const reply of replies) {
    if (reply.type === "send") {
      await callTelegram("sendMessage", {
        chat_id: chatId,
        text: reply.text,
        ...(reply.markup ? { reply_markup: reply.markup } : {}),
      });
    } else if (reply.type === "editKeyboard") {
      await callTelegram("editMessageReplyMarkup", {
        chat_id: chatId,
        message_id: reply.messageId,
        reply_markup: reply.markup,
      });
    } else if (reply.type === "preview") {
      if (reply.fileIds.length === 1) {
        await callTelegram("sendPhoto", { chat_id: chatId, photo: reply.fileIds[0] });
      } else if (reply.fileIds.length > 1) {
        await callTelegram("sendMediaGroup", {
          chat_id: chatId,
          media: reply.fileIds.map((media) => ({ type: "photo", media })),
        });
      }
    }
  }
}

export async function handleProductUpdate(update: TelegramUpdate): Promise<boolean> {
  const callback = update.callback_query;
  const message = callback ? callback.message : update.message;
  const from = callback?.from ?? update.message?.from;
  if (!message || !from || message.chat.type !== "private") return false;

  const at = Date.now();
  let event: DialogEvent;
  if (callback) {
    await callTelegram("answerCallbackQuery", { callback_query_id: callback.id });
    const [prefix, draft = "", action = "", id = ""] = (callback.data ?? "").split(":");
    if (prefix !== "p") return true;
    event = { at, type: "button", draft, action, id, messageId: message.message_id };
  } else {
    event = messageEvent(message, at);
  }

  const chatId = message.chat.id;
  const chatKey = String(chatId);
  const userKey = String(from.id);
  // Каталог читається до транзакції.
  const catalog = await loadCatalog();

  const change = await withDialog(chatKey, userKey, update.update_id, (state) => {
    const outcome = reduce(state, event, catalog);
    return {
      state: outcome.state,
      result: { replies: outcome.replies, draft: outcome.state },
    };
  });
  if (change.duplicate) return true;

  const { replies, draft } = change.result;
  // Постійна кнопка під полем вводу.
  if (!callback && event.type === "start" && message.text?.startsWith("/start")) {
    await callTelegram("sendMessage", {
      chat_id: chatId,
      text: "Вітаю! Тут можна додати товар на сайт.",
      reply_markup: MAIN_KEYBOARD,
    });
  }
  await send(chatId, replies);
  if (replies.some((reply) => reply.type === "publish")) {
    await send(chatId, await publishDraft(chatKey, userKey, draft, catalog));
  }
  return true;
}
