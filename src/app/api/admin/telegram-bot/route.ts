import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { callTelegram } from "@/lib/telegram/bot-api";
import { parseAdminIds } from "@/lib/telegram/init-data";
import { getWebhookSecret, getWebhookUrl } from "@/lib/telegram/webhook-config";

// Доступ закриває src/middleware.ts.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ERROR_WINDOW_SECONDS = 60 * 60;

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

function state(configured: boolean, enabled: boolean, hasError: boolean) {
  return NextResponse.json({ configured, enabled, hasError });
}

function isConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN) && parseAdminIds(process.env.TELEGRAM_ADMIN_IDS).length > 0;
}

const notProduction = () => fail("Бота можна вмикати і вимикати лише на робочому сайті", 409);

export async function GET() {
  if (!process.env.TELEGRAM_BOT_TOKEN) return state(false, false, false);

  const info = await callTelegram<{ url?: string; last_error_date?: number }>("getWebhookInfo");
  if (!info.ok) return fail("Telegram не відповідає. Спробуйте пізніше", 502);

  const lastError = info.result.last_error_date;
  return state(
    isConfigured(),
    info.result.url === getWebhookUrl(),
    typeof lastError === "number" && Date.now() / 1000 - lastError < ERROR_WINDOW_SECONDS
  );
}

export async function POST() {
  if (process.env.VERCEL_ENV !== "production") return notProduction();

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !isConfigured()) {
    return fail("Бот не налаштований. Напишіть тому, хто підтримує сайт", 409);
  }
  const url = getWebhookUrl();
  if (!url.startsWith("https://")) {
    return fail("Адреса сайту не налаштована. Напишіть тому, хто підтримує сайт", 409);
  }
  try {
    await prisma.telegramDialog.count();
  } catch {
    return fail("База ще не готова. Напишіть тому, хто підтримує сайт", 409);
  }

  const result = await callTelegram("setWebhook", {
    url,
    secret_token: getWebhookSecret(token),
    allowed_updates: ["message", "callback_query"],
    max_connections: 10,
    drop_pending_updates: true,
  });
  if (!result.ok) return fail("Не вдалося увімкнути бота. Спробуйте пізніше", 502);

  return state(true, true, false);
}

export async function DELETE() {
  if (process.env.VERCEL_ENV !== "production") return notProduction();

  const result = await callTelegram("deleteWebhook", { drop_pending_updates: true });
  if (!result.ok) return fail("Не вдалося вимкнути бота. Спробуйте пізніше", 502);

  return state(isConfigured(), false, false);
}
