import { NextResponse } from "next/server";
import { parseAdminIds } from "@/lib/telegram/init-data";
import { handleOrderUpdate } from "@/lib/telegram/order-actions";
import { handleProductUpdate } from "@/lib/telegram/product-dialog/handle";
import type { TelegramUpdate } from "@/lib/telegram/types";
import { isValidWebhookSecret } from "@/lib/telegram/webhook-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const done = () => NextResponse.json({ ok: true });

export async function POST(request: Request) {
  // Секрет перевіряється до розбору тіла.
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const header = request.headers.get("x-telegram-bot-api-secret-token");
  if (!token || !isValidWebhookSecret(header, token)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const update = (await request.json().catch(() => null)) as TelegramUpdate | null;
  if (!update || !Number.isInteger(update.update_id)) return done();

  const from = update.callback_query?.from ?? update.message?.from;
  if (!from || from.is_bot) return done();
  if (!parseAdminIds(process.env.TELEGRAM_ADMIN_IDS).includes(String(from.id))) return done();

  try {
    if (!(await handleOrderUpdate(update))) await handleProductUpdate(update);
  } catch (error) {
    // Текст помилки і апдейт не логуються: там можуть бути дані клієнтів.
    const name = error instanceof Error ? error.name : "UnknownError";
    console.error(`Telegram webhook: апдейт ${update.update_id} не оброблено: ${name}`);
    // 500, щоб Telegram надіслав апдейт ще раз.
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  return done();
}
