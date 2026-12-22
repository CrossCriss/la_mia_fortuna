import { formatPrice } from "@/lib/format-price";
import { callTelegram } from "@/lib/telegram/bot-api";
import { buildOrderKeyboard } from "@/lib/telegram/order-keyboard";
import { isWebhookEnabled } from "@/lib/telegram/webhook-config";

// Сповіщення власниці магазину в Telegram. Повідомлення йдуть в окрему
// Telegram-групу клієнтки: TELEGRAM_CHAT_ID - це ідентифікатор групи
// (від'ємне число). Для Telegram API це звичайний chat_id.

// Decimal з Prisma (або число/рядок) - приводимо до числа лише для відображення.
type MoneyLike = number | string | { toString(): string };

export interface NotifyOrderItem {
  productName: string;
  size?: string | null;
  color?: string | null;
  quantity: number;
  price: MoneyLike;
}

export interface NotifyOrder {
  orderNumber: string;
  customerName: string;
  phone: string;
  email?: string | null;
  shippingCity?: string | null;
  shippingWarehouse?: string | null;
  paymentMethod: string;
  comment?: string | null;
  total: MoneyLike;
  items: NotifyOrderItem[];
  // JSON з БД (поле attribution замовлення): може бути будь-чим
  attribution?: unknown;
  // Адресу не вдалося перевірити автоматично: у повідомленні додається попередження
  addressUnverified?: boolean;
  // PAID: у повідомленні пишемо, що замовлення оплачено карткою
  paymentStatus?: string;
}

function money(value: MoneyLike): string {
  const amount = Number(typeof value === "object" ? value.toString() : value);
  return formatPrice(Number.isFinite(amount) ? amount : 0);
}

function clean(value: string | null | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

const MAX_ATTRIBUTION_VALUE_LENGTH = 60;

// Одне значення мітки: переводи рядків замінюємо пробілом, обрізаємо довжину.
// Значення приходять від відвідувача, тож у повідомленні вони лише звичайний текст.
function cleanAttributionValue(value: unknown): string {
  if (typeof value !== "string") return "";
  const flat = value.replace(/[\r\n\u2028\u2029]+/g, " ").trim();
  return Array.from(flat).slice(0, MAX_ATTRIBUTION_VALUE_LENGTH).join("").trim();
}

// Людська назва джерела для адмінки і Telegram, наприклад "instagram / paid / назва_кампанії".
// Повертає null, якщо міток немає або значення не є об'єктом.
export function formatAttribution(attribution: unknown): string | null {
  if (!attribution || typeof attribution !== "object" || Array.isArray(attribution)) {
    return null;
  }
  const data = attribution as Record<string, unknown>;

  const parts = [data.utm_source, data.utm_medium, data.utm_campaign]
    .map(cleanAttributionValue)
    .filter(Boolean);
  if (parts.length > 0) return parts.join(" / ");

  if (cleanAttributionValue(data.fbclid)) return "Реклама Meta";

  return null;
}

function formatItem(item: NotifyOrderItem, index: number): string {
  const details = [clean(item.size) && `розмір ${clean(item.size)}`, clean(item.color) && `колір ${clean(item.color)}`]
    .filter(Boolean)
    .join(", ");
  const name = details ? `${item.productName} (${details})` : item.productName;
  return `${index + 1}. ${name} - ${item.quantity} шт. x ${money(item.price)}`;
}

export function formatNewOrderMessage(order: NotifyOrder, adminUrl: string): string {
  const isCod = order.paymentMethod === "CASH_ON_DELIVERY";
  const payment = isCod
    ? "Накладений платіж"
    : order.paymentStatus === "PAID"
      ? "Карткою онлайн, оплачено"
      : "Карткою онлайн, очікує оплату";

  const city = clean(order.shippingCity);
  const warehouse = clean(order.shippingWarehouse);
  const delivery = [city, warehouse].filter(Boolean).join(", ");

  const lines: string[] = [
    `Нове замовлення ${order.orderNumber}`,
    "",
    `Клієнт: ${order.customerName}`,
    `Телефон: ${order.phone}`,
  ];

  const email = clean(order.email);
  if (email) lines.push(`Email: ${email}`);

  if (delivery) lines.push(`Доставка (Нова Пошта): ${delivery}`);
  if (order.addressUnverified) {
    lines.push("Увага: адресу не перевірено автоматично, уточніть місто і відділення");
  }

  lines.push("", "Товари:", ...order.items.map(formatItem), "", `Сума: ${money(order.total)}`, `Оплата: ${payment}`);

  const source = formatAttribution(order.attribution);
  if (source) lines.push(`Джерело: ${source}`);

  const comment = clean(order.comment);
  if (comment) lines.push("", `Коментар: ${comment}`);

  lines.push("", `Замовлення в адмінці: ${adminUrl}`);

  return lines.join("\n");
}

let missingConfigWarned = false;

const KEYBOARD_TIMEOUT_MS = 1500;

export interface SendTelegramOptions {
  // Замовлення, під повідомленням про яке потрібні кнопки статусу
  order?: { id: string; status: string };
}

// Ніколи не кидає виняток: збій сповіщення не повинен ламати оформлення
// замовлення чи обробку вебхука. Токен і URL з токеном у логи не потрапляють.
export async function sendTelegramMessage(text: string, options?: SendTelegramOptions): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    if (!missingConfigWarned) {
      missingConfigWarned = true;
      console.warn("Telegram-сповіщення вимкнені: не задано TELEGRAM_BOT_TOKEN або TELEGRAM_CHAT_ID");
    }
    return;
  }

  const order = options?.order;
  const keyboard = order ? buildOrderKeyboard(order.id, order.status) : null;
  if (!keyboard || keyboard.inline_keyboard.length === 0) {
    await postMessage(token, chatId, text, false);
    return;
  }

  // Спершу звичайний текст (паралельно з перевіркою webhook), кнопки другим кроком.
  const [messageId, enabled] = await Promise.all([
    postMessage(token, chatId, text, true),
    isWebhookEnabled({ timeoutMs: KEYBOARD_TIMEOUT_MS }).catch(() => false),
  ]);
  if (!messageId || !enabled) return;

  // callTelegram не кидає і сам логує збої без токена.
  await callTelegram(
    "editMessageReplyMarkup",
    { chat_id: chatId, message_id: messageId, reply_markup: keyboard },
    { timeoutMs: KEYBOARD_TIMEOUT_MS }
  );
}

// Повертає message_id, якщо він потрібен і Telegram його віддав. Не кидає.
async function postMessage(
  token: string,
  chatId: string,
  text: string,
  needId: boolean
): Promise<number | null> {
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(3000),
    });

    if (!response.ok) {
      console.error(`Telegram: не вдалося надіслати повідомлення, статус ${response.status}`);
      return null;
    }
    if (!needId) return null;
    const body = await response.json();
    return typeof body?.result?.message_id === "number" ? body.result.message_id : null;
  } catch (error) {
    const message = error instanceof Error ? error.message : "невідома помилка";
    console.error(`Telegram: помилка надсилання повідомлення: ${message.split(token).join("***")}`);
    return null;
  }
}

// Лише для тестів: скидає прапорець одноразового попередження.
export function resetTelegramWarningForTests(): void {
  missingConfigWarned = false;
}
